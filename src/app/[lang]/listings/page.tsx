import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingCard } from "@/components/ListingCard";
import { SearchFilters } from "@/components/SearchFilters";
import { getDictionary, hasLocale, type Locale } from "@/i18n";
import { searchListings } from "@/lib/data";
import { filtersToQuery, parseFilters } from "@/lib/filters";
import { PAGE_SIZE } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]/listings">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).search.title } : {};
}

export default async function ListingsPage({ params, searchParams }: PageProps<"/[lang]/listings">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold text-slate-900">{t.search.title}</h1>
      <Suspense fallback={<p className="mt-6 text-slate-500">…</p>}>
        <Results lang={lang} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Results({
  lang,
  searchParams,
}: {
  lang: Locale;
  searchParams: PageProps<"/[lang]/listings">["searchParams"];
}) {
  const t = getDictionary(lang);
  const filters = parseFilters(await searchParams);
  const { items, total } = await searchListings(filters);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = filters.page ?? 1;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside>
        <SearchFilters lang={lang} filters={filters} />
      </aside>
      <section>
        <p className="mb-4 text-sm text-slate-600">{t.search.results(total)}</p>
        {items.length === 0 ? (
          <p className="card p-8 text-center text-slate-600">{t.search.noResults}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((l) => (
              <ListingCard key={l.id} listing={l} lang={lang} />
            ))}
          </div>
        )}
        {pages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-3 text-sm">
            {page > 1 && (
              <Link className="btn-secondary" href={`/${lang}/listings${filtersToQuery(filters, { page: page - 1 })}`}>
                {t.search.prev}
              </Link>
            )}
            <span className="text-slate-600">{t.search.pageOf(page, pages)}</span>
            {page < pages && (
              <Link className="btn-secondary" href={`/${lang}/listings${filtersToQuery(filters, { page: page + 1 })}`}>
                {t.search.next}
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}
