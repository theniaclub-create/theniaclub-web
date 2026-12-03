// Discount codes from THE CHRISTMAS CLUB advent calendar, checked on the server for every order.
// A code works only from the day its advent door opens (Europe/Bratislava) to the end of `until`.
// Before that it answers exactly like a code that does not exist, so a future code stays hidden.
// Each code works once per e-mail (the billing e-mail of the order) and one order takes one code, so
// codes never combine. Membership in the club is not needed.
// MIKULAS20 is for online coaching, which Nikol prices by hand after the application: the shop only
// explains that, it never takes it off a product price.
import { PRODUCTS, get, put, sha, normEmail } from './club.mjs';
import { localDate } from './xmas.mjs';
import { XMAS_DEFAULT } from './xmas-default.mjs';

export const COUPONS = {
  MIKULAS20: { percent: 20, products: [], manual: { sk: 'online coaching (napíš ho do prihlášky)', en: 'online coaching (write it in your application)' }, door: 6, until: '2026-12-31' },
  VIANOCE15: { percent: 15, products: ['booty-plan'], door: 17, until: '2026-12-24' },
  VIANOCE25: { percent: 25, products: ['glute-architecture'], door: 24, until: '2026-12-31' },
};

const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const opensOn = c => addDays(XMAS_DEFAULT.campaign.start, c.door - 1);
export const normCoupon = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);
const cents = v => Math.round(Number(v) * 100);
const money = c => (c / 100).toFixed(2);

// → { ok, code, percent, list, discount, total } or { error: 'empty'|'unknown'|'expired'|'product', ... }
export function checkCoupon(raw, product, ms = Date.now(), lang = 'sk') {
  const code = normCoupon(raw);
  if (!code) return { error: 'empty' };
  const c = COUPONS[code];
  const today = localDate(ms);
  if (!c || today < opensOn(c)) return { error: 'unknown', code };
  if (today > c.until) return { error: 'expired', code, until: c.until };
  const pr = PRODUCTS[product];
  if (!pr || !c.products.includes(product)) return { error: 'product', code, products: c.manual ? [c.manual[lang === 'en' ? 'en' : 'sk']] : c.products.map(k => (lang === 'en' ? PRODUCTS[k]?.titleEn : PRODUCTS[k]?.title) || k) };
  const list = cents(pr.price);
  const total = Math.round(list * (100 - c.percent) / 100);      // 22,90 € − 15 % = 19,47 € (as the advent door says)
  return { ok: true, code, percent: c.percent, until: c.until, list: money(list), discount: money(list - total), total: money(total) };
}

// once per e-mail: only a paid order (or one Stripe put on review) uses the code up. An unpaid order
// does not block her: if she orders again with the same code, the new order replaces the unpaid one
// (that one is cancelled), so at most one discounted order per e-mail can ever be paid.
const useKey = async (code, email) => `cu/${code}/${await sha(normEmail(email))}`;
const USED = new Set(['paid', 'review']);
// → { used: order } | { pending: order } | null
export async function couponState(code, email) {
  if (!email) return null;
  const u = await get(await useKey(code, email)).catch(() => null);
  for (const id of u?.ids || (u?.id ? [u.id] : [])) {
    const o = await get('o/' + id).catch(() => null);
    if (o && USED.has(o.status)) return { used: o };
  }
  const last = (u?.ids || (u?.id ? [u.id] : [])).slice(-1)[0];
  const o = last ? await get('o/' + last).catch(() => null) : null;
  return o && o.status === 'awaiting' ? { pending: o } : null;
}
export async function markCouponUse(code, email, orderId) {
  const k = await useKey(code, email);
  const u = await get(k).catch(() => null);
  const ids = (u?.ids || (u?.id ? [u.id] : [])).concat(orderId).slice(-20);
  await put(k, { ids, at: Date.now() });
}
