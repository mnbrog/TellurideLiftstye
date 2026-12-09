import { propertyTypes, type PropertyType } from "@realtor/mls";
import { parseQuery, sorts, type Area, type Filters, type Sort } from "@realtor/search";

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
const positive = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/**
 * Reads /search's URL: a plain-English `q`, plus explicit filters that win
 * over what the text said. Unknown values are ignored.
 */
export function filtersFromParams(
  params: Params,
  areas: readonly Area[],
): { q: string; filters: Filters; explicit: Filters; sort: Sort } {
  const q = one(params.q).slice(0, 200);
  const explicit: Filters = {};

  const area = one(params.area);
  if (areas.some((a) => a.slug === area)) explicit.area = area;
  const type = one(params.type);
  if ((propertyTypes as readonly string[]).includes(type))
    explicit.propertyType = type as PropertyType;
  const beds = positive(one(params.beds));
  if (beds) explicit.minBeds = beds;
  const max = positive(one(params.max));
  if (max) explicit.maxPrice = max;

  const s = one(params.sort);
  const sort = (sorts as readonly string[]).includes(s) ? (s as Sort) : "newest";
  // The form's own fields win over what the text said.
  const filters: Filters = { ...(q ? parseQuery(q, areas) : {}), ...explicit };
  return { q, filters, explicit, sort };
}
