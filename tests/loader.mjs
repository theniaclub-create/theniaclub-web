// node --import ./tests/loader.mjs : maps @netlify/blobs to the in-memory stub
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (spec === '@netlify/blobs') return { url: new URL('./stubs/blobs.mjs', ${JSON.stringify(import.meta.url)}).href, shortCircuit: true };
  return next(spec, ctx);
}`));
