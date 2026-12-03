// THE NIA CLUB — admin API for /admin/club/: orders (confirm payment → unlock + e-mail), customers,
// manual grants, new access, deletion. Same password as the other admin pages (ASK_NIA_ADMIN_PASSWORD).
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { bump, peek, hashIp } from '../lib/store.mjs';
import {
  PRODUCTS, ptitle, str, normEmail, emailOk, rid, get, put, del, listKeys, fulfil, setCode, newLink, deleteCustomer, newVs,
} from '../lib/club.mjs';
import { accessMail, orderMail, send, mailReady } from '../lib/mail.mjs';
import { stripeEnabled } from '../lib/stripe.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/club-admin' };
const MAX_FAILS = 8;

async function digest(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function passwordOk(given, real) {
  const [a, b] = await Promise.all([digest(String(given)), digest(String(real))]);
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
async function loadAll(prefix) { const out = []; for (const k of await listKeys(prefix)) { const v = await get(k); if (v) out.push(v); } return out; }
const adminOrder = o => ({
  id: o.id, vs: o.vs, product: o.product, title: ptitle(o.product, 'sk'), amount: o.amount, name: o.name, email: o.email, lang: o.lang,
  instagram: o.instagram || '', note: o.note || '', status: o.status, method: o.method, createdAt: o.createdAt, paidAt: o.paidAt || null,
  coupon: o.coupon || null, paidBy: o.paidBy || null, mail: o.mail || {}, adminNote: o.adminNote || '', accountDeleted: !!o.accountDeleted, cid: o.cid || null,
});
// what to show when the e-mail could not go out automatically: the admin copies it
const draft = (m, r) => (r.sent ? { sent: true } : { sent: false, reason: r.reason, to: m.to, subject: m.subject, text: m.text });

async function unlock(o, by) {
  const { customer, code, link } = await fulfil(o, by);
  const m = accessMail(customer, o.product, code, link);
  const r = await send(m);
  o.mail = { ...(o.mail || {}), access: r.sent ? Date.now() : null };
  await put('o/' + o.id, o);
  return { order: adminOrder(o), mail: draft(m, r) };
}

export default observe('club-admin', async (req, context) => {
  if (req.headers.get('origin') && !originAllowed(req)) return json(403, { error: 'forbidden' });
  const real = process.env.ASK_NIA_ADMIN_PASSWORD;
  if (!real || real.length < 10) return json(503, { error: 'not_configured' });
  const failKey = `caf/${await hashIp(clientIp(req, context))}/${today()}`;
  if (await peek(failKey) >= MAX_FAILS) return json(429, { error: 'locked' });
  const auth = req.headers.get('authorization') || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await passwordOk(given, real))) { await bump(failKey); await new Promise(r => setTimeout(r, 600)); return json(401, { error: 'wrong_password' }); }

  try {
    if (req.method === 'GET') {
      const orders = (await loadAll('o/')).sort((a, b) => b.createdAt - a.createdAt).map(adminOrder);
      const customers = (await loadAll('c/')).map(c => ({ id: c.id, name: c.name, email: c.email, lang: c.lang, products: Object.keys(c.products || {}), createdAt: c.createdAt }))
        .sort((a, b) => b.createdAt - a.createdAt);
      return json(200, {
        orders, customers, products: Object.fromEntries(Object.entries(PRODUCTS).map(([k, p]) => [k, { title: p.title, price: p.price }])),
        status: { mail: mailReady(), stripe: stripeEnabled(), secret: !!process.env.CLUB_SECRET },
      });
    }
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const b = await readJson(req, 8000);
    const action = str(b.action, 20);
    const o = b.id ? await get('o/' + str(b.id, 40)) : null;

    if (action === 'confirm') {                        // "Zaplatené": unlock + access e-mail
      if (!o) return json(404, { error: 'order' });
      if (o.status === 'paid') return json(409, { error: 'already_paid' });
      if (o.status === 'cancelled') return json(409, { error: 'cancelled' });
      return json(200, await unlock(o, 'admin'));
    }
    if (action === 'cancel' || action === 'reopen') {
      if (!o) return json(404, { error: 'order' });
      if (o.status === 'paid') return json(409, { error: 'already_paid' });
      o.status = action === 'cancel' ? 'cancelled' : 'awaiting'; o.cancelledAt = action === 'cancel' ? Date.now() : null;
      await put('o/' + o.id, o);
      return json(200, { order: adminOrder(o) });
    }
    if (action === 'note') {
      if (!o) return json(404, { error: 'order' });
      o.adminNote = str(b.note, 300); await put('o/' + o.id, o);
      return json(200, { order: adminOrder(o) });
    }
    if (action === 'resend') {                         // new code + new sign-in link for a paid order
      if (!o || o.status !== 'paid' || !o.cid) return json(409, { error: 'not_paid' });
      const c = await get('c/' + o.cid); if (!c) return json(404, { error: 'customer' });
      const code = await setCode(c); const link = await newLink(c.id, 24 * 7);
      const m = accessMail(c, o.product, code, link); const r = await send(m);
      o.mail = { ...(o.mail || {}), access: r.sent ? Date.now() : o.mail?.access || null }; await put('o/' + o.id, o);
      return json(200, { order: adminOrder(o), mail: draft(m, r) });
    }
    if (action === 'order-mail') {                     // payment details again (awaiting orders)
      if (!o || o.status !== 'awaiting' || o.method !== 'transfer') return json(409, { error: 'state' });
      const m = orderMail(o); const r = await send(m);
      return json(200, { mail: draft(m, r) });
    }
    if (action === 'grant') {                          // add a paid order by hand (e.g. older orders, gifts)
      const email = normEmail(b.email), name = str(b.name, 80), product = str(b.product, 40);
      if (!emailOk(email) || name.length < 2 || !PRODUCTS[product]) return json(400, { error: 'input' });
      const vs = await newVs();
      const n = { id: rid(10), vs, product, amount: PRODUCTS[product].price, email, name, lang: b.lang === 'en' ? 'en' : 'sk', status: 'awaiting', method: 'manual', createdAt: Date.now(), adminNote: str(b.note, 300) };
      await put('vs/' + vs, { id: n.id });
      return json(200, await unlock(n, 'admin-grant'));
    }
    if (action === 'delete-order') {
      if (!o) return json(404, { error: 'order' });
      if (o.status === 'paid') return json(409, { error: 'paid_orders_are_kept' });
      await del('o/' + o.id); if (o.vs) await del('vs/' + o.vs);
      return json(200, { ok: true });
    }
    if (action === 'delete-customer') {
      const c = await get('c/' + str(b.cid, 40)); if (!c) return json(404, { error: 'customer' });
      await deleteCustomer(c);
      return json(200, { ok: true });
    }
    return json(400, { error: 'action' });
  } catch (e) {
    console.error('club-admin error', e?.message);
    return json(e?.message === 'too_large' ? 413 : 500, { error: 'server' });
  }
});
