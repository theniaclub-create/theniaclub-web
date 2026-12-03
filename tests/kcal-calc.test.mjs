// Orientačný denný príjem: Mifflin-St Jeor (ženy) × aktivita, makrá sedia s energiou.
import test from 'node:test';
import assert from 'node:assert/strict';
await import('../site/assets/kcal-calc.js');
const { calc, check } = globalThis.NiaKcal;

test('výpočet podľa Mifflin-St Jeor a súlad makier s kcal', () => {
  const r = calc({ age: 30, height: 168, weight: 62, activity: 'mid' });
  // 10·62 + 6,25·168 − 5·30 − 161 = 1359; × 1,55 = 2106,45 → 2110 kcal
  assert.equal(r.bmr, 1359); assert.equal(r.tdee, 2106); assert.equal(r.kcal, 2110);
  assert.equal(r.p, 155);                             // 2,5 g × 62 kg pri strednej aktivite
  assert.equal(r.c, 215);
  assert.equal(r.f, 70);                              // 30 % z 2110 / 9
  assert.ok(Math.abs(r.fromMacros - r.kcal) <= 4, `${r.fromMacros} vs ${r.kcal}`);
  for (const a of ['low', 'mid', 'high']) for (const w of [45, 62, 85, 130]) for (const age of [18, 40, 75]) {
    const x = calc({ age, height: 165, weight: w, activity: a });
    assert.ok(x.ok && Math.abs(x.fromMacros - x.kcal) <= 4 && x.c > 0 && x.p === Math.round(w * x.protPerKg) && x.protPerKg >= 2 && x.protPerKg <= 3, JSON.stringify(x));
  }
});
test('bielkoviny 2,0–3,0 g na kg', () => {
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'low' }).p, 124);   // 2,0
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'high' }).p, 186);  // 3,0
  const r = calc({ age: 30, height: 168, weight: 62, activity: 'mid', protKg: '2.2' });
  assert.equal(r.p, 136); assert.equal(r.protAuto, false);
  assert.ok(Math.abs(r.fromMacros - r.kcal) <= 4);
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'mid', protKg: '0.8' }).p, 155); // mimo rozsahu → podľa aktivity
});
test('neplatné vstupy, neplnoleté a špeciálne situácie', () => {
  assert.equal(calc({ age: 16, height: 165, weight: 55, activity: 'mid' }).error, 'minor');
  assert.equal(calc({ age: 30, height: 90, weight: 55, activity: 'mid' }).error, 'height');
  assert.equal(calc({ age: 30, height: 165, weight: '', activity: 'mid' }).error, 'weight');
  assert.equal(calc({ age: '30', height: '165', weight: '62,5', activity: 'low' }).ok, true);
  assert.equal(calc({ age: 30, height: 165, weight: 62, activity: 'mid', special: true }).error, 'special');
});
test('kontrola známeho cieľa', () => {
  assert.equal(check({ kcal: 1800, p: 120, f: 60, c: 195 }).ok, true);     // 480 + 540 + 780 = 1800
  assert.equal(check({ kcal: 1800, p: 120, f: 60, c: 100 }).ok, false);
});
test('denný príjem z makier: 4 / 9 / 4, čiarka aj bodka, nula, záporné', () => {
  const { fromMacros } = globalThis.NiaKcal;
  assert.equal(fromMacros({ p: '160', f: '50', c: '150' }).kcal, 1690);
  assert.equal(fromMacros({ p: '160', f: '60', c: '150' }).kcal, 1780);
  assert.equal(fromMacros({ p: '52,5', f: '10.25', c: '0' }).kcal, 302);   // 210 + 92,25 + 0 → zaokrúhli až výsledok
  assert.equal(fromMacros({ p: '0', f: '0', c: '0' }).kcal, 0);
  assert.deepEqual(fromMacros({ p: '160', f: '', c: '150' }).missing, ['f']);
  assert.equal(fromMacros({ p: '160', f: '', c: '150' }).ok, false);
  assert.deepEqual(fromMacros({ p: '-5', f: '50', c: '150' }).neg, ['p']);
  assert.deepEqual(fromMacros({ p: 'abc', f: '50', c: '150' }).bad, ['p']);
});
test('cieľ: redukcia −20 % (nie pod pokojový výdaj, bielkoviny aspoň 2,5), naberanie +10 %', () => {
  const base = { age: 30, height: 168, weight: 62, activity: 'low' };   // bmr 1359, tdee 1902,6
  const keep = calc(base), cut = calc({ ...base, goal: 'cut' }), gain = calc({ ...base, goal: 'gain' });
  assert.equal(keep.kcal, 1900); assert.equal(keep.goal, 'keep');
  assert.equal(cut.kcal, 1520);                                     // 1902,6 × 0,8
  assert.equal(cut.p, 155); assert.equal(cut.protRaised, true);     // 2,0 → 2,5 g × 62
  assert.equal(gain.kcal, 2090); assert.equal(gain.p, 124);
  for (const x of [cut, gain]) assert.ok(Math.abs(x.fromMacros - x.kcal) <= 4 && x.c > 0);
  const small = calc({ age: 99, height: 150, weight: 45, activity: 'low', goal: 'cut' });   // bmr 1200,5 → podlaha
  assert.equal(small.floored, true); assert.ok(small.kcal >= 1200);
  assert.equal(calc({ ...base, goal: 'cut', protKg: '3' }).p, 186);  // vyššia voľba ostáva
});
