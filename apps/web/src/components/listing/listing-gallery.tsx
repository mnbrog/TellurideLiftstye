"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ListingPhoto } from "@realtor/mls";
import { cx } from "@/components/ui/primitives";

/**
 * Listing photos: a mosaic (one large, four small) on wider screens and one
 * photo on phones, opening a full-screen viewer. The viewer is a native
 * <dialog> (focus stays inside, Esc closes) with swipe (scroll snap), arrow
 * keys, a counter and #photo-N deep links. Photos are shown unaltered.
 */
export function ListingGallery({
  photos,
  title,
  badges,
}: {
  photos: ListingPhoto[];
  title: string;
  badges?: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const count = photos.length;

  const scrollTo = useCallback((i: number, smooth = true) => {
    const el = track.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({
      behavior: smooth ? "smooth" : "instant",
      inline: "start",
      block: "nearest",
    });
  }, []);

  const show = useCallback(
    (i: number) => {
      setIndex(i);
      setOpen(true);
      dialog.current?.showModal();
      history.replaceState(null, "", `#photo-${i + 1}`);
      requestAnimationFrame(() => scrollTo(i, false));
    },
    [scrollTo],
  );

  const close = useCallback(() => {
    dialog.current?.close();
  }, []);

  // Open from a #photo-N link.
  useEffect(() => {
    const m = /^#photo-(\d+)$/.exec(location.hash);
    if (m) {
      const i = Math.min(Math.max(Number(m[1]) - 1, 0), count - 1);
      const frame = requestAnimationFrame(() => show(i));
      return () => cancelAnimationFrame(frame);
    }
  }, [count, show]);

  // Track which photo is in view while swiping.
  useEffect(() => {
    if (!open || !track.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.index);
            setIndex(i);
            history.replaceState(null, "", `#photo-${i + 1}`);
          }
        }
      },
      { root: track.current, threshold: 0.6 },
    );
    for (const child of track.current.children) io.observe(child);
    return () => io.disconnect();
  }, [open]);

  const step = (d: number) => scrollTo(Math.min(Math.max(index + d, 0), count - 1));

  if (count === 0) return null;
  const tiles = photos.slice(0, 5);

  return (
    <>
      <div className="relative">
        <div
          className={cx(
            "grid gap-1.5 overflow-hidden rounded-theme md:gap-2",
            tiles.length >= 5
              ? "md:h-[28rem] md:grid-cols-4 md:grid-rows-2 lg:h-[34rem]"
              : "md:grid-cols-2",
          )}
        >
          {tiles.map((p, i) => (
            <button
              key={p.url}
              type="button"
              onClick={() => show(i)}
              className={cx(
                "group relative block overflow-hidden bg-stone",
                i === 0
                  ? tiles.length >= 5
                    ? "aspect-[4/3] md:col-span-2 md:row-span-2 md:aspect-auto"
                    : "aspect-[4/3]"
                  : "hidden aspect-[4/3] md:block md:aspect-auto",
              )}
              aria-label={`Open photo ${i + 1} of ${count}: ${p.alt ?? title}`}
            >
              <Image
                src={p.url}
                alt=""
                fill
                sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "25vw"}
                preload={i === 0}
                loading={i === 0 ? "eager" : "lazy"}
                {...(p.blur ? { placeholder: "blur" as const, blurDataURL: p.blur } : {})}
                className="zoom-on-hover object-cover"
              />
            </button>
          ))}
        </div>
        {badges ? (
          <div className="pointer-events-none absolute top-3 left-3 flex gap-1.5">{badges}</div>
        ) : null}
        <button
          type="button"
          onClick={() => show(0)}
          className="absolute right-3 bottom-3 inline-flex min-h-10 items-center gap-2 rounded-theme bg-paper/95 px-4 text-sm font-medium shadow-sm backdrop-blur-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="3" y="5" width="18" height="14" rx="1.5" />
            <path d="M3 15l5-4 4 3 3-2 6 4" />
          </svg>
          {count} {count === 1 ? "photo" : "photos"}
        </button>
      </div>

      <dialog
        ref={dialog}
        className="gallery-dialog"
        aria-label={`Photos of ${title}`}
        onClose={() => {
          setOpen(false);
          history.replaceState(null, "", location.pathname + location.search);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-3 text-paper sm:px-6">
            <p className="text-sm tabular-nums" aria-live="polite">
              {index + 1} / {count}
            </p>
            <button
              type="button"
              onClick={close}
              className="grid size-11 place-items-center rounded-theme hover:bg-paper/10"
              aria-label="Close photos"
              autoFocus
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div
            ref={track}
            className="gallery-track min-h-0 flex-1"
            tabIndex={0}
            aria-label="Photos; use the arrow keys to move"
          >
            {open
              ? photos.map((p, i) => (
                  <figure
                    key={p.url}
                    data-index={i}
                    className="relative h-full w-full shrink-0 snap-center"
                  >
                    <Image
                      src={p.url}
                      alt={p.alt ?? `${title}, photo ${i + 1}`}
                      fill
                      sizes="100vw"
                      loading={Math.abs(i - index) <= 1 ? "eager" : "lazy"}
                      className="object-contain"
                    />
                  </figure>
                ))
              : null}
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-paper sm:px-6">
            <p className="min-w-0 truncate text-xs text-paper/75">
              {photos[index]?.credit
                ? `Sample photo: ${photos[index]?.credit?.name}, ${photos[index]?.source?.name}`
                : photos[index]?.alt}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                disabled={index === 0}
                className="gallery-nav"
                aria-label="Previous photo"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                disabled={index === count - 1}
                className="gallery-nav"
                aria-label="Next photo"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
