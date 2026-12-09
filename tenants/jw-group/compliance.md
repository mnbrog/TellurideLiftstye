# JW Group: MLS and compliance notes

Record here, with dates and who confirmed them, the rules the Telluride
Association of REALTORS® MLS gives in writing. Code enforces them; this file
is the source. The open items match `docs/OPEN_QUESTIONS.md` #7 to #12.

## Found on the current site (2026-12-08, not yet confirmed with the MLS)

- IDX listing pages: "All information deemed reliable but not guaranteed and
  should be independently verified. All properties are subject to prior sale,
  change or withdrawal. Neither listing broker(s) nor JW Group shall be
  responsible for any typographical errors, misinformation, misprints and
  shall be held totally harmless." Plus "Courtesy of <office>, <agent>",
  "MLS® ID <n>" and "The data was last updated on <date>".
- Footer: "All information is deemed reliable but not guaranteed and should be
  independently reviewed and verified."

## To confirm

- [ ] IDX disclaimer wording (then set `idx.confirmedWithMls: true` in `config.ts`)
- [ ] MLS logo or icon required? Where?
- [ ] Sold data and price history allowed? For how long? Only our own sales?
- [ ] Photo caching on our CDN allowed (refresh on change, delete on removal)?
- [ ] Required refresh interval (we plan 15 minutes) and "last updated" format
- [ ] Listing agent name: required? Co-mingling rules for our listings and others'?
- [ ] Does the feed carry room captions, `VirtualTourURLUnbranded`, HOA and tax fields?
