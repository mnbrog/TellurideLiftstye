// Replication: copy the MLS feed into data/cache.json, then serve it with
// LISTING_SOURCE=cache. Run it on a schedule (e.g. every 15 minutes).
// Some providers (MLS Grid, for one) require this instead of live queries.
// Pass --full to start over instead of picking up changes since the last run.
import { readFile, writeFile, rename } from 'node:fs/promises';
import { ResoClient } from '../lib/reso.js';

const file = new URL('../data/cache.json', import.meta.url);
const full = process.argv.includes('--full');

let cache = { syncedThrough: null, listings: [] };
if (!full) {
  try { cache = JSON.parse(await readFile(file, 'utf8')); } catch { /* first run */ }
}

const byId = new Map(cache.listings.map((l) => [l.id, l]));
const client = new ResoClient(process.env);
let newest = cache.syncedThrough;
let seen = 0;

console.log(cache.syncedThrough ? `Syncing changes since ${cache.syncedThrough}` : 'Full sync');
for await (const page of client.replicate({ since: cache.syncedThrough })) {
  for (const l of page) {
    byId.set(l.id, l);
    if (l.updatedAt && (!newest || l.updatedAt > newest)) newest = l.updatedAt;
  }
  seen += page.length;
  process.stdout.write(`\r  ${seen} records`);
}

// Off-market listings must leave a public site. Keep only what can be shown.
const SHOW = new Set(['Active', 'Active Under Contract', 'Pending', 'Closed']);
const listings = [...byId.values()].filter((l) => SHOW.has(l.status));
const tmp = new URL('../data/cache.json.tmp', import.meta.url);
await writeFile(tmp, JSON.stringify({ syncedThrough: newest, syncedAt: new Date().toISOString(), listings }));
await rename(tmp, file);
console.log(`\nDone: ${listings.length} listings in data/cache.json (through ${newest ?? 'n/a'}).`);
