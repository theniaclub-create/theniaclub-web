// THE NIA CLUB — member API: sign-in (code or one-time link), library, program, workout log,
// readiness check, report, MY NIA dashboard and optional daily trackers, data export and account deletion.
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { bump, peek, hashIp } from '../lib/store.mjs';
import {
  PRODUCTS, str, normEmail, emailOk, rid, get, put, del, listKeys, customerByEmail, customerByCode, saveCustomer,
  newSession, customerFromReq, endSession, newLink, useLink, publicCustomer, signDownload, deleteCustomer, publicOrder,
} from '../lib/club.mjs';
import { recoverMail, send, mailReady } from '../lib/mail.mjs';
import program from '../lib/programs/glute-architecture.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/club' };
const PROGRAMS = { 'glute-architecture': program };
const MAX_LOGIN_FAILS = 10;

const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 100) / 100 : null; };
const owns = (c, p) => !!(c && c.products && c.products[p]);

function cleanWorkout(b) {
  const day = ['A', 'B', 'C'].includes(b.day) ? b.day : null;
  const week = num(b.week, 1, 4);
  if (!day || !week) return null;
  const valid = new Set(program.days.find(d => d.key === day).exercises.flatMap(e => [e.code, ...(e.alternative ? [e.alternative.code] : [])]));
  const sets = {};
  for (const [code, arr] of Object.entries(b.sets || {}).slice(0, 20)) {
    if (!valid.has(code) || !Array.isArray(arr)) continue;
    const opt = (v, lo, hi) => v == null || v === '' ? null : num(v, lo, hi);   // an empty field stays empty, never 0
    sets[code] = arr.slice(0, 8).map(s => ({ kg: opt(s && s.kg, 0, 500), reps: opt(s && s.reps, 0, 100), rir: opt(s && s.rir, 0, 10), done: !!(s && s.done) }));
  }
  const swaps = {};
  for (const [code, v] of Object.entries(b.swaps || {}).slice(0, 20)) if (valid.has(code)) swaps[code] = str(v, 120);
  const notes = {};
  for (const [code, v] of Object.entries(b.notes || {}).slice(0, 20)) if (valid.has(code) || code === '_') notes[code] = str(v, 600);
  return { day, week, sets, swaps, notes, done: !!b.done, startedAt: num(b.startedAt, 0, 1e13) || Date.now() };
}

// Readiness: self-reported check-in. Not a diagnosis; pain or illness always points to recovery.
const R_KEYS = ['sleep', 'energy', 'soreness', 'stress', 'motivation'];
function readiness(a) {
  const v = {};
  for (const k of R_KEYS) { const n = num(a && a[k], 1, 5); if (n == null) return null; v[k] = n; }
  v.pain = !!(a && a.pain); v.ill = !!(a && a.ill);
  const score = R_KEYS.reduce((s, k) => s + v[k], 0) / R_KEYS.length;
  v.score = Math.round(score * 10) / 10;
  v.result = v.pain || v.ill ? 'recovery' : score >= 3.6 ? 'ready' : score >= 2.6 ? 'adjust' : 'recovery';
  return v;
}

