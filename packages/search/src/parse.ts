import type { SearchArea, SearchFilters } from "./types.ts";

/**
 * Turns plain English into structured filters ("3 bed condo in Mountain
 * Village under $2m"). Rule-based today; this is the one place to swap in a
 * model later. Ported from the proof of concept (poc/lib/search.js).
 */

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

const STOP = new Set([
  "in",
  "the",
  "a",
  "an",
  "with",
  "for",
  "and",
  "or",
  "of",
  "near",
  "to",
  "show",
  "me",
  "find",
  "any",
  "all",
  "listings",
  "listing",
  "property",
  "properties",
  "sale",
  "buy",
  "want",
  "looking",
  "something",
  "under",
  "over",
  "at",
  "least",
  "than",
]);

function toNumber(raw: string | undefined, suffix: string | undefined): number | undefined {
  let n = parseFloat(String(raw ?? "").replace(/[$,]/g, ""));
  if (Number.isNaN(n)) return undefined;
  const s = (suffix ?? "").toLowerCase();
  if (s === "k") n *= 1e3;
  if (s === "m" || s === "mm" || s.startsWith("mil")) n *= 1e6;
  return Math.round(n);
}

const asNum = (v: string | undefined) => (v ? (WORD_NUMBERS[v] ?? parseInt(v, 10)) : undefined);

export function parseQuery(
  text: string,
  areas: readonly (string | SearchArea)[] = [],
): SearchFilters {
  const filters: SearchFilters = {};
  let rest = ` ${String(text || "").toLowerCase()} `;
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = rest.match(re);
    if (m) {
      fn(m);
      rest = rest.replace(m[0], " ");
    }
  };
  const addKeyword = (k: string) => {
    filters.keywords = [...(filters.keywords ?? []), k];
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
  take(new RegExp(`${num}\\+?\\s*(?:bed|beds|bedroom|bedrooms|br|bd)\\b`), (m) => {
    filters.minBeds = asNum(m[1]);
  });
  take(new RegExp(`${num}\\+?\\s*(?:bath|baths|bathroom|bathrooms|ba)\\b`), (m) => {
    filters.minBaths = asNum(m[1]);
  });

  // Longest area names first, so "Mountain Village Core" wins over "Mountain Village".
  const refs = areas.map((a) => (typeof a === "string" ? { slug: a, name: a } : a));
  const sorted = [...refs].sort((a, b) => b.name.length - a.name.length);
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
  take(/\b(ski[- ]in|ski[- ]out|ski in\/ski out)\b/, () => addKeyword("ski"));
  take(/\b(pending|under contract)\b/, () => {
    filters.status = "pending";
  });
  take(/\b(sold|closed)\b/, () => {
    filters.status = "sold";
  });

  const leftover = rest.split(/[^a-z0-9-]+/).filter((w) => w.length > 2 && !STOP.has(w));
  for (const w of leftover) addKeyword(w);

  return filters;
}
