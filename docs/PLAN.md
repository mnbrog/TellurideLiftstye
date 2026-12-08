# Build plan: JW Group site on a multi-tenant real estate platform

Status: **draft, waiting for approval before Milestone 1.**
Inputs: [`BUILDOUT_PROMPT.md`](BUILDOUT_PROMPT.md), the PoC in [`../poc/`](../poc/),
the skills in [`../.claude/skills/`](../.claude/skills/), and the audit of the current
site in [`existing-site/`](existing-site/) ([AUDIT](existing-site/AUDIT.md),
[CONTENT_BRIEF](existing-site/CONTENT_BRIEF.md)).

## Goals in one paragraph

Replace telluridelifestyle.com with a site that searches like Zillow, reads like
a printed luxury brochure, and feels **seamless on a phone**. Pages appear
instantly, nothing jumps, the map and gallery respond to the thumb, and moving
from a search card to a listing feels like one continuous motion. The listings
come from our own replicated copy of the Telluride MLS. AI keeps content fresh
through pull requests a person approves. A second brokerage launches by adding
a folder and env vars.

## Architecture

```
                 ┌──────────────── Vercel ─────────────────┐
 visitor ──▶ middleware (host → tenant) ──▶ apps/web (Next.js App Router, RSC)
                 │        │                       │
                 │        │                       ├─ /api/* route handlers (search, leads, concierge)
                 │        │                       └─ server components read Postgres directly
                 │   Vercel Cron
                 │    ├─ */15  mls:sync     (incremental, per tenant)
                 │    ├─ */5   media:drain  (photo jobs, time-boxed)
                 │    ├─ 03:00 mls:reconcile (nightly full key diff)
                 │    └─ monthly agents:market-report
                 └──────────────────────────────────────────┘
        Postgres (Neon) ◀── Drizzle ──▶ packages/db        Blob storage + CDN (photo renditions)
        RESO Web API (Spark/Flexmls) ◀── packages/mls      Anthropic API ◀── packages/ai
        Map tiles (MapTiler/Stadia/PMTiles), AWS terrain tiles, routing API (ORS/OSRM)
        GitHub API ◀── agents open PRs on ai/<agent>/<date>-<slug> branches
```

### Repo layout (pnpm workspaces)

```
apps/web/                 Next.js 16 app (App Router, TypeScript strict, Tailwind 4)
packages/mls/             RESO client (ported from poc/lib/reso.js), normalize, replicate
packages/search/          parseQuery, describeFilters, Filters type, filter → SQL (ported from poc/lib/search.js)
packages/db/              Drizzle schema, migrations, PGlite/Neon client factory
packages/media/           photo ingest: download, sharp renditions, blur, storage adapter (Blob | S3 | local fs)
packages/geo/             geocode cache, privacy offset, travel times, GeoJSON layer loader
packages/compliance/      fairHousing.ts linter, public-field allowlist, IDX rules per tenant
packages/ai/              Anthropic client, concierge tools, agent runners, prompt versioning
packages/county/          CountyAdapter interface + San Miguel implementation + fixtures
packages/ui/              shared design-system components (tenant-themed via CSS variables)
tenants/jw-group/         config.ts, compliance.md, content/ (MDX), geo/ (GeoJSON), assets/
tenants/ouray-demo/       "Ouray Demo Realty": sample data only, proves multi-tenancy
agents/<name>/prompt.md   versioned prompts for each AI agent
evals/                    concierge.jsonl + per-agent eval sets
e2e/                      Playwright specs + screenshot baselines (390 px, 1440 px)
scripts/                  sync, check-mls, build-tenant-registry, crawl-redirects, lighthouse
poc/                      the original proof of concept, kept until M1's port passes the same 12 tests
docs/                     PLAN, OPEN_QUESTIONS, existing-site audit and content
```

### Multi-tenancy

