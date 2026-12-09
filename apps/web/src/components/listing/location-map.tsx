"use client";

import type { Map as MlMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

/**
 * A small map of one place. Loads MapLibre only when scrolled near. When the
 * location is approximate (hidden address), it draws a soft 400 m circle and
 * no pin, as the maps-location rules ask.
 */
export function LocationMap({
  lng,
  lat,
  approximate,
  styleUrl,
  zoom = 13.5,
  label,
}: {
  lng: number;
  lat: number;
  approximate: boolean;
  styleUrl: string;
  zoom?: number;
  label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let map: MlMap | null = null;
    let cancelled = false;
    const io = new IntersectionObserver(
      async (entries) => {
        if (!entries.some((e) => e.isIntersecting) || map) return;
        io.disconnect();
        const runtime = await import("@/components/search/map-runtime");
        if (cancelled) return;
        const maplibregl = runtime.default;
        map = new maplibregl.Map({
          container: el,
          style: styleUrl,
          center: [lng, lat],
          zoom: approximate ? Math.min(zoom, 14) : zoom,
          attributionControl: { compact: true },
          cooperativeGestures: true,
          dragRotate: false,
        });
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        map.once("load", () => {
          if (!map) return;
          runtime.collapseAttribution(el);
          runtime.addHillshade(map);
          const ink =
            getComputedStyle(document.documentElement).getPropertyValue("--t-color-ink").trim() ||
            "#151515";
          if (approximate) {
            map.addSource("area", { type: "geojson", data: circle(lng, lat, 400) });
            map.addLayer({
              id: "area-fill",
              type: "fill",
              source: "area",
              paint: { "fill-color": ink, "fill-opacity": 0.12 },
            });
            map.addLayer({
              id: "area-line",
              type: "line",
              source: "area",
              paint: { "line-color": ink, "line-width": 1.5, "line-dasharray": [2, 2] },
            });
          } else {
            const pin = document.createElement("div");
            pin.className = "location-pin";
            new maplibregl.Marker({ element: pin, anchor: "bottom" })
              .setLngLat([lng, lat])
              .addTo(map);
          }
          setReady(true);
        });
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      map?.remove();
    };
  }, [lng, lat, approximate, styleUrl, zoom]);

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-theme bg-sunken sm:aspect-[16/9]">
      <div ref={box} className="h-full w-full" role="region" aria-label={label} />
      {!ready ? (
        <p className="eyebrow pointer-events-none absolute inset-0 grid place-items-center text-muted">
          Map
        </p>
      ) : null}
    </div>
  );
}

/** A GeoJSON circle of `meters` around a point. */
function circle(lng: number, lat: number, meters: number) {
  const coords: [number, number][] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * 2 * Math.PI;
    coords.push([
      lng + (meters * Math.sin(a)) / (111_320 * Math.cos((lat * Math.PI) / 180)),
      lat + (meters * Math.cos(a)) / 111_320,
    ]);
  }
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [coords] },
  };
}
