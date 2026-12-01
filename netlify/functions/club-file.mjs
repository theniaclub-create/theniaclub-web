// THE NIA CLUB — serves a purchased PDF through a short-lived signed URL (made by /api/club for the owner).
// The PDFs live in netlify/private (bundled with this function only, never published as static files).
import { createReadStream, statSync } from 'node:fs';
import { Readable } from 'node:stream';
import path from 'node:path';
import { PRODUCTS, verifyDownload, get } from '../lib/club.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/club-file' };

export default observe('club-file', async (req, context) => {
  const q = new URL(req.url).searchParams;
  const p = q.get('p'), f = q.get('f'), c = q.get('c');
  const pr = PRODUCTS[p]; const file = pr && pr.files.find(x => x.id === f);
  if (!file || !(await verifyDownload(p, f, c, q.get('e'), q.get('s')))) return new Response('Odkaz vypršal. Otvor knižnicu a klikni na stiahnutie znova.', { status: 403, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const cust = await get('c/' + c);
  if (!cust || !cust.products || !cust.products[p]) return new Response('Not found', { status: 404 });
  // bundled via netlify.toml included_files; look relative to the task root and the cwd
  const roots = [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..')].filter(Boolean);
  let fp = null, size = 0;
  for (const r of roots) { try { const f = path.join(r, 'netlify', 'private', file.file); size = statSync(f).size; fp = f; break; } catch { /* next */ } }
  if (!fp) { console.error('club-file: missing', file.file, roots); return new Response('Not found', { status: 404 }); }
  return new Response(Readable.toWeb(createReadStream(fp)), {
    status: 200,
    headers: {
      'content-type': 'application/pdf', 'content-length': String(size), 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff',
      'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    },
  });
});
