import type { Listing } from "@realtor/mls";
import { seededRandom } from "@realtor/mls";
import { formatPriceShort } from "@realtor/search";
import Link from "next/link";
import { listingHref } from "@/lib/format";

/**
 * A map stand-in: price pins placed by latitude and longitude on a plain
 * background. MapLibre with real tiles replaces it in M2. Hidden addresses get
 * a pin moved a few hundred meters, as the maps-location skill asks.
 */
export function MiniMap({
  listings,
  center,
  label,
  className = "",
}: {
  listings: readonly Listing[];
  center: readonly [number, number];
  label: string;
  className?: string;
}) {
  const points = listings
    .filter((l) => l.lat !== null && l.lng !== null)
    .map((l) => {
      let { lat, lng } = l as { lat: number; lng: number };
      if (!l.showAddress) {
        const r = seededRandom(l.id);
        lat += (r() - 0.5) * 0.005;
        lng += (r() - 0.5) * 0.005;
      }
      return { l, lat, lng };
    });

  const lats = points.map((p) => p.lat).concat(center[1]);
  const lngs = points.map((p) => p.lng).concat(center[0]);
  const pad = 0.01;
  const minLat = Math.min(...lats) - pad;
  const maxLat = Math.max(...lats) + pad;
  const minLng = Math.min(...lngs) - pad;
  const maxLng = Math.max(...lngs) + pad;
  const x = (lng: number) => ((lng - minLng) / (maxLng - minLng || 1)) * 100;
  const y = (lat: number) => (1 - (lat - minLat) / (maxLat - minLat || 1)) * 100;

  return (
    <figure
      className={`relative overflow-hidden rounded-theme border border-line bg-surface ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(var(--t-color-line) 1px, transparent 1px), linear-gradient(90deg, var(--t-color-line) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <ul className="absolute inset-6">
        {points.map(({ l, lat, lng }) => (
          <li
            key={l.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x(lng)}%`, top: `${y(lat)}%` }}
          >
            <Link
              href={listingHref(l)}
              className="block rounded-full bg-accent px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-paper no-underline shadow hover:bg-ink"
            >
              {formatPriceShort(l.price)}
            </Link>
          </li>
        ))}
      </ul>
      <figcaption className="absolute right-0 bottom-0 left-0 bg-paper/85 px-3 py-2 text-xs text-muted">
        {label}
      </figcaption>
    </figure>
  );
}
