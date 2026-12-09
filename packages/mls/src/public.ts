import { hashString } from "./random.ts";
import type { Listing } from "./types.ts";

/**
 * The only listing fields that may reach a browser (page props, the search
 * API, JSON-LD). A test fails if a public payload carries anything else.
 */
export const PUBLIC_LISTING_FIELDS = [
  "id",
  "mlsNumber",
  "status",
  "price",
  "address",
  "unit",
  "city",
  "state",
  "zip",
  "subdivision",
  "areaSlug",
  "propertyType",
  "beds",
  "baths",
  "sqft",
  "acres",
  "yearBuilt",
  "remarks",
  "lat",
  "lng",
  "locationApproximate",
  "photos",
  "tourUrl",
  "listOffice",
  "listAgent",
  "hoaMonthly",
  "taxAnnual",
  "features",
  "listedAt",
  "updatedAt",
  "display",
  "sample",
] as const satisfies readonly (keyof Listing)[];

export type PublicListing = Pick<Listing, (typeof PUBLIC_LISTING_FIELDS)[number]>;

/** Radius the pin may move when the address is hidden (maps-location: about 400 m). */
const FUZZ_METERS = 400;

/** Moves a point up to FUZZ_METERS in a direction fixed by the listing id. */
export function fuzzLocation(id: string, lat: number, lng: number): [number, number] {
  const h = hashString(`fuzz:${id}`);
  const angle = ((h % 3600) / 3600) * 2 * Math.PI;
  const dist = FUZZ_METERS * (0.5 + ((h >>> 12) % 1000) / 2000);
  const dLat = (dist * Math.cos(angle)) / 111_320;
  const dLng = (dist * Math.sin(angle)) / (111_320 * Math.cos((lat * Math.PI) / 180));
  return [round(lat + dLat, 5), round(lng + dLng, 5)];
}

function round(n: number, places: number) {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/**
 * Applies the MLS display flags and the field allowlist. Returns null for a
 * listing that must not be shown at all.
 */
export function toPublicListing(listing: Listing): PublicListing | null {
  if (!listing.display.listing) return null;
  const out = {} as Record<string, unknown>;
  for (const key of PUBLIC_LISTING_FIELDS) out[key] = listing[key];
  const result = out as PublicListing;
  if (!listing.display.address) {
    result.address = null;
    result.unit = null;
    if (listing.lat != null && listing.lng != null && !listing.locationApproximate) {
      const [lat, lng] = fuzzLocation(listing.id, listing.lat, listing.lng);
      result.lat = lat;
      result.lng = lng;
      result.locationApproximate = true;
    }
  }
  return result;
}

/** Public listings, dropping any the MLS says not to show. */
export function toPublicListings(listings: readonly Listing[]): PublicListing[] {
  return listings.map(toPublicListing).filter((l): l is PublicListing => l !== null);
}