- **Tenant = folder.** `tenants/<slug>/config.ts` exports a typed `TenantConfig`
  (brand, palette, fonts, areas, agents, consent text, IDX rules, map center and
  layers, tour host allowlist, CRM target, env-var prefix).
  `scripts/build-tenant-registry.ts` scans `tenants/*` at build time and writes a
  generated registry, so adding a folder never needs a code edit.
- **Routing.** Middleware resolves the host to a slug from `TENANT_DOMAINS`
  (`telluridelifestyle.com=jw-group,ouray-demo.localhost=ouray-demo`) and
  rewrites to an internal `/_t/[tenant]/…` segment. One deployment can serve many
  domains, and a single tenant can also be deployed alone with `TENANT_DEFAULT`.
  Locally, `?tenant=` or `*.localhost` switches tenants.
- **Data.** Every table has `tenant_id`, and every query goes through a
  `forTenant(id)` repository so one tenant can never read another's rows (a test
  enforces this). MLS credentials are per tenant through env-var prefixes
  (`JW_GROUP_RESO_BASE_URL`, …). If no credentials are set, that tenant uses the
  sample source.
- **Theme.** Tenant colors and fonts become CSS custom properties on `<html>`.
  Tailwind reads the variables, so no tenant's values are compiled into shared code.

### Data model (Drizzle, Postgres)

| Table | Key columns | Notes |
|---|---|---|
| `tenants` | id, slug | mirrors the folders, for foreign keys |
| `listings` | tenant_id, listing_key (PK with tenant), mls_number, originating_system, status, price, close_price, address, unit, city, zip, subdivision, area_slug, type, beds, baths, sqft, acres, year_built, remarks, lat, lng, geo_source, hoa_fee, hoa_freq, tax_annual, tax_year, list_office, list_agent, display_flags (jsonb: entire, address, avm, comments), tour_url, listed_at, closed_at, modified_at, photos_changed_at, search_tsv | normalized `Listing` type from the `reso-mls-data` skill; raw RESO names never leave `packages/mls` |
| `listing_media` | listing_id, order, kind (photo/video/tour), source_url, storage_key, width, height, dominant_color, blur_data_uri, caption, room, alt_text_mls, alt_text_ai, hash | renditions are derived from storage_key + width |
| `media_jobs` | listing_id, state, attempts, error | the queue drained by `media:drain` |
| `sync_state` | tenant_id, resource, high_water_mark, last_run_at, last_full_at, stats | the high-water mark is written only after a page commits |
| `geocode_cache` | address_hash, lat, lng, source, confidence | permanent cache; geocoding never runs in the browser |
| `travel_times` | listing_id, poi_key, mode, minutes, from_point (exact/offset), computed_at | computed at sync time |
| `pois` | tenant_id, key, kind (gondola, main-street, airport, trailhead, grocery, school), name, geom | loaded from `tenants/<slug>/geo` |
| `leads` | tenant_id, kind, name, email, phone, message, listing_id, source_page, consent_text_hash, consent_at, routed_agent, crm_status | |
| `saved_searches` | tenant_id, email, filters (jsonb), frequency, last_sent_at, unsubscribe_token | |
| `users`, `sessions` | role: principal / agent / admin | Auth.js, email magic links |
| `ai_changes` | tenant_id, agent, model, prompt_version, pr_number, branch, risk_tier, sources (jsonb), status, approver, merged_at, reverted_at | the audit log from the `ai-content-pipeline` skill |
| `approval_tokens` | change_id, user_id, token_hash, expires_at, used_at | signed one-tap approval links |
| `concierge_sessions`, `concierge_messages` | tool calls and cited listing ids are stored | used for evals and handoff |
| `county_parcels` | apn, owner, assessed_value, taxes, sales (jsonb), source, fetched_at | M6 only, agent portal |

Postgres runs as **Neon** in production and as **PGlite** (Postgres compiled to
WASM, no server) locally and in tests. That keeps "no credentials needed" true
for the database too. Geo queries use bounding-box `lat/lng` indexes plus a
point-in-polygon check in code, so PostGIS isn't needed (MLS volume is a few
thousand rows).

