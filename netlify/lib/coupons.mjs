// Discount codes from THE CHRISTMAS CLUB advent calendar, checked on the server for every order.
// A code works only from the day its advent door opens (Europe/Bratislava) to the end of `until`.
// Before that it answers exactly like a code that does not exist, so a future code stays hidden.
// Only codes whose terms are clear are listed here. MIKULAS20 (coaching, priced by hand after the
// application) and VIANOCE25 (offer still a draft) are handled by Nikol, not by the shop.
import { PRODUCTS } from './club.mjs';
import { localDate } from './xmas.mjs';
import { XMAS_DEFAULT } from './xmas-default.mjs';

export const COUPONS = {
  VIANOCE15: { percent: 15, products: ['booty-plan'], door: 17, until: '2026-12-24' },
};

const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const opensOn = c => addDays(XMAS_DEFAULT.campaign.start, c.door - 1);
export const normCoupon = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);
const cents = v => Math.round(Number(v) * 100);
const money = c => (c / 100).toFixed(2);

// → { ok, code, percent, list, discount, total } or { error: 'empty'|'unknown'|'expired'|'product', ... }
export function checkCoupon(raw, product, ms = Date.now()) {
  const code = normCoupon(raw);
  if (!code) return { error: 'empty' };
  const c = COUPONS[code];
  const today = localDate(ms);
  if (!c || today < opensOn(c)) return { error: 'unknown', code };
  if (today > c.until) return { error: 'expired', code, until: c.until };
  const pr = PRODUCTS[product];
  if (!pr || !c.products.includes(product)) return { error: 'product', code, products: c.products.map(k => PRODUCTS[k]?.title || k) };
  const list = cents(pr.price);
  const total = Math.round(list * (100 - c.percent) / 100);      // 22,90 € − 15 % = 19,47 € (as the advent door says)
  return { ok: true, code, percent: c.percent, until: c.until, list: money(list), discount: money(list - total), total: money(total) };
}
