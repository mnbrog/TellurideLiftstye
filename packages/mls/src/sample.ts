import manifest from "./sample-photos.json" with { type: "json" };
import { seededRandom, type Random } from "./random.ts";
import type { AreaRef, Listing, ListingPhoto, ListingStatus, PropertyType } from "./types.ts";

/**
 * Invented listings for sample-data mode (no MLS credentials). They are built
 * from the tenant's own areas, so every realtor's demo looks local, and they
 * are the same on every run. Every one has `sample: true` and is badged.
 */

export interface SamplePhoto {
  id: string;
  file: string;
  kind: "exterior" | "living" | "dining" | "kitchen" | "bedroom";
  alt: string;
  width: number;
  height: number;
  blur: string;
  credit: { name: string; url?: string };
  source: { name: string; url?: string };
  license: string;
}

export const samplePhotos = manifest.photos as SamplePhoto[];

export interface SampleOptions {
  /** Seeds the generator; use the tenant slug. */
  seed: string;
  areas: readonly AreaRef[];
  /** Used for areas without a center. */
  fallbackCenter: readonly [number, number];
  city: string;
  state: string;
  zip: string;
  /** Typical single-family price range, [low, high], in dollars. */
  priceRange?: readonly [number, number];
  /** Listings per area, [min, max]. */
  perArea?: readonly [number, number];
  /** Where sample photos are served from. */
  photoBase?: string;
  /** "Today" for listing dates, so output does not change with the clock. */
  anchorDate?: string;
}

export const SAMPLE_OFFICE = "Sample Brokerage (demo data)";
export const SAMPLE_AGENT = "Sample Agent";
const DEFAULT_PRICE_RANGE = [650_000, 6_500_000] as const;
const DEFAULT_ANCHOR = "2026-12-01";

const STREETS = [
  "Larkspur Ln",
  "Fireweed Dr",
  "Paintbrush Ct",
  "Yarrow Trl",
  "Stonecrop Ln",
  "Bristlecone Way",
  "Gentian Rd",
  "Thimbleberry Ct",
  "Ptarmigan Way",
  "Lupine Ridge Rd",
  "Shooting Star Ln",
  "Elkhorn Spur",
  "Marmot Hollow Rd",
  "Kinnikinnick Trl",
  "Cinquefoil Ct",
  "Snowmelt Rd",
];

const SETTING = [
  "Set on a quiet lane with long views up the valley.",
  "South-facing, so the main rooms take the sun all winter.",
  "On a gentle slope at the edge of the aspens, with a view to the ridgeline.",
  "Sited for privacy at the end of a short private drive.",
  "A short stroll to town, with trail access a block away.",
  "Faces the peaks to the south, with evening light across the meadow.",
];

const INTERIOR = [
  "The great room has a vaulted ceiling and a wood-burning fireplace.",
  "An open kitchen with a long island looks onto the dining room and deck.",
  "Wide-plank oak floors, radiant heat throughout and triple-pane windows.",
  "The primary suite has a soaking tub and a private balcony.",
  "A mudroom with boot dryers and ski storage sits off the garage.",
  "Tall windows frame the mountains from the living and dining rooms.",
];

const CONDO = [
  "A corner residence with windows on two sides.",
  "Sold furnished, with heated underground parking and a ski locker.",
  "Elevator access, a shared hot tub and a fitness room in the building.",
  "One level, step-free from the elevator to the deck.",
  "A short walk to the lifts, shops and restaurants.",
];

const LAND_SETTING = [
  "Long views up the valley from the high side of the parcel.",
  "Faces south, with sun on the building site all winter.",
  "Borders open space on two sides.",
  "A quiet road with only a few homes beyond it.",
];

const LAND = [
  "A buildable lot with utilities at the road.",
  "Gently sloped, with a level building site and views to the south.",
  "Mostly open meadow with a stand of aspen along the north edge.",
  "Year-round road access and a shared well agreement.",
  "Room for a main house and a guest cabin, subject to county review.",
];

const OUTDOOR = [
  "Outside, a covered deck and a hot tub look over the trees.",
  "A flagstone patio with a fire pit opens off the kitchen.",
  "The lot backs onto open space, with a trail to the river.",
  "A two-car heated garage with a snowmelt driveway.",
];

const FEATURES_HOME = [
  "Mountain views",
  "Fireplace",
  "Hot tub",
  "Two-car garage",
  "Radiant heat",
  "Mudroom",
  "Deck",
  "Wood stove",
  "Snowmelt drive",
  "Guest suite",
];
const FEATURES_CONDO = [
  "Mountain views",
  "Furnished",
  "Elevator",
  "Ski locker",
  "Heated parking",
  "Shared hot tub",
  "Fireplace",
  "Balcony",
];
const FEATURES_LAND = ["Mountain views", "Utilities at road", "Year-round access", "Aspen grove"];

function roundPrice(n: number) {
  const step = n >= 3_000_000 ? 50_000 : n >= 1_000_000 ? 25_000 : 5_000;
  return Math.round(n / step) * step;
}

function logBetween(r: Random, low: number, high: number) {
  return Math.exp(r.between(Math.log(low), Math.log(high)));
}

