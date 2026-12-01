// In-memory stand-in for @netlify/blobs used by the tests.
const stores = new Map();
export function getStore({ name }) {
  if (!stores.has(name)) stores.set(name, new Map());
  const m = stores.get(name);
  return {
    async get(k, o) { const v = m.get(k); return v === undefined ? null : (o && o.type === 'json' ? JSON.parse(v) : v); },
    async setJSON(k, v) { m.set(k, JSON.stringify(v)); },
    async set(k, v) { m.set(k, String(v)); },
    async delete(k) { m.delete(k); },
    list({ prefix = '', paginate } = {}) {
      const blobs = [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key }));
      if (paginate) return (async function* () { yield { blobs }; })();
      return Promise.resolve({ blobs });
    },
  };
}
export const __stores = stores;
