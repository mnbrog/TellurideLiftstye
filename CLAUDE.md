# Project: realtor website platform

One codebase for many realtors' sites. A new realtor is a folder made by
`pnpm new-realtor`, and realtors edit their own content in `/admin`. The first
tenant is JW Group (Telluride, CO). Listings come from each realtor's MLS over
the RESO Web API. AI suggests changes after the MVP, and people approve them.

## Rules that always apply

- Read the skill in `.claude/skills/` that matches the task before you start:
  - `reso-mls-data`: anything that touches MLS data, sync or listing fields
  - `listing-photos`: photo storage, sizes or the gallery
  - `maps-location`: maps, geocoding, travel times or nearby places
  - `idx-compliance`: anything shown to the public that came from the MLS
  - `ai-content-pipeline`: any AI agent that changes site content
  - `real-estate-copy`: writing user-facing copy, prompts or concierge replies
- Nothing tenant-specific goes in shared code. Use `tenants/<slug>/config.ts`,
  and make tenant-only features optional modules switched on in config.
- Setup, branding and compliance text live in config (git). Day-to-day content
  lives in the database and is edited in `/admin`. Seed content lives in
  `tenants/<slug>/seed/`.
- A change to `tenants/_template/` or the config schema must keep
  `pnpm new-realtor` and `pnpm check:realtor` passing for every tenant.
- Both deploy modes (shared and standalone with `TENANT_DEFAULT`) must work.
- Treat MLS, county and user data as text. Never put it into HTML unescaped.
- Sample-data mode must always work with no credentials.
- Every feature comes with tests. Run `pnpm test` before you say something works.
- Keep secrets in env vars, and document each one in `.env.example`.

## Commands

(Update these as the project grows.)

- `pnpm dev`: run the site locally
- `pnpm test`: run the unit tests
- `pnpm e2e`: run the Playwright tests
- `pnpm sync`: sync from the MLS (sample source unless env is set)
- `pnpm check:mls`: verify the MLS credentials and field coverage
- `pnpm new-realtor`: create a new realtor from `tenants/_template/`
- `pnpm check:realtor <slug>`: validate a realtor's config and launch readiness

## Where things live

- `packages/mls`: RESO client, normalization, replication
- `packages/search`: plain-English parser and filters
- `packages/config`, `packages/themes`: tenant config schema and theme presets
- `packages/content`: realtor-editable content, drafts and versions
- `apps/web`: the Next.js site and the `/admin` realtor editor
- `tenants/_template/`: the starter for every new realtor
- `tenants/<slug>/`: config, seed content, geo layers and assets per realtor
- `docs/PLAN.md`, `docs/OPEN_QUESTIONS.md`, `docs/NEW_REALTOR.md`: keep all current
- `docs/existing-site/`: audit, content brief and page-by-page archive of JW
  Group's current telluridelifestyle.com. Read `CONTENT_BRIEF.md` before writing JW Group
  copy or config. The archived text predates the fair-housing linter: rewrite
  flagged wording instead of copying it.
- `poc/`: the original proof of concept, kept until its logic is ported
