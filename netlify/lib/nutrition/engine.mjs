// NIA AI | Nutrition Concierge — macro engine.
// Pure functions, no I/O: totals, target validation and safety limits, and the solver that
// adjusts ingredient grams so a meal or a whole day lands as close as possible to the targets.
// All numbers come from foods.mjs; the AI only chooses foods and starting amounts.
import { FOODS } from './foods.mjs';

export const MACROS = ['kcal', 'p', 'f', 'c', 'fib'];
const r1 = n => Math.round(n * 10) / 10;

// ---------------------------------------------------------------- totals
export function itemNut(it) {
  if (it.custom) return { kcal: +it.custom.kcal || 0, p: +it.custom.p || 0, f: +it.custom.f || 0, c: +it.custom.c || 0, fib: +it.custom.fib || 0 };
  const fd = FOODS[it.id]; const g = Math.max(0, +it.g || 0);
  if (!fd) return { kcal: 0, p: 0, f: 0, c: 0, fib: 0 };
  return { kcal: fd.kcal * g / 100, p: fd.p * g / 100, f: fd.f * g / 100, c: fd.c * g / 100, fib: fd.fib * g / 100 };
}
export function sum(items) {
  const t = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 };
  for (const it of items || []) { const n = itemNut(it); for (const k of MACROS) t[k] += n[k]; }
  return t;
}
export const roundNut = t => ({ kcal: Math.round(t.kcal), p: r1(t.p), f: r1(t.f), c: r1(t.c), fib: r1(t.fib) });
export const mealTotals = m => roundNut(sum(m.items));
export function dayTotals(meals) {
  const t = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 };
  for (const m of meals || []) { const s = sum(m.items); for (const k of MACROS) t[k] += s[k]; }
  return roundNut(t);
}
// Atwater check on a total: energy from macros vs stated energy (fibre counted at 2 kcal/g).
export function atwater(t) { return 4 * t.p + 4 * Math.max(0, t.c - t.fib) + 2 * t.fib + 9 * t.f; }

