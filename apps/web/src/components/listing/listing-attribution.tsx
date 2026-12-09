import type { TenantConfig } from "@realtor/config";
import type { PublicListing } from "@realtor/mls";
import { cx } from "@/components/ui/primitives";

/**
 * "Listing courtesy of …", required by IDX rules on every card and detail
 * view, in readable type near the listing. Shown the same way for the
 * realtor's own listings and everyone else's (no co-mingling).
 */
export function ListingAttribution({
  listing,
  idx,
  className,
}: {
  listing: Pick<PublicListing, "listOffice" | "listAgent">;
  idx: TenantConfig["idx"];
  className?: string;
}) {
  const office = idx.showListingOffice ? listing.listOffice : null;
  const agent = idx.showListingAgent ? listing.listAgent : null;
  if (!office && !agent) return null;
  return (
    <p
      className={cx("text-xs leading-snug text-muted", className)}
      data-testid="listing-attribution"
    >
      Listing courtesy of {[agent, office].filter(Boolean).join(", ")}
    </p>
  );
}
