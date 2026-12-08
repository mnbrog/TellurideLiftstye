---
name: ai-content-pipeline
description: Use when building or running any AI agent that drafts, refreshes or edits site content (market reports, area guides, blog posts, alt text, stale-content fixes), and for the approval dashboard and rollback.
---

# AI content pipeline

AI keeps the site fresh. People stay in charge. Every AI change can be
traced back to its sources, checked, previewed and reversed.

## The flow

1. **Trigger:** a schedule (monthly market report), an event (a new listing,
   a sale, an expiring PDF date) or an agent's note.
2. **Draft:** the agent edits files in `tenants/<slug>/content/` on a branch
   `ai/<agent>/<date>-<slug>` and opens a PR. The PR description must include:
   - what changed and why, in plain English
   - **sources**: each fact links to its database query, MLS listing id or URL
   - the **risk tier** (below)
   - the agent name, model and prompt version
3. **Checks (CI):** build and link check; facts check (every number in the
   draft must appear in the sources); the fair-housing linter
   (`real-estate-copy`); IDX rules (`idx-compliance`); image alt text present;
   Lighthouse budget on the changed pages.
4. **Preview:** a Vercel preview URL, plus a plain-English diff in the approval
   inbox at `/admin/changes`.
5. **Approve:** high-risk changes need a named person to approve. Approving
   merges the PR, and the agent gets a signed one-tap link by SMS or email.
6. **Publish and log:** record every merge in the `ai_changes` table (who, what,
   sources, PR, approver).
7. **Watch:** track errors, 404s, leads and rankings for the changed pages over
   7 days. Rolling back reverts the PR in one click.

## Risk tiers

| Tier | Examples | Gate |
|---|---|---|
| Low | updated stats from our own database, fixing a broken link, alt text, typos | Auto-merge after checks; listed in the weekly digest |
| Medium | refreshed area guide paragraph, new blog draft | Approval by any agent |
| High | prices or claims about a specific property, testimonials, legal or compliance text, anything naming a person, new pages | Approval by a principal |

An agent can propose a lower tier, but CI raises it if the diff touches
anything in a higher tier.

## Agents to build

- **Market reporter:** monthly stats from Postgres by area (median price, days
  on market, inventory, sold volume) with charts and a short commentary in the
  brand voice. Every number comes from a query whose result is saved in the PR.
- **Staleness sweeper:** finds dated content (past seasons, old PDFs, "this
  year" that's last year, dead links) and proposes fixes.
- **Alt-text writer:** writes descriptive alt text for listing and content photos.
- **Listing-copy helper:** drafts page copy from facts plus an agent's voice
  note, for the agent to edit. It never publishes on its own.

## Agent rules

- Agents write only inside `tenants/<slug>/content/` and the alt-text table.
  They never edit code, config, compliance text or MLS data.
- If an agent can't source a fact, it leaves the fact out. Never guess.
- Keep prompts in `agents/<name>/prompt.md` with a version, and log the
  version on every run.
- Give each agent a small eval set in `evals/`, and require CI to pass it
  before changing the agent's prompt.
