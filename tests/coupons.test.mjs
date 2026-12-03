// Advent discount codes: hidden until the door opens, only on the right product, and the price the
// payment gets (QR transfer and Stripe test mode) is the discounted one.
import test from 'node:test';
import assert from 'node:assert/strict';
import shop from '../netlify/functions/shop.mjs';
import { checkCoupon, COUPONS, opensOn } from '../netlify/lib/coupons.mjs';
import { midnightUtc } from '../netlify/lib/xmas.mjs';

const at = (date, h = 12) => midnightUtc(date) + h * 36e5;
const H = { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' };
const realNow = Date.now;
const withDate = async (date, fn) => { Date.now = () => at(date); try { return await fn(); } finally { Date.now = realNow; } };
const post = b => shop(new Request('https://theniaclub.com/api/shop', { method: 'POST', headers: H, body: JSON.stringify({ name: 'Test Testová', email: 'test@example.com', terms: true, lang: 'sk', ...b }) }), {});
const get = q => shop(new Request('https://theniaclub.com/api/shop?' + q, { headers: H }), {});

test('VIANOCE15 opens with door 17 and ends after 24 Dec (Bratislava time)', () => {
  assert.equal(opensOn(COUPONS.VIANOCE15), '2026-12-17');
  assert.equal(checkCoupon('VIANOCE15', 'booty-plan', at('2026-12-16', 23)).error, 'unknown');   // still hidden
  assert.equal(checkCoupon('VIANOCE15', 'booty-plan', midnightUtc('2026-12-17')).ok, true);       // 00:00 on the 17th
  assert.equal(checkCoupon('VIANOCE15', 'booty-plan', at('2026-12-24', 23)).ok, true);
  assert.equal(checkCoupon('VIANOCE15', 'booty-plan', midnightUtc('2026-12-25')).error, 'expired');
});

test('VIANOCE15: 22,90 € → 19,47 €, only on the Booty plan, any spelling', () => {
  const c = checkCoupon(' vianoce-15 ', 'booty-plan', at('2026-12-18'));
  assert.deepEqual([c.ok, c.code, c.list, c.discount, c.total], [true, 'VIANOCE15', '22.90', '3.43', '19.47']);
  const x = checkCoupon('VIANOCE15', 'glute-architecture', at('2026-12-18'));
  assert.equal(x.error, 'product'); assert.deepEqual(x.products, ['Booty plán na január']);
  assert.equal(checkCoupon('NEEXISTUJE', 'booty-plan', at('2026-12-18')).error, 'unknown');
  assert.equal(checkCoupon('', 'booty-plan', at('2026-12-18')).error, 'empty');
});

test('VIANOCE25: 25 % only on Glute Architecture, 24.–31. 12. (Bratislava), hidden before door 24', () => {
  assert.equal(opensOn(COUPONS.VIANOCE25), '2026-12-24');
  assert.equal(checkCoupon('VIANOCE25', 'glute-architecture', at('2026-12-23', 22)).error, 'unknown');
  const c = checkCoupon('VIANOCE25', 'glute-architecture', midnightUtc('2026-12-24'));
  assert.deepEqual([c.ok, c.list, c.discount, c.total], [true, '29.99', '7.50', '22.49']);
  assert.equal(checkCoupon('VIANOCE25', 'glute-architecture', at('2026-12-31', 23)).ok, true);
  assert.equal(checkCoupon('VIANOCE25', 'glute-architecture', midnightUtc('2027-01-01')).error, 'expired');
  for (const p of ['booty-plan', 'nutrition-concierge']) assert.equal(checkCoupon('VIANOCE25', p, at('2026-12-26')).error, 'product');
});

test('24 Dec: both ebook codes are live, each one lowers only its own ebook', () => {
  const d = at('2026-12-24');
  assert.equal(checkCoupon('VIANOCE15', 'booty-plan', d).total, '19.47');
  assert.equal(checkCoupon('VIANOCE25', 'glute-architecture', d).total, '22.49');
  assert.equal(checkCoupon('VIANOCE15', 'glute-architecture', d).error, 'product');
  assert.equal(checkCoupon('VIANOCE25', 'booty-plan', d).error, 'product');
});

test('MIKULAS20 is for coaching only: the shop explains it, never discounts a product', () => {
  assert.equal(checkCoupon('MIKULAS20', 'booty-plan', at('2026-12-05')).error, 'unknown');   // before door 6
  const c = checkCoupon('MIKULAS20', 'booty-plan', at('2026-12-06'));
  assert.equal(c.error, 'product'); assert.match(c.products[0], /online coaching/);
});

test('shop: "Uplatniť" check and the transfer order carry the discounted amount into the QR', async () => {
  await withDate('2026-12-03', async () => {
    const j = await (await get('coupon=VIANOCE15&product=booty-plan')).json();
    assert.equal(j.error, 'unknown');                                   // before door 17: looks like no code at all
    const r = await post({ action: 'order', product: 'booty-plan', coupon: 'VIANOCE15' });
    assert.equal(r.status, 400); assert.equal((await r.json()).coupon.error, 'unknown');
  });
  await withDate('2026-12-17', async () => {
    const j = await (await get('coupon=VIANOCE15&product=booty-plan')).json();
    assert.equal(j.total, '19.47');
    const r = await post({ action: 'order', product: 'booty-plan', coupon: 'VIANOCE15' });
    assert.equal(r.status, 200);
    const o = await r.json();
    assert.equal(o.order.amount, '19.47'); assert.equal(o.pay.amount, '19.47');
    assert.deepEqual(o.order.coupon, { code: 'VIANOCE15', discount: '3.43', list: '22.90' });
    const bad = await post({ action: 'order', product: 'glute-architecture', coupon: 'VIANOCE15' });
    assert.equal(bad.status, 400); assert.equal((await bad.json()).coupon.error, 'product');
    const plain = await (await post({ action: 'order', product: 'booty-plan' })).json();   // no code → full price
    assert.equal(plain.order.amount, '22.90'); assert.equal(plain.order.coupon, null);
  });
});

test('shop: Stripe (test mode) gets the discounted unit_amount', async () => {
  const env = { ...process.env }, realFetch = globalThis.fetch;
  process.env.STRIPE_ENABLED = 'true'; process.env.STRIPE_SECRET_KEY = 'sk_test_' + 'x'.repeat(24);
  let sent = null;
  globalThis.fetch = async (url, o) => { if (String(url).includes('stripe.com')) { sent = new URLSearchParams(o.body); return new Response(JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' }), { status: 200 }); } return realFetch(url, o); };
  try {
    await withDate('2026-12-20', async () => {
      const r = await post({ action: 'checkout', product: 'booty-plan', coupon: 'VIANOCE15', email: 'karta@example.com' });
      assert.equal(r.status, 200);
      assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '1947');
      assert.equal(sent.get('metadata[coupon]'), 'VIANOCE15');
    });
  } finally { globalThis.fetch = realFetch; process.env = env; }
});

test('shop on 24 Dec, no account: unpaid orders never block, a paid one uses the code up', async () => {
  const { get: g, put: p } = await import('../netlify/lib/club.mjs');
  const pay = async id => { const o = await g('o/' + id); o.status = 'paid'; await p('o/' + id, o); };
  await withDate('2026-12-24', async () => {
    const em = 'bez.registracie@example.com';
    const a = await (await post({ action: 'order', product: 'glute-architecture', coupon: 'VIANOCE25', email: em })).json();
    assert.equal(a.order.amount, '22.49'); assert.equal(a.pay.amount, '22.49');
    const b = await (await post({ action: 'order', product: 'booty-plan', coupon: 'VIANOCE15', email: em })).json();
    assert.equal(b.order.amount, '19.47');                                   // the other code still works for her
    // she did not pay the first one and orders again: allowed, the old unpaid order is cancelled
    const a2 = await (await post({ action: 'order', product: 'glute-architecture', coupon: 'vianoce25', email: 'Bez.Registracie@Example.com' })).json();
    assert.equal(a2.order.amount, '22.49');
    const old = await g('o/' + a.order.id);
    assert.equal(old.status, 'cancelled'); assert.equal(old.cancelReason, 'replaced:' + a2.order.id);
    // she pays it: now the code is used up for this e-mail
    await pay(a2.order.id);
    const again = await post({ action: 'order', product: 'glute-architecture', coupon: 'VIANOCE25', email: em });
    assert.equal(again.status, 400); assert.equal((await again.json()).coupon.error, 'used');
    const chk = await (await get('coupon=VIANOCE25&product=glute-architecture&email=' + encodeURIComponent(em))).json();
    assert.equal(chk.error, 'used');
    const full = await (await post({ action: 'order', product: 'glute-architecture', email: em })).json();
    assert.equal(full.order.amount, '29.99');                                // without a code she pays full price
    // someone else with the same code is fine
    const other = await (await post({ action: 'order', product: 'glute-architecture', coupon: 'VIANOCE25', email: 'ina@example.com' })).json();
    assert.equal(other.order.amount, '22.49');
  });
});
