// THE CHRISTMAS CLUB — shared server logic: campaign clock (Europe/Bratislava), storage, users, content.
// All unlocking is decided here from the server clock, so changing the time on a phone unlocks nothing.
import { getStore } from '@netlify/blobs';
import { XMAS_DEFAULT } from './xmas-default.mjs';

export const TZ = 'Europe/Bratislava';
let _s = null;
export function xstore() {
  if (_s) return _s;
  _s = getStore({ name: 'christmas', consistency: 'strong' });
  return _s;
}

// ---------------------------------------------------------------- time
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function parts(ms) {
  const o = {}; for (const p of fmt.formatToParts(new Date(ms))) o[p.type] = p.value;
  return o;
}
export function localDate(ms = Date.now()) { const p = parts(ms); return `${p.year}-${p.month}-${p.day}`; }
export function localHour(ms = Date.now()) { return Number(parts(ms).hour); }
// UTC ms of local midnight that starts the given local date (YYYY-MM-DD) in Bratislava
export function midnightUtc(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  let guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  for (let i = 0; i < 3; i++) {          // correct by the zone offset (handles DST generally)
    const p = parts(guess);
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    guess -= asUtc - Date.UTC(y, m - 1, d, 0, 0, 0);
  }
  return guess;
}
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const diffDays = (a, b) => Math.round((Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5);

// state of the campaign at `ms`: phase before|live|after|closed, how many gifts are unlocked, when the next one opens
export function clock(campaign, ms = Date.now()) {
  const start = campaign.start, end = campaign.end;
  const today = localDate(ms);
  const n = diffDays(today, start) + 1;                    // 1 on the first day
  let phase, unlocked, next = null;
  if (n < 1) { phase = 'before'; unlocked = 0; next = midnightUtc(start); }
  else if (n <= 24) { phase = 'live'; unlocked = n; if (n < 24) next = midnightUtc(addDays(start, n)); }
  else if (today <= end) { phase = 'after'; unlocked = 24; }
  else { phase = 'closed'; unlocked = 0; }
  const closesAt = midnightUtc(addDays(end, 1));
  return { now: ms, today, phase, unlocked, next, closesAt, start, end };
}

// ---------------------------------------------------------------- content
export async function getContent() {
  try {
    const c = await xstore().get('content', { type: 'json' });
    if (c && c.days) return { content: c, custom: true };
  } catch (e) { console.error('xmas: content read failed', e?.message); }
  return { content: XMAS_DEFAULT, custom: false };
}
export function dayFor(content, n, lang) {
  const d = content.days[String(n)] || {};
  const pick = (d[lang] && (d[lang].title || (d[lang].blocks || []).length)) ? d[lang] : (d.sk || d.en || {});
  return { n, title: pick.title || '', subtitle: pick.subtitle || '', blocks: pick.blocks || [] };
}

// ---------------------------------------------------------------- sanitising (admin input)
const str = (v, max) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\u0000/g, '').trim().slice(0, max);
export const ASSET_RE = /^[a-f0-9]{32}$/;
function url(v) {
  const s = str(v, 600);
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  try { const u = new URL(s); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}
const asset = v => (ASSET_RE.test(String(v || '')) ? String(v) : '');
const BLOCK = {
  text: b => ({ text: str(b.text, 6000) }),
  image: b => ({ asset: asset(b.asset), url: url(b.url), alt: str(b.alt, 200), caption: str(b.caption, 300) }),
  video: b => ({ asset: asset(b.asset), url: url(b.url), caption: str(b.caption, 300) }),
  pdf: b => ({ asset: asset(b.asset), url: url(b.url), label: str(b.label, 120) }),
  recipe: b => ({ title: str(b.title, 140), time: str(b.time, 60), serves: str(b.serves, 60), ingredients: str(b.ingredients, 3000), steps: str(b.steps, 5000), note: str(b.note, 800) }),
  workout: b => ({ title: str(b.title, 140), note: str(b.note, 1200), exercises: str(b.exercises, 4000) }),
  quiz: b => ({ questions: (Array.isArray(b.questions) ? b.questions : []).slice(0, 15).map(q => {
    const options = (Array.isArray(q && q.options) ? q.options : []).slice(0, 6).map(o => str(o, 200)).filter(Boolean);
    const correct = Math.max(0, Math.min(options.length - 1, Math.round(Number(q && q.correct) || 0)));
    return { q: str(q && q.q, 300), options, correct, why: str(q && q.why, 800) };
  }).filter(q => q.q && q.options.length >= 2) }),
  code: b => ({ code: str(b.code, 40), text: str(b.text, 600), until: str(b.until, 80) }),
  link: b => ({ label: str(b.label, 120), url: url(b.url) }),
  ask: b => ({ label: str(b.label, 120), starter: str(b.starter, 400) }),
  note: b => ({ text: str(b.text, 1500) }),   // admin-only reminder, never sent to visitors
};
function blocks(list) {
  return (Array.isArray(list) ? list : []).slice(0, 30).map(b => {
    const t = b && BLOCK[b.type] ? b.type : null;
    return t ? { type: t, ...BLOCK[t](b) } : null;
  }).filter(Boolean);
}
export function sanitizeContent(c) {
  if (!c || typeof c !== 'object' || !c.days) throw new Error('bad');
  const dateOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
  const camp = c.campaign || {};
  const out = { version: 1, campaign: {
    start: dateOk(camp.start) ? camp.start : XMAS_DEFAULT.campaign.start,
    end: dateOk(camp.end) ? camp.end : XMAS_DEFAULT.campaign.end,
  }, days: {} };
  if (out.campaign.end < addDays(out.campaign.start, 23)) out.campaign.end = addDays(out.campaign.start, 23);
  for (let n = 1; n <= 24; n++) {
    const d = c.days[String(n)] || {};
    out.days[String(n)] = {};
    for (const L of ['sk', 'en']) {
      const x = d[L] || {};
      out.days[String(n)][L] = { title: str(x.title, 120), subtitle: str(x.subtitle, 240), blocks: blocks(x.blocks) };
    }
  }
  return out;
}
// what a visitor may see of a block (drops admin notes)
export function publicBlocks(list) { return (list || []).filter(b => b.type !== 'note'); }

// ---------------------------------------------------------------- users
export const b64u = buf => Buffer.from(buf).toString('base64url');
export async function sha(s) { return b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).slice(0, 32); }
export const normEmail = e => str(e, 200).toLowerCase();
export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

export async function newToken(userId) {
  const tok = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await xstore().setJSON('t/' + await sha(tok), { id: userId, at: Date.now() });
  return tok;
}
export async function userFromReq(req) {
  const a = req.headers.get('authorization') || '';
  const tok = a.startsWith('Bearer ') ? a.slice(7).trim() : '';
  if (!tok || tok.length > 100) return null;
  const t = await xstore().get('t/' + await sha(tok), { type: 'json' });
  if (!t || !t.id) return null;
  const u = await xstore().get('u/' + t.id, { type: 'json' });
  return u || null;
}
export async function saveUser(u) { await xstore().setJSON('u/' + u.id, u); }
export function publicUser(u) { return u ? { name: (u.name || '').split(' ')[0], opened: u.opened || [], lang: u.lang, push: !!(u.push && u.push.length) } : null; }

// non-atomic counters for the admin statistics
export async function inc(key) {
  try { const s = xstore(); const v = Number((await s.get(key, { type: 'json' })) || 0) + 1; await s.setJSON(key, v); return v; } catch { return 0; }
}
