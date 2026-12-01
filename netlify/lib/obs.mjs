// Observability for every Netlify Function: one structured log line per request and hourly counters
// in Netlify Blobs (store "health") that the System Health page reads.
// Never logged or stored: query values, bodies, e-mails, names, tokens, IP addresses.
import { getStore } from '@netlify/blobs';

let _s = null;
export function hstore() { if (_s) return _s; try { _s = getStore({ name: 'health', consistency: 'strong' }); } catch { _s = null; } return _s; }
export const hourKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 13);   // 2026-12-01T17

// Path without query string; ids and keys inside the path are not used by our routes.
const route = req => { try { return new URL(req.url).pathname; } catch { return ''; } };
// Error messages can contain user input in rare cases: keep them short and strip anything that looks like an e-mail or token.
export const clean = m => String(m || '').replace(/[\w.+-]+@[\w.-]+/g, '<email>').replace(/[A-Za-z0-9_-]{24,}/g, '<id>').slice(0, 160);

async function record(fn, status, ms, errMsg) {
  const s = hstore(); if (!s) return;
  const key = `m/${fn}/${hourKey()}`;
  try {
    const m = (await s.get(key, { type: 'json' })) || { n: 0, s2: 0, s3: 0, s4: 0, s5: 0, ms: 0, max: 0, codes: {} };
    m.n++; m[`s${Math.floor(status / 100)}`] = (m[`s${Math.floor(status / 100)}`] || 0) + 1;
    m.ms += ms; m.max = Math.max(m.max, ms);
    if (status >= 400) m.codes[status] = (m.codes[status] || 0) + 1;
    await s.setJSON(key, m);
    if (status >= 500) await s.setJSON(`e/${fn}`, { at: new Date().toISOString(), status, msg: clean(errMsg) });
  } catch { /* metrics must never break the request */ }
}

// Wrap a handler: logs + counters, and turns an unexpected exception into a clean 500.
// Counters are written after the response (context.waitUntil) where the platform supports it.
export function observe(fn, handler) {
  return async (req, context) => {
    const t0 = Date.now(); let res, err = null;
    try { res = await handler(req, context); }
    catch (e) {
      err = e;
      res = new Response(JSON.stringify({ error: 'server' }), { status: 500, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    const status = res ? res.status : 204;   // scheduled functions return nothing
    const ms = Date.now() - t0;
    let errMsg = err ? err.message : '';
    if (!errMsg && status >= 500 && res) { try { const j = await res.clone().json(); errMsg = j && j.error ? 'error=' + j.error : ''; } catch { /* not json */ } }
    console.log(JSON.stringify({ fn, method: req ? req.method : 'SCHEDULE', route: req ? route(req) : '', status, ms, ...(errMsg ? { err: clean(errMsg) } : {}) }));
    const p = record(fn, status, ms, errMsg);
    if (context && typeof context.waitUntil === 'function') context.waitUntil(p); else await p;
    return res;
  };
}

// Small named events for things that are not HTTP requests (push run results, mail failures…).
export async function note(name, data) {
  console.log(JSON.stringify({ event: name, ...data }));
  const s = hstore(); if (!s) return;
  try { await s.setJSON(`ev/${name}`, { at: new Date().toISOString(), ...data }); } catch { /* ignore */ }
}

// Hourly ok / fail counter for a background job (e-mail sending, push, webhooks).
export async function tally(name, ok, reason) {
  const s = hstore(); if (!s) return;
  const key = `c/${name}/${hourKey()}`;
  try {
    const m = (await s.get(key, { type: 'json' })) || { ok: 0, fail: 0, reasons: {} };
    if (ok) m.ok++; else { m.fail++; if (reason) m.reasons[clean(reason)] = (m.reasons[clean(reason)] || 0) + 1; }
    await s.setJSON(key, m);
    if (!ok) await s.setJSON(`e/${name}`, { at: new Date().toISOString(), msg: clean(reason) });
  } catch { /* ignore */ }
}
export async function readTallies(names, hours = 24) {
  const s = hstore(); if (!s) return null;
  const now = Date.now(); const out = {};
  await Promise.all(names.map(async n => {
    const rows = await Promise.all(Array.from({ length: hours }, (_, h) => s.get(`c/${n}/${hourKey(now - h * 36e5)}`, { type: 'json' }).catch(() => null)));
    const t = { ok: 0, fail: 0, reasons: {} };
    for (const r of rows) if (r) { t.ok += r.ok || 0; t.fail += r.fail || 0; for (const [k, v] of Object.entries(r.reasons || {})) t.reasons[k] = (t.reasons[k] || 0) + v; }
    t.lastError = await s.get(`e/${n}`, { type: 'json' }).catch(() => null);
    out[n] = t;
  }));
  return out;
}

// Read the last `hours` of counters for the given functions.
export async function readMetrics(fns, hours = 24) {
  const s = hstore(); if (!s) return null;
  const now = Date.now(); const keys = [];
  for (let h = 0; h < hours; h++) keys.push(hourKey(now - h * 36e5));
  const out = {};
  await Promise.all(fns.map(async fn => {
    const rows = await Promise.all(keys.map(k => s.get(`m/${fn}/${k}`, { type: 'json' }).catch(() => null)));
    const tot = { n: 0, s2: 0, s3: 0, s4: 0, s5: 0, ms: 0, max: 0, codes: {} };
    const hourly = rows.map((r, i) => ({ h: keys[i], n: r ? r.n : 0, s5: r ? r.s5 || 0 : 0, s4: r ? r.s4 || 0 : 0 })).reverse();
    for (const r of rows) if (r) {
      for (const k of ['n', 's2', 's3', 's4', 's5', 'ms']) tot[k] += r[k] || 0;
      tot.max = Math.max(tot.max, r.max || 0);
      for (const [c, v] of Object.entries(r.codes || {})) tot.codes[c] = (tot.codes[c] || 0) + v;
    }
    const last = await s.get(`e/${fn}`, { type: 'json' }).catch(() => null);
    out[fn] = { ...tot, avgMs: tot.n ? Math.round(tot.ms / tot.n) : null, hourly, lastError: last };
  }));
  return out;
}
// Delete counters older than `days` (called from the health page now and then).
export async function sweepMetrics(days = 8) {
  const s = hstore(); if (!s) return 0;
  const cut = hourKey(Date.now() - days * 864e5); let n = 0;
  try {
    for (const pre of ['m/', 'c/']) for await (const page of s.list({ prefix: pre, paginate: true })) for (const b of page.blobs) { const h = b.key.split('/').pop(); if (h < cut) { await s.delete(b.key); n++; } }
  } catch { /* ignore */ }
  return n;
}
