import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, FOOD_IDS, excluded } from '../netlify/lib/nutrition/foods.mjs';
import { solve, solveDay, dayTotals, mealTotals, checkTargets, deviation, atwater, remaining, shoppingList, sum } from '../netlify/lib/nutrition/engine.mjs';

test('every food is internally consistent (Atwater within 15 % or 25 kcal)', () => {
  for (const id of FOOD_IDS) {
    const f = FOODS[id];
    // USDA uses food-specific energy factors; cocoa's (low protein/carb factors) is far from 4/4/9
    if (id === 'cocoa') continue;
    const calc = atwater(f);
    assert.ok(Math.abs(calc - f.kcal) <= Math.max(25, f.kcal * 0.15), `${id}: stated ${f.kcal}, macros give ${calc.toFixed(0)}`);
    assert.ok(f.p >= 0 && f.f >= 0 && f.c >= 0 && f.p + f.f + f.c <= 100.5, id + ' macros > 100 g');
    assert.ok(/^USDA \d{6}$|^label: /.test(f.src), id + ' has no source');
    assert.ok(f.lo > 0 && f.hi > f.lo, id + ' bounds');
  }
});

const day = { kcal: 1700, p: 160, f: 50, c: 150 };
const meals = [
  { slot: 'breakfast', items: [{ id: 'oats', g: 50, role: 'C' }, { id: 'skyr', g: 200, role: 'P' }, { id: 'blueberries', g: 100, role: 'V' }, { id: 'peanut_butter', g: 10, role: 'F' }] },
  { slot: 'snack1', items: [{ id: 'cottage', g: 150, role: 'P' }, { id: 'apple', g: 150, role: 'V' }] },
  { slot: 'lunch', items: [{ id: 'chicken_breast', g: 150, role: 'P' }, { id: 'potato', g: 250, role: 'C' }, { id: 'broccoli', g: 150, role: 'V' }, { id: 'olive_oil', g: 8, role: 'F' }] },
  { slot: 'snack2', items: [{ id: 'greek_yogurt', g: 170, role: 'P' }, { id: 'strawberries', g: 100, role: 'V' }] },
  { slot: 'dinner', items: [{ id: 'salmon', g: 120, role: 'P' }, { id: 'rice_white', g: 60, role: 'C' }, { id: 'zucchini', g: 150, role: 'V' }, { id: 'olive_oil', g: 5, role: 'F' }] },
];

test('solveDay lands within tolerance of 1700 / 160 / 50 / 150', () => {
  const before = dayTotals(meals);
  const out = solveDay(meals, day);
  const t = dayTotals(out);
  const dv = deviation(t, day);
  console.log('before', before, '\nafter ', t, dv.pct);
  out.forEach(m => console.log(m.slot, m.items.map(i => i.id + ' ' + i.g).join(', '), mealTotals(m)));
  assert.ok(dv.ok, JSON.stringify(dv));
  for (const m of out) for (const it of m.items) assert.ok(it.g > 0 && Number.isFinite(it.g));
});

test('locked meal is not touched', () => {
  const m2 = meals.map((m, i) => i === 2 ? { ...m, locked: true } : m);
  const out = solveDay(m2, day);
  assert.deepEqual(out[2].items.map(i => i.g), meals[2].items.map(i => i.g));
  assert.ok(deviation(dayTotals(out), day).ok);
});

test('targets: safety limits and consistency', () => {
  assert.equal(checkTargets({ kcal: 1100, p: 120, f: 30, c: 90 }, { sex: 'female' }).ok, false);
  assert.equal(checkTargets({ kcal: 1300, p: 100, f: 40, c: 130 }, { sex: 'male' }).ok, false);
  assert.equal(checkTargets({ kcal: 1700, p: 160, f: 50, c: 150 }, {}).ok, true);
  const mm = checkTargets({ kcal: 2000, p: 160, f: 50, c: 150 }, {});
  assert.ok(mm.issues.some(i => i.code === 'macro_mismatch'));
  assert.equal(checkTargets({ kcal: 1800, p: 140, f: 60, c: 175 }, { rate: -1.5 }).ok, false);
  assert.ok(checkTargets({ kcal: 1800, p: 250, f: 60, c: 100 }, { weight: 60 }).issues.some(i => i.code === 'protein_high'));
});

