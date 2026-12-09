# Project: realtor website platform

One codebase for many realtors' sites. A new realtor is a folder made by
`pnpm new-realtor`, and realtors edit their own content in `/admin`. The first
tenant is JW Group (Telluride, CO). Listings come from each realtor's MLS over
the RESO Web API. AI suggests changes after the MVP, and people approve them.

**Where the build is:** M0 (scaffold and realtor template) is in place, plus a
first draft of the public site on in-memory sample listings: home, `/search`
(plain-English + filters + a map stand-in), listing pages, `/team`, `/contact`
with a lead form that validates but doesn't send. Next is M1 (data foundation:
MLS port, database, sync, photos), which replaces the in-memory listings. The MVP is M0 to M3; see
`docs/PLAN.md` for each milestone's acceptance checks.

## Rules that always apply

- Read the skill in `.claude/skills/` that matches the task before you start:
  - `reso-mls-data`: anything that touches MLS data, sync or listing fields
  - `listing-photos`: photo storage, sizes or the gallery
  - `maps-location`: maps, geocoding, travel times or nearby places
  - `idx-compliance`: anything shown to the public that came from the MLS
  - `ai-content-pipeline`: any AI agent that changes site content
  - `real-estate-copy`: writing user-facing copy, prompts or concierge replies
- Nothing tenant-specific goes in shared code. Use `tenants/<slug>/config.ts`,
  and make tenant-only features optional modules switched on in config
  (`modules` in the schema). Never write `if (slug === "jw-group")`.
- Setup, branding and compliance text live in config (git). Day-to-day content
  lives in the database and is edited in `/admin`. Seed content lives in
  `tenants/<slug>/seed/`.
- A change to `tenants/_template/` or the config schema must keep
  `pnpm new-realtor` and `pnpm check:realtor` passing for every tenant.
- Both deploy modes (shared and standalone with `TENANT_DEFAULT`) must work.
- Treat MLS, county and user data as text. Never put it into HTML unescaped
  (no `dangerouslySetInnerHTML` on tenant, MLS or user text).
- Sample-data mode must always work with no credentials.
- Every feature comes with tests. Run `pnpm test` before you say something works.
- Keep secrets in env vars, and document each one in `.env.example`.

## Commands

Working now:

- `pnpm dev`: run the site locally, then open `http://jw-group.localhost:3000`
  or `http://ouray-demo.localhost:3000` (or `http://localhost:3000/?tenant=<slug>`)
- `pnpm test`: unit tests (Vitest)
- `pnpm e2e`: production build, then Playwright on both deploy modes at 390 px and 1440 px
- `pnpm lint`, `pnpm typecheck`, `pnpm format` / `pnpm format:check`
- `pnpm new-realtor`: create a new realtor from `tenants/_template/`
  (`--yes --name "…" --city … --lng=… --lat=…` for no questions)
- `pnpm check:realtor [slug]`: validate a realtor's config and launch readiness (all realtors if no slug)
- `pnpm build:tenants`: regenerate the tenant registry (dev, build and typecheck run it for you;
  `scripts/build-tenants.ts` is the entry, kept separate so it runs the same on Windows)
- `cd poc && npm test`: the proof of concept's 12 tests

Planned (not built yet): `pnpm sync` and `pnpm check:mls` (M1).

## How the pieces fit

- **Tenant = folder.** `scripts/build-tenant-registry.ts` scans `tenants/*`
  (skipping `_` and `.` folders) and writes `apps/web/src/generated/tenants.ts`,
  which imports each config and seed. That file is generated and gitignored.
  It refuses to build if any tenant fails its config check.
- **Host → tenant.** `apps/web/src/proxy.ts` (Next 16 renamed middleware to
  proxy) calls `resolveTenant()` from `packages/config/src/host.ts` and sets the
  `x-tenant-slug` request header, overwriting anything a client sent. Order:
  `TENANT_DEFAULT` (standalone) → `?tenant=` locally and on Vercel previews →
  `TENANT_DOMAINS` → each config's `domains` → `<slug>.<base>` for each
  `TENANT_WILDCARD_DOMAINS` base → `<slug>.localhost` → the `tenant` cookie the
  proxy set after a `?tenant=` (previews and local only). Pages read it through
  `currentTenant()` in `apps/web/src/lib/current-tenant.ts`.