### Route map

| Route | Rendering | Purpose |
|---|---|---|
| `/` | static + ISR 15 min | hero, plain-English search, featured listings, neighborhood strip, team, proof (stats, press, testimonials) |
| `/search` | dynamic RSC; filters in the URL | split list and map (desktop), list/map toggle + bottom sheet (mobile) |
| `/homes/[mlsNumber]/[slug]` | ISR, revalidated on sync | listing page (the showpiece) |
| `/areas`, `/areas/[slug]` | static (MDX) + live listings | area guides; 301s from `/neighborhoods/*` |
| `/market-report`, `/market-report/[yyyy-mm]` | static (MDX from the agent) | |
| `/blog`, `/blog/[slug]` | static (MDX) | slugs kept from the old site |
| `/team`, `/team/[slug]` | static | `Person` + `RealEstateAgent` schema |
| `/sold` | ISR | closed sales, if the MLS allows it |
| `/buy`, `/sell`, `/home-value`, `/contact`, `/vip` | static | one lead-form pattern site-wide |
| `/privacy`, `/terms`, `/accessibility`, `/fair-housing` | static | |
| `/admin/changes`, `/admin/changes/[id]` | auth (principal/agent) | approval inbox, diff, approve/reject, rollback |
| `/agent`, `/agent/parcel/[apn]`, `/agent/comps` | auth (agent) | M6 portal |
| `/api/search`, `/api/listings/[id]` | edge-cacheable JSON | the same `searchListings()` used by pages, the map and the concierge |
| `/api/leads`, `/api/concierge`, `/api/approve/[token]`, `/api/cron/*` | node | cron routes check `CRON_SECRET` |
| `/sitemap.xml`, `/robots.txt`, `/og/[...]` | generated | per tenant |
| legacy paths | middleware 301 map | built from the crawl in `docs/existing-site/pages/inventory.tsv` |

### "Responsive and seamless" (what it means in code)

- **Mobile first.** Every page is designed at 390 px first. Tap targets are at
  least 44 px. The search box and the "Request a showing" button stay in the
  thumb zone.
- **Instant navigation.** Server components plus `<Link>` prefetch on viewport.
  Search filters update the URL with `router.replace` and stream results, so
  the page never reloads fully. Back and forward restore scroll and map position.
- **Continuity.** The View Transitions API morphs the card photo into the listing
  hero. Reduced motion turns it into a plain cut.
- **No layout shift.** Every image has width, height and a blur placeholder.
  Skeletons match the final layout, fonts are self-hosted with
  `size-adjust`, and the CLS budget is 0.05.
- **Touch.** The bottom sheet snaps to 3 heights with momentum. Galleries support
  swipe and pinch. Maps take two-finger pan on mobile, so the page doesn't trap
  scrolling.
- **Budget enforced in CI.** Playwright plus Lighthouse CI on mobile (Moto G Power
  emulation, 4G) for `/`, `/search` and a 40-photo listing. The build fails if
  LCP > 2.0 s, CLS > 0.05, TBT > 200 ms (the lab stand-in for INP), or first-load
  JS > 200 KB gzip.

## Milestones and acceptance checks

Every milestone ends with: `pnpm test`, `pnpm e2e`, screenshots at 390 px and
1440 px, Lighthouse, an update to this file and `OPEN_QUESTIONS.md`, and a report
of what shipped, what's stubbed and what's needed.

### M0: scaffold (half a day, starts right after approval)
- pnpm workspace, TypeScript strict, ESLint, Prettier, Vitest, Playwright, GitHub
  Actions CI (lint, typecheck, test, e2e on PGlite), `.env.example`.
- **Accept when:** CI is green on an empty app that renders the JW Group and
  Ouray demo shells on two hosts.

### M1: data foundation
- `packages/mls`: port `reso.js` to TS. Keep and extend the fake OData server
  (OAuth, nextLink, 429 + Retry-After with jitter, Media as a separate resource,
  `$expand` rejected, `$select` 400 fallback). Add HOA, tax, display-flag and
  photo-change fields.