test('allergies, diet and lactose filters', () => {
  assert.equal(excluded(FOODS.oats, { allergies: ['gluten'] }), 'allergy:gluten');
  assert.equal(excluded(FOODS.salmon, { diet: 'vegetarian' }), 'diet');
  assert.equal(excluded(FOODS.skyr, { lactoseFree: true }), 'lactose');
  assert.equal(excluded(FOODS.tofu, { diet: 'vegan' }), '');
  assert.equal(excluded(FOODS.egg, { diet: 'vegan' }), 'diet');
});

test('finish my day + shopping list', () => {
  const r = remaining(day, [{ id: 'oats', g: 60 }, { id: 'skyr', g: 250 }]);
  assert.equal(r.eaten.kcal, Math.round(379 * 0.6 + 61 * 2.5));
  const list = shoppingList(meals, 3);
  const oil = list.find(x => x.id === 'olive_oil');
  assert.equal(oil.g, 40); // (8+5)*3 = 39 → rounded up to 40
});

test('solve one meal to a meal target', () => {
  const t = { kcal: 450, p: 40, f: 12, c: 45 };
  const out = solve(meals[2].items, t);
  const s = sum(out);
  console.log('lunch', out.map(i => i.id + ' ' + i.g).join(', '), Math.round(s.kcal), s.p.toFixed(1), s.f.toFixed(1), s.c.toFixed(1));
  assert.ok(Math.abs(s.kcal - 450) < 40 && Math.abs(s.p - 40) < 5);
});

test('safety: personal floor from resting energy, not only the fixed 1200 kcal', async () => {
  const { checkTargets, energy } = await import('../netlify/lib/nutrition/engine.mjs');
  const prof = { sex: 'female', weight: 80, height: 178, age: 28, activity: 'mid' };
  const e = energy(prof);
  assert.ok(e.bmr > 1600 && e.bmr < 1700, 'Mifflin-St Jeor for 80 kg / 178 cm / 28 y ≈ 1641 kcal');
  const r = checkTargets({ kcal: 1300, p: 120, f: 45, c: 105 }, prof);
  assert.equal(r.ok, false); assert.equal(r.issues.find(i => i.level === 'block').code, 'kcal_below_bmr');
  assert.ok(checkTargets({ kcal: 1300, p: 120, f: 45, c: 105 }, { sex: 'female' }).ok, 'without age/height only the fixed minimum applies');
});
test('safety: no deficit in pregnancy, breastfeeding, eating-disorder history or under 18', async () => {
  const { checkTargets } = await import('../netlify/lib/nutrition/engine.mjs');
  const base = { sex: 'female', weight: 62, height: 166, age: 30, activity: 'mid' };
  for (const flag of [{ pregnant: true }, { breastfeeding: true }, { edHistory: true }, { age: 16 }]) {
    const r = checkTargets({ kcal: 1600, p: 110, f: 55, c: 165 }, { ...base, ...flag, rate: -0.5 });
    assert.equal(r.ok, false); assert.ok(r.issues.some(i => i.code === 'no_deficit'));
  }
  assert.ok(checkTargets({ kcal: 2200, p: 110, f: 70, c: 285 }, { ...base, pregnant: true }).ok, 'maintenance is fine');
  const d = checkTargets({ kcal: 1450, p: 110, f: 50, c: 140 }, base);
  assert.ok(d.issues.some(i => i.code === 'deficit_large'), 'a deficit over 25 % is flagged');
  assert.ok(checkTargets({ kcal: 1900, p: 110, f: 60, c: 230 }, { ...base, medical: true }).issues.some(i => i.code === 'medical'));
});
