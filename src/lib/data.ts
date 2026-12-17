import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { demoListings } from "./demo-data";
import { isDemoMode, photoPublicUrl } from "./supabase/env";
import { createClient, createPublicClient } from "./supabase/server";
import { PAGE_SIZE, type ListingWithPhotos, type Profile, type SearchFilters } from "./types";

/** Statuses a visitor can see. Sold/rented stay viewable by link but leave search. */
const SEARCHABLE = ["live", "under_offer"];
const VIEWABLE = ["live", "under_offer", "sold", "rented"];

const LISTING_SELECT =
  "*, photos:listing_photos(id, listing_id, storage_path, sort), owner:profiles(full_name, agency_name, whatsapp, languages, role)";

export const LISTINGS_TAG = "listings";

type Row = Omit<ListingWithPhotos, "photos"> & { photos: Omit<ListingWithPhotos["photos"][number], "url">[] | null };

function withUrls(row: Row): ListingWithPhotos {
  const photos = (row.photos ?? [])
    .slice()
    .sort((a, b) => a.sort - b.sort)
    .map((p) => ({ ...p, url: photoPublicUrl(p.storage_path) }));
  return { ...row, amenities: row.amenities ?? [], photos };
}

/** Keep letters, digits, spaces and accents only, so the keyword can't break the query. */
function cleanKeyword(q: string) {
  return q.replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
}

function matchesDemo(l: ListingWithPhotos, f: SearchFilters) {
  if (!SEARCHABLE.includes(l.status)) return false;
  if (f.deal && l.deal_type !== f.deal) return false;
  if (f.town && l.town !== f.town) return false;
  if (f.neighbourhood && l.neighbourhood !== f.neighbourhood) return false;
  if (f.type && l.property_type !== f.type) return false;
  if (f.minPrice && l.price_usd < f.minPrice) return false;
  if (f.maxPrice && l.price_usd > f.maxPrice) return false;
  if (f.minBeds && (l.bedrooms ?? 0) < f.minBeds) return false;
  if (f.minBuilt && (l.built_m2 ?? 0) < f.minBuilt) return false;
  if (f.minLot && (l.lot_m2 ?? 0) < f.minLot) return false;
  if (f.titled && f.deal !== "rent" && l.title_status !== "certificate_deslinde") return false;
  if (f.amenity && !f.amenity.every((a) => l.amenities.includes(a))) return false;
  if (f.q) {
    const hay = `${l.title_es} ${l.title_en} ${l.neighbourhood ?? ""} ${l.description_es} ${l.description_en}`.toLowerCase();
    if (!cleanKeyword(f.q).toLowerCase().split(" ").every((w) => hay.includes(w))) return false;
  }
  return true;
}

export async function searchListings(f: SearchFilters): Promise<{ items: ListingWithPhotos[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  const page = f.page ?? 1;
  const from = (page - 1) * PAGE_SIZE;

  if (isDemoMode) {
    let items = demoListings.filter((l) => matchesDemo(l, f));
    if (f.sort === "price_asc") items = items.sort((a, b) => a.price_usd - b.price_usd);
    else if (f.sort === "price_desc") items = items.sort((a, b) => b.price_usd - a.price_usd);
    return { items: items.slice(from, from + PAGE_SIZE), total: items.length };
  }

  const supabase = createPublicClient();
  let query = supabase.from("listings").select(LISTING_SELECT, { count: "exact" }).in("status", SEARCHABLE);
  if (f.deal) query = query.eq("deal_type", f.deal);
  if (f.town) query = query.eq("town", f.town);
  if (f.neighbourhood) query = query.eq("neighbourhood", f.neighbourhood);
  if (f.type) query = query.eq("property_type", f.type);
  if (f.minPrice) query = query.gte("price_usd", f.minPrice);
  if (f.maxPrice) query = query.lte("price_usd", f.maxPrice);
  if (f.minBeds) query = query.gte("bedrooms", f.minBeds);
  if (f.minBuilt) query = query.gte("built_m2", f.minBuilt);
  if (f.minLot) query = query.gte("lot_m2", f.minLot);
  if (f.titled && f.deal !== "rent") query = query.eq("title_status", "certificate_deslinde");
  if (f.amenity) query = query.contains("amenities", f.amenity);
  if (f.q) {
    const k = cleanKeyword(f.q);
    if (k) {
      const like = `%${k}%`;
      query = query.or(
        `title_es.ilike.${like},title_en.ilike.${like},neighbourhood.ilike.${like},description_es.ilike.${like},description_en.ilike.${like}`,
      );
    }
  }
  if (f.sort === "price_asc") query = query.order("price_usd", { ascending: true });
  else if (f.sort === "price_desc") query = query.order("price_usd", { ascending: false });
  else query = query.order("created_at", { ascending: false });

  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) {
    console.error("searchListings failed", error);
    return { items: [], total: 0 };
  }
  return { items: (data as Row[]).map(withUrls), total: count ?? 0 };
}

