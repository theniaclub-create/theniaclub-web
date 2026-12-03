import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/nutrition.mjs';
import clubHandler from '../netlify/functions/club.mjs';
import { ensureCustomer, newSession, saveCustomer, fulfil, put, get } from '../netlify/lib/club.mjs';
import { dayTotals, deviation } from '../netlify/lib/nutrition/engine.mjs';

process.env.ANTHROPIC_API_KEY = 'sk-ant-test-' + 'x'.repeat(40);
const calls = [];
// fake Anthropic: answers by prompt type
globalThis.fetch = async (url, o) => {
  const b = JSON.parse(o.body); const sys = b.system[0].text; const user = b.messages[0].content;
  calls.push({ sys: sys.slice(0, 60), user });
  let out;
  if (sys.includes('Napíš kuchársky text')) out = { steps: ['Krok 1', 'Krok 2', 'Krok 3', 'Krok 4', 'Krok 5'], swaps: ['Skyr → grécky jogurt'], tip: 'NIA TIP: podávaj teplé.' };
  else if (sys.includes('Navrhni krátky')) { return new Response(JSON.stringify({ content: [{ type: 'text', text: 'Morčacie prsia so zemiakmi' }] }), { status: 200 }); }
  else if (sys.includes('Prevedieš text')) out = { items: [['oats', 60], ['banana', 120], ['skyr', 150]], unknown: ['kebab'] };
  else {
    const slots = (user.match(/Vytvor presne tieto chody: ([^.]+)\./) || [])[1].split(', ');
    const lib = {
      breakfast: { name: 'Skyr bowl s čučoriedkami', taste: 'sweet', time: 8, items: [['oats', 50, 'C'], ['skyr', 200, 'P'], ['blueberries', 100, 'V'], ['peanut_butter', 10, 'F']] },
      snack1: { name: 'Cottage & jablko', taste: 'sweet', time: 3, items: [['cottage', 150, 'P'], ['apple', 150, 'V']] },
      lunch: { name: 'Kuracie prsia so zemiakmi', taste: 'savory', time: 30, items: [['chicken_breast', 150, 'P'], ['potato', 250, 'C'], ['broccoli', 150, 'V'], ['olive_oil', 8, 'F'], ['salmon_xx', 50, 'P']] },
      snack2: { name: 'Jogurt s jahodami', taste: 'sweet', time: 3, items: [['greek_yogurt', 170, 'P'], ['strawberries', 100, 'V'], ['walnuts', 10, 'F']] },
      dinner: { name: 'Losos s ryžou', taste: 'savory', time: 25, items: [['salmon', 120, 'P'], ['rice_white', 60, 'C'], ['zucchini', 150, 'V'], ['olive_oil', 5, 'F']] },
      snack3: { name: 'Tvaroh s kakaom', taste: 'sweet', time: 3, items: [['tvaroh', 150, 'P'], ['cocoa', 5, 'A']] },
    };
    if (/hladov/i.test(user)) out = { safety: 'ed' };
    else out = { meals: slots.map(s => ({ slot: s, difficulty: 'easy', ...lib[s] })), craved: ['chicken_breast', 'potato', 'cottage'], missing: [] };
  }
  return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(out) }] }), { status: 200, headers: { 'content-type': 'application/json' } });
};

let TOKEN, CID;
const call = async (method, q, body, tok = TOKEN) => {
  const r = await handler(new Request('https://theniaclub.com/api/nutrition' + (q ? '?' + q : ''), { method, headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined }));
  return { status: r.status, j: await r.json().catch(() => ({})) };
};

test('access: not owned → 403, after purchase → 200', async () => {
  const c = await ensureCustomer('lucia@example.com', 'Lucia Test', 'sk');
  CID = c.id; TOKEN = await newSession(c.id);
  assert.equal((await call('GET', 'what=state')).status, 403);
  const order = { id: 'ord1', vs: '26000001', product: 'nutrition-concierge', amount: '19.90', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() };
  await fulfil(order, 'test');
  const r = await call('GET', 'what=state');
  assert.equal(r.status, 200); assert.ok(r.j.access.until > Date.now() + 80 * 864e5);
});

