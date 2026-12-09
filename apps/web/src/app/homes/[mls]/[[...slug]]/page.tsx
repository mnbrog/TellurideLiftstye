import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ViewTransition } from "react";
import { listingPath, listingSlug, listingTitle, statusLabel } from "@realtor/mls";
import { JsonLd } from "@/components/json-ld";
import { LeadForm } from "@/components/lead-form";
import { ListingAttribution } from "@/components/listing/listing-attribution";
import { ListingCard } from "@/components/listing/listing-card";
import { ListingGallery } from "@/components/listing/listing-gallery";
import { LocationMap } from "@/components/listing/location-map";
import { MortgageCalculator } from "@/components/mortgage-calculator";
import { SiteShell } from "@/components/site-shell";
import { PhoneIcon } from "@/components/site-header";
import { Photo } from "@/components/ui/photo";
import { Arrow, ButtonLink, Container, Eyebrow, cx } from "@/components/ui/primitives";
import { requireTenant } from "@/lib/current-tenant";
import { formatNumber, fullPrice, telHref } from "@/lib/format";
import {
  daysOnMarket,
  formatAcres,
  formatUpdated,
  listingFactsLine,
  typeLabel,
} from "@/lib/listing-format";
import { listingSource, similarListings } from "@/lib/listings";
import { MAP_STYLE_URL } from "@/lib/map-config";
import { pageMetadata, siteOrigin } from "@/lib/seo";
import { residenceJsonLd } from "@/lib/structured-data";
import { getArea, getPhoto } from "@/lib/tenant-model";

type Props = { params: Promise<{ mls: string; slug?: string[] }> };

async function load(params: Props["params"]) {
  const tenant = await requireTenant();
  const { mls, slug } = await params;
  const listing = listingSource(tenant).get(decodeURIComponent(mls));
  if (!listing) notFound();
  return { tenant, listing, slug: slug?.[0] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, listing } = await load(params);
  const title = listingTitle(listing);
  const where =
    listing.address && listing.subdivision !== listing.city
      ? `${listing.subdivision}, ${listing.city}`
      : listing.city;
  return pageMetadata(tenant, {
    title: `${title}, ${where}`,
    description: `${typeLabel(listing)} for sale in ${where}: ${fullPrice(listing.price)}. ${listingFactsLine(listing)}.`,
    path: listingPath(listing),
    image: listing.photos[0]?.url,
  });
}

