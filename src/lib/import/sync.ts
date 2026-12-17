import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { propertyTypes, towns, type ListingStatus } from "@/config/listing-options";
import { toUsd } from "@/lib/format";
import { alterEstate } from "./adapters/alterestate";
import { easyBroker } from "./adapters/easybroker";
import { xmlFeed } from "./adapters/feed";
import { wasi } from "./adapters/wasi";
import { website } from "./adapters/website";
import { guessLanguage } from "./normalize";
import { ImportError, type Adapter, type ImportedListing, type ListingSource, type SourceKind, type SyncCounts } from "./types";

const adapters: Record<SourceKind, Adapter> = {
  alterestate: alterEstate,
  easybroker: easyBroker,
  wasi,
  xml_feed: xmlFeed,
  website,
};

/** Marks a listing that disappeared from its source, so it comes back if it reappears. */
const REMOVED = "removed";
const MAX_LISTINGS_PER_SOURCE = 2000;

type Existing = {
  id: string;
  external_id: string;
  import_hash: string | null;
  import_locked: boolean;
  needs_review: boolean;
  status: ListingStatus;
};

function townName(code: string, lang: "es" | "en") {
  return towns.find((t) => t.code === code)?.label[lang] ?? code;
}

/** The database row for an imported listing, and whether the agent must complete it. */
export function buildRow(item: ImportedListing, ownerId: string) {
  const needsReview = !item.dealType || !item.price || !item.town || !item.propertyType || !!item.guessed;
  const dealType = item.dealType ?? "sale";
  const propertyType = item.propertyType ?? "house";
  const currency = item.currency ?? "USD";
  const price = item.price ?? 0;
  const town = item.town ?? "";

  let titleEs = item.titleEs?.trim() || "";
  let titleEn = item.titleEn?.trim() || "";
  if (item.title?.trim()) {
    if (guessLanguage(`${item.title} ${item.description ?? ""}`) === "en") titleEn ||= item.title.trim();
    else titleEs ||= item.title.trim();
  }
  let descEs = item.descriptionEs?.trim() || "";
  let descEn = item.descriptionEn?.trim() || "";
  if (item.description?.trim()) {
    if (guessLanguage(item.description) === "en") descEn ||= item.description.trim();
    else descEs ||= item.description.trim();
  }
  if (!titleEs && !titleEn) {
    const where = town ? ` en ${townName(town, "es")}` : "";
    titleEs = `${propertyTypes[propertyType].es} ${dealType === "rent" ? "en alquiler" : "en venta"}${where}`;
    titleEn = `${propertyTypes[propertyType].en} for ${dealType === "rent" ? "rent" : "sale"}${town ? ` in ${townName(town, "en")}` : ""}`;
  }

  const row = {
    owner_id: ownerId,
    deal_type: dealType,
    property_type: propertyType,
    price,
    currency,
    price_usd: toUsd(price, currency),
    town,
    neighbourhood: item.neighbourhood?.trim().slice(0, 80) || null,
    lat: item.lat != null && item.lng != null ? item.lat : null,
    lng: item.lat != null && item.lng != null ? item.lng : null,
    location_approximate: true,
    bedrooms: item.bedrooms != null && item.bedrooms < 100 ? item.bedrooms : null,
    bathrooms: item.bathrooms != null && item.bathrooms < 100 ? item.bathrooms : null,
    built_m2: item.builtM2 ?? null,
    lot_m2: item.lotM2 ?? null,
    floors: item.floors != null && item.floors < 200 ? item.floors : null,
    year_built: item.yearBuilt != null && item.yearBuilt >= 1800 && item.yearBuilt <= 2100 ? item.yearBuilt : null,
    furnished: item.furnished ?? null,
    // Feeds don't carry DR title details. Rentals never show them.
    title_status: "unknown",
    title_in_seller_name: null,
    confotur: false,
    hoa_monthly_usd: item.hoaMonthlyUsd ?? null,
    amenities: item.amenities ?? [],
    title_es: titleEs.slice(0, 120),
    title_en: titleEn.slice(0, 120),
    description_es: descEs.slice(0, 5000),
    description_en: descEn.slice(0, 5000),
    external_url: item.url?.slice(0, 500) ?? null,
    needs_review: needsReview,
  };
  const photos = item.photos.slice(0, 30);
  const hash = createHash("sha1").update(JSON.stringify({ row, photos, status: item.status ?? null })).digest("hex");
  return { row, photos, hash, needsReview };
}

