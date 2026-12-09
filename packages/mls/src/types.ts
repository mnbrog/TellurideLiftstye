/**
 * The normalized listing. Every source (sample data, the RESO feed, the local
 * cache) produces this shape, and the UI reads only this shape. Raw RESO field
 * names never leave the source that maps them.
 */

export const listingStatuses = ["Active", "Active Under Contract", "Pending", "Closed"] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export const propertyTypes = ["Single Family", "Condo", "Land"] as const;
export type PropertyType = (typeof propertyTypes)[number];

export interface ListingPhoto {
  /** Absolute URL, or a path under the site root for sample photos. */
  url: string;
  width?: number;
  height?: number;
  /** A tiny data URL shown while the photo loads. */
  blur?: string;
  alt?: string;
  /** Only sample photos carry a credit; MLS photos belong to the listing. */
  credit?: { name: string; url?: string };
  source?: { name: string; url?: string };
}

/** The MLS's Internet*DisplayYN flags, as plain booleans. */
export interface DisplayFlags {
  /** InternetEntireListingDisplayYN: false means the listing is never shown. */
  listing: boolean;
  /** InternetAddressDisplayYN: false means show the area only, with a fuzzed pin. */
  address: boolean;
  /** InternetAutomatedValuationDisplayYN */
  valuation: boolean;
  /** InternetConsumerCommentYN */
  comments: boolean;
}

export interface Listing {
  /** ListingKey */
  id: string;
  /** ListingId, as shown to people and used in URLs. */
  mlsNumber: string;
  status: ListingStatus;
  price: number;
  /** Street address without the unit, or null when it may not be shown. */
  address: string | null;
  unit: string | null;
  city: string;
  state: string;
  zip: string;
  subdivision: string;
  /** The tenant area this listing falls in, when known. */
  areaSlug: string | null;
  propertyType: PropertyType;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  acres: number | null;
  yearBuilt: number | null;
  /** PublicRemarks only. Never PrivateRemarks. */
  remarks: string;
  lat: number | null;
  lng: number | null;
  /** True when lat/lng were moved to hide the exact location. */
  locationApproximate: boolean;
  photos: ListingPhoto[];
  tourUrl: string | null;
  listOffice: string | null;
  listAgent: string | null;
  hoaMonthly: number | null;
  taxAnnual: number | null;
  features: string[];
  /** ISO date the listing went on the market. */
  listedAt: string | null;
  /** ISO timestamp of the last change in the MLS. */
  updatedAt: string | null;
  display: DisplayFlags;
  /** True for invented demo listings. The UI badges them. */
  sample: boolean;
}

export interface AreaRef {
  slug: string;
  name: string;
  center?: readonly [number, number];
  elevationFt?: number;
}
