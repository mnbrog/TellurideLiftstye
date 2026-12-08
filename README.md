# Realtor website platform

One codebase for many realtors' websites. Setting up a new realtor is one
command and a config folder, and each realtor edits their own site from a
phone in `/admin`. Sites can share one deployment or run standalone, from the
same code. MLS listings come in over the RESO Web API, and AI suggestions
(after the MVP) wait for a person to approve them.

The first realtor is **JW Group** (Telluride, CO), replacing telluridelifestyle.com.

**Status:** planning. The MVP is milestones M0 to M3. Read these first:

- [`docs/PLAN.md`](docs/PLAN.md): realtor setup, the realtor editor, architecture, data model, routes, milestones, assumptions
- [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md): what's needed from the team
- [`docs/existing-site/AUDIT.md`](docs/existing-site/AUDIT.md): audit of JW Group's current site and how this build improves on it
- [`docs/existing-site/CONTENT_BRIEF.md`](docs/existing-site/CONTENT_BRIEF.md): brand facts, team, areas and compliance text, for the build
- [`docs/existing-site/pages/`](docs/existing-site/pages/): the text of all 329 pages of JW Group's current site
- [`poc/`](poc/): the zero-dependency proof of concept (run `cd poc && npm test`)
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/skills/`](.claude/skills/): the rules for the build
