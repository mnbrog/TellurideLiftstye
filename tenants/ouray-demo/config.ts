import type { TenantConfigInput } from "@realtor/config";

// Made by `pnpm new-realtor`. Edit freely, then run `pnpm check:realtor ouray-demo`.
const config = {
  slug: "ouray-demo",
  name: "Ouray Demo Realty",
  tagline: "",
  brokerage: {
    name: "Ouray Demo Brokerage",
  },
  contact: {
    phone: "(555) 555-0100",
  },
  region: {
    city: "Ouray",
    state: "CO",
    timezone: "America/Denver",
  },
  areas: [
    {
      slug: "ouray",
      name: "Ouray",
    },
    {
      slug: "ridgway",
      name: "Ridgway",
    },
    {
      slug: "log-hill-mesa",
      name: "Log Hill Mesa",
    },
  ],
  theme: {
    preset: "modern",
    colors: {
      ink: "#1d2327",
      accent: "#2f5d62",
      paper: "#f6f4ef",
    },
    fonts: {},
  },
  domains: [],
  mls: {
    name: "Sample MLS",
    envPrefix: "OURAY_DEMO",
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
      "I agree to be contacted by Ouray Demo Realty by call, email and text about real estate services. Reply STOP to opt out or HELP for help, or use the unsubscribe link in any email. Message and data rates may apply. Message frequency varies.",
  },
  social: {},
  map: {
    center: [-107.6714, 38.0228],
    zoom: 11,
  },
  modules: {},
} satisfies TenantConfigInput;

export default config;
