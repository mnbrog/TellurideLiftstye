# Telluride Lifestyle: JW Group real estate platform

A multi-tenant real estate website platform. Its first tenant is **JW Group**
(Telluride, CO), and it replaces telluridelifestyle.com. MLS listings come in
over the RESO Web API, AI keeps the content fresh, and people approve every change.

**Status:** planning. Read these first:

- [`docs/PLAN.md`](docs/PLAN.md): architecture, data model, routes, milestones, assumptions
- [`docs/OPEN_QUESTIONS.md`](docs/OPEN_QUESTIONS.md): what's needed from the team
- [`docs/existing-site/AUDIT.md`](docs/existing-site/AUDIT.md): audit of the current site and how this build improves on it
- [`docs/existing-site/CONTENT_BRIEF.md`](docs/existing-site/CONTENT_BRIEF.md): brand facts, team, areas and compliance text, for the build
- [`docs/existing-site/pages/`](docs/existing-site/pages/): the text of all 329 pages of the current site
- [`poc/`](poc/): the zero-dependency proof of concept (run `cd poc && npm test`)
- [`CLAUDE.md`](CLAUDE.md) and [`.claude/skills/`](.claude/skills/): the rules for the build
