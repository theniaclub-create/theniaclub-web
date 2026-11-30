// Shared HTTP helpers for the ASK NIA functions.
const DEFAULT_HOSTS = ['theniaclub.com', 'www.theniaclub.com', 'theniaclub.sk', 'www.theniaclub.sk'];

// Only accept browser calls coming from the site itself (or its Netlify previews).
export function originAllowed(req) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let host;
  try { host = new URL(origin).hostname; } catch { return false; }
  const extra = (process.env.ASK_NIA_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (extra.includes(origin) || extra.includes(host)) return true;
  if (DEFAULT_HOSTS.includes(host)) return true;
  if (host.endsWith('.netlify.app')) return true;
  // the site's own Netlify URL / deploy previews
  const site = process.env.URL || '';
  try { if (site && new URL(site).hostname === host) return true; } catch { /* ignore */ }
  return false;
}

export function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra },
  });
}

export function clientIp(req, context) {
  return (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

export function today() { return new Date().toISOString().slice(0, 10); }

// Read a JSON body with a hard size cap (protects against huge payloads).
export async function readJson(req, maxBytes) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > maxBytes) throw new Error('too_large');
  const text = await req.text();
  if (text.length > maxBytes) throw new Error('too_large');
  return JSON.parse(text);
}
