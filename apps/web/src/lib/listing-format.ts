import type { PublicListing } from "@realtor/mls";
import { formatNumber } from "@/lib/format";

/** "4 beds · 5 baths · 3,420 sq ft" for homes, "12.4 acres" for land. */
export function listingFactsLine(l: PublicListing): string {
  const parts: string[] = [];
  if (l.beds != null) parts.push(`${l.beds} ${l.beds === 1 ? "bed" : "beds"}`);
  if (l.baths != null) parts.push(`${l.baths} ${l.baths === 1 ? "bath" : "baths"}`);
  if (l.sqft) parts.push(`${formatNumber(l.sqft)} sq ft`);
  if (l.acres && (l.propertyType === "Land" || parts.length < 3)) {
    parts.push(`${formatAcres(l.acres)} ${l.acres === 1 ? "acre" : "acres"}`);
  }
  return parts.join(" · ");
}

export function formatAcres(acres: number): string {
  return acres >= 10
    ? formatNumber(Math.round(acres * 10) / 10)
    : String(Math.round(acres * 100) / 100);
}

const TYPE_LABEL = { "Single Family": "Home", Condo: "Condo", Land: "Land" } as const;

export function typeLabel(l: Pick<PublicListing, "propertyType">): string {
  return TYPE_LABEL[l.propertyType];
}

/** "Listed 12 days ago" style freshness, from a fixed "now" so renders are stable per request. */
export function daysOnMarket(listedAt: string | null, now: Date = new Date()): number | null {
  if (!listedAt) return null;
  const ms = now.getTime() - new Date(listedAt).getTime();
  return ms < 0 ? 0 : Math.floor(ms / 86_400_000);
}

/** "Dec 1, 2026, 4:12 AM MST", in the tenant's timezone. */
export function formatUpdated(iso: string, timeZone: string): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  }).format(new Date(iso));
}
