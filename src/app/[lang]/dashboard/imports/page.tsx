import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import { DemoNotice } from "@/components/DemoNotice";
import { ImportSourceForm } from "@/components/ImportSourceForm";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/data";
import type { ListingSource } from "@/lib/import/types";
import { isDemoMode } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { removeSource, syncNow, toggleSource } from "./actions";
import { SubmitButton } from "./SubmitButton";

export const metadata: Metadata = { robots: { index: false } };
// Importing a large inventory can take a few minutes.
export const maxDuration = 300;

export default async function ImportsPage({ params, searchParams }: PageProps<"/[lang]/dashboard/imports">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  const t = getDictionary(lang);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href={`/${lang}/dashboard`} className="text-sm text-brand-700 hover:underline">← {t.dashboard.title}</Link>
      <h1 className="mt-2 text-2xl font-bold text-brand-900">{t.imports.title}</h1>
      <p className="mt-2 text-slate-700">{t.imports.intro}</p>
      <Link href={`/${lang}/agents#import`} className="mt-2 inline-block text-sm font-medium text-brand-700 underline">
        {t.imports.guideLink}
      </Link>
      <Suspense fallback={<p className="mt-6 text-slate-500">…</p>}>
        <Sources lang={lang} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function formatWhen(iso: string, lang: Locale) {
  return new Intl.DateTimeFormat(lang === "es" ? "es-DO" : "en-US", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Santo_Domingo",
  }).format(new Date(iso));
}

function maskKey(key: string | null) {
  return key ? `••••${key.slice(-4)}` : "";
}

async function Sources({ lang, searchParams }: { lang: Locale; searchParams: PageProps<"/[lang]/dashboard/imports">["searchParams"] }) {
  const t = getDictionary(lang).imports;
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  const supabase = await createClient();
  const [{ data }, sp] = await Promise.all([
    supabase.from("listing_sources").select("*").eq("owner_id", user.id).order("created_at"),
    searchParams,
  ]);
  const sources = (data ?? []) as ListingSource[];
  const notice = sp.added ? t.added : sp.synced ? t.synced : sp.removed ? t.removed : null;

  return (
    <>
      {notice && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {notice}</p>}

      <h2 className="mt-8 text-lg font-semibold text-brand-900">{t.sourcesTitle}</h2>
      {sources.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">{t.none}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {sources.map((s) => {
            const c = s.last_counts;
            return (
              <li key={s.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{s.label || t.kinds[s.kind]}</span>
                  <span className="text-xs text-slate-500">
                    {[s.label ? t.kinds[s.kind] : null, s.url, s.api_key ? maskKey(s.api_key) : null].filter(Boolean).join(" · ")}
                  </span>
                  {!s.active && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{t.paused}</span>}
                  {s.last_status && (
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        s.last_status === "ok" ? "bg-emerald-50 text-emerald-700" : s.last_status === "partial" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"
                      }`}
                    >
                      {t.status[s.last_status]}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {t.lastRun}: {s.last_run_at ? formatWhen(s.last_run_at, lang) : t.never}
                </p>
                {c && (
                  <p className="text-sm text-slate-600">
                    {t.counts
                      .replace("{found}", String(c.found))
                      .replace("{created}", String(c.created))
                      .replace("{updated}", String(c.updated))
                      .replace("{removed}", String(c.removed))
                      .replace("{needsReview}", String(c.needsReview))}
                  </p>
                )}
                {s.last_message && (
                  <p className={`mt-1 text-sm ${s.last_status === "error" ? "text-red-700" : "text-amber-800"}`}>{s.last_message}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <form action={syncNow}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="lang" value={lang} />
                    <SubmitButton className="btn-secondary px-3 py-1" label={`↻ ${t.syncNow}`} pendingLabel={t.syncing} />
                  </form>
                  <form action={toggleSource}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="lang" value={lang} />
                    <input type="hidden" name="active" value={s.active ? "0" : "1"} />
                    <button className="btn-secondary px-3 py-1">{s.active ? t.pause : t.resume}</button>
                  </form>
                  <form action={removeSource} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="lang" value={lang} />
                    <label className="flex items-center gap-1 text-xs text-slate-600">
                      <input type="checkbox" name="remove_listings" /> {t.removeListings}
                    </label>
                    <ConfirmButton className="btn-danger px-3 py-1" label={t.remove} question={t.confirmRemove} />
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-slate-500">{t.dailyNote}</p>

      <h2 className="mb-3 mt-10 text-lg font-semibold text-brand-900">{t.addTitle}</h2>
      <ImportSourceForm lang={lang} />
    </>
  );
}
