import type { Listing } from "@realtor/mls";

/** tel: link from a display phone number; keeps digits and a leading +. */
export function telHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+1${digits}`}`;
}

export function formatPrice(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function slugPart(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** What the public sees as the listing's address. Hidden addresses show the area only. */
export function displayAddress(l: Listing, areaName?: string): string {
  return l.showAddress ? l.address : `Address withheld · ${areaName ?? l.city}`;
}

/** URL for a listing. A hidden address never goes into the URL. */
export function listingHref(l: Listing): string {
  const words = l.showAddress ? `${l.address} ${l.city}` : `${l.city} ${l.propertyType}`;
  return `/homes/${encodeURIComponent(l.mlsNumber)}/${slugPart(words)}`;
}

/** "4 beds · 4 baths · 3,420 sq ft" or "35 acres" for land. */
export function factsLine(l: Listing): string {
  const parts: string[] = [];
  if (l.beds !== null) parts.push(`${l.beds} bed${l.beds === 1 ? "" : "s"}`);
  if (l.baths !== null) parts.push(`${l.baths} bath${l.baths === 1 ? "" : "s"}`);
  if (l.sqft !== null) parts.push(`${l.sqft.toLocaleString("en-US")} sq ft`);
  if (l.acres !== null && (l.propertyType === "Land" || l.acres >= 1))
    parts.push(`${l.acres} acres`);
  return parts.join(" · ");
}
