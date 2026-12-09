# Realtor website platform

One codebase for many realtors' websites. Setting up a new realtor is one
command and a config folder, and each realtor edits their own site from a
phone in `/admin`. Sites can share one deployment or run standalone, from the
same code. MLS listings come in over the RESO Web API, and AI suggestions
(after the MVP) wait for a person to approve them.

The first realtor is **JW Group** (Telluride, CO), replacing telluridelifestyle.com.

**Status:** M0 (scaffold and realtor template) is built; M1 (data) is next.
The MVP is milestones M0 to M3.

## Quick start

You need Node 22 or newer and pnpm (`corepack enable`, or `npm install -g pnpm`
if corepack is blocked, as it can be on Windows).

```sh
git clone https://github.com/mnbrog/TellurideLiftstye.git
cd TellurideLiftstye
pnpm install
pnpm dev            # then open http://jw-group.localhost:3000 (or http://localhost:3000/?tenant=jw-group)
pnpm test           # unit tests
pnpm e2e            # build, then Playwright on both deploy modes
pnpm new-realtor    # set up another realtor (see docs/NEW_REALTOR.md)
```

After `git pull`, stop the dev server (Ctrl+C), run `pnpm install`, and start
it again. If you see "Can't resolve '@/generated/tenants'", run
`pnpm build:tenants` and restart.

No credentials are needed: every realtor runs on sample data until its MLS
env vars are set (see `.env.example`).

## Read these first

- [`docs/PLAN.md`](docs/PLAN.md): realtor setup, the realtor editor, architecture, data model, routes, milestones, assumptions
- [`docs/NEW_REALTOR.md`](docs/NEW_REALTOR.md): the one-page checklist for setting up a realtor
- [`docs/DEPLOY.md`](docs/DEPLOY.md): Vercel setup, previews, wildcard and custom domains
- [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md): what's needed from the team
- [`docs/existing-site/AUDIT.md`](docs/existing-site/AUDIT.md): audit of JW Group's current site and how this build improves on it
- [`docs/existing-site/CONTENT_BRIEF.md`](docs/existing-site/CONTENT_BRIEF.md): brand facts, team, areas and compliance text, for the build
- [`docs/existing-site/pages/`](docs/existing-site/pages/): the text of all 329 pages of JW Group's current site
- [`poc/`](poc/): the zero-dependency proof of concept (run `cd poc && npm test`)
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/skills/`](.claude/skills/): the rules for the build
