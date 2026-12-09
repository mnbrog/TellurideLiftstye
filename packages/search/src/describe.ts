import type { SearchFilters } from "./types.ts";

/** $850K, $3.25M, $12M. */
export function formatPriceShort(n: number): string {
  if (n >= 1e6) {
    const m = n / 1e6;
    return `$${Number.isInteger(m) ? m : Number(m.toFixed(2))}M`;
  }
  return `$${Math.round(n / 1e3)}K`;
}

const TYPE_WORDS = { "Single Family": "Homes", Condo: "Condos", Land: "Land" } as const;

/** One line saying what a search understood, e.g. "3+ beds · in Telluride · under $5M". */
export function describeFilters(
  f: SearchFilters,
  areaName: (slug: string) => string | undefined = () => undefined,
): string {
  const parts: string[] = [];
  if (f.propertyType) parts.push(TYPE_WORDS[f.propertyType]);
  if (f.minBeds) parts.push(`${f.minBeds}+ beds`);
  if (f.minBaths) parts.push(`${f.minBaths}+ baths`);
  if (f.minAcres) parts.push(`${f.minAcres}+ acres`);
  if (f.area) parts.push(`in ${areaName(f.area) ?? f.area}`);
  if (f.minPrice && f.maxPrice)
    parts.push(`${formatPriceShort(f.minPrice)}–${formatPriceShort(f.maxPrice)}`);
  else if (f.maxPrice) parts.push(`under ${formatPriceShort(f.maxPrice)}`);
  else if (f.minPrice) parts.push(`over ${formatPriceShort(f.minPrice)}`);
  if (f.status && f.status !== "active") parts.push(f.status);
  if (f.keywords?.length) parts.push(`“${f.keywords.join(" ")}”`);
  return parts.join(" · ");
}
