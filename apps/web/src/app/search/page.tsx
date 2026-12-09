import type { Metadata } from "next";
import Link from "next/link";
import { listingPath, listingTitle } from "@realtor/mls";
import {
  describeFilters,
  filtersFromParams,
  filtersToParams,
  sortFromParams,
  sortLabels,
  sortKeys,
  type SearchFilters,
  type SortKey,
} from "@realtor/search";
import { JsonLd } from "@/components/json-ld";
import { ListingCard } from "@/components/listing/listing-card";
import { SearchShell, type FilterValues } from "@/components/search/search-shell";
import { SiteShell } from "@/components/site-shell";
import { ButtonLink } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { compactPrice, fullPrice } from "@/lib/format";
import { listingFactsLine, formatUpdated } from "@/lib/listing-format";
import { listingSource } from "@/lib/listings";
import { MAP_STYLE_URL, type MapPin } from "@/lib/map-config";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { itemListJsonLd } from "@/lib/structured-data";
import type { Tenant } from "@/lib/tenant-types";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const PER_PAGE = 24;

const TYPE_PARAM = { "Single Family": "home", Condo: "condo", Land: "land" } as const;

function areaRefs(tenant: Tenant) {
  return tenant.config.areas.map((a) => ({ slug: a.slug, name: a.name }));
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const tenant = await requireTenant();
  const params = await searchParams;
  const filters = filtersFromParams(params, areaRefs(tenant));
  const areaName = (slug: string) => tenant.config.areas.find((a) => a.slug === slug)?.name;
  const described = describeFilters(filters, areaName);
  const place = filters.area ? areaName(filters.area) : tenant.config.region.city;
  return pageMetadata(tenant, {
    title: described
      ? `Homes for sale: ${described}`
      : `Homes for sale in ${tenant.config.region.city}`,
    description: `Search homes, condos and land for sale in ${place} and nearby, on a map, with filters you can share.`,
    path: "/search",
    // Filtered and paged variants are for people, not the index.
    noindex: Object.keys(params).length > 0,
  });
}

/** The page's URL with one change, for chips and pagination. */
function hrefWith(filters: SearchFilters, sort: SortKey, tenant: Tenant, page?: number) {
  const p = filtersToParams(filters, sort, areaRefs(tenant));
  if (page && page > 1) p.set("page", String(page));
  const qs = p.toString();
  return qs ? `/search?${qs}` : "/search";
}

/** Each active filter as a removable chip. */
function chips(filters: SearchFilters, tenant: Tenant) {
  const areaName = (slug: string) => tenant.config.areas.find((a) => a.slug === slug)?.name ?? slug;
  const out: { label: string; without: SearchFilters }[] = [];
  const drop = (...keys: (keyof SearchFilters)[]) => {
    const next = { ...filters };
    for (const k of keys) delete next[k];
    // A chip removes the parsed meaning of q too, so q itself must go.
    if (keys.some((k) => k !== "bounds")) delete next.q;
    return next;
  };
  if (filters.q) out.push({ label: `“${filters.q}”`, without: { ...filters, q: undefined } });
  if (filters.area) out.push({ label: areaName(filters.area), without: drop("area") });
  if (filters.propertyType)
    out.push({
      label: { home: "Homes", condo: "Condos", land: "Land" }[TYPE_PARAM[filters.propertyType]],
      without: drop("propertyType"),
    });
  if (filters.minPrice)
    out.push({ label: `From ${compactPrice(filters.minPrice)}`, without: drop("minPrice") });
  if (filters.maxPrice)
    out.push({ label: `Up to ${compactPrice(filters.maxPrice)}`, without: drop("maxPrice") });
  if (filters.minBeds) out.push({ label: `${filters.minBeds}+ beds`, without: drop("minBeds") });
  if (filters.minBaths)
    out.push({ label: `${filters.minBaths}+ baths`, without: drop("minBaths") });
  if (filters.minAcres)
    out.push({ label: `${filters.minAcres}+ acres`, without: drop("minAcres") });
  if (filters.bounds) out.push({ label: "Map area", without: drop("bounds") });
  return out;
}

