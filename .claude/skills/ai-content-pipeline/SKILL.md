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
2. **Draft:** the agent saves a draft content version (source `ai`) for that
   tenant in the content store, the same place realtors' own edits go. It
   never touches the published version. The draft must carry:
   - what changed and why, in plain English
   - **sources**: each fact links to its database query, MLS listing id or URL
   - the **risk tier** (below)
   - the agent name, model and prompt version
3. **Checks (run on every AI draft before it's shown):** link check; facts
   check (every number in the draft must appear in the sources); the
   fair-housing linter
   (`real-estate-copy`); IDX rules (`idx-compliance`); image alt text present;
   Lighthouse budget on the changed pages.
4. **Preview:** a preview of the page with the draft applied, plus a
   plain-English diff in the realtor's "Suggested changes" inbox in `/admin`.
5. **Approve:** high-risk changes need a named person to approve. Approving
   publishes the draft. The realtor gets a signed one-tap link by SMS or email.
6. **Publish and log:** record every publish in the `ai_changes` table (who,
   what, sources, content version, approver).
7. **Watch:** track errors, 404s, leads and rankings for the changed pages over
   7 days. Rolling back restores the previous content version in one click.

## Risk tiers

| Tier | Examples | Gate |
|---|---|---|
| Low | updated stats from our own database, fixing a broken link, alt text, typos | Auto-publish after checks (if the realtor allows it in Settings); listed in the weekly digest |
| Medium | refreshed area guide paragraph, new blog draft | Approval by any editor |
| High | prices or claims about a specific property, testimonials, anything naming a person, new pages | Approval by the owner |

An agent can propose a lower tier, but the checks raise it if the change touches
anything in a higher tier.

## Agents to build

- **Market reporter:** monthly stats from Postgres by area (median price, days
  on market, inventory, sold volume) with charts and a short commentary in the
  brand voice. Every number comes from a query whose result is saved with the draft.
- **Staleness sweeper:** finds dated content (past seasons, old PDFs, "this
  year" that's last year, dead links) and proposes fixes.
- **Alt-text writer:** writes descriptive alt text for listing and content photos.
- **Listing-copy helper:** drafts page copy from facts plus an agent's voice
  note, for the agent to edit. It never publishes on its own.

## Agent rules

- Agents write only draft content versions and the alt-text table, for one
  tenant at a time. They never edit code, config, compliance text or MLS data.
  Compliance text lives in config, so it changes only through a reviewed code PR.
- If an agent can't source a fact, it leaves the fact out. Never guess.
- Keep prompts in `agents/<name>/prompt.md` with a version, and log the
  version on every run.
- Give each agent a small eval set in `evals/`, and require CI to pass it
  before changing the agent's prompt.