test('profile needs consent; unsafe targets are refused with a safer alternative', async () => {
  let r = await call('POST', '', { action: 'profile', profile: { targets: { kcal: 1700, p: 160, f: 50, c: 150 } } });
  assert.equal(r.j.error, 'consent');
  r = await call('POST', '', { action: 'profile', consent: true, profile: { targets: { kcal: 1700, p: 160, f: 50, c: 150 }, meals: 5, allergies: ['fish'], favorites: 'kura', dislikes: 'huby' } });
  assert.equal(r.status, 200); assert.equal(r.j.check.ok, true);
  r = await call('POST', '', { action: 'plan', request: 'čokoľvek', targets: { kcal: 1000, p: 100, f: 30, c: 80 } });
  assert.equal(r.j.error, 'unsafe_targets'); assert.ok(r.j.issues.some(i => i.code === 'kcal_low' && i.safer === 1200));
});

let PLAN;
test('craving plan: foods from DB only, allergen removed, totals on target', async () => {
  const r = await call('POST', '', { action: 'plan', mode: 'craving', request: 'Dnes mám chuť na cottage cheese, kuracie mäso a zemiaky. Vytvor mi jedálniček na celý deň.' });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  PLAN = r.j.plan;
  assert.equal(PLAN.meals.length, 5);
  // fish allergy: salmon must be gone, the unknown id too
  assert.ok(!PLAN.meals.some(m => m.items.some(i => i.id === 'salmon')));
  assert.ok(PLAN.warnings.some(w => w.code === 'substituted' && w.id === 'salmon'), JSON.stringify(PLAN.warnings));
  assert.ok(PLAN.warnings.some(w => w.code === 'unknown_food'));
  const dv = deviation(dayTotals(PLAN.meals), PLAN.targets);
  console.log('plan totals', PLAN.dayTotals, dv.pct, PLAN.warnings.map(w => w.code).join(','));
  assert.ok(Math.abs(dv.pct.kcal) <= 6 && Math.abs(dv.pct.p) <= 8, JSON.stringify(dv));
  assert.ok(PLAN.meals.every(m => m.totals && Array.isArray(m.allergens)));
});

test('ED signal: no plan, no numbers', async () => {
  const r = await call('POST', '', { action: 'plan', request: 'chcem hladovať celý deň' });
  assert.equal(r.j.safety, 'ed'); assert.equal(r.j.plan, undefined);
});

test('details, swap, lock + regenerate the rest, portion + rebalance, replace', async () => {
  let r = await call('POST', '', { action: 'details', planId: PLAN.id, mi: 2 });
  assert.equal(r.j.details.steps.length, 5);
  r = await call('POST', '', { action: 'swap', planId: PLAN.id, mi: 2, ii: 0 });
  assert.ok(r.j.options.includes('turkey_breast') && !r.j.options.includes('salmon'));
  const before = PLAN.meals[2].totals;
  r = await call('POST', '', { action: 'swap', planId: PLAN.id, mi: 2, ii: 0, to: 'turkey_breast' });
  const after = r.j.plan.meals[2].totals;
  assert.equal(r.j.plan.meals[2].items[0].id, 'turkey_breast');
  assert.equal(r.j.plan.meals[2].name, 'Morčacie prsia so zemiakmi');
  { const t = dayTotals(r.j.plan.meals); assert.ok(Math.abs(t.p - r.j.plan.targets.p) / r.j.plan.targets.p < 0.08, 'day protein stays on target ' + JSON.stringify(t)); }
  assert.ok(Math.abs(after.kcal - before.kcal) < 40 && Math.abs(after.p - before.p) < 5, JSON.stringify({ before, after }));
  assert.equal(r.j.plan.meals[2].details, null);
  r = await call('POST', '', { action: 'lock', planId: PLAN.id, mi: 2, locked: true });
  const lockedItems = JSON.stringify(r.j.plan.meals[2].items);
  r = await call('POST', '', { action: 'plan', from: PLAN.id, request: 'iné jedlá' });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const p2 = r.j.plan;
  assert.equal(JSON.stringify(p2.meals.find(m => m.slot === 'lunch').items), lockedItems);
  r = await call('POST', '', { action: 'portion', planId: p2.id, mi: 0, mult: 1.5, rebalance: true });
  const dv = deviation(r.j.plan.dayTotals, r.j.plan.targets);
  assert.ok(Math.abs(dv.pct.kcal) <= 6, JSON.stringify(dv));
  r = await call('POST', '', { action: 'replace', planId: p2.id, mi: 4 });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  r = await call('POST', '', { action: 'replace', planId: p2.id, mi: 2 });
  assert.equal(r.j.error, 'locked');
  PLAN = p2;
});

