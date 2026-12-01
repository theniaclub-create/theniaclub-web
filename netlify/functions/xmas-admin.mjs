// THE CHRISTMAS CLUB — admin API for /admin/christmas/ (same password as ASK NIA: env ASK_NIA_ADMIN_PASSWORD).
import { originAllowed, json, clientIp, today, readJson } from '../lib/http.mjs';
import { bump, peek, hashIp } from '../lib/store.mjs';
import { xstore, getContent, sanitizeContent, clock, ASSET_RE, sha, normEmail } from '../lib/xmas.mjs';
import { XMAS_DEFAULT } from '../lib/xmas-default.mjs';
import { sendPush } from '../lib/webpush.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/xmas-admin' };

const MAX_FAILS = 8;
const CHUNK = 4 * 1024 * 1024;
const TYPES = {
  'image/jpeg': 15, 'image/png': 15, 'image/webp': 15, 'image/gif': 15,
  'video/mp4': 300, 'video/quicktime': 300, 'video/webm': 300,
  'application/pdf': 60,
};

async function digest(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
async function passwordOk(given, real) {
  const [a, b] = await Promise.all([digest(String(given)), digest(String(real))]);
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };

async function listAll(prefix) {
  const s = xstore(); const out = [];
  for await (const page of s.list({ prefix, paginate: true })) out.push(...page.blobs.map(b => b.key));
  return out;
}

export default observe('xmas-admin', async (req, context) => {
  if (req.headers.get('origin') && !originAllowed(req)) return json(403, { error: 'forbidden' });
  const real = process.env.ASK_NIA_ADMIN_PASSWORD;
  if (!real || real.length < 10) return json(503, { error: 'not_configured' });
  const h = await hashIp(clientIp(req, context));
  const failKey = `xf/${h}/${today()}`;
  if (await peek(failKey) >= MAX_FAILS) return json(429, { error: 'locked' });
  const auth = req.headers.get('authorization') || '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!given || !(await passwordOk(given, real))) {
    await bump(failKey); await new Promise(r => setTimeout(r, 600));
    return json(401, { error: 'wrong_password' });
  }

  const s = xstore();
  const url = new URL(req.url);
  const action = url.searchParams.get('action') || '';
  try {
    if (req.method === 'GET') {
      const what = url.searchParams.get('what') || 'content';
      if (what === 'content') {
        const { content, custom } = await getContent();
        const stats = { users: 0, news: 0, push: 0, opens: {} };
        const [users, subs] = await Promise.all([listAll('u/'), listAll('p/')]);
        stats.users = users.length; stats.push = subs.length;
        await Promise.all(Array.from({ length: 24 }, async (_, i) => { stats.opens[i + 1] = Number((await s.get('stat/open/' + (i + 1), { type: 'json' })) || 0); }));
        return json(200, { content, custom, defaults: XMAS_DEFAULT, stats, clock: clock(content.campaign) });
      }
      if (what === 'assets') {
        const keys = (await listAll('am/'));
        const metas = (await Promise.all(keys.map(k => s.get(k, { type: 'json' })))).filter(m => m && m.done);
        metas.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
        return json(200, { assets: metas });
      }
      if (what === 'users') {
        const keys = await listAll('u/');
        const rows = [['meno', 'email', 'jazyk', 'registracia', 'suhlas_novinky', 'otvorene_darceky', 'ktore_dni', 'notifikacie']];
        for (let i = 0; i < keys.length; i += 50) {
          const us = await Promise.all(keys.slice(i, i + 50).map(k => s.get(k, { type: 'json' })));
          for (const u of us) if (u) rows.push([u.name, u.email, u.lang, u.created, u.news ? 'áno' : 'nie', (u.opened || []).length, (u.opened || []).join(' '), (u.push || []).length ? 'áno' : 'nie']);
        }
        const csv = '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n');
        return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="christmas-club-${today()}.csv"`, 'cache-control': 'no-store' } });
      }
      return json(400, { error: 'bad_request' });
    }

    if (req.method === 'PUT' && action === 'chunk') {      // raw file bytes, one chunk per request
      const id = url.searchParams.get('id'); const n = Number(url.searchParams.get('n'));
      if (!ASSET_RE.test(id || '') || !(n >= 0 && n < 200)) return json(400, { error: 'bad_request' });
      const meta = await s.get('am/' + id, { type: 'json' });
      if (!meta || meta.done) return json(400, { error: 'bad_request' });
      const buf = await req.arrayBuffer();
      if (buf.byteLength > CHUNK || (n < meta.chunks - 1 && buf.byteLength !== CHUNK)) return json(400, { error: 'chunk_size' });
      await s.set(`ad/${id}/${n}`, buf);
      return json(200, { ok: true });
    }

    if (req.method === 'PUT') {
      let body; try { body = await readJson(req, 900 * 1024); } catch { return json(400, { error: 'bad_request' }); }
      let c; try { c = sanitizeContent(body && body.content); } catch { return json(400, { error: 'bad_request' }); }
      await s.setJSON('content', { ...c, updatedAt: new Date().toISOString() });
      return json(200, { ok: true, content: c, clock: clock(c.campaign) });
    }

    if (req.method === 'POST') {
      let body; try { body = await readJson(req, 16 * 1024); } catch { return json(400, { error: 'bad_request' }); }
      if (action === 'upload-start') {
        const type = String(body.type || ''); const size = Number(body.size);
        if (!TYPES[type]) return json(400, { error: 'type' });
        if (!(size > 0 && size <= TYPES[type] * 1024 * 1024)) return json(400, { error: 'size', max: TYPES[type] });
        const id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        const name = String(body.name || 'subor').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 120) || 'subor';
        await s.setJSON('am/' + id, { id, name, type, size, chunks: Math.ceil(size / CHUNK), at: new Date().toISOString(), done: false });
        return json(200, { id, chunk: CHUNK });
      }
      if (action === 'upload-done') {
        const id = String(body.id || ''); if (!ASSET_RE.test(id)) return json(400, { error: 'bad_request' });
        const meta = await s.get('am/' + id, { type: 'json' });
        if (!meta) return json(404, { error: 'not_found' });
        const have = await listAll(`ad/${id}/`);
        if (have.length !== meta.chunks) return json(400, { error: 'incomplete' });
        meta.done = true; await s.setJSON('am/' + id, meta);
        return json(200, { asset: meta });
      }
      if (action === 'asset-delete') {
        const id = String(body.id || ''); if (!ASSET_RE.test(id)) return json(400, { error: 'bad_request' });
        const keys = await listAll(`ad/${id}/`);
        await Promise.all([...keys.map(k => s.delete(k)), s.delete('am/' + id)]);
        return json(200, { ok: true });
      }
      if (action === 'draw') {      // giveaway: one random member who opened gift `day`
        const day = Math.round(Number(body.day));
        if (!(day >= 1 && day <= 24)) return json(400, { error: 'bad_request' });
        const keys = await listAll('u/'); const pool = [];
        for (let i = 0; i < keys.length; i += 50) {
          const us = await Promise.all(keys.slice(i, i + 50).map(k => s.get(k, { type: 'json' })));
          for (const u of us) if (u && (u.opened || []).includes(day)) pool.push(u);
        }
        if (!pool.length) return json(200, { count: 0 });
        const r = crypto.getRandomValues(new Uint32Array(1))[0] % pool.length;
        const w = pool[r];
        return json(200, { count: pool.length, winner: { name: w.name, email: w.email, lang: w.lang } });
      }
      if (action === 'reset') { await s.delete('content'); return json(200, { ok: true, content: XMAS_DEFAULT }); }
      if (action === 'test-push') {      // send a test notification to the devices of one registered e-mail
        const id = await s.get('e/' + await sha(normEmail(body.email)), { type: 'json' });
        const u = id && await s.get('u/' + id, { type: 'json' });
        if (!u) return json(404, { error: 'not_found' });
        const res = [];
        for (const key of u.push || []) { const p = await s.get(key, { type: 'json' }); if (p) res.push(await sendPush(p.sub)); }
        return json(200, { sent: res.filter(r => r === 'ok').length, devices: res.length });
      }
      return json(400, { error: 'bad_request' });
    }
    return json(405, { error: 'method' });
  } catch (e) {
    console.error('xmas-admin error', e?.message);
    return json(500, { error: 'server' });
  }
});