function isoDaysBefore(anchor: string, days: number) {
  const d = new Date(`${anchor}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString();
}

function pickPhotos(r: Random, type: PropertyType, base: string): ListingPhoto[] {
  if (type === "Land") return [];
  const toPhoto = (p: SamplePhoto): ListingPhoto => ({
    url: `${base}${p.file}`,
    width: p.width,
    height: p.height,
    blur: p.blur,
    alt: p.alt,
    credit: p.credit,
    source: p.source,
  });
  const byKind = (kind: SamplePhoto["kind"]) =>
    r.shuffle(samplePhotos.filter((p) => p.kind === kind));
  const lead = type === "Condo" ? byKind("living") : byKind("exterior");
  const rooms = [
    ...byKind("living").slice(0, 2),
    ...byKind("kitchen").slice(0, 1),
    ...byKind("dining").slice(0, 1),
    ...byKind("bedroom").slice(0, 2),
  ];
  const first = lead[0] as SamplePhoto;
  const rest = rooms.filter((p) => p.id !== first.id).slice(0, r.int(4, 6));
  const exterior =
    type === "Condo"
      ? []
      : byKind("exterior")
          .filter((p) => p.id !== first.id)
          .slice(0, 1);
  return [first, ...rest, ...exterior].map(toPhoto);
}

function remarksFor(r: Random, type: PropertyType) {
  if (type === "Land") {
    const [a, b] = r.shuffle(LAND);
    return `${a} ${b} ${r.pick(LAND_SETTING)}`;
  }
  if (type === "Condo") {
    const [a, b] = r.shuffle(CONDO);
    return `${a} ${r.pick(INTERIOR)} ${b}`;
  }
  const [a, b] = r.shuffle(INTERIOR);
  return `${r.pick(SETTING)} ${a} ${b} ${r.pick(OUTDOOR)}`;
}

/** Generates the sample listings for one tenant. */
export function generateSampleListings(options: SampleOptions): Listing[] {
  const r = seededRandom(`sample:${options.seed}`);
  const [low, high] = options.priceRange ?? DEFAULT_PRICE_RANGE;
  const [minPer, maxPer] = options.perArea ?? [3, 6];
  const base = options.photoBase ?? "/sample-listings/";
  const anchor = options.anchorDate ?? DEFAULT_ANCHOR;
  const listings: Listing[] = [];
  let n = 0;

  for (const area of options.areas) {
    const [cLng, cLat] = area.center ?? options.fallbackCenter;
    const count = r.int(minPer, maxPer);
    for (let i = 0; i < count; i++) {
      n++;
      const roll = r.next();
      const type: PropertyType = roll < 0.55 ? "Single Family" : roll < 0.88 ? "Condo" : "Land";
      let price: number;
      let sqft: number | null = null;
      let beds: number | null = null;
      let baths: number | null = null;
      let acres: number | null;
      let yearBuilt: number | null = null;

      if (type === "Land") {
        price = roundPrice(logBetween(r, low * 0.25, high * 0.45));
        acres = Math.round(r.between(0.3, 38) * 100) / 100;
      } else {
        price = roundPrice(
          type === "Condo" ? logBetween(r, low * 0.45, high * 0.55) : logBetween(r, low, high),
        );
        const perFoot = type === "Condo" ? r.between(1100, 2300) : r.between(850, 1900);
        sqft = Math.round(price / perFoot / 10) * 10;
        sqft = Math.min(Math.max(sqft, type === "Condo" ? 520 : 1100), 9800);
        beds = Math.min(Math.max(Math.round(sqft / 1000) + (type === "Condo" ? 0 : 1), 1), 7);
        baths = beds + (r.chance(0.6) ? 1 : 0);
        acres = type === "Condo" ? null : Math.round(r.between(0.12, 4.5) * 100) / 100;
        yearBuilt = r.int(1978, 2025);
      }

      const statusRoll = r.next();
      const status: ListingStatus =
        statusRoll < 0.8 ? "Active" : statusRoll < 0.9 ? "Active Under Contract" : "Pending";
      const daysOn = r.int(1, 140);
      const street = `${r.int(10, 980)} ${r.pick(STREETS)}`;
      const unit =
        type === "Condo" ? `Unit ${r.int(1, 4)}${r.pick(["A", "B", "C", "01", "02"])}` : null;
      const featurePool =
        type === "Condo" ? FEATURES_CONDO : type === "Land" ? FEATURES_LAND : FEATURES_HOME;
      const features = r.shuffle(featurePool).slice(0, type === "Land" ? 2 : r.int(3, 5));
      // Spread pins around the area center, about 1.2 km at most.
      const lat = Math.round((cLat + r.between(-0.011, 0.011)) * 1e5) / 1e5;
      const lng = Math.round((cLng + r.between(-0.014, 0.014)) * 1e5) / 1e5;

      listings.push({
        id: `SAMPLE-${options.seed}-${String(n).padStart(3, "0")}`,
        mlsNumber: `S${String(40_000 + n * 7 + r.int(0, 6))}`,
        status,
        price,
        address: street,
        unit,
        city: options.city,
        state: options.state,
        zip: options.zip,
        subdivision: area.name,
        areaSlug: area.slug,
        propertyType: type,
        beds,
        baths,
        sqft,
        acres,
        yearBuilt,
        remarks: remarksFor(r, type),
        lat,
        lng,
        locationApproximate: false,
        photos: pickPhotos(r, type, base),
        tourUrl: null,
        listOffice: SAMPLE_OFFICE,
        listAgent: SAMPLE_AGENT,
        hoaMonthly: type === "Condo" ? Math.round(r.between(450, 2400) / 10) * 10 : null,
        taxAnnual: Math.round((price * r.between(0.0035, 0.006)) / 10) * 10,
        features,
        listedAt: isoDaysBefore(anchor, daysOn).slice(0, 10),
        updatedAt: isoDaysBefore(anchor, Math.max(0, daysOn - r.int(0, daysOn))),
        display: {
          listing: true,
          // A few hide the address, so that path is always exercised.
          address: !r.chance(0.12),
          valuation: true,
          comments: true,
        },
        sample: true,
      });
    }
  }
  return listings;
}