test('cookbook, shopping list, history, restore, finish my day, meal prep', async () => {
  const meal = (await call('GET', 'what=plan&id=' + PLAN.id)).j.plan.meals[0];   // the version on her screen
  let r = await call('POST', '', { action: 'save-recipe', planId: PLAN.id, mi: 0 });
  const rid = r.j.recipe.id;
  // the saved copy is exactly the meal she saw, method included (fetched first if it wasn't loaded yet)
  assert.deepEqual(r.j.recipe.items.map(it => [it.id, it.g]), meal.items.map(it => [it.id, it.g]));
  assert.equal(r.j.recipe.totals.kcal, meal.totals.kcal); assert.equal(r.j.recipe.servings, meal.servings || 1);
  assert.ok(r.j.recipe.details && r.j.recipe.details.steps.length >= 3);
  // a second tap (or a tap after reload) returns the same recipe, never a copy
  r = await call('POST', '', { action: 'save-recipe', planId: PLAN.id, mi: 0 });
  assert.equal(r.j.recipe.id, rid); assert.equal(r.j.existing, true);
  r = await call('GET', 'what=state'); assert.equal(r.j.plan.meals[0].saved.rid, rid);
  r = await call('GET', 'what=book'); assert.equal(r.j.book.length, 1); assert.equal(r.j.book[0].id, rid);
  // another client sees none of it
  const other = await ensureCustomer('eva@example.com', 'Eva Test', 'sk'); const otok = await newSession(other.id);
  await fulfil({ id: 'ord2', vs: '26000002', product: 'nutrition-concierge', amount: '19.90', email: other.email, name: other.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'test');
  r = await call('GET', 'what=book', null, otok); assert.equal(r.status, 200); assert.equal(r.j.book.length, 0);
  r = await call('POST', '', { action: 'book-update', rid, note: 'cudzia' }, otok); assert.equal(r.j.error, 'recipe');
  r = await call('POST', '', { action: 'save-recipe', planId: PLAN.id, mi: 0 }, otok); assert.ok(r.status >= 400);
  r = await call('GET', 'what=book'); assert.equal(r.j.book.length, 1); assert.equal(r.j.book[0].note, undefined);
  r = await call('POST', '', { action: 'use-recipe', rid, planId: PLAN.id, slot: 'snack3' });
  assert.ok(r.j.plan.meals.some(m => m.slot === 'snack3'));
  r = await call('POST', '', { action: 'list-add', planId: PLAN.id });
  assert.ok(r.j.list.items.length > 5);
  const items = r.j.list.items.map((it, i) => ({ ...it, checked: i === 0 })).concat([{ text: 'Citrón' }]);
  r = await call('POST', '', { action: 'list-set', items });
  assert.equal(r.j.list.items[0].checked, true); assert.equal(r.j.list.items.at(-1).text, 'Citrón');
  r = await call('GET', 'what=history'); assert.ok(r.j.history.length >= 2);
  r = await call('POST', '', { action: 'restore', planId: r.j.history.at(-1).id }); assert.ok(r.j.plan.restoredFrom);
  // finish my day
  r = await call('POST', '', { action: 'parse-eaten', text: 'ráno ovsené vločky s banánom a skyr, na obed kebab' });
  assert.deepEqual(r.j.unknown, ['kebab']);
  const eaten = r.j.items.concat([{ custom: { kcal: 650, p: 30, f: 30, c: 60 }, name: 'Kebab' }]);
  r = await call('POST', '', { action: 'plan', mode: 'finish', eaten, slots: ['snack2', 'dinner'], request: 'niečo slané' });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.equal(r.j.plan.meals.length, 2);
  const dv = deviation(r.j.plan.dayTotals, r.j.plan.targets);
  console.log('finish day', r.j.plan.eatenTotals, r.j.plan.dayTotals, dv.pct);
  assert.ok(Math.abs(dv.pct.kcal) <= 8, JSON.stringify(dv));
  // meal prep
  r = await call('POST', '', { action: 'plan', mode: 'mealprep', request: 'meal prep na 3 dni', opts: { days: 3, meals: 3 } });
  assert.equal(r.j.plan.servings, 3);
  r = await call('POST', '', { action: 'list-set', items: [] });
  r = await call('POST', '', { action: 'list-add', planId: r.j.plan ? r.j.plan.id : (await call('GET', 'what=history')).j.history[0].id });
});

test('export and account delete remove nutrition data', async () => {
  const ex = await handler(new Request('https://theniaclub.com/api/nutrition?what=export', { headers: { origin: 'https://theniaclub.com', authorization: 'Bearer ' + TOKEN } }));
  const j = await ex.json(); assert.ok(j.nutrition.profile && j.nutrition.plans.length);
  const r = await clubHandler(new Request('https://theniaclub.com/api/club', { method: 'POST', headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ action: 'delete', confirm: 'ZMAZAT' }) }), {});
  assert.equal(r.status, 200);
  assert.equal(await get(`n/${CID}/prof`), null);
});

