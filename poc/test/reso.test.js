// Runs the real RESO client against a tiny fake OData server: OAuth token,
// $filter, $select, $expand=Media, $count, paging and replication.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { ResoClient, buildODataFilter, normalizeProperty, q } from '../lib/reso.js';

const ROWS = [
  { ListingKey: 'K1', ListingId: '1001', StandardStatus: 'Active', ListPrice: 3250000, City: 'Mountain Village', SubdivisionName: 'Village Core', PropertyType: 'Residential', PropertySubType: 'Condominium', BedroomsTotal: 3, BathroomsTotalInteger: 3, UnparsedAddress: '1 Fake Plaza', PublicRemarks: 'Ski-in condo', ListOfficeName: 'Fake Office', ModificationTimestamp: '2026-12-01T00:00:00Z', Media: [{ MediaURL: 'https://x/2.jpg', Order: 2 }, { MediaURL: 'https://x/1.jpg', Order: 1 }] },
  { ListingKey: 'K2', ListingId: '1002', StandardStatus: 'Active', ListPrice: 6900000, City: 'Telluride', PropertyType: 'Residential', PropertySubType: 'Single Family Residence', BedroomsTotal: 4, BathroomsTotalInteger: 4, StreetNumber: '9', StreetName: 'Fake St', ModificationTimestamp: '2026-12-02T00:00:00Z' },
  { ListingKey: 'K3', ListingId: '1003', StandardStatus: 'Closed', ListPrice: 1500000, ClosePrice: 1450000, City: 'Telluride', PropertyType: 'Land', ModificationTimestamp: '2026-12-03T00:00:00Z' },
];

let server, base, seen;

before(async () => {
  seen = [];
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/token') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        const p = new URLSearchParams(body);
        const ok = p.get('grant_type') === 'client_credentials' && p.get('client_secret') === 'shh';
        res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(ok ? { access_token: 'tok', expires_in: 3600 } : { error: 'bad' }));
      });
      return;
    }
    if (req.headers.authorization !== 'Bearer tok') { res.writeHead(401); return res.end('no'); }
    seen.push(url);
    const filter = url.searchParams.get('$filter') || '';
    let rows = ROWS;
    // Just enough OData to prove the query is shaped right.
    if (filter.includes("StandardStatus eq 'Active'")) rows = rows.filter((r) => r.StandardStatus === 'Active');
    if (filter.includes("City eq 'Telluride'")) rows = rows.filter((r) => r.City === 'Telluride');
    const m = filter.match(/ModificationTimestamp gt (\S+)/);
    if (m) rows = rows.filter((r) => r.ModificationTimestamp > m[1]);
    const top = Number(url.searchParams.get('$top') || 100);
    const skip = Number(url.searchParams.get('$skip') || 0);
    const page = rows.slice(skip, skip + top);
    const out = { value: page };
    if (url.searchParams.get('$count') === 'true') out['@odata.count'] = rows.length;
    if (skip + top < rows.length) {
      const next = new URL(url); next.searchParams.set('$skip', String(skip + top));
      out['@odata.nextLink'] = `${base}${next.pathname}${next.search}`;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const client = () => new ResoClient({
  RESO_BASE_URL: `${base}/odata`, RESO_TOKEN_URL: `${base}/token`,
  RESO_CLIENT_ID: 'id', RESO_CLIENT_SECRET: 'shh',
});

test('escapes quotes in OData strings', () => {
  assert.equal(q("O'Neil"), "'O''Neil'");
});

test('builds a filter from parsed search terms', () => {
  const f = buildODataFilter({ minBeds: 3, maxPrice: 5e6, area: 'Mountain Village', propertyType: 'Condo' }, { defaultStatus: 'Active', baseFilter: 'MlsStatus ne \'Withdrawn\'' });
  assert.match(f, /^\(MlsStatus ne 'Withdrawn'\) and StandardStatus eq 'Active'/);
  assert.match(f, /ListPrice le 5000000/);
  assert.match(f, /BedroomsTotal ge 3/);
  assert.match(f, /\(City eq 'Mountain Village' or SubdivisionName eq 'Mountain Village'\)/);
  assert.match(f, /PropertySubType eq 'Condominium'/);
});

test('normalizes RESO fields, photo order and sold price', () => {
  const a = normalizeProperty(ROWS[0]);
  assert.equal(a.propertyType, 'Condo');
  assert.deepEqual(a.photos, ['https://x/1.jpg', 'https://x/2.jpg']);
  assert.equal(normalizeProperty(ROWS[1]).address, '9 Fake St');
  assert.equal(normalizeProperty(ROWS[2]).price, 1450000);
  assert.equal(normalizeProperty(ROWS[2]).propertyType, 'Land');
});

test('searches live with OAuth, $select, $expand and $count', async () => {
  const r = await client().search({ filters: { area: 'Telluride' }, defaultStatus: 'Active' });
  assert.equal(r.total, 1);
  assert.equal(r.listings[0].id, 'K2');
  const sent = seen.at(-1).searchParams;
  assert.ok(sent.get('$select').includes('ListPrice'));
  assert.equal(sent.get('$expand'), 'Media');
  assert.equal(sent.get('$orderby'), 'ModificationTimestamp desc');
});

test('replicates every page through nextLink', async () => {
  const pages = [];
  for await (const p of client().replicate({ pageSize: 2 })) pages.push(p);
  assert.equal(pages.length, 2);
  assert.equal(pages.flat().length, 3);
});

test('replicates only what changed since the last sync', async () => {
  const pages = [];
  for await (const p of client().replicate({ since: '2026-12-01T12:00:00Z' })) pages.push(...p);
  assert.deepEqual(pages.map((l) => l.id), ['K2', 'K3']);
});
