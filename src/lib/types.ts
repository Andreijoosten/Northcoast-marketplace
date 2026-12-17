import type {
  Amenity,
  Currency,
  DealType,
  Furnished,
  KitchenType,
  ListingStatus,
  PropertyType,
  TitleStatus,
} from "@/config/listing-options";

/** One row of the `listings` table, as the website uses it. */
export type Listing = {
  id: string;
  owner_id: string;
  status: ListingStatus;
  deal_type: DealType;
  property_type: PropertyType;
  price: number;
  currency: Currency;
  price_usd: number;
  price_negotiable: boolean;
  town: string;
  neighbourhood: string | null;
  lat: number | null;
  lng: number | null;
  location_approximate: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  built_m2: number | null;
  lot_m2: number | null;
  floors: number | null;
  year_built: number | null;
  kitchen_type: KitchenType | null;
  has_living_room: boolean;
  has_dining_room: boolean;
  furnished: Furnished | null;
  title_status: TitleStatus;
  title_in_seller_name: boolean | null;
  confotur: boolean;
  hoa_monthly_usd: number | null;
  rent_deposit: number | null;
  rent_min_months: number | null;
  beach_distance_m: number | null;
  amenities: Amenity[];
  title_es: string;
  title_en: string;
  description_es: string;
  description_en: string;
  contact_whatsapp: string | null;
  created_at: string;
  updated_at: string;
  last_confirmed_at: string;
  /** Hidden from the public site by an admin. */
  admin_hidden?: boolean;
  /** Set when the listing was imported from a CRM, feed or website. */
  source_id?: string | null;
  external_url?: string | null;
  /** Imported without a price, town or deal type: a draft the agent must complete. */
  needs_review?: boolean;
  /** Edited here after import, so the daily import leaves it alone. */
  import_locked?: boolean;
};

export type ListingPhoto = {
  id: string;
  listing_id: string;
  storage_path: string;
  sort: number;
  /** Public URL, filled in by the data layer. */
  url: string;
};

export type Profile = {
  id: string;
  full_name: string | null;
  agency_name: string | null;
  role: "agent" | "owner" | "admin";
  whatsapp: string | null;
  languages: string[];
  bio: string | null;
  /** Suspended by an admin: listings hidden, cannot post or edit. */
  suspended?: boolean;
};

export type ListingWithPhotos = Listing & {
  photos: ListingPhoto[];
  owner: (Pick<Profile, "full_name" | "agency_name" | "whatsapp" | "languages"> & { role?: Profile["role"] }) | null;
};

export type SearchFilters = {
  deal?: DealType;
  town?: string;
  neighbourhood?: string;
  type?: PropertyType;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  minBuilt?: number;
  minLot?: number;
  titled?: boolean;
  amenity?: Amenity[];
  q?: string;
  sort?: "newest" | "price_asc" | "price_desc";
  page?: number;
};

export const PAGE_SIZE = 24;
