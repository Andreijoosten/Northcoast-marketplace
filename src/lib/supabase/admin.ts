import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

/**
 * The secret key (Supabase > Project Settings > API Keys > Secret keys). It skips the
 * row-level security rules, so it is only used on the server, for the daily listing import.
 */
const secretKey = (process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

export const hasAdminKey = !!supabaseUrl && !!secretKey;

export function createAdminClient() {
  if (!hasAdminKey) throw new Error("SUPABASE_SECRET_KEY is not set.");
  return createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
