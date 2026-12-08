# Audit of telluridelifestyle.com (the current JW Group site)

Crawled 2026-12-08 from the site's own sitemaps: 801 URLs listed, and 329 content
pages downloaded and read (every static, team, neighborhood, blog and property page,
plus a sample of IDX listing pages). The text of every page is archived under
[`pages/`](pages/), and [`pages/inventory.tsv`](pages/inventory.tsv) has one row
per page with its title, meta description, size, image and alt-text counts and word count.

Platform: **Luxury Presence**, with IDX search under `/home-search/` and the MLS
feed from **Spark (Flexmls)** (listing slugs such as `spark_tel-44859`).

## The short version

The site has strong raw material: 30+ years of local history, $282M sold since
2020, 192 long-form blog posts, 16 neighborhood guides and real testimonials.
The platform buries it. Pages are heavy, the search is a bolted-on IDX module,
the home page spends more space on Forbes than on JW Group, and the site has
spam, empty pages and stale data that hurt trust and rankings.

## What's broken or risky (fix at launch)

| # | Finding | Evidence | Why it matters |
|---|---|---|---|
| 1 | **Spam posts on the blog** | `/blog/original-huawei-firmware-flash-file`, `/blog/why-do-you-need-to-purchase-term-papers-for-students`, `/blog/how-can-you-identify-top-essay-writing-services-in-the-usa` are live and in the sitemap | Looks like a compromised account or a bad content vendor. Google treats this as a spam signal against the whole domain. Remove now, check who has CMS access, and request removal in Search Console. |
| 2 | **Current listings have no `<title>`** | All 13 newest `/properties/…` pages (e.g. 280 Sage Grouse, 214 S Fir, 132 N Willow) have an empty `<title>` | The listings that matter most are the weakest in search results. |
| 3 | **Stale IDX data** | Listing pages read "The data was last updated on 9/10/2026" and "9/14/2026" while the sitemap still lists them | Possible MLS freshness violation, and buyers may chase homes that are gone. |
| 4 | **Empty or placeholder pages are indexed** | `/remodeling` ("Coming Soon!"), `/buyer-agency-faqs` (2 words, no meta description), `/ohio-exclusive`, `/kentucky-exclusive`, `/fly-fishing-contest` (heading only), `/home copy`, `/seller copy` (duplicate of the Seller's Guide) | Thin and duplicate pages dilute the site. Ohio/Kentucky pages confuse what the business is. |
| 5 | **Duplicate property pages** | 136 Country Club Dr ×3, 145 Sunny Ridge ×3, 143 Stock Rd ×2, 280 Sage Grouse ×2, 457 Mountain Village Blvd ×2, 525 W Depot ×2, 117 Sunny Ridge ×2 | Duplicate titles and meta descriptions, so they compete with each other. |
| 6 | **Copy-pasted meta descriptions** | "Here are the testimonials of the clients of the JW Group…" is used on `/as-seen-in`, `/vip-listings`, `/fly-fishing-contest` and `/testimonials`; Lisa Nielsen's is "www.cuvee." | Weak search snippets. |
| 7 | **Fair-housing wording** (under this project's `real-estate-copy` rules) | "family-friendly" 77× in 21 pages, "perfect for families" 5×, "safe" 30× in 17 pages, "low-crime" 1×, "retirees" 2×, "master suite/bedroom" 4×. Neighborhood pages embed Census **demographics** and employment data (8 pages) | HUD guidance treats these as risky in housing ads. The new site's linter blocks them, so this content must be rewritten before it moves over. |
| 8 | **Hype words** | "stunning" 240×, "dream home" 87×, "nestled" 68×, "boasts" 36×, "unrivaled" 9× | Reads like a template, the opposite of the calm local-expert voice the brand needs. |
| 9 | **Outdated content** | Latest market report is Q1 2025 (published June 2025); "Top … design ideas in 2023"; the FAQ and Four Seasons brochure PDFs are dated Dec 2024; "Will's boys Owen (12), Baker (9)…" is from an old bio | The "Quarterly Market Report" link says the site isn't maintained. |
| 10 | **Off-site PDFs as navigation** | "Four Seasons Brochure", "FAQ" and "Four Seasons Renderings" open CloudFront PDFs; "Four Seasons" goes to `#` | Breaks the experience, loses analytics, and the PDFs aren't indexable as pages. |
| 11 | **Missing alt text** | 1,362 of 6,953 images have no alt text | Accessibility (ADA risk) and image search. |
| 12 | **Agent emails are personal webmail** | Gmail, Yahoo and iCloud addresses on agent pages | Looks less established. Domain email (e.g. `ben@jwgroup…`) is a quick win. |
| 13 | **No structured data** | No JSON-LD on any page sampled (home, team, listings) | Rich results are lost: `RealEstateAgent`, `RealEstateListing`, `Person`, `BreadcrumbList`. |

## Performance and technical

- **HTML weight:** 435 KB on average per page, up to 1 MB, before any JS,
  CSS or images. The home page is 530 KB of HTML with **39 script tags**.
- **Third parties on every page:** Google Tag Manager ×2 (`GTM-3DWXQFH5`,
  `GTM-T9SFQGHZ`), GA4 (`G-YFMB5QLEXD`), Facebook Pixel, Google Maps JS,
  Google Translate, Vimeo, Issuu, Cloudflare Turnstile, jQuery from cdnjs/jsdelivr
  and Luxury Presence tracking. Each one costs main-thread time on a phone.
- **Two search systems:** featured listings under `/properties/` (Luxury Presence
  CMS, 81 pages, 67 of them marked Sold) and the live IDX under `/home-search/`
  (476 URLs). They look and behave differently and split SEO value.
- **Maps** use Google Maps; the IDX sends people off to see locations.
- **No real serif display face:** Inter + M PLUS 1 (both sans), which flattens
  the luxury feel.
- Lighthouse couldn't run from this environment (the site's CDN hosts are outside
  the sandbox). Run it from https://pagespeed.web.dev for a baseline before launch,
  so the new site can be compared on the same tool.

## What works (keep it and make it better)

- **Brand story:** "Your Ticket to Telluride" and "No One Knows Telluride Like We
  Do", **$282M sold** and **135 closed sales since 2020**, "40 years connecting
  clients to Telluride".
- **People:** Ben has been local since 1990 (Freewheelin' Bike & Board) and is the
  only Telluride broker who is also a residential developer. Drufur sits on HARC
  and San Miguel County Search & Rescue. These are specific, believable
  differentiators, and the current site hides them on sub-pages.
- **Content depth:** 192 blog posts (median 1,045 words) and 16 neighborhood
  guides. The 2026 posts are excellent hyper-local journalism ("Until the gondola
  returns, Lawson Hill is closer to Telluride than to Mountain Village", "The
  882-day house that explains how Turkey Creek Mesa actually prices"). That's the
  voice to build on.
- **Real testimonials** with first names or initials.
- **Forbes Global Properties affiliation** and press (Forbes, June 17 2025: 280
  Sage Grouse; the $10.8M Turkey Creek Ranch feature).
- **Lead offers:** VIP early access, home valuation, the *Truly Telluride* magazine.
- **SMS/email consent text** already written. It moves into tenant config as-is
  for legal to confirm.

## How the new site levels it up

| Today | New platform |
|---|---|
| Two search systems, IDX module | One fast search over our own replicated MLS data: plain English ("3 bed ski-in Mountain Village under $5M"), split map and list, draw-your-area, saved searches |
| Google Maps, off-site location | MapLibre with terrain, satellite, gondola and lift lines, ski runs, trailheads, and walk/drive times to the gondola, Main Street, the airport and groceries, all on the listing page |
| Basic photo carousel | Magazine gallery: mosaic hero, room-grouped grid, full-screen viewer with pinch-zoom and keyboard control, click-to-load 3D tours |
| 435 KB HTML, 39 scripts | Server-rendered pages under 200 KB JS, LCP under 2 s on 4G, one analytics tag loaded after interaction |
| Forbes block dominates the home page | JW Group first: their numbers, their people, their listings. Forbes appears as a credential strip |
| Market report last updated Q1 2025 | AI market reporter drafts the monthly report from the database; a principal approves it in one tap |
| Spam and stale posts | Staleness sweeper and fair-housing linter in CI; nothing publishes without approval |
| No structured data, empty titles | `RealEstateListing`, `RealEstateAgent`, `Person`, `BreadcrumbList`, generated titles and OG images, clean sitemap |
| Census demographics on neighborhood pages | "What it's like to live there, how you get around, what homes cost" from our own data, dated. No demographics |
| Contact forms only | An AI concierge that answers from the listings and guides, cites the MLS number and hands off to Ben or Drufur |
| PDFs for Four Seasons and the FAQ | Real pages: a Four Seasons project page with renderings and an FAQ page |

## Migration notes

- **Redirect every URL.** Keep `/blog/<slug>` and `/neighborhoods/<slug>`
  unchanged. Map `/properties/<slug>` and `/home-search/listings/<id>-<slug>` to
  the new listing URL by MLS number. Send gone listings to their area page with
  a 301, not to a 404. Retire `/home copy`, `/seller copy`, `/ohio-exclusive` and
  `/kentucky-exclusive`. Remove the spam posts with a 410.
- **Move content through the linter.** Blog posts and neighborhood guides move
  in as MDX, run through the fair-housing linter, and the flagged phrases get
  rewritten. AI drafts the rewrites and people approve them.
- **Keep the same analytics property** (GA4 `G-YFMB5QLEXD`) so history carries over.
- `/properties/sold` ("Significant Sales") becomes a closed-sales gallery, if
  the MLS allows it, built from their own closed listings.
