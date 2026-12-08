# Project: AI-run real estate platform

Multi-tenant real estate websites. The first tenant is JW Group (Telluride, CO).
Listings come from the MLS over the RESO Web API. AI keeps content fresh, and
people approve the changes.

## Rules that always apply

- Read the skill in `.claude/skills/` that matches the task before you start:
  - `reso-mls-data`: anything that touches MLS data, sync or listing fields
  - `listing-photos`: photo storage, sizes or the gallery
  - `maps-location`: maps, geocoding, travel times or nearby places
  - `idx-compliance`: anything shown to the public that came from the MLS
  - `ai-content-pipeline`: any AI agent that changes site content
  - `real-estate-copy`: writing user-facing copy, prompts or concierge replies
- Nothing tenant-specific goes in shared code. Use `tenants/<slug>/config.ts`.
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

## Where things live

- `packages/mls`: RESO client, normalization, replication
- `packages/search`: plain-English parser and filters
- `apps/web`: the Next.js site
- `tenants/<slug>/`: config and MDX content per brokerage
- `docs/PLAN.md`, `docs/OPEN_QUESTIONS.md`: keep both current
- `docs/existing-site/`: audit, content brief and page-by-page archive of the
  current telluridelifestyle.com. Read `CONTENT_BRIEF.md` before writing JW Group
  copy or config. The archived text predates the fair-housing linter: rewrite
  flagged wording instead of copying it.
- `poc/`: the original proof of concept, kept until its logic is ported
