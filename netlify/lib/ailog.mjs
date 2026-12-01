// AI usage ledger: one empty blob per model call, with everything encoded in its key
// (day / feature / member id / input / output / cache-read / cache-write tokens).
// Listing a prefix is enough to build the report: exact counts, no read-modify-write races,
// no personal data beyond the member's internal id.
import { getStore } from '@netlify/blobs';

let _s = null;
const store = () => { if (!_s) _s = getStore({ name: 'ai-usage', consistency: 'strong' }); return _s; };
const day = t => new Date(t).toISOString().slice(0, 10);
const safe = v => String(v || '-').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40) || '-';
const n = v => Math.max(0, Math.round(Number(v) || 0));

export async function logAi(feature, cid, usage) {
  try {
    const u = usage || {};
    const key = ['ai', day(Date.now()), safe(feature), safe(cid), n(u.input_tokens), n(u.output_tokens),
      n(u.cache_read_input_tokens), n(u.cache_creation_input_tokens), Math.random().toString(36).slice(2, 8)].join('/');
    await store().set(key, '');
  } catch (e) { console.error('ailog write failed', e && e.message); }   // never breaks the feature
}

// Prices are not hard-coded: set AI_PRICE_IN / AI_PRICE_OUT (USD per million tokens) in Netlify
// from the current price list of the model in use. Cache reads/writes use the usual multipliers.
export function prices() {
  const pin = Number(process.env.AI_PRICE_IN), pout = Number(process.env.AI_PRICE_OUT);
  return pin > 0 && pout > 0 ? { in: pin, out: pout } : null;
}
const cost = (r, P) => P ? (r.in * P.in + r.out * P.out + r.cr * P.in * 0.1 + r.cw * P.in * 1.25) / 1e6 : null;

export async function aiReport(days = 30) {
  const P = prices();
  const byFeature = {}, byUser = {}, byDay = {};
  const add = (map, k, r) => { const x = map[k] || (map[k] = { calls: 0, in: 0, out: 0, cr: 0, cw: 0 }); x.calls++; x.in += r.in; x.out += r.out; x.cr += r.cr; x.cw += r.cw; };
  for (let i = 0; i < days; i++) {
    const d = day(Date.now() - i * 864e5);
    for await (const page of store().list({ prefix: `ai/${d}/`, paginate: true })) {
      for (const b of page.blobs) {
        const [, , feature, cid, a, o, cr, cw] = b.key.split('/');
        const r = { in: n(a), out: n(o), cr: n(cr), cw: n(cw) };
        add(byFeature, feature, r); add(byUser, cid, r); add(byDay, d, r);
      }
    }
  }
  const fin = map => Object.entries(map).map(([k, r]) => ({ key: k, ...r, usd: cost(r, P) })).sort((a, b) => (b.in + b.out) - (a.in + a.out));
  return { days, priced: !!P, prices: P, features: fin(byFeature), users: fin(byUser).slice(0, 25), perDay: fin(byDay).sort((a, b) => a.key < b.key ? 1 : -1) };
}
