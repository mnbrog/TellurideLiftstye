import type { Metadata } from "next";
import { describeFilters } from "@realtor/search";
import { ListingCard } from "@/components/listing-card";
import { MiniMap } from "@/components/mini-map";
import { SearchFilters } from "@/components/search-form";
import { searchListings } from "@/lib/listings";
import { requireTenant } from "@/lib/require-tenant";
import { filtersFromParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Search homes" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tenant = await requireTenant();
  const { config } = tenant;
  const { q, filters, explicit, sort } = filtersFromParams(await searchParams, config.areas);
  const results = searchListings(tenant, filters, sort);
  const understood = describeFilters(filters, config.areas);

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <h1 className="font-heading text-4xl">Homes for sale</h1>
      <div className="mt-6">
        <SearchFilters config={config} q={q} filters={explicit} sort={sort} />
      </div>
      <p className="mt-6 text-muted" aria-live="polite" data-testid="result-summary">
        {results.length} {results.length === 1 ? "home" : "homes"}
        {understood ? ` · ${understood}` : ""}
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div>
          {results.length ? (
            <div className="grid gap-6 sm:grid-cols-2">
              {results.map((l) => (
                <ListingCard key={l.id} listing={l} config={config} />
              ))}
            </div>
          ) : (
            <div className="rounded-theme border border-line bg-surface p-8">
              <p className="font-heading text-xl">No homes match yet.</p>
              <p className="mt-2">
                Try a wider price range or another area, or ask us to watch for one.
              </p>
            </div>
          )}
        </div>
        <div className="order-first lg:order-none">
          <MiniMap
            listings={results}
            center={config.map.center}
            label={`Map preview: ${results.length} homes. The full map comes in the next milestone.`}
            className="h-72 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]"
          />
        </div>
      </div>
    </main>
  );
}
