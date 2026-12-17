import type { Amenity, Currency, DealType, Furnished, ListingStatus, PropertyType } from "@/config/listing-options";

export const SOURCE_KINDS = ["alterestate", "easybroker", "wasi", "xml_feed", "website"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** One row of `listing_sources`. */
export type ListingSource = {
  id: string;
  owner_id: string;
  kind: SourceKind;
  label: string | null;
  url: string | null;
  api_key: string | null;
  account_id: string | null;
  publish_mode: "live" | "draft";
  active: boolean;
  last_run_at: string | null;
  last_success_at: string | null;
  last_status: "ok" | "error" | "partial" | null;
  last_message: string | null;
  last_counts: SyncCounts | null;
  created_at: string;
};

export type SyncCounts = {
  found: number;
  created: number;
  updated: number;
  unchanged: number;
  removed: number;
  needsReview: number;
  skipped: number;
};

/**
 * A listing as read from a CRM, feed or website, before it is saved.
 * Fields the source does not have stay null; the sync fills in safe defaults.
 */
export type ImportedListing = {
  /** Stable id in the source, so the same property is updated, not duplicated. */
  externalId: string;
  url?: string | null;
  dealType: DealType | null;
  propertyType: PropertyType | null;
  price: number | null;
  currency: Currency | null;
  /** Town name as written in the source (matched to our towns when possible). */
  town: string | null;
  neighbourhood?: string | null;
  lat?: number | null;
  lng?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  builtM2?: number | null;
  lotM2?: number | null;
  floors?: number | null;
  yearBuilt?: number | null;
  furnished?: Furnished | null;
  hoaMonthlyUsd?: number | null;
  amenities?: Amenity[];
  titleEs?: string | null;
  titleEn?: string | null;
  descriptionEs?: string | null;
  descriptionEn?: string | null;
  /** Text whose language is unknown; sorted into Spanish or English by the sync. */
  title?: string | null;
  description?: string | null;
  photos: string[];
  /** Some details were guessed from the page text: the agent should check before it goes live. */
  guessed?: boolean;
  /** Sold, rented or under offer in the source. Null means available. */
  status?: Exclude<ListingStatus, "draft" | "live"> | null;
};

/** What an adapter returns. `complete` is false when only part of the inventory could be read. */
export type FetchResult = {
  items: ImportedListing[];
  complete: boolean;
  warnings: string[];
};

export type Adapter = (source: ListingSource, deadline: number) => Promise<FetchResult>;

export class ImportError extends Error {}
