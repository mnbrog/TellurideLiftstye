# MLS proof of concept

A lean listings site that reads straight from the MLS over the **RESO Web API**:
no IDX iframe and no npm dependencies. It needs only Node 20 or later.

It runs on invented sample listings out of the box. Add MLS credentials to `.env`
and the same site shows live listings.

```
npm start            # http://localhost:3000, sample data
npm test             # 12 tests, including the RESO client against a fake OData server
npm run check        # once you have credentials: proves the MLS connection
npm run sync         # copy the feed locally (for providers that require replication)
npm run build:demo   # dist/demo.html, a single-file demo with no server
```

## Connecting the Telluride MLS

1. **Ask the Telluride Association of REALTORS® for a Web API (IDX) data feed.**
   Ask them three things:
   - Who is their data provider? Common ones are Spark/Flexmls, Bridge, Trestle and MLS Grid.
   - Do they allow live queries, or only replication?
   - What are their IDX display rules?
   You'll likely sign a data license as broker plus developer.
2. **Copy `.env.example` to `.env`** and fill in `RESO_BASE_URL` and either
   `RESO_ACCESS_TOKEN` or the OAuth client ID/secret/token URL from the provider.
3. **Run `npm run check`.** It authenticates, pulls one listing, and lists which
   fields your feed carries.
4. **Pick a mode:**
   - `LISTING_SOURCE=reso`: the MLS is queried live, with results cached for `CACHE_MINUTES`.
   - `LISTING_SOURCE=cache`: run `npm run sync` on a schedule (every 15 minutes is typical).
     The site reads `data/cache.json`. This mode is required by MLS Grid, and it's faster.
5. `npm start`. The badge in the header switches from "Sample data" to "Live MLS".

If the provider rejects `$expand=Media`, set `RESO_EXPAND_MEDIA=false`. To limit the feed
to listings cleared for internet display, use `RESO_BASE_FILTER`, for example
`InternetEntireListingDisplayYN eq true`.

## How it's built

```
config/tenant.json      everything brand-specific: name, colours, areas, IDX text
lib/search.js           plain-English search parser + filters (shared by server and browser)
lib/reso.js             RESO client: OAuth, OData $filter/$select/$expand, field mapping, replication
lib/sources.js          sample | reso | cache, all behind one search()/getListing()
server.js               static files + /api/config, /api/listings, /api/listings/:id
public/                 the front end, no framework
scripts/                check-connection, sync, build-demo
```

To reuse this for another brokerage, copy `config/tenant.json` and point `.env`
at that MLS. Nothing else is tied to Telluride.

The search box understands phrases like "3 bed ski-in Mountain Village under $5M"
with a rule-based parser (`parseQuery`) and shows what it understood beneath the box.
That function is where an LLM goes later. Because the filters it returns are already
structured, the AI never writes raw queries against the MLS.

## IDX compliance checklist (confirm against your MLS's rules)

- [x] Listing office shown on every card and detail page (`idx.showListingOffice`)
- [x] MLS disclaimer in the footer (`idx.disclaimer`), and a data-freshness line
- [x] Off-market statuses dropped during sync
- [ ] MLS logo or icon, if required
- [ ] Exact disclaimer wording from the MLS
- [ ] Rules on showing sold data and agent names
- [ ] Opt-out flags (e.g. `InternetEntireListingDisplayYN`, `InternetAddressDisplayYN`) applied in `RESO_BASE_FILTER`

## Next steps

- Map search (Leaflet with OpenStreetMap tiles; listings already carry lat/lng)
- AI concierge grounded on listings + guides, handing off to an agent
- County records adapter (San Miguel County assessor/recorder/GIS) for the agent portal
- Port to Next.js when the content pages and AI editing pipeline are added

## Deploying

`server.js` is a plain Node server. It runs as-is on Render, Fly.io, Railway or any VPS
(`npm start`, then set the env vars). To host on Vercel, move the three `/api` routes
into serverless functions.
