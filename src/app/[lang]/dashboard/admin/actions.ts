"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n";
import { getAdminProfile, LISTINGS_TAG } from "@/lib/data";
import { PHOTO_BUCKET } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim().slice(0, 200);
}

/** Checks the visitor is an admin. The database checks again on every change. */
async function requireAdmin(fd: FormData) {
  const lang = hasLocale(str(fd, "lang")) ? str(fd, "lang") : "en";
  const admin = await getAdminProfile();
  if (!admin) redirect(`/${lang}/dashboard`);
  const back = str(fd, "back").startsWith(`/${lang}/dashboard/admin`) ? str(fd, "back") : `/${lang}/dashboard/admin`;
  return { supabase: await createClient(), admin, lang, back };
}

function withResult(back: string, ok: boolean) {
  const url = new URL(back, "http://x");
  url.searchParams.set("result", ok ? "ok" : "error");
  return url.pathname + url.search;
}

export async function setListingHidden(fd: FormData) {
  const { supabase, back } = await requireAdmin(fd);
  const { data, error } = await supabase
    .from("listings")
    .update({ admin_hidden: fd.get("hidden") === "1" })
    .eq("id", str(fd, "id"))
    .select("id");
  if (error) console.error("admin hide failed", error);
  updateTag(LISTINGS_TAG);
  redirect(withResult(back, !error && !!data?.length));
}

export async function adminDeleteListing(fd: FormData) {
  const { supabase, back } = await requireAdmin(fd);
  const id = str(fd, "id");
  const { data: photos } = await supabase.from("listing_photos").select("storage_path").eq("listing_id", id);
  const { data, error } = await supabase.from("listings").delete().eq("id", id).select("id");
  if (error) console.error("admin delete failed", error);
  if (!error && photos?.length) await supabase.storage.from(PHOTO_BUCKET).remove(photos.map((p) => p.storage_path));
  updateTag(LISTINGS_TAG);
  redirect(withResult(back, !error && !!data?.length));
}

export async function setAccountSuspended(fd: FormData) {
  const { supabase, admin, back } = await requireAdmin(fd);
  const id = str(fd, "id");
  // An admin cannot suspend themselves by accident.
  if (id === admin.id) redirect(withResult(back, false));
  const { data, error } = await supabase
    .from("profiles")
    .update({ suspended: fd.get("suspended") === "1" })
    .eq("id", id)
    .select("id");
  if (error) console.error("admin suspend failed", error);
  updateTag(LISTINGS_TAG);
  redirect(withResult(back, !error && !!data?.length));
}
