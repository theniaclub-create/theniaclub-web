// MY NIA dashboard: summary from existing data, optional trackers only with consent, withdrawal deletes logs.
import test from 'node:test';
import assert from 'node:assert/strict';
import club from '../netlify/functions/club.mjs';
import { ensureCustomer, newSession, saveCustomer, put, get, listKeys, deleteCustomer, customerByEmail } from '../netlify/lib/club.mjs';

let TOKEN, CID;
const call = async (method, q, body, tok = TOKEN) => {
  const r = await club(new Request('https://theniaclub.com/api/club' + (q ? '?' + q : ''), { method, headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined }));
  return { status: r.status, j: await r.json().catch(() => ({})) };
};
const day = (off = 0) => new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);

test('dashboard: empty account has prefs but no program, nutrition or logs', async () => {
  const c = await ensureCustomer('mynia@example.com', 'Ema Test', 'sk');
  CID = c.id; TOKEN = await newSession(c.id);
  const { status, j } = await call('GET', 'what=dash');
  assert.equal(status, 200);
  assert.deepEqual(j.prefs, { hideNums: false, track: false, trackers: ['water', 'sleep', 'mood'], weekGoal: 3 });
  assert.equal(j.program, undefined); assert.equal(j.nutrition, undefined); assert.equal(j.logs, undefined);
});

test('dashboard: program progress and next workout come from the workout log', async () => {
  const c = await customerByEmail('mynia@example.com');
  c.products = { 'glute-architecture': { at: Date.now() }, 'nutrition-concierge': { at: Date.now(), until: Date.now() + 864e5 } };
  await saveCustomer(c);
  await put(`w/${CID}/aaaaaaaa1`, { id: 'aaaaaaaa1', day: 'A', week: 1, sets: {}, done: true, doneAt: Date.now() - 2 * 864e5, startedAt: 1 });
  await put(`w/${CID}/aaaaaaaa2`, { id: 'aaaaaaaa2', day: 'B', week: 1, sets: {}, done: false, startedAt: Date.now() });
  await put(`n/${CID}/prof`, { targets: { kcal: 1800, p: 130, f: 60, c: 185 } });
  const { j } = await call('GET', 'what=dash');
  assert.equal(j.program.done, 1); assert.equal(j.program.week7, 1);
  assert.deepEqual(j.program.next, { week: 1, day: 'B' });
  assert.equal(j.program.open.id, 'aaaaaaaa2');
  assert.deepEqual(j.nutrition.targets, { kcal: 1800, p: 130, f: 60, c: 185 });
});

test('trackers: logging is refused without consent', async () => {
  const r = await call('POST', '', { action: 'log', date: day(), values: { water: 6 } });
  assert.equal(r.status, 403); assert.equal(r.j.error, 'consent');
});

test('trackers: with consent, values are validated, stored once per day and shown for 7 days', async () => {
  let r = await call('POST', '', { action: 'prefs', track: true, hideNums: true, trackers: ['water', 'mood', 'bogus'] });
  assert.equal(r.status, 200); assert.deepEqual(r.j.prefs.trackers, ['water', 'mood']); assert.equal(r.j.prefs.hideNums, true);
  assert.equal((await call('POST', '', { action: 'log', date: day(), values: { water: 99 } })).status, 400);
  assert.equal((await call('POST', '', { action: 'log', date: day(-30), values: { water: 3 } })).status, 400);
  assert.equal((await call('POST', '', { action: 'prefs', weekGoal: 9 })).j.prefs.weekGoal, 3, 'out-of-range goal falls back');
  assert.equal((await call('POST', '', { action: 'prefs', weekGoal: 4 })).j.prefs.weekGoal, 4);
  r = await call('POST', '', { action: 'log', date: day(), values: { weight: 61.37 } });
  assert.equal(r.j.log.weight, 61.4);
  r = await call('POST', '', { action: 'log', date: day(), values: { water: 6, mood: 4 } });
  assert.equal(r.status, 200); assert.equal(r.j.log.water, 6);
  r = await call('POST', '', { action: 'log', date: day(), values: { water: 7 } });
  assert.equal(r.j.log.mood, 4, 'a later save keeps the other values');
  const d = (await call('GET', 'what=dash')).j;
  assert.equal(d.logs.length, 7); assert.equal(d.logs.at(-1).water, 7);
});

test('trackers: withdrawing consent deletes the logs; export and account deletion include them', async () => {
  await call('POST', '', { action: 'log', date: day(), values: { water: 2 } });
  const ex = await club(new Request('https://theniaclub.com/api/club?what=export', { headers: { origin: 'https://theniaclub.com', authorization: 'Bearer ' + TOKEN } }));
  assert.ok((JSON.parse(await ex.text()).daily || []).length >= 1);
  await call('POST', '', { action: 'prefs', track: false });
  assert.equal((await listKeys(`d/${CID}/`)).length, 0);
  await call('POST', '', { action: 'prefs', track: true });
  await call('POST', '', { action: 'log', date: day(), values: { water: 1 } });
  await deleteCustomer(await customerByEmail('mynia@example.com'));
  assert.equal((await listKeys(`d/${CID}/`)).length, 0);
  assert.equal(await get(`c/${CID}`), null);
});

