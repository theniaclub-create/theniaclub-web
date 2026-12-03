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
  for (const draft of ['MIKULAS20', 'VIANOCE25']) assert.equal(checkCoupon(draft, 'booty-plan', at('2026-12-26')).error, 'unknown');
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
      const r = await post({ action: 'checkout', product: 'booty-plan', coupon: 'VIANOCE15' });
      assert.equal(r.status, 200);
      assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '1947');
      assert.equal(sent.get('metadata[coupon]'), 'VIANOCE15');
    });
  } finally { globalThis.fetch = realFetch; process.env = env; }
});
