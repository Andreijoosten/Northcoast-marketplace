"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { LISTINGS_TAG } from "@/lib/data";
import { syncSource } from "@/lib/import/sync";
import { SOURCE_KINDS, type ListingSource, type SourceKind } from "@/lib/import/types";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type ImportFormState = { error?: string };

const MAX_SOURCES = 10;
/** A manual sync stops starting new work after this long (the page allows 300 s). */
const MANUAL_BUDGET_MS = 240_000;

function str(fd: FormData, key: string, max = 500) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}
function langOf(fd: FormData): Locale {
  const l = str(fd, "lang");
  return hasLocale(l) ? l : "en";
}

async function requireUser(lang: Locale) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/${lang}/login`);
  return { supabase, user: data.user };
}

function normaliseUrl(raw: string) {
  const s = raw.trim();
  if (!s) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function addSource(_prev: ImportFormState, fd: FormData): Promise<ImportFormState> {
  const lang = langOf(fd);
  const t = getDictionary(lang).imports;
  const { supabase, user } = await requireUser(lang);

  const kind = str(fd, "kind") as SourceKind;
  if (!SOURCE_KINDS.includes(kind)) return { error: t.errorRequired };
  const apiKey = str(fd, "api_key");
  const accountId = str(fd, "account_id", 100);
  const url = normaliseUrl(str(fd, "url"));
  if ((kind === "alterestate" || kind === "easybroker") && !apiKey) return { error: t.errorRequired };
  if (kind === "wasi" && (!apiKey || !accountId)) return { error: t.errorRequired };
  if ((kind === "xml_feed" || kind === "website") && !url) return { error: t.errorRequired };
  if (fd.get("owns") !== "on") return { error: t.errorOwns };

  const { count } = await supabase.from("listing_sources").select("id", { count: "exact", head: true }).eq("owner_id", user.id);
  if ((count ?? 0) >= MAX_SOURCES) return { error: t.errorLimit };

  const { data: source, error } = await supabase
    .from("listing_sources")
    .insert({
      owner_id: user.id,
      kind,
      label: str(fd, "label", 80) || null,
      url: kind === "xml_feed" || kind === "website" ? url : null,
      api_key: kind === "xml_feed" || kind === "website" ? null : apiKey,
      account_id: kind === "wasi" ? accountId : null,
      publish_mode: str(fd, "publish_mode") === "draft" ? "draft" : "live",
    })
    .select("*")
    .single();
  if (error || !source) return { error: error?.message ?? t.errorRequired };

  await syncSource(supabase, source as ListingSource, Date.now() + MANUAL_BUDGET_MS);
  updateTag(LISTINGS_TAG);
  redirect(`/${lang}/dashboard/imports?added=1`);
}

export async function syncNow(fd: FormData) {
  const lang = langOf(fd);
  const { supabase, user } = await requireUser(lang);
  const { data: source } = await supabase.from("listing_sources").select("*").eq("id", str(fd, "id")).eq("owner_id", user.id).maybeSingle();
  if (source) {
    await syncSource(supabase, source as ListingSource, Date.now() + MANUAL_BUDGET_MS);
    updateTag(LISTINGS_TAG);
  }
  redirect(`/${lang}/dashboard/imports?synced=1`);
}

export async function toggleSource(fd: FormData) {
  const lang = langOf(fd);
  const { supabase, user } = await requireUser(lang);
  await supabase.from("listing_sources").update({ active: str(fd, "active") === "1" }).eq("id", str(fd, "id")).eq("owner_id", user.id);
  redirect(`/${lang}/dashboard/imports`);
}

export async function removeSource(fd: FormData) {
  const lang = langOf(fd);
  const { supabase, user } = await requireUser(lang);
  const id = str(fd, "id");
  if (fd.get("remove_listings") === "on") {
    const { data: listings } = await supabase.from("listings").select("id").eq("source_id", id).eq("owner_id", user.id);
    const ids = (listings ?? []).map((l) => l.id);
    if (ids.length) {
      // Delete files the agent uploaded to these listings; imported photos are links, not files.
      const { data: photos } = await supabase.from("listing_photos").select("storage_path").in("listing_id", ids);
      const files = (photos ?? []).map((p) => p.storage_path).filter((p) => !/^https?:\/\//.test(p));
      await supabase.from("listings").delete().in("id", ids).eq("owner_id", user.id);
      if (files.length) await supabase.storage.from(PHOTO_BUCKET).remove(files);
    }
  }
  await supabase.from("listing_sources").delete().eq("id", id).eq("owner_id", user.id);
  updateTag(LISTINGS_TAG);
  redirect(`/${lang}/dashboard/imports?removed=1`);
}

/** Let the import update a listing again after the agent edited it here. */
export async function unlockListing(fd: FormData) {
  const lang = langOf(fd);
  const { supabase, user } = await requireUser(lang);
  await supabase.from("listings").update({ import_locked: false, import_hash: null }).eq("id", str(fd, "id")).eq("owner_id", user.id);
  redirect(`/${lang}/dashboard?updated=1`);
}
