// Step 1 once you have credentials: `npm run check`.
// Gets a token, pulls one listing, and reports which fields your MLS sends,
// so you know the feed works before you look at the site.
import { ResoClient, SELECT_FIELDS, normalizeProperty } from '../lib/reso.js';

const client = new ResoClient(process.env);
console.log(`Connecting to ${client.baseUrl} …`);

try {
  await client.token();
  console.log('✓ Authenticated');
} catch (err) {
  console.error('✗ Could not get a token:', err.message);
  process.exit(1);
}

let json;
try {
  const p = new URLSearchParams({ $top: '1', $count: 'true' });
  if (client.baseFilter) p.set('$filter', client.baseFilter);
  if (client.expandMedia) p.set('$expand', 'Media');
  json = await client.get(`${client.resource}?${p.toString().replace(/\+/g, '%20')}`);
} catch (err) {
  console.error(`✗ Could not read ${client.resource}:`, err.message);
  console.error('  If the error mentions $expand, set RESO_EXPAND_MEDIA=false and try again.');
  process.exit(1);
}

const row = json.value?.[0];
if (!row) {
  console.log('✓ Connected, but the feed returned no listings. Check RESO_BASE_FILTER and your feed permissions.');
  process.exit(0);
}
console.log(`✓ Read ${client.resource}${json['@odata.count'] != null ? ` (${json['@odata.count']} records available)` : ''}`);

const missing = SELECT_FIELDS.filter((f) => !(f in row));
console.log(`✓ ${SELECT_FIELDS.length - missing.length}/${SELECT_FIELDS.length} expected fields present`);
if (missing.length) console.log(`  Missing (fine if unused by your MLS): ${missing.join(', ')}`);
console.log(`  Photos: ${Array.isArray(row.Media) ? `${row.Media.length} in Media` : 'none returned'}`);
console.log(`  Server-side paging: ${json['@odata.nextLink'] ? 'nextLink' : '$skip'}`);

const l = normalizeProperty(row);
console.log('\nFirst listing as the site will show it:');
console.log(`  ${l.address}, ${l.city} · ${l.price?.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} · ${l.status}`);
console.log(`  ${l.beds ?? '–'} bd · ${l.baths ?? '–'} ba · ${l.sqft ?? '–'} sq ft · ${l.propertyType}`);
console.log(`  Courtesy of ${l.listOffice ?? 'unknown office'}`);
console.log('\nNext: set LISTING_SOURCE=reso (or run `npm run sync` and use LISTING_SOURCE=cache), then `npm start`.');