test('expired access is refused', async () => {
  const c = await ensureCustomer('old@example.com', 'Old', 'sk');
  c.products = { 'nutrition-concierge': { at: Date.now() - 100 * 864e5 } }; await saveCustomer(c);
  const tok = await newSession(c.id);
  const r = await call('GET', 'what=state', null, tok);
  assert.equal(r.j.error, 'expired');
});

test('menu made for older targets: retarget keeps the meals, re-solves grams to the profile targets', async () => {
  const c = await ensureCustomer('retarget@example.com', 'Rita Test', 'sk'); const tok = await newSession(c.id);
  await fulfil({ id: 'ordRt', vs: '26000009', product: 'nutrition-concierge', amount: '19.90', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'test');
  const rc = (m, q, bd) => call(m, q, bd, tok);
  let r = await rc('POST', '', { action: 'profile', consent: true, profile: { targets: { kcal: 1690, p: 160, f: 50, c: 150 }, meals: 5 } });
  r = await rc('POST', '', { action: 'plan', request: 'kuracie a zemiaky' }); assert.ok(r.j.plan, JSON.stringify(r.j)); const plan = r.j.plan; assert.equal(plan.targets.kcal, 1690);
  r = await rc('POST', '', { action: 'profile', consent: true, profile: { targets: { kcal: 2590, p: 185, f: 86, c: 269 }, meals: 5 } });
  r = await rc('POST', '', { action: 'retarget', planId: plan.id });
  assert.equal(r.j.plan.targets.kcal, 2590);
  assert.deepEqual(r.j.plan.meals.map(m => m.name), plan.meals.map(m => m.name));
  assert.ok(Math.abs(r.j.plan.dayTotals.kcal - 2590) / 2590 < 0.06, String(r.j.plan.dayTotals.kcal));
  assert.ok(r.j.plan.dayTotals.p > plan.dayTotals.p + 15);
});
