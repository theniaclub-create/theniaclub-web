// NIA AI | Nutrition Concierge — API for members who bought the service.
// GET  /api/nutrition?what=state|foods|history|book|plan&id=…|export
// POST /api/nutrition {action, …}   (Authorization: Bearer <member session>)
import { originAllowed, json, today, readJson } from '../lib/http.mjs';
import { bump } from '../lib/store.mjs';
import { PRODUCTS, customerFromReq, get, put, del, listKeys } from '../lib/club.mjs';
import { makeService, publicFoods, NError, MODES } from '../lib/nutrition/service.mjs';
import { claude } from '../lib/nutrition/ai.mjs';
import { LIMITS } from '../lib/nutrition/engine.mjs';
import { observe, clean } from '../lib/obs.mjs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { logAi } from '../lib/ailog.mjs';

const REQ = new AsyncLocalStorage();   // which member and feature an AI call belongs to (for the cost ledger)

export const config = { path: '/api/nutrition' };
export const PRODUCT = 'nutrition-concierge';

// Access: bought the service and still inside its access period.
export function access(c) {
  const p = c && c.products && c.products[PRODUCT];
  if (!p) return null;
  const days = (PRODUCTS[PRODUCT] && PRODUCTS[PRODUCT].days) || 90;
  const until = (p.until || (p.at + days * 864e5));
  return until > Date.now() ? { since: p.at, until } : { since: p.at, until, expired: true };
}

const svc = makeService({ get, put, del, listKeys, ai: (s, u, o) => {
  const ctx = REQ.getStore() || {};
  return claude(s, u, { ...o, onUsage: usage => logAi(ctx.feature || 'nutrition', ctx.cid, usage) });
} });
const AI_CAP = { plan: 30, ai: 150, vision: 20 };   // per member per day (vision = menu photos / PDF)

export default observe('nutrition', async (req, context) => {
  if (!originAllowed(req)) return json(403, { error: 'forbidden' });
  const url = new URL(req.url);
  try {
    const c = await customerFromReq(req);
    if (!c) return json(401, { error: 'auth' });
    const ctx = { cid: c.id, feature: 'nutrition.' + (url.searchParams.get('what') || 'state') };
    REQ.enterWith(ctx);
    const acc = access(c);
    if (!acc) return json(403, { error: 'not_owned' });
    if (acc.expired) return json(403, { error: 'expired', until: acc.until });
    const lang = (url.searchParams.get('lang') || c.lang) === 'en' ? 'en' : 'sk';

    if (req.method === 'GET') {
      const what = url.searchParams.get('what') || 'state';
      if (what === 'foods') return json(200, { foods: publicFoods(), limits: LIMITS }, { 'cache-control': 'private, max-age=3600' });
      if (what === 'state') {
        const [profile, plan, list] = await Promise.all([svc.getProfile(c.id), svc.latest(c.id), svc.getList(c.id)]);
        return json(200, { access: acc, profile, plan: await svc.localize(c.id, plan, lang), list, name: (c.name || '').split(' ')[0], modes: MODES });
      }
      if (what === 'history') return json(200, { history: await svc.history(c.id, lang) });
      if (what === 'book') { const bk = await svc.book(c.id); return json(200, { book: Array.isArray(bk) ? bk.map(r => svc.recipeView(r, lang)) : bk }); }
      if (what === 'photo') { const ph = await svc.bookPhotoGet(c.id, url.searchParams.get('id')); return ph ? json(200, ph, { 'cache-control': 'private, max-age=86400' }) : json(404, { error: 'photo' }); }
      if (what === 'plan') return json(200, { plan: await svc.localize(c.id, await svc.loadPlan(c.id, url.searchParams.get('id')), lang) });
      if (what === 'export') {
        const body = JSON.stringify({ exportedAt: new Date().toISOString(), nutrition: await svc.exportAll(c.id) }, null, 1);
        return new Response(body, { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="nia-nutrition-moje-data.json"', 'cache-control': 'no-store' } });
      }
      return json(400, { error: 'what' });
    }
    if (req.method !== 'POST') return json(405, { error: 'method' });
    const b = await readJson(req, 5_500_000);   // menu photos / PDF are the only large bodies; each action checks its own fields
    const action = String(b.action || '').slice(0, 20);
    ctx.feature = 'nutrition.' + action.replace(/[^a-z-]/g, '');
    const usesAi = { plan: 'plan', replace: 'plan', 'parse-eaten': 'plan', details: 'ai', eatout: 'vision', 'eatout-home': 'ai', 'book-similar': 'plan', 'book-own': 'plan' }[action];
    if (usesAi) {
      const n = await bump(`nu/${usesAi}/${c.id}/${today()}`);
      if (n > AI_CAP[usesAi]) return json(429, { error: 'rate_limited' });
    }
    const A = {
      profile: () => svc.saveProfile(c.id, b),
      'profile-delete': async () => { await svc.deleteProfile(c.id); return { ok: true }; },
      plan: () => svc.createPlan(c.id, b, lang),
      'parse-eaten': () => svc.parseEaten(c.id, b, lang),
      details: () => svc.details(c.id, b, lang),
      replace: () => svc.replaceMeal(c.id, b, lang),
      swap: () => svc.swap(c.id, b),
      lock: () => svc.setLock(c.id, b),
      portion: () => svc.portion(c.id, b),
      rebalance: () => svc.rebalance(c.id, b),
      retarget: () => svc.retarget(c.id, b),
      restore: () => svc.restore(c.id, b),
      'save-recipe': () => svc.saveRecipe(c.id, b, lang),
      'delete-recipe': () => svc.deleteRecipe(c.id, b),
      'use-recipe': () => svc.useRecipe(c.id, b),
      'list-add': () => svc.listAdd(c.id, b),
      'list-set': () => svc.listSet(c.id, b),
      eatout: () => svc.eatOut(c.id, b, lang),
      'eatout-save': () => svc.eatoutSave(c.id, b),
      'eatout-home': () => svc.eatoutHome(c.id, b, lang),
      'book-update': () => svc.bookUpdate(c.id, b),
      'book-variant': () => svc.bookVariant(c.id, b, lang),
      'book-list': () => svc.bookList(c.id, b),
      'book-swap': () => svc.bookSwap(c.id, b),
      'book-similar': () => svc.bookSimilar(c.id, b, lang),
      'book-own': () => svc.bookOwn(c.id, b, lang),
      'book-photo': () => svc.bookPhoto(c.id, b),
    }[action];
    if (!A) return json(400, { error: 'action' });
    const out = await A();
    if (out && out.plan) out.plan = await svc.localize(c.id, out.plan, lang);
    if (out && out.recipe) out.recipe = svc.recipeView(out.recipe, lang);
    return json(200, out);
  } catch (e) {
    if (e && ['not_configured', 'busy', 'slow', 'upstream'].includes(e.code)) return json(503, { error: e.code });
    if (e instanceof NError) return json(e.code === 'plan' || e.code === 'recipe' ? 404 : 400, { error: e.code, ...(e.extra || {}) });   // extra may carry a short technical ref
    console.error(JSON.stringify({ event: 'nutrition_error', msg: clean(e && e.message), stack: clean(String(e && e.stack || '').split('\n').slice(1, 3).join(' | ')) }));
    // members see a short technical reference (no personal data) they can pass on
    return json(e && e.message === 'too_large' ? 413 : 500, { error: 'server', ref: clean(e && e.message).slice(0, 80) });
  }
});
