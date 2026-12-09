import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { TenantConfig } from "@realtor/config";
import { listingPath, listingTitle, statusLabel, type PublicListing } from "@realtor/mls";
import { ListingAttribution } from "@/components/listing/listing-attribution";
import { RidgeArt, tone } from "@/components/ridge-art";
import { cx } from "@/components/ui/primitives";
import { fullPrice } from "@/lib/format";
import { listingFactsLine, typeLabel } from "@/lib/listing-format";

/**
 * A listing in a grid or the search results. The whole card is one link (a
 * stretched link on the title), with the IDX attribution under it.
 * `data-listing-id` lets the search map highlight the matching pin.
 */
export function ListingCard({
  listing,
  idx,
  sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw",
  priority = false,
  headingLevel = 3,
  className,
}: {
  listing: PublicListing;
  idx: TenantConfig["idx"];
  sizes?: string;
  priority?: boolean;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  const photo = listing.photos[0];
  const status = statusLabel(listing.status);
  const title = listingTitle(listing);
  return (
    <article
      data-listing-id={listing.id}
      className={cx("listing-card group relative flex flex-col", className)}
    >
      <ViewTransition name={`listing-${listing.id}`} share="morph">
        <div className="relative aspect-[4/3] overflow-hidden rounded-theme bg-stone">
          {photo ? (
            <Image
              src={photo.url}
              alt={photo.alt ?? title}
              fill
              sizes={sizes}
              quality={75}
              preload={priority}
              loading={priority ? "eager" : "lazy"}
              {...(photo.blur ? { placeholder: "blur" as const, blurDataURL: photo.blur } : {})}
              className="zoom-on-hover object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-end bg-sunken">
              <RidgeArt
                seed={listing.id}
                fills={[
                  tone("--color-stone", "--color-paper", 70),
                  tone("--color-stone", "--color-ink", 85),
                ]}
                className="h-3/5 w-full"
              />
              <span className="eyebrow absolute top-4 right-4 text-muted">No photos yet</span>
            </div>
          )}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
            {status ? (
              <span className="rounded-theme bg-paper px-2.5 py-1 text-[0.6875rem] font-medium tracking-wide text-ink uppercase">
                {status}
              </span>
            ) : null}
            {listing.sample ? (
              <span className="rounded-theme bg-ink/75 px-2.5 py-1 text-[0.6875rem] font-medium tracking-wide text-paper uppercase backdrop-blur-sm">
                Sample listing
              </span>
            ) : null}
          </div>
        </div>
      </ViewTransition>

      <div className="mt-4 flex items-baseline justify-between gap-4">
        <p className="font-heading text-[1.625rem] leading-none tabular-nums">
          {fullPrice(listing.price)}
        </p>
        <p className="eyebrow shrink-0 text-muted">{typeLabel(listing)}</p>
      </div>
      <H className="mt-2 text-base leading-snug font-medium">
        <Link
          href={listingPath(listing)}
          className="text-ink no-underline outline-none after:absolute after:inset-0 after:rounded-theme focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
        >
          {title}
        </Link>
      </H>
      <p className="mt-1 text-sm text-muted">
        {listing.address ? `${listing.subdivision} · ` : ""}
        {listingFactsLine(listing)}
      </p>
      <ListingAttribution listing={listing} idx={idx} className="relative mt-3" />
    </article>
  );
}
