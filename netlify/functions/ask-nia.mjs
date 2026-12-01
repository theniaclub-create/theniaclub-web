// ASK NIA ✦ — chat endpoint (Netlify Functions v2).
// The browser sends the conversation; this function adds the system prompt built from the
// editable knowledge, calls the Anthropic Messages API with the server-side key and streams
// plain text back. Nothing the visitor writes is stored or logged.
import { logAi } from '../lib/ailog.mjs';
import { getKnowledge, bump, sweep, hashIp } from '../lib/store.mjs';
import { buildSystem, MODE_KEYS } from '../lib/prompt.mjs';
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/ask-nia' };
let lastGoodAuth = 0;   // index of the auth variant that last worked (kept while the instance is warm)

const LIMITS = {
  perTenMin: 20,      // messages per visitor per 10 minutes
  perDay: 100,        // messages per visitor per day
  userChars: 1500,    // one visitor message
  botChars: 4000,     // one earlier assistant message sent back by the browser
  keep: 12,           // messages of history sent to the model
  maxTokens: 1000,
};

function cleanMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 40) return null;
  const out = [];
  for (const m of raw) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return null;
    const content = m.content.replace(/\u0000/g, '').trim();
    if (!content) continue;
    if (m.role === 'user' && content.length > LIMITS.userChars) return 'too_long';
    const c = content.slice(0, LIMITS.botChars);
    const last = out[out.length - 1];
    if (last && last.role === m.role) last.content += '\n\n' + c;   // API needs alternating roles
    else out.push({ role: m.role, content: c });
  }
  let msgs = out.slice(-LIMITS.keep);
  while (msgs.length && msgs[0].role !== 'user') msgs = msgs.slice(1);
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return null;
  return msgs;
}

// Anthropic SSE -> plain text stream
function textStream(upstream, onUsage) {
  const usage = {};
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let buf = '';
  return new ReadableStream({
    async start(ctrl) {
      const reader = upstream.body.getReader();
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, i).trim();
            buf = buf.slice(i + 1);
            if (!line.startsWith('data:')) continue;
            let ev;
            try { ev = JSON.parse(line.slice(5)); } catch { continue; }
            if (ev.type === 'message_start' && ev.message && ev.message.usage) Object.assign(usage, ev.message.usage);
            else if (ev.type === 'message_delta' && ev.usage) Object.assign(usage, ev.usage);
            if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') ctrl.enqueue(enc.encode(ev.delta.text));
            else if (ev.type === 'error') { console.error('ask-nia: stream error', ev.error && ev.error.type); ctrl.enqueue(enc.encode('\u0000ERR')); }
          }
        }
      } catch (e) {
        console.error('ask-nia: stream broke', e && e.message);
        ctrl.enqueue(enc.encode('\u0000ERR'));
      }
      if (onUsage && usage.input_tokens != null) await onUsage(usage);
      ctrl.close();
    },
  });
}

