// THE CHRISTMAS CLUB — visitor API.
// GET                      -> campaign clock, unlocked gift titles, the signed-in profile (Bearer token)
// GET ?sw=1                -> today's gift number + titles, for the service worker's notification
// POST {action:'register', name, email, lang, consent, news}   -> {token, user}
// POST {action:'login', email}                                  -> {token, user}
// POST {action:'open', day, lang}       (Bearer)               -> gift content (only if unlocked by the server clock)
// POST {action:'push', sub} / {action:'unpush', endpoint} (Bearer)
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { bump, peek, hashIp } from '../lib/store.mjs';
import { xstore, clock, getContent, dayFor, publicBlocks, userFromReq, saveUser, publicUser, newToken, sha, normEmail, emailOk, inc } from '../lib/xmas.mjs';
import { vapidKeys, validSub, subKey } from '../lib/webpush.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/xmas' };

const lang_ = l => (l === 'en' ? 'en' : 'sk');

function overview(content, k, lang) {
  const days = [];
  for (let n = 1; n <= 24; n++) {
    const open = k.unlocked >= n;
    days.push(open ? { n, unlocked: true, title: dayFor(content, n, lang).title } : { n, unlocked: false });
  }
  return days;
}

export default observe('xmas', async (req, context) => {
  if (req.headers.get('origin') && !originAllowed(req)) return json(403, { error: 'forbidden' });
  const url = new URL(req.url);
  try {
    const { content } = await getContent();
    const k = clock(content.campaign);

    if (req.method === 'GET') {
      if (url.searchParams.get('sw')) {
        const n = k.phase === 'live' ? k.unlocked : 0;
        return json(200, { n, sk: n ? dayFor(content, n, 'sk').title : '', en: n ? dayFor(content, n, 'en').title : '' });
      }
      if (url.searchParams.get('vapid')) return json(200, { key: (await vapidKeys()).pub });
      const lang = lang_(url.searchParams.get('lang'));
      const u = await userFromReq(req);
      return json(200, { clock: k, days: k.phase === 'closed' ? [] : overview(content, k, lang), user: publicUser(u) });
    }

    if (req.method !== 'POST') return json(405, { error: 'method' });
    if (!originAllowed(req)) return json(403, { error: 'forbidden' });
    let body;
    try { body = await readJson(req, 8 * 1024); } catch { return json(400, { error: 'bad_request' }); }
    const action = body && body.action;
    const s = xstore();

    if (action === 'register' || action === 'login') {
      const ip = await hashIp(clientIp(req, context));
      const rk = `xr/${ip}/${today()}`;
      if (await peek(rk) >= 30) return json(429, { error: 'rate' });
      await bump(rk);
      const email = normEmail(body.email);
      if (!emailOk(email)) return json(400, { error: 'email' });
      const ekey = 'e/' + await sha(email);
      let id = await s.get(ekey, { type: 'json' });
      let u = id ? await s.get('u/' + id, { type: 'json' }) : null;
      if (!u) {
        if (action === 'login') return json(404, { error: 'not_found' });
        const name = String(body.name || '').replace(/\u0000/g, '').trim().slice(0, 80);
        if (!name) return json(400, { error: 'name' });
        if (body.consent !== true) return json(400, { error: 'consent' });
        id = (await sha(email + '|' + Date.now() + Math.random())).replace(/[^a-z0-9]/gi, '').slice(0, 20);
        u = { id, name, email, lang: lang_(body.lang), created: new Date().toISOString(), consent: new Date().toISOString(),
              news: body.news === true, opened: [], push: [] };
        await saveUser(u);
        await s.setJSON(ekey, id);
        await inc('stat/users');
      } else if (action === 'register' && body.news === true && !u.news) { u.news = true; await saveUser(u); }
      const token = await newToken(u.id);
      return json(200, { token, user: publicUser(u) });
    }

    const u = await userFromReq(req);
    if (!u) return json(401, { error: 'auth' });

    if (action === 'open') {
      const n = Math.round(Number(body.day));
      if (!(n >= 1 && n <= 24)) return json(400, { error: 'bad_request' });
      if (k.phase === 'closed' || k.unlocked < n) return json(423, { error: 'locked', clock: k });
      const d = dayFor(content, n, lang_(body.lang));
      if (!u.opened.includes(n)) { u.opened.push(n); u.opened.sort((a, b) => a - b); await saveUser(u); await inc('stat/open/' + n); }
      return json(200, { gift: { n, title: d.title, subtitle: d.subtitle, blocks: publicBlocks(d.blocks) }, user: publicUser(u) });
    }
    if (action === 'push') {
      const sub = validSub(body.sub);
      if (!sub) return json(400, { error: 'bad_request' });
      const key = await subKey(sub.endpoint);
      await s.setJSON(key, { sub, user: u.id, lang: lang_(body.lang), at: new Date().toISOString() });
      if (!u.push.includes(key)) { u.push.push(key); await saveUser(u); }
      return json(200, { ok: true, user: publicUser(u) });
    }
    if (action === 'unpush') {
      const key = body.endpoint ? await subKey(String(body.endpoint)) : null;
      const keys = key ? [key] : u.push;
      await Promise.all(keys.map(x => s.delete(x)));
      u.push = u.push.filter(x => !keys.includes(x)); await saveUser(u);
      return json(200, { ok: true, user: publicUser(u) });
    }
    if (action === 'forget') {   // "delete my data"
      await Promise.all([...u.push.map(x => s.delete(x)), s.delete('e/' + await sha(u.email)), s.delete('u/' + u.id)]);
      return json(200, { ok: true });
    }
    return json(400, { error: 'bad_request' });
  } catch (e) {
    console.error('xmas error', e?.message);
    return json(500, { error: 'server' });
  }
});
