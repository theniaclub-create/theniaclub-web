// EAT OUT WITH NIA + NIA COOKBOOK: real server logic with a fake model.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/nutrition.mjs';
import { ensureCustomer, newSession, fulfil, put, get, listKeys } from '../netlify/lib/club.mjs';
import { FOODS } from '../netlify/lib/nutrition/foods.mjs';

process.env.ANTHROPIC_API_KEY = 'sk-ant-test-' + 'x'.repeat(40);
const seen = [];
const MENU = {
  menu_lang: 'it',
  picks: [
    { kind: 'top', course: 'main', name: 'Grilovaný losos so zeleninou', orig: 'Salmone alla griglia', desc: 'Losos, grilovaná zelenina', why: 'Veľa bielkovín, ľahké.', tweaks: ['Olej zvlášť'], items: [['salmon', 160, 220], ['zucchini', 100, 180], ['olive_oil', 8, 20]], unsure: [] },
    { kind: 'protein', course: 'main', name: 'Kuracie prsia s ryžou', orig: 'Pollo con riso', desc: '', why: '', tweaks: [], items: [['chicken_breast', 180, 250], ['rice_white', 60, 90], ['olive_oil', 5, 15]], unsure: [] },
    { kind: 'craving', course: 'main', name: 'Cestoviny s parmezánom', orig: 'Pasta al parmigiano', desc: '', why: '', tweaks: [], items: [['pasta', 100, 140], ['parmesan', 15, 30], ['butter', 10, 25], ['made_up_food', 50, 60]], unsure: ['omáčka'] },
  ],
  extras: [{ course: 'dessert', name: 'Tiramisu', items: [['egg', 20, 40], ['mascarpone_x', 50, 80], ['dark_chocolate', 5, 10]], unsure: ['mascarpone'] }],
  allergy_note: '',
};
globalThis.fetch = async (url, o) => {
  const b = JSON.parse(o.body); const sys = b.system[0].text; const user = b.messages[0].content;
  seen.push({ sys: sys.slice(0, 40), user });
  let out;
  if (sys.includes('jedálny lístok') && JSON.stringify(user).includes('TRUNC')) return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(MENU).slice(0, 700) }], stop_reason: 'max_tokens', usage: { input_tokens: 10, output_tokens: 10 } }), { status: 200 });
  if (sys.includes('jedálny lístok')) out = MENU;
  else if (sys.includes('Napíš kuchársky text')) out = { steps: ['Krok 1 – 10 minút', 'Krok 2', 'Krok 3', 'Krok 4', 'Krok 5'], swaps: [], tip: 'Tip' };
  else if (sys.includes('Prevedieš text')) out = { items: [['oats', 120], ['banana', 240], ['skyr', 300]], unknown: ['škorica'] };
  else out = { meals: [{ slot: 'dinner', name: 'Podobné jedlo', taste: 'savory', time: 20, difficulty: 'easy', items: [['salmon', 150, 'P'], ['potato', 200, 'C'], ['broccoli', 150, 'V'], ['olive_oil', 8, 'F']] }], craved: [], missing: [] };
  return new Response(JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(out) }], usage: { input_tokens: 10, output_tokens: 10 } }), { status: 200 });
};

let TOKEN, CID;
const call = async (body, q) => {
  const r = await handler(new Request('https://theniaclub.com/api/nutrition' + (q ? '?' + q : ''), { method: body ? 'POST' : 'GET', headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + TOKEN }, body: body ? JSON.stringify(body) : undefined }));
  return { status: r.status, j: await r.json().catch(() => ({})) };
};
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]).toString('base64');
const PDF = Buffer.from('%PDF-1.4\n' + 'x'.repeat(200)).toString('base64');

