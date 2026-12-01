import test from 'node:test';
import assert from 'node:assert/strict';
import { makeService } from '../netlify/lib/nutrition/service.mjs';

test('SK plan viewed in EN: names translated once, recipe text kept per language', async () => {
  const db = new Map(); let calls = 0;
  const S = { get: async k => db.get(k) ?? null, put: async (k, v) => db.set(k, v), del: async k => db.delete(k), listKeys: async p => [...db.keys()].filter(k => k.startsWith(p)),
    ai: async (sys, user) => { calls++; if (sys.startsWith('Prelož')) return '{"names":' + JSON.stringify(JSON.parse(user).map(n => 'EN ' + n)) + '}'; return '{"steps":["Cook it."],"swaps":[],"tip":"Nice."}'; } };
  const svc = makeService(S);
  db.set('n/c1/plan/plan01', { id: 'plan01', lang: 'sk', createdAt: 1, targets: { kcal: 1700, p: 160, f: 50, c: 150 }, meals: [
    { slot: 'breakfast', name: 'Bielkovinová misa', details: { steps: ['Zmiešaj.'], swaps: [], tip: '' }, items: [{ id: 'skyr', g: 300, role: 'P' }] },
    { slot: 'lunch', name: 'Treska s brokolicou', alt: 'Cod with broccoli', items: [{ id: 'cod', g: 200, role: 'P' }] }] });
  let v = await svc.localize('c1', await svc.latest('c1'), 'en');
  assert.deepEqual(v.meals.map(m => m.name), ['EN Bielkovinová misa', 'Cod with broccoli']);
  assert.ok(!v.meals[0].details, 'SK steps are not shown on the EN page');
  await svc.localize('c1', await svc.latest('c1'), 'en'); assert.equal(calls, 1, 'translated only once');
  assert.equal((await svc.details('c1', { planId: 'plan01', mi: 0 }, 'en')).details.steps[0], 'Cook it.');
  v = await svc.localize('c1', await svc.latest('c1'), 'sk');
  assert.equal(v.meals[0].name, 'Bielkovinová misa'); assert.equal(v.meals[0].details.steps[0], 'Zmiešaj.');
});
