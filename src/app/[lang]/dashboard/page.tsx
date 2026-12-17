/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import { DemoNotice } from "@/components/DemoNotice";
import { Price } from "@/components/Price";
import { listingStatuses, townLabel } from "@/config/listing-options";
import { getDictionary, hasLocale, pick, type Locale } from "@/i18n";
import { getCurrentUser, getMyListings, getMyProfile } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { isDemoMode } from "@/lib/supabase/env";
import { deleteListing, signOut, updateListingStatus } from "./actions";
import { unlockListing } from "./imports/actions";

export const metadata: Metadata = { robots: { index: false } };

export default async function DashboardPage({ params, searchParams }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-10 text-slate-500">…</div>}>
      <Dashboard lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ lang, searchParams }: { lang: Locale; searchParams: PageProps<"/[lang]/dashboard">["searchParams"] }) {
  const t = getDictionary(lang);
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  const [listings, profile, sp] = await Promise.all([getMyListings(), getMyProfile(), searchParams]);
  const notice = sp.saved ? t.dashboard.saved : sp.updated ? t.dashboard.updated : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">{t.dashboard.title}</h1>
          <p className="text-sm text-slate-600">
            {t.dashboard.signedInAs} {profile?.full_name || user.email}
            {profile?.agency_name ? ` · ${profile.agency_name}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/${lang}/dashboard/new`} className="btn-primary">＋ {t.dashboard.newListing}</Link>
          <Link href={`/${lang}/dashboard/imports`} className="btn-secondary">⇅ {t.imports.open}</Link>
          <Link href={`/${lang}/dashboard/profile`} className="btn-secondary">{t.dashboard.profile}</Link>
          {profile?.role === "admin" && !profile.suspended && (
            <Link href={`/${lang}/dashboard/admin`} className="btn-secondary">{t.admin.open}</Link>
          )}
          <form action={signOut}>
            <input type="hidden" name="lang" value={lang} />
            <button className="btn-secondary">{t.nav.logout}</button>
          </form>
        </div>
      </div>

      {profile?.suspended && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{t.dashboard.suspendedNotice}</p>
      )}
      {notice && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {notice}</p>}
      <p className="mt-4 text-xs text-slate-500">{t.dashboard.reconfirmHint}</p>

      {listings.length === 0 ? (
        <p className="card mt-6 p-8 text-center text-slate-600">{t.dashboard.noListings}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {listings.map((l) => (
            <li key={l.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-32">
                {l.photos[0] && <img src={l.photos[0].url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${l.status === "live" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>
                    {listingStatuses[l.status][lang]}
                  </span>
                  {l.admin_hidden && (
                    <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{t.dashboard.hiddenByAdmin}</span>
                  )}
                  {l.source_id && (
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">⇅ {t.imports.imported}</span>
                  )}
                  {l.needs_review && (
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800" title={t.imports.needsReviewHint}>
                      {t.imports.needsReview}
                    </span>
                  )}
                  {l.source_id && l.import_locked && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{t.imports.locked}</span>
                  )}
                  <span className="text-xs text-slate-500">
                    {t.listing.lastConfirmed}: {formatDate(l.last_confirmed_at, lang)}
                  </span>
                </div>
                <p className="mt-1 truncate font-semibold text-slate-900">{pick(lang, l.title_es, l.title_en)}</p>
                <p className="text-sm text-slate-600">
                  <Price listing={l} lang={lang} /> · {townLabel(l.town, lang)}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {l.status !== "draft" && (
                  <Link href={`/${lang}/listings/${l.id}`} className="btn-secondary px-3 py-1">{t.dashboard.view}</Link>
                )}
                <Link href={`/${lang}/dashboard/${l.id}/edit`} className="btn-secondary px-3 py-1">{t.dashboard.edit}</Link>
                <form action={updateListingStatus}>
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="reconfirm" value="1" />
                  <button className="btn-secondary px-3 py-1">✓ {t.dashboard.reconfirm}</button>
                </form>
                {l.source_id && l.import_locked && (
                  <form action={unlockListing}>
                    <input type="hidden" name="id" value={l.id} />
                    <input type="hidden" name="lang" value={lang} />
                    <button className="btn-secondary px-3 py-1">⇅ {t.imports.unlock}</button>
                  </form>
                )}
                <form action={deleteListing}>
                  <input type="hidden" name="id" value={l.id} />
                  <input type="hidden" name="lang" value={lang} />
                  <ConfirmButton className="btn-danger px-3 py-1" label={t.dashboard.delete} question={t.dashboard.confirmDelete} />
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
