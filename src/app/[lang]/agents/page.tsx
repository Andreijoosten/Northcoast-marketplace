import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { getDictionary, hasLocale } from "@/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/agents">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).agents.title } : {};
}

export default async function AgentsPage({ params }: PageProps<"/[lang]/agents">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang).agents;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-brand-900">{t.title}</h1>
      <p className="mt-3 text-lg text-slate-700">{t.intro}</p>
      <ul className="mt-8 space-y-3">
        {t.benefits.map((b) => (
          <li key={b} className="card flex items-start gap-3 p-4 text-slate-800">
            <span className="mt-0.5 text-brand-600">✓</span>
            {b}
          </li>
        ))}
      </ul>
      <Link href={`/${lang}/signup?type=agent`} className="btn-primary mt-8 px-6 py-3 text-base">
        {t.cta}
      </Link>
      <p className="mt-6 text-sm text-slate-600">
        {t.contact}{" "}
        <a className="font-medium text-brand-700 underline" href={`mailto:${brand.contactEmail}`}>
          {brand.contactEmail}
        </a>
      </p>
    </div>
  );
}