// ---------------------------------------------------------------- targets and safety
export const LIMITS = {
  minKcal: { female: 1200, male: 1500 },
  maxKcal: 5000,
  maxLossPerWeek: 1.0,       // kg
};
// Validates targets. Returns { ok, targets (normalised), issues: [{level:'block'|'warn', code, …}] }
// Estimated resting (BMR, Mifflin-St Jeor) and daily energy use. Needs age, height and weight; otherwise null.
const ACT = { low: 1.4, mid: 1.55, high: 1.725 };
export function energy(prof = {}) {
  const w = +prof.weight, h = +prof.height, a = +prof.age;
  if (!(w >= 30 && w <= 300 && h >= 120 && h <= 230 && a >= 14 && a <= 100)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (prof.sex === 'male' ? 5 : -161);
  return { bmr, tdee: bmr * (ACT[prof.activity] || ACT.mid) };
}
export function checkTargets(t, prof = {}) {
  const sex = prof.sex === 'male' ? 'male' : 'female';
  const tg = { kcal: Math.round(+t.kcal || 0), p: r1(+t.p || 0), f: r1(+t.f || 0), c: r1(+t.c || 0) };
  const issues = [];
  if (!(tg.kcal > 0 && tg.p > 0 && tg.f > 0 && tg.c >= 0)) issues.push({ level: 'block', code: 'missing' });
  // The fixed minimum is only the last line of defence. With age, height and weight the floor is her own
  // estimated resting energy (Mifflin-St Jeor), and some situations rule out a deficit altogether.
  const e = energy(prof);
  const min = Math.max(LIMITS.minKcal[sex], e ? Math.round(e.bmr / 10) * 10 : 0);
  if (tg.kcal && tg.kcal < min) issues.push({ level: 'block', code: e && min > LIMITS.minKcal[sex] ? 'kcal_below_bmr' : 'kcal_low', min, safer: min });
  const noDeficit = prof.pregnant ? 'pregnancy' : prof.breastfeeding ? 'breastfeeding' : prof.edHistory ? 'ed_history' : (prof.age && prof.age < 18) ? 'minor' : null;
  if (noDeficit && ((+prof.rate || 0) < 0 || (e && tg.kcal && tg.kcal < e.tdee * 0.95))) issues.push({ level: 'block', code: 'no_deficit', why: noDeficit, safer: e ? Math.round(e.tdee / 10) * 10 : null });
  else if (e && tg.kcal && tg.kcal < e.tdee * 0.75) issues.push({ level: 'warn', code: 'deficit_large', tdee: Math.round(e.tdee / 10) * 10, pct: Math.round((1 - tg.kcal / e.tdee) * 100) });
  if (prof.medical) issues.push({ level: 'warn', code: 'medical' });
  if (tg.kcal > LIMITS.maxKcal) issues.push({ level: 'block', code: 'kcal_high', max: LIMITS.maxKcal });
  const fromMacros = Math.round(4 * tg.p + 4 * tg.c + 9 * tg.f);
  if (tg.kcal && Math.abs(fromMacros - tg.kcal) / tg.kcal > 0.08) issues.push({ level: 'warn', code: 'macro_mismatch', fromMacros, kcal: tg.kcal });
  if (fromMacros && fromMacros < min) issues.push({ level: 'block', code: 'macros_too_low', fromMacros, min });
  const w = +prof.weight || 0;
  if (w >= 30 && w <= 300) {
    if (tg.p / w > 3) issues.push({ level: 'warn', code: 'protein_high', perKg: r1(tg.p / w) });
    if (tg.f / w < 0.5) issues.push({ level: 'warn', code: 'fat_low', perKg: r1(tg.f / w) });
  } else if (tg.f && tg.f < 35) issues.push({ level: 'warn', code: 'fat_low_abs', f: tg.f });
  const rate = +prof.rate || 0;   // planned weight change per week, negative = loss
  if (rate < -LIMITS.maxLossPerWeek) issues.push({ level: 'block', code: 'loss_too_fast', rate, safer: -0.5 });
  return { ok: !issues.some(i => i.level === 'block'), targets: tg, issues };
}

// ---------------------------------------------------------------- solver
// Bounds for one ingredient in one meal, from the food's portion range and the role the AI gave it.
function bounds(it, servings = 1) {
  const fd = FOODS[it.id];
  if (!fd) return [0, 0];
  const g0 = +it.g || fd.lo;
  if (it.fixed) return [g0, g0];
  if (it.role === 'A' || fd.role === 'A') return [Math.max(fd.lo * 0.5, g0 * 0.6), Math.min(fd.hi, g0 * 1.4)];
  if (it.role === 'V' && fd.cat === 'veg') return [Math.max(fd.lo * 0.5, g0 * 0.7), Math.max(g0 * 1.6, fd.lo)];
  // main items keep their identity: at least ~half of what the recipe started with, never below a real portion
  if (it.role === 'F' || fd.role === 'F') return [Math.max(fd.lo, g0 * 0.6), Math.min(fd.hi * 1.15, Math.max(g0 * 2, fd.lo * 1.5))];
  return [Math.max(fd.lo * 0.8, g0 * 0.45), Math.min(fd.hi * 1.15, Math.max(g0 * 2.2, fd.lo * 1.5))];
}
const STEP = fd => fd.piece ? fd.piece / 2 : (fd.hi <= 40 ? 1 : 5);   // eggs in half pieces (≈25 g), small items to 1 g

// Least-squares fit of grams to {kcal,p,f,c} with box bounds, gently pulled towards the AI's
// starting amounts so recipes stay sensible. Projected gradient descent, then rounding to
// kitchen steps with a greedy clean-up. Deterministic.
export function solve(items, target, opts = {}) {
  const idx = items.map((it, i) => i).filter(i => FOODS[items[i].id] && !items[i].custom);
  const fixedNut = sum(items.filter((it, i) => !idx.includes(i)));
  const T = { kcal: Math.max(1, target.kcal), p: Math.max(1, target.p), f: Math.max(1, target.f), c: Math.max(1, target.c) };
  const W = { kcal: 1.0, p: 1.4, f: 0.8, c: 0.8, ...(opts.weights || {}) };
  const reg = opts.reg ?? 0.015;
  const g0 = idx.map(i => +items[i].g || FOODS[items[i].id].lo);
  const B = idx.map(i => bounds(items[i]));
  const per = idx.map(i => { const f = FOODS[items[i].id]; return { kcal: f.kcal / 100, p: f.p / 100, f: f.f / 100, c: f.c / 100 }; });
  let x = g0.map((g, j) => Math.min(B[j][1], Math.max(B[j][0], g)));
  const KEYS = ['kcal', 'p', 'f', 'c'];
  const loss = xs => {
    const n = { ...fixedNut };
    xs.forEach((g, j) => KEYS.forEach(k => { n[k] += per[j][k] * g; }));
    let L = 0; for (const k of KEYS) L += W[k] * ((n[k] - T[k]) / T[k]) ** 2;
    xs.forEach((g, j) => { L += reg * ((g - g0[j]) / Math.max(20, g0[j])) ** 2; });
    return L;
  };
  const grad = xs => {
    const n = { ...fixedNut };
    xs.forEach((g, j) => KEYS.forEach(k => { n[k] += per[j][k] * g; }));
    return xs.map((g, j) => {
      let d = 0; for (const k of KEYS) d += 2 * W[k] * ((n[k] - T[k]) / T[k]) * per[j][k] / T[k];
      return d + 2 * reg * (g - g0[j]) / Math.max(20, g0[j]) ** 2;
    });
  };
  // step size from a crude Lipschitz bound
  let lr = 1 / Math.max(1e-9, x.reduce((s, _, j) => s + KEYS.reduce((a, k) => a + 2 * W[k] * (per[j][k] / T[k]) ** 2, 0), 0));
  let L = loss(x);
  for (let it = 0; it < 4000; it++) {
    const gr = grad(x);
    const nx = x.map((g, j) => Math.min(B[j][1], Math.max(B[j][0], g - lr * gr[j])));
    const nL = loss(nx);
    if (nL <= L) { const done = L - nL < 1e-12; x = nx; L = nL; lr *= 1.05; if (done) break; } else lr *= 0.5;
  }
  // round to kitchen steps
  const steps = idx.map(i => STEP(FOODS[items[i].id]));
  x = x.map((g, j) => Math.min(B[j][1] + steps[j], Math.max(Math.min(B[j][0], steps[j]), Math.round(g / steps[j]) * steps[j])));
  // greedy clean-up: try ±1 step per item while it lowers the loss
  for (let pass = 0; pass < 30; pass++) {
    let best = loss(x), bj = -1, bv = 0;
    for (let j = 0; j < x.length; j++) for (const s of [-1, 1]) {
      const v = x[j] + s * steps[j];
      if (v < steps[j] || v < B[j][0] - steps[j] / 2 || v > B[j][1] + steps[j] / 2) continue;
      const y = x.slice(); y[j] = v; const l = loss(y);
      if (l < best - 1e-9) { best = l; bj = j; bv = v; }
    }
    if (bj < 0) break; x[bj] = bv;
  }
  const out = items.map(it => ({ ...it }));
  idx.forEach((i, j) => { out[i].g = Math.round(x[j] * 10) / 10; });
  return out;
}

// How far a total is from a target, per macro (fraction) and whether it is within tolerance.
export const TOL = { kcal: 0.05, p: 0.06, f: 0.12, c: 0.1 };
export function deviation(total, target) {
  const d = {}; let ok = true;
  for (const k of ['kcal', 'p', 'f', 'c']) {
    const t = +target[k] || 0;
    d[k] = t ? r1((total[k] - t) / t * 100) : 0;
    if (t && Math.abs(total[k] - t) / t > TOL[k]) ok = false;
  }
  return { pct: d, ok };
}

// Split day targets over meals (fractions by slot; snacks smaller).
const SHARE = { breakfast: 1.0, snack1: 0.55, lunch: 1.25, snack2: 0.55, dinner: 1.1, snack3: 0.45 };
export function mealTargets(slots, day) {
  const w = slots.map(s => SHARE[s] || 1); const W = w.reduce((a, b) => a + b, 0);
  return slots.map((s, i) => ({ kcal: day.kcal * w[i] / W, p: day.p * w[i] / W, f: day.f * w[i] / W, c: day.c * w[i] / W }));
}
export function slotsFor(n) {
  return ({ 2: ['lunch', 'dinner'], 3: ['breakfast', 'lunch', 'dinner'], 4: ['breakfast', 'lunch', 'snack2', 'dinner'],
    5: ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner'], 6: ['breakfast', 'snack1', 'lunch', 'snack2', 'dinner', 'snack3'] })[n] || slotsFor(5);
}

// Fit a whole day: locked meals stay; the remaining target is spread over the open meals by
// their current share, each meal solved on its own (so every recipe stays balanced), then one
// day-level pass over all open items closes the last gap.
export function solveDay(meals, day) {
  const lockedT = dayTotalsRaw(meals.filter(m => m.locked));
  const open = meals.filter(m => !m.locked);
  if (!open.length) return meals;
  const rest = { kcal: day.kcal - lockedT.kcal, p: day.p - lockedT.p, f: day.f - lockedT.f, c: day.c - lockedT.c };
  const targets = mealTargets(open.map(m => m.slot), clampPos(rest));
  const solved = new Map(open.map((m, i) => [m, { ...m, items: solve(m.items, targets[i]) }]));
  let result = meals.map(m => solved.get(m) || m);
  // day-level polish across all open items
  const flat = []; const owner = [];
  result.forEach((m, mi) => { if (!m.locked) m.items.forEach((it, ii) => { flat.push(it); owner.push([mi, ii]); }); });
  const polished = solve(flat.concat([{ custom: lockedT, id: '_locked' }]), day, { reg: 0.03 });
  result = result.map(m => ({ ...m, items: m.items.map(it => ({ ...it })) }));
  owner.forEach(([mi, ii], k) => { result[mi].items[ii].g = polished[k].g; });
  return result;
}
function dayTotalsRaw(meals) { const t = { kcal: 0, p: 0, f: 0, c: 0, fib: 0 }; for (const m of meals) { const s = sum(m.items); for (const k of MACROS) t[k] += s[k]; } return t; }
const clampPos = t => ({ kcal: Math.max(50, t.kcal), p: Math.max(3, t.p), f: Math.max(2, t.f), c: Math.max(3, t.c) });

// Remaining target after what she already ate (Finish my day).
export function remaining(day, eatenItems) {
  const e = sum(eatenItems);
  return { eaten: roundNut(e), rest: { kcal: Math.round(day.kcal - e.kcal), p: r1(day.p - e.p), f: r1(day.f - e.f), c: r1(day.c - e.c) } };
}

// Merge ingredients of the chosen meals into a shopping list (× servings), grouped by aisle.
export function shoppingList(meals, servings = 1) {
  const by = new Map();
  for (const m of meals) for (const it of m.items) {
    const fd = FOODS[it.id]; if (!fd) continue;
    const g = (+it.g || 0) * (m.servings || servings);
    by.set(fd.id, (by.get(fd.id) || 0) + g);
  }
  return [...by.entries()].map(([id, g]) => ({ id, g: Math.ceil(g / 5) * 5, shop: FOODS[id].shop }));
}