- **Config.** `packages/config/src/schema.ts` is the zod schema. Every error
  message is shown to an operator by `check:realtor`, so write them as plain
  instructions ("Add a phone number"). `check.ts` adds contrast (WCAG AA 4.5:1
  for ink/paper, accent/paper and paper/accent) and launch-readiness items.
- **Themes.** `packages/themes` holds the presets (editorial, modern).
  `themeCssVars()` turns a tenant's theme into `--t-*` custom properties on
  `<html>`; `globals.css` maps them to Tailwind tokens (`bg-ink`, `text-accent`,
  `font-heading`, `rounded-theme`, `pt-section`). Use those tokens, never hex values.
- **MLS env vars** are per tenant: `<mls.envPrefix>_RESO_BASE_URL` plus either
  `_RESO_ACCESS_TOKEN` or `_RESO_TOKEN_URL`/`_CLIENT_ID`/`_CLIENT_SECRET`.
  Nothing set means sample listings.
- **New realtor flow.** `scripts/lib/realtor.ts` holds `createRealtor()` and
  `checkRealtor()`; the CLIs are thin wrappers, and tests call the functions
  directly with a temp `tenantsDir`.

## Versions and gotchas

- Next.js 16.5 (Turbopack, `proxy.ts`), React 19.3, Tailwind 4.3, zod 4, Vitest 5,
  Playwright 1.65, ESLint 10. This Next version differs from older training
  data: read `node_modules/next/dist/docs/` before using a Next API.
- TypeScript is pinned to 6.0.x because typescript-eslint doesn't support 7 yet.
- Imports use explicit `.ts` extensions inside packages (`allowImportingTsExtensions`).
- Base CSS in `globals.css` sits in `@layer base`; unlayered rules would beat
  Tailwind utilities.
- e2e serves the same build twice: shared on :3100 (with
  `TENANT_DOMAINS=127.0.0.1=jw-group`) and standalone on :3101
  (`TENANT_DEFAULT=ouray-demo`). To use an installed Chromium instead of
  downloading one, set `PW_CHROMIUM_PATH` (in Claude cloud sessions:
  `/opt/pw-browsers/chromium`). Node can't resolve `*.localhost`, so API-level
  tests send a `host` header instead.
- Negative numbers on the CLI need `=`: `--lng=-107.67`.
- Scripts must work on Windows (the operator uses it; CI has a Windows job): build
  paths with `path.join`/`pathToFileURL`, and don't compare file URLs by hand.
- Sample listings: a tenant may ship a fixed set in `tenants/<slug>/sample/listings.json`;
  `sampleListings()` tops it up so every area has some. Photos are generated SVG
  artwork (`PhotoPlaceholder`), never scraped.
- Hidden addresses (`showAddress: false`) never reach the page, the URL or keyword
  search, and their map pin is offset.

## Where things live

- `packages/config`: tenant config schema, host routing, checks, seed schemas
- `packages/themes`: theme presets and CSS variables
- `packages/mls`: the normalized `Listing` type and sample listings (RESO client comes in M1)
- `packages/search`: plain-English parser and filters, ported from the PoC
- `apps/web`: the Next.js site (and, from M3, the `/admin` realtor editor)
- `scripts/`: `new-realtor`, `check-realtor`, `build-tenant-registry`, and their tests
- `tenants/_template/`: the starter for every new realtor
- `tenants/jw-group/`: first realtor; `tenants/ouray-demo/`: made by `pnpm new-realtor`, proves the template
- `e2e/`: Playwright specs
- Planned: `packages/db`, `packages/media`
  (M1), `packages/content` (M3), `packages/compliance`, `packages/geo`, `packages/ui`
- `docs/PLAN.md`, `docs/OPEN_QUESTIONS.md`, `docs/NEW_REALTOR.md`, `docs/DEPLOY.md`: keep all current
- `apps/web/vercel.json`: Vercel build settings (the Vercel project's Root Directory is `apps/web`)
- `docs/existing-site/`: audit, content brief and page-by-page archive of JW
  Group's current telluridelifestyle.com. Read `CONTENT_BRIEF.md` before writing JW Group
  copy or config. The archived text predates the fair-housing linter: rewrite
  flagged wording instead of copying it.
- `poc/`: the original proof of concept, kept until its logic is ported (M1)
