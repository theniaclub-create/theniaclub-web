// THE NIA CLUB — System Health API for /admin/health/. Same password as the other admin pages.
// Everything shown comes from real data: the hourly counters written by lib/obs.mjs, the order store,
// configuration flags, and (only when asked with ?probe=1) live read-only checks of the outside services.
// No customer names or e-mails are returned.
import { aiReport } from '../lib/ailog.mjs';
import { get as getClub } from '../lib/club.mjs';
import { originAllowed, json, clientIp, today } from '../lib/http.mjs';
import { bump, peek, hashIp, getKnowledge } from '../lib/store.mjs';
import { listKeys, get } from '../lib/club.mjs';
import { mailReady } from '../lib/mail.mjs';
import { stripeEnabled } from '../lib/stripe.mjs';
import { xstore, getContent, clock } from '../lib/xmas.mjs';
import { observe, readMetrics, readTallies, hstore, sweepMetrics } from '../lib/obs.mjs';

export const config = { path: '/api/health-admin' };
const MAX_FAILS = 8;
export const FUNCTIONS = ['ask-nia', 'ask-nia-admin', 'club', 'club-admin', 'club-file', 'shop', 'stripe-webhook', 'submission-created',
  'xmas', 'xmas-admin', 'xmas-file', 'xmas-push', 'nutrition', 'health-admin'];

