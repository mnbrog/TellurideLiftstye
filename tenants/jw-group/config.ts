import type { TenantConfigInput } from "@realtor/config";

/**
 * JW Group, Telluride, CO: the first realtor on the platform.
 * Facts come from docs/existing-site/CONTENT_BRIEF.md. Items marked "confirm"
 * are open in docs/OPEN_QUESTIONS.md.
 */
const config = {
  slug: "jw-group",
  name: "JW Group",
  tagline: "Your Ticket to Telluride",
  brokerage: {
    // confirm: legal brokerage name for ads and IDX (OPEN_QUESTIONS #16)
    name: "Telluride Properties",
    office: {
      street: "232 W Colorado Ave",
      city: "Telluride",
      region: "CO",
      postalCode: "81435",
      // Approximate, from the street address. Confirm before launch.
      location: [-107.8139, 37.9378],
    },
  },
  contact: {
    // confirm: which number is the main line (OPEN_QUESTIONS #17)
    phone: "(970) 708-1495",
  },
  region: {
    city: "Telluride",
    state: "CO",
    timezone: "America/Denver",
  },
  // Centers and elevations are approximate (used for maps, sample listings and
  // the elevation detail on area pages). Confirm before launch.
  areas: [
    { slug: "telluride", name: "Telluride", center: [-107.8123, 37.9375], elevationFt: 8750 },
    {
      slug: "mountain-village-core",
      name: "Mountain Village Core",
      center: [-107.8462, 37.9367],
      elevationFt: 9545,
    },
    {
      slug: "mountain-village",
      name: "Mountain Village",
      center: [-107.856, 37.929],
      elevationFt: 9500,
    },
    {
      slug: "east-telluride-valley",
      name: "East Telluride Valley",
      center: [-107.783, 37.93],
      elevationFt: 8850,
    },
    { slug: "lawson-hill", name: "Lawson Hill", center: [-107.871, 37.947], elevationFt: 8650 },
    {
      slug: "aldasoro-gray-head-airport",
      name: "Aldasoro, Gray Head and Airport",
      center: [-107.898, 37.953],
      elevationFt: 9070,
    },
    { slug: "wilson-mesa", name: "Wilson Mesa", center: [-107.99, 37.969], elevationFt: 8400 },
    {
      slug: "turkey-creek",
      name: "Turkey Creek Mesa",
      center: [-107.932, 37.988],
      elevationFt: 9000,
    },
    {
      slug: "placerville-sawpit",
      name: "Placerville and Sawpit",
      center: [-108.0, 38.006],
      elevationFt: 7320,
    },
    { slug: "ophir-valley", name: "Ophir Valley", center: [-107.832, 37.856], elevationFt: 9700 },
    { slug: "norwood", name: "Norwood", center: [-108.291, 38.131], elevationFt: 7010 },
    { slug: "ridgway", name: "Ridgway", center: [-107.756, 38.1525], elevationFt: 6985 },
    { slug: "log-hill-mesa", name: "Log Hill Mesa", center: [-107.81, 38.19], elevationFt: 7800 },
    { slug: "ouray", name: "Ouray", center: [-107.6714, 38.0228], elevationFt: 7792 },
  ],

  theme: {
    preset: "editorial",
    colors: {
      ink: "#151515",
      // The brand bronze #897451 is 3.8:1 on paper; this darker bronze passes AA.
      accent: "#735f40",
      paper: "#eeede9",
      // The brand champagne, for labels and numbers on dark bands (8.9:1 on ink).
      highlight: "#ccb091",
    },
    fonts: {},
  },
  // From the white PNG lockup the team sent (Dec 2026). The header mark is cut
  // from it and recolored to ink. SVG originals still wanted (OPEN_QUESTIONS #13).
  logo: {
    src: "assets/logo-jw-ink.png",
    alt: "JW Group",
    onDark: {
      src: "assets/logo-lockup-white.png",
      alt: "JW Group, Telluride Properties and Forbes Global Properties",
    },
    lockup: {
      src: "assets/logo-lockup-ink.png",
      alt: "JW Group with Telluride Properties, an exclusive affiliate of Forbes Global Properties",
    },
  },
  domains: ["telluridelifestyle.com"],
  mls: {
    name: "Telluride Association of REALTORS® MLS",
    envPrefix: "JW_GROUP",
    // Invented listings only; replace with the feed (M1).
    sample: { priceRange: [1_400_000, 16_000_000] },
  },
  idx: {
    // From the current site's IDX pages. Confirm with the MLS (OPEN_QUESTIONS #7).
    disclaimer:
      "All information is deemed reliable but not guaranteed and should be independently verified. All properties are subject to prior sale, change or withdrawal. Neither the listing broker(s) nor JW Group is responsible for typographical errors, misinformation or misprints.",
    showListingOffice: true,
    showListingAgent: true,
    soldDataAllowed: false,
    confirmedWithMls: false,
  },
  compliance: {
    fairHousingStatement:
      "JW Group and Telluride Properties are committed to the letter and spirit of the federal Fair Housing Act and Colorado fair housing law. We do not discriminate on the basis of race, color, religion, sex, disability, familial status, national origin, sexual orientation, gender identity or expression, marital status, ancestry, creed or source of income.",
    leadConsent:
      "I agree to be contacted by JW Group by call, email and text about real estate services. Reply STOP to opt out or HELP for help, or use the unsubscribe link in any email. Message and data rates may apply. Message frequency varies.",
  },
  social: {
    facebook: "https://www.facebook.com/JWGroupTelluride",
    instagram: "https://www.instagram.com/jwgroup.telluride",
    tiktok: "https://www.tiktok.com/@jwgroup.telluride",
  },
  map: {
    center: [-107.8123, 37.9375],
    zoom: 11,
  },
  modules: {},
} satisfies TenantConfigInput;

export default config;
