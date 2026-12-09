import type { TenantConfig } from "@realtor/config";
import { propertyTypes } from "@realtor/mls";
import { sorts, type Filters, type Sort } from "@realtor/search";
import type { ReactNode } from "react";

const SORT_LABELS: Record<Sort, string> = {
  newest: "Newest",
  "price-asc": "Price, low to high",
  "price-desc": "Price, high to low",
};

const MAX_PRICES = [1_000_000, 2_000_000, 3_000_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000];

/** Plain-English box only, for the home page hero. */
export function QuickSearch({ placeholder }: { placeholder: string }) {
  return (
    <form action="/search" role="search" className="flex max-w-2xl gap-2">
      <label htmlFor="q" className="sr-only">
        Search homes
      </label>
      <input
        id="q"
        name="q"
        type="search"
        placeholder={placeholder}
        className="min-h-12 w-full min-w-0 rounded-theme border border-line bg-paper px-4 text-ink placeholder:text-muted"
      />
      <button
        type="submit"
        className="min-h-12 shrink-0 rounded-theme bg-accent px-5 font-medium text-paper"
      >
        Search
      </button>
    </form>
  );
}

/** The full filter form on /search. A plain GET form, so every search is a shareable URL. */
export function SearchFilters({
  config,
  q,
  filters,
  sort,
}: {
  config: TenantConfig;
  q: string;
  filters: Filters;
  sort: Sort;
}) {
  const field = "min-h-11 w-full rounded-theme border border-line bg-paper px-3 text-ink";
  return (
    <form action="/search" role="search" className="grid grid-cols-2 gap-3 lg:grid-cols-6">
      <div className="col-span-2 lg:col-span-6">
        <label htmlFor="q" className="text-sm font-medium">
          Describe what you want
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder={examplePlaceholder(config)}
          className={`${field} mt-1`}
        />
      </div>
      <Select label="Area" name="area" value={filters.area} className={field}>
        <option value="">Any area</option>
        {config.areas.map((a) => (
          <option key={a.slug} value={a.slug}>
            {a.name}
          </option>
        ))}
      </Select>
      <Select label="Type" name="type" value={filters.propertyType} className={field}>
        <option value="">Any type</option>
        {propertyTypes
          .filter((t) => t !== "Commercial")
          .map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
      </Select>
      <Select label="Beds" name="beds" value={filters.minBeds?.toString()} className={field}>
        <option value="">Any beds</option>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}+
          </option>
        ))}
      </Select>
      <Select label="Max price" name="max" value={filters.maxPrice?.toString()} className={field}>
        <option value="">No max</option>
        {MAX_PRICES.map((n) => (
          <option key={n} value={n}>
            ${(n / 1e6).toLocaleString("en-US")}M
          </option>
        ))}
      </Select>
      <Select label="Sort" name="sort" value={sort} className={field}>
        {sorts.map((s) => (
          <option key={s} value={s}>
            {SORT_LABELS[s]}
          </option>
        ))}
      </Select>
      <div className="col-span-2 flex items-end lg:col-span-1">
        <button
          type="submit"
          className="min-h-11 w-full rounded-theme bg-accent px-5 font-medium text-paper"
        >
          Update
        </button>
      </div>
    </form>
  );
}

function Select({
  label,
  name,
  value,
  className,
  children,
}: {
  label: string;
  name: string;
  value: string | undefined;
  className: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={`f-${name}`}
        name={name}
        defaultValue={value ?? ""}
        className={`${className} mt-1`}
      >
        {children}
      </select>
    </div>
  );
}

/** An example query built from the tenant's own areas, never a hard-coded place. */
export function examplePlaceholder(config: TenantConfig): string {
  const area = config.areas[1] ?? config.areas[0];
  return `Try "3 bed in ${area?.name ?? config.region.city} under $2M"`;
}
