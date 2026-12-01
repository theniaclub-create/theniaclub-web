// THE CHRISTMAS CLUB — serves files uploaded in the admin (photos, videos, PDFs) from Netlify Blobs.
// Files are stored in 4 MB chunks; range requests (needed by iPhone video playback) are answered
// with at most one chunk's worth of bytes, which browsers handle by asking for the next range.
import { xstore, ASSET_RE } from '../lib/xmas.mjs';
import { observe } from '../lib/obs.mjs';

export const config = { path: '/api/xmas-file/:id' };
const CHUNK = 4 * 1024 * 1024;

export default observe('xmas-file', async (req, context) => {
  const id = (context.params && context.params.id || '').split('.')[0];
  if (!ASSET_RE.test(id)) return new Response('Not found', { status: 404 });
  const s = xstore();
  const meta = await s.get('am/' + id, { type: 'json' });
  if (!meta || !meta.done) return new Response('Not found', { status: 404 });
  const base = {
    'content-type': meta.type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
    ...(meta.type === 'application/pdf' ? {} : { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" }),
    'content-disposition': `${meta.type === 'application/pdf' && new URL(req.url).searchParams.get('dl') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(meta.name)}`,
  };
  const size = meta.size;
  const range = req.headers.get('range');
  let start = 0, end = size - 1, partial = false;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); }
    else { start = Number(m[1]); if (m[2] !== '') end = Math.min(size - 1, Number(m[2])); }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    end = Math.min(end, start + CHUNK - 1);     // one chunk per answer at most
    partial = true;
  } else if (size > 18 * 1024 * 1024) {
    // large file without a range: answer the first part as a range so the browser keeps going
    end = CHUNK - 1; partial = true;
  }
  const first = Math.floor(start / CHUNK), last = Math.floor(end / CHUNK);
  const stream = new ReadableStream({
    async start(ctrl) {
      try {
        for (let n = first; n <= last; n++) {
          const buf = new Uint8Array(await s.get(`ad/${id}/${n}`, { type: 'arrayBuffer' }));
          const a = n === first ? start - n * CHUNK : 0;
          const b = n === last ? end - n * CHUNK + 1 : buf.length;
          ctrl.enqueue(buf.subarray(a, b));
        }
        ctrl.close();
      } catch (e) { ctrl.error(e); }
    },
  });
  const headers = { ...base, 'content-length': String(end - start + 1) };
  if (partial) headers['content-range'] = `bytes ${start}-${end}/${size}`;
  return new Response(req.method === 'HEAD' ? null : stream, { status: partial ? 206 : 200, headers });
});
