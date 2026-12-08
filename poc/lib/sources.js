// A listing source is anything with search() and getListing(). The site never
// knows which one it is talking to, so swapping sample data for the live MLS
// is one environment variable.
import { readFile } from 'node:fs/promises';
import { filterListings, sortListings } from './search.js';
import { ResoClient } from './reso.js';

const root = new URL('../', import.meta.url);

function memorySource(name, load, tenant) {
  return {
    name,
    async search({ filters = {}, sort = 'newest', top = 24, skip = 0 } = {}) {
      const all = await load();
      const hits = sortListings(filterListings(all, filters, tenant.defaultStatus), sort);
      return { listings: hits.slice(skip, skip + top), total: hits.length };
    },
    async getListing(id) {
      return (await load()).find((l) => l.id === id) ?? null;
    },
  };
}

async function readJson(rel) {
  return JSON.parse(await readFile(new URL(rel, root), 'utf8'));
}

// Small in-memory cache so a busy page doesn't hammer the MLS.
function cached(source, minutes) {
  const ttl = minutes * 60_000;
  const store = new Map();
  const wrap = (fn, prefix) => async (arg) => {
    const key = prefix + JSON.stringify(arg);
    const hit = store.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value;
    const value = await fn(arg);
    store.set(key, { at: Date.now(), value });
    if (store.size > 500) store.delete(store.keys().next().value);
    return value;
  };
  return {
    name: source.name,
    search: wrap((a) => source.search(a), 's:'),
    getListing: wrap((a) => source.getListing(a), 'g:'),
  };
}

export function createSource(env, tenant) {
  const kind = (env.LISTING_SOURCE || 'sample').toLowerCase();
  if (kind === 'reso') {
    const client = new ResoClient(env);
    const live = {
      name: 'reso',
      search: (opts) => client.search({ ...opts, defaultStatus: opts.filters?.status || tenant.defaultStatus }),
      getListing: (id) => client.getListing(id),
    };
    return cached(live, Number(env.CACHE_MINUTES || 10));
  }
  if (kind === 'cache') {
    let memo = null;
    let at = 0;
    const load = async () => {
      // Re-read the file once a minute so a running sync shows up.
      if (!memo || Date.now() - at > 60_000) {
        memo = (await readJson('data/cache.json')).listings;
        at = Date.now();
      }
      return memo;
    };
    return memorySource('cache', load, tenant);
  }
  const load = async () => (await readJson('data/sample-listings.json')).listings;
  return memorySource('sample', load, tenant);
}
