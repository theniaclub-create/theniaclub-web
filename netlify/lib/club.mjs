// THE NIA CLUB — member accounts, orders, library and training logs (Netlify Blobs store "club").
// Keys:  c/<id> customer · e/<sha(email)> → id · k/<sha(code)> → id · t/<sha(token)> session
//        m/<sha(link)> one-time sign-in link · o/<id> order · vs/<vs> → order id
//        w/<cid>/<wid> workout · r/<cid>/<date> readiness
import { getStore } from '@netlify/blobs';

let _s = null;
export function cstore() { if (_s) return _s; _s = getStore({ name: 'club', consistency: 'strong' }); return _s; }

export const PRODUCTS = {
  'glute-architecture': {
    title: 'BOOTYCARTEL — Glute Architecture', titleEn: 'BOOTYCARTEL — Glute Architecture', short: 'Glute Architecture', price: '29.99', currency: 'EUR',
    files: [{ id: 'sk', file: 'glute-architecture-sk.pdf', name: 'BOOTYCARTEL-Glute-Architecture.pdf', label: 'PDF (SK)' }],
    program: true, forSale: true, page: { sk: '/sk/glute-architecture/', en: '/sk/glute-architecture/' },
  },
  'booty-plan': {
    title: 'Booty plán na január', titleEn: 'Booty plan for January', short: 'Booty plán', price: '22.90', currency: 'EUR',
    files: [{ id: 'sk', file: 'booty-plan-sk.pdf', name: 'Booty-plan-na-januar.pdf', label: 'PDF (SK)' },
            { id: 'en', file: 'booty-plan-en.pdf', name: 'Booty-plan-for-January.pdf', label: 'PDF (EN)' }],
    program: false, forSale: true, page: { sk: '/sk/booty-plan/', en: '/booty-plan/' },
  },
  // Christmas book: recipes + holiday guide (price is a proposal until Nikol approves it)
  'umenie-vianoce': {
    title: 'Umenie vychutnať si Vianoce', titleEn: 'The Art of Savoring Christmas', short: 'Vianočná kniha', price: '24.90', currency: 'EUR',
    files: [{ id: 'sk', file: 'umenie-vianoce-sk.pdf', name: 'Umenie-vychutnat-si-Vianoce.pdf', label: 'PDF (SK)' },
            { id: 'en', file: 'umenie-vianoce-en.pdf', name: 'The-Art-of-Savoring-Christmas.pdf', label: 'PDF (EN)' }],
    program: false, forSale: true, page: { sk: '/sk/umenie-vianoce/', en: '/christmas-book/' },
  },
  // an online service, not a PDF: access for `days` from payment, opened at /sk/nutrition/
  'nutrition-concierge': {
    title: 'NIA AI | Nutrition Concierge', titleEn: 'NIA AI | Nutrition Concierge', short: 'Nutrition Concierge', price: '19.90', currency: 'EUR',
    files: [], program: false, service: true, days: 90, forSale: true, page: { sk: '/sk/nutrition/', en: '/nutrition/' },
  },
};
export const ptitle = (k, lang) => { const p = PRODUCTS[k]; return p ? (lang === 'en' ? p.titleEn : p.title) : k; };
export const BANK = { iban: 'SK5009000000000479517633', bic: 'GIBASKBX', name: 'Nikol Klimova', ibanPretty: 'SK50 0900 0000 0004 7951 7633' };

// ---------------------------------------------------------------- helpers
export const str = (v, max) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\u0000/g, '').trim().slice(0, max);
export const b64u = buf => Buffer.from(buf).toString('base64url');
export async function sha(s) { return b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))))).slice(0, 32); }
export const normEmail = e => str(e, 200).toLowerCase();
export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200;
export const rid = (n = 12) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const rnd = n => { const a = crypto.getRandomValues(new Uint32Array(1))[0]; return a % n; };
export async function listKeys(prefix) {
  const out = [];
  for await (const page of cstore().list({ prefix, paginate: true })) out.push(...page.blobs.map(b => b.key));
  return out;
}
export const get = k => cstore().get(k, { type: 'json' });
export const put = (k, v) => cstore().setJSON(k, v);
export const del = k => cstore().delete(k);

