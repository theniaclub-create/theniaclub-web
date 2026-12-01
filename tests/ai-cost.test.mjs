// AI cost ledger: every model call is counted per feature and per member; the admin report needs the password.
import test from 'node:test';
import assert from 'node:assert/strict';
import { logAi, aiReport } from '../netlify/lib/ailog.mjs';
import health from '../netlify/functions/health-admin.mjs';
import nutrition from '../netlify/functions/nutrition.mjs';
import { ensureCustomer, newSession, fulfil } from '../netlify/lib/club.mjs';

process.env.ASK_NIA_ADMIN_PASSWORD = 'test-password-123';
process.env.ANTHROPIC_API_KEY = 'sk-ant-test-' + 'x'.repeat(40);

test('ledger: counts per feature and member; price only when configured', async () => {
  await logAi('ask-nia', 'visitor', { input_tokens: 1000, output_tokens: 200 });
  await logAi('ask-nia', 'visitor', { input_tokens: 500, output_tokens: 100, cache_read_input_tokens: 2000 });
  let r = await aiReport(7);
  const f = r.features.find(x => x.key === 'ask-nia');
  assert.equal(f.calls, 2); assert.equal(f.in, 1500); assert.equal(f.out, 300); assert.equal(f.cr, 2000);
  assert.equal(r.priced, false); assert.equal(f.usd, null);
  process.env.AI_PRICE_IN = '1'; process.env.AI_PRICE_OUT = '5';
  r = await aiReport(7);
  const g = r.features.find(x => x.key === 'ask-nia');
  assert.ok(Math.abs(g.usd - (1500 * 1 + 300 * 5 + 2000 * 0.1) / 1e6) < 1e-9);
  delete process.env.AI_PRICE_IN; delete process.env.AI_PRICE_OUT;
});

test('nutrition: a real AI call is booked to the member and the action', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify({ items: [['oats', 60]], unknown: [] }) }], usage: { input_tokens: 321, output_tokens: 45 } }), { status: 200 });
  const c = await ensureCustomer('cost@example.com', 'Cost Test', 'sk');
  await fulfil({ id: 'cst1', vs: '26000077', product: 'nutrition-concierge', amount: '19.90', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'test');
  const tok = await newSession(c.id);
  await nutrition(new Request('https://theniaclub.com/api/nutrition', { method: 'POST', headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ action: 'parse-eaten', text: 'ovsené vločky 60 g' }) }));
  const r = await aiReport(7);
  const f = r.features.find(x => x.key === 'nutrition.parse-eaten');
  assert.ok(f && f.calls >= 1 && f.in >= 321, 'booked under its action');
  assert.ok(r.users.find(u => u.key === c.id), 'booked under the member');
});

test('admin report: wrong password refused, right one shows features and member e-mail', async () => {
  let r = await health(new Request('https://theniaclub.com/api/health-admin?what=ai', { headers: { authorization: 'Bearer nope' } }), {});
  assert.equal(r.status, 401);
  r = await health(new Request('https://theniaclub.com/api/health-admin?what=ai&days=7', { headers: { authorization: 'Bearer test-password-123' } }), {});
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.days, 7);
  assert.ok(j.users.some(u => u.who === 'cost@example.com'));
  assert.ok(j.users.some(u => u.who === 'Návštevníčky webu (ASK NIA)'));
});