function best(sets) {
  let b = null;
  for (const s of sets || []) if (s.done && s.kg != null && s.reps) if (!b || s.kg > b.kg || (s.kg === b.kg && s.reps > b.reps)) b = { kg: s.kg, reps: s.reps };
  return b;
}
function report(workouts, checks) {
  const done = workouts.filter(w => w.done).sort((a, b) => (a.doneAt || 0) - (b.doneAt || 0));
  const names = {};
  for (const d of program.days) for (const e of d.exercises) { names[e.code] = e.name; if (e.alternative) names[e.alternative.code] = e.alternative.name; }
  const ex = {};
  let setsDone = 0;
  for (const w of done) for (const [code, arr] of Object.entries(w.sets || {})) {
    const n = (arr || []).filter(s => s.done).length; setsDone += n; if (!n) continue;
    const b = best(arr); const e = ex[code] || (ex[code] = { code, name: names[code] || code, sessions: 0, first: null, last: null, top: null, rir: [] });
    e.sessions++;
    for (const s of arr) if (s.done && s.rir != null) e.rir.push(s.rir);
    if (b) { if (!e.first) e.first = { ...b, at: w.doneAt }; e.last = { ...b, at: w.doneAt }; if (!e.top || b.kg > e.top.kg || (b.kg === e.top.kg && b.reps > e.top.reps)) e.top = { ...b, at: w.doneAt }; }
  }
  const exercises = Object.values(ex).map(e => ({ ...e, rir: e.rir.length ? Math.round(e.rir.reduce((a, b) => a + b, 0) / e.rir.length * 10) / 10 : null }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const perWeek = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const w of done) perWeek[w.week] = (perWeek[w.week] || 0) + 1;
  const rc = { ready: 0, adjust: 0, recovery: 0 };
  for (const r of checks) rc[r.result] = (rc[r.result] || 0) + 1;
  return {
    workouts: done.length, planned: 12, setsDone, perWeek, firstAt: done[0]?.doneAt || null, lastAt: done.at(-1)?.doneAt || null,
    exercises, readiness: rc, checks: checks.length,
    notes: done.flatMap(w => Object.entries(w.notes || {}).filter(([, t]) => t).map(([code, text]) => ({ code, name: code === '_' ? '' : names[code] || code, text, at: w.doneAt, day: w.day, week: w.week }))).slice(-30),
  };
}

// MY NIA: optional daily trackers (only with explicit consent) and the dashboard summary.
const TRACKS = ['water', 'steps', 'sleep', 'mood', 'weight'];
const TRACK_RANGE = { water: [0, 20], steps: [0, 100000], sleep: [0, 16], mood: [1, 5], weight: [30, 250] };
const isoDay = t => new Date(t).toISOString().slice(0, 10);
function recentDay(d) {                       // the member's "today" may be the server's yesterday or tomorrow
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return null;
  const diff = Math.round((Date.parse(d) - Date.parse(today())) / 864e5);
  return diff >= -2 && diff <= 1 ? d : null;
}
function cleanPrefs(b, old) {
  const trackers = Array.isArray(b.trackers) ? TRACKS.filter(k => b.trackers.includes(k)) : (old.trackers || ['water', 'sleep', 'mood']);
  const goal = b.weekGoal == null ? old.weekGoal : (num(b.weekGoal, 1, 7) ?? old.weekGoal);
  return { hideNums: b.hideNums == null ? !!old.hideNums : !!b.hideNums, track: b.track == null ? !!old.track : !!b.track, trackers, weekGoal: goal ? Math.round(goal) : 3 };
}
function nextWorkout(ws) {
  const done = new Set(ws.filter(w => w.done).map(w => w.week + w.day));
  for (let wk = 1; wk <= 4; wk++) for (const d of ['A', 'B', 'C']) if (!done.has(wk + d)) return { week: wk, day: d };
  return null;
}
async function dashboard(c, day) {
  const prefs = cleanPrefs({}, c.prefs || {});
  const out = { prefs, today: recentDay(day) || today() };
  if (owns(c, 'glute-architecture')) {
    const ws = await loadAll(`w/${c.id}/`);
    const done = ws.filter(w => w.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    const open = ws.filter(w => !w.done).sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))[0];
    const ready = await get(`r/${c.id}/${today()}`) || await get(`r/${c.id}/${recentDay(day) || today()}`);
    out.program = {
      done: done.length, planned: 12, week7: done.filter(w => w.doneAt > Date.now() - 7 * 864e5).length,
      last: done[0] ? { day: done[0].day, week: done[0].week, at: done[0].doneAt } : null,
      next: nextWorkout(ws), open: open ? { id: open.id, day: open.day, week: open.week } : null,
      ready: ready ? ready.result : null,
      doneToday: done.some(w => isoDay(w.doneAt || 0) === (recentDay(day) || today())),
      daysSince: done[0] ? Math.floor((Date.now() - done[0].doneAt) / 864e5) : null,
    };
  }
  const nc = c.products && c.products['nutrition-concierge'];
  if (nc) {
    const prof = await get(`n/${c.id}/prof`);
    const t = prof && prof.targets && prof.targets.kcal ? prof.targets : null;
    out.nutrition = { targets: t ? { kcal: t.kcal, p: t.p, f: t.f, c: t.c } : null };
    const plans = (await loadAll(`n/${c.id}/plan/`)).filter(x => x.date === (recentDay(day) || today())).sort((a, b) => b.createdAt - a.createdAt);
    if (plans[0] && plans[0].dayTotals) {
      out.nutrition.today = { kcal: Math.round(plans[0].dayTotals.kcal), p: Math.round(plans[0].dayTotals.p), meals: (plans[0].meals || []).length };
      const pt = plans[0].targets;   // menu made for older targets: say so instead of showing two different days
      if (t && pt && pt.kcal && plans[0].mode !== 'finish' && (Math.abs(pt.kcal - t.kcal) / t.kcal > 0.03 || Math.abs((pt.p || 0) - t.p) > 5)) out.nutrition.today.old = { kcal: Math.round(pt.kcal), p: Math.round(pt.p || 0) };
    }
  }
  if (prefs.track) {
    const end = Date.parse(recentDay(day) || today());          // the member's own calendar day
    const days = Array.from({ length: 7 }, (_, i) => isoDay(end - (6 - i) * 864e5));
    out.logs = (await Promise.all(days.map(d => get(`d/${c.id}/${d}`)))).map((v, i) => ({ date: days[i], ...(v || {}) }));
  }
  out.adjust = ((await get(`ov/${c.id}/${out.today}`)) || {}).mode || null;
  out.brief = briefing(out);
  return out;
}

