---
name: reso-mls-data
description: Use whenever code reads, syncs, stores or maps MLS listing data over the RESO Web API, including the replication job, listing fields, statuses and the Media resource.
---

# RESO MLS data

## Transport

- The RESO Web API is OData v4 over HTTPS with JSON. Auth is OAuth2 client
  credentials, or a fixed bearer token from the provider.
- Resources: `Property` (listings), `Media`, `Member`, `Office`, `OpenHouse`.
  Some providers nest `Media` inside `Property` and some need `$expand=Media`.
  Support both.
- In OData strings, escape a `'` by doubling it. Build every `$filter` with a
  helper and never by gluing user input into a string.
- Page with `@odata.nextLink` when the server sends one, otherwise `$top`/`$skip`.
  Respect rate limits: back off on 429 with jitter, and honor `Retry-After`.

## Replication (the default)

- Incremental sync: `ModificationTimestamp gt <last high-water mark>`, ordered
  ascending. Store the high-water mark only after a page is committed.
- Nightly reconciliation: fetch every `ListingKey` the feed currently allows,
  then delete local rows that aren't in it. This is how withdrawn, expired
  and opted-out listings leave the site.
- Upsert by `ListingKey`, and keep `OriginatingSystemName` when several MLSs are mixed.
- Media: re-sync when `PhotosChangeTimestamp` (or the Media
  `ModificationTimestamp`) changes.

## Normalized listing

Map RESO fields to one internal type and use it everywhere. Never let raw
RESO field names leak into the UI.

| Internal | RESO |
|---|---|
| id | ListingKey |
| mlsNumber | ListingId |
| status | StandardStatus (Active, Active Under Contract, Pending, Closed, …) |
| price | ListPrice; ClosePrice when Closed |
| address | UnparsedAddress, or StreetNumber + StreetName + UnitNumber |
| city / zip / subdivision | City / PostalCode / SubdivisionName |
| type | PropertyType + PropertySubType → Single Family, Condo, Land, Commercial |
| beds / baths / sqft / acres / yearBuilt | BedroomsTotal / BathroomsTotalInteger / LivingArea / LotSizeAcres / YearBuilt |
| lat / lng | Latitude / Longitude |
| remarks | PublicRemarks (never PrivateRemarks) |
| listOffice / listAgent | ListOfficeName / ListAgentFullName |
| display flags | InternetEntireListingDisplayYN, InternetAddressDisplayYN, InternetAutomatedValuationDisplayYN, InternetConsumerCommentYN |
| updatedAt | ModificationTimestamp |

## Never

- Show `PrivateRemarks`, showing instructions, lockbox or owner fields publicly.
- Show a listing whose `InternetEntireListingDisplayYN` is false.
- Show the street address when `InternetAddressDisplayYN` is false. Show the
  area only, and fuzz the map pin (see `maps-location`).

## Testing

- Keep the fake OData server from `test/reso.test.js`. Extend it for each new
  query feature: OAuth, nextLink, 429, a missing Media resource.
- `pnpm check:mls` must report field coverage for a real feed with nothing
  more than credentials.
