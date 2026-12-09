import type { TenantConfig } from "@realtor/config";
import type { Listing } from "@realtor/mls";
import Link from "next/link";
import { displayAddress, factsLine, formatPrice, listingHref } from "@/lib/format";
import { ListingAttribution } from "./listing-attribution";
import { PhotoPlaceholder } from "./photo-placeholder";

export function ListingCard({ listing, config }: { listing: Listing; config: TenantConfig }) {
  const areaName = config.areas.find((a) => a.slug === listing.area)?.name;
  return (
    <article className="group overflow-hidden rounded-theme border border-line bg-surface">
      <Link href={listingHref(listing)} className="block text-ink no-underline">
        <div className="relative aspect-3/2 overflow-hidden">
          <PhotoPlaceholder
            seed={listing.id}
            label={`Sample photo for ${displayAddress(listing, areaName)}`}
          />
          {listing.status !== "Active" ? (
            <span className="absolute top-3 left-3 rounded-theme bg-ink px-2 py-1 text-xs font-medium text-paper">
              {listing.status === "Closed" ? "Sold" : listing.status}
            </span>
          ) : null}
        </div>
        <div className="space-y-1 p-4">
          <p className="text-xl font-semibold">{formatPrice(listing.price)}</p>
          <p className="text-sm">{factsLine(listing)}</p>
          <p className="text-sm text-muted">
            {displayAddress(listing, areaName)}
            {listing.showAddress ? `, ${listing.city}` : ""}
          </p>
        </div>
      </Link>
      <div className="px-4 pb-4">
        <ListingAttribution listing={listing} idx={config.idx} />
      </div>
    </article>
  );
}
