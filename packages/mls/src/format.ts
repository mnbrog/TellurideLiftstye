import type { ListingStatus } from "./types.ts";

interface Addressable {
  mlsNumber: string;
  address: string | null;
  unit: string | null;
  subdivision: string;
  city: string;
}

/** The headline for a listing: the street address, or the area when it is hidden. */
export function listingTitle(l: Addressable): string {
  if (!l.address) return l.subdivision || l.city;
  return l.unit ? `${l.address}, ${l.unit}` : l.address;
}

/** URL-safe words for a listing's path, e.g. "120-larkspur-ln-unit-2b". */
export function listingSlug(l: Addressable): string {
  const words = l.address ? `${l.address} ${l.unit ?? ""}` : `${l.subdivision} ${l.city}`;
  return (
    words
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "listing"
  );
}

/** The site path for a listing's page. */
export function listingPath(l: Addressable): string {
  return `/homes/${encodeURIComponent(l.mlsNumber)}/${listingSlug(l)}`;
}

/** Short status label for badges; Active shows nothing. */
export function statusLabel(status: ListingStatus): string | null {
  switch (status) {
    case "Active":
      return null;
    case "Active Under Contract":
      return "Under contract";
    case "Pending":
      return "Pending";
    case "Closed":
      return "Sold";
  }
}