export async function getLatestListings(limit = 6) {
  const { items } = await searchListings({ sort: "newest" });
  return items.slice(0, limit);
}

/** A single public listing, or null if it does not exist or is not public. */
export async function getListing(id: string): Promise<ListingWithPhotos | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(LISTINGS_TAG);

  if (isDemoMode) return demoListings.find((l) => l.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("id", id)
    .in("status", VIEWABLE)
    .maybeSingle();
  if (error) console.error("getListing failed", error);
  return data ? withUrls(data as Row) : null;
}

/* ---------- Signed-in agent ---------- */

export async function getCurrentUser() {
  if (isDemoMode) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getMyProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile) ?? null;
}

export async function getMyListings(): Promise<ListingWithPhotos[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });
  if (error) console.error("getMyListings failed", error);
  return ((data as Row[]) ?? []).map(withUrls);
}

/** One of the signed-in agent's own listings (any status), for editing. */
export async function getMyListing(id: string): Promise<ListingWithPhotos | null> {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  return data ? withUrls(data as Row) : null;
}

/** Ids and update times of all public listings, for the sitemap. */
export async function getSitemapListings(): Promise<{ id: string; updated_at: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LISTINGS_TAG);
  if (isDemoMode) return demoListings.map((l) => ({ id: l.id, updated_at: l.updated_at }));
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("listings")
    .select("id, updated_at")
    .in("status", SEARCHABLE)
    .order("updated_at", { ascending: false })
    .limit(5000);
  if (error) console.error("getSitemapListings failed", error);
  return data ?? [];
}

/* ---------- Admin ---------- */

export type AdminAccount = {
  id: string;
  email: string;
  full_name: string | null;
  agency_name: string | null;
  role: Profile["role"];
  suspended: boolean;
  created_at: string;
  listing_count: number;
};

/** The signed-in admin's profile, or null if the visitor is not an admin. */
export async function getAdminProfile(): Promise<Profile | null> {
  const profile = await getMyProfile();
  return profile && profile.role === "admin" && !profile.suspended ? profile : null;
}

/** Every account with its email. Only works for admins (checked in the database). */
export async function getAdminAccounts(): Promise<AdminAccount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_accounts");
  if (error) console.error("admin_list_accounts failed", error);
  return ((data as AdminAccount[]) ?? []).map((a) => ({ ...a, listing_count: Number(a.listing_count) }));
}

/** All listings, including drafts and hidden ones, newest first. Admins only (checked in the database). */
export async function getAdminListings(q?: string): Promise<ListingWithPhotos[]> {
  const supabase = await createClient();
  let query = supabase.from("listings").select(LISTING_SELECT).order("created_at", { ascending: false }).limit(300);
  const k = q ? cleanKeyword(q) : "";
  if (k) query = query.or(`title_es.ilike.%${k}%,title_en.ilike.%${k}%,neighbourhood.ilike.%${k}%`);
  const { data, error } = await query;
  if (error) console.error("getAdminListings failed", error);
  return ((data as Row[]) ?? []).map(withUrls);
}
