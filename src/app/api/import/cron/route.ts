import { revalidateTag } from "next/cache";
import { LISTINGS_TAG } from "@/lib/data";
import { syncSource } from "@/lib/import/sync";
import type { ListingSource } from "@/lib/import/types";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";

// Vercel runs this every day (see vercel.json) and sends the CRON_SECRET with it.
export const maxDuration = 300;

/** Stop starting new work after this long, so the run finishes inside maxDuration. */
const BUDGET_MS = 240_000;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!hasAdminKey) return Response.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 500 });

  const started = Date.now();
  const deadline = started + BUDGET_MS;
  const db = createAdminClient();
  // Oldest first, so sources that didn't fit in today's run go first tomorrow.
  const { data: sources, error } = await db
    .from("listing_sources")
    .select("*")
    .eq("active", true)
    .order("last_run_at", { ascending: true, nullsFirst: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const results: { id: string; kind: string; status: string; counts: unknown }[] = [];
  for (const source of (sources ?? []) as ListingSource[]) {
    if (Date.now() > deadline - 20_000) break;
    // Give each source a fair share of the remaining time, at least 60 seconds.
    const remaining = (sources ?? []).length - results.length;
    const share = Math.max(60_000, (deadline - Date.now()) / Math.max(1, remaining));
    const r = await syncSource(db, source, Math.min(deadline, Date.now() + share));
    results.push({ id: source.id, kind: source.kind, status: r.status, counts: r.counts });
  }

  if (results.some((r) => r.status !== "error")) revalidateTag(LISTINGS_TAG, "max");
  return Response.json({ ran: results.length, of: sources?.length ?? 0, seconds: Math.round((Date.now() - started) / 1000), results });
}
