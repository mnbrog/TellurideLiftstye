/**
 * Plain-English search, ported from poc/lib/search.js. parseQuery is rule
 * based and is the one place to swap in an LLM later. Areas come from the
 * tenant's config, never from code.
 */
import type { Listing, PropertyType, ListingStatus } from "@realtor/mls";

export interface Area {
  slug: string;
  name: string;
}

export interface Filters {
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBaths?: number;
  /** An area slug. */
  area?: string;
  propertyType?: PropertyType;
  status?: ListingStatus;
  keywords?: string[];
}

export const sorts = ["newest", "price-asc", "price-desc"] as const;
export type Sort = (typeof sorts)[number];

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
};

function toNumber(raw: string | undefined, suffix?: string): number | undefined {
  let n = Number.parseFloat(String(raw ?? "").replace(/[$,]/g, ""));
  if (Number.isNaN(n)) return undefined;
  const s = (suffix ?? "").toLowerCase();
  if (s === "k") n *= 1e3;
  if (s === "m" || s === "mm" || s.startsWith("mil")) n *= 1e6;
  return Math.round(n);
}

const STOP = new Set(
  "in the a an with for and or of near to show me find any all listings listing property properties sale buy i want looking something under over at least than".split(
    " ",
  ),
);

export function parseQuery(text: string, areas: readonly Area[] = []): Filters {
  const filters: Filters = {};
  let rest = ` ${String(text || "").toLowerCase()} `;
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (m) {
      fn(m);
      rest = rest.replace(m[0], " ");
    }
  };

  // Price ranges first, so "2-4m" is not read as beds.
  const money = "\\$?([\\d.,]+)\\s*(k|mm|m|mil|million)?";
  take(new RegExp(`between\\s+${money}\\s+(?:and|to|-)\\s+${money}`), (m) => {
    filters.minPrice = toNumber(m[1], m[2] || m[4]);
    filters.maxPrice = toNumber(m[3], m[4]);
  });
  take(new RegExp(`${money}\\s*(?:-|to)\\s*${money}(?=\\s)`), (m) => {
    if (m[2] || m[4] || m[0].includes("$")) {
      filters.minPrice = toNumber(m[1], m[2] || m[4]);
      filters.maxPrice = toNumber(m[3], m[4]);
    }
  });
  take(new RegExp(`(?:under|below|less than|max|up to|<)\\s*${money}`), (m) => {
    filters.maxPrice = toNumber(m[1], m[2]);
  });
  take(new RegExp(`(?:over|above|more than|min|at least|from|>)\\s*${money}`), (m) => {
    filters.minPrice = toNumber(m[1], m[2]);
  });

  const num = "(\\d+|one|two|three|four|five|six|seven|eight)";
  const asNum = (v: string) => WORD_NUMBERS[v] ?? Number.parseInt(v, 10);
  take(new RegExp(`${num}\\+?\\s*(?:bed|beds|bedroom|bedrooms|br|bd)\\b`), (m) => {
    filters.minBeds = asNum(m[1]!);
  });
  take(new RegExp(`${num}\\+?\\s*(?:bath|baths|bathroom|bathrooms|ba)\\b`), (m) => {
    filters.minBaths = asNum(m[1]!);
  });

  // Longest area names first, so "Mountain Village Core" wins over "Mountain Village".
  const sorted = [...areas].sort((a, b) => b.name.length - a.name.length);
  for (const area of sorted) {
    const key = area.name.toLowerCase();
    if (rest.includes(key)) {
      filters.area = area.slug;
      rest = rest.replace(key, " ");
      break;
    }
  }

  take(/\b(condo|condos|condominium|townhome|townhomes|townhouse)\b/, () => {
    filters.propertyType = "Condo";
  });
  take(/\b(land|lot|lots|acreage|parcel)\b/, () => {
    filters.propertyType = "Land";
  });
  take(/\b(house|houses|home|homes|single family|single-family|cabin)\b/, () => {
    filters.propertyType = "Single Family";
  });
  take(/\b(ski[- ]in|ski[- ]out|ski in\/ski out)\b/, () => {
    filters.keywords = [...(filters.keywords ?? []), "ski"];
  });
  take(/\b(pending|under contract)\b/, () => {
    filters.status = "Pending";
  });
  take(/\b(sold|closed)\b/, () => {
    filters.status = "Closed";
  });

  const leftover = rest.split(/[^a-z0-9-]+/).filter((w) => w.length > 2 && !STOP.has(w));
  if (leftover.length) filters.keywords = [...(filters.keywords ?? []), ...leftover];

  return filters;
}

export function formatPriceShort(n: number): string {
  return n >= 1e6
    ? `$${(n / 1e6).toFixed(n % 1e6 ? 2 : 0).replace(/\.?0+$/, "")}M`
    : `$${Math.round(n / 1e3)}K`;
}

export function describeFilters(f: Filters, areas: readonly Area[] = []): string {
  const parts: string[] = [];
  const money = (n: number) =>
    n >= 1e6 ? `$${(n / 1e6).toFixed(n % 1e6 ? 2 : 0)}M` : `$${Math.round(n / 1e3)}K`;
  if (f.propertyType) parts.push(f.propertyType);
  if (f.minBeds) parts.push(`${f.minBeds}+ beds`);
  if (f.minBaths) parts.push(`${f.minBaths}+ baths`);
  if (f.area) parts.push(`in ${areas.find((a) => a.slug === f.area)?.name ?? f.area}`);
  if (f.minPrice && f.maxPrice) parts.push(`${money(f.minPrice)}–${money(f.maxPrice)}`);
  else if (f.maxPrice) parts.push(`under ${money(f.maxPrice)}`);
  else if (f.minPrice) parts.push(`over ${money(f.minPrice)}`);
  if (f.status && f.status !== "Active") parts.push(f.status.toLowerCase());
  if (f.keywords?.length) parts.push(`“${f.keywords.join(" ")}”`);
  return parts.join(" · ");
}

/** Filters normalized listings in memory. The database version (toSql) comes in M1. */
export function filterListings(
  listings: readonly Listing[],
  f: Filters = {},
  defaultStatus: ListingStatus = "Active",
): Listing[] {
  const status = f.status ?? defaultStatus;
  return listings.filter((l) => {
    if (status && l.status !== status) return false;
    if (f.minPrice && l.price < f.minPrice) return false;
    if (f.maxPrice && l.price > f.maxPrice) return false;
    if (f.minBeds && (l.beds ?? 0) < f.minBeds) return false;
    if (f.minBaths && (l.baths ?? 0) < f.minBaths) return false;
    if (f.area && l.area !== f.area) return false;
    if (f.propertyType && l.propertyType !== f.propertyType) return false;
    if (f.keywords?.length) {
      const hay =
        `${l.showAddress ? l.address : ""} ${l.city} ${l.subdivision ?? ""} ${l.remarks}`.toLowerCase();
      if (!f.keywords.every((k) => hay.includes(k))) return false;
    }
    return true;
  });
}

export function sortListings(listings: readonly Listing[], sort: Sort = "newest"): Listing[] {
  const out = [...listings];
  if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
  else out.sort((a, b) => b.listedAt.localeCompare(a.listedAt));
  return out;
}
