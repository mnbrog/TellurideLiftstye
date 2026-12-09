import "server-only";
import { sampleListings, type Listing } from "@realtor/mls";
import { filterListings, sortListings, type Filters, type Sort } from "@realtor/search";
import { tenantSources } from "@/generated/tenants";
import type { Tenant } from "@/lib/tenant-types";

/**
 * Listings for a tenant. Until M1's database and sync land, every tenant reads
 * sample listings in memory: the tenant's fixed set, topped up by the generator.
 */
const cache = new Map<string, Listing[]>();

export function tenantListings(tenant: Tenant): Listing[] {
  const { config } = tenant;
  let listings = cache.get(config.slug);
  if (!listings) {
    const src = tenantSources.find((s) => s.slug === config.slug);
    const fixed = (src?.sample as { listings?: Listing[] } | null)?.listings ?? [];
    listings = sampleListings({
      slug: config.slug,
      city: config.region.city,
      state: config.region.state,
      areas: config.areas,
      center: config.map.center,
      fixed,
    });
    cache.set(config.slug, listings);
  }
  return listings;
}

/**
 * True while the site shows sample listings, so the page can say so. Every
 * tenant does until M1 connects live feeds.
 */
export function usesSampleData(_tenant: Tenant): boolean {
  return true;
}

export function searchListings(tenant: Tenant, filters: Filters, sort: Sort = "newest"): Listing[] {
  return sortListings(filterListings(tenantListings(tenant), filters), sort);
}

export function getListing(tenant: Tenant, mlsNumber: string): Listing | undefined {
  return tenantListings(tenant).find((l) => l.mlsNumber === mlsNumber);
}

/** Last time the data changed, for the "last updated" line the MLS requires. */
export function lastUpdated(tenant: Tenant): string {
  return tenantListings(tenant).reduce((max, l) => (l.updatedAt > max ? l.updatedAt : max), "");
}
