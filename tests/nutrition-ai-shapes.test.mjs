import test from 'node:test';
import assert from 'node:assert/strict';
import { makeService } from '../netlify/lib/nutrition/service.mjs';

function store() { const m = new Map(); return { get: async k => m.has(k) ? JSON.parse(m.get(k)) : null, put: async (k, v) => m.set(k, JSON.stringify(v)), del: async k => m.delete(k), listKeys: async p => [...m.keys()].filter(k => k.startsWith(p)) }; }
const slotOf = u => (u.match(/Vytvor presne tieto chody: ([^.]+)\./) || [])[1];
const T = { kcal: 1700, p: 160, f: 50, c: 150 };

test('accepts {meal:{…}}, a bare meal object and a translated slot name', async () => {
  let n = 0;
  const ai = async (sys, user) => {
    const slot = slotOf(user); n++;
    const meal = { name: 'Test ' + slot, taste: 'savory', time: 10, difficulty: 'easy', items: [['chicken_breast', 150, 'P'], ['rice_white', 60, 'C'], ['broccoli', 100, 'V']] };
    if (slot === 'breakfast') return '```json\n' + JSON.stringify({ meal: { ...meal, slot } }) + '\n```';
    if (slot === 'lunch') return JSON.stringify({ ...meal, slot: 'obed' });
    return JSON.stringify({ meals: [{ ...meal, slot }] });
  };
  const S = makeService({ ...store(), ai });
  const r = await S.createPlan('c1', { request: 'kura', targets: T, opts: { meals: 3 } }, 'sk');
  assert.ok(r.plan, JSON.stringify(r)); assert.equal(r.plan.meals.length, 3);
  assert.deepEqual(r.plan.meals.map(m => m.slot), ['breakfast', 'lunch', 'dinner']);
});

test('an unusable answer becomes a clear ai_bad error, never a crash', async () => {
  const ai = async (sys, user) => (slotOf(user) === 'lunch' ? 'Prepáč, neviem.' : JSON.stringify({ meals: [{ slot: slotOf(user), name: 'X', items: [['egg', 100, 'P'], ['bread_rye', 60, 'C']] }] }));
  const S = makeService({ ...store(), ai });
  await assert.rejects(() => S.createPlan('c1', { request: 'x', targets: T, opts: { meals: 3 } }, 'sk'), e => e.code === 'ai_bad' && /no_json: Prepáč, neviem. · lunch/.test(e.extra.ref));
});
