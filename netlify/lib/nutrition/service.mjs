// NIA AI | Nutrition Concierge — business logic over the member store.
// Keys (club store): n/<cid>/prof profile · n/<cid>/plan/<pid> day plans · n/<cid>/book/<rid> cookbook
//                    n/<cid>/list shopping list
// Storage functions are passed in (get/put/del/listKeys) so tests can run on an in-memory map.
import { FOODS, FOOD_IDS, ALLERGENS, DIETS, excluded, allowedFoods } from './foods.mjs';
import { solve, solveDay, dayTotals, mealTotals, checkTargets, deviation, mealTargets, slotsFor, remaining, shoppingList, sum, roundNut } from './engine.mjs';
import { claude, parseJson, planPrompt, planUser, detailsPrompt, detailsUser, eatenPrompt, edSignal, slotName } from './ai.mjs';

export const MODES = ['craving', 'fridge', 'macro', 'finish', 'mealprep', 'quick', 'budget'];
const SLOTS = ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'];
const str = (v, n) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\u0000/g, '').trim().slice(0, n);
const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
const rid = (n = 9) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64url');
const r1 = n => Math.round(n * 10) / 10;


// food groups that can stand in for each other (swaps, allergy substitutes)
const NEAR = { meat: ['meat', 'fish', 'egg', 'plantp'], fish: ['fish', 'meat', 'plantp'], egg: ['egg', 'dairy', 'plantp'], plantp: ['plantp', 'legume', 'dairy'], dairy: ['dairy', 'egg', 'plantp'],
  cheese: ['cheese'], milk: ['milk'], starch: ['starch', 'grain', 'bread'], grain: ['grain', 'starch', 'legume', 'bread'], bread: ['bread', 'grain'], legume: ['legume', 'grain'],
  fruit: ['fruit'], veg: ['veg'], fatfood: ['fatfood', 'nut', 'oil'], oil: ['oil', 'fatfood'], nut: ['nut', 'seed', 'fatfood'], seed: ['seed', 'nut'], sweet: ['sweet'] };
const nearCats = fd => NEAR[fd.cat] || [fd.cat];
// best allowed stand-in for an excluded food: closest group first, then most similar protein share, then cheaper
function substitute(fd, prefs, taken) {
  const cats = nearCats(fd);
  const share = f => f.kcal ? f.p * 4 / f.kcal : 0;
  const c = FOOD_IDS.map(id => FOODS[id]).filter(f => f.id !== fd.id && cats.includes(f.cat) && !excluded(f, prefs) && !taken.includes(f.id));
  c.sort((a, b) => cats.indexOf(a.cat) - cats.indexOf(b.cat) || Math.abs(share(a) - share(fd)) - Math.abs(share(b) - share(fd)) || a.tier - b.tier);
  return c[0] || null;
}

export class NError extends Error { constructor(code, extra) { super(code); this.code = code; this.extra = extra; } }

// ---------------------------------------------------------------- profile
export function cleanProfile(b) {
  const t = b.targets || {};
  const p = {
    targets: { kcal: num(t.kcal, 0, 6000), p: num(t.p, 0, 500), f: num(t.f, 0, 400), c: num(t.c, 0, 900) },
    meals: num(b.meals, 2, 6) || 5,
    sex: b.sex === 'male' ? 'male' : 'female',
    weight: num(b.weight, 30, 300),
    rate: num(b.rate, -3, 2),
    age: num(b.age, 14, 100),
    height: num(b.height, 120, 230),
    activity: ['low', 'mid', 'high'].includes(b.activity) ? b.activity : 'mid',
    pregnant: !!b.pregnant,
    breastfeeding: !!b.breastfeeding,
    edHistory: !!b.edHistory,
    medical: !!b.medical,
    allergies: (Array.isArray(b.allergies) ? b.allergies : []).filter(a => ALLERGENS.includes(a)),
    lactoseFree: !!b.lactoseFree,
    glutenFree: !!b.glutenFree,
    intolerances: str(b.intolerances, 200),
    diet: Object.keys(DIETS).includes(b.diet) ? b.diet : 'all',
    favorites: str(b.favorites, 300),
    dislikes: str(b.dislikes, 300),
    avoid: (Array.isArray(b.avoid) ? b.avoid : []).filter(id => FOODS[id]).slice(0, 40),
    budget: ['low', 'mid', 'any'].includes(b.budget) ? b.budget : 'any',
    maxTime: [10, 15, 20, 30, 45, 60].includes(+b.maxTime) ? +b.maxTime : 30,
  };
  for (const k of ['kcal', 'p', 'f', 'c']) if (p.targets[k] == null) p.targets[k] = 0;
  return p;
}

