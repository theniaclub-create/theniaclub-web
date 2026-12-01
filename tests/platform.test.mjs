import test from 'node:test';
import assert from 'node:assert/strict';
import { originAllowed } from '../netlify/lib/http.mjs';
import club from '../netlify/functions/club.mjs';
import shop from '../netlify/functions/shop.mjs';
import health from '../netlify/functions/health-admin.mjs';
import webhook from '../netlify/functions/stripe-webhook.mjs';
import { observe, readMetrics } from '../netlify/lib/obs.mjs';
import { ensureCustomer, newSession, put, get } from '../netlify/lib/club.mjs';

const R = (url, h = {}, o = {}) => new Request(url, { headers: h, ...o });

test('originAllowed: same-origin GET without Origin header is accepted, strangers are not', () => {
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', { 'sec-fetch-site': 'same-origin' })), true);
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', { referer: 'https://theniaclub.com/sk/members/' })), true);
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', {})), false);
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', { 'sec-fetch-site': 'cross-site', referer: 'https://evil.example/' })), false);
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', { origin: 'https://evil.example' })), false);
  assert.equal(originAllowed(R('https://theniaclub.com/api/club', { origin: 'https://theniaclub.com' })), true);
  process.env.SITE_NAME = 'theniaclub';
  assert.equal(originAllowed(R('https://x/api', { origin: 'https://deploy-preview-1--theniaclub.netlify.app' })), true);
  assert.equal(originAllowed(R('https://x/api', { origin: 'https://someone-else.netlify.app' })), false);
  delete process.env.SITE_NAME;
});

test('regression: members area GET (no Origin, as Chrome sends it) works', async () => {
  const c = await ensureCustomer('anna@example.com', 'Anna', 'sk');
  const tok = await newSession(c.id);
  const r = await club(R('https://theniaclub.com/api/club?what=me', { 'sec-fetch-site': 'same-origin', authorization: 'Bearer ' + tok }), {});
  assert.equal(r.status, 200);
  const r2 = await shop(R('https://theniaclub.com/api/shop?config=1', { 'sec-fetch-site': 'same-origin' }), {});
  assert.equal(r2.status, 200);
  const r3 = await shop(R('https://theniaclub.com/api/shop?order=nope&key=nope', { 'sec-fetch-site': 'same-origin' }), {});
  assert.equal(r3.status, 404);
});

test('observe: counts requests, turns a crash into a clean 500 with a sanitised last error', async () => {
  const ok = observe('t-ok', async () => new Response('x', { status: 200 }));
  const boom = observe('t-boom', async () => { throw new Error('failed for lucia@example.com token AAAAAAAAAAAAAAAAAAAAAAAAAAAA'); });
  await ok(R('https://theniaclub.com/a?email=x@y.z'), {}); await ok(R('https://theniaclub.com/a'), {});
  const r = await boom(R('https://theniaclub.com/b'), {});
  assert.equal(r.status, 500); assert.deepEqual(await r.json(), { error: 'server' });
  const m = await readMetrics(['t-ok', 't-boom'], 2);
  assert.equal(m['t-ok'].n, 2); assert.equal(m['t-ok'].s2, 2);
  assert.equal(m['t-boom'].s5, 1);
  assert.ok(!m['t-boom'].lastError.msg.includes('@') && !m['t-boom'].lastError.msg.includes('AAAA'), m['t-boom'].lastError.msg);
});

test('health-admin: password required; returns real counters and no personal data', async () => {
  process.env.ASK_NIA_ADMIN_PASSWORD = 'test-password-123';
  let r = await health(R('https://theniaclub.com/api/health-admin', { authorization: 'Bearer wrong' }), {});
  assert.equal(r.status, 401);
  await put('o/x1', { id: 'x1', vs: '26000009', product: 'booty-plan', amount: '22.90', email: 'secret@example.com', name: 'Tajná Zákazníčka', status: 'awaiting', method: 'transfer', createdAt: Date.now() - 5 * 864e5, mail: {} });
  r = await health(R('https://theniaclub.com/api/health-admin', { authorization: 'Bearer test-password-123' }), {});
  assert.equal(r.status, 200);
  const txt = await r.text(); const j = JSON.parse(txt);
  assert.ok(!txt.includes('secret@example.com') && !txt.includes('Tajná'));
  assert.equal(j.orders.awaitingOver3d, 1);
  assert.ok(j.functions.club.n >= 1, 'club request from the previous test is counted');
  assert.ok('anthropicKey' in j.config && j.probes === null);
});

test('stripe webhook: amount mismatch keeps the customer note', async () => {
  process.env.STRIPE_ENABLED = 'true'; process.env.STRIPE_SECRET_KEY = 'sk_test_x'; process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  await put('o/s1', { id: 's1', product: 'booty-plan', amount: '22.90', email: 'b@example.com', name: 'B', status: 'awaiting', method: 'stripe', note: 'darček pre mamu', createdAt: Date.now() });
  const body = JSON.stringify({ type: 'checkout.session.completed', data: { object: { payment_status: 'paid', client_reference_id: 's1', amount_total: 100, currency: 'eur' } } });
  const t = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode('whsec_test'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`))).toString('hex');
  const r = await webhook(new Request('https://theniaclub.com/api/stripe-webhook', { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${sig}` }, body }), {});
  assert.equal(r.status, 200);
  const o = await get('o/s1');
  assert.equal(o.status, 'review'); assert.equal(o.note, 'darček pre mamu'); assert.ok(o.adminNote);
});
