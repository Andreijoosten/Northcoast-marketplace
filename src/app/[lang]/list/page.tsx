import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/list">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang).listPage;
  return { title: t.title, description: t.intro, alternates: { languages: { es: "/es/list", en: "/en/list" } } };
}

/** "List your property": lets private owners and agents pick the right sign-up. */
export default async function ListPropertyPage({ params }: PageProps<"/[lang]/list">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang).listPage;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">{t.title}</h1>
      <p className="mt-3 text-lg text-slate-700">{t.intro}</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="card flex flex-col p-6 ring-2 ring-brand-600">
          <p className="text-3xl" aria-hidden>🏠</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">{t.ownerTitle}</h2>
          <p className="mt-2 flex-1 text-slate-700">{t.ownerBody}</p>
          <Link href={`/${lang}/signup?type=owner`} className="btn-primary mt-4">{t.ownerButton}</Link>
        </div>
        <div className="card flex flex-col p-6">
          <p className="text-3xl" aria-hidden>🏢</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">{t.agentTitle}</h2>
          <p className="mt-2 flex-1 text-slate-700">{t.agentBody}</p>
          <Link href={`/${lang}/signup?type=agent`} className="btn-secondary mt-4">{t.agentButton}</Link>
        </div>
      </div>

      <ol className="mt-10 grid gap-3 md:grid-cols-3">
        {t.steps.map((step, i) => (
          <li key={i} className="flex gap-3 text-sm text-slate-700">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      <p className="mt-10 text-sm text-slate-600">
        {t.haveAccount}{" "}
        <Link href={`/${lang}/dashboard/new`} className="font-medium text-brand-700 underline">
          {t.postNow}
        </Link>
      </p>
    </div>
  );
}
