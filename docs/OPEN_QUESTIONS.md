# Open questions

Everything below has a default, so work continues on sample data. Each item
names what it blocks.

## Blocking a real launch (credentials and accounts)

| # | Question | Blocks | Default until answered |
|---|---|---|---|
| 1 | **MLS feed.** Has the Telluride Association of REALTORS® approved a RESO Web API feed for this site? The old site's slugs (`spark_tel-…`) point to Spark/Flexmls. We need the base URL, the token or OAuth client, and whether replication is allowed. | Live listings (M1) | Sample data + fake RESO server |
| 2 | **Hosting:** a Vercel team/project and a Neon (or Vercel Postgres) database. | Deploys, previews, cron | PGlite locally |
| 3 | **Map tiles key** (MapTiler or Stadia), plus a routing key (OpenRouteService) for travel times. | Production basemap, satellite, travel times (M2/M3) | AWS terrain + minimal GeoJSON style; fixture travel times |
| 4 | **Anthropic API key** for the concierge and agents. | Live concierge, running evals for real (M4/M5) | Recorded fixtures |
| 5 | **GitHub token or App** for agents to open PRs, plus an email/SMS sender (e.g. Resend, Twilio) for approval links and saved-search alerts. | M5 | Local change proposer; emails logged |
| 6 | **CRM:** which one do leads go to (Follow Up Boss, Lofty, kvCORE, other)? | M4 lead routing | Signed webhook stub; leads stored in DB |

## MLS rules (ask the MLS in writing; record answers in `tenants/jw-group/compliance.md`)

7. Exact IDX disclaimer wording, and whether an MLS logo or icon is required, and where.
8. Can **Closed/sold** data and price history be shown publicly? For how long? Only our own sales, or all of them?
9. Is caching photos on our own CDN allowed (refresh on change, delete on removal)?
10. Required refresh interval (we plan every 15 minutes) and the "last updated" format.
11. Rules on showing the listing agent's name, and on co-mingling our listings with others'.
12. Does the feed carry room captions, `VirtualTourURLUnbranded`, HOA and tax fields?

## Brand and content (from the JW Group team)

13. **Logo files:** SVG or high-res PNG of the JW Group mark and the
    JW Group / Telluride Properties / Forbes Global Properties lockup, dark and light.
    The image sent in chat didn't arrive as a file. Please upload it as an attachment.
14. **Fonts:** is there a licensed brand serif? If not, I'll propose open-licensed pairings.
15. **Photography:** licensed hero and area photos (Telluride, Mountain Village, seasons) and current team headshots.
16. **Legal brokerage name** for ads and attribution: "Telluride Properties", "Telluride Real Estate Corp", or both?
17. Which phone number is the main line, and which belongs to Ben and which to Drufur: (970) 708-1495 or (970) 729-2112? Which email should leads go to?
18. **Stats as of when:** $282M sold / 135 closed sales since 2020 / "40 years". Are these current?
19. Jill Alfond: bio, phone and headshot (her page is blank). Updated bios for Ed and Will.
20. **Four Seasons:** what's the project's status, and can the brochure and renderings go on the web as a page?
21. Keep or drop: `/remodeling`, `/buyer-agency-faqs`, `/ohio-exclusive`, `/kentucky-exclusive`, `/fly-fishing-contest`, the *Truly Telluride* magazine link.
22. Do the testimonial authors consent to their words being reused?
23. Which analytics to keep: GA4 `G-YFMB5QLEXD`, two GTM containers, Meta Pixel?

## Things to act on now, outside the build

24. **Three spam posts are live on the current blog** (Huawei firmware, term papers,
    essay services). Someone should remove them in Luxury Presence and check who
    has CMS access. See [AUDIT.md](existing-site/AUDIT.md) #1.
25. **The new repo `mnbrog/tellurideliftstye` is public.** It will hold business
    plans, prompts and admin code. Making it private is recommended. Only
    already-public site text is in it today; no emails or secrets.

## County data (M6)

26. San Miguel County assessor/treasurer: which public source (bulk export, GIS
    REST service or search site) is allowed for automated use, and on what terms?
    Until that's confirmed the adapter runs on fixtures, and nothing is scraped.
