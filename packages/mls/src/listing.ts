/**
 * The normalized listing used everywhere outside this package (see the
 * `reso-mls-data` skill). Raw RESO field names never leave packages/mls.
 */

export const listingStatuses = ["Active", "Active Under Contract", "Pending", "Closed"] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export const propertyTypes = ["Single Family", "Condo", "Land", "Commercial"] as const;
export type PropertyType = (typeof propertyTypes)[number];

export interface Listing {
  /** RESO ListingKey. */
  id: string;
  /** RESO ListingId, shown to the public as "MLS® #". */
  mlsNumber: string;
  status: ListingStatus;
  /** ListPrice, or ClosePrice when Closed. */
  price: number;
  address: string;
  city: string;
  state: string;
  zip: string;
  /** The tenant area this listing falls in (an `areas[].slug` from config), if any. */
  area: string | null;
  subdivision: string | null;
  propertyType: PropertyType;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  acres: number | null;
  yearBuilt: number | null;
  /** PublicRemarks only, never PrivateRemarks. */
  remarks: string;
  lat: number | null;
  lng: number | null;
  photoCount: number;
  listOffice: string;
  listAgent: string | null;
  listedAt: string;
  updatedAt: string;
  /** InternetAddressDisplayYN. When false, show the area only and fuzz the pin. */
  showAddress: boolean;
  /** True for invented sample listings, so the UI can say so. */
  sample: boolean;
}
