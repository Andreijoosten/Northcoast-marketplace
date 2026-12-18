"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  amenities,
  dealTypes,
  furnishedOptions,
  kitchenTypes,
  listingStatuses,
  propertyTypes,
  titleStatuses,
  towns,
  type ListingStatus,
} from "@/config/listing-options";
import { hasLocale, getDictionary } from "@/i18n";
import { LISTINGS_TAG } from "@/lib/data";
import { toUsd } from "@/lib/format";
import { inNorthCoast } from "@/lib/geo";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: boolean };

const MAX_PHOTOS = 30;

function str(fd: FormData, key: string, max = 200) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}
function numOrNull(fd: FormData, key: string) {
  const s = str(fd, key).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
function intOrNull(fd: FormData, key: string) {
  const n = numOrNull(fd, key);
  return n == null ? null : Math.round(n);
}
function coord(fd: FormData, key: string, limit: number) {
  const s = str(fd, key).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
}
function oneOf<T extends string>(value: string, options: Record<T, unknown>): T | null {
  return value in options ? (value as T) : null;
}

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/en/login");
  return { supabase, user: data.user };
}

/** Create or update a listing from the listing form. */
export async function saveListing(_prev: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(str(fd, "lang")) ? (str(fd, "lang") as "es" | "en") : "en";
  const t = getDictionary(lang).form;
  const { supabase, user } = await requireUser();

  const { data: me } = await supabase.from("profiles").select("suspended").eq("id", user.id).maybeSingle();
  if (me?.suspended) return { error: getDictionary(lang).dashboard.suspendedNotice };

  const id = str(fd, "id");
  let town: { code: string } | undefined = towns.find((x) => x.code === str(fd, "town"));
  // An imported listing may keep a town that is not on our list yet.
  if (!town && id && str(fd, "town")) {
    const { data: cur } = await supabase.from("listings").select("town").eq("id", id).eq("owner_id", user.id).maybeSingle();
    if (cur?.town && cur.town === str(fd, "town")) town = { code: cur.town };
  }
  const price = numOrNull(fd, "price");
  const currency = str(fd, "currency") === "DOP" ? "DOP" : "USD";
  const title_es = str(fd, "title_es", 120);
  const title_en = str(fd, "title_en", 120);
  if (!town || price == null || (!title_es && !title_en)) return { error: t.errorRequired };

  const intent = str(fd, "intent");
  const requestedStatus = oneOf<ListingStatus>(str(fd, "status"), listingStatuses);
  const status: ListingStatus = intent === "draft" ? "draft" : (requestedStatus ?? "live");

  const lat = coord(fd, "lat", 90);
  const lng = coord(fd, "lng", 180);
  const neighbourhood = str(fd, "neighbourhood", 80);

  const isRent = str(fd, "deal_type") === "rent";

  const row = {
    owner_id: user.id,
    status,
    deal_type: oneOf(str(fd, "deal_type"), dealTypes) ?? "sale",
    property_type: oneOf(str(fd, "property_type"), propertyTypes) ?? "house",
    price,
    currency,
    price_usd: toUsd(price, currency),
    price_negotiable: fd.get("price_negotiable") === "on",
    town: town.code,
    neighbourhood: neighbourhood || null,
    // Points outside the North Coast (often a laptop's rough "current location") are dropped.
    lat: lat != null && lng != null && inNorthCoast(lat, lng) ? lat : null,
    lng: lat != null && lng != null && inNorthCoast(lat, lng) ? lng : null,
    location_approximate: fd.get("location_approximate") === "on",
    bedrooms: intOrNull(fd, "bedrooms"),
    bathrooms: numOrNull(fd, "bathrooms"),
    built_m2: numOrNull(fd, "built_m2"),
    lot_m2: numOrNull(fd, "lot_m2"),
    floors: intOrNull(fd, "floors"),
    year_built: intOrNull(fd, "year_built"),
    kitchen_type: oneOf(str(fd, "kitchen_type"), kitchenTypes),
    has_living_room: fd.get("has_living_room") === "on",
    has_dining_room: fd.get("has_dining_room") === "on",
    furnished: oneOf(str(fd, "furnished"), furnishedOptions),
    // Title details only apply to sales; rentals store "not stated".
    title_status: isRent ? "unknown" : (oneOf(str(fd, "title_status"), titleStatuses) ?? "unknown"),
    title_in_seller_name: isRent
      ? null
      : str(fd, "title_in_seller_name") === "yes"
        ? true
        : str(fd, "title_in_seller_name") === "no"
          ? false
          : null,
    confotur: !isRent && fd.get("confotur") === "on",
    hoa_monthly_usd: numOrNull(fd, "hoa_monthly_usd"),
    rent_deposit: numOrNull(fd, "rent_deposit"),
    rent_min_months: intOrNull(fd, "rent_min_months"),
    beach_distance_m: intOrNull(fd, "beach_distance_m"),
    amenities: fd.getAll("amenities").map(String).filter((a) => a in amenities),
    title_es,
    title_en,
    description_es: str(fd, "description_es", 5000),
    description_en: str(fd, "description_en", 5000),
    contact_whatsapp: str(fd, "contact_whatsapp", 30).replace(/\D/g, "") || null,
  };

  // Imported listings: saving here stops the daily import from overwriting the agent's changes.
  let existingPhotos: string[] = [];
  let imported = false;
  if (id) {
    const { data: current } = await supabase
      .from("listings")
      .select("source_id, photos:listing_photos(storage_path)")
      .eq("id", id)
      .eq("owner_id", user.id)
      .maybeSingle();
    imported = !!current?.source_id;
    existingPhotos = ((current?.photos as { storage_path: string }[] | null) ?? []).map((p) => p.storage_path);
  }
  const fullRow = imported ? { ...row, import_locked: true, needs_review: false } : row;

  // Photo paths uploaded by the browser, in display order. Only accept files in this user's folder,
  // or photo links the listing already had (imported photos).
  let photos: string[] = [];
  try {
    photos = (JSON.parse(str(fd, "photos", 60000) || "[]") as unknown[])
      .map(String)
      .filter((p) => (p.startsWith(`${user.id}/`) && !p.includes("..")) || (/^https:\/\//.test(p) && existingPhotos.includes(p)))
      .slice(0, MAX_PHOTOS);
  } catch {
    photos = [];
  }

  let listingId = id;
  if (id) {
    const { error } = await supabase.from("listings").update(fullRow).eq("id", id).eq("owner_id", user.id);
    if (error) {
      console.error("update listing failed", error);
      return { error: `${t.errorGeneric} (${error.message})` };
    }
  } else {
    const { data, error } = await supabase.from("listings").insert(row).select("id").single();
    if (error || !data) {
      console.error("insert listing failed", error);
      return { error: `${t.errorGeneric}${error ? ` (${error.message})` : ""}` };
    }
    listingId = data.id;
  }

  // Replace the photo list, then delete files that are no longer used.
  const { data: oldPhotos } = await supabase.from("listing_photos").select("storage_path").eq("listing_id", listingId);
  await supabase.from("listing_photos").delete().eq("listing_id", listingId);
  if (photos.length) {
    const { error } = await supabase
      .from("listing_photos")
      .insert(photos.map((storage_path, sort) => ({ listing_id: listingId, storage_path, sort })));
    if (error) {
      console.error("insert photos failed", error);
      return { error: `${t.errorPhotos} (${error.message})` };
    }
  }
  const unused = (oldPhotos ?? []).map((p) => p.storage_path).filter((p) => !photos.includes(p) && !/^https?:\/\//.test(p));
  if (unused.length) await supabase.storage.from(PHOTO_BUCKET).remove(unused);

  updateTag(LISTINGS_TAG);
  redirect(`/${lang}/dashboard?saved=1`);
}

export async function deleteListing(fd: FormData) {
  const { supabase, user } = await requireUser();
  const id = str(fd, "id");
  const lang = hasLocale(str(fd, "lang")) ? str(fd, "lang") : "en";
  const { data: photos } = await supabase.from("listing_photos").select("storage_path").eq("listing_id", id);
  const { error } = await supabase.from("listings").delete().eq("id", id).eq("owner_id", user.id);
  const files = (photos ?? []).map((p) => p.storage_path).filter((p) => !/^https?:\/\//.test(p));
  if (!error && files.length) await supabase.storage.from(PHOTO_BUCKET).remove(files);
  updateTag(LISTINGS_TAG);
  redirect(`/${lang}/dashboard`);
}

export async function updateListingStatus(fd: FormData) {
  const { supabase, user } = await requireUser();
  const id = str(fd, "id");
  const lang = hasLocale(str(fd, "lang")) ? str(fd, "lang") : "en";
  const status = oneOf<ListingStatus>(str(fd, "status"), listingStatuses);
  const reconfirm = fd.get("reconfirm") === "1";
  const patch: Record<string, unknown> = {};
  if (status) patch.status = status;
  if (reconfirm) patch.last_confirmed_at = new Date().toISOString();
  if (Object.keys(patch).length) await supabase.from("listings").update(patch).eq("id", id).eq("owner_id", user.id);
  updateTag(LISTINGS_TAG);
  redirect(`/${lang}/dashboard?updated=1`);
}

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const accountType = str(fd, "account_type");
  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  // Owners and agents can switch between the two; an admin keeps their role.
  const role = me?.role !== "admin" && (accountType === "owner" || accountType === "agent") ? accountType : undefined;
  const languages = fd.getAll("languages").map(String).filter((l) => ["es", "en", "fr", "de", "it", "ru"].includes(l));
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: str(fd, "full_name", 100) || null,
      agency_name: str(fd, "agency_name", 100) || null,
      whatsapp: str(fd, "whatsapp", 30).replace(/\D/g, "") || null,
      bio: str(fd, "bio", 1000) || null,
      languages: languages.length ? languages : ["es"],
      ...(role ? { role } : {}),
    })
    .eq("id", user.id);
  if (error) return { error: error.message };
  updateTag(LISTINGS_TAG);
  return { ok: true };
}

export async function signOut(fd: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const lang = hasLocale(str(fd, "lang")) ? str(fd, "lang") : "en";
  redirect(`/${lang}`);
}
