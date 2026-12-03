// The Christmas book: order at its own price, after payment the owner downloads the right PDF.
import test from 'node:test';
import assert from 'node:assert/strict';
import shop from '../netlify/functions/shop.mjs';
import clubFile from '../netlify/functions/club-file.mjs';
import { get, fulfil, signDownload, PRODUCTS } from '../netlify/lib/club.mjs';

const H = { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' };
test('Umenie vychutnať si Vianoce: order → QR amount → paid → PDF download', async () => {
  const r = await shop(new Request('https://theniaclub.com/api/shop', { method: 'POST', headers: H, body: JSON.stringify({ action: 'order', product: 'umenie-vianoce', name: 'Test Vianoce', email: 'vianoce@example.com', terms: true, lang: 'sk' }) }), {});
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.order.amount, PRODUCTS['umenie-vianoce'].price);
  assert.match(j.pay.note, /^Vianočná kniha \d+$/);
  const o = await get('o/' + j.order.id);
  await fulfil(o, 'test');
  const paid = await get('o/' + j.order.id);
  assert.equal(paid.status, 'paid');
  const url = await signDownload('umenie-vianoce', 'sk', paid.cid);
  const res = await clubFile(new Request('https://theniaclub.com' + url), {});
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(buf.length > 5e6);
});
