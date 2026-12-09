import type { TenantConfig } from "@realtor/config";
import type { Listing } from "@realtor/mls";

/**
 * IDX attribution, required on every card and detail view (idx-compliance).
 * Our own listings and other offices' listings are attributed the same way.
 */
export function ListingAttribution({
  listing,
  idx,
  detail = false,
}: {
  listing: Listing;
  idx: TenantConfig["idx"];
  detail?: boolean;
}) {
  const agent = idx.showListingAgent && listing.listAgent ? `, ${listing.listAgent}` : "";
  return (
    <p
      className={detail ? "text-sm text-muted" : "text-xs text-muted"}
      data-testid="listing-attribution"
    >
      {idx.showListingOffice ? (
        <>
          Courtesy of {listing.listOffice}
          {agent}
          {" · "}
        </>
      ) : null}
      MLS® #{listing.mlsNumber}
    </p>
  );
}
