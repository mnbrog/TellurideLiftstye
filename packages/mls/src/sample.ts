import type { Listing, ListingStatus, PropertyType } from "./listing.ts";
import { seededRandom } from "./random.ts";

/**
 * Sample listings for any tenant, so every site works with no MLS credentials.
 * A tenant may ship a fixed set (`tenants/<slug>/sample/listings.json`); the
 * generator tops it up so every area has a few homes. Everything here is
 * invented: addresses use words like "Sample" and "Demo", and the listing
 * office says "demo data".
 */

export interface SampleInput {
  slug: string;
  city: string;
  state: string;
  areas: ReadonlyArray<{ slug: string; name: string }>;
  center: readonly [number, number];
  fixed?: ReadonlyArray<Listing>;
  /** Minimum listings per area after topping up. */
  perArea?: number;
}

const STREET_A = ["Sample", "Demo", "Example", "Placeholder", "Mock", "Draft"];
const STREET_B = [
  "Aspen",
  "Spruce",
  "Ridge",
  "Meadow",
  "Creek",
  "Basin",
  "Larkspur",
  "Columbine",
  "Elk",
  "Pine",
];
const STREET_C = ["Ln", "Rd", "Way", "Ct", "Dr", "Trail", "Loop"];

const FEATURES: Record<PropertyType, string[]> = {
  "Single Family": [
    "Open kitchen with a gas range and a walk-in pantry.",
    "Two-car heated garage with a mudroom and boot dryers.",
    "South-facing deck off the main living level.",
    "Wood-burning fireplace in the great room.",
    "Radiant floor heat throughout.",
    "Primary suite on the main floor.",
    "Mountain views from the kitchen and living room.",
    "Paved driveway with snowmelt.",
    "Office with its own entrance.",
  ],
  Condo: [
    "Elevator building with covered parking.",
    "Ski and bike storage on the ground floor.",
    "Sold furnished.",
    "Gas fireplace and a balcony facing the ski area.",
    "Updated kitchen with quartz counters.",
    "On the free bus line.",
    "Shared hot tub and fitness room.",
  ],
  Land: [
    "Utilities at the lot line.",
    "Gentle south-facing slope with mature aspens.",
    "Year-round county road access.",
    "Building envelope already approved.",
    "Well permit in place.",
  ],
  Commercial: ["Street-level frontage.", "Two parking spaces included."],
};

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)] as T;
}

function roundPrice(n: number): number {
  return n >= 1_000_000 ? Math.round(n / 25_000) * 25_000 : Math.round(n / 5_000) * 5_000;
}

function isoDate(daysAgo: number): string {
  const base = Date.UTC(2026, 11, 1);
  return new Date(base - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

function generateOne(input: SampleInput, area: { slug: string; name: string }, n: number): Listing {
  const rand = seededRandom(`${input.slug}:${area.slug}:${n}`);
  const roll = rand();
  const type: PropertyType = roll < 0.55 ? "Single Family" : roll < 0.85 ? "Condo" : "Land";
  const status: ListingStatus = ((r) => (r < 0.78 ? "Active" : r < 0.9 ? "Pending" : "Closed"))(
    rand(),
  );

  const beds =
    type === "Land"
      ? null
      : type === "Condo"
        ? 1 + Math.floor(rand() * 3)
        : 2 + Math.floor(rand() * 4);
  const baths =
    beds === null ? null : Math.max(1, beds - (rand() < 0.5 ? 1 : 0)) + (rand() < 0.4 ? 1 : 0);
  const sqft =
    beds === null
      ? null
      : Math.round(((type === "Condo" ? 650 : 1300) * beds * (0.8 + rand() * 0.5)) / 10) * 10;
  const acres =
    type === "Condo"
      ? null
      : Math.round((type === "Land" ? 0.5 + rand() * 30 : 0.1 + rand() * 3) * 100) / 100;
  const perSqft = 900 + rand() * 1800;
  const price = roundPrice(
    type === "Land"
      ? 350_000 + (acres ?? 1) * (40_000 + rand() * 90_000)
      : (sqft ?? 1000) * perSqft,
  );

  const number = 10 + Math.floor(rand() * 980);
  const street = `${pick(rand, STREET_A)} ${pick(rand, STREET_B)} ${pick(rand, STREET_C)}`;
  const address =
    type === "Condo"
      ? `${number} ${street} #${100 + Math.floor(rand() * 300)}`
      : type === "Land"
        ? `Lot ${1 + Math.floor(rand() * 40)} ${street}`
        : `${number} ${street}`;

  const features = [...FEATURES[type]].sort(() => rand() - 0.5).slice(0, 3);
  const lead =
    type === "Land"
      ? `${acres} acres in ${area.name}.`
      : `${beds} bedroom${beds === 1 ? "" : "s"} and ${baths} bath${baths === 1 ? "" : "s"} in ${area.name}${sqft ? `, ${sqft.toLocaleString("en-US")} sq ft` : ""}.`;

  const [lng, lat] = input.center;
  const listedDaysAgo = Math.floor(rand() * 120);
  const id = `GEN-${input.slug}-${area.slug}-${n}`.toUpperCase();
  return {
    id,
    mlsNumber: `D${(Math.floor(rand() * 90000) + 10000).toString()}`,
    status,
    price,
    address,
    city: area.name,
    state: input.state,
    zip: "",
    area: area.slug,
    subdivision: null,
    propertyType: type,
    beds,
    baths,
    sqft,
    acres,
    yearBuilt: type === "Land" ? null : 1975 + Math.floor(rand() * 50),
    remarks: [lead, ...features].join(" "),
    lat: Math.round((lat + (rand() - 0.5) * 0.12) * 1e5) / 1e5,
    lng: Math.round((lng + (rand() - 0.5) * 0.16) * 1e5) / 1e5,
    photoCount: type === "Land" ? 3 + Math.floor(rand() * 5) : 8 + Math.floor(rand() * 25),
    listOffice: "Sample Brokerage (demo data)",
    listAgent: "Sample Agent",
    listedAt: isoDate(listedDaysAgo),
    updatedAt: `${isoDate(Math.max(0, listedDaysAgo - 3))}T12:00:00Z`,
    showAddress: rand() > 0.08,
    sample: true,
  };
}

export function sampleListings(input: SampleInput): Listing[] {
  const perArea = input.perArea ?? 2;
  const out: Listing[] = [...(input.fixed ?? [])];
  for (const area of input.areas) {
    const have = out.filter((l) => l.area === area.slug).length;
    for (let n = have; n < perArea; n++) out.push(generateOne(input, area, n));
  }
  const seen = new Set<string>();
  return out.filter((l) => (seen.has(l.mlsNumber) ? false : (seen.add(l.mlsNumber), true)));
}
