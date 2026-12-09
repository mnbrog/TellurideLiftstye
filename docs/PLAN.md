# Build plan: a website platform for realtors

Status: **M0 built** (see the M0 section for what shipped and what's deferred);
M1 is next. The MVP is milestones M0 to M3.
Inputs: [`BUILDOUT_PROMPT.md`](BUILDOUT_PROMPT.md), the PoC in [`../poc/`](../poc/),
the skills in [`../.claude/skills/`](../.claude/skills/), and, for the first
realtor, the audit of the current JW Group site in [`existing-site/`](existing-site/)
([AUDIT](existing-site/AUDIT.md), [CONTENT_BRIEF](existing-site/CONTENT_BRIEF.md)).

## Goals in one paragraph

One codebase that gives any realtor or team a site that searches like Zillow,
reads like a printed brochure, and feels **seamless on a phone**. Two things
matter most. First, **a new realtor can be set up in under an hour**: run one
command, answer a few questions, add MLS credentials and a domain, and the site
is live. Second, **realtors run their own site without help**: they log in from
a phone, edit their bio, team, pages and featured listings in plain forms, and
approve AI suggestions with one tap. Listings come from each realtor's own
replicated MLS feed. **JW Group (Telluride, CO) is the first realtor** and
replaces telluridelifestyle.com. Everything specific to them lives in their
tenant folder, never in shared code.

## Who uses it

| Person | What they do | Where |
|---|---|---|
| **Platform operator** (Michael) | creates a realtor, sets brand, MLS, domain and deploy mode, ships platform updates | `pnpm new-realtor`, `tenants/<slug>/`, env vars |
| **Realtor or team** (owner, editors, agents) | edits content, picks featured listings, answers leads, approves AI suggestions | `/admin` on their own domain, phone first |
| **Visitor** | searches, views listings, asks for showings | the public site |

## Architecture

```
                 ┌──────────────── Vercel ─────────────────┐
 visitor ──▶ middleware (host → tenant) ──▶ apps/web (Next.js App Router, RSC)
 realtor ──▶ same app, /admin (magic-link login, scoped to their tenant)
                 │        │                       │
                 │        │                       ├─ /api/* route handlers (search, leads, admin, concierge)
                 │        │                       └─ server components read Postgres directly
                 │   Vercel Cron (loops over the tenants this deployment serves)
                 │    ├─ */15  mls:sync     (incremental, per tenant)
                 │    ├─ */5   media:drain  (photo jobs, time-boxed)
                 │    ├─ 03:00 mls:reconcile (nightly full key diff)
                 │    └─ monthly agents:market-report (post-MVP)
                 └──────────────────────────────────────────┘
        Postgres (Neon) ◀── Drizzle ──▶ packages/db        Blob storage + CDN (photos, realtor uploads)
        RESO Web API (per-realtor feed) ◀── packages/mls    Anthropic API ◀── packages/ai (post-MVP)
        Map tiles (MapTiler/Stadia/PMTiles), terrain tiles, routing API (post-MVP)
```

### Repo layout (pnpm workspaces)

```
apps/web/                 Next.js 16 app (App Router, TypeScript strict, Tailwind 4): public site + /admin
packages/config/          TenantConfig schema (zod), defaults, loader, validation messages in plain English
packages/themes/          theme presets (editorial, modern, mountain): tokens, fonts, layout options
packages/mls/             RESO client (ported from poc/lib/reso.js), normalize, replicate
packages/search/          parseQuery, describeFilters, Filters type, filter → SQL (ported from poc/lib/search.js)
packages/db/              Drizzle schema, migrations, PGlite/Neon client factory
packages/content/         content blocks, drafts, publish, version history, seed import
packages/media/           photo ingest: download, sharp renditions, blur, storage adapter (Blob | S3 | local fs)
packages/geo/             geocode cache, privacy offset, GeoJSON layer loader (travel times post-MVP)
packages/compliance/      fairHousing.ts linter, public-field allowlist, IDX rules per tenant
packages/ui/              shared design-system components (themed via CSS variables)
packages/ai/              post-MVP: Anthropic client, concierge tools, agent runners, prompt versioning
packages/county/          post-MVP: CountyAdapter interface; one implementation per county a realtor needs
tenants/_template/        the starter every new realtor is copied from (config, seed content, placeholder art)
tenants/jw-group/         first realtor: config.ts, compliance.md, seed/, geo/, assets/, redirects.tsv
tenants/ouray-demo/       "Ouray Demo Realty": made with `pnpm new-realtor`, sample data only, proves the template
scripts/                  new-realtor, check-realtor, sync, check-mls, build-tenant-registry, lighthouse
e2e/                      Playwright specs + screenshot baselines (390 px, 1440 px), run against every tenant
poc/                      the original proof of concept, kept until M1's port passes the same 12 tests
docs/                     PLAN, OPEN_QUESTIONS, NEW_REALTOR (setup guide), existing-site audit for JW Group
```

## Setting up a new realtor

This is the core of the platform, so it gets its own command, its own checks
and its own test.

### What lives where

| Kind | Examples | Stored in | Changed by |
|---|---|---|---|
| **Setup and identity** | name, brokerage, license line, domain, theme preset, colors, fonts, logo, MLS feed and IDX rules, areas, consent text, lead routing, map center | `tenants/<slug>/config.ts` + env vars (in git) | operator |
| **Day-to-day content** | bio, team, testimonials, home page sections, custom pages, featured listings, area guides, blog posts, photos | Postgres (`content_*` tables) + blob storage | realtor in `/admin` |
| **Starting content** | the first version of the above | `tenants/<slug>/seed/` (Markdown + JSON), imported once | operator |

Compliance text (IDX disclaimer, fair-housing statement, consent wording) stays
in config, where only the operator can change it, because it's legal text.

### `pnpm new-realtor`

1. Asks in plain questions: business name, brokerage, main phone and email,
   city/region and service areas, theme preset, two brand colors, logo file,
   which MLS, and the domain. Every answer has a default, so pressing Enter
   all the way through still gives a working site.
2. Copies `tenants/_template/` to `tenants/<slug>/` and fills in `config.ts`.
3. Writes the needed env var names (for example `OURAY_DEMO_RESO_BASE_URL`) to
   `.env.example` and prints which ones are still empty.
4. Runs `pnpm check:realtor <slug>`, then starts the site on sample listings at
   `<slug>.localhost`.

`pnpm check:realtor <slug>` validates the config with readable messages
("Add a phone number", "The IDX disclaimer is empty"), checks contrast on the
chosen colors, checks MLS credentials and field coverage if they're set, and
lists what's left before launch. CI runs it for every tenant.

`docs/NEW_REALTOR.md` is the one-page checklist: run the command, collect the
realtor's assets, request their MLS feed, set env vars, pick the deploy mode,
point DNS, invite the realtor to `/admin`.

### Two deploy modes, one codebase

- **Shared:** one deployment serves many realtors. Middleware maps the host to a
  tenant from `TENANT_DOMAINS` (`telluridelifestyle.com=jw-group,…`), each
  config's `domains`, or a wildcard platform domain (`<slug>.<base>` via
  `TENANT_WILDCARD_DOMAINS`). Vercel setup is in [DEPLOY.md](DEPLOY.md). Cheapest to
  run, and every update reaches everyone at once.