async function digest(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function passwordOk(given, real) {
  const [a, b] = await Promise.all([digest(String(given)), digest(String(real))]);
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const timed = async (fn) => { const t = Date.now(); try { const r = await fn(); return { ...r, ms: Date.now() - t }; } catch (e) { return { ok: false, detail: e && e.name === 'TimeoutError' ? 'timeout' : 'unreachable', ms: Date.now() - t }; } };
const T = () => AbortSignal.timeout(6000);

// ---------------------------------------------------------------- live probes (read-only, no AI tokens, no e-mails, no payments)
async function probeAnthropic() {
  const key = (process.env.ANTHROPIC_API_KEY || '').trim(); const model = process.env.ASK_NIA_MODEL || 'claude-haiku-5-5';
  if (!key) return { ok: false, detail: 'ANTHROPIC_API_KEY chýba' };
  // the same four key / API-version variants ASK NIA itself uses (account-linked keys need a bearer token or a newer version)
  const ws = (process.env.ANTHROPIC_WORKSPACE_ID || '').trim(); const W = ws ? { 'anthropic-workspace-id': ws } : {};
  const variants = [
    ['x-api-key', { 'x-api-key': key, 'anthropic-version': '2023-06-01', ...W }], ['x-api-key/2026', { 'x-api-key': key, 'anthropic-version': '2026-10-21', ...W }],
    ['bearer', { authorization: `Bearer ${key}`, 'anthropic-version': '2023-06-01' }], ['bearer/2026', { authorization: `Bearer ${key}`, 'anthropic-version': '2026-10-21' }],
  ];
  return timed(async () => {
    const seen = [];
    for (const [name, h] of variants) {
      const r = await fetch(`https://api.anthropic.com/v1/models/${encodeURIComponent(model)}`, { headers: h, signal: T() });
      if (r.ok) return { ok: true, detail: `model ${model} dostupný (${name})` };
      if (r.status === 404) return { ok: false, detail: `kľúč platí, ale model ${model} nenájdený` };
      seen.push(`${name} ${r.status}`);
      if (r.status !== 401 && r.status !== 403 && r.status !== 400) return { ok: false, detail: seen.join(', ') };
    }
    return { ok: false, detail: 'kľúč odmietnutý vo všetkých variantoch (' + seen.join(', ') + ')' };
  });
}
async function probeResend() {
  if (!mailReady()) return { ok: false, detail: 'RESEND_API_KEY alebo MAIL_FROM nie je nastavené' };
  return timed(async () => {
    const r = await fetch('https://api.resend.com/domains', { headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY }, signal: T() });
    if (!r.ok) return { ok: false, detail: `HTTP ${r.status}` };
    const j = await r.json(); const from = String(process.env.MAIL_FROM || '').replace(/.*@/, '').replace(/>.*/, '').toLowerCase();
    const d = (j.data || []).find(x => from && from.endsWith(String(x.name).toLowerCase()));
    return d ? { ok: d.status === 'verified', detail: `doména ${d.name}: ${d.status}` } : { ok: false, detail: `doména odosielateľa (${from || '?'}) nie je v Resend` };
  });
}
async function probeStripe() {
  const k = process.env.STRIPE_SECRET_KEY || '';
  if (!k) return { ok: false, detail: 'STRIPE_SECRET_KEY nie je nastavený' };
  return timed(async () => {
    const r = await fetch('https://api.stripe.com/v1/account', { headers: { authorization: 'Bearer ' + k }, signal: T() });
    if (!r.ok) return { ok: false, detail: `HTTP ${r.status}` };
    const a = await r.json();
    return { ok: !!a.charges_enabled || /_test_/.test(k), detail: `platby ${a.charges_enabled ? 'povolené' : 'zatiaľ nepovolené'} · overenie ${a.details_submitted ? 'odoslané' : 'nedokončené'}` };
  });
}
async function probeBlobs() {
  return timed(async () => {
    const s = hstore(); if (!s) return { ok: false, detail: 'úložisko nedostupné' };
    const v = String(Date.now()); await s.setJSON('probe', { v }); const back = await s.get('probe', { type: 'json' });
    return { ok: !!back && back.v === v, detail: 'zápis aj čítanie OK' };
  });
}

// ---------------------------------------------------------------- orders and e-mails (no personal data)
async function orders() {
  const keys = await listKeys('o/'); const list = (await Promise.all(keys.map(k => get(k)))).filter(Boolean);
  const now = Date.now(), d7 = now - 7 * 864e5, d1 = now - 864e5;
  const by = (f) => list.reduce((m, o) => { const k = f(o); m[k] = (m[k] || 0) + 1; return m; }, {});
  const transfer = list.filter(o => o.method === 'transfer'); const paid = list.filter(o => o.status === 'paid');
  return {
    total: list.length, byStatus: by(o => o.status), byMethod: by(o => o.method || '?'), byProduct: by(o => o.product),
    last24h: list.filter(o => o.createdAt > d1).length, last7d: list.filter(o => o.createdAt > d7).length,
    paid7d: paid.filter(o => (o.paidAt || 0) > d7).length,
    awaitingOver3d: list.filter(o => o.status === 'awaiting' && o.createdAt < now - 3 * 864e5).length,
    review: list.filter(o => o.status === 'review').length,
    lastOrderAt: list.reduce((m, o) => Math.max(m, o.createdAt || 0), 0) || null,
    lastPaidAt: paid.reduce((m, o) => Math.max(m, o.paidAt || 0), 0) || null,
    mail: {
      orderMailSent: transfer.filter(o => o.mail && o.mail.order).length, orderMailTotal: transfer.length,
      accessMailSent: paid.filter(o => o.mail && o.mail.access).length, accessMailTotal: paid.length,
    },
  };
}

async function build(probe) {
  const [metrics, tallies, ord, know] = await Promise.all([readMetrics(FUNCTIONS, 24), readTallies(['mail', 'push', 'stripe_webhook'], 24), orders(), getKnowledge()]);
  const s = xstore(); const { content } = await getContent(); const k = clock(content.campaign);
  let subs = 0; try { for await (const page of s.list({ prefix: 'p/', paginate: true })) subs += page.blobs.length; } catch { subs = null; }
  const lastPush = await hstore()?.get('ev/xmas_push', { type: 'json' }).catch(() => null);
  const pushedToday = await s.get('pushed/' + k.today, { type: 'json' }).catch(() => null);
  const day = today();
  const askToday = await peek(`g/${day}`);
  const checks = probe ? await Promise.all([probeAnthropic(), probeResend(), probeStripe(), probeBlobs()]) : null;
  const sk = process.env.STRIPE_SECRET_KEY || '';
  return {
    generatedAt: new Date().toISOString(),
    deploy: { context: process.env.CONTEXT || null, commit: (process.env.COMMIT_REF || '').slice(0, 7) || null, url: process.env.DEPLOY_PRIME_URL || process.env.URL || null },
    config: {
      anthropicKey: !!(process.env.ANTHROPIC_API_KEY || '').trim(), model: process.env.ASK_NIA_MODEL || 'claude-haiku-5-5', nutritionModel: process.env.NUTRITION_MODEL || null,
      mail: mailReady(), notifyBranded: process.env.NOTIFY_BRANDED === 'true',
      stripe: stripeEnabled(), stripeMode: /_live_/.test(sk) ? 'live' : /_test_/.test(sk) ? 'test' : null, stripeWebhookSecret: !!process.env.STRIPE_WEBHOOK_SECRET,
      clubSecret: !!process.env.CLUB_SECRET, salt: !!process.env.ASK_NIA_SALT,
    },
    probes: checks ? { anthropic: checks[0], resend: checks[1], stripe: checks[2], blobs: checks[3] } : null,
    functions: metrics, tallies,
    ai: { askNiaToday: askToday, askNiaDailyCap: Math.max(1, Number(know.knowledge.dailyLimit) || 1500) },
    orders: ord,
    xmas: { phase: k.phase, unlocked: k.unlocked, subscribers: subs, lastPush, pushedToday: !!pushedToday },
  };
}

export default observe('health-admin', async (req, context) => {
  if (req.headers.get('origin') && !originAllowed(req)) return json(403, { error: 'forbidden' });
  if (req.method !== 'GET') return json(405, { error: 'method' });
  const real = process.env.ASK_NIA_ADMIN_PASSWORD;
  if (!real || real.length < 10) return json(503, { error: 'not_configured' });
  const failKey = `haf/${await hashIp(clientIp(req, context))}/${today()}`;
  if (await peek(failKey) >= MAX_FAILS) return json(429, { error: 'locked' });
  const auth = req.headers.get('authorization') || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await passwordOk(given, real))) { await bump(failKey); await new Promise(r => setTimeout(r, 600)); return json(401, { error: 'wrong_password' }); }
  const u = new URL(req.url);
  if (u.searchParams.get('what') === 'ai') {
    const days = [7, 30, 90].includes(+u.searchParams.get('days')) ? +u.searchParams.get('days') : 30;
    const rep = await aiReport(days);
    for (const x of rep.users) { if (x.key === '-' || x.key === 'visitor') { x.who = x.key === 'visitor' ? 'Návštevníčky webu (ASK NIA)' : 'Bez účtu'; continue; } const c = await getClub(`c/${x.key}`); x.who = c ? c.email : 'zmazaný účet'; }
    return json(200, rep);
  }
  const probe = u.searchParams.get('probe') === '1';
  if (Math.random() < 0.05) sweepMetrics(8);
  return json(200, await build(probe));
});
