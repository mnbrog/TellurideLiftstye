import type { ListingStatus, PropertyType } from "@realtor/mls";
import type { Bounds, SearchFilters, SortKey, StatusFilter } from "./types.ts";

/** The listing fields search reads. Both Listing and PublicListing fit. */
export interface Searchable {
  status: ListingStatus;
  price: number;
  address: string | null;
  city: string;
  subdivision: string;
  areaSlug: string | null;
  propertyType: PropertyType;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  acres: number | null;
  remarks: string;
  lat: number | null;
  lng: number | null;
  listedAt: string | null;
}

export interface SearchOptions {
  /** The MLS allows sold data on this site (idx.soldDataAllowed). */
  soldAllowed?: boolean;
}

const STATUSES: Record<StatusFilter, readonly ListingStatus[]> = {
  active: ["Active", "Active Under Contract"],
  pending: ["Pending", "Active Under Contract"],
  any: ["Active", "Active Under Contract", "Pending"],
  sold: ["Closed"],
};

function allowedStatuses(status: StatusFilter | undefined, opts: SearchOptions) {
  const s = status === "sold" && !opts.soldAllowed ? "active" : (status ?? "active");
  return STATUSES[s];
}

export function inBounds(lat: number | null, lng: number | null, b: Bounds): boolean {
  if (lat == null || lng == null) return false;
  const [west, south, east, north] = b;
  if (lat < south || lat > north) return false;
  // Bounds may cross the antimeridian (west > east).
  return west <= east ? lng >= west && lng <= east : lng >= west || lng <= east;
}

/** The bounding box of listings with coordinates, or null when none have any. */
export function boundsOf(listings: readonly Pick<Searchable, "lat" | "lng">[]): Bounds | null {
  let w = Infinity,
    s = Infinity,
    e = -Infinity,
    n = -Infinity;
  for (const l of listings) {
    if (l.lat == null || l.lng == null) continue;
    w = Math.min(w, l.lng);
    e = Math.max(e, l.lng);
    s = Math.min(s, l.lat);
    n = Math.max(n, l.lat);
  }
  return Number.isFinite(w) ? [w, s, e, n] : null;
}

/**
 * A listing mapped to a tenant area matches by that area only, so an area
 * called "Telluride" doesn't pull in every listing whose city is Telluride.
 * Unmapped listings fall back to subdivision and city names.
 */
function matchesArea(l: Searchable, area: string) {
  const a = area.toLowerCase();
  if (l.areaSlug) return l.areaSlug === area || l.subdivision.toLowerCase() === a;
  return l.subdivision.toLowerCase() === a || l.city.toLowerCase() === a;
}

/**
 * Filters normalized listings in memory (sample data and the local cache).
 * The live RESO source turns the same filters into OData.
 */
export function filterListings<T extends Searchable>(
  listings: readonly T[],
  f: SearchFilters = {},
  opts: SearchOptions = {},
): T[] {
  const statuses = allowedStatuses(f.status, opts);
  const keywords = f.keywords?.map((k) => k.toLowerCase());
  return listings.filter((l) => {
    if (!statuses.includes(l.status)) return false;
    if (f.minPrice && l.price < f.minPrice) return false;
    if (f.maxPrice && l.price > f.maxPrice) return false;
    if (f.minBeds && (l.beds ?? 0) < f.minBeds) return false;
    if (f.minBaths && (l.baths ?? 0) < f.minBaths) return false;
    if (f.minAcres && (l.acres ?? 0) < f.minAcres) return false;
    if (f.area && !matchesArea(l, f.area)) return false;
    if (f.propertyType && l.propertyType !== f.propertyType) return false;
    if (f.bounds && !inBounds(l.lat, l.lng, f.bounds)) return false;
    if (keywords?.length) {
      const hay = `${l.address ?? ""} ${l.city} ${l.subdivision} ${l.remarks}`.toLowerCase();
      if (!keywords.every((k) => hay.includes(k))) return false;
    }
    return true;
  });
}

export function sortListings<T extends Searchable>(
  listings: readonly T[],
  sort: SortKey = "newest",
): T[] {
  const out = [...listings];
  if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
  else if (sort === "size-desc") out.sort((a, b) => (b.sqft ?? -1) - (a.sqft ?? -1));
  else out.sort((a, b) => String(b.listedAt ?? "").localeCompare(String(a.listedAt ?? "")));
  return out;
}

export interface SearchResult<T> {
  listings: T[];
  total: number;
  page: number;
  pageCount: number;
}

/** Filter, sort and page in one call. Pages count from 1. */
export function searchListings<T extends Searchable>(
  listings: readonly T[],
  f: SearchFilters,
  sort: SortKey = "newest",
  { page = 1, perPage = 24, ...opts }: SearchOptions & { page?: number; perPage?: number } = {},
): SearchResult<T> {
  const all = sortListings(filterListings(listings, f, opts), sort);
  const pageCount = Math.max(1, Math.ceil(all.length / perPage));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  return {
    listings: all.slice((current - 1) * perPage, current * perPage),
    total: all.length,
    page: current,
    pageCount,
  };
}