export default async function ListingPage({ params }: Props) {
  const { tenant, listing, slug } = await load(params);
  // One address per listing: old or partial slugs redirect to the canonical one.
  if (slug !== listingSlug(listing)) permanentRedirect(listingPath(listing));

  const { config } = tenant;
  const source = listingSource(tenant);
  const title = listingTitle(listing);
  const status = statusLabel(listing.status);
  const area = listing.areaSlug ? getArea(tenant, listing.areaSlug) : undefined;
  const areaPhoto = getPhoto(tenant, area?.guide?.hero);
  const similar = similarListings(tenant, listing, 3);
  const origin = await siteOrigin();
  const days = daysOnMarket(
    listing.listedAt,
    source.updatedAt ? new Date(source.updatedAt) : undefined,
  );
  const [lead, ...rest] = listing.remarks.split(/(?<=\.)\s+/);

  const facts: { label: string; value: string }[] = [
    { label: "Type", value: typeLabel(listing) },
    ...(listing.beds != null ? [{ label: "Bedrooms", value: String(listing.beds) }] : []),
    ...(listing.baths != null ? [{ label: "Bathrooms", value: String(listing.baths) }] : []),
    ...(listing.sqft
      ? [{ label: "Living area", value: `${formatNumber(listing.sqft)} sq ft` }]
      : []),
    ...(listing.acres ? [{ label: "Lot", value: `${formatAcres(listing.acres)} acres` }] : []),
    ...(listing.yearBuilt ? [{ label: "Year built", value: String(listing.yearBuilt) }] : []),
    ...(listing.sqft && listing.propertyType !== "Land"
      ? [{ label: "Price per sq ft", value: fullPrice(Math.round(listing.price / listing.sqft)) }]
      : []),
    ...(listing.hoaMonthly
      ? [{ label: "HOA dues", value: `${fullPrice(listing.hoaMonthly)} / month` }]
      : []),
    ...(listing.taxAnnual
      ? [{ label: "Property tax", value: `${fullPrice(listing.taxAnnual)} / year` }]
      : []),
    { label: "MLS number", value: listing.mlsNumber },
    ...(days != null
      ? [
          {
            label: "On the market",
            value: days === 0 ? "Listed today" : `${days} ${days === 1 ? "day" : "days"}`,
          },
        ]
      : []),
  ];

  const badges = (
    <>
      {status ? (
        <span className="rounded-theme bg-paper px-2.5 py-1 text-[0.6875rem] font-medium tracking-wide uppercase">
          {status}
        </span>
      ) : null}
      {listing.sample ? (
        <span className="rounded-theme bg-ink/75 px-2.5 py-1 text-[0.6875rem] font-medium tracking-wide text-paper uppercase backdrop-blur-sm">
          Sample listing
        </span>
      ) : null}
    </>
  );

  return (
    <SiteShell tenant={tenant}>
      <JsonLd data={residenceJsonLd(listing, origin)} />
      <Container className="pt-6 pb-section">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/search" className="text-muted no-underline hover:text-ink">
                Homes for sale
              </Link>
            </li>
            {area && area.name !== title ? (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    href={`/search?area=${area.slug}`}
                    className="text-muted no-underline hover:text-ink"
                  >
                    {area.name}
                  </Link>
                </li>
              </>
            ) : null}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="truncate text-ink">
              {title}
            </li>
          </ol>
        </nav>

        <ViewTransition name={`listing-${listing.id}`} share="morph">
          <div>
            {listing.photos.length ? (
              <ListingGallery photos={listing.photos} title={title} badges={badges} />
            ) : (
              <div className="relative grid aspect-[16/7] place-items-center rounded-theme bg-sunken">
                <p className="eyebrow text-muted">
                  No photos of this {typeLabel(listing).toLowerCase()} yet
                </p>
                <div className="absolute top-3 left-3 flex gap-1.5">{badges}</div>
              </div>
            )}
          </div>
        </ViewTransition>

        <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7 xl:col-span-8">
            <header>
              <Eyebrow rule>
                {typeLabel(listing)} · {listing.subdivision}
              </Eyebrow>
              <h1 className="mt-5 font-heading text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.02]">
                {title}
              </h1>
              <p className="mt-3 text-muted">
                {listing.address
                  ? `${listing.city}, ${listing.state} ${listing.zip}`
                  : `${listing.city}, ${listing.state}. The address is shared on request.`}
              </p>
              <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-4 border-y border-line py-6">
                <p className="font-heading text-[2.5rem] leading-none tabular-nums">
                  {fullPrice(listing.price)}
                </p>
                <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                  {listing.beds != null ? (
                    <div>
                      <dt className="sr-only">Bedrooms</dt>
                      <dd>
                        <span className="text-lg font-medium tabular-nums">{listing.beds}</span>{" "}
                        beds
                      </dd>
                    </div>
                  ) : null}
                  {listing.baths != null ? (
                    <div>
                      <dt className="sr-only">Bathrooms</dt>
                      <dd>
                        <span className="text-lg font-medium tabular-nums">{listing.baths}</span>{" "}
                        baths
                      </dd>
                    </div>
                  ) : null}
                  {listing.sqft ? (
                    <div>
                      <dt className="sr-only">Living area</dt>
                      <dd>
                        <span className="text-lg font-medium tabular-nums">
                          {formatNumber(listing.sqft)}
                        </span>{" "}
                        sq ft
                      </dd>
                    </div>
                  ) : null}
                  {listing.acres ? (
                    <div>
                      <dt className="sr-only">Lot</dt>
                      <dd>
                        <span className="text-lg font-medium tabular-nums">
                          {formatAcres(listing.acres)}
                        </span>{" "}
                        acres
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
              <ListingAttribution listing={listing} idx={config.idx} className="mt-4" />
            </header>

            <section aria-labelledby="about-home" className="mt-14">
              <h2 id="about-home" className="sr-only">
                About this home
              </h2>
              {lead ? (
                <p className="font-heading text-2xl leading-snug md:text-[1.75rem]">{lead}</p>
              ) : null}
              {rest.length ? (
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
                  {rest.join(" ")}
                </p>
              ) : null}
              {listing.features.length ? (
                <ul className="mt-8 flex flex-wrap gap-2" aria-label="Features">
                  {listing.features.map((f) => (
                    <li key={f} className="rounded-full border border-line px-3.5 py-1.5 text-sm">
                      {f}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section aria-labelledby="facts" className="mt-16">
              <h2 id="facts" className="font-heading text-3xl">
                The facts
              </h2>
              <dl className="mt-6 grid grid-cols-2 gap-x-8 sm:grid-cols-3">
                {facts.map((f) => (
                  <div key={f.label} className="border-t border-line py-4">
                    <dt className="eyebrow text-muted">{f.label}</dt>
                    <dd className="mt-1.5 tabular-nums">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {listing.lat != null && listing.lng != null ? (
              <section aria-labelledby="location" className="mt-16">
                <h2 id="location" className="font-heading text-3xl">
                  Location
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {listing.locationApproximate
                    ? "The circle shows the general area. We share the exact address on request."
                    : `${title}, ${listing.subdivision}`}
                </p>
                <div className="mt-6">
                  <LocationMap
                    lng={listing.lng}
                    lat={listing.lat}
                    approximate={listing.locationApproximate}
                    styleUrl={MAP_STYLE_URL}
                    label={`Map of ${listing.locationApproximate ? "the area around " : ""}${title}`}
                  />
                </div>
              </section>
            ) : null}

            {listing.propertyType !== "Land" ? (
              <section aria-labelledby="mortgage" className="mt-16">
                <h2 id="mortgage" className="font-heading text-3xl">
                  What it could cost each month
                </h2>
                <MortgageCalculator
                  className="mt-8"
                  price={listing.price}
                  taxAnnual={listing.taxAnnual}
                  hoaMonthly={listing.hoaMonthly}
                  defaults={config.mortgage}
                />
              </section>
            ) : null}

            {area ? (
              <section aria-labelledby="area" className="mt-16">
                <h2 id="area" className="sr-only">
                  The area
                </h2>
                <Link
                  href={`/areas/${area.slug}`}
                  className="group grid overflow-hidden rounded-theme bg-ink text-paper no-underline sm:grid-cols-5"
                >
                  {areaPhoto ? (
                    <div className="relative aspect-[4/3] sm:col-span-2 sm:aspect-auto">
                      <Photo
                        photo={areaPhoto}
                        sizes="(min-width: 640px) 30vw, 100vw"
                        imgClassName="zoom-on-hover"
                      />
                    </div>
                  ) : null}
                  <div className={cx("p-7 sm:p-9", areaPhoto ? "sm:col-span-3" : "sm:col-span-5")}>
                    <Eyebrow onInk>The area</Eyebrow>
                    <p className="mt-4 font-heading text-3xl">{area.name}</p>
                    {area.guide?.tagline ? (
                      <p className="serif-italic mt-1 text-lg text-accent-on-ink">
                        {area.guide.tagline}
                      </p>
                    ) : null}
                    {area.guide?.summary ? (
                      <p className="mt-4 text-paper/80">{area.guide.summary}</p>
                    ) : null}
                    <p className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
                      {area.elevationFt ? `${formatNumber(area.elevationFt)} ft · ` : ""}Read the
                      area guide <Arrow />
                    </p>
                  </div>
                </Link>
              </section>
            ) : null}

            <div className="mt-16 border-t border-line pt-6 text-xs leading-relaxed text-muted">
              {listing.sample ? (
                <p className="mb-2">
                  <strong className="font-medium text-ink">This is a sample listing.</strong> It
                  shows how listing pages work until the {config.mls.name} feed is connected. It
                  isn&apos;t a real home for sale, and its photos are free-licence stock photos.
                </p>
              ) : null}
              <p>
                Listing data last updated{" "}
                {formatUpdated(listing.updatedAt ?? source.updatedAt, config.region.timezone)}.{" "}
                {config.idx.disclaimer}
              </p>
            </div>
          </div>

          <aside
            id="inquire"
            aria-labelledby="inquire-title"
            className="scroll-mt-24 lg:col-span-5 xl:col-span-4"
          >
            <div className="rounded-theme border border-line bg-surface p-6 sm:p-8 lg:sticky lg:top-28">
              <h2 id="inquire-title" className="font-heading text-2xl leading-tight">
                Ask about this home
              </h2>
              <p className="mt-2 text-sm text-muted">
                Questions, a showing or a second opinion on price. We usually reply within a few
                hours.
              </p>
              <a
                href={telHref(config.contact.phone)}
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-ink no-underline"
              >
                <PhoneIcon className="size-4" /> {config.contact.phone}
              </a>
              <LeadForm
                className="mt-6"
                kind="listing"
                subject={`${title} (MLS ${listing.mlsNumber})`}
                consentText={config.compliance.leadConsent}
                defaultMessage={`I'd like to know more about ${title}.`}
                submitLabel="Send"
                successBody={`We'll reply about ${title} soon. If it's urgent, call ${config.contact.phone}.`}
              />
            </div>
          </aside>
        </div>

        {similar.length ? (
          <section aria-labelledby="similar" className="mt-24 border-t border-line pt-14">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="similar" className="font-heading text-[clamp(2rem,3.5vw,3rem)] leading-none">
                Similar homes
              </h2>
              <ButtonLink
                href={listing.areaSlug ? `/search?area=${listing.areaSlug}` : "/search"}
                variant="quiet"
              >
                See more in {listing.subdivision} <Arrow />
              </ButtonLink>
            </div>
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((l) => (
                <li key={l.id}>
                  <ListingCard listing={l} idx={config.idx} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>

      <div className="listing-mobile-bar fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-paper/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <a
          href={telHref(config.contact.phone)}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-theme border border-ink/25 text-sm font-medium text-ink no-underline"
        >
          <PhoneIcon className="size-4" /> Call
        </a>
        <a
          href="#inquire"
          className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-theme bg-ink text-sm font-medium text-paper no-underline"
        >
          Ask about this home
        </a>
      </div>
    </SiteShell>
  );
}
