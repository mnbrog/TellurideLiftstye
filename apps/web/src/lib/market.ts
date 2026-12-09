import type { PublicListing } from "@realtor/mls";

export interface MarketSnapshot {
  count: number;
  median: number | null;
  low: number | null;
  high: number | null;
  medianPerSqft: number | null;
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

/**
 * Asking-price figures from the listings for sale now. Sold prices are not
 * used: most MLSs restrict them (idx.soldDataAllowed).
 */
export function marketSnapshot(listings: readonly PublicListing[]): MarketSnapshot {
  const prices = listings.map((l) => l.price);
  const perSqft = listings
    .filter((l) => l.sqft && l.propertyType !== "Land")
    .map((l) => l.price / l.sqft!);
  return {
    count: listings.length,
    median: median(prices),
    low: prices.length ? Math.min(...prices) : null,
    high: prices.length ? Math.max(...prices) : null,
    medianPerSqft: perSqft.length ? Math.round(median(perSqft)!) : null,
  };
}