test('setup member with profile', async () => {
  const c = await ensureCustomer('eatout@example.com', 'Eva Test', 'sk'); CID = c.id;
  await fulfil({ id: 'eo1', vs: '26000088', product: 'nutrition-concierge', amount: '19.90', email: c.email, name: c.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'test');
  TOKEN = await newSession(c.id);
  await put(`n/${CID}/prof`, { targets: { kcal: 1800, p: 130, f: 60, c: 185 }, allergies: ['nuts'], consent: true, diet: 'all' });
});

test('eat out: refuses empty requests and fake files', async () => {
  assert.equal((await call({ action: 'eatout' })).j.error, 'eatout_empty');
  assert.equal((await call({ action: 'eatout', files: [{ data: Buffer.from('<html>').toString('base64') }] })).j.error, 'file_type');
  assert.equal((await call({ action: 'eatout', files: [{ data: 'not base64 !!' }] })).j.error, 'file_type');
});

test('eat out: photo + PDF go to the model as image and document; numbers are ranges from USDA', async () => {
  const r = await call({ action: 'eatout', files: [{ data: JPEG }, { data: PDF }], craving: 'niečo krémové', opts: { dessert: true, wine: true }, eaten: [{ custom: { kcal: 600, p: 40, f: 20, c: 60 }, name: 'Raňajky' }] });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const last = seen.at(-1).user;
  assert.equal(last[0].type, 'image'); assert.equal(last[0].source.media_type, 'image/jpeg');
  assert.equal(last[1].type, 'document'); assert.equal(last[1].source.media_type, 'application/pdf');
  assert.match(last[2].text, /Alergie: orechy/);
  assert.deepEqual(r.j.picks.map(p => p.kind), ['top', 'protein', 'craving']);
  const top = r.j.picks[0];
  const lo = (160 * FOODS.salmon.kcal + 100 * FOODS.zucchini.kcal + 8 * FOODS.olive_oil.kcal) / 100;
  assert.ok(Math.abs(top.lo.kcal - lo) <= 1, 'low end computed from USDA values');
  assert.ok(top.hi.kcal > top.lo.kcal && top.mid.kcal > top.lo.kcal && top.mid.kcal < top.hi.kcal);
  assert.equal(r.j.rest.kcal, 1200, 'what she already ate is taken off');
  assert.equal(top.after.kcal, Math.round((1200 - top.mid.kcal) * 10) / 10);
  const crav = r.j.picks[2];
  assert.ok(!crav.items.some(i => i[0] === 'made_up_food'), 'unknown foods are dropped');
  assert.ok(crav.unsure.includes('omáčka'));
  assert.ok(crav.allergens.includes('milk'));
  assert.equal(r.j.extras.length, 1); assert.ok(r.j.wine.lo.kcal > 100 && r.j.wine.hi.kcal < 140);
  assert.equal(r.j.hasAllergies, true);
});

test('eat out: save for later and make it at home land in the cookbook', async () => {
  const dish = { name: 'Grilovaný losos', orig: 'Salmone', items: [['salmon', 160, 220], ['zucchini', 100, 180], ['olive_oil', 8, 20]], tweaks: ['Olej zvlášť'] };
  let r = await call({ action: 'eatout-save', dish });
  assert.equal(r.status, 200); assert.equal(r.j.recipe.source, 'restaurant'); assert.equal(r.j.recipe.estimate, true);
  assert.equal(r.j.recipe.items.find(i => i.id === 'salmon').g, 190);
  r = await call({ action: 'eatout-home', dish });
  assert.equal(r.status, 200); assert.equal(r.j.recipe.home, true);
  assert.equal(r.j.recipe.items.find(i => i.id === 'olive_oil').g, 7, 'home version uses half the restaurant oil');
  assert.equal(r.j.recipe.details.steps.length, 5);
});

test('cookbook: favourite, note, rating, cooked, tags, servings; variants are re-solved by the engine', async () => {
  const book = (await call(null, 'what=book')).j.book; const rec = book.find(x => x.home);
  let r = await call({ action: 'book-update', rid: rec.id, fav: true, note: 'Výborné', rating: 5, cooked: true, tags: ['dinner', 'protein', 'bogus'], servings: 2 });
  assert.equal(r.j.recipe.fav, true); assert.equal(r.j.recipe.rating, 5); assert.ok(r.j.recipe.cookedAt); assert.deepEqual(r.j.recipe.tags, ['dinner', 'protein']); assert.equal(r.j.recipe.servings, 2);
  r = await call({ action: 'book-variant', rid: rec.id, op: 'kcal', kcal: 400 });
  assert.equal(r.status, 200); assert.ok(Math.abs(r.j.recipe.totals.kcal - 400) <= 400 * 0.08, 'calories adjusted: ' + r.j.recipe.totals.kcal);
  r = await call({ action: 'book-variant', rid: rec.id, op: 'protein' });
  assert.ok(r.j.recipe.totals.p > rec.totals.p, 'more protein');
  r = await call({ action: 'book-list', rid: rec.id, servings: 2 });
  assert.ok(r.j.list.items.some(i => i.id === 'salmon'));
});

test('cookbook: lactose-free variant swaps lactose foods', async () => {
  const c = (await call({ action: 'eatout-save', dish: { name: 'Jogurt', items: [['yogurt', 150, 200], ['blueberries', 80, 100]] } })).j.recipe;
  const r = await call({ action: 'book-variant', rid: c.id, op: 'lactose' });
  assert.equal(r.status, 200);
  assert.ok(r.j.recipe.items.every(i => !FOODS[i.id].lac), JSON.stringify(r.j.recipe.items));
});

test('cookbook: own recipe is counted by the engine; similar recipe comes from the AI', async () => {
  let r = await call({ action: 'book-own', name: 'Moja kaša', ingredients: '120 g vločiek, 2 banány, 300 g skyru', steps: 'Uvar vločky.\nPridaj banán.', servings: 2, cat: 'breakfast' });
  assert.equal(r.status, 200, JSON.stringify(r.j)); assert.equal(r.j.recipe.source, 'own');
  assert.equal(r.j.recipe.items.find(i => i.id === 'oats').g, 60, 'per portion');
  assert.deepEqual(r.j.unknown, ['škorica']);
  r = await call({ action: 'book-similar', rid: r.j.recipe.id });
  assert.equal(r.status, 200, JSON.stringify(r.j)); assert.ok(r.j.recipe.fromRecipe);
});

test('cookbook: photo upload only for real images, removed with the recipe, private to the member', async () => {
  const rec = (await call(null, 'what=book')).j.book[0];
  assert.equal((await call({ action: 'book-photo', rid: rec.id, data: PDF })).j.error, 'file_type');
  let r = await call({ action: 'book-photo', rid: rec.id, data: JPEG });
  assert.ok(r.j.recipe.photo);
  r = await call(null, 'what=photo&id=' + rec.id); assert.equal(r.j.type, 'image/jpeg');
  const other = await ensureCustomer('other@example.com', 'Ina', 'sk');
  await fulfil({ id: 'eo2', vs: '26000089', product: 'nutrition-concierge', amount: '19.90', email: other.email, name: other.name, lang: 'sk', status: 'awaiting', method: 'transfer', createdAt: Date.now() }, 'test');
  const t2 = await newSession(other.id);
  const r2 = await handler(new Request('https://theniaclub.com/api/nutrition?what=photo&id=' + rec.id, { headers: { origin: 'https://theniaclub.com', authorization: 'Bearer ' + t2 } }));
  assert.equal(r2.status, 404, 'another member cannot see it');
  await call({ action: 'delete-recipe', rid: rec.id });
  assert.equal(await get(`n/${CID}/photo/${rec.id}`), null);
});

test('cookbook: swap an ingredient keeps the macros close', async () => {
  const c = (await call({ action: 'eatout-save', dish: { name: 'Kura s ryžou', items: [['chicken_breast', 150, 150], ['rice_white', 70, 70], ['broccoli', 150, 150]] } })).j.recipe;
  const o = await call({ action: 'book-swap', rid: c.id, ii: 0 });
  assert.ok(o.j.options.length > 0);
  const to = o.j.options.includes('turkey_breast') ? 'turkey_breast' : o.j.options[0];
  const r = await call({ action: 'book-swap', rid: c.id, ii: 0, to });
  assert.equal(r.j.recipe.items[0].id, to);
  assert.ok(Math.abs(r.j.recipe.totals.kcal - c.totals.kcal) / c.totals.kcal < 0.1);
});

test('eat out: a reply cut off by the token limit still gives the complete picks', async () => {
  const r = await call({ action: 'eatout', craving: 'TRUNC' });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.ok(r.j.picks.length >= 1);
});
