import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuery, filterListings, describeFilters } from '../lib/search.js';
import sample from '../data/sample-listings.json' with { type: 'json' };

const AREAS = ['Telluride', 'Mountain Village', 'Ski Ranches', 'Lawson Hill'];

test('reads beds, area and a price cap from plain English', () => {
  const f = parseQuery('3 bed ski-in Mountain Village under $5M', AREAS);
  assert.equal(f.minBeds, 3);
  assert.equal(f.area, 'Mountain Village');
  assert.equal(f.maxPrice, 5_000_000);
  assert.deepEqual(f.keywords, ['ski']);
});

test('reads price ranges and word numbers', () => {
  const f = parseQuery('four bedroom home between 2m and 4.5m', AREAS);
  assert.equal(f.minBeds, 4);
  assert.equal(f.propertyType, 'Single Family');
  assert.equal(f.minPrice, 2_000_000);
  assert.equal(f.maxPrice, 4_500_000);
});

test('prefers the longer area name', () => {
  assert.equal(parseQuery('condo in mountain village', ['Telluride', 'Mountain Village']).area, 'Mountain Village');
});

test('land and sold', () => {
  assert.equal(parseQuery('land under 2m', AREAS).propertyType, 'Land');
  assert.equal(parseQuery('sold homes', AREAS).status, 'Closed');
});

test('filters the sample listings', () => {
  const hits = filterListings(sample.listings, parseQuery('ski-in condo Mountain Village', AREAS));
  assert.ok(hits.length >= 1);
  for (const l of hits) {
    assert.equal(l.city, 'Mountain Village');
    assert.equal(l.propertyType, 'Condo');
    assert.equal(l.status, 'Active');
  }
});

test('describes what it understood', () => {
  assert.equal(describeFilters({ minBeds: 3, area: 'Telluride', maxPrice: 5e6 }), '3+ beds · in Telluride · under $5M');
});
