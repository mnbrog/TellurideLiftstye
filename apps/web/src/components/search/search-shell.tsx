"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { cx } from "@/components/ui/primitives";
import type { MapPin } from "@/lib/map-config";
import { SearchMap } from "./search-map";

type Bounds = [number, number, number, number];

export interface FilterValues {
  q: string;
  area: string;
  type: string;
  min: string;
  max: string;
  beds: string;
  baths: string;
  acres: string;
  sort: string;
  bounds: string;
}

export interface SearchShellProps {
  areas: { slug: string; name: string }[];
  values: FilterValues;
  sortOptions: { value: string; label: string }[];
  total: number;
  activeCount: number;
  pins: MapPin[];
  map: { styleUrl: string; center: readonly [number, number]; zoom: number };
  /** Count and description above the results, rendered on the server. */
  summary: ReactNode;
  /** The results list, rendered on the server. */
  children: ReactNode;
}

const PRICES = [
  250_000, 500_000, 750_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 4_000_000, 5_000_000,
  7_500_000, 10_000_000, 15_000_000, 20_000_000, 30_000_000,
];
const priceLabel = (n: number) =>
  n >= 1e6 ? `$${Number((n / 1e6).toFixed(2))}M` : `$${Math.round(n / 1e3)}K`;
const COUNTS = ["1", "2", "3", "4", "5"];
const ACRES = ["0.5", "1", "2", "5", "10", "35"];
const TYPES = [
  { value: "", label: "Any" },
  { value: "home", label: "Homes" },
  { value: "condo", label: "Condos" },
  { value: "land", label: "Land" },
];

/** URL params from the form, dropping empty and default values. */
function paramsFrom(form: HTMLFormElement, bounds: string): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of new FormData(form)) {
    const s = String(v).trim();
    if (!s || (k === "sort" && s === "newest")) continue;
    p.set(k, s);
  }
  if (bounds) p.set("bounds", bounds);
  return p;
}

/**
 * The interactive part of /search. Filters are a plain GET form (it works
 * before JavaScript loads); once hydrated, every change replaces the URL so
 * the search is always shareable, and the server re-renders the results.
 */