- **Standalone:** a realtor gets their own Vercel project and database, built
  from the same repo with `TENANT_DEFAULT=<slug>`. Their data is fully separate,
  and the hosting can be in their own account. Updates still come from `main`,
  so nothing is forked and no fix has to be copied by hand.

Both modes run the same build and the same tests. Moving a realtor from shared
to standalone is an export/import of their tenant rows (`pnpm tenant:export`,
`pnpm tenant:import`), planned for after the MVP.

### Multi-tenancy rules

- **Tenant = folder.** `scripts/build-tenant-registry.ts` scans `tenants/*`
  (skipping `_template`) at build time, so adding a realtor never needs a code edit.
  Locally, `?tenant=` or `*.localhost` switches tenants.
- **Data.** Every table has `tenant_id`, and every query goes through a
  `forTenant(id)` repository so one tenant can never read another's rows (a test
  enforces this). Admin sessions are tied to one tenant. MLS credentials are per
  tenant through env-var prefixes. If none are set, that tenant uses the sample source.
- **Theme.** A preset sets layout and type; tenant colors and fonts override its
  tokens as CSS custom properties on `<html>`. No tenant's values are compiled
  into shared code.
- **Tenant-specific features** (Telluride's gondola times, San Miguel County
  records) are optional modules switched on in config, never `if (tenant ===
  'jw-group')`.

