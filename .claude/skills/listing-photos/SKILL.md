---
name: listing-photos
description: Use when building photo ingest, image storage and resizing, the listing gallery or full-screen viewer, or anything that shows listing photos or tours.
---

# Listing photos

Photos sell the home. They must be fast, sharp and shown entirely within our site.

## Ingest

- Download every `MediaURL` in MLS `Order` at sync time and store it in our
  bucket under `listings/<ListingKey>/<order>-<hash>.<ext>`. MLS photo URLs often
  expire, throttle or are slow, so never hotlink them in production.
  Check the MLS's IDX rules on caching: most allow it as long as photos are
  refreshed when they change and deleted when the listing leaves.
- Make AVIF and WebP renditions at 480, 828, 1200, 1920 and 2560 wide, plus a
  20 px blur placeholder (as a data URI in the database). Keep the original.
- Record width, height, the main color and the caption
  (`ShortDescription`/`LongDescription`) per photo. Height and width prevent layout shift.
- Never crop, retouch, watermark or reorder MLS photos. Most MLS rules forbid
  changing them. Display crops (`object-fit: cover` on cards) are fine.
- When a listing leaves the feed, delete its photos in the same sync.
- AI alt text: the `ai-content-pipeline` alt-text agent writes alt text from the
  photo and the room caption. It goes in our own field and never replaces MLS data.

## Card photo

- Aspect ratio 4:3 with `object-fit: cover`, the blur placeholder underneath,
  `loading="lazy"` except on the first row, and proper `sizes`.
- A swipeable mini-carousel of the first 5 photos on hover/swipe, with no
  layout shift and no extra JS until the user touches it.

## Listing gallery (the showpiece)

- Hero: a mosaic with one large photo and four small ones on desktop, and a
  full-width swipeable strip on mobile with a "1 / 42" counter. Preload the first photo.
- "Show all photos" opens a grid view grouped by room caption when the MLS
  provides captions, otherwise in MLS order.
- Full-screen viewer: native `<dialog>`, swipe and arrow keys, pinch and
  double-tap zoom, a thumbnail rail, the caption, and deep links (`#photo-12`).
  Escape closes it, focus is trapped while it's open and returned when it closes.
  Preload the next two and previous one.
- Video and 3D tours: embed from `VirtualTourURLUnbranded` only when it's an
  allowed https host (allowlist in tenant config). Use a click-to-load poster so
  the iframe doesn't slow the page.
- If there are no photos, show a tasteful map-based placeholder, never a broken image.

## Checks

- Playwright: open the viewer, swipe through 40 photos, check that focus
  returns, and that there's no console error.
- The listing page keeps LCP under 2.0 s on mobile with 40 photos.