/** Replace a listing's imported photos (URLs), keeping photos the agent uploaded. */
async function replacePhotos(db: SupabaseClient, listingId: string, photos: string[]) {
  const { data: current } = await db.from("listing_photos").select("id, storage_path, sort").eq("listing_id", listingId);
  const imported = (current ?? []).filter((p) => /^https?:\/\//.test(p.storage_path));
  const uploaded = (current ?? []).filter((p) => !/^https?:\/\//.test(p.storage_path));
  if (imported.length) await db.from("listing_photos").delete().in("id", imported.map((p) => p.id));
  if (photos.length) {
    const { error } = await db.from("listing_photos").insert(photos.map((storage_path, sort) => ({ listing_id: listingId, storage_path, sort })));
    if (error) throw new Error(`photos: ${error.message}`);
  }
  // Uploaded photos go after the imported ones.
  for (const [i, p] of uploaded.entries()) {
    if (p.sort !== photos.length + i) await db.from("listing_photos").update({ sort: photos.length + i }).eq("id", p.id);
  }
}

export type SyncResult = { ok: boolean; status: "ok" | "error" | "partial"; message: string; counts: SyncCounts };

/**
 * Read one source and create, update or hide the agent's listings to match it.
 * `db` is either the signed-in agent's client ("Sync now") or the admin client (daily run).
 */
export async function syncSource(db: SupabaseClient, source: ListingSource, deadline: number): Promise<SyncResult> {
  const counts: SyncCounts = { found: 0, created: 0, updated: 0, unchanged: 0, removed: 0, needsReview: 0, skipped: 0 };
  const startedAt = new Date().toISOString();
  let status: SyncResult["status"] = "ok";
  let message = "";

  try {
    const { data: owner } = await db.from("profiles").select("suspended").eq("id", source.owner_id).maybeSingle();
    if (!owner) throw new ImportError("Account not found.");
    if (owner.suspended) throw new ImportError("This account is suspended.");

    const result = await adapters[source.kind](source, deadline);
    // The same property can appear twice in a feed; keep the first.
    const seen = new Set<string>();
    const items = result.items.filter((i) => !seen.has(i.externalId) && seen.add(i.externalId)).slice(0, MAX_LISTINGS_PER_SOURCE);
    counts.found = items.length;
    let complete = result.complete && result.items.length <= MAX_LISTINGS_PER_SOURCE;

    const { data: existingRows, error: exErr } = await db
      .from("listings")
      .select("id, external_id, import_hash, import_locked, needs_review, status")
      .eq("source_id", source.id);
    if (exErr) throw new Error(exErr.message);
    const existing = new Map((existingRows as Existing[]).map((e) => [e.external_id, e]));

    for (const item of items) {
      if (Date.now() > deadline) {
        complete = false;
        break;
      }
      const ex = existing.get(item.externalId);
      if (ex?.import_locked) {
        counts.unchanged++;
        continue;
      }
      const { row, photos, hash, needsReview } = buildRow(item, source.owner_id);
      if (needsReview) counts.needsReview++;
      if (ex && ex.import_hash === hash) {
        counts.unchanged++;
        continue;
      }

      const defaultStatus: ListingStatus = needsReview || source.publish_mode === "draft" ? "draft" : (item.status ?? "live");
      let nextStatus: ListingStatus;
      if (!ex || ex.import_hash === REMOVED) nextStatus = defaultStatus;
      else if (needsReview) nextStatus = "draft";
      else if (item.status) nextStatus = item.status;
      // Was waiting for details that have now arrived.
      else if (ex.needs_review && ex.status === "draft") nextStatus = defaultStatus;
      // Available again in the CRM after being sold, rented or under offer.
      else if (ex.status !== "draft" && ex.status !== "live") nextStatus = "live";
      else nextStatus = ex.status;

      const full = { ...row, status: nextStatus, source_id: source.id, external_id: item.externalId, import_hash: hash };
      try {
        let listingId = ex?.id;
        if (ex) {
          const { error } = await db.from("listings").update(full).eq("id", ex.id);
          if (error) throw new Error(error.message);
          counts.updated++;
        } else {
          const { data, error } = await db.from("listings").insert({ ...full, last_confirmed_at: startedAt }).select("id").single();
          if (error || !data) throw new Error(error?.message ?? "insert failed");
          listingId = data.id;
          counts.created++;
        }
        await replacePhotos(db, listingId!, photos);
      } catch (e) {
        counts.skipped++;
        if (!message) message = `Some listings could not be saved: ${e instanceof Error ? e.message : String(e)}`;
        // Clear the hash so the next run tries again.
        if (ex) await db.from("listings").update({ import_hash: null }).eq("id", ex.id);
      }
    }

    // Hide listings that are no longer in the source, but only after a full, non-empty read.
    if (complete && items.length) {
      for (const ex of existing.values()) {
        if (seen.has(ex.external_id) || ex.import_locked || ex.import_hash === REMOVED) continue;
        await db.from("listings").update({ status: "draft", import_hash: REMOVED }).eq("id", ex.id);
        counts.removed++;
      }
    } else if (!items.length && existing.size) {
      status = "error";
      message = "The source returned no listings, so nothing was changed.";
    }

    if (status === "ok" && (!complete || counts.skipped)) {
      status = "partial";
      message ||= "Not everything could be read this time. The rest follows on the next run.";
    }
    if (result.warnings.length) message = [message, ...result.warnings].filter(Boolean).join(" ");
  } catch (e) {
    status = "error";
    message = e instanceof ImportError ? e.message : `Unexpected error: ${e instanceof Error ? e.message : String(e)}`;
    if (!(e instanceof ImportError)) console.error("import failed", source.id, e);
  }

  await db
    .from("listing_sources")
    .update({
      last_run_at: startedAt,
      ...(status !== "error" ? { last_success_at: new Date().toISOString() } : {}),
      last_status: status,
      last_message: message.slice(0, 500) || null,
      last_counts: counts,
    })
    .eq("id", source.id);

  return { ok: status !== "error", status, message, counts };
}
