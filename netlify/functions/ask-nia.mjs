// ASK NIA ✦ — chat endpoint (Netlify Functions v2).
// The browser sends the conversation; this function adds the system prompt built from the
// editable knowledge, calls the Anthropic Messages API with the server-side key and streams
// plain text back. Nothing the visitor writes is stored or logged.
import { getKnowledge, bump, sweep, hashIp } from '../lib/store.mjs';
import { buildSystem } from '../lib/prompt.mjs';
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';

export const config = { path: '/api/ask-nia' };

const LIMITS = {
  perTenMin: 20,      // messages per visitor per 10 minutes
  perDay: 100,        // messages per visitor per day
  userChars: 1500,    // one visitor message
  botChars: 4000,     // one earlier assistant message sent back by the browser
  keep: 12,           // messages of history sent to the model
  maxTokens: 700,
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
function textStream(upstream) {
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
            if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') ctrl.enqueue(enc.encode(ev.delta.text));
            else if (ev.type === 'error') { console.error('ask-nia: stream error', ev.error && ev.error.type); ctrl.enqueue(enc.encode('\u0000ERR')); }
          }
        }
      } catch (e) {
        console.error('ask-nia: stream broke', e && e.message);
        ctrl.enqueue(enc.encode('\u0000ERR'));
      }
      ctrl.close();
    },
  });
}

// GET /api/ask-nia?check  -> safe self-test (no tokens used, never shows the key):
// tells whether the key is accepted and the model exists.
async function check(req, context) {
  const key = (process.env.ANTHROPIC_API_KEY || '').trim();
  const model = process.env.ASK_NIA_MODEL || 'claude-haiku-5-5';
  const kind = (key.match(/^sk-ant-([a-z]+)\d*-/) || [])[1] || 'unknown';
  const out = { key_set: !!key, key_format_ok: key.length > 40 && !/\s/.test(key), key_kind: kind, key_len: key.length, key_end: key.slice(-4), workspace_set: !!process.env.ANTHROPIC_WORKSPACE_ID, model };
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
  return json(200, out, { 'cache-control': 'no-store' });
}

export default async (req, context) => {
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
  const page = typeof body.page === 'string' ? body.page.replace(/[^\w\-/#.]/g, '').slice(0, 120) : '/';

  // --- abuse protection (IP is only kept as a salted hash, inside short-lived counters)
  const day = today();
  const now = new Date();
  const slot = `${day}T${String(now.getUTCHours()).padStart(2, '0')}-${Math.floor(now.getUTCMinutes() / 10)}`;
  const h = await hashIp(clientIp(req, context));
  const { knowledge } = await getKnowledge();
  const dailyCap = Math.max(1, Number(knowledge.dailyLimit) || 1500);
  const [m10, mDay, gDay] = await Promise.all([bump(`m/${h}/${slot}`), bump(`d/${h}/${day}`), bump(`g/${day}`)]);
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
    system: [{ type: 'text', text: buildSystem(knowledge, lang, page), cache_control: { type: 'ephemeral' } }],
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
    for (const [i, auth] of authVariants.entries()) {
      upstream = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', ...auth },
        body: body2,
      });
      if ((upstream.status !== 401 && upstream.status !== 403) || i === authVariants.length - 1) break;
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

  return new Response(textStream(upstream), {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no' },
  });
};
