// Small storage layer over Netlify Blobs, with an in-memory fallback so the chat
// keeps working (with defaults) even if Blobs is momentarily unavailable.
import { getStore } from '@netlify/blobs';
import { DEFAULT_KNOWLEDGE } from './knowledge-default.mjs';

const mem = new Map();
let _store = null;
function store() {
  if (_store) return _store;
  try { _store = getStore({ name: 'ask-nia', consistency: 'strong' }); } catch { _store = null; }
  return _store;
}

export async function getKnowledge() {
  try {
    const s = store();
    const k = s && await s.get('knowledge', { type: 'json' });
    if (k && typeof k === 'object') return { knowledge: { ...DEFAULT_KNOWLEDGE, ...k }, custom: true };
  } catch (e) { console.error('ask-nia: knowledge read failed', e?.message); }
  return { knowledge: DEFAULT_KNOWLEDGE, custom: false };
}
export async function saveKnowledge(k) {
  const s = store(); if (!s) throw new Error('storage unavailable');
  await s.setJSON('knowledge', { ...k, updatedAt: new Date().toISOString() });
}
export async function resetKnowledge() {
  const s = store(); if (!s) throw new Error('storage unavailable');
  await s.delete('knowledge');
}

// Counter with a window key; returns the new value. Not atomic (Blobs has no increment),
// which is fine for abuse protection — the Anthropic spend limit is the hard ceiling.
export async function bump(key) {
  const s = store();
  if (!s) { const v = (mem.get(key) || 0) + 1; mem.set(key, v); return v; }
  try {
    const cur = (await s.get('rl/' + key, { type: 'json' })) || 0;
    const v = Number(cur) + 1;
    await s.setJSON('rl/' + key, v);
    return v;
  } catch { const v = (mem.get(key) || 0) + 1; mem.set(key, v); return v; }
}
export async function peek(key) {
  try { const s = store(); return s ? Number((await s.get('rl/' + key, { type: 'json' })) || 0) : (mem.get(key) || 0); }
  catch { return mem.get(key) || 0; }
}
// Occasionally delete counters from previous days so the store stays small.
export async function sweep(today) {
  try {
    const s = store(); if (!s) return;
    const { blobs } = await s.list({ prefix: 'rl/' });
    await Promise.all(blobs.filter(b => !b.key.includes(today)).slice(0, 200).map(b => s.delete(b.key)));
  } catch { /* best effort */ }
}

export async function hashIp(ip) {
  const salt = process.env.ASK_NIA_SALT || 'theniaclub-ask-nia';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + (ip || 'unknown')));
  return [...new Uint8Array(d)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