// YOUR DAILY BRIEFING: built only from what she logged or chose; every line says what it is based on.
// No AI, no invented numbers, no medical claims (a readiness check is her own answer, not a measurement).
function briefing(o) {
  const P = o.program, N = o.nutrition, adj = o.adjust, goal = (o.prefs && o.prefs.weekGoal) || 3;
  const log = (o.logs || []).find(l => l.date === o.today) || {};
  const b = { train: null, food: null, care: [], why: [] };
  if (adj === 'rest') b.train = { code: 'rest_chosen' };
  else if (P) {
    const nx = P.open || P.next;
    if (P.doneToday) b.train = { code: 'done_today' };
    else if (P.ready === 'recovery') b.train = { code: 'recover' };
    else if (!nx) b.train = { code: 'program_done' };
    else if (P.week7 >= goal && adj !== 'more') b.train = { code: 'goal_met', day: nx.day };
    else if (P.ready === 'adjust' || adj === 'light') b.train = { code: P.open ? 'continue_light' : 'light', day: nx.day, week: nx.week };
    else b.train = { code: P.open ? 'continue' : 'train', day: nx.day, week: nx.week };
    if (P.ready) b.why.push({ code: 'ready', v: P.ready });
    if (P.daysSince != null) b.why.push({ code: 'last', v: P.daysSince });
    b.why.push({ code: 'week', v: P.week7, goal });
  } else b.train = { code: 'move' };
  if (adj) b.why.push({ code: 'adjust', v: adj });
  if (N) {
    if (N.today && N.today.old && N.targets) b.food = { code: 'plan_old', kcal: N.today.kcal, was: N.today.old.kcal, now: N.targets.kcal, p: N.targets.p };
    else if (N.today) b.food = { code: 'plan_ready', kcal: N.today.kcal, p: N.today.p, meals: N.today.meals };
    else if (N.targets) b.food = { code: 'plan_needed', p: N.targets.p };
    else b.food = { code: 'targets_needed' };
  }
  if (log.sleep != null && log.sleep < 6.5) { b.care.push({ code: 'sleep_short', v: log.sleep }); b.why.push({ code: 'sleep', v: log.sleep }); }
  if (log.mood != null && log.mood <= 2) { b.care.push({ code: 'mood_low' }); b.why.push({ code: 'mood', v: log.mood }); }
  if (log.water != null && log.water >= 0) b.why.push({ code: 'water', v: log.water });
  return b;
}

