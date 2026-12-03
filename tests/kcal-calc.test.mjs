// Orientačný denný príjem: Mifflin-St Jeor (ženy) × aktivita, makrá sedia s energiou.
import test from 'node:test';
import assert from 'node:assert/strict';
await import('../site/assets/kcal-calc.js');
const { calc, check } = globalThis.NiaKcal;

test('výpočet podľa Mifflin-St Jeor a súlad makier s kcal', () => {
  const r = calc({ age: 30, height: 168, weight: 62, activity: 'mid' });
  // 10·62 + 6,25·168 − 5·30 − 161 = 1359; × 1,55 = 2106,45 → 2110 kcal
  assert.equal(r.bmr, 1359); assert.equal(r.tdee, 2106); assert.equal(r.kcal, 2110);
  assert.equal(r.p, 124);                             // 2,0 g × 62 kg pri strednej aktivite
  assert.equal(r.c, 246);
  assert.equal(r.f, 70);                              // 30 % z 2110 / 9
  assert.ok(Math.abs(r.fromMacros - r.kcal) <= 4, `${r.fromMacros} vs ${r.kcal}`);
  for (const a of ['low', 'mid', 'high']) for (const w of [45, 62, 85, 130]) for (const age of [18, 40, 75]) {
    const x = calc({ age, height: 165, weight: w, activity: a });
    assert.ok(x.ok && Math.abs(x.fromMacros - x.kcal) <= 4 && x.c > 0 && x.p === Math.round(w * x.protPerKg) && x.protPerKg >= 1.8 && x.protPerKg <= 2.5, JSON.stringify(x));
  }
});
test('bielkoviny 1,8–2,5 g na kg', () => {
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'low' }).p, 112);   // 1,8
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'high' }).p, 136);  // 2,2
  const r = calc({ age: 30, height: 168, weight: 62, activity: 'mid', protKg: '2.5' });
  assert.equal(r.p, 155); assert.equal(r.protAuto, false);
  assert.ok(Math.abs(r.fromMacros - r.kcal) <= 4);
  assert.equal(calc({ age: 30, height: 168, weight: 62, activity: 'mid', protKg: '0.8' }).p, 124); // mimo rozsahu → podľa aktivity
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
