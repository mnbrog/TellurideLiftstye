---
name: idx-compliance
description: Use for anything public that shows MLS data (cards, listing pages, maps, search results, emails, the concierge) and when adding or changing disclaimers, attribution or display rules.
---

# IDX compliance

Each MLS writes its own IDX rules, so get the current Telluride MLS rules in
writing and record any differences in `tenants/<slug>/compliance.md`. Enforce
the rules in code, with a test for each, so nobody has to remember them.

## Typical rules (confirm each against the MLS's own)

- Listing attribution: the listing office (and often the agent) on every card
  and detail view, in readable type near the listing.
- The MLS disclaimer and logo or icon in the required place, plus "last updated"
  showing the data's real sync time.
- Freshness: data refreshed at least as often as the MLS requires (often every
  12 hours or less; our sync is 15 minutes).
- Remove listings that are withdrawn, expired, cancelled or opted out by the
  next sync.
- Display flags: hide the whole listing, the address, automated valuations and
  consumer comments according to the `Internet*DisplayYN` fields.
- Sold data and price history: show them only as the MLS allows, and only where
  they're allowed.
- Photos: no altering, and removed with the listing (see `listing-photos`).
- No co-mingling: our own listings and other offices' listings are attributed
  the same way.
- Never publish confidential fields (see `reso-mls-data`).

## Fair housing (applies to every word on the site, including AI output)

- Describe the property, never the people who should live there. Don't use
  wording about race, color, religion, sex, disability, familial status or national
  origin, or Colorado's added protected classes, including source of income.
- Words like "perfect for families", "exclusive", "walking distance to church"
  and "ideal for singles" are flagged. See `real-estate-copy` for the
  word list and the rewrite rules.
- The concierge doesn't describe a neighborhood's demographics, crime or
  "safety", or rate schools. For schools it links to official school-district
  information instead.

## Enforced in code

- `<ListingAttribution>` is required by the card and detail component types.
- A test fails when a public listing payload includes a field outside the allowlist.
- A test fails when the footer is missing the tenant's disclaimer.
- The `compliance-check` CI step runs the fair-housing linter on all MDX and on
  any AI-drafted copy.