## The realtor editor (`/admin`)

Built for a busy agent on a phone, not for a developer.

- **Login:** email magic link. Roles: owner (everything, invites people),
  editor (content), agent (own profile, own leads).
- **Sections:** Profile, Team, Home page, Pages, Featured listings, Areas,
  Blog, Testimonials, Leads, Suggested changes (post-MVP AI), Settings (phone,
  email, lead routing, social links).
- **Editing:** forms and a small set of blocks (hero, text, photo, listing strip,
  testimonials, contact, FAQ) instead of a free-form page builder, so every page
  stays on brand and fast. Rich text is limited to headings, bold, links and lists.
- **Safe by default:** autosaved drafts, a live preview on phone and desktop
  sizes, Publish, and a version history with one-tap undo. The fair-housing
  linter runs as they type and explains any flag in plain words with a suggested
  rewrite.
- **Listings:** realtors don't edit MLS data. They can feature listings, hide
  their own from the home page, and add a short "agent's note" that is labeled
  as theirs.
- **Photos:** uploads are resized and stored like listing photos, with alt text
  required (AI drafts it after the MVP).
- **Leads:** a simple list with status, and a link to the CRM if one is set.

## Data model (Drizzle, Postgres)

| Table | Key columns | Notes |
|---|---|---|
| `tenants` | id, slug, deploy_mode | mirrors the folders, for foreign keys |
| `listings` | tenant_id, listing_key (PK with tenant), mls_number, originating_system, status, price, close_price, address, unit, city, zip, subdivision, area_slug, type, beds, baths, sqft, acres, year_built, remarks, lat, lng, geo_source, hoa_fee, hoa_freq, tax_annual, tax_year, list_office, list_agent, display_flags (jsonb: entire, address, avm, comments), tour_url, listed_at, closed_at, modified_at, photos_changed_at, search_tsv | normalized `Listing` type from the `reso-mls-data` skill; raw RESO names never leave `packages/mls` |
| `listing_media` | listing_id, order, kind (photo/video/tour), source_url, storage_key, width, height, dominant_color, blur_data_uri, caption, room, alt_text_mls, alt_text_ai, hash | renditions are derived from storage_key + width |
| `media_jobs` | listing_id, state, attempts, error | the queue drained by `media:drain` |
| `sync_state` | tenant_id, resource, high_water_mark, last_run_at, last_full_at, stats | the high-water mark is written only after a page commits |
| `content_entries` | tenant_id, kind (page, person, area, post, testimonial, settings), slug, published_version_id, draft (jsonb), updated_by | what realtors edit |
| `content_versions` | entry_id, version, data (jsonb), author (user or agent), source (`admin`, `seed`, `ai`), created_at | history and undo |
| `assets` | tenant_id, storage_key, width, height, alt_text, blur_data_uri, uploaded_by | realtor uploads |
| `featured_listings` | tenant_id, listing_key, order, agent_note | |
| `geocode_cache` | address_hash, lat, lng, source, confidence | permanent cache; geocoding never runs in the browser |
| `pois` | tenant_id, key, kind, name, geom | loaded from `tenants/<slug>/geo` when that realtor uses it |
| `leads` | tenant_id, kind, name, email, phone, message, listing_id, source_page, consent_text_hash, consent_at, routed_agent, status, crm_status | |
| `saved_searches` | tenant_id, email, filters (jsonb), frequency, last_sent_at, unsubscribe_token | |
| `users`, `memberships`, `sessions` | membership: user, tenant, role (owner/editor/agent) | Auth.js, email magic links |
| `ai_changes`, `approval_tokens` | post-MVP | audit log from the `ai-content-pipeline` skill |
| `concierge_sessions`, `concierge_messages`, `travel_times`, `county_parcels` | post-MVP | |