- `packages/search`: port `parseQuery`, `describeFilters`, `filterListings`. All
  12 PoC tests are ported unchanged and must pass. Add `toSql(filters)`, plus
  bounds and polygon filters.
- Replication: `pnpm sync` (incremental by `ModificationTimestamp`, page commit
  then high-water mark) and `pnpm sync --full` (nightly key reconciliation).
  Listings that are off-market, `InternetEntireListingDisplayYN=false` or missing
  from the feed get deleted along with their media in the same run.
- Media ingest: download in MLS order, store under
  `listings/<ListingKey>/<order>-<hash>.<ext>`, AVIF/WebP at 480/828/1200/1920/2560,
  blur data URI, dominant color, size, caption and room. Storage adapters: local
  fs (dev), Vercel Blob, S3.
- Geocoding only when lat/lng are missing, with a permanent cache. The address-display flag drives the 150–300 m seeded offset.
- Sample mode: the PoC's 14 listings, expanded to about 60 (including one with
  40 photos, hidden-address cases, Closed, Withdrawn) for JW Group, plus about 20
  invented Ouray listings. Photos are generated locally as neutral artwork, never
  scraped.
- **Accept when:** `pnpm sync` fills the database from the sample source and from
  the fake RESO server in tests; a listing switched to Withdrawn (or opted out)
  disappears with its photos after one sync; all tests pass.

### M2: search and map
- Home: full-bleed hero, search box with live "Searching for …", featured
  listings, area strip, team and proof sections.
- `/search`: list plus map; mobile toggle with bottom sheet; price-pill markers,
  clustering, card↔pin hover sync, "search as I move the map", draw-an-area,
  filters in the URL, saved searches (local plus "email me matches" with consent).
- Map (lazy-loaded when it scrolls into view): MapLibre, vector basemap
  (provider from env), hillshade and 3D terrain from AWS open terrain tiles,
  satellite toggle, area boundaries, gondola and lift lines, ski runs, trailheads,
  legend, and a list alternative with a "24 homes in view" summary.
- **Accept when:** Playwright runs the same search from text, from map bounds and
  from filters, and each matches `/api/search`; the bottom sheet works at 390 px;
  the map does not load on first paint.

### M3: listing page
- Gallery per `listing-photos` (mosaic, room-grouped grid, `<dialog>` viewer with
  swipe, pinch and double-tap zoom, keys, thumbnail rail, `#photo-12` deep
  links, focus trap and return, click-to-load tours from allowed hosts).
- Location: map on the home (or a 400 m circle when the address is hidden), travel
  times to the gondola, Main Street, the airport, the nearest trailhead and the
  grocery store (walk and drive, labeled "estimate"), layer toggles.
- Facts, remarks, HOA, taxes, a mortgage estimate (inputs editable, labeled an
  estimate, no lending advice), nearby closed sales (if permitted),
  `<ListingAttribution>`.
- `RealEstateListing` JSON-LD, OG image, canonical, sitemap.
- **Accept when:** Lighthouse mobile ≥ 95 for performance, accessibility and SEO
  on the 40-photo listing; Playwright completes the gallery by keyboard only,
  with no console errors.

### M4: concierge and leads
- Chat drawer (loaded on first open). Claude uses tool calls only:
  `search_listings`, `get_listing`, `get_area_guide`, `request_showing`. Every
  fact about a listing cites its address and MLS number. It hands off to a person
  on request or when unsure. Replies pass through the fair-housing linter.
- One lead form pattern. Consent text comes from tenant config and its hash is
  stored with each lead. Routing: the listing agent if it's ours, otherwise
  round-robin or area rules from the config. A `CrmAdapter` interface with a
  signed webhook implementation and a no-op stub.
- **Accept when:** `evals/concierge.jsonl` (30 cases) passes: grounded facts only,
  no fair-housing flags, handoff where expected. Runs live with an API key, or
  from recorded fixtures in CI.

