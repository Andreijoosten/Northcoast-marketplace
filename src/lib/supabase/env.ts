/**
 * Supabase connection settings, read from environment variables.
 * When they are missing, the site runs in "demo mode" with sample listings,
 * so it can be previewed before the database exists.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isDemoMode = !supabaseUrl || !supabaseKey;

export const PHOTO_BUCKET = "listing-photos";

export function photoPublicUrl(path: string) {
  if (path.startsWith("/") || path.startsWith("http")) return path; // demo images
  return `${supabaseUrl}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}
