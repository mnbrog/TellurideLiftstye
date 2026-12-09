import type { PropertyType } from "@realtor/mls";

/** [west, south, east, north] in degrees. */
export type Bounds = readonly [number, number, number, number];

/**
 * Which listings a search wants.
 * - active: Active and Active Under Contract (the default)
 * - pending: Pending and Active Under Contract
 * - any: everything that may be shown
 * - sold: Closed, only where the MLS allows sold data
 */
export type StatusFilter = "active" | "pending" | "any" | "sold";

export interface SearchFilters {
  /** The plain-English text the person typed, kept for the search box. */
  q?: string;
  /** An area slug, or a name when parsed from text without area refs. */
  area?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  /** Smallest lot size in acres. */
  minAcres?: number;
  propertyType?: PropertyType;
  status?: StatusFilter;
  keywords?: string[];
  bounds?: Bounds;
}

export const sortKeys = ["newest", "price-desc", "price-asc", "size-desc"] as const;
export type SortKey = (typeof sortKeys)[number];

export const sortLabels: Record<SortKey, string> = {
  newest: "Newest",
  "price-desc": "Price, high to low",
  "price-asc": "Price, low to high",
  "size-desc": "Largest",
};

/** An area as search sees it: a slug and the name people type. */
export interface SearchArea {
  slug: string;
  name: string;
}
