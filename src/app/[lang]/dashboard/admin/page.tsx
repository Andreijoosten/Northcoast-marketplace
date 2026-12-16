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
import { getAdminAccounts, getAdminListings, getAdminProfile, getCurrentUser } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { isDemoMode } from "@/lib/supabase/env";
import { adminDeleteListing, setAccountSuspended, setListingHidden } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

type SP = PageProps<"/[lang]/dashboard/admin">["searchParams"];

export default async function AdminPage({ params, searchParams }: PageProps<"/[lang]/dashboard/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (isDemoMode) return <DemoNotice lang={lang} />;
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-10 text-slate-500">…</div>}>
      <Admin lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

async function Admin({ lang, searchParams }: { lang: Locale; searchParams: SP }) {
  const t = getDictionary(lang);
  const user = await getCurrentUser();
  if (!user) redirect(`/${lang}/login`);
  const admin = await getAdminProfile();
  if (!admin) notFound();

  const sp = await searchParams;
  const tab = first(sp.tab) === "accounts" ? "accounts" : "listings";
  const q = first(sp.q).slice(0, 80);
  const result = first(sp.result);

  const base = `/${lang}/dashboard/admin`;
  const back = tab === "accounts" ? `${base}?tab=accounts` : q ? `${base}?q=${encodeURIComponent(q)}` : base;

  const [accounts, listings] = await Promise.all([
    getAdminAccounts(),
    tab === "listings" ? getAdminListings(q) : Promise.resolve([]),
  ]);
  const byId = new Map(accounts.map((a) => [a.id, a]));

  const tabClass = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-semibold ${active ? "bg-brand-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-900">{t.admin.title}</h1>
          <p className="text-sm text-slate-600">{t.admin.intro}</p>
        </div>
        <Link href={`/${lang}/dashboard`} className="btn-secondary">← {t.dashboard.title}</Link>
      </div>

      <div className="mt-6 flex gap-2">
        <Link href={base} className={tabClass(tab === "listings")}>{t.admin.listingsTab}</Link>
        <Link href={`${base}?tab=accounts`} className={tabClass(tab === "accounts")}>
          {t.admin.accountsTab} ({accounts.length})
        </Link>
      </div>

      {result === "ok" && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {t.admin.done}</p>}
      {result === "error" && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{t.admin.failed}</p>}

      {tab === "listings" ? (
        <>
          <form method="get" action={base} className="mt-4 flex gap-2">
            <input name="q" defaultValue={q} placeholder={t.admin.search} className="input" aria-label={t.admin.search} />
            <button className="btn-secondary">{t.admin.searchButton}</button>
          </form>
          {listings.length === 0 ? (
            <p className="card mt-6 p-8 text-center text-slate-600">{t.admin.noListings}</p>
          ) : (
            <ul className="mt-6 space-y-3">
              {listings.map((l) => {
                const owner = byId.get(l.owner_id);
                return (
                  <li key={l.id} className="card flex flex-col gap-4 p-4 sm:flex-row" data-testid="admin-listing">
                    <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-32">
                      {l.photos[0] && <img src={l.photos[0].url} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {listingStatuses[l.status][lang]}
                        </span>
                        {l.admin_hidden && (
                          <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{t.admin.hidden}</span>
                        )}
                        {owner?.suspended && (
                          <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{t.admin.suspended}</span>
                        )}
                        <span className="text-xs text-slate-500">{formatDate(l.created_at, lang)}</span>
                      </div>
                      <p className="mt-1 truncate font-semibold text-slate-900">{pick(lang, l.title_es, l.title_en)}</p>
                      <p className="text-sm text-slate-600">
                        <Price listing={l} lang={lang} /> · {townLabel(l.town, lang)}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {t.admin.by} {owner?.full_name || owner?.agency_name || "—"}
                        {owner?.email ? ` · ${owner.email}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      {l.status !== "draft" && (
                        <Link href={`/${lang}/listings/${l.id}`} className="btn-secondary px-3 py-1">{t.dashboard.view}</Link>
                      )}
                      <form action={setListingHidden}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="lang" value={lang} />
                        <input type="hidden" name="back" value={back} />
                        <input type="hidden" name="hidden" value={l.admin_hidden ? "0" : "1"} />
                        <button className="btn-secondary px-3 py-1">{l.admin_hidden ? t.admin.unhide : t.admin.hide}</button>
                      </form>
                      <form action={adminDeleteListing}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="lang" value={lang} />
                        <input type="hidden" name="back" value={back} />
                        <ConfirmButton className="btn-danger px-3 py-1" label={t.admin.delete} question={t.admin.confirmDelete} />
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : accounts.length === 0 ? (
        <p className="card mt-6 p-8 text-center text-slate-600">{t.admin.noAccounts}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {accounts.map((a) => (
            <li key={a.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center" data-testid="admin-account">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold text-slate-900">{a.full_name || a.email}</p>
                  {a.role === "admin" && (
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">{t.admin.adminBadge}</span>
                  )}
                  {a.suspended && (
                    <span className="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">{t.admin.suspended}</span>
                  )}
                </div>
                <p className="truncate text-sm text-slate-600">
                  {a.email}
                  {a.agency_name ? ` · ${a.agency_name}` : ""}
                </p>
                <p className="text-xs text-slate-500">
                  {a.listing_count} {t.admin.listingsCount} · {t.admin.joined} {formatDate(a.created_at, lang)}
                </p>
              </div>
              {a.id !== admin.id && (
                <form action={setAccountSuspended}>
                  <input type="hidden" name="id" value={a.id} />
                  <input type="hidden" name="lang" value={lang} />
                  <input type="hidden" name="back" value={back} />
                  <input type="hidden" name="suspended" value={a.suspended ? "0" : "1"} />
                  {a.suspended ? (
                    <button className="btn-secondary px-3 py-1">{t.admin.unsuspend}</button>
                  ) : (
                    <ConfirmButton className="btn-danger px-3 py-1" label={t.admin.suspend} question={t.admin.confirmSuspend} />
                  )}
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