test('daily briefing: built from real data, explains itself, follows her adjustment', async () => {
  const c = await ensureCustomer('brief@example.com', 'Bea', 'sk');
  c.products = { 'glute-architecture': { at: Date.now() }, 'nutrition-concierge': { at: Date.now(), until: Date.now() + 864e5 } };
  await saveCustomer(c);
  const tok = await newSession(c.id);
  const q = async (method, qs, body) => { const r = await club(new Request('https://theniaclub.com/api/club' + (qs ? '?' + qs : ''), { method, headers: { origin: 'https://theniaclub.com', 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: body ? JSON.stringify(body) : undefined })); return r.json(); };
  await put(`n/${c.id}/prof`, { targets: { kcal: 1800, p: 130, f: 60, c: 185 } });
  let d = await q('GET', 'what=dash&day=' + day());
  assert.deepEqual(d.brief.train, { code: 'train', day: 'A', week: 1 });
  assert.deepEqual(d.brief.food, { code: 'plan_needed', p: 130 });
  assert.ok(d.brief.why.some(w => w.code === 'week' && w.v === 0 && w.goal === 3));
  await put(`r/${c.id}/${day()}`, { result: 'recovery', at: Date.now(), date: day() });
  d = await q('GET', 'what=dash&day=' + day());
  assert.equal(d.brief.train.code, 'recover', 'her own readiness answer leads');
  assert.ok(d.brief.why.some(w => w.code === 'ready' && w.v === 'recovery'));
  d = await q('POST', '', { action: 'brief-adjust', mode: 'rest', day: day() });
  assert.equal(d.adjust, 'rest'); assert.equal(d.brief.train.code, 'rest_chosen');
  d = await q('POST', '', { action: 'brief-adjust', mode: null, day: day() });
  assert.equal(d.adjust, null);
  await put(`n/${c.id}/plan/plantoday1`, { id: 'plantoday1', date: day(), createdAt: Date.now(), dayTotals: { kcal: 1795.4, p: 131.2 }, meals: [{}, {}, {}, {}] });
  d = await q('GET', 'what=dash&day=' + day());
  assert.deepEqual(d.brief.food, { code: 'plan_ready', kcal: 1795, p: 131, meals: 4 });
});

test('workout log: one id = one record (repeated Finish), sets as entered, each account sees only its own', async () => {
  const a = await ensureCustomer('ga-a@example.com', 'Ada', 'sk'), b = await ensureCustomer('ga-b@example.com', 'Bea', 'sk'), n = await ensureCustomer('ga-n@example.com', 'Nora', 'sk');
  a.products = { 'glute-architecture': { at: Date.now() } }; b.products = { 'glute-architecture': { at: Date.now() } }; await saveCustomer(a); await saveCustomer(b);
  const ta = await newSession(a.id), tb = await newSession(b.id), tn = await newSession(n.id);
  const w = { id: 'wkTest0001', day: 'A', week: 1, startedAt: Date.now(), sets: { L01: [{ kg: 60, reps: 10, done: true }, { kg: 60, reps: 9, done: true }, { kg: null, reps: null, done: false }] } };
  let r = await call('POST', '', { action: 'workout', workout: w }, ta); assert.equal(r.status, 200);
  for (let i = 0; i < 3; i++) { r = await call('POST', '', { action: 'workout', workout: { ...w, done: true } }, ta); assert.equal(r.j.workout.id, 'wkTest0001'); }
  const doneAt = r.j.workout.doneAt;
  r = await call('POST', '', { action: 'workout', workout: { ...w, done: true } }, ta); assert.equal(r.j.workout.doneAt, doneAt);   // the finish time does not move
  r = await call('GET', 'what=workouts', null, ta);
  assert.equal(r.j.workouts.length, 1); assert.deepEqual(r.j.workouts[0].sets.L01.map(s => [s.kg, s.reps, s.done]), [[60, 10, true], [60, 9, true], [null, null, false]]);
  r = await call('GET', 'what=workouts', null, tb); assert.equal(r.j.workouts.length, 0);               // B sees none of A's sets
  r = await call('POST', '', { action: 'workout', workout: { ...w, sets: {} } }, tb);                    // same id from B goes to B's own log
  assert.equal((await call('GET', 'what=workouts', null, ta)).j.workouts[0].sets.L01.length, 3);
  r = await call('GET', 'what=workouts', null, tn); assert.equal(r.status, 403);                         // no program bought, no log
  r = await call('GET', 'what=me', null, tn); assert.ok(!(r.j.me.library || []).some(p => p.id === 'glute-architecture'));
  r = await call('GET', 'what=me', null, ta); assert.ok(r.j.me.library.some(p => p.id === 'glute-architecture' && p.program && p.files.length));
});
