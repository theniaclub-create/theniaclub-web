// ASK NIA ✦ — admin endpoint used by /admin/ask-nia/ (password from env ASK_NIA_ADMIN_PASSWORD).
// GET  -> current knowledge (+ defaults)     PUT -> save knowledge     POST {action:'reset'} -> back to defaults
import { getKnowledge, saveKnowledge, resetKnowledge, bump, peek, hashIp } from '../lib/store.mjs';
import { DEFAULT_KNOWLEDGE, PATHS } from '../lib/knowledge-default.mjs';
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/ask-nia-admin' };

const MAX_FAILS = 8; // wrong passwords per visitor per day

async function sha(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function passwordOk(given, real) {
  const [a, b] = await Promise.all([sha(String(given)), sha(String(real))]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];   // constant time
  return diff === 0;
}

const str = (v, max) => (typeof v === 'string' ? v : '').replace(/\u0000/g, '').trim().slice(0, max);
function validUrlKey(k) {
  if (!k) return '';
  const [p, hash] = String(k).split('#');
  if (!PATHS[p]) return '';
  return hash && /^[\w-]{1,40}$/.test(hash) ? `${p}#${hash}` : p;
}
function sanitize(k) {
  if (!k || typeof k !== 'object') throw new Error('bad');
  const offers = (Array.isArray(k.offers) ? k.offers : []).slice(0, 40).map(o => ({
    name: str(o && o.name, 140), nameEn: str(o && o.nameEn, 140), price: str(o && o.price, 80),
    details: str(o && o.details, 700), url: validUrlKey(o && o.url),
  })).filter(o => o.name && o.price);
  const faq = (Array.isArray(k.faq) ? k.faq : []).slice(0, 30).map(f => ({ q: str(f && f.q, 300), a: str(f && f.a, 1200) })).filter(f => f.q && f.a);
  const limit = Math.round(Number(k.dailyLimit));
  return {
    version: 1,
    dailyLimit: Number.isFinite(limit) ? Math.min(10000, Math.max(20, limit)) : DEFAULT_KNOWLEDGE.dailyLimit,
    style: str(k.style, 3000), about: str(k.about, 3000), payments: str(k.payments, 3000), extra: str(k.extra, 4000),
    offers, faq,
    contact: { email: str(k.contact && k.contact.email, 120), instagram: str(k.contact && k.contact.instagram, 120) },
  };
}

export default observe('ask-nia-admin', async (req, context) => {
  // Browsers omit Origin on same-origin GETs; the password (sent as a header, never a cookie) is the real guard.
  if (req.headers.get('origin') && !originAllowed(req)) return json(403, { error: 'forbidden' });
  const real = process.env.ASK_NIA_ADMIN_PASSWORD;
  if (!real || real.length < 10) return json(503, { error: 'not_configured' });

  const h = await hashIp(clientIp(req, context));
  const failKey = `af/${h}/${today()}`;
  if (await peek(failKey) >= MAX_FAILS) return json(429, { error: 'locked' });
  const auth = req.headers.get('authorization') || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await passwordOk(given, real))) {
    await bump(failKey);
    await new Promise(r => setTimeout(r, 600));
    return json(401, { error: 'wrong_password' });
  }

  try {
    if (req.method === 'GET') {
      const { knowledge, custom } = await getKnowledge();
      return json(200, { knowledge, custom, defaults: DEFAULT_KNOWLEDGE, pages: Object.keys(PATHS) });
    }
    if (req.method === 'PUT') {
      let body;
      try { body = await readJson(req, 200 * 1024); } catch { return json(400, { error: 'bad_request' }); }
      let k;
      try { k = sanitize(body && body.knowledge); } catch { return json(400, { error: 'bad_request' }); }
      if (!k.offers.length) return json(400, { error: 'no_offers' });
      await saveKnowledge(k);
      return json(200, { ok: true, knowledge: (await getKnowledge()).knowledge });
    }
    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req, 4096); } catch { return json(400, { error: 'bad_request' }); }
      if (body && body.action === 'reset') { await resetKnowledge(); return json(200, { ok: true, knowledge: DEFAULT_KNOWLEDGE }); }
      return json(400, { error: 'bad_request' });
    }
    return json(405, { error: 'method' });
  } catch (e) {
    console.error('ask-nia-admin:', e && e.message);
    return json(500, { error: 'storage' });
  }
});
