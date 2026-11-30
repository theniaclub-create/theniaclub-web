// Minimal Web Push (VAPID, RFC 8292) without dependencies. Pushes carry no payload, so no message
// encryption is needed: the service worker wakes up and shows the day's notification itself.
// The VAPID key pair is created once and kept in Netlify Blobs (no env variable to set up).
import { xstore, b64u, sha } from './xmas.mjs';

let _keys = null;
export async function vapidKeys() {
  if (_keys) return _keys;
  const s = xstore();
  let k = await s.get('vapid', { type: 'json' });
  if (!k) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const pub = b64u(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
    const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
    k = { pub, priv, created: new Date().toISOString() };
    await s.setJSON('vapid', k);
  }
  const key = await crypto.subtle.importKey('jwk', k.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  _keys = { pub: k.pub, key };
  return _keys;
}

async function jwt(aud, key) {
  const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const head = enc({ typ: 'JWT', alg: 'ES256' });
  const body = enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:theniaclub@gmail.com' });
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head + '.' + body)));
  return head + '.' + body + '.' + b64u(sig);
}

// returns 'ok' | 'gone' (subscription expired, delete it) | 'error'
export async function sendPush(sub) {
  try {
    const { pub, key } = await vapidKeys();
    const u = new URL(sub.endpoint);
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { TTL: String(20 * 3600), Urgency: 'normal', Authorization: `vapid t=${await jwt(u.origin, key)}, k=${pub}`, 'Content-Length': '0' },
    });
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) { console.error('xmas push', res.status, (await res.text()).slice(0, 200)); return 'error'; }
    return 'ok';
  } catch (e) { console.error('xmas push failed', e?.message); return 'error'; }
}

export function validSub(s) {
  if (!s || typeof s.endpoint !== 'string' || s.endpoint.length > 1000) return null;
  try { if (new URL(s.endpoint).protocol !== 'https:') return null; } catch { return null; }
  return { endpoint: s.endpoint, keys: s.keys && typeof s.keys === 'object' ? { p256dh: String(s.keys.p256dh || '').slice(0, 200), auth: String(s.keys.auth || '').slice(0, 100) } : {} };
}
export const subKey = async endpoint => 'p/' + await sha(endpoint);