// personal access code, e.g. NIA-7KQ2-M9XD (no 0/O/1/I to avoid confusion)
const CODE_AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newCode() { let s = ''; for (let i = 0; i < 8; i++) s += CODE_AB[rnd(CODE_AB.length)]; return `NIA-${s.slice(0, 4)}-${s.slice(4)}`; }
export const normCode = c => str(c, 40).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^NIA/, '');

// ---------------------------------------------------------------- customers
export async function customerByEmail(email) {
  const ref = await get('e/' + await sha(normEmail(email)));
  return ref && ref.id ? await get('c/' + ref.id) : null;
}
export async function saveCustomer(c) { c.updatedAt = Date.now(); await put('c/' + c.id, c); }
export async function ensureCustomer(email, name, lang) {
  let c = await customerByEmail(email);
  if (c) { if (!c.name && name) { c.name = name; await saveCustomer(c); } return c; }
  c = { id: rid(9), email: normEmail(email), name: str(name, 80), lang: lang === 'en' ? 'en' : 'sk', products: {}, createdAt: Date.now(), consent: {} };
  await saveCustomer(c);
  await put('e/' + await sha(c.email), { id: c.id });
  return c;
}
export async function setCode(c) {
  if (c.codeKey) await del('k/' + c.codeKey).catch(() => {});
  const code = newCode();
  c.codeKey = await sha(normCode(code));
  await put('k/' + c.codeKey, { id: c.id });
  await saveCustomer(c);
  return code;
}
export async function customerByCode(code) {
  const n = normCode(code);
  if (n.length !== 8) return null;
  const ref = await get('k/' + await sha(n));
  return ref && ref.id ? await get('c/' + ref.id) : null;
}

// ---------------------------------------------------------------- sessions and links
const SESSION_DAYS = 90;
export async function newSession(cid) {
  const tok = rid(32);
  await put('t/' + await sha(tok), { id: cid, at: Date.now(), exp: Date.now() + SESSION_DAYS * 864e5 });
  return tok;
}
export function bearer(req) {
  const a = req.headers.get('authorization') || '';
  const t = a.startsWith('Bearer ') ? a.slice(7).trim() : '';
  return t && t.length <= 100 ? t : '';
}
export async function customerFromReq(req) {
  const tok = bearer(req); if (!tok) return null;
  const t = await get('t/' + await sha(tok));
  if (!t || !t.id || (t.exp && t.exp < Date.now())) return null;
  return await get('c/' + t.id);
}
export async function endSession(req) { const tok = bearer(req); if (tok) await del('t/' + await sha(tok)).catch(() => {}); }
// one-time sign-in link token (valid `hours`)
export async function newLink(cid, hours) {
  const tok = rid(24);
  await put('m/' + await sha(tok), { id: cid, exp: Date.now() + hours * 36e5 });
  return tok;
}
export async function useLink(tok) {
  const t = str(tok, 100); if (t.length < 20) return null;
  const k = 'm/' + await sha(t);
  const m = await get(k);
  if (!m) return null;
  await del(k);                                   // single use
  if (m.exp < Date.now()) return null;
  return await get('c/' + m.id);
}

// ---------------------------------------------------------------- orders
export async function newVs() {
  for (let i = 0; i < 20; i++) {
    const vs = '26' + String(rnd(1e6)).padStart(6, '0');
    if (!(await get('vs/' + vs))) return vs;
  }
  throw new Error('vs');
}
export function publicOrder(o) {
  return o ? { id: o.id, vs: o.vs, product: o.product, title: ptitle(o.product, o.lang), amount: o.amount, coupon: o.coupon ? { code: o.coupon.code, discount: o.coupon.discount, list: o.coupon.list } : null, currency: 'EUR', status: o.status, method: o.method, createdAt: o.createdAt, paidAt: o.paidAt || null } : null;
}

