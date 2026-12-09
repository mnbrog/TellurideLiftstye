# Open questions

Everything below has a default, so work continues on sample data. Each item
names what it blocks. The MVP is milestones M0 to M3 (see [PLAN.md](PLAN.md)).

## Platform (for every realtor)

| # | Question | Blocks | Default until answered |
|---|---|---|---|
| P1 | **Who owns the hosting for a standalone realtor:** your Vercel/Neon account, or the realtor's own? | Standalone deploys | Your account |
| P2 | **Domains:** will each realtor bring their own domain, or also get a subdomain of a platform domain (and which one)? | Wildcard preview domain (`TENANT_WILDCARD_DOMAINS`, see [DEPLOY.md](DEPLOY.md)) | Own domain; `?tenant=` on Vercel previews; `<slug>.localhost` locally |
| P3 | **Platform name** for the operator docs and the `/admin` login screen. | Nothing (a label) | "Realtor Sites" |
| P4 | **Theme presets:** are editorial and modern the right first two, or do you have realtors in mind who need something else? | M0 presets | Editorial + modern |
| P5 | **Email sender** for magic links and lead notifications (e.g. Resend, Postmark), one account for all realtors. | Realtor login and lead emails (M3) | Emails logged to the console |

## First realtor, JW Group: blocking a real launch (credentials and accounts)

| # | Question | Blocks | Default until answered |
|---|---|---|---|
| 1 | **MLS feed.** Has the Telluride Association of REALTORS® approved a RESO Web API feed for this site? The old site's slugs (`spark_tel-…`) point to Spark/Flexmls. We need the base URL, the token or OAuth client, and whether replication is allowed. | Live listings for JW Group (M1) | Sample data + fake RESO server |
| 2 | **Hosting:** a Vercel team/project (setup in [DEPLOY.md](DEPLOY.md); Pro plan needed for commercial use) and a Neon (or Vercel Postgres) database. | Deploys, previews, cron | PGlite locally |
| 3 | **Map tiles key** (MapTiler or Stadia), plus a routing key (OpenRouteService) for travel times. | Production basemap and satellite (M2); travel times (M6, post-MVP) | AWS terrain + minimal GeoJSON style; fixture travel times |
| 4 | **Anthropic API key** for the concierge and agents. | Live concierge and AI agents (M4/M5, post-MVP) | Recorded fixtures |
| 5 | **SMS sender** (e.g. Twilio) for one-tap approval links and saved-search alerts. Email is P5 above. | M5/M6, post-MVP | Links shown in `/admin` only |
| 6 | **CRM:** which one do leads go to (Follow Up Boss, Lofty, kvCORE, other)? | M3 lead routing | Signed webhook stub; leads stored in DB |

## JW Group: MLS rules (ask the MLS in writing; record answers in `tenants/jw-group/compliance.md`)

7. Exact IDX disclaimer wording, and whether an MLS logo or icon is required, and where.
8. Can **Closed/sold** data and price history be shown publicly? For how long? Only our own sales, or all of them?
9. Is caching photos on our own CDN allowed (refresh on change, delete on removal)?
10. Required refresh interval (we plan every 15 minutes) and the "last updated" format.
11. Rules on showing the listing agent's name, and on co-mingling our listings with others'.
12. Does the feed carry room captions, `VirtualTourURLUnbranded`, HOA and tax fields?

## JW Group: brand and content (from the team)

13. **Logo files:** received the white PNG lockup (JW Group / Telluride
    Properties / Forbes Global Properties, 960×138) in Dec 2026; it's live in the
    footer. The header mark and the dark lockup on the home page are cut from it
    and recolored to ink (`tenants/jw-group/assets/`). Still wanted: SVG
    originals (sharper at every size) and the official dark versions, to
    replace the recolored copies. Does Forbes Global Properties need to approve
    how its mark appears in the lockup?
14a. **Brand bronze:** the site's bronze `#897451` is too light for text and
    buttons on the paper color (3.8:1; accessibility needs 4.5:1). The build
    uses a darker bronze, `#735f40`, for links and buttons. OK, or would you
    rather pick the shade?
14. **Fonts:** is there a licensed brand serif? If not, I'll propose open-licensed pairings.
15. **Photography:** licensed hero and area photos (Telluride, Mountain Village, seasons) and current team headshots.
16. **Legal brokerage name** for ads and attribution: "Telluride Properties", "Telluride Real Estate Corp", or both?
17. Which phone number is the main line, and which belongs to Ben and which to Drufur: (970) 708-1495 or (970) 729-2112? Which email should leads go to?
18. **Stats as of when:** $282M sold / 135 closed sales since 2020 / "40 years". Are these current? (They show on the dev home page from `seed/home.json`; confirm before launch.)
19. Jill Alfond: bio, phone and headshot (her page is blank). Updated bios for Ed and Will.
20. **Four Seasons:** what's the project's status, and can the brochure and renderings go on the web as a page?
21. Keep or drop: `/remodeling`, `/buyer-agency-faqs`, `/ohio-exclusive`, `/kentucky-exclusive`, `/fly-fishing-contest`, the *Truly Telluride* magazine link.
22. Do the testimonial authors consent to their words being reused? (Three are on the dev home page, from `seed/home.json`, lightly trimmed; confirm before launch.)
23. Which analytics to keep: GA4 `G-YFMB5QLEXD`, two GTM containers, Meta Pixel?

## Things to act on now, outside the build

24. **Three spam posts are live on the current blog** (Huawei firmware, term papers,
    essay services). Someone should remove them in Luxury Presence and check who
    has CMS access. See [AUDIT.md](existing-site/AUDIT.md) #1.
25. **The repo `mnbrog/tellurideliftstye` is public.** It will hold the platform,
    every realtor's config, prompts and admin code. Keeping it private is
    recommended. Only already-public site text is in it today; no emails or secrets.
    A neutral repo name may also fit better now that it serves many realtors.

## County data (M7, post-MVP)

26. San Miguel County assessor/treasurer: which public source (bulk export, GIS
    REST service or search site) is allowed for automated use, and on what terms?
    Until that's confirmed the adapter runs on fixtures, and nothing is scraped.