async function loadAll(prefix) { const out = []; for (const k of await listKeys(prefix)) { const v = await get(k); if (v) out.push(v); } return out; }

export default observe('club', async (req, context) => {
  if (!originAllowed(req)) return json(403, { error: 'forbidden' });
  const url = new URL(req.url);
  const ipH = await hashIp(clientIp(req, context));
  try {
    if (req.method === 'GET') {
      const what = url.searchParams.get('what') || 'me';
      const c = await customerFromReq(req);
      if (!c) return json(401, { error: 'auth' });
      if (what === 'me') return json(200, { me: publicCustomer(c), mailReady: mailReady() });
      if (what === 'dash') return json(200, await dashboard(c, url.searchParams.get('day')));
      if (what === 'program') {
        const p = str(url.searchParams.get('id'), 40);
        if (!PROGRAMS[p] || !owns(c, p)) return json(403, { error: 'not_owned' });
        return json(200, { program: PROGRAMS[p] });
      }
      if (!owns(c, 'glute-architecture') && ['workouts', 'report', 'readiness'].includes(what)) return json(403, { error: 'not_owned' });
      if (what === 'workouts') return json(200, { workouts: (await loadAll(`w/${c.id}/`)).sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0)) });
      if (what === 'readiness') return json(200, { checks: (await loadAll(`r/${c.id}/`)).sort((a, b) => b.at - a.at).slice(0, 60) });
      if (what === 'report') return json(200, { report: report(await loadAll(`w/${c.id}/`), await loadAll(`r/${c.id}/`)), name: publicCustomer(c).name });
      if (what === 'export') {
        const orders = (await loadAll('o/')).filter(o => o.cid === c.id).map(publicOrder);
        const { codeKey, ...account } = c;
        const nutrition = { profile: await get(`n/${c.id}/prof`), plans: await loadAll(`n/${c.id}/plan/`), recipes: await loadAll(`n/${c.id}/book/`), list: await get(`n/${c.id}/list`) };
        const daily = await loadAll(`d/${c.id}/`);
        const body = JSON.stringify({ exportedAt: new Date().toISOString(), account, orders, daily, workouts: await loadAll(`w/${c.id}/`), readiness: await loadAll(`r/${c.id}/`), nutrition }, null, 1);
        return new Response(body, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="theniaclub-moje-data.json"', 'cache-control': 'no-store' } });
      }
      return json(400, { error: 'what' });
    }
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const b = await readJson(req, 60000);
    const action = str(b.action, 20);

    // ------------------------------------------------ sign-in
    if (action === 'login') {
      const failKey = `clf/${ipH}/${today()}`;
      if (await peek(failKey) >= MAX_LOGIN_FAILS) return json(429, { error: 'locked' });
      const email = normEmail(b.email);
      const c = emailOk(email) ? await customerByCode(b.code) : null;
      if (!c || c.email !== email) { await bump(failKey); await new Promise(r => setTimeout(r, 500)); return json(401, { error: 'wrong' }); }
      return json(200, { token: await newSession(c.id), me: publicCustomer(c) });
    }
    if (action === 'link') {
      if (await bump(`cll/${ipH}/${today()}`) > 40) return json(429, { error: 'rate' });
      const c = await useLink(b.token);
      if (!c) return json(401, { error: 'link' });
      return json(200, { token: await newSession(c.id), me: publicCustomer(c) });
    }
    if (action === 'recover') {
      const email = normEmail(b.email);
      if (!emailOk(email)) return json(400, { error: 'email' });
      if (await bump(`clr/${ipH}/${today()}`) > 10) return json(429, { error: 'rate' });
      if (!mailReady()) return json(200, { ok: true, mail: false });
      const c = await customerByEmail(email);
      // same answer whether or not the address has an account (no account probing)
      if (c && await bump(`clre/${c.id}/${today()}`) <= 3) await send(recoverMail(c, await newLink(c.id, 0.5)));
      return json(200, { ok: true, mail: true });
    }

    // ------------------------------------------------ signed-in actions
    const c = await customerFromReq(req);
    if (!c) return json(401, { error: 'auth' });
    if (action === 'logout') { await endSession(req); return json(200, { ok: true }); }
    if (action === 'download') {
      const p = str(b.product, 40), f = str(b.file, 10);
      if (!owns(c, p) || !PRODUCTS[p].files.some(x => x.id === f)) return json(403, { error: 'not_owned' });
      return json(200, { url: await signDownload(p, f, c.id) });
    }
    if (action === 'delete') {
      if (b.confirm !== 'ZMAZAT' && b.confirm !== 'DELETE') return json(400, { error: 'confirm' });
      await deleteCustomer(c);
      return json(200, { ok: true });
    }
    if (action === 'consent') {
      c.consent = { ...(c.consent || {}), logs: !!b.logs, logsAt: Date.now() };
      await saveCustomer(c);
      return json(200, { me: publicCustomer(c) });
    }
    if (action === 'prefs') {
      const old = c.prefs || {};
      const next = cleanPrefs(b, old);
      if (next.track && !old.track) next.trackAt = Date.now();
      else if (next.track) next.trackAt = old.trackAt;
      if (!next.track && old.track) for (const k of await listKeys(`d/${c.id}/`)) await del(k);   // consent withdrawn: the logs go too
      c.prefs = next;
      await saveCustomer(c);
      return json(200, await dashboard(c, b.day));
    }
    if (action === 'brief-adjust') {
      const date = recentDay(b.day) || today();
      const mode = ['light', 'rest', 'more'].includes(b.mode) ? b.mode : null;
      if (mode) await put(`ov/${c.id}/${date}`, { mode, at: Date.now() }); else await del(`ov/${c.id}/${date}`);
      return json(200, await dashboard(c, date));
    }
    if (action === 'log') {
      if (!(c.prefs && c.prefs.track)) return json(403, { error: 'consent' });
      const date = recentDay(b.date);
      if (!date) return json(400, { error: 'date' });
      const key = `d/${c.id}/${date}`;
      const doc = { ...((await get(key)) || {}), date, at: Date.now() };
      for (const k of TRACKS) {
        if (!(k in (b.values || {}))) continue;
        const v = b.values[k];
        if (v === null) { delete doc[k]; continue; }
        const n = num(v, TRACK_RANGE[k][0], TRACK_RANGE[k][1]);
        if (n == null) return json(400, { error: k });
        doc[k] = k === 'sleep' ? Math.round(n * 2) / 2 : k === 'weight' ? Math.round(n * 10) / 10 : Math.round(n);
      }
      await put(key, doc);
      return json(200, { log: doc });
    }
    if (!owns(c, 'glute-architecture')) return json(403, { error: 'not_owned' });
    if (action === 'workout') {
      const w = cleanWorkout(b.workout || {});
      if (!w) return json(400, { error: 'workout' });
      const wid = /^[A-Za-z0-9_-]{8,24}$/.test(b.workout.id || '') ? b.workout.id : rid(9);
      const key = `w/${c.id}/${wid}`;
      const prev = await get(key);
      if (!prev && (await listKeys(`w/${c.id}/`)).length >= 400) return json(400, { error: 'too_many' });
      const doc = { id: wid, ...w, savedAt: Date.now(), doneAt: w.done ? (prev && prev.doneAt) || Date.now() : null };
      await put(key, doc);
      return json(200, { workout: doc });
    }
    if (action === 'workout-delete') {
      const wid = str(b.id, 24); if (!/^[A-Za-z0-9_-]{8,24}$/.test(wid)) return json(400, { error: 'id' });
      await del(`w/${c.id}/${wid}`); return json(200, { ok: true });
    }
    if (action === 'readiness') {
      const r = readiness(b.answers);
      if (!r) return json(400, { error: 'answers' });
      const doc = { ...r, at: Date.now(), date: today() };
      await put(`r/${c.id}/${doc.date}`, doc);          // one check per day, the latest wins
      return json(200, { check: doc });
    }
    return json(400, { error: 'action' });
  } catch (e) {
    console.error('club error', e?.message);
    return json(e?.message === 'too_large' ? 413 : 500, { error: 'server' });
  }
});