// unlock a paid order: account, product, new access code, sign-in link
export async function fulfil(order, by) {
  const c = await ensureCustomer(order.email, order.name, order.lang);
  c.products = c.products || {};
  const pr = PRODUCTS[order.product];
  if (pr && pr.service) {                         // services run for `days`; buying again extends the access
    const cur = c.products[order.product];
    const from = cur ? Math.max(Date.now(), cur.until || cur.at + pr.days * 864e5) : Date.now();
    c.products[order.product] = { at: cur ? cur.at : Date.now(), until: from + pr.days * 864e5, order: order.id };
  } else if (!c.products[order.product]) c.products[order.product] = { at: Date.now(), order: order.id };
  const code = await setCode(c);
  const link = await newLink(c.id, 24 * 7);
  order.status = 'paid'; order.paidAt = order.paidAt || Date.now(); order.cid = c.id; order.paidBy = by;
  await put('o/' + order.id, order);
  return { customer: c, code, link };
}

export function publicCustomer(c) {
  if (!c) return null;
  const library = Object.entries(c.products || {}).filter(([k]) => PRODUCTS[k]).map(([k, v]) => ({
    id: k, title: ptitle(k, c.lang), short: PRODUCTS[k].short, program: !!PRODUCTS[k].program, at: v.at,
    files: PRODUCTS[k].files.map(f => ({ id: f.id, label: f.label })),
    ...(PRODUCTS[k].service ? { service: true, url: PRODUCTS[k].page[c.lang === 'en' ? 'en' : 'sk'], urls: PRODUCTS[k].page, until: v.until || v.at + (PRODUCTS[k].days || 90) * 864e5 } : {}),
  }));
  return { name: (c.name || '').split(' ')[0], email: c.email, lang: c.lang, library, consent: c.consent || {}, prefs: c.prefs || {}, since: c.createdAt || null };
}

// signed, short-lived download URL for a purchased PDF
function secret() { return process.env.CLUB_SECRET || ('club|' + (process.env.ASK_NIA_ADMIN_PASSWORD || '') + '|' + (process.env.ASK_NIA_SALT || '')); }
async function hmac(msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg)))).slice(0, 43);
}
export async function signDownload(product, file, cid, minutes = 10) {
  const e = Date.now() + minutes * 6e4;
  const s = await hmac(`${product}|${file}|${cid}|${e}`);
  return `/api/club-file?p=${encodeURIComponent(product)}&f=${encodeURIComponent(file)}&c=${encodeURIComponent(cid)}&e=${e}&s=${s}`;
}
export async function verifyDownload(p, f, c, e, s) {
  if (!p || !f || !c || !e || !s || Number(e) < Date.now()) return false;
  const want = await hmac(`${p}|${f}|${c}|${e}`);
  if (want.length !== String(s).length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ String(s).charCodeAt(i);
  return d === 0;
}
export { hmac };

// GDPR erase: account, code, sessions, links, training and nutrition data. Paid orders stay (accounting duty),
// stripped of the account link.
export async function deleteCustomer(c) {
  const keys = [...await listKeys(`w/${c.id}/`), ...await listKeys(`r/${c.id}/`), ...await listKeys(`n/${c.id}/`), ...await listKeys(`d/${c.id}/`), ...await listKeys(`ov/${c.id}/`)];
  for (const k of keys) await del(k);
  for (const pre of ['t/', 'm/']) for (const k of await listKeys(pre)) { const v = await get(k); if (v && v.id === c.id) await del(k); }
  if (c.codeKey) await del('k/' + c.codeKey);
  await del('e/' + await sha(c.email));
  for (const k of await listKeys('o/')) { const o = await get(k); if (o && o.cid === c.id) { delete o.cid; o.accountDeleted = Date.now(); await put(k, o); } }
  await del('c/' + c.id);
}
