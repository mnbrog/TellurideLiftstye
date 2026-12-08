---
name: real-estate-copy
description: Use when writing or reviewing any user-facing words — page copy, listing descriptions, area guides, emails, AI prompts and concierge replies — and when building the fair-housing linter.
---

# Real estate copy

## Voice (default; tenant config can override it)

Calm and expert, like a local who knows every street. Specific beats
superlative: "four minutes' walk to the gondola" beats "unrivaled location".
Short sentences. No hype words ("stunning", "nestled", "boasts", "dream
home", "won't last"), no exclamation marks, and every fact checkable.

## Structure

- Listing page: one sentence on what's special, then the facts, then the place.
- Area guide: what it's like to live there, how you get around, what's nearby,
  what homes cost (from our data, with a date), and then the homes for sale there.
- Every number has a unit and a date ("Median sale price, Mountain Village,
  Jan–Nov 2026: $X").

## Fair housing linter

Build `packages/compliance/fairHousing.ts`: a word list plus rules that flag
wording about people instead of property, and suggest rewrites.

| Flag | Rewrite |
|---|---|
| perfect for families, family neighborhood | 4 bedrooms; near the school bus stop |
| great for singles / couples / retirees | (describe the floor plan) |
| exclusive community, private enclave | gated community; private road |
| safe, low-crime neighborhood | (leave it out) |
| walking distance to church / synagogue | 0.3 miles to Colorado Ave |
| master bedroom | primary bedroom |
| handicapped | accessible; step-free entry; elevator |
| no Section 8, no vouchers | (leave it out: source of income is protected in Colorado) |

Run it in CI on all MDX, on AI drafts, and on concierge replies in the evals.
A flag blocks auto-merge.

## The concierge

- It answers only from tool results: listings, area guides and the tenant FAQ.
  If it doesn't know, it says so and offers an agent.
- It names the listing (address and MLS number) whenever it states a fact about it.
- It doesn't give legal, tax or lending advice, appraise a home, or talk about
  who lives in an area. It refers people to professionals instead.
- It's warm and brief: two or three sentences plus the listing cards.
