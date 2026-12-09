# JW Group content brief (source material for the build)

Everything here was taken from telluridelifestyle.com on 2026-12-08. The full
text of each page is in [`pages/`](pages/). This file is the short version the
build and the AI agents read first. Facts marked **(confirm)** need a person to
check them before they go live.

## Identity

| Field | Value |
|---|---|
| Team name | JW Group |
| Domain | telluridelifestyle.com |
| Site title today | "JW Group \| Telluride Real Estate Team" |
| Brokerage | Telluride Properties, which the bios call Telluride Real Estate Corp (TREC), an exclusive affiliate of **Forbes Global Properties**. Listing attribution on the IDX shows "Telluride Properties Main St." **(confirm the legal brokerage name for ads and IDX)** |
| Office | 232 W Colorado Ave, PO Box 1739, Telluride, CO 81435 |
| Phones in the site footer | (970) 708-1495 and (970) 729-2112. The team page (checked 2026-12-09) lists 708-1495 for Ben and 729-2112 for Drufur, and (970) 376-5860 for Jill. **(Confirm which is the main line)** |
| Email | Each agent uses a personal webmail address today. They're left out of this public repo on purpose. Supply the address leads should go to. |
| Social | facebook.com/JWGroupTelluride · instagram.com/jwgroup.telluride · tiktok.com/@jwgroup.telluride |
| Analytics | GA4 `G-YFMB5QLEXD`; GTM `GTM-3DWXQFH5`, `GTM-T9SFQGHZ`; Meta Pixel `278814031039242` **(confirm which to keep)** |
| Logos | A lockup of JW Group + Telluride Properties + Forbes Global Properties, in dark and white versions. A JW Group mark on its own. A Realtor + Equal Housing Opportunity badge. **(The SVG originals are needed; the logo attached in chat didn't come through as a file.)** |

## Voice and claims

- Taglines: **"Your Ticket to Telluride"**, **"No One Knows Telluride Like We Do"**,
  "Telluride Real Estate Experts", "Hi-Tech / Hi-Touch".
- Stats: **$282M sold since 2020**, **135 closed sales since 2020**, **40 years
  connecting clients to Telluride** **(confirm, plus the as-of date)**.
- Press: Forbes, June 17 2025, "Inside A Sprawling $8 Million Spread In One Of
  Colorado's Prettiest Ski Towns" (280 Sage Grouse). Forbes Global Properties
  feature on "Colorado's Mountain Landscape Drove The Design Of This $10.8 Million
  Ranch Home In Telluride" (8210 Hwy 145, Turkey Creek Ranch). "New construction
  located in Telluride's most walkable neighborhood" (Forbes Global Properties).
- Print: *Truly Telluride* magazine, Volume 48 (on Issuu).
- The new site's voice follows `.claude/skills/real-estate-copy`: calm and specific.
  The 2026 blog posts already sound like this ("The gondola reopens six days before
  Mountain Village actually does"). The older posts and the home page don't
  ("stunning", "nestled", "dream home").

## Team

| Name | Title | License | Notes from their bio |
|---|---|---|---|
| **Ben Jackson** | Principal | FA040006150 | From Montgomery, AL. In Telluride 34 years. Opened Freewheelin' Bike & Board in 1990, one of the first snowboard-specific shops in the US. Developer (Ridgway Business Park–River Park P.U.D.). "The only Telluride broker who is also a residential developer." Has built custom spec homes in the Town of Telluride for 20+ years. One of TREC's top brokers. Business built on referrals. |
| **Andrew "Drufur" Williamson** | Co-Principal | FA100076317 | From Athens, AL, University of Alabama. Moved to Telluride in 2010; joined TREC in 2017 and co-founded JW Group with Ben. Set a record price per sq ft in Mountain Village **(confirm)**. Sits on Telluride HARC. San Miguel County Search & Rescue. Certified river guide. Golfer, hiker, mountain biker, skier. |
| **Ed Entner** | Broker Associate | FA100090181 | (970) 708-7715. In Telluride 22 years **(the bio is old, so confirm)**; former business owner. Founding board member of the Telluride Business Alliance. SUNY Albany economics, cum laude. Snowboarder; favorite runs: Kant-Mak-M, Sully's Gully, Millions. |
| **Jill Alfond** | Broker Associate | — | No bio, phone or listings on the site **(needs a bio and headshot)**. |
| **Will Blount** | Broker Associate | — | (970) 275-9689. From Montgomery, AL; Birmingham-Southern College, 1992. Came for the Midsummer Music Festival; met his wife Jessica, a Telluride native, at Bluegrass. Licensed 2006. Skier, fly fisher, hockey coach. **(The ages of his kids are out of date. Drop family details unless Will wants them.)** |
| **Lisa Nielsen** | Broker Associate / Cuvée Luxury Rentals | — | Longtime local, background in luxury property management and the rental market. Has climbed 57 fourteeners. Two dogs, Sophie and Scooter. |

Services blurb (team page): **Communication**: understand your goals and approach
the market confidently. **Expertise**: an extensive network finds the property
others missed. **Connection**: help at every step (moving, remodeling, meeting
neighbors). Cutting-edge technology with a personal touch.

## Testimonials (verbatim on the site; get permission before reusing them in ads)

1. "Thank you so much to Ben and Andrew. JW Group did a fantastic job with the sale of our home in Telluride, Colorado. Ben and Andrew's professionalism, personality, attention to detail, responsiveness and the ability to close the deal were all outstanding. We were very satisfied." — **Lee & Molly**
2. "My wife and I purchased in Telluride about 5 years ago with Ben as our agent. Since then we have looked at several other properties with him. He has been in the area since the 1980s and truly knows the market. He and his team have been excellent to work with and we have referred several other purchasers to him!" — **Tim Y.**
3. "Wanted to thank you for all the help with this condo. When covid blew up my business deal 2 years ago I assumed this would not work out. You were awesome to work with- professional, responsive, and a good dude to have dinner and a beer with! This was certainly the most enjoyable real estate transaction I have had to date…" — **Anonymous**
4. "Making a purchase of a second home could've been challenging because Telluride is 1500 miles away from our primary residence and the Market is vastly different from Tennessee but Drufur and Ben made the process easy and the transaction was seamless…" — **Lindsay, TN**
5. "Working with Ben Jackson was a very positive experience… Ben stayed in contact with me for over 3 years and knew when to call me with properties in Telluride that fit my criteria. Eventually Ben found me a lot in the Village…" — **Peter & Laura**

The full texts are in [`pages/pages/testimonials.md`](pages/pages/testimonials.md).

## Areas (16 guides today; these become `tenants/jw-group/content/areas/`)

| Slug today | Area | What the guide says (short) |
|---|---|---|
| `telluride` | Town of Telluride | History from the Ute summer grounds through the 1875 gold claims and 1878 founding to the resort town; culture, outdoors, dining, market (1,452 words) |
| `mountain-village-core` | Mountain Village Core | 9,500 ft; incorporated 1995; European-style village with hotels, condos, lifts, an ice rink and golf; pedestrian-dense; free gondola |
| `mountain-village` | Mountain Village (outside the core) | Larger homes, privacy, golf and ski-in/ski-out; master HOA with Dial-A-Ride to the gondola |
| `east-telluride-valley` | East Telluride Valley | Toward the box canyon and Bridal Veil Falls; large lots; looser design rules than town |
| `lawson-hill` | Lawson Hill | Developed in 1992; mixed-use; many deed-restricted local homes; transit, services, brewery, fields |
| `aldasorogrey-head-airport-valley` | Aldasoro / Gray Head / Airport | Airport at 9,078 ft with Denver Air Connection service; Gray Head is 885 acres with 35-acre minimum parcels, Wilson Range views, trails |
| `wilson-mesa` | Wilson Mesa | Ranch retreats |
| `turkey-creek` | Turkey Creek Mesa | Ski Ranches, The Preserve and others |
| `mesas` | The Mesas | Overview |
| `placervillesawpit` | Placerville / Sawpit | Western Slope retreats down-valley |
| `ophir-valley` | Ophir Valley | High-alpine valley south of town |
| `norwood` | Norwood | A base for homes and land **(the page is mostly Census and Walk Score widgets; rewrite it)** |
| `ridgway` | Ridgway | Relocation buyers |
| `log-hill-mesa` | Log Hill Mesa | Near Ridgway |
| `ouray` | Ouray | Second homes |
| `cornerstone-golf-club` | Cornerstone Golf Club | Near Montrose (84 words, thin) |

Search filters in the PoC's tenant config today: Telluride, Mountain Village,
Ski Ranches, Aldasoro, Lawson Hill, Placerville, Ophir, Sawpit, Norwood. The
list grows to match the guides above: Ridgway, Ouray, Log Hill Mesa, Wilson Mesa,
East Telluride Valley.

## Pages to carry over

| Page | Today | On the new site |
|---|---|---|
| Home | Hero, team, stats, testimonials, differentiators, featured, Forbes block, blog teaser, magazine, VIP form | Rebuilt (see `docs/PLAN.md`) |
| Team + 6 agent pages | Bios, license numbers, their listings | `/team`, `/team/<slug>` with `Person` schema and live listings |
| Buyer's Guide (10 steps), Seller's Guide (8 steps) | Long generic text | Rewritten, Telluride-specific (STR rules, deed restrictions, HARC, snowmelt) |
| Home Valuation | AVM form plus copy | Lead form, with a comparable-sales draft for the agent (M6) |
| VIP Listings | "Get VIP access to homes before they hit the market" form | Saved search + alerts |
| Market Report | Quarterly, last one Q1 2025 | Monthly, generated by the market reporter and approved by a principal |
| Activities | Seasonal guide (summer, fall, winter, festivals, sponsors) | Area guide sections |
| Significant Sales | 67 sold properties | Closed-sales gallery, if the MLS permits it |
| Four Seasons (Brochure/Renderings PDFs) | Off-site PDFs | A project page **(what is the Four Seasons project's status, and are the materials cleared for web?)** |
| FAQ (PDF, Dec 2024) | Off-site PDF | FAQ page |
| As Seen In, Testimonials, Contact, Privacy | As listed | Carried over |
| Remodeling, Buyer Agency FAQs, Ohio/Kentucky Exclusive, Fly Fishing Contest | Empty | Drop, or supply content |

## Compliance text found on the site

- Footer: "All information is deemed reliable but not guaranteed and should be independently reviewed and verified."
- IDX listing pages: "All information deemed reliable but not guaranteed and should be independently verified. All properties are subject to prior sale, change or withdrawal. Neither listing broker(s) nor JW Group shall be responsible for any typographical errors, misinformation, misprints and shall be held totally harmless." Plus "Courtesy of <office>, <agent>", "MLS® ID <n>" and "The data was last updated on <date>".
- Lead consent: "I agree to be contacted by JW Group via call, email, and text for real estate services. To opt out, you can reply 'stop' at any time or reply 'help' for assistance. You can also click the unsubscribe link in the emails. Message and data rates may apply. Message frequency may vary."
- Lead form "Interested in…" options: Selling & Buying, Selling, Buying, Renting, Investing, Area Information, Other.

## Brand look today (a starting point, not a rule)

- Colors: near-black `#151515` / `#211f1f`, bronze `#897451`, champagne `#ccb091`,
  warm paper `#eeede9`, grey `#848484`.
- Fonts: Inter (UI) and M PLUS 1. There's no serif. The new design adds a refined
  serif for headings (license and pairing to be confirmed in M2).
- Imagery: full-bleed mountain photography with dark overlays (40–65%).