// Read recipe text from a model answer: tolerant of other key names, objects instead of strings,
// and an answer cut off mid-way (the finished steps are still used).
export function readDetails(raw) {
  const j = parseJson(raw) || {};
  const pick = (...ks) => { for (const k of ks) if (j[k] != null) return j[k]; };
  const txt = x => typeof x === 'string' ? x : x && typeof x === 'object' ? (x.text || x.step || x.popis || x.krok || Object.values(x).find(v => typeof v === 'string') || '') : '';
  let steps = pick('steps', 'kroky', 'postup', 'instructions');
  steps = Array.isArray(steps) ? steps.map(txt) : typeof steps === 'string' ? steps.split(/\n+|(?<=\.)\s+(?=\d+[.)]\s)/) : [];
  if (!steps.filter(Boolean).length) {           // cut-off JSON: take the finished strings after "steps"
    const m = String(raw || '').match(/"(?:steps|kroky|postup)"\s*:\s*\[([\s\S]*)/);
    if (m) steps = [...m[1].split(']')[0].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x => { try { return JSON.parse('"' + x[1] + '"'); } catch { return x[1]; } });
  }
  steps = steps.map(x => String(x || '').replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
  if (!steps.length) return null;
  const sw = pick('swaps', 'alternativy', 'alternatívy', 'zameny', 'zámeny');
  const steps5 = steps.slice(0, 5).map(x => x.slice(0, 240)); while (steps5.length < 5) steps5.push('');
  return { steps: steps5, swaps: (Array.isArray(sw) ? sw.map(txt) : []).filter(Boolean).slice(0, 3).map(x => String(x).slice(0, 100)), tip: String(txt(pick('tip', 'nia_tip', 'NIA_TIP')) || '').slice(0, 300) };
}

export function makeService(S) {
  const K = cid => ({ prof: `n/${cid}/prof`, plan: id => `n/${cid}/plan/${id}`, plans: `n/${cid}/plan/`, book: id => `n/${cid}/book/${id}`, books: `n/${cid}/book/`, list: `n/${cid}/list` });

  async function getProfile(cid) { return (await S.get(K(cid).prof)) || null; }
  async function saveProfile(cid, body) {
    if (body.consent !== true) throw new NError('consent');
    const p = cleanProfile(body.profile || {});
    const chk = checkTargets(p.targets, p);
    const doc = { ...p, consent: true, consentAt: Date.now(), updatedAt: Date.now() };
    await S.put(K(cid).prof, doc);
    return { profile: doc, check: chk };
  }
  async function deleteProfile(cid) { await S.del(K(cid).prof); }

  // ---------------------------------------------------------------- plans
  async function loadPlan(cid, pid) {
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(String(pid || ''))) throw new NError('plan');
    const p = await S.get(K(cid).plan(pid)); if (!p) throw new NError('plan'); return p;
  }
  async function savePlan(cid, plan) {
    plan.updatedAt = Date.now();
    finalize(plan);
    await S.put(K(cid).plan(plan.id), plan);
    // keep the 30 newest plans
    const keys = await S.listKeys(K(cid).plans);
    if (keys.length > 30) {
      const all = (await Promise.all(keys.map(k => S.get(k)))).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
      for (const old of all.slice(30)) await S.del(K(cid).plan(old.id));
    }
    return plan;
  }
  function finalize(plan) {
    const totals = dayTotals(plan.meals);
    const eaten = plan.eaten && plan.eaten.length ? roundNut(sum(plan.eaten)) : null;
    const all = eaten ? roundNut(Object.fromEntries(['kcal', 'p', 'f', 'c', 'fib'].map(k => [k, totals[k] + eaten[k]]))) : totals;
    plan.totals = totals; plan.eatenTotals = eaten; plan.dayTotals = all;
    plan.deviation = plan.targets && plan.targets.kcal ? deviation(all, plan.targets) : null;
    plan.meals.forEach(m => { m.totals = mealTotals(m); m.allergens = [...new Set(m.items.flatMap(it => FOODS[it.id] ? FOODS[it.id].al : []))]; });
    return plan;
  }

  function targetsFrom(body, prof) {
    const t = body.targets && body.targets.kcal ? body.targets : prof && prof.targets;
    if (!t || !t.kcal) throw new NError('targets');
    const chk = checkTargets(t, { ...(prof || {}), ...(body.person || {}) });
    if (!chk.ok) throw new NError('unsafe_targets', { issues: chk.issues });
    return chk;
  }
  function prefsFrom(body, prof) {
    const b = body.opts || {};
    const base = prof ? { ...prof } : cleanProfile(body.profile || {});
    // one-off options for this request override the saved profile
    if (b.meals) base.meals = num(b.meals, 2, 6) || base.meals;
    if (b.maxTime) base.maxTime = [10, 15, 20, 30, 45, 60].includes(+b.maxTime) ? +b.maxTime : base.maxTime;
    if (b.budget) base.budget = b.budget === 'low' ? 'low' : base.budget;
    base.taste = ['sweet', 'savory', 'mix'].includes(b.taste) ? b.taste : 'mix';
    base.days = num(b.days, 1, 5) || 1;
    return base;
  }

  // One short AI call per meal, all at the same time: a whole day in one call can take longer than the
  // ~10 s a Netlify function may run. Each call knows the other meals of the day exist, so it keeps to its own slot.
  async function aiPlan({ lang, mode, request, slots, targets, prefs, keep, eatenNames }) {
    const allowed = allowedFoods(prefs);
    const excludedNames = FOOD_IDS.filter(id => !allowed.includes(id)).map(id => (lang === 'en' ? FOODS[id].en : FOODS[id].sk));
    const sys = planPrompt({ lang, allowed });
    const base = { request, mode, taste: prefs.taste, maxTime: mode === 'quick' || prefs.maxTime < 30 ? prefs.maxTime : 0, budget: mode === 'budget' ? 'low' : prefs.budget,
      favorites: prefs.favorites, dislikes: [prefs.dislikes, prefs.intolerances].filter(Boolean).join('; '), avoidNames: excludedNames.slice(0, 40), keep, eaten: eatenNames, lang };
    const t0 = Date.now(); const lastReason = {};
    const one = async (slot, i, attempt) => {
      const others = slots.filter(x => x !== slot);
      const user = planUser({ ...base, slots: [slot], targets: [targets[i]] }) +
        (others.length ? `\nOstatné chody dňa (${others.join(', ')}) vytvára systém zvlášť, ty vytvor len ${slot}. Raňajky a snacky skôr z mliečnych výrobkov, vajec, ovocia a obilnín; obed a večera s mäsom, rybou, tofu alebo strukovinami, aby sa jedlá cez deň neopakovali.` : '') +
        (attempt ? '\nPOZOR: predchádzajúca odpoveď nebola platný JSON. Vráť iba JSON.' : '');
      const raw = await S.ai(sys, user, { maxTokens: 900, timeoutMs: Math.max(3000, 9000 - (Date.now() - t0)) });
      let j = parseJson(raw);
      if (!j) { lastReason[slot] = 'no_json: ' + String(raw || '(empty)').replace(/\s+/g, ' ').slice(0, 70); return null; }
      if (j.safety) return { safety: j.safety };
      // accept the shapes a model may use for a single meal: {meals:[…]}, {meal:{…}} or the meal itself
      if (!Array.isArray(j.meals)) j = { ...j, meals: j.meal ? [j.meal] : j.items ? [j] : [] };
      // one meal was asked for: if its slot name came back different (e.g. translated), it is still that meal
      if (j.meals.length >= 1 && !j.meals.some(m => m && m.slot === slot)) j.meals[0] = { ...j.meals[0], slot };
      const v = validatePlan(j, [slot], prefs);
      if (!v) lastReason[slot] = 'invalid_meal';
      return v;
    };
    const results = await Promise.all(slots.map((slot, i) => one(slot, i, 0).catch(e => ({ error: e }))));
    // a meal that came back unusable gets one more quick try, if there is time left
    for (let i = 0; i < slots.length; i++) {
      if (results[i] && !results[i].error) continue;
      const e = results[i] && results[i].error;
      if (e && ['not_configured', 'busy', 'slow', 'upstream'].includes(e.code)) continue;
      if (Date.now() - t0 < 4500) results[i] = await one(slots[i], i, 1).catch(err => ({ error: err }));
    }
    const safety = results.find(r => r && r.safety);
    if (safety) return { safety: safety.safety };
    const badIdx = results.findIndex(r => !r || r.error || !Array.isArray(r.meals) || !r.meals.length);
    if (badIdx >= 0) {
      const e = results[badIdx] && results[badIdx].error;
      console.error(JSON.stringify({ event: 'nutrition_ai_bad', slot: slots[badIdx], reason: e ? (e.code || e.message) : lastReason[slots[badIdx]] || 'invalid' }));
      throw new NError(e && e.code ? e.code : 'ai_bad', { ref: (lastReason[slots[badIdx]] || 'invalid') + ' · ' + slots[badIdx] });
    }
    return {
      meals: results.map(r => r.meals[0]), warnings: results.flatMap(r => r.warnings),
      craved: [...new Set(results.flatMap(r => r.craved))], missing: [...new Set(results.flatMap(r => r.missing))].slice(0, 6), medical: results.some(r => r.medical),
    };
  }

  // Keep only foods that exist and that she may eat; clamp grams; drop broken meals.
  function validatePlan(j, slots, prefs) {
    if (!Array.isArray(j.meals)) return null;
    const warnings = []; const meals = [];
    for (const slot of slots) {
      const m = j.meals.find(x => x && x.slot === slot);
      if (!m || !Array.isArray(m.items)) return null;
      const items = [];
      for (const raw of m.items.slice(0, 9)) {
        const [id, g, role] = Array.isArray(raw) ? raw : [raw && raw.id, raw && raw.g, raw && raw.role];
        const fd = FOODS[id];
        if (!fd) { warnings.push({ code: 'unknown_food', name: str(id, 40) }); continue; }
        let use = fd;
        const why = excluded(fd, prefs);
        if (why) {
          // main ingredients get a safe stand-in so the meal keeps its protein / carbs; small extras are just dropped
          const sub = ['P', 'C'].includes(role || fd.role) ? substitute(fd, prefs, items.map(x => x.id)) : null;
          warnings.push(sub ? { code: 'substituted', id, to: sub.id, why } : { code: 'removed', id, why });
          if (!sub) continue;
          use = sub;
        }
        const grams = Math.min(use.hi, Math.max(use.lo, use === fd ? (num(g, 0, 2000) || fd.lo) : (fd.kcal * (num(g, 0, 2000) || fd.lo) / Math.max(1, use.kcal))));
        const id2 = use.id;
        const ex = items.find(x => x.id === id2);
        if (ex) { ex.g = Math.min(use.hi, ex.g + grams); continue; }
        items.push({ id: id2, g: Math.round(grams), role: ['P', 'C', 'F', 'V', 'A'].includes(role) ? role : use.role });
      }
      if (items.length < 2) return null;
      meals.push({ slot, name: str(m.name, 70) || slot, alt: str(m.alt, 70) || undefined, taste: m.taste === 'sweet' ? 'sweet' : 'savory', time: num(m.time, 1, 240) || 20,
        difficulty: m.difficulty === 'medium' ? 'medium' : 'easy', items, locked: false, details: null });
    }
    const craved = (Array.isArray(j.craved) ? j.craved : []).filter(id => FOODS[id]);
    const missing = (Array.isArray(j.missing) ? j.missing : []).map(x => str(x, 40)).filter(Boolean).slice(0, 6);
    return { meals, warnings, craved, missing, medical: !!j.medical };
  }

  function checks(plan, prefs) {
    const w = plan.warnings || [];
    if (plan.mode === 'quick' || prefs.maxTime) for (const m of plan.meals) if (prefs.maxTime && m.time > prefs.maxTime) w.push({ code: 'too_slow', slot: m.slot, time: m.time, max: prefs.maxTime });
    if (plan.mode !== 'finish') for (const id of plan.craved || []) if (!plan.meals.some(m => m.items.some(it => it.id === id))) w.push({ code: 'craved_dropped', id });
    if (plan.deviation && !plan.deviation.ok) w.push({ code: 'off_target', pct: plan.deviation.pct });
    plan.warnings = dedupe(w);
  }
  const dedupe = arr => { const s = new Set(); return arr.filter(x => { const k = JSON.stringify(x); if (s.has(k)) return false; s.add(k); return true; }); };

  async function createPlan(cid, body, lang) {
    const request = str(body.request, 800);
    const mode = MODES.includes(body.mode) ? body.mode : 'craving';
    if (edSignal(request)) return { safety: 'ed' };
    const prof = await getProfile(cid);
    const prefs = prefsFrom(body, prof);
    const tchk = targetsFrom(body, prof);
    let day = tchk.targets;
    const servings = mode === 'mealprep' ? Math.max(2, prefs.days || 3) : 1;

    // keep locked meals from an earlier plan ("lock and regenerate the rest")
    let kept = [];
    if (body.from) { const old = await loadPlan(cid, body.from); kept = old.meals.filter(m => m.locked); }
    // Finish my day: what she ate is counted first
    let eaten = [];
    if (mode === 'finish') {
      eaten = cleanEaten(body.eaten);
      if (!eaten.length) throw new NError('eaten');
      const rem = remaining(day, eaten);
      if (rem.rest.kcal < 150) return { done: true, eaten: rem.eaten, targets: day };
      day = { kcal: rem.rest.kcal, p: Math.max(5, rem.rest.p), f: Math.max(3, rem.rest.f), c: Math.max(5, rem.rest.c) };
    }
    let slots = Array.isArray(body.slots) && body.slots.every(s => SLOTS.includes(s)) && body.slots.length ? [...new Set(body.slots)] : slotsFor(prefs.meals);
    slots = slots.filter(s => !kept.some(m => m.slot === s));
    if (!slots.length) throw new NError('nothing_to_do');
    const keptT = sum(kept.flatMap(m => m.items));
    const openDay = { kcal: day.kcal - keptT.kcal, p: day.p - keptT.p, f: day.f - keptT.f, c: day.c - keptT.c };
    const targets = mealTargets(slots, { kcal: Math.max(100, openDay.kcal), p: Math.max(5, openDay.p), f: Math.max(3, openDay.f), c: Math.max(5, openDay.c) });
    const ai = await aiPlan({ lang, mode, request, slots, targets, prefs, keep: kept.map(m => m.name), eatenNames: eaten.map(e => e.custom ? e.name : (lang === 'en' ? FOODS[e.id].en : FOODS[e.id].sk) + ' ' + e.g + ' g') });
    if (ai.safety) return { safety: ai.safety };
    const order = SLOTS.filter(s => slots.includes(s) || kept.some(m => m.slot === s));
    let meals = order.map(s => kept.find(m => m.slot === s) || ai.meals.find(m => m.slot === s));
    meals = solveDay(meals, day);
    const plan = {
      id: rid(), createdAt: Date.now(), date: new Date().toISOString().slice(0, 10), lang, mode, request, servings,
      targets: tchk.targets, targetIssues: tchk.issues, meals: meals.map(m => ({ ...m, servings })), eaten,
      craved: ai.craved, missing: ai.missing, medical: ai.medical, warnings: ai.warnings,
    };
    finalize(plan); checks(plan, prefs);
    await savePlan(cid, plan);
    return { plan };
  }

  function cleanEaten(arr) {
    const out = [];
    for (const e of (Array.isArray(arr) ? arr : []).slice(0, 30)) {
      if (e && FOODS[e.id]) { const g = num(e.g, 1, 2000); if (g) out.push({ id: e.id, g }); }
      else if (e && e.custom) {
        const c = { kcal: num(e.custom.kcal, 0, 3000), p: num(e.custom.p, 0, 300), f: num(e.custom.f, 0, 300), c: num(e.custom.c, 0, 500), fib: num(e.custom.fib, 0, 100) || 0 };
        if (c.kcal == null || c.p == null || c.f == null || c.c == null) continue;
        out.push({ custom: c, name: str(e.name, 60) || 'Vlastná položka' });
      }
    }
    return out;
  }

  async function parseEaten(cid, body, lang) {
    const text = str(body.text, 800);
    if (!text) throw new NError('eaten');
    if (edSignal(text)) return { safety: 'ed' };
    const prof = await getProfile(cid);
    const allowedAll = FOOD_IDS;   // what she ate may include anything in the DB
    const j = parseJson(await S.ai(eatenPrompt({ lang, allowedAll }), `Text: """${text}"""`, { maxTokens: 500, timeoutMs: 8000 }));
    if (!j) throw new NError('ai_bad');
    if (j.safety) return { safety: j.safety };
    const items = []; for (const r of (Array.isArray(j.items) ? j.items : []).slice(0, 20)) { const [id, g] = Array.isArray(r) ? r : [r && r.id, r && r.g]; if (FOODS[id] && num(g, 1, 2000)) items.push({ id, g: Math.round(+g) }); }
    return { items, unknown: (Array.isArray(j.unknown) ? j.unknown : []).map(x => str(x, 60)).filter(Boolean).slice(0, 8), profile: !!prof };
  }

  async function details(cid, body, lang) {
    const L = lang === 'en' ? 'en' : 'sk';
    const plan = await loadPlan(cid, body.planId);
    const m = plan.meals[num(body.mi, 0, 9)]; if (!m) throw new NError('meal');
    const same = (plan.lang || 'sk') === L;
    const have = (m.dl && m.dl[L]) || (same ? m.details : null);
    if (have && !body.force) return { details: have };
    const prof = (await getProfile(cid)) || {};
    const mm = { ...m, name: nameIn(m, L, plan) };
    const raw = await S.ai(detailsPrompt(L), detailsUser(mm, L, prof), { maxTokens: 1400, timeoutMs: 9000 });
    const d = readDetails(raw);
    if (!d) {
      const ref = 'no_steps: ' + String(raw || '(empty)').replace(/\s+/g, ' ').slice(0, 70);
      console.error(JSON.stringify({ event: 'nutrition_details_bad', ref }));
      throw new NError('ai_bad', { ref });
    }
    m.dl = { ...(m.dl || {}), [L]: d };
    if (same) m.details = d;
    await savePlan(cid, plan);
    return { details: d };
  }

  // ---------------------------------------------------------------- language
  // Meal names and recipe text exist per language; a plan made in SK shows English names on the EN page.
  function nameIn(m, L, plan) {
    if (m.names && m.names[L]) return m.names[L];
    if ((plan && plan.lang || 'sk') === L) return m.name;
    return m.alt || m.name;
  }
  async function localize(cid, plan, lang) {
    if (!plan || !Array.isArray(plan.meals)) return plan;
    const L = lang === 'en' ? 'en' : 'sk', pl = plan.lang || 'sk';
    let dirty = false;
    for (const m of plan.meals) {
      if (!m.names) { m.names = {}; dirty = true; }
      if (!m.names[pl]) { m.names[pl] = m.name; dirty = true; }
      if (!m.names[L] && m.alt && pl !== L) { m.names[L] = m.alt; dirty = true; }
    }
    const need = plan.meals.filter(m => !m.names[L]);
    if (need.length) {
      try {
        const raw = await S.ai(`Prelož názvy jedál do jazyka ${L === 'en' ? 'angličtina' : 'slovenčina'}: krátko, elegantne, gramaticky správne, bez úvodzoviek. Výstup je JEDEN JSON objekt {"names":["…"]} v rovnakom poradí, nič iné.`,
          JSON.stringify(need.map(m => m.name)), { maxTokens: 400, timeoutMs: 5000 });
        const j = parseJson(raw);
        if (j && Array.isArray(j.names)) need.forEach((m, i) => { const n = str(j.names[i], 70); if (n) { m.names[L] = n; dirty = true; } });
      } catch (e) { console.error(JSON.stringify({ event: 'nutrition_translate_failed', code: e.code || 'error' })); }
    }
    if (dirty && cid) { try { await savePlan(cid, plan); } catch { /* view still works */ } }
    const v = JSON.parse(JSON.stringify(plan));
    v.meals.forEach(m => {
      m.name = nameIn(m, L, plan);
      m.details = (m.dl && m.dl[L]) || (pl === L ? m.details : null);
      delete m.dl; delete m.names; delete m.alt;
    });
    return v;
  }
  const recipeView = (r, L) => r ? { ...r, name: (r.names && r.names[L]) || r.name } : r;

  async function replaceMeal(cid, body, lang) {
    const plan = await loadPlan(cid, body.planId);
    const mi = num(body.mi, 0, 9); const m = plan.meals[mi]; if (!m) throw new NError('meal');
    if (m.locked) throw new NError('locked');
    const prof = await getProfile(cid);
    const prefs = prefsFrom({ opts: { taste: body.taste || m.taste } }, prof);
    const target = sum(m.items);
    const ai = await aiPlan({ lang: plan.lang || lang, mode: 'replace', request: str(body.request, 300) || plan.request, slots: [m.slot], targets: [target], prefs,
      keep: plan.meals.map(x => x.name) });
    if (ai.safety) return { safety: ai.safety };
    const nm = { ...ai.meals[0], items: solve(ai.meals[0].items, target), servings: m.servings || 1 };
    plan.meals[mi] = nm;
    finalize(plan); checks(plan, prefs);
    await savePlan(cid, plan);
    return { plan };
  }

  // Swap one ingredient for another of the same kind; the meal keeps its macros.
  function swapOptions(plan, mi, ii, prefs) {
    const m = plan.meals[mi]; const it = m && m.items[ii]; const fd = it && FOODS[it.id]; if (!fd) return [];
    const near = nearCats(fd);
    return FOOD_IDS.filter(id => id !== fd.id && near.includes(FOODS[id].cat) && !excluded(FOODS[id], prefs) && !m.items.some(x => x.id === id));
  }
  async function swap(cid, body) {
    const plan = await loadPlan(cid, body.planId);
    const mi = num(body.mi, 0, 9), ii = num(body.ii, 0, 9);
    const prof = await getProfile(cid); const prefs = prof || {};
    const opts = swapOptions(plan, mi, ii, prefs);
    if (!body.to) return { options: opts };
    if (!opts.includes(body.to)) throw new NError('swap');
    const m = plan.meals[mi]; const old = m.items[ii];
    const fo = FOODS[old.id], fd = FOODS[body.to];
    const day = plan.mode === 'finish' && plan.eaten && plan.eaten.length ? remainingDay(plan) : plan.targets;
    // aim the meal at its fair share of the day (not at its current, possibly already-off, totals)
    const target = day ? mealTargets(plan.meals.map(x => x.slot), day)[mi] : sum(m.items);
    // start from the same amount of the macro the ingredient is there for (protein for P, carbs for C, fat for F)
    const key = { P: 'p', C: 'c', F: 'f' }[old.role];
    const base = key && fd[key] > 1 ? fo[key] * old.g / fd[key] : old.role === 'V' || old.role === 'A' ? old.g : fo.kcal * old.g / Math.max(1, fd.kcal);
    const g0 = Math.min(fd.hi, Math.max(fd.lo, base));
    m.items[ii] = { id: body.to, g: Math.round(g0), role: old.role };
    m.items = solve(m.items, target, key === 'p' ? { weights: { p: 3, kcal: 0.3, f: 0.2 } } : key ? { weights: { [key]: 3 } } : {});
    // then let the other open meals absorb the difference, so the whole day stays on target
    const wasLocked = m.locked; m.locked = true;
    if (day) plan.meals = solveDay(plan.meals, day);
    plan.meals[mi].locked = wasLocked;
    const nm = plan.meals[mi];
    nm.details = null; nm.dl = null; nm.swapped = true; nm.alt = undefined;
    nm.name = await rename(nm, plan.lang || 'sk', fo, fd);
    nm.names = { [plan.lang || 'sk']: nm.name };
    finalize(plan); checks(plan, prefs);
    await savePlan(cid, plan);
    return { plan };
  }

  // Short new name after an ingredient swap; keeps the old one if the AI is slow or odd.
  async function rename(m, lang, fo, fd) {
    const L = lang === 'en' ? 'en' : 'sk';
    // fallback without AI: "Šťavnaté kuracie prsia s brokolicou" → "Losos s brokolicou"
    const simple = () => {
      const name = String(m.name || '');
      const oldWord = (L === 'en' ? fo.en : fo.sk).split(/[\s(]/)[0].toLowerCase().slice(0, 5);
      const newName = (L === 'en' ? fd.en : fd.sk).replace(/\s*\(.*\)\s*/g, '');
      if (name.toLowerCase().includes(newName.toLowerCase().slice(0, 4))) return name;
      const k = name.search(/\s(s|so|with|a|and|&)\s/i);
      return k > 0 && !name.slice(k).toLowerCase().includes(oldWord) ? newName + name.slice(k) : newName;
    };
    try {
      const items = m.items.map(it => L === 'en' ? FOODS[it.id].en : FOODS[it.id].sk).join(', ');
      const raw = await S.ai(`Navrhni krátky, elegantný názov jedla (max 5 slov) v jazyku ${L === 'en' ? 'angličtina' : 'slovenčina'}, gramaticky správne. Hlavná surovina musí byť v názve. Vráť iba názov, bez úvodzoviek a bez ďalšieho textu.`,
        `Pôvodný názov: ${String(m.name).slice(0, 80)}\nSuroviny teraz: ${items}`, { maxTokens: 60, timeoutMs: 5000 });
      const n = String(raw || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
      const c = n.replace(/^(názov|name)\s*:\s*/i, '').replace(/^["'„“”\s*#-]+|["'„“”\s*.]+$/g, '').trim();
      const stem = (L === 'en' ? fd.en : fd.sk).toLowerCase().slice(0, 4);
      if (c && c.length <= 60 && c.split(/\s+/).length <= 8 && (!['P', 'C'].includes(fd.role) || c.toLowerCase().includes(stem))) return c;
      console.error(JSON.stringify({ event: 'nutrition_rename_odd', len: n.length }));
    } catch (e) { console.error(JSON.stringify({ event: 'nutrition_rename_failed', code: e.code || 'error' })); }
    return simple();
  }

  async function setLock(cid, body) {
    const plan = await loadPlan(cid, body.planId); const m = plan.meals[num(body.mi, 0, 9)]; if (!m) throw new NError('meal');
    m.locked = !!body.locked; await savePlan(cid, plan); return { plan };
  }
  // Edit portion: multiplier for the whole meal and/or grams per ingredient. Optional re-balance of the open meals.
  async function portion(cid, body) {
    const plan = await loadPlan(cid, body.planId); const mi = num(body.mi, 0, 9); const m = plan.meals[mi]; if (!m) throw new NError('meal');
    const mult = num(body.mult, 0.25, 3);
    if (mult) m.items = m.items.map(it => ({ ...it, g: Math.max(1, Math.round(it.g * mult)) }));
    if (Array.isArray(body.items)) for (const e of body.items.slice(0, 9)) { const it = m.items[num(e.ii, 0, 9)]; const g = num(e.g, 0, 2000); if (it && g != null) it.g = Math.round(g); }
    m.items = m.items.filter(it => it.g > 0);
    if (body.rebalance) {
      const wasLocked = m.locked; m.locked = true;
      const prof = await getProfile(cid);
      const day = plan.mode === 'finish' && plan.eaten && plan.eaten.length ? remainingDay(plan) : plan.targets;
      plan.meals = solveDay(plan.meals, day);
      plan.meals[mi].locked = wasLocked;
      checks(finalize(plan), prof || {});
    } else finalize(plan);
    await savePlan(cid, plan); return { plan };
  }
  async function rebalance(cid, body) {
    const plan = await loadPlan(cid, body.planId);
    const day = plan.mode === 'finish' && plan.eaten && plan.eaten.length ? remainingDay(plan) : plan.targets;
    plan.meals = solveDay(plan.meals, day);
    const prof = await getProfile(cid); finalize(plan); checks(plan, prof || {});
    await savePlan(cid, plan); return { plan };
  }
  const remainingDay = plan => { const r = remaining(plan.targets, plan.eaten).rest; return { kcal: Math.max(100, r.kcal), p: Math.max(5, r.p), f: Math.max(3, r.f), c: Math.max(5, r.c) }; };

  async function history(cid, lang) {
    const keys = await S.listKeys(K(cid).plans);
    const all = (await Promise.all(keys.map(k => S.get(k)))).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
    return all.map(p => ({ id: p.id, createdAt: p.createdAt, date: p.date, mode: p.mode, request: p.request, meals: p.meals.map(m => lang ? nameIn(m, lang === 'en' ? 'en' : 'sk', p) : m.name), totals: p.dayTotals, servings: p.servings }));
  }
  async function latest(cid) { const h = await history(cid); return h.length ? await S.get(K(cid).plan(h[0].id)) : null; }
  async function restore(cid, body) {
    const old = await loadPlan(cid, body.planId);
    const plan = { ...JSON.parse(JSON.stringify(old)), id: rid(), createdAt: Date.now(), date: new Date().toISOString().slice(0, 10), restoredFrom: old.id };
    await savePlan(cid, plan); return { plan };
  }

  // ---------------------------------------------------------------- cookbook
  async function book(cid) {
    const keys = await S.listKeys(K(cid).books);
    return (await Promise.all(keys.map(k => S.get(k)))).filter(Boolean).sort((a, b) => b.savedAt - a.savedAt);
  }
  async function saveRecipe(cid, body) {
    const plan = await loadPlan(cid, body.planId); const m = plan.meals[num(body.mi, 0, 9)]; if (!m) throw new NError('meal');
    if ((await S.listKeys(K(cid).books)).length >= 300) throw new NError('too_many');
    const r = { id: rid(), savedAt: Date.now(), cat: SLOTS.includes(body.cat) ? body.cat : m.slot, name: m.name, names: { ...(m.names || {}), [plan.lang || 'sk']: m.name, ...(m.alt && !(m.names || {})[plan.lang === 'en' ? 'sk' : 'en'] ? { [plan.lang === 'en' ? 'sk' : 'en']: m.alt } : {}) }, taste: m.taste, time: m.time, difficulty: m.difficulty,
      items: m.items.map(it => ({ id: it.id, g: it.g, role: it.role })), details: m.details, servings: m.servings || 1, totals: mealTotals(m), allergens: m.allergens, fromPlan: plan.id };
    await S.put(K(cid).book(r.id), r); return { recipe: r };
  }
  async function deleteRecipe(cid, body) { if (!/^[A-Za-z0-9_-]{6,20}$/.test(String(body.rid || ''))) throw new NError('recipe'); await S.del(K(cid).book(body.rid)); return { ok: true }; }
  async function useRecipe(cid, body) {
    const r = await S.get(K(cid).book(String(body.rid || ''))); if (!r) throw new NError('recipe');
    const plan = await loadPlan(cid, body.planId);
    const slot = SLOTS.includes(body.slot) ? body.slot : r.cat;
    const meal = { slot, name: (r.names && r.names[plan.lang || 'sk']) || r.name, names: r.names, taste: r.taste, time: r.time, difficulty: r.difficulty, items: r.items.map(it => ({ ...it })), details: r.details, locked: true, servings: plan.servings || 1, fromBook: r.id };
    const i = plan.meals.findIndex(m => m.slot === slot);
    if (i >= 0) plan.meals[i] = meal; else { plan.meals.push(meal); plan.meals.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot)); }
    const prof = await getProfile(cid);
    plan.meals = solveDay(plan.meals, plan.mode === 'finish' && plan.eaten && plan.eaten.length ? remainingDay(plan) : plan.targets);
    finalize(plan); checks(plan, prof || {});
    await savePlan(cid, plan); return { plan };
  }

  // ---------------------------------------------------------------- shopping list
  async function getList(cid) { return (await S.get(K(cid).list)) || { items: [], updatedAt: null }; }
  async function listAdd(cid, body) {
    const plan = await loadPlan(cid, body.planId);
    const mi = body.mi == null ? null : num(body.mi, 0, 9);
    const meals = mi == null ? plan.meals : [plan.meals[mi]].filter(Boolean);
    const add = shoppingList(meals, plan.servings || 1);
    const list = await getList(cid);
    for (const a of add) {
      const ex = list.items.find(x => x.id === a.id && !x.checked);
      if (ex) ex.g += a.g; else list.items.push({ id: a.id, g: a.g, checked: false });
    }
    list.updatedAt = Date.now(); await S.put(K(cid).list, list); return { list };
  }
  async function listSet(cid, body) {
    const list = { items: [], updatedAt: Date.now() };
    for (const it of (Array.isArray(body.items) ? body.items : []).slice(0, 200)) {
      if (it && FOODS[it.id]) { const g = num(it.g, 1, 20000); if (g) list.items.push({ id: it.id, g: Math.round(g), checked: !!it.checked }); }
      else if (it && it.text) list.items.push({ text: str(it.text, 80), checked: !!it.checked });
    }
    await S.put(K(cid).list, list); return { list };
  }

  async function exportAll(cid) {
    const [profile, plans, recipes, list] = await Promise.all([getProfile(cid), S.listKeys(K(cid).plans).then(ks => Promise.all(ks.map(k => S.get(k)))), book(cid), getList(cid)]);
    return { profile, plans, recipes, list };
  }

  return { localize, recipeView, getProfile, saveProfile, deleteProfile, createPlan, parseEaten, details, replaceMeal, swap, swapOptions, setLock, portion, rebalance, history, latest, restore,
    book, saveRecipe, deleteRecipe, useRecipe, getList, listAdd, listSet, exportAll, loadPlan };
}

// public food table for the browser (names, macros per 100 g, source, allergens, aisle)
export function publicFoods() {
  return FOOD_IDS.map(id => { const f = FOODS[id]; return { id, sk: f.sk, en: f.en, cat: f.cat, shop: f.shop, kcal: f.kcal, p: f.p, f: f.f, c: f.c, fib: f.fib, src: f.src, al: f.al, lac: f.lac, diet: f.diet, piece: f.piece, lo: f.lo, hi: f.hi }; });
}
export { slotName };