export default async function SearchPage({ searchParams }: Props) {
  const tenant = await requireTenant();
  const { config } = tenant;
  const params = await searchParams;
  const areas = areaRefs(tenant);
  const filters = filtersFromParams(params, areas);
  const sort = sortFromParams(params);
  const page = Math.max(1, Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1);
  const source = listingSource(tenant);
  const result = source.search(filters, sort, { page, perPage: PER_PAGE });
  // Every match goes on the map, not just this page.
  const everything = source.search(filters, sort, { perPage: 5000 }).listings;
  const pins: MapPin[] = everything
    .filter((l) => l.lat != null && l.lng != null)
    .map((l) => ({
      id: l.id,
      lat: l.lat!,
      lng: l.lng!,
      label: compactPrice(l.price),
      price: fullPrice(l.price),
      title: listingTitle(l),
      facts: listingFactsLine(l),
      href: listingPath(l),
      approximate: l.locationApproximate,
      ...(l.photos[0]
        ? {
            photo: {
              url: l.photos[0].url,
              blur: l.photos[0].blur,
              alt: l.photos[0].alt ?? listingTitle(l),
            },
          }
        : {}),
    }));

  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) ?? "";
  };
  const values: FilterValues = {
    q: filters.q ?? "",
    area: filters.area ?? "",
    type: filters.propertyType ? TYPE_PARAM[filters.propertyType] : "",
    min: filters.minPrice ? String(filters.minPrice) : "",
    max: filters.maxPrice ? String(filters.maxPrice) : "",
    beds: filters.minBeds ? String(filters.minBeds) : "",
    baths: filters.minBaths ? String(filters.minBaths) : "",
    acres: filters.minAcres ? String(filters.minAcres) : "",
    sort,
    bounds: filters.bounds ? one("bounds") : "",
  };
  const active = chips(filters, tenant);
  const origin = await siteOrigin();
  const areaName = filters.area
    ? config.areas.find((a) => a.slug === filters.area)?.name
    : undefined;
  const heading = areaName ? `Homes for sale in ${areaName}` : `Homes for sale`;

  const summary = (
    <>
      <h1 className="font-heading text-[clamp(1.875rem,3vw,2.75rem)] leading-[1.05]">{heading}</h1>
      <p className="mt-2 text-sm text-muted" aria-live="polite">
        <span className="font-medium text-ink tabular-nums">{result.total}</span>{" "}
        {result.total === 1 ? "home" : "homes"}
        {filters.bounds ? " in this map area" : ""}
        {result.pageCount > 1 ? ` · page ${result.page} of ${result.pageCount}` : ""}
      </p>
    </>
  );

  return (
    <SiteShell tenant={tenant}>
      <JsonLd data={itemListJsonLd(result.listings, origin)} />
      <SearchShell
        areas={areas}
        values={values}
        sortOptions={sortKeys.map((k) => ({ value: k, label: sortLabels[k] }))}
        total={result.total}
        activeCount={active.length}
        pins={pins}
        map={{ styleUrl: MAP_STYLE_URL, center: config.map.center, zoom: config.map.zoom }}
        summary={summary}
      >
        {active.length ? (
          <ul
            className="flex flex-wrap gap-2 px-5 pb-6 sm:px-8 lg:px-12"
            aria-label="Active filters"
          >
            {active.map((c) => (
              <li key={c.label}>
                <Link
                  href={hrefWith(c.without, sort, tenant)}
                  scroll={false}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[0.8125rem] no-underline transition-colors hover:border-ink"
                  aria-label={`Remove filter: ${c.label}`}
                >
                  {c.label}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/search"
                scroll={false}
                className="inline-flex min-h-9 items-center px-2 text-[0.8125rem] text-muted underline underline-offset-4"
              >
                Clear all
              </Link>
            </li>
          </ul>
        ) : null}

        {result.total === 0 ? (
          <div className="mx-5 mb-16 rounded-theme border border-line bg-surface px-6 py-14 text-center sm:mx-8 lg:mx-12">
            <p className="font-heading text-3xl">No homes match all of these filters</p>
            <p className="mx-auto mt-3 max-w-md text-muted">
              Try removing a filter above, widening the price range, or zooming the map out. New
              listings come on often, and we hear about many before they reach the market.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/search" variant="outline">
                Show all homes
              </ButtonLink>
              <ButtonLink href="/contact">Tell us what you&apos;re looking for</ButtonLink>
            </div>
          </div>
        ) : (
          <ol
            className="grid gap-x-8 gap-y-12 px-5 pb-12 sm:grid-cols-2 sm:px-8 lg:px-12"
            aria-label="Results"
          >
            {result.listings.map((l, i) => (
              <li key={l.id}>
                <ListingCard
                  listing={l}
                  idx={config.idx}
                  priority={i < 2}
                  sizes="(min-width: 1024px) 28vw, (min-width: 640px) 45vw, 100vw"
                />
              </li>
            ))}
          </ol>
        )}

        {result.pageCount > 1 ? (
          <nav aria-label="Pages" className="flex items-center justify-center gap-1 px-5 pb-14">
            {result.page > 1 ? (
              <Link
                href={hrefWith(filters, sort, tenant, result.page - 1)}
                className="pager"
                rel="prev"
              >
                <span aria-hidden="true">←</span> Previous
              </Link>
            ) : null}
            {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={hrefWith(filters, sort, tenant, n)}
                aria-current={n === result.page ? "page" : undefined}
                className="pager"
              >
                <span className="sr-only">Page </span>
                {n}
              </Link>
            ))}
            {result.page < result.pageCount ? (
              <Link
                href={hrefWith(filters, sort, tenant, result.page + 1)}
                className="pager"
                rel="next"
              >
                Next <span aria-hidden="true">→</span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        <div className="border-t border-line px-5 py-8 text-xs leading-relaxed text-muted sm:px-8 lg:px-12">
          {source.mode === "sample" ? (
            <p className="mb-2">
              <strong className="font-medium text-ink">These are sample listings.</strong> They show
              how the site works until the {config.mls.name} feed is connected. They aren&apos;t
              real homes for sale.
            </p>
          ) : null}
          <p>
            Listing data last updated {formatUpdated(source.updatedAt, config.region.timezone)}.
            Each listing shows its listing brokerage. Information is deemed reliable but not
            guaranteed.
          </p>
        </div>
      </SearchShell>
    </SiteShell>
  );
}
