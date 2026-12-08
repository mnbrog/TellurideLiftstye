# Buildout prompt for Claude Code

> **Note (Dec 2026):** this was the original prompt for the JW Group site. The
> direction has since widened to a platform for many realtors, with JW Group as
> the first. Where this prompt and [`PLAN.md`](PLAN.md) differ (realtor setup,
> content in the database, `/admin` editor, MVP scope), `PLAN.md` wins.

Paste everything below the line into Claude Code, run from the root of this repo.
Before you start, make sure `.claude/skills/` and `CLAUDE.md` are in the repo:
Claude Code loads them automatically.

---

You're the lead engineer on a new real estate website platform. The first site
is for **JW Group**, a luxury team in Telluride, Colorado. They're replacing a
bloated Luxury Presence site. Build a site that feels as easy as Zillow, looks
like a luxury magazine, and is run day to day by AI under human approval.

This repo already holds a working proof of concept: a zero-dependency Node
server, a RESO Web API client (`lib/reso.js`), a plain-English search parser
(`lib/search.js`), sample listings and 12 passing tests. Read all of it first.
Port its logic; don't throw it away.

## Before you write code

1. Read `CLAUDE.md` and every skill in `.claude/skills/`. They hold the rules
   for MLS data, photos, maps, compliance, AI editing and copy.
2. Use plan mode. Write `docs/PLAN.md` with the architecture, data model, route
   map, the milestones below with their acceptance checks, and every assumption
   you made. Stop and show me the plan before Milestone 1.
3. Ask me only what you can't find out yourself: credentials, brand assets and
   MLS rule questions. List anything you're blocked on in `docs/OPEN_QUESTIONS.md`
   and keep going with sample data.

## Stack (change it only if you tell me why)

- Next.js (App Router, latest stable) + TypeScript (strict) + Tailwind CSS
- Postgres (Neon or Vercel Postgres) with Drizzle ORM for listings, media,
  leads and the AI change log
- Vercel hosting; Vercel Cron for the MLS sync; Vercel Blob or S3 + an image
  CDN for photos
- MapLibre GL JS for maps, with vector tiles from MapTiler, Stadia Maps or
  self-hosted Protomaps (the key goes in env). Don't use Google Maps embeds, and
  never send visitors off-site to see a location.
- Anthropic API (current Claude Sonnet model) for the concierge and the content agents
- Vitest for units, Playwright for end-to-end and screenshots

## Non-negotiables

- **Everything happens on our site.** Photos, maps, the neighborhood, the
  commute to the gondola and the area around a listing are all shown inside the
  site, with no outbound "View on Google Maps" links as the main experience.
- **Multi-tenant from day one.** All brand-specific values live in
  `tenants/<slug>/config.ts` and `tenants/<slug>/content/`. A second brokerage
  is a new folder plus env vars, with no code changes. Prove it with a second
  demo tenant, "Ouray Demo Realty", running on sample data.
- **AI never publishes directly.** AI edits go through the trust pipeline in
  the `ai-content-pipeline` skill.
- **IDX compliance is enforced in code, with tests,** not in a checklist (see
  the `idx-compliance` skill).
- **Performance budget on a mid-range phone over 4G:** LCP under 2.0 s,
  CLS under 0.05, INP under 200 ms, and under 200 KB of JS on first load for
  the home and listing pages. The map loads only when it comes into view.
- **Accessibility:** WCAG 2.2 AA. Galleries and maps work by keyboard and
  screen reader, and the map has a list alternative.

## Milestone 1: data foundation

- Port `lib/reso.js` to TypeScript as `packages/mls` with the `reso-mls-data`
  skill's normalized `Listing` and `Media` types.
- Replication job: an incremental sync by `ModificationTimestamp` into Postgres
  every 15 minutes, a nightly full reconciliation, and removal of listings that
  go off-market or opt out of display.
- Photo ingest per the `listing-photos` skill: mirror the photos, make
  responsive sizes, keep the MLS order and remove a listing's photos when the
  listing leaves.
- Geocode only when the MLS lat/lng is missing, and cache the result. Respect
  the address-display flags.
- A sample-data mode that runs with no credentials (it already exists, so keep it).
- Accept when: `pnpm sync` fills the database from the sample source and the
  fake RESO server in tests; a listing marked Withdrawn disappears within one
  sync; tests pass.

