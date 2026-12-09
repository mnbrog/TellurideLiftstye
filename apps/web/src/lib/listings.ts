import { generateSampleListings, toPublicListings, type PublicListing } from "@realtor/mls";
import {
  searchListings,
  type SearchFilters,
  type SearchResult,
  type SortKey,
} from "@realtor/search";
import type { Tenant } from "@/lib/tenant-types";

/**
 * Where a tenant's listings come from. Today every tenant uses sample data;
 * the RESO feed and its local cache arrive in M1 behind this same interface.
 * Everything returned here has passed the public allowlist and display flags.
 */
export interface ListingSource {
  mode: "sample" | "mls";
  /** When the data last changed, for the "last updated" line the MLS requires. */
  updatedAt: string;
  soldAllowed: boolean;
  all(): PublicListing[];
  get(mlsNumber: string): PublicListing | undefined;
  search(
    filters: SearchFilters,
    sort?: SortKey,
    page?: { page?: number; perPage?: number },
  ): SearchResult<PublicListing>;
}

const cache = new Map<string, ListingSource>();

function sampleSource(tenant: Tenant): ListingSource {
  const { config } = tenant;
  const all = toPublicListings(
    generateSampleListings({
      seed: config.slug,
      areas: config.areas,
      fallbackCenter: config.map.center,
      city: config.region.city,
      state: config.region.state,
      zip: config.brokerage.office?.postalCode ?? "",
      priceRange: config.mls.sample?.priceRange,
    }),
  );
  const byNumber = new Map(all.map((l) => [l.mlsNumber, l]));
  const updatedAt = all.reduce(
    (max, l) => ((l.updatedAt ?? "") > max ? (l.updatedAt ?? "") : max),
    "",
  );
  const soldAllowed = config.idx.soldDataAllowed;
  return {
    mode: "sample",
    updatedAt,
    soldAllowed,
    all: () => all,
    get: (n) => byNumber.get(n),
    search: (filters, sort = "newest", page = {}) =>
      searchListings(all, filters, sort, { ...page, soldAllowed }),
  };
}

export function listingSource(tenant: Tenant): ListingSource {
  let source = cache.get(tenant.config.slug);
  if (!source) {
    source = sampleSource(tenant);
    cache.set(tenant.config.slug, source);
  }
  return source;
}

/** Newest active listings, homes with photos first, for feature rows. */
export function featuredListings(tenant: Tenant, count = 6): PublicListing[] {
  const { listings } = listingSource(tenant).search({}, "newest", { perPage: 200 });
  const withPhotos = listings.filter((l) => l.photos.length > 0);
  return [...withPhotos, ...listings.filter((l) => l.photos.length === 0)].slice(0, count);
}

/** Active listings in one area. */
export function listingsInArea(tenant: Tenant, areaSlug: string, count = 6): PublicListing[] {
  return listingSource(tenant).search({ area: areaSlug }, "newest", { perPage: count }).listings;
}

/**
 * Listings like this one: same type, then same area, then closest in price.
 * Never the listing itself.
 */
export function similarListings(
  tenant: Tenant,
  listing: PublicListing,
  count = 3,
): PublicListing[] {
  const pool = listingSource(tenant)
    .search({ status: "any" }, "newest", { perPage: 1000 })
    .listings.filter((l) => l.id !== listing.id);
  const score = (l: PublicListing) =>
    (l.propertyType === listing.propertyType ? 0 : 10) +
    (l.areaSlug === listing.areaSlug ? 0 : 3) +
    Math.abs(Math.log(l.price / listing.price));
  return pool.sort((a, b) => score(a) - score(b)).slice(0, count);
}

/** A person's name reduced for matching: no quoted nickname, accents, case or punctuation. */
export function agentNameKey(name: string): string {
  return name
    .replace(/["“”][^"“”]*["“”]/g, " ")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

/**
 * Active listings where this person is the listing agent, matched by name
 * (with or without a quoted nickname). The MLS agent id replaces the name
 * match when the live feed lands in M1.
 */
export function listingsByAgent(tenant: Tenant, name: string, count = 6): PublicListing[] {
  const key = agentNameKey(name);
  return listingSource(tenant)
    .search({}, "newest", { perPage: 1000 })
    .listings.filter((l) => l.listAgent != null && agentNameKey(l.listAgent) === key)
    .slice(0, count);
}