### M5: AI-run content
- Migrate the 189 legitimate blog posts (not the 3 spam posts) and the 16 area guides to MDX.
  The linter flags are fixed in reviewed PRs. Add the 301 map.
- Agents: market reporter, staleness sweeper, listing-copy helper, alt-text
  writer. Each opens a PR with sources, risk tier, model and prompt version,
  and a preview URL.
- `/admin/changes`: plain-English diff, approve/reject, one-click revert, and
  SMS/email approval links (signed, single use, expiring).
- **Accept when:** running the market reporter on sample data opens a PR that
  passes every check and appears in the inbox; approving it merges, and rollback
  reverts it.

### M6: agent portal
- `/agent` behind login: listing lookup, parcel match by APN, owner of record,
  sale history, assessed value and taxes through `CountyAdapter`, with a San
  Miguel implementation (fixtures until the data source and its terms are
  confirmed). One-click comparable-sales draft.
- **Accept when:** fixtures drive the full flow end to end; the adapter's
  contract tests pass.

### Launch checklist (after M6, or earlier for a soft launch after M3)
301 map verified against the crawl, GA4 continuity, Search Console sitemap,
removal of spam URLs (410), DNS cutover, Lighthouse baseline comparison against
the old site.

## Design direction

Editorial and quiet, like a printed brochure. Big photography, generous white
space, a **refined serif for headings** with a clean sans for UI (candidates:
a licensed serif from the client's brand, or open fonts such as *Cormorant* /
*Newsreader* with *Inter*, to be decided with the logo in hand). The palette
starts from what the brand already uses: ink `#151515`, bronze `#897451`,
champagne `#ccb091`, paper `#eeede9`. It's tuned to AA contrast and lives in
tenant config. Motion is subtle and turns off under `prefers-reduced-motion`.
The home page leads with JW Group's own story and numbers, and Forbes Global
Properties becomes a credential strip rather than half the page.

## Assumptions (change any of these by telling me)

1. **Repo:** the build goes in `mnbrog/tellurideliftstye` (public today; see
   OPEN_QUESTIONS). The PoC is kept in `poc/` until M1's port passes.
2. **Versions:** Next.js 16.x, React 19.x, Tailwind 4.x, Drizzle 0.45, MapLibre 6,
   Playwright 1.65, Vitest 5. TypeScript is pinned to the latest version Next 16
   supports (5.9.x if 7.0 isn't supported yet).
3. **MLS provider is Spark/Flexmls.** The old site's listing slugs are
   `spark_tel-<id>`. Replication is the default; live queries are not used in
   production.
4. **One deployment serves both tenants**, separated by host. Each tenant gets its
   own MLS credentials through prefixed env vars.
5. **"Under 200 KB JS"** means gzip-compressed first-load JS, measured by the
   Next build report and Lighthouse.
6. **Terrain** uses AWS open terrain tiles (no key, reachable from here). The
   basemap and satellite need a provider key in production. Without a key, dev
   uses a minimal style built from our GeoJSON layers.
7. **Travel times** are computed at sync time with OpenRouteService (key needed).
   Without a key they're shown as "about N min" from road-network fixtures for the
   sample listings, and every time is labeled an estimate.
8. **Auth:** Auth.js with email magic links; roles live in our database.
9. **AI PRs** are opened through the GitHub REST API with a fine-grained token or
   a GitHub App. Locally and in tests, a `LocalChangeProposer` writes a branch and
   a DB row, so the flow works without GitHub.
10. **Claude model** for the concierge and agents comes from env (`ANTHROPIC_MODEL`),
    defaulting to the current Sonnet model.
11. **Content migration:** their blog and area text is theirs to reuse. Listing
    photos are never copied from the old site; they come from the MLS feed.
    Headshots and brand photos come from the client.
12. **Fair housing:** neighborhood demographics, crime and school ratings are not
    shown, per the `idx-compliance` skill.
