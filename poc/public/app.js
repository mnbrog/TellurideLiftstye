import { parseQuery, describeFilters, filterListings, sortListings } from '/lib/search.js';

// Two ways to get data: the server's API, or (in the single-file demo build)
// listings baked into the page. Everything below the data layer is the same.
const STATIC = window.DEMO_DATA || null;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

let config = null;
let lastResult = null;

const data = {
  async config() {
    if (STATIC) return { ...STATIC.config, source: 'sample' };
    return (await fetch('/api/config')).json();
  },
  async search(params) {
    if (STATIC) {
      const filters = parseQuery(params.get('q') || '', STATIC.config.areas);
      const num = (k) => parseInt(params.get(k), 10) || undefined;
      if (num('maxPrice')) filters.maxPrice = num('maxPrice');
      if (num('beds')) filters.minBeds = num('beds');
      if (params.get('area')) filters.area = params.get('area');
      if (params.get('type')) filters.propertyType = params.get('type');
      if (params.get('status')) filters.status = params.get('status');
      const hits = sortListings(filterListings(STATIC.listings, filters, STATIC.config.defaultStatus), params.get('sort') || 'newest');
      const pageSize = STATIC.config.pageSize || 24;
      const page = num('page') || 1;
      return {
        listings: hits.slice((page - 1) * pageSize, page * pageSize),
        total: hits.length, page, pageSize, filters,
        understood: describeFilters(filters), source: 'sample', fetchedAt: new Date().toISOString(),
      };
    }
    const res = await fetch(`/api/listings?${params}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.detail || json.error || `HTTP ${res.status}`);
    return json;
  },
  async listing(id) {
    if (STATIC) return STATIC.listings.find((l) => l.id === id) || null;
    const res = await fetch(`/api/listings/${encodeURIComponent(id)}`);
    return res.ok ? res.json() : null;
  },
};

const money = (n) => (n == null ? 'Price on request' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function metaLine(l) {
  const bits = [];
  if (l.beds != null) bits.push(plural(l.beds, 'bed'));
  if (l.baths != null) bits.push(plural(l.baths, 'bath'));
  if (l.sqft) bits.push(`${l.sqft.toLocaleString()} sq ft`);
  if (l.acres && (!l.sqft || l.propertyType === 'Land' || l.acres >= 1)) bits.push(`${l.acres} ac`);
  return bits.join(' · ') || l.propertyType;
}

// Muted mountain colours, picked from the listing id, until there are photos.
function placeholder(l, cls) {
  let h = 0;
  for (const c of l.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pairs = [['#5d7a7f', '#a9b8a7'], ['#6e6253', '#c4ad8c'], ['#3f5566', '#9db1bf'], ['#5a6b4f', '#b7c19c'], ['#7a5a4a', '#d0a98d']];
  const [a, b] = pairs[h % pairs.length];
  const box = el('div', `${cls} ph`, l.subdivision || l.city);
  box.style.background = `linear-gradient(160deg, ${b} 0%, ${a} 100%)`;
  return box;
}

function photoOf(l, cls) {
  if (!l.photos?.length) return placeholder(l, cls);
  const img = el('img', cls);
  img.src = l.photos[0];
  img.alt = `Photo of ${l.address}`;
  img.loading = 'lazy';
  img.onerror = () => img.replaceWith(placeholder(l, cls));
  return img;
}

function statusLabel(s) {
  return s === 'Closed' ? 'Sold' : s === 'Active' ? null : s;
}

function card(l) {
  const c = el('button', 'card');
  c.type = 'button';
  const wrap = el('div', 'photo-wrap');
  wrap.append(photoOf(l, 'photo'));
  const st = statusLabel(l.status);
  if (st) wrap.append(el('span', 'badge', st));
  const body = el('div', 'card-body');
  body.append(
    el('div', 'price', money(l.price)),
    el('div', 'addr', l.address),
    el('div', 'meta', [l.subdivision, l.city].filter(Boolean).join(', ')),
    el('div', 'meta', metaLine(l)),
  );
  if (config?.idx?.showListingOffice && l.listOffice) body.append(el('div', 'courtesy', `Listing courtesy of ${l.listOffice}`));
  c.append(wrap, body);
  c.addEventListener('click', () => openDetail(l.id));
  return c;
}

function readForm() {
  const p = new URLSearchParams(location.search);
  const set = (k, v) => (v ? p.set(k, v) : p.delete(k));
  set('q', $('q').value.trim());
  set('area', $('f-area').value);
  set('type', $('f-type').value);
  set('beds', $('f-beds').value);
  set('maxPrice', $('f-max').value);
  set('status', $('f-status').value);
  set('sort', $('f-sort').value === 'newest' ? '' : $('f-sort').value);
  return p;
}

function writeForm(p) {
  $('q').value = p.get('q') || '';
  $('f-area').value = p.get('area') || '';
  $('f-type').value = p.get('type') || '';
  $('f-beds').value = p.get('beds') || '';
  $('f-max').value = p.get('maxPrice') || '';
  $('f-status').value = p.get('status') || '';
  $('f-sort').value = p.get('sort') || 'newest';
}

async function run(params, { push = true } = {}) {
  if (push) {
    // Keeps searches shareable by link. Some embedded previews forbid it.
    try { history.pushState(null, '', params.toString() ? `?${params}` : location.pathname); } catch { /* ignore */ }
  }
  $('grid').replaceChildren(el('p', 'empty', 'Loading listings…'));
  $('count').textContent = '';
  try {
    const r = await data.search(params);
    lastResult = r;
    render(r, params);
  } catch (err) {
    $('grid').replaceChildren(el('div', 'error', `Couldn't reach the MLS just now. ${err.message}`));
  }
}

function render(r, params) {
  const u = $('understood');
  u.replaceChildren();
  if (params.get('q') && r.understood) {
    u.append('Searching for ', el('b', null, r.understood));
  }
  const total = r.total ?? r.listings.length;
  $('count').textContent = r.listings.length
    ? `${total.toLocaleString()} ${total === 1 ? 'listing' : 'listings'}${r.total == null ? '+' : ''}`
    : '';
  if (!r.listings.length) {
    $('grid').replaceChildren(el('p', 'empty', 'No listings match that yet. Try a wider price range or another area.'));
  } else {
    $('grid').replaceChildren(...r.listings.map(card));
  }
  const pages = r.total != null ? Math.ceil(r.total / r.pageSize) : null;
  const pager = $('pager');
  pager.replaceChildren();
  if (r.page > 1 || (pages && r.page < pages) || (!pages && r.listings.length === r.pageSize)) {
    const go = (n) => () => { const p = new URLSearchParams(params); p.set('page', n); run(p); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    const prev = el('button', null, '← Previous'); prev.disabled = r.page <= 1; prev.onclick = go(r.page - 1);
    const next = el('button', null, 'Next →'); next.disabled = pages ? r.page >= pages : r.listings.length < r.pageSize; next.onclick = go(r.page + 1);
    pager.append(prev, el('span', 'meta', pages ? `Page ${r.page} of ${pages}` : `Page ${r.page}`), next);
  }
  const when = new Date(r.fetchedAt);
  $('fetched').textContent = `Listing data ${r.source === 'sample' ? 'is invented sample data for this demo' : `from the MLS, checked ${when.toLocaleString()}`}.`;
}

async function openDetail(id) {
  const l = (lastResult?.listings || []).find((x) => x.id === id) || (await data.listing(id));
  if (!l) return;
  const body = $('d-body');
  body.replaceChildren();
  body.append(photoOf(l, 'photo d-photo'));
  const inner = el('div', 'd-body');
  const st = statusLabel(l.status);
  inner.append(el('div', 'price', `${money(l.price)}${st ? ` · ${st}` : ''}`));
  const h = el('h2', null, l.address); h.id = 'd-title';
  inner.append(h, el('div', 'meta', [l.subdivision, l.city, l.state, l.zip].filter(Boolean).join(', ')));

  const facts = el('div', 'facts');
  const fact = (v, label) => { if (v == null || v === '') return; const f = el('div', 'fact'); f.append(el('b', null, String(v)), el('span', null, label)); facts.append(f); };
  fact(l.beds, 'Bedrooms');
  fact(l.baths, 'Bathrooms');
  fact(l.sqft && l.sqft.toLocaleString(), 'Square feet');
  fact(l.acres, 'Acres');
  fact(l.yearBuilt, 'Year built');
  fact(l.propertyType, 'Type');
  inner.append(facts);
  if (l.remarks) inner.append(el('p', null, l.remarks));

  const actions = el('div', 'actions');
  const call = el('a', 'primary', config?.phone ? `Call ${config.phone}` : 'Ask about this home');
  call.href = `tel:${(config?.phone || '').replace(/[^\d+]/g, '')}`;
  actions.append(call);
  if (l.lat && l.lng) {
    const map = el('a', null, 'View on map');
    map.href = `https://www.openstreetmap.org/?mlat=${l.lat}&mlon=${l.lng}#map=15/${l.lat}/${l.lng}`;
    map.target = '_blank'; map.rel = 'noopener';
    actions.append(map);
  }
  if (l.tourUrl && /^https:\/\//.test(l.tourUrl)) {
    const tour = el('a', null, 'Virtual tour');
    tour.href = l.tourUrl; tour.target = '_blank'; tour.rel = 'noopener';
    actions.append(tour);
  }
  inner.append(actions);

  const small = [];
  if (l.mlsNumber) small.push(`MLS# ${l.mlsNumber}`);
  if (l.listOffice) small.push(`Listing courtesy of ${l.listOffice}${l.listAgent ? `, ${l.listAgent}` : ''}`);
  if (l.updatedAt) small.push(`Updated ${new Date(l.updatedAt).toLocaleDateString()}`);
  inner.append(el('p', 'courtesy', small.join(' · ')));
  body.append(inner);
  $('detail').showModal();
}

async function init() {
  config = await data.config();
  document.documentElement.style.setProperty('--ink', config.colors?.ink || '');
  document.documentElement.style.setProperty('--accent', config.colors?.accent || '');
  document.documentElement.style.setProperty('--paper', config.colors?.paper || '');
  $('brand').textContent = config.brandName;
  $('tagline').textContent = config.tagline;
  $('disclaimer').textContent = `${config.idx?.mlsName ? `${config.idx.mlsName}. ` : ''}${config.idx?.disclaimer || ''}`;
  const src = $('source');
  src.textContent = config.source === 'sample' ? 'Sample data' : config.source === 'reso' ? 'Live MLS' : 'MLS (synced)';
  src.classList.toggle('live', config.source !== 'sample');
  for (const a of config.areas || []) $('f-area').append(new Option(a, a));

  $('search').addEventListener('submit', (e) => { e.preventDefault(); const p = readForm(); p.delete('page'); run(p); });
  for (const id of ['f-area', 'f-type', 'f-beds', 'f-max', 'f-status', 'f-sort']) {
    $(id).addEventListener('change', () => { const p = readForm(); p.delete('page'); run(p); });
  }
  $('examples').addEventListener('click', (e) => {
    const q = e.target.closest('button')?.dataset.q;
    if (!q) return;
    writeForm(new URLSearchParams());
    $('q').value = q;
    run(readForm());
  });
  $('reset').addEventListener('click', () => { writeForm(new URLSearchParams()); run(new URLSearchParams()); });
  $('d-close').addEventListener('click', () => $('detail').close());
  $('detail').addEventListener('click', (e) => { if (e.target === $('detail')) $('detail').close(); });
  window.addEventListener('popstate', () => { const p = new URLSearchParams(location.search); writeForm(p); run(p, { push: false }); });

  const start = new URLSearchParams(location.search);
  writeForm(start);
  run(start, { push: false });
}

init();