Postgres runs as **Neon** in production and as **PGlite** (Postgres compiled to
WASM, no server) locally and in tests. That keeps "no credentials needed" true
for the database too. Geo queries use bounding-box `lat/lng` indexes plus a
point-in-polygon check in code, so PostGIS isn't needed.

## Route map

Every route exists for every tenant. Content comes from that tenant's config and content tables.

| Route | Rendering | Purpose |
|---|---|---|
| `/` | static + ISR 15 min, revalidated on publish | hero, plain-English search, featured listings, areas, team, proof |
| `/search` | dynamic RSC; filters in the URL | split list and map (desktop), list/map toggle + bottom sheet (mobile) |
| `/homes/[mlsNumber]/[slug]` | ISR, revalidated on sync | listing page (the showpiece) |
| `/areas`, `/areas/[slug]` | static + live listings | area guides |
| `/blog`, `/blog/[slug]` | static, revalidated on publish | |
| `/team`, `/team/[slug]` | static | `Person` + `RealEstateAgent` schema |
| `/[page]` | static, revalidated on publish | realtor-made pages (buy, sell, home value, contact, and any they add) |
| `/sold` | ISR | closed sales, if that realtor's MLS allows it |
| `/privacy`, `/terms`, `/accessibility`, `/fair-housing` | static | text from config |
| `/admin/*` | auth (tenant member) | the realtor editor |
| `/api/search`, `/api/listings/[id]` | edge-cacheable JSON | the same `searchListings()` used by pages and the map |
| `/api/leads`, `/api/admin/*`, `/api/cron/*` | node | cron routes check `CRON_SECRET` |
| `/sitemap.xml`, `/robots.txt`, `/og/[...]` | generated | per tenant |
| legacy paths | middleware 301 map | per tenant from `tenants/<slug>/redirects.tsv` (JW Group's comes from the crawl in `docs/existing-site/pages/inventory.tsv`) |
| `/market-report/*`, `/api/concierge`, `/api/approve/[token]`, `/agent/*` | | post-MVP |

### "Responsive and seamless" (what it means in code)

- **Mobile first.** Every page, including `/admin`, is designed at 390 px first.
  Tap targets are at least 44 px. The search box and the "Request a showing"
  button stay in the thumb zone.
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
- **Budget enforced in CI, for every theme preset.** Playwright plus Lighthouse
  CI on mobile (Moto G Power emulation, 4G) for `/`, `/search` and a 40-photo
  listing. The build fails if LCP > 2.0 s, CLS > 0.05, TBT > 200 ms (the lab
  stand-in for INP), or first-load JS > 200 KB gzip.

## Milestones and acceptance checks

Every milestone ends with: `pnpm test`, `pnpm e2e` against every tenant,
screenshots at 390 px and 1440 px, Lighthouse, an update to this file and
`OPEN_QUESTIONS.md`, and a report of what shipped, what's stubbed and what's needed.

### MVP

#### M0: scaffold and the realtor template
- pnpm workspace, TypeScript strict, ESLint, Prettier, Vitest, Playwright, GitHub
  Actions CI (lint, typecheck, test, e2e on PGlite), `.env.example`.
- `packages/config` with the `TenantConfig` schema and defaults; `packages/themes`
  with the first two presets (editorial, modern).
- `tenants/_template/`, `pnpm new-realtor`, `pnpm check:realtor`, the tenant
  registry, host routing for both deploy modes.
- `tenants/jw-group/` filled in from `CONTENT_BRIEF.md`; `tenants/ouray-demo/`
  created by running `pnpm new-realtor` with defaults.
- **Accept when:** CI is green on an app that renders JW Group and Ouray Demo
  shells on two hosts and in standalone mode; a test runs `new-realtor`
  non-interactively, then `check:realtor`, then renders the new tenant's home page.

**M0 status (Dec 2026): done, with these differences.**
- Shipped: pnpm workspace, TypeScript strict, ESLint 10, Prettier, Vitest,
  Playwright, CI; `packages/config` (schema, host routing, checks) and
  `packages/themes` (editorial, modern); `tenants/_template`, `pnpm new-realtor`,
  `pnpm check:realtor`, the generated tenant registry, `proxy.ts` host routing;
  `tenants/jw-group` and `tenants/ouray-demo` (made with `new-realtor`). The shell
  renders a home page (hero, intro, areas, team, contact) and a footer with the
  IDX disclaimer and fair-housing statement.
- Deferred to M1: PGlite and the database (nothing in M0 needs data yet), live
  MLS credential and field-coverage checks in `check:realtor`.
- Deferred to M2: Lighthouse CI, screenshot baselines (e2e saves screenshots
  but doesn't compare them yet), per-realtor favicons.
- Changed: the team list is seed content (`seed/team.json`), not config, to
  match "day-to-day content lives in the database". JW Group's accent is
  `#735f40`, a darker bronze, because the brand's `#897451` is 3.8:1 on paper
  and fails AA.
- Versions: TypeScript is 6.0.x (typescript-eslint doesn't support 7 yet).

**Design pass (Dec 2026), started ahead of M2's home page.**
- Fonts are self-hosted: Newsreader and Inter variable woff2 files (OFL) in
  `apps/web/src/fonts/`, loaded with `next/font/local` (size-adjusted fallbacks,
  no layout shift). Presets reach them through `--font-newsreader` and `--font-inter`.
- The home page has its full section order from seed content: hero, stats and
  credentials, intro, "How we work", areas, team, testimonials, contact. Each
  section after the hero is left out when its seed list is empty.
  `homeSeedSchema` gained `stats`, `credentials`, `services` and `testimonials`;
  `teamSeedSchema` gained `phone` and `bio`.
- Artwork: until licensed photography arrives (OPEN_QUESTIONS #15), heroes use
  layered ridgelines drawn from the tenant's slug (`apps/web/src/lib/ridges.ts`)
  in theme colors, so each realtor gets its own skyline without per-tenant code.
  Team cards show monograms until headshots arrive.
- Theme tokens added: `sunken`, `accent-on-ink`, heading tracking, card style.
  `check:realtor` now also checks contrast for the colors the theme derives
  (secondary text, shaded bands, labels and small text on dark bands).
- Logos: `logo` in config takes `src` (header), `onDark` (footer) and `lockup`
  (home page, in place of the credentials line), all files in the tenant's
  `assets/`. The registry imports them statically and `check:realtor` checks
  that each file exists. JW Group's come from their white PNG lockup.
- The header links to sections on the page only, until `/search`, `/areas` and
  `/team` exist. The search box and featured listings still arrive with M2.

#### M1: data foundation
- `packages/mls`: port `reso.js` to TS. Keep and extend the fake OData server
  (OAuth, nextLink, 429 + Retry-After with jitter, Media as a separate resource,
  `$expand` rejected, `$select` 400 fallback). Add HOA, tax, display-flag and
  photo-change fields. Field mapping differences between MLSs live in config.
- `packages/search`: port `parseQuery`, `describeFilters`, `filterListings`. All
  12 PoC tests are ported unchanged and must pass. Area names come from tenant
  config, not code. Add `toSql(filters)`, plus bounds and polygon filters.
- Replication: `pnpm sync [--tenant <slug>]` (incremental by
  `ModificationTimestamp`, page commit then high-water mark) and `--full`
  (nightly key reconciliation). Listings that are off-market,
  `InternetEntireListingDisplayYN=false` or missing from the feed get deleted
  along with their media in the same run.
- Media ingest: download in MLS order, store under
  `<tenant>/listings/<ListingKey>/<order>-<hash>.<ext>`, AVIF/WebP at
  480/828/1200/1920/2560, blur data URI, dominant color, size, caption and room.
  Storage adapters: local fs (dev), Vercel Blob, S3.
- Geocoding only when lat/lng are missing, with a permanent cache. The
  address-display flag drives the 150–300 m seeded offset.
- Sample mode: a generator that makes believable listings for any tenant's
  areas, plus JW Group's fixed set (the PoC's 14, expanded to about 60, including
  one with 40 photos, hidden-address cases, Closed, Withdrawn). Photos are
  generated locally as neutral artwork, never scraped.
- **Accept when:** `pnpm sync` fills the database for every tenant from the
  sample source and from the fake RESO server in tests; a listing switched to
  Withdrawn (or opted out) disappears with its photos after one sync.

#### M2: search, map and listing page
- Home: hero, search box with live "Searching for …", featured listings, area
  strip, team and proof sections, all from content tables with seed data.
- `/search`: list plus map; mobile toggle with bottom sheet; price-pill markers,
  clustering, card↔pin hover sync, "search as I move the map", filters in the
  URL, saved searches in the browser.
- Map (lazy-loaded): MapLibre, vector basemap (provider from env), satellite
  toggle, area boundaries and optional tenant layers from `tenants/<slug>/geo`,
  legend, and a list alternative with a "24 homes in view" summary.
- Listing page: gallery per `listing-photos` (mosaic, room-grouped grid,
  `<dialog>` viewer with swipe, pinch and zoom, keys, `#photo-12` deep links,
  focus trap, click-to-load tours from allowed hosts); location map (or a 400 m
  circle when the address is hidden); facts, remarks, HOA, taxes, a mortgage
  estimate (labeled an estimate); `<ListingAttribution>`; `RealEstateListing`
  JSON-LD, OG image, canonical, sitemap.
- **Accept when:** Playwright runs the same search from text, map bounds and
  filters, and each matches `/api/search`; the bottom sheet works at 390 px; the
  map does not load on first paint; Lighthouse mobile ≥ 95 for performance,
  accessibility and SEO on the 40-photo listing for both themes; the gallery
  works by keyboard only, with no console errors.

#### M3: realtor editor, leads and first launch
- `/admin` as described above: login, roles, invites, Profile, Team, Home page,
  Pages, Featured listings, Areas, Blog, Testimonials, Settings, drafts,
  preview, publish, version history, live fair-housing hints.
- Seed import from `tenants/<slug>/seed/`. For JW Group: team, areas, key pages
  and the 16 area guides from the existing-site archive, with linter flags rewritten.
- One lead-form pattern (showing request, contact, home value). Consent text
  from config with its hash stored on each lead. Routing: the listing agent if
  it's ours, otherwise round-robin or area rules from config. Email notification
  plus a `CrmAdapter` with a signed-webhook implementation and a no-op stub.
- Launch checklist for JW Group: 301 map verified against the crawl, GA4
  continuity, Search Console sitemap, spam URLs answered with 410, DNS cutover,
  Lighthouse compared with the old site.
- **Accept when:** a Playwright test logs in as a realtor on a phone viewport,
  edits the bio, adds a page, features a listing, publishes, sees it live, and
  undoes it; another tenant's admin can't see any of it; a lead reaches the
  right agent's inbox; JW Group passes `check:realtor` with live MLS
  credentials (or with sample data and a clear list of what's missing).

**The MVP is done when** JW Group is live, and a second realtor can be set up
from `docs/NEW_REALTOR.md` in under an hour on sample data.

### After the MVP

- **M4: AI concierge.** Chat drawer with tool calls only (`search_listings`,
  `get_listing`, `get_area_guide`, `request_showing`), citing address and MLS
  number for every fact, handing off to a person on request or when unsure,
  linted for fair housing. Accept on `evals/concierge.jsonl` (30 cases), live or
  from recorded fixtures.
- **M5: AI-run content.** Market reporter, staleness sweeper, listing-copy
  helper, alt-text writer. Their drafts land in the realtor's "Suggested
  changes" inbox as content versions with sources, risk tier, model and prompt
  version; approve, reject and undo work the same as a realtor's own edits, plus
  signed one-tap SMS/email links. JW Group's 189 legitimate blog posts are
  migrated here.
- **M6: location extras.** 3D terrain, travel times to tenant-defined places
  (for JW Group: the gondola, Main Street, the airport, trailheads, groceries),
  ski runs and lifts, draw-an-area search, "email me matches" alerts.
- **M7: agent portal and county records.** `/agent` behind login: parcel match
  by APN, owner of record, sale history, assessed value and taxes through a
  `CountyAdapter` (San Miguel first, on fixtures until its terms are confirmed),
  one-click comparable-sales draft.
- **Platform operations:** tenant export/import between deploy modes, more theme
  presets, an operator dashboard listing every realtor's sync health and launch status.

## Design direction

Each realtor picks a **theme preset** and brings their colors, logo and fonts.
Presets share the same components and performance budget; they differ in type,
spacing, hero style and card style. All color pairs are checked for AA contrast
by `check:realtor`. Motion is subtle and turns off under `prefers-reduced-motion`.

**JW Group** uses the editorial preset: big photography, generous white space,
a refined serif for headings with a clean sans for UI (a licensed brand serif
if they have one, otherwise *Cormorant* or *Newsreader* with *Inter*). Their
palette starts from what the brand already uses: ink `#151515`, bronze
`#897451`, champagne `#ccb091`, paper `#eeede9`, tuned to AA. Their home page
leads with JW Group's own story and numbers, and Forbes Global Properties
becomes a credential strip rather than half the page.

## Assumptions (change any of these by telling me)

1. **Repo:** the build goes in `mnbrog/tellurideliftstye`. The PoC is kept in
   `poc/` until M1's port passes.
2. **Versions:** Next.js 16.x, React 19.x, Tailwind 4.x, Drizzle 0.45, MapLibre 6,
   Playwright 1.65, Vitest 5. TypeScript is pinned to the latest version Next 16
   supports (5.9.x if 7.0 isn't supported yet).
3. **Each realtor has their own MLS feed and IDX agreement.** JW Group's MLS is
   Spark/Flexmls (the old site's slugs are `spark_tel-<id>`). Replication is the
   default; live queries are not used in production.
4. **Deploy modes:** shared by default; any realtor can be deployed standalone
   from the same repo. No per-realtor forks.
5. **Realtor content lives in the database,** with seed files in git. Setup,
   branding and compliance text live in config files in git.
6. **No self-serve signup or billing in the MVP.** The operator creates each
   realtor; billing can come later.
7. **"Under 200 KB JS"** means gzip-compressed first-load JS, measured by the
   Next build report and Lighthouse.
8. **Maps:** the basemap and satellite need a provider key in production.
   Without a key, dev uses a minimal style built from the tenant's GeoJSON layers.
9. **Auth:** Auth.js with email magic links; roles and tenant membership live in our database.
10. **Claude model** for post-MVP features comes from env (`ANTHROPIC_MODEL`),
    defaulting to the current Sonnet model.
11. **Content migration (JW Group):** their blog and area text is theirs to
    reuse. Listing photos are never copied from the old site; they come from the
    MLS feed. Headshots and brand photos come from the client.
12. **Fair housing:** neighborhood demographics, crime and school ratings are not
    shown, per the `idx-compliance` skill, for every tenant.
