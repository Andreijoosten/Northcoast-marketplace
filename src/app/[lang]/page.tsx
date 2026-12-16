import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dealTypes, towns } from "@/config/listing-options";
import { ListingCard } from "@/components/ListingCard";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { getLatestListings } from "@/lib/data";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 md:pt-20">
          <h1 className="max-w-2xl text-3xl font-bold tracking-tight text-brand-900 md:text-5xl">{t.home.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-700">{t.home.heroSubtitle}</p>
          <form action={`/${lang}/listings`} method="get" className="card mt-8 grid gap-3 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <select name="deal" defaultValue="sale" className="input" aria-label={t.search.deal}>
              {Object.entries(dealTypes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
            <select name="town" defaultValue="" className="input" aria-label={t.search.town}>
              <option value="">{t.home.anyTown}</option>
              {towns.map((town) => (
                <option key={town.code} value={town.code}>
                  {town.label[lang]}
                </option>
              ))}
            </select>
            <input
              name="maxPrice"
              type="number"
              min={0}
              step={1000}
              inputMode="numeric"
              placeholder={t.search.maxPrice}
              className="input"
              aria-label={t.search.maxPrice}
            />
            <button type="submit" className="btn-primary">
              {t.home.searchButton}
            </button>
          </form>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <p className="font-semibold text-slate-800">{t.home.wantToList}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/${lang}/signup?type=owner`} className="btn bg-orange-500 text-white hover:bg-orange-600">
                🏠 {t.home.ownerCta}
              </Link>
              <Link href={`/${lang}/signup?type=agent`} className="btn-secondary">
                🏢 {t.home.agentCta}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold text-slate-900">{t.home.latest}</h2>
          <Link href={`/${lang}/listings`} className="text-sm font-medium text-brand-700 hover:underline">
            {t.home.viewAll} →
          </Link>
        </div>
        <Suspense fallback={<div className="mt-4 h-64 animate-pulse rounded-xl bg-slate-100" />}>
          <Latest lang={lang} />
        </Suspense>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <h2 className="text-xl font-bold text-slate-900">{t.home.townsTitle}</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {towns.map((town) => (
            <Link
              key={town.code}
              href={`/${lang}/listings?town=${town.code}`}
              className="card p-5 font-semibold text-brand-900 transition hover:border-brand-500 hover:shadow-md"
            >
              {town.label[lang]}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-xl font-bold text-slate-900">{t.home.trustTitle}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {t.home.trust.map((item) => (
            <div key={item.title} className="card p-5">
              <p className="font-semibold text-slate-900">{item.title}</p>
              <p className="mt-2 text-sm text-slate-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-6 md:grid-cols-3">
        <div className="rounded-xl bg-orange-50 p-6 ring-1 ring-orange-200">
          <h2 className="text-xl font-bold text-slate-900">{t.home.ownerTitle}</h2>
          <p className="mt-2 text-slate-700">{t.home.ownerBody}</p>
          <Link href={`/${lang}/list`} className="btn-primary mt-4">
            {t.home.ownerButton}
          </Link>
        </div>
        <div className="rounded-xl bg-brand-900 p-6 text-white">
          <h2 className="text-xl font-bold">{t.home.agentsTitle}</h2>
          <p className="mt-2 text-brand-100">{t.home.agentsBody}</p>
          <Link href={`/${lang}/agents`} className="btn mt-4 bg-white text-brand-900 hover:bg-brand-50">
            {t.home.agentsButton}
          </Link>
        </div>
        <div className="rounded-xl bg-sand-100 p-6">
          <h2 className="text-xl font-bold text-slate-900">{t.home.toolkitTitle}</h2>
          <p className="mt-2 text-slate-700">{t.home.toolkitBody}</p>
          <Link href={`/${lang}/sell`} className="btn-primary mt-4">
            {t.home.toolkitButton}
          </Link>
        </div>
      </section>
    </>
  );
}

async function Latest({ lang }: { lang: Locale }) {
  const listings = await getLatestListings(6);
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((l) => (
        <ListingCard key={l.id} listing={l} lang={lang} />
      ))}
    </div>
  );
}