## Milestone 2: search and map

- Home: a full-bleed hero photo of the area, the plain-English search box
  (port `parseQuery`, and show "Searching for …"), featured listings and a
  neighborhood strip.
- `/search`: split list and map on desktop; on mobile a list/map toggle with a
  draggable bottom sheet. Price-pill markers, clustering, "search as I move the
  map", draw-your-own-area, filters kept in the URL, and saved searches.
- The map follows the `maps-location` skill: terrain/3D hillshade toggle,
  satellite toggle, neighborhood boundaries, gondola and lift lines, ski runs
  and trailheads as layers.
- Accept when: Playwright drives a search from text, from the map and from
  filters, and each gives the same results as the API.

## Milestone 3: listing page (the showpiece)

- Gallery per the `listing-photos` skill: an immersive full-screen viewer with
  swipe, pinch-zoom, keyboard control and a thumbnail rail; a grid view grouped
  by room where the MLS provides room captions; video and 3D tour embeds when
  provided; and the first photo preloaded for LCP.
- A location section, all on the page: an interactive map centered on the
  listing (or an approximate area circle if the address is hidden); travel times
  to the gondola, Main Street, the airport, the nearest trailhead and the grocery
  store; and a toggle for the nearby layers.
- Facts, remarks, HOA, taxes from the feed, a mortgage estimate, recent sales
  nearby (Closed, if the MLS permits it), and listing-office attribution.
- schema.org `RealEstateListing` markup, Open Graph image, canonical URL and sitemap entries.
- Accept when: Lighthouse mobile scores 95+ for performance, accessibility and
  SEO on a listing with 40 photos, and the gallery passes keyboard-only use.

## Milestone 4: AI concierge and leads

- A chat drawer on every page. Claude uses tools only: `search_listings(filters)`,
  `get_listing(id)`, `get_area_guide(slug)` and `request_showing(...)`. It never
  makes up facts about a listing, and it cites the listing it's talking about.
  It follows fair housing rules (see the `real-estate-copy` skill) and hands off
  to a person when asked or when it's unsure.
- Lead capture: one form pattern site-wide, consent text from the tenant config,
  routing to the right agent, and a webhook to the CRM (stub it behind an interface).
- Accept when: an eval set of 30 concierge questions (put it in
  `evals/concierge.jsonl`) passes with no made-up facts and no fair housing
  violations.

## Milestone 5: AI-run content

- Area guides, the market report, blog and team pages as MDX in
  `tenants/<slug>/content/`.
- Agents per the `ai-content-pipeline` skill: a market reporter (monthly, built
  from database stats), a staleness sweeper (flags dated content), a listing-copy
  helper and an alt-text writer. Each opens a PR with sources, risk tier and
  a preview link.
- An approval inbox at `/admin/changes` with a plain-English diff, approve/reject
  and one-click rollback, plus an SMS/email "approve" link for agents.
- Accept when: running the market reporter against sample data opens a PR that
  passes every check, and the dashboard shows it.

## Milestone 6: agent portal (behind login)

- `/agent`: listing lookup with parcel match (APN), owner of record, sale history,
  assessed value and taxes, from a `CountyAdapter` interface with a San Miguel
  County implementation. Use public data only, follow each source's terms, and
  scrape nothing that forbids it. Add a one-click comparable-sales draft.
- Stub the adapter with fixtures if the data source isn't confirmed, and list
  what's needed in `docs/OPEN_QUESTIONS.md`.

## Design direction

Editorial and quiet: big photography, generous white space, a refined serif for
headings with a clean sans for UI, and an alpine palette pulled from the tenant
config. It should feel like a printed luxury property brochure, not a template.
Motion is subtle and turned off under `prefers-reduced-motion`. If the
`frontend-design` skill is available, use it.

## How to work

- Commit after each working step with clear messages. Keep `docs/PLAN.md` and
  `docs/OPEN_QUESTIONS.md` current.
- Write the tests with the feature, not after.
- At the end of each milestone, run the full test suite, Playwright screenshots
  at 390 px and 1440 px, and Lighthouse. Then report what shipped, what's
  stubbed and what you need from me.
- Never commit secrets. Every key goes in `.env.example` with a comment.
