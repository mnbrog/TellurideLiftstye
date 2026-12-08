// RESO Web API client: OAuth2 or fixed token, OData queries, and mapping of
// RESO Data Dictionary fields to the small listing shape the site uses.

export const SELECT_FIELDS = [
  'ListingKey', 'ListingId', 'StandardStatus', 'ListPrice', 'ClosePrice',
  'UnparsedAddress', 'StreetNumber', 'StreetName', 'UnitNumber', 'City',
  'StateOrProvince', 'PostalCode', 'SubdivisionName', 'PropertyType',
  'PropertySubType', 'BedroomsTotal', 'BathroomsTotalInteger', 'LivingArea',
  'LotSizeAcres', 'YearBuilt', 'PublicRemarks', 'Latitude', 'Longitude',
  'ListOfficeName', 'ListAgentFullName', 'OnMarketDate', 'ListingContractDate',
  'ModificationTimestamp', 'VirtualTourURLUnbranded',
];

// OData string literal: single quotes are escaped by doubling them.
export const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

function normalizeType(type = '', subType = '') {
  const t = `${type} ${subType}`.toLowerCase();
  if (t.includes('land') || t.includes('lot')) return 'Land';
  if (t.includes('condo') || t.includes('townh')) return 'Condo';
  if (t.includes('commercial')) return 'Commercial';
  if (t.includes('residential') || t.includes('single')) return 'Single Family';
  return subType || type || 'Other';
}

function buildAddress(p) {
  if (p.UnparsedAddress) return p.UnparsedAddress;
  const street = [p.StreetNumber, p.StreetName].filter(Boolean).join(' ');
  return [street, p.UnitNumber && `#${p.UnitNumber}`].filter(Boolean).join(' ');
}

export function normalizeProperty(p) {
  const media = Array.isArray(p.Media) ? [...p.Media] : [];
  media.sort((a, b) => (a.Order ?? 0) - (b.Order ?? 0));
  return {
    id: String(p.ListingKey ?? p.ListingId),
    mlsNumber: p.ListingId ?? null,
    status: p.StandardStatus ?? null,
    price: p.StandardStatus === 'Closed' && p.ClosePrice ? p.ClosePrice : p.ListPrice,
    address: buildAddress(p),
    city: p.City ?? '',
    state: p.StateOrProvince ?? '',
    zip: p.PostalCode ?? '',
    subdivision: p.SubdivisionName ?? '',
    propertyType: normalizeType(p.PropertyType, p.PropertySubType),
    beds: p.BedroomsTotal ?? null,
    baths: p.BathroomsTotalInteger ?? null,
    sqft: p.LivingArea ?? null,
    acres: p.LotSizeAcres ?? null,
    yearBuilt: p.YearBuilt ?? null,
    remarks: p.PublicRemarks ?? '',
    lat: p.Latitude ?? null,
    lng: p.Longitude ?? null,
    photos: media
      .filter((m) => m.MediaURL && (!m.MediaCategory || /photo/i.test(m.MediaCategory)))
      .map((m) => m.MediaURL),
    tourUrl: p.VirtualTourURLUnbranded ?? null,
    listOffice: p.ListOfficeName ?? null,
    listAgent: p.ListAgentFullName ?? null,
    listedAt: p.OnMarketDate ?? p.ListingContractDate ?? null,
    updatedAt: p.ModificationTimestamp ?? null,
  };
}

// Same filters as lib/search.js, expressed as an OData $filter.
export function buildODataFilter(f = {}, opts = {}) {
  const clauses = [];
  if (opts.baseFilter) clauses.push(`(${opts.baseFilter})`);
  const status = f.status || opts.defaultStatus;
  if (status) clauses.push(`StandardStatus eq ${q(status)}`);
  if (f.minPrice) clauses.push(`ListPrice ge ${Number(f.minPrice)}`);
  if (f.maxPrice) clauses.push(`ListPrice le ${Number(f.maxPrice)}`);
  if (f.minBeds) clauses.push(`BedroomsTotal ge ${Number(f.minBeds)}`);
  if (f.minBaths) clauses.push(`BathroomsTotalInteger ge ${Number(f.minBaths)}`);
  if (f.area) clauses.push(`(City eq ${q(f.area)} or SubdivisionName eq ${q(f.area)})`);
  if (f.propertyType === 'Land') clauses.push(`PropertyType eq 'Land'`);
  if (f.propertyType === 'Condo') clauses.push(`(PropertySubType eq 'Condominium' or PropertySubType eq 'Townhouse')`);
  if (f.propertyType === 'Single Family') clauses.push(`PropertySubType eq 'Single Family Residence'`);
  if (opts.supportsContains && f.keywords?.length) {
    for (const k of f.keywords) clauses.push(`contains(tolower(PublicRemarks), ${q(k.toLowerCase())})`);
  }
  return clauses.join(' and ');
}

export const ORDER_BY = {
  newest: 'ModificationTimestamp desc',
  'price-asc': 'ListPrice asc',
  'price-desc': 'ListPrice desc',
};

