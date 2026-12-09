import type { PropertyType } from "@realtor/mls";
import { parseQuery } from "./parse.ts";
import {
  sortKeys,
  type Bounds,
  type SearchArea,
  type SearchFilters,
  type SortKey,
  type StatusFilter,
} from "./types.ts";

/**
 * Shareable search URLs. Every filter has a short, readable param:
 *   /search?area=telluride&type=home&min=1000000&max=4000000&beds=3&sort=price-asc
 * Explicit params win over what the free-text `q` was read as.
 */

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

const TYPE_PARAM: Record<string, PropertyType> = {
  home: "Single Family",
  condo: "Condo",
  land: "Land",
};
const PARAM_FOR_TYPE: Record<PropertyType, string> = {
  "Single Family": "home",
  Condo: "condo",
  Land: "land",
};
const STATUS_VALUES: readonly StatusFilter[] = ["active", "pending", "any", "sold"];

function getter(source: ParamSource) {
  if (source instanceof URLSearchParams) return (k: string) => source.get(k) ?? undefined;
  return (k: string) => {
    const v = source[k];
    return Array.isArray(v) ? v[0] : v;
  };
}

function positiveInt(v: string | undefined, max: number): number | undefined {
  if (!v) return undefined;
  const n = Math.round(Number(v.replace(/[$,]/g, "")));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : undefined;
}

function parseBounds(v: string | undefined): Bounds | undefined {
  if (!v) return undefined;
  const parts = v.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return undefined;
  const [w, s, e, n] = parts as [number, number, number, number];
  if (s < -90 || n > 90 || s >= n || w < -180 || e > 180) return undefined;
  return [w, s, e, n];
}

export function sortFromParams(source: ParamSource): SortKey {
  const v = getter(source)("sort");
  return (sortKeys as readonly string[]).includes(v ?? "") ? (v as SortKey) : "newest";
}

export function filtersFromParams(
  source: ParamSource,
  areas: readonly SearchArea[] = [],
): SearchFilters {
  const get = getter(source);
  const q = get("q")?.trim().slice(0, 200);
  const f: SearchFilters = q ? { ...parseQuery(q, areas), q } : {};

  const area = get("area");
  if (area && (areas.length === 0 || areas.some((a) => a.slug === area))) f.area = area;
  const min = positiveInt(get("min"), 1e9);
  if (min) f.minPrice = min;
  const max = positiveInt(get("max"), 1e9);
  if (max) f.maxPrice = max;
  const beds = positiveInt(get("beds"), 20);
  if (beds) f.minBeds = beds;
  const baths = positiveInt(get("baths"), 20);
  if (baths) f.minBaths = baths;
  const acres = Number(get("acres"));
  if (Number.isFinite(acres) && acres > 0) f.minAcres = Math.min(acres, 10_000);
  const type = TYPE_PARAM[get("type") ?? ""];
  if (type) f.propertyType = type;
  const status = get("status") as StatusFilter | undefined;
  if (status && STATUS_VALUES.includes(status)) f.status = status;
  const bounds = parseBounds(get("bounds"));
  if (bounds) f.bounds = bounds;
  return f;
}

/**
 * The params for a search, in a fixed order so equal searches share a URL.
 * Filters that came from `q` are not repeated; `q` carries them.
 */
export function filtersToParams(
  f: SearchFilters,
  sort: SortKey = "newest",
  areas: readonly SearchArea[] = [],
): URLSearchParams {
  const p = new URLSearchParams();
  const fromQ = f.q ? parseQuery(f.q, areas) : {};
  const differs = <K extends keyof SearchFilters>(k: K) => f[k] !== undefined && f[k] !== fromQ[k];
  if (f.q) p.set("q", f.q);
  if (differs("area")) p.set("area", f.area as string);
  if (differs("propertyType")) p.set("type", PARAM_FOR_TYPE[f.propertyType as PropertyType]);
  if (differs("minPrice")) p.set("min", String(f.minPrice));
  if (differs("maxPrice")) p.set("max", String(f.maxPrice));
  if (differs("minBeds")) p.set("beds", String(f.minBeds));
  if (differs("minBaths")) p.set("baths", String(f.minBaths));
  if (differs("minAcres")) p.set("acres", String(f.minAcres));
  if (differs("status") && f.status !== "active") p.set("status", f.status as string);
  if (f.bounds) p.set("bounds", f.bounds.map((n) => n.toFixed(4)).join(","));
  if (sort !== "newest") p.set("sort", sort);
  return p;
}