export function SearchShell({
  areas,
  values,
  sortOptions,
  total,
  activeCount,
  pins,
  map,
  summary,
  children,
}: SearchShellProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "/search";
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [followMap, setFollowMap] = useState(true);
  const ids = useId();
  const shell = useRef<HTMLDivElement>(null);

  // The filter bar can wrap; keep the sticky map just under it.
  useEffect(() => {
    const bar = form.current;
    const root = shell.current;
    if (!bar || !root) return;
    const ro = new ResizeObserver(() =>
      root.style.setProperty("--filters-h", `${bar.offsetHeight}px`),
    );
    ro.observe(bar);
    // Lets tests (and CSS) know the filters respond instantly now.
    bar.setAttribute("data-ready", "");
    return () => ro.disconnect();
  }, []);

  const go = useCallback(
    (params: URLSearchParams) => {
      const qs = params.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [pathname, router],
  );

  const submit = useCallback(
    (bounds = values.bounds) => {
      if (form.current) go(paramsFrom(form.current, bounds));
    },
    [go, values.bounds],
  );

  // Card hover → pin highlight.
  useEffect(() => {
    const el = results.current;
    if (!el) return;
    const over = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>("[data-listing-id]");
      setActiveId(card?.dataset.listingId ?? null);
    };
    const leave = () => setActiveId(null);
    el.addEventListener("pointerover", over);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerover", over);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  // Pin hover → card highlight.
  useEffect(() => {
    const el = results.current;
    if (!el) return;
    for (const card of el.querySelectorAll<HTMLElement>("[data-listing-id]")) {
      card.classList.toggle("is-active", card.dataset.listingId === activeId);
    }
  }, [activeId, children]);

  // Escape closes the mobile filter sheet.
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheetOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const fitKey = JSON.stringify({ ...values, bounds: "", sort: "" });
  const bounds = values.bounds ? (values.bounds.split(",").map(Number) as Bounds) : undefined;

  const select = (
    name: keyof FilterValues,
    label: string,
    options: { value: string; label: string }[],
    anyLabel = "Any",
  ) => (
    <label className="filter-field">
      <span className="filter-label">{label}</span>
      <select
        name={name}
        defaultValue={values[name]}
        key={`${name}:${values[name]}`}
        onChange={() => submit()}
        className="filter-control"
      >
        <option value="">{anyLabel}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div ref={shell} className="search-shell" data-view={view}>
      <form
        ref={form}
        id={`${ids}-form`}
        action={pathname}
        method="get"
        role="search"
        aria-label="Filter homes"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
          setSheetOpen(false);
        }}
        className={cx(
          "search-filters sticky top-16 border-b border-line bg-paper/95 lg:top-20", // backdrop-filter would make the bar the containing block of the fixed sheet.
          sheetOpen ? "z-50" : "z-30 backdrop-blur-md",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 sm:px-8 lg:px-12">
          <label className="relative min-w-0 flex-1 md:basis-full xl:max-w-60 xl:basis-auto">
            <span className="sr-only">Search by keyword, area or feature</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
            <input
              type="search"
              name="q"
              defaultValue={values.q}
              key={`q:${values.q}`}
              placeholder="Try “3 bed condo under 2m”"
              enterKeyHint="search"
              className="filter-control w-full pl-10"
            />
          </label>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            aria-controls={`${ids}-panel`}
            className="filter-control inline-flex shrink-0 items-center gap-2 md:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="size-4"
            >
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </svg>
            Filters{activeCount ? <span className="tabular-nums"> ({activeCount})</span> : null}
          </button>

          <div
            id={`${ids}-panel`}
            className={cx("filter-panel", sheetOpen && "is-open")}
            role={sheetOpen ? "dialog" : undefined}
            aria-modal={sheetOpen ? true : undefined}
            aria-label={sheetOpen ? "Filters" : undefined}
          >
            <div className="flex items-center justify-between border-b border-line pb-4 md:hidden">
              <p className="font-heading text-2xl">Filters</p>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="grid size-11 place-items-center rounded-theme"
                aria-label="Close filters"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {select(
              "area",
              "Area",
              areas.map((a) => ({ value: a.slug, label: a.name })),
              "All areas",
            )}

            <fieldset className="filter-field">
              <legend className="filter-label">Type</legend>
              <div className="filter-segmented">
                {TYPES.map((t) => (
                  <label key={t.value}>
                    <input
                      type="radio"
                      name="type"
                      value={t.value}
                      defaultChecked={values.type === t.value}
                      key={`type:${values.type}:${t.value}`}
                      onChange={() => submit()}
                      className="peer sr-only"
                    />
                    <span>{t.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="filter-pair">
              {select(
                "min",
                "Min price",
                PRICES.map((n) => ({ value: String(n), label: `Min ${priceLabel(n)}` })),
                "Min price",
              )}
              {select(
                "max",
                "Max price",
                PRICES.map((n) => ({ value: String(n), label: `Max ${priceLabel(n)}` })),
                "Max price",
              )}
            </div>
            <div className="filter-pair">
              {select(
                "beds",
                "Beds",
                COUNTS.map((n) => ({ value: n, label: `${n}+ beds` })),
                "Beds",
              )}
              {select(
                "baths",
                "Baths",
                COUNTS.map((n) => ({ value: n, label: `${n}+ baths` })),
                "Baths",
              )}
            </div>
            {select(
              "acres",
              "Lot size",
              ACRES.map((n) => ({ value: n, label: `${n}+ acres` })),
              "Lot size",
            )}

            <div className="mt-auto flex gap-3 border-t border-line pt-4 md:hidden">
              <a
                href={pathname}
                className="filter-control inline-flex flex-1 items-center justify-center no-underline"
              >
                Clear all
              </a>
              <button
                type="submit"
                className="inline-flex min-h-12 flex-[2] items-center justify-center rounded-theme bg-ink px-5 text-sm font-medium text-paper"
              >
                Show {total} {total === 1 ? "home" : "homes"}
              </button>
            </div>
            <noscript>
              <button type="submit" className="filter-control">
                Update
              </button>
            </noscript>
          </div>
        </div>
        <div
          aria-hidden="true"
          className={cx("search-progress h-px bg-accent", pending ? "is-pending" : "opacity-0")}
        />
      </form>
      {sheetOpen ? (
        <button
          type="button"
          aria-label="Close filters"
          tabIndex={-1}
          onClick={() => setSheetOpen(false)}
          className="fixed inset-0 z-40 bg-ink/40 md:hidden"
        />
      ) : null}

      <div className="search-body lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)]">
        <div
          ref={results}
          className={cx("search-results transition-opacity duration-300", pending && "opacity-50")}
          aria-busy={pending}
        >
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 pt-8 pb-6 sm:px-8 lg:px-12">
            <div className="min-w-0">{summary}</div>
            <label className="inline-flex items-center gap-2 text-sm">
              <span className="text-muted">Sort</span>
              <select
                name="sort"
                form={`${ids}-form`}
                defaultValue={values.sort || "newest"}
                key={`sort:${values.sort}`}
                onChange={() => submit()}
                className="filter-control"
              >
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {children}
        </div>

        <div className="search-map-pane">
          <SearchMap
            pins={pins}
            styleUrl={map.styleUrl}
            center={map.center}
            zoom={map.zoom}
            bounds={bounds}
            fitKey={fitKey}
            activeId={activeId}
            onActivate={setActiveId}
            onMoveEnd={(b) => {
              if (followMap) submit(b.map((n) => n.toFixed(4)).join(","));
            }}
          />
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col items-start gap-2">
            <label className="pointer-events-auto inline-flex items-center gap-2 rounded-theme bg-paper/95 px-3 py-2 text-xs font-medium shadow-sm">
              <input
                type="checkbox"
                checked={followMap}
                onChange={(e) => setFollowMap(e.target.checked)}
                className="size-4 accent-[var(--t-color-ink)]"
              />
              Search as I move the map
            </label>
            {values.bounds ? (
              <button
                type="button"
                onClick={() => submit("")}
                className="pointer-events-auto rounded-theme bg-ink px-3 py-2 text-xs font-medium text-paper shadow-sm"
              >
                Show all areas again
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          setView(view === "list" ? "map" : "list");
          window.scrollTo({ top: 0 });
        }}
        className="search-toggle fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 inline-flex min-h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-paper shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] lg:hidden"
      >
        {view === "list" ? (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="size-4"
            >
              <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
            </svg>
            Map
          </>
        ) : (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="size-4"
            >
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
            List
          </>
        )}
      </button>
    </div>
  );
}
