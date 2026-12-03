// Shop API: create an order (bank transfer with PAY by square QR), check its status, and —
// only when explicitly enabled — start a Stripe Checkout session.
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { bump, hashIp } from '../lib/store.mjs';
import { PRODUCTS, BANK, str, normEmail, emailOk, rid, get, put, newVs, publicOrder, sha, newLink } from '../lib/club.mjs';
import { payBySquare } from '../lib/bysquare.mjs';
import { qrSvg } from '../lib/qr.mjs';
import { orderMail, send, mailReady } from '../lib/mail.mjs';
import { stripeEnabled, createCheckout } from '../lib/stripe.mjs';
import { observe } from '../lib/obs.mjs';
import { checkCoupon, couponState, markCouponUse } from '../lib/coupons.mjs';

export const config = { path: '/api/shop' };

const orderPath = lang => (lang === 'en' ? '/order/' : '/sk/order/');
function payInfo(o) {
  const pr = PRODUCTS[o.product];
  const note = `${pr.short} ${o.vs}`;
  const code = payBySquare({ amount: o.amount, vs: o.vs, note, iban: BANK.iban, bic: BANK.bic, name: BANK.name });
  return { iban: BANK.ibanPretty, ibanRaw: BANK.iban, bic: BANK.bic, recipient: 'Nikol Klimová', vs: o.vs, amount: o.amount, note, qr: qrSvg(code) };
}

export default observe('shop', async (req, context) => {
  if (!originAllowed(req)) return json(403, { error: 'forbidden' });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET') {
      const id = str(url.searchParams.get('order'), 40), key = str(url.searchParams.get('key'), 60);
      if (url.searchParams.has('coupon')) {           // "Uplatniť": check a code before the order is sent
        const ipH = await hashIp(clientIp(req, context));
        if (await bump(`coupon/${ipH}/${today()}`) > 60) return json(429, { error: 'rate' });
        const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'sk';
        const c = checkCoupon(url.searchParams.get('coupon'), str(url.searchParams.get('product'), 40), Date.now(), lang);
        const em = normEmail(url.searchParams.get('email'));
        if (c.ok && emailOk(em) && (await couponState(c.code, em))?.used) return json(200, { error: 'used', code: c.code });
        return json(200, c);
      }
      if (url.searchParams.get('config')) return json(200, { stripe: stripeEnabled(), products: Object.fromEntries(Object.entries(PRODUCTS).filter(([, p]) => p.forSale).map(([k, p]) => [k, { title: p.title, titleEn: p.titleEn, price: p.price }])) });
      const o = id && await get('o/' + id);
      if (!o || !key || o.keyHash !== await sha(key)) return json(404, { error: 'not_found' });
      // the buyer who still holds the order key gets signed in once, right after payment
      let link = null;
      if (o.status === 'paid' && o.cid && !o.claimed) { link = await newLink(o.cid, 1); o.claimed = Date.now(); await put('o/' + o.id, o); }
      return json(200, { order: publicOrder(o), pay: o.status === 'awaiting' && o.method === 'transfer' ? payInfo(o) : null, link });
    }
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const b = await readJson(req, 4000);
    const ipH = await hashIp(clientIp(req, context));
    if (b.website) return json(200, { ok: true });                 // honeypot
    if (await bump(`shop/${ipH}/${today()}`) > 20) return json(429, { error: 'rate' });

    const product = str(b.product, 40);
    const pr = PRODUCTS[product];
    if (!pr || !pr.forSale) return json(400, { error: 'product' });
    const email = normEmail(b.email), name = str(b.name, 80);
    if (!emailOk(email)) return json(400, { error: 'email' });
    if (name.length < 2) return json(400, { error: 'name' });
    if (b.terms !== true) return json(400, { error: 'terms' });
    const lang = b.lang === 'en' ? 'en' : 'sk';
    const extra = { instagram: str(b.instagram, 60), note: str(b.note, 600) };
    // the price is always worked out here; a code the server does not accept stops the order
    let amount = pr.price, replaced = null;
    // a new order with the same code cancels her earlier unpaid one, so only one can be paid
    const retire = async newId => { if (!replaced) return; replaced.status = 'cancelled'; replaced.cancelledAt = Date.now(); replaced.cancelReason = 'replaced:' + newId; await put('o/' + replaced.id, replaced); };
    if (str(b.coupon, 40)) {
      const c = checkCoupon(b.coupon, product, Date.now(), b.lang === 'en' ? 'en' : 'sk');
      if (!c.ok) return json(400, { error: 'coupon', coupon: c });
      const st = await couponState(c.code, email);
      if (st?.used) return json(400, { error: 'coupon', coupon: { error: 'used', code: c.code } });
      if (st?.pending) replaced = st.pending;                       // her earlier unpaid order with this code
      amount = c.total;
      extra.coupon = { code: c.code, percent: c.percent, list: c.list, discount: c.discount };
    }

    if (b.action === 'checkout') {
      if (!stripeEnabled()) return json(400, { error: 'stripe_off' });
      const o = { id: rid(10), vs: '', product, amount, email, name, lang, ...extra, status: 'awaiting', method: 'stripe', createdAt: Date.now() };
      const key = rid(18); o.keyHash = await sha(key);
      const site = (process.env.SITE_URL || 'https://theniaclub.com').replace(/\/$/, '');
      const s = await createCheckout(o, `${site}${orderPath(lang)}#o=${o.id}&k=${key}`, site + pr.page[lang]);
      o.stripeSession = s.id;
      await put('o/' + o.id, o);
      if (o.coupon) { await markCouponUse(o.coupon.code, email, o.id); await retire(o.id); }
      return json(200, { redirect: s.url, order: { id: o.id, amount: o.amount } });
    }

    if (b.action !== 'order') return json(400, { error: 'action' });
    const vs = await newVs();
    const o = { id: rid(10), vs, product, amount, email, name, lang, ...extra, status: 'awaiting', method: 'transfer', createdAt: Date.now() };
    const key = rid(18); o.keyHash = await sha(key);
    await put('o/' + o.id, o);
    await put('vs/' + vs, { id: o.id });
    if (o.coupon) { await markCouponUse(o.coupon.code, email, o.id); await retire(o.id); }
    const mail = await send(orderMail(o));
    o.mail = { order: mail.sent ? Date.now() : null };
    await put('o/' + o.id, o);
    return json(200, { order: publicOrder(o), key, url: `${orderPath(lang)}#o=${o.id}&k=${key}`, pay: payInfo(o), mailed: mail.sent, mailReady: mailReady() });
  } catch (e) {
    console.error('shop error', e?.message);
    return json(e?.message === 'too_large' ? 413 : 500, { error: 'server' });
  }
});
