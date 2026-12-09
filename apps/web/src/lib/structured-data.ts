import type { PublicListing } from "@realtor/mls";
import { listingPath, listingTitle } from "@realtor/mls";
import type { TenantConfig } from "@realtor/config";
import type { Area, TeamMember } from "@/lib/tenant-types";

/*
 * schema.org JSON-LD builders. Pure functions of config and listings, so they
 * are easy to test; <JsonLd> serializes them safely.
 */

type Json = Record<string, unknown>;

const abs = (origin: string, path: string) => new URL(path, origin).toString();

function postalAddress(config: TenantConfig): Json | undefined {
  const o = config.brokerage.office;
  if (!o) return undefined;
  return {
    "@type": "PostalAddress",
    streetAddress: o.street,
    addressLocality: o.city,
    addressRegion: o.region,
    postalCode: o.postalCode,
    addressCountry: "US",
  };
}

/** The realtor as a RealEstateAgent, on every page. */
export function agentJsonLd(config: TenantConfig, origin: string, logoUrl?: string): Json {
  const sameAs = Object.values(config.social).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": abs(origin, "/#agent"),
    name: config.name,
    url: abs(origin, "/"),
    telephone: config.contact.phone,
    ...(config.contact.email ? { email: config.contact.email } : {}),
    ...(logoUrl ? { logo: abs(origin, logoUrl), image: abs(origin, logoUrl) } : {}),
    ...(postalAddress(config) ? { address: postalAddress(config) } : {}),
    areaServed: config.areas.map((a) => ({ "@type": "Place", name: a.name })),
    parentOrganization: { "@type": "Organization", name: config.brokerage.name },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

/** One team member as a Person working for the agent. */
export function personJsonLd(member: TeamMember, origin: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: member.name,
    ...(member.title ? { jobTitle: member.title } : {}),
    url: abs(origin, `/team/${member.slug}`),
    ...(member.phone ? { telephone: member.phone } : {}),
    ...(member.email ? { email: member.email } : {}),
    ...(member.license
      ? {
          hasCredential: {
            "@type": "EducationalOccupationalCredential",
            credentialCategory: "Real estate license",
            identifier: member.license,
          },
        }
      : {}),
    worksFor: { "@id": abs(origin, "/#agent") },
  };
}

/** An area as a Place. */
export function placeJsonLd(area: Area, config: TenantConfig, origin: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    name: area.name,
    url: abs(origin, `/areas/${area.slug}`),
    ...(area.guide?.summary ? { description: area.guide.summary } : {}),
    address: {
      "@type": "PostalAddress",
      addressRegion: config.region.state,
      addressCountry: "US",
    },
    ...(area.center
      ? { geo: { "@type": "GeoCoordinates", longitude: area.center[0], latitude: area.center[1] } }
      : {}),
    ...(area.elevationFt
      ? {
          additionalProperty: {
            "@type": "PropertyValue",
            name: "Elevation",
            value: area.elevationFt,
            unitText: "ft",
          },
        }
      : {}),
  };
}

const RESIDENCE_TYPE = {
  "Single Family": "SingleFamilyResidence",
  Condo: "Apartment",
  Land: "Place",
} as const;

/** A listing as a RealEstateListing about a Residence. Hidden addresses stay hidden. */
export function residenceJsonLd(l: PublicListing, origin: string): Json {
  const url = abs(origin, listingPath(l));
  const residence: Json = {
    "@type": RESIDENCE_TYPE[l.propertyType],
    name: listingTitle(l),
    address: {
      "@type": "PostalAddress",
      ...(l.address ? { streetAddress: l.unit ? `${l.address} ${l.unit}` : l.address } : {}),
      addressLocality: l.city,
      addressRegion: l.state,
      ...(l.zip ? { postalCode: l.zip } : {}),
      addressCountry: "US",
    },
    ...(l.lat != null && l.lng != null && !l.locationApproximate
      ? { geo: { "@type": "GeoCoordinates", latitude: l.lat, longitude: l.lng } }
      : {}),
    ...(l.beds != null ? { numberOfBedrooms: l.beds } : {}),
    ...(l.baths != null ? { numberOfBathroomsTotal: l.baths } : {}),
    ...(l.sqft
      ? { floorSize: { "@type": "QuantitativeValue", value: l.sqft, unitCode: "FTK" } }
      : {}),
    ...(l.yearBuilt ? { yearBuilt: l.yearBuilt } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listingTitle(l),
    url,
    ...(l.listedAt ? { datePosted: l.listedAt } : {}),
    ...(l.photos[0] ? { image: abs(origin, l.photos[0].url) } : {}),
    description: l.remarks,
    offers: { "@type": "Offer", price: l.price, priceCurrency: "USD" },
    about: residence,
  };
}

/** Search results as an ItemList of listing pages. */
export function itemListJsonLd(listings: readonly PublicListing[], origin: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: listings.map((l, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: abs(origin, listingPath(l)),
      name: listingTitle(l),
    })),
  };
}

/**
 * JSON for a <script type="application/ld+json">. Escapes the characters that
 * could close the script or start markup, so MLS and tenant text can't break out.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
