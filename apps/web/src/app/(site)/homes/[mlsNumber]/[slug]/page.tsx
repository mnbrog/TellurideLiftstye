import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { LeadForm } from "@/components/lead-form";
import { ListingAttribution } from "@/components/listing-attribution";
import { MiniMap } from "@/components/mini-map";
import { PhotoPlaceholder } from "@/components/photo-placeholder";
import { displayAddress, factsLine, formatDate, formatPrice, listingHref } from "@/lib/format";
import { getListing } from "@/lib/listings";
import { requireTenant } from "@/lib/require-tenant";

type Params = Promise<{ mlsNumber: string; slug: string }>;

async function load(params: Params) {
  const tenant = await requireTenant();
  const { mlsNumber } = await params;
  const listing = getListing(tenant, decodeURIComponent(mlsNumber));
  if (!listing) notFound();
  const areaName = tenant.config.areas.find((a) => a.slug === listing.area)?.name;
  return { tenant, listing, areaName };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { listing, areaName } = await load(params);
  return {
    title: `${displayAddress(listing, areaName)}, ${listing.city} · ${formatPrice(listing.price)}`,
    description: listing.remarks.slice(0, 160),
  };
}

export default async function ListingPage({ params }: { params: Params }) {
  const { tenant, listing, areaName } = await load(params);
  const { config } = tenant;
  const href = listingHref(listing);
  const { slug } = await params;
  if (`/homes/${encodeURIComponent(listing.mlsNumber)}/${slug}` !== href) permanentRedirect(href);

  const photos = Array.from(
    { length: Math.min(5, listing.photoCount) },
    (_, i) => `${listing.id}-${i}`,
  );
  const address = displayAddress(listing, areaName);
  const facts: Array<[string, string | number | null]> = [
    ["Type", listing.propertyType],
    ["Status", listing.status === "Closed" ? "Sold" : listing.status],
    ["Bedrooms", listing.beds],
    ["Bathrooms", listing.baths],
    ["Living area", listing.sqft ? `${listing.sqft.toLocaleString("en-US")} sq ft` : null],
    ["Lot", listing.acres ? `${listing.acres} acres` : null],
    ["Year built", listing.yearBuilt],
    ["Area", areaName ?? null],
    ["Subdivision", listing.subdivision],
    ["Listed", formatDate(listing.listedAt)],
    ["MLS® #", listing.mlsNumber],
  ];

  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <p className="text-sm">
        <Link href="/search">← All homes</Link>
      </p>

      <section aria-label="Photos" className="mt-4 grid gap-2 md:grid-cols-4 md:grid-rows-2">
        {photos.map((seed, i) => (
          <div
            key={seed}
            className={`overflow-hidden rounded-theme ${i === 0 ? "aspect-3/2 md:col-span-2 md:row-span-2 md:aspect-auto" : "hidden aspect-3/2 md:block"}`}
          >
            <PhotoPlaceholder
              seed={seed}
              label={`Sample photo ${i + 1} of ${listing.photoCount}`}
            />
          </div>
        ))}
      </section>
      <p className="mt-2 text-sm text-muted">
        {listing.photoCount} photos · sample artwork until the MLS feed is connected
      </p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <p className="text-3xl font-semibold">{formatPrice(listing.price)}</p>
          <h1 className="mt-2 font-heading text-3xl md:text-4xl">{address}</h1>
          <p className="mt-1 text-muted">
            {listing.showAddress
              ? `${listing.city}, ${listing.state} ${listing.zip}`.trim()
              : listing.state}
          </p>
          <p className="mt-3">{factsLine(listing)}</p>

          <section aria-labelledby="about-heading" className="mt-10">
            <h2 id="about-heading" className="font-heading text-2xl">
              About this home
            </h2>
            <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line">
              {listing.remarks}
            </p>
          </section>

          <section aria-labelledby="facts-heading" className="mt-10">
            <h2 id="facts-heading" className="font-heading text-2xl">
              Facts
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {facts
                .filter(([, v]) => v !== null && v !== "")
                .map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-muted">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>

          <section aria-labelledby="map-heading" className="mt-10">
            <h2 id="map-heading" className="font-heading text-2xl">
              Location
            </h2>
            <MiniMap
              listings={[listing]}
              center={[listing.lng ?? config.map.center[0], listing.lat ?? config.map.center[1]]}
              label={
                listing.showAddress
                  ? "Map preview. The full map comes in the next milestone."
                  : "Approximate location: the seller asked us not to show the address."
              }
              className="mt-4 h-64"
            />
          </section>

          <div className="mt-10 border-t border-line pt-4">
            <ListingAttribution listing={listing} idx={config.idx} detail />
            <p className="mt-1 text-sm text-muted">
              Listing data last updated {formatDate(listing.updatedAt)}.
            </p>
          </div>
        </div>

        <aside aria-labelledby="showing-heading" className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-theme border border-line bg-surface p-6">
            <h2 id="showing-heading" className="font-heading text-2xl">
              Request a showing
            </h2>
            <p className="mt-2 mb-5 text-sm text-muted">We&apos;ll reply with times that work.</p>
            <LeadForm
              kind="showing"
              listing={listing.mlsNumber}
              consent={config.compliance.leadConsent}
              submitLabel="Request a showing"
              defaultMessage={`I'd like to see MLS® #${listing.mlsNumber}.`}
            />
          </div>
        </aside>
      </div>
    </main>
  );
}