// GET /api/ask-nia?check  -> safe self-test (no tokens used, never shows the key):
// tells whether the key is accepted and the model exists.
async function check(req, context) {
  const key = (process.env.ANTHROPIC_API_KEY || '').trim();
  const model = process.env.ASK_NIA_MODEL || 'claude-haiku-5-5';
  const raw = process.env.ANTHROPIC_API_KEY || '';
  // safe hints only (never the key): its length, the public prefix and stray spaces / quotes from copy-paste
  const out = { version: 'v4', key_set: !!key, key_format_ok: key.length > 40 && !/\s/.test(key), key_length: key.length, key_prefix: key.slice(0, 7),
    key_has_space_inside: /\s/.test(key), key_had_space_around: raw !== raw.trim(), key_has_quotes: /["']/.test(key), model };
  if (!key) return json(200, out);
  const h = await hashIp(clientIp(req, context));
  if (await bump(`c/${h}/${today()}`) > 20) return json(429, { error: 'rate_limited' });
  const ws = (process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
  const W = ws ? { 'anthropic-workspace-id': ws } : {};
  const variants = {
    'xkey_2023': { 'x-api-key': key, 'anthropic-version': '2023-06-01', ...W },
    'xkey_2026': { 'x-api-key': key, 'anthropic-version': '2026-10-21', ...W },
    'bearer_2023': { authorization: `Bearer ${key}`, 'anthropic-version': '2023-06-01' },
    'bearer_2026': { authorization: `Bearer ${key}`, 'anthropic-version': '2026-10-21' },
  };
  out.anthropic = {};
  for (const [name, headers] of Object.entries(variants)) {
    try {
      const r = await fetch(`https://api.anthropic.com/v1/models/${encodeURIComponent(model)}`, { headers });
      let type = '';
      if (!r.ok) { try { type = (await r.json()).error.type; } catch { /* ignore */ } }
      out.anthropic[name] = r.ok ? 'ok' : `${r.status} ${type}`;
    } catch { out.anthropic[name] = 'unreachable'; }
  }
  // ?check=msg also sends one tiny real message (a few tokens) to test the chat call itself
  {
    out.message = {};
    for (const [name, headers] of Object.entries(variants)) {
      try {
        const r = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST', headers: { 'content-type': 'application/json', ...headers },
          body: JSON.stringify({ model, max_tokens: 5, messages: [{ role: 'user', content: 'Ahoj' }] }),
        });
        let info = '';
        if (!r.ok) { try { const e = (await r.json()).error; info = `${e.type}: ${String(e.message).slice(0, 160)}`; } catch { /* ignore */ } }
        out.message[name] = r.ok ? 'ok' : `${r.status} ${info}`;
      } catch { out.message[name] = 'unreachable'; }
    }
    try { await getKnowledge(); out.store = 'ok'; } catch (e) { out.store = 'error: ' + String(e && e.message).slice(0, 120); }
  }
  return json(200, out, { 'cache-control': 'no-store' });
}

export default observe('ask-nia', async (req, context) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (req.method === 'GET' && new URL(req.url).searchParams.has('check')) return check(req, context);
  if (req.method !== 'POST') return json(405, { error: 'method' });
  if (!originAllowed(req)) return json(403, { error: 'forbidden' });

  const key = (process.env.ANTHROPIC_API_KEY || '').trim();
  if (!key) return json(503, { error: 'not_configured' });

  let body;
  try { body = await readJson(req, 64 * 1024); } catch { return json(400, { error: 'bad_request' }); }
  const msgs = cleanMessages(body && body.messages);
  if (msgs === 'too_long') return json(400, { error: 'too_long', max: LIMITS.userChars });
  if (!msgs) return json(400, { error: 'bad_request' });
  const lang = body.lang === 'en' ? 'en' : 'sk';
  const mode = MODE_KEYS.includes(body.mode) ? body.mode : '';
  const page = typeof body.page === 'string' ? body.page.replace(/[^\w\-/#.]/g, '').slice(0, 120) : '/';

  // --- abuse protection (IP is only kept as a salted hash, inside short-lived counters)
  const day = today();
  const now = new Date();
  const slot = `${day}T${String(now.getUTCHours()).padStart(2, '0')}-${Math.floor(now.getUTCMinutes() / 10)}`;
  const h = await hashIp(clientIp(req, context));
  // knowledge and the three rate counters are independent: read/write them in parallel (saves a few hundred ms)
  const [{ knowledge }, m10, mDay, gDay] = await Promise.all([getKnowledge(), bump(`m/${h}/${slot}`), bump(`d/${h}/${day}`), bump(`g/${day}`)]);
  const dailyCap = Math.max(1, Number(knowledge.dailyLimit) || 1500);
  if (Math.random() < 0.02) sweep(day);
  if (m10 > LIMITS.perTenMin || mDay > LIMITS.perDay) return json(429, { error: 'rate_limited' }, { 'retry-after': '600' });
  if (gDay > dailyCap) return json(503, { error: 'busy' });

  // --- call Claude
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  const body2 = JSON.stringify({
    model: process.env.ASK_NIA_MODEL || 'claude-haiku-5-5',
    max_tokens: LIMITS.maxTokens,
    stream: true,
    system: [{ type: 'text', text: buildSystem(knowledge, lang, page, mode), cache_control: { type: 'ephemeral' } }],
    messages: msgs,
  });
  // Older keys use x-api-key; newer account-linked keys may need a bearer token or a newer API version.
  const ws = (process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
  const W = ws ? { 'anthropic-workspace-id': ws } : {};
  const authVariants = [
    { 'x-api-key': key, 'anthropic-version': '2023-06-01', ...W },
    { 'x-api-key': key, 'anthropic-version': '2026-10-21', ...W },
    { authorization: `Bearer ${key}`, 'anthropic-version': '2023-06-01' },
    { authorization: `Bearer ${key}`, 'anthropic-version': '2026-10-21' },
  ];
  let upstream;
  try {
    // start with the variant that worked last time in this warm instance, so no request pays for failed tries
    const order = authVariants.map((a, i) => i).sort((a, b) => (a === lastGoodAuth ? -1 : b === lastGoodAuth ? 1 : a - b));
    for (const [k, i] of order.entries()) {
      const auth = authVariants[i];
      upstream = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', ...auth },
        body: body2,
      });
      if (upstream.ok) lastGoodAuth = i;
      // try the next auth/version variant on any client error except rate limits
      if (upstream.ok || upstream.status === 429 || upstream.status >= 500 || k === order.length - 1) break;
      try { await upstream.body?.cancel(); } catch { /* ignore */ }
    }
  } catch (e) {
    clearTimeout(timer);
    console.error('ask-nia: upstream unreachable', e && e.message);
    return json(502, { error: 'upstream' });
  }
  clearTimeout(timer);
  if (!upstream.ok || !upstream.body) {
    let type = '';
    try { type = (await upstream.json()).error.type; } catch { /* ignore */ }
    console.error('ask-nia: upstream status', upstream.status, type);
    return json(upstream.status === 429 || upstream.status === 529 ? 503 : 502, { error: upstream.status === 429 || upstream.status === 529 ? 'busy' : 'upstream' });
  }

  return new Response(textStream(upstream, u => logAi('ask-nia', 'visitor', u)), {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no' },
  });
});
