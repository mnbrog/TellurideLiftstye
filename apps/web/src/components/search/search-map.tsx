"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type maplibreRuntime from "./map-runtime";
import type { Map as MlMap, Marker } from "maplibre-gl";
import type { MapPin } from "@/lib/map-config";

type Bounds = [number, number, number, number];

/**
 * The search map. MapLibre is imported only once this element is on screen
 * (a hidden mobile map never loads it). Pins are price pills; zoomed out they
 * shrink to dots so they don't pile up. Hovering a pin highlights its card and
 * the reverse; clicking a pin opens a small preview card.
 */
export function SearchMap({
  pins,
  styleUrl,
  center,
  zoom,
  bounds,
  fitKey,
  activeId,
  onActivate,
  onMoveEnd,
}: {
  pins: MapPin[];
  styleUrl: string;
  center: readonly [number, number];
  zoom: number;
  /** The search's map area, when it has one. */
  bounds?: Bounds;
  /** Changes when the filters (not the map area) change, to refit the map. */
  fitKey: string;
  activeId: string | null;
  onActivate: (id: string | null) => void;
  /** Called after the person moves the map (not after programmatic moves). */
  onMoveEnd: (bounds: Bounds) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const lib = useRef<typeof maplibreRuntime | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const callbacks = useRef({ onActivate, onMoveEnd });
  useEffect(() => {
    callbacks.current = { onActivate, onMoveEnd };
  });

  // Load MapLibre when the map first becomes visible.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let cancelled = false;
    const io = new IntersectionObserver(async (entries) => {
      if (!entries.some((e) => e.isIntersecting) || map.current) return;
      io.disconnect();
      try {
        const runtime = await import("./map-runtime");
        const maplibregl = runtime.default;
        if (cancelled) return;
        lib.current = maplibregl;
        const m = new maplibregl.Map({
          container: el,
          style: styleUrl,
          center: [center[0], center[1]],
          zoom,
          attributionControl: { compact: true },
          cooperativeGestures: false,
          dragRotate: false,
          pitchWithRotate: false,
        });
        m.touchZoomRotate.disableRotation();
        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        m.on("zoom", () => el.classList.toggle("map-zoomed-out", m.getZoom() < 11.5));
        m.on("moveend", (e) => {
          // Only moves the person made carry an originalEvent.
          if (!("originalEvent" in e) || !e.originalEvent) return;
          const b = m.getBounds();
          callbacks.current.onMoveEnd([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
        });
        m.on("click", () => setSelected(null));
        m.once("load", () => {
          runtime.collapseAttribution(el);
          runtime.addHillshade(m);
          setReady(true);
        });
        m.on("error", (e) => {
          if (!m.loaded() && /style|fetch/i.test(String(e.error?.message))) setFailed(true);
        });
        map.current = m;
        el.classList.toggle("map-zoomed-out", zoom < 11.5);
      } catch {
        setFailed(true);
      }
    });
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      map.current?.remove();
      map.current = null;
    };
    // The map is created once; props after that are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw the pins.
  useEffect(() => {
    const m = map.current;
    const maplibregl = lib.current;
    if (!ready || !m || !maplibregl) return;
    const current = markers.current;
    const keep = new Set(pins.map((p) => p.id));
    for (const [id, { marker }] of current) {
      if (!keep.has(id)) {
        marker.remove();
        current.delete(id);
      }
    }
    for (const pin of pins) {
      if (current.has(pin.id)) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.className = pin.approximate ? "map-pin map-pin-approx" : "map-pin";
      el.dataset.id = pin.id;
      el.textContent = pin.label;
      el.setAttribute("aria-label", `${pin.price}, ${pin.title}`);
      el.addEventListener("mouseenter", () => callbacks.current.onActivate(pin.id));
      el.addEventListener("mouseleave", () => callbacks.current.onActivate(null));
      el.addEventListener("focus", () => callbacks.current.onActivate(pin.id));
      el.addEventListener("blur", () => callbacks.current.onActivate(null));
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setSelected(pin.id);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([pin.lng, pin.lat])
        .addTo(m);
      current.set(pin.id, { marker, el });
    }
  }, [pins, ready]);

  // Fit the map to the results when the filters change (not when the map moved).
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    if (bounds) {
      m.fitBounds(bounds, { animate: false, padding: 0 });
      return;
    }
    if (pins.length === 0) return;
    let w = Infinity,
      s = Infinity,
      e = -Infinity,
      n = -Infinity;
    for (const p of pins) {
      w = Math.min(w, p.lng);
      e = Math.max(e, p.lng);
      s = Math.min(s, p.lat);
      n = Math.max(n, p.lat);
    }
    m.fitBounds(
      [
        [w, s],
        [e, n],
      ],
      { padding: 64, maxZoom: 14, duration: 600 },
    );
    // Refit only when the filters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, ready]);

  // Highlight the active pin.
  useEffect(() => {
    for (const [id, { el }] of markers.current) {
      const on = id === activeId || id === selected;
      el.classList.toggle("is-active", on);
    }
  }, [activeId, selected, pins, ready]);

  const preview = selected ? pins.find((p) => p.id === selected) : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden bg-sunken">
      <div
        ref={box}
        className="search-map h-full w-full"
        role="region"
        aria-label="Map of the results. The list shows the same homes."
      />
      {!ready && !failed ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p className="eyebrow animate-pulse text-muted">Loading map</p>
        </div>
      ) : null}
      {failed ? (
        <div className="absolute inset-0 grid place-items-center p-8 text-center">
          <p className="max-w-xs text-sm text-muted">
            The map couldn&apos;t load. The list shows every home in this search.
          </p>
        </div>
      ) : null}
      {preview ? (
        <div className="absolute inset-x-3 bottom-3 z-10 sm:right-auto sm:left-3 sm:w-80">
          <div className="relative flex gap-3 overflow-hidden rounded-theme bg-paper p-2 pr-10 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
            {preview.photo ? (
              <div className="relative size-20 shrink-0 overflow-hidden rounded-theme bg-stone">
                <Image
                  src={preview.photo.url}
                  alt={preview.photo.alt}
                  fill
                  sizes="80px"
                  {...(preview.photo.blur
                    ? { placeholder: "blur" as const, blurDataURL: preview.photo.blur }
                    : {})}
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="min-w-0 py-1">
              <p className="font-heading text-xl leading-none tabular-nums">{preview.price}</p>
              <p className="mt-1.5 truncate text-sm font-medium">
                <Link href={preview.href} className="no-underline after:absolute after:inset-0">
                  {preview.title}
                </Link>
              </p>
              <p className="mt-0.5 truncate text-xs text-muted">{preview.facts}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-1 right-1 z-10 grid size-9 place-items-center rounded-theme text-muted hover:text-ink"
              aria-label="Close preview"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
