import type { TenantConfigInput } from "@realtor/config";

/**
 * The starter config every new realtor is copied from.
 *
 * Don't edit a realtor's site here. `pnpm new-realtor` reads this file, fills in
 * the answers and writes `tenants/<slug>/config.ts`. Change this file only to
 * change the defaults for every future realtor, then run `pnpm test`.
 */
const config = {
  slug: "your-realty",
  name: "Your Realty",
  tagline: "",
  brokerage: {
    name: "Your Brokerage",
  },
  contact: {
    phone: "(555) 555-0100",
  },
  region: {
    city: "Your Town",
    state: "CO",
    timezone: "America/Denver",
  },
  areas: [{ slug: "downtown", name: "Downtown" }],
  theme: {
    preset: "editorial",
    colors: {
      ink: "#1d2327",
      accent: "#2f5d62",
      paper: "#f6f4ef",
    },
    fonts: {},
  },
  domains: [],
  mls: {
    name: "Your MLS",
    envPrefix: "YOUR_REALTY",
  },
  idx: {
    disclaimer:
      "Listing information is deemed reliable but not guaranteed and should be independently verified. Listings may be held by brokerages other than the site owner. All properties are subject to prior sale, change or withdrawal.",
    showListingOffice: true,
    showListingAgent: false,
    soldDataAllowed: false,
    confirmedWithMls: false,
  },
  compliance: {
    fairHousingStatement:
      "We are committed to the letter and spirit of the federal Fair Housing Act and Colorado fair housing law. We do not discriminate on the basis of race, color, religion, sex, disability, familial status, national origin, sexual orientation, gender identity or expression, marital status, ancestry, creed or source of income.",
    leadConsent:
      "I agree to be contacted by Your Realty by call, email and text about real estate services. Reply STOP to opt out or HELP for help, or use the unsubscribe link in any email. Message and data rates may apply. Message frequency varies.",
  },
  social: {},
  map: {
    center: [-105.7821, 39.5501],
    zoom: 7,
  },
  modules: {},
} satisfies TenantConfigInput;

export default config;
