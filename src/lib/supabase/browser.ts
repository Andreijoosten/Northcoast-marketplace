"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

/** Supabase client for the browser (login forms, photo uploads). */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