export class ResoClient {
  constructor(env = process.env) {
    this.baseUrl = (env.RESO_BASE_URL || '').replace(/\/+$/, '');
    this.resource = env.RESO_RESOURCE || 'Property';
    this.staticToken = env.RESO_ACCESS_TOKEN || '';
    this.tokenUrl = env.RESO_TOKEN_URL || '';
    this.clientId = env.RESO_CLIENT_ID || '';
    this.clientSecret = env.RESO_CLIENT_SECRET || '';
    this.scope = env.RESO_SCOPE || '';
    this.expandMedia = (env.RESO_EXPAND_MEDIA ?? 'true') !== 'false';
    this.supportsContains = env.RESO_SUPPORTS_CONTAINS === 'true';
    this.baseFilter = env.RESO_BASE_FILTER || '';
    this.useSelect = true;
    this._token = null;
    this._tokenExpires = 0;
    if (!this.baseUrl) throw new Error('RESO_BASE_URL is not set. Copy .env.example to .env and fill it in.');
    if (!this.staticToken && !(this.tokenUrl && this.clientId && this.clientSecret)) {
      throw new Error('Set RESO_ACCESS_TOKEN, or RESO_TOKEN_URL + RESO_CLIENT_ID + RESO_CLIENT_SECRET.');
    }
  }

  async token() {
    if (this.staticToken) return this.staticToken;
    if (this._token && Date.now() < this._tokenExpires - 60_000) return this._token;
    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });
    if (this.scope) body.set('scope', this.scope);
    const res = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
    });
    if (!res.ok) throw new Error(`Token request failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    this._token = json.access_token;
    this._tokenExpires = Date.now() + (Number(json.expires_in) || 3600) * 1000;
    return this._token;
  }

  async get(pathAndQuery) {
    const url = /^https?:/.test(pathAndQuery) ? pathAndQuery : `${this.baseUrl}/${pathAndQuery}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${await this.token()}`, Accept: 'application/json' },
    });
    if (!res.ok) {
      const err = new Error(`MLS request failed: HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  buildQuery({ filters = {}, sort = 'newest', top = 24, skip = 0, defaultStatus = 'Active', count = true } = {}) {
    const params = new URLSearchParams();
    const filter = buildODataFilter(filters, {
      baseFilter: this.baseFilter,
      defaultStatus,
      supportsContains: this.supportsContains,
    });
    if (filter) params.set('$filter', filter);
    if (this.useSelect) params.set('$select', SELECT_FIELDS.join(','));
    if (this.expandMedia) params.set('$expand', 'Media');
    params.set('$orderby', ORDER_BY[sort] || ORDER_BY.newest);
    params.set('$top', String(top));
    if (skip) params.set('$skip', String(skip));
    if (count) params.set('$count', 'true');
    // OData wants %20 for spaces, not +.
    return `${this.resource}?${params.toString().replace(/\+/g, '%20')}`;
  }

  async search(opts = {}) {
    let json;
    try {
      json = await this.get(this.buildQuery(opts));
    } catch (err) {
      // Some servers reject a $select field they don't carry, or $count.
      // Retry once with a plainer query before giving up.
      if (err.status !== 400) throw err;
      this.useSelect = false;
      json = await this.get(this.buildQuery({ ...opts, count: false }));
    }
    let listings = (json.value || []).map(normalizeProperty);
    if (!this.supportsContains && opts.filters?.keywords?.length) {
      // Server can't search text, so narrow the page we got back.
      const kws = opts.filters.keywords;
      listings = listings.filter((l) => kws.every((k) => `${l.address} ${l.subdivision} ${l.remarks}`.toLowerCase().includes(k)));
    }
    return {
      listings,
      total: json['@odata.count'] ?? null,
      nextLink: json['@odata.nextLink'] ?? null,
    };
  }

  async getListing(id) {
    const params = new URLSearchParams();
    if (this.expandMedia) params.set('$expand', 'Media');
    const key = /^\d+$/.test(id) ? id : q(id);
    try {
      const json = await this.get(`${this.resource}(${key})?${params.toString()}`);
      return normalizeProperty(json);
    } catch (err) {
      if (err.status !== 404 && err.status !== 400) throw err;
      // Fall back to a filter, which every server supports.
      const p = new URLSearchParams({ $filter: `ListingKey eq ${q(id)}`, $top: '1' });
      if (this.expandMedia) p.set('$expand', 'Media');
      const json = await this.get(`${this.resource}?${p.toString().replace(/\+/g, '%20')}`);
      return json.value?.[0] ? normalizeProperty(json.value[0]) : null;
    }
  }

  // Replication: page through everything changed since `since`.
  async *replicate({ since, pageSize = 200 } = {}) {
    const params = new URLSearchParams();
    const clauses = [];
    if (this.baseFilter) clauses.push(`(${this.baseFilter})`);
    if (since) clauses.push(`ModificationTimestamp gt ${since}`);
    if (clauses.length) params.set('$filter', clauses.join(' and '));
    if (this.expandMedia) params.set('$expand', 'Media');
    params.set('$orderby', 'ModificationTimestamp asc');
    params.set('$top', String(pageSize));
    let next = `${this.resource}?${params.toString().replace(/\+/g, '%20')}`;
    while (next) {
      const json = await this.get(next);
      yield (json.value || []).map(normalizeProperty);
      next = json['@odata.nextLink'] || null;
    }
  }
}
