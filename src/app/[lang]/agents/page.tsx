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
  const g = t.importGuide;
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

      <section id="import" className="mt-16 scroll-mt-20">
        <h2 className="text-2xl font-bold text-brand-900">⇅ {g.title}</h2>
        <p className="mt-3 text-slate-700">{g.intro}</p>

        <h3 className="mt-8 text-lg font-semibold text-brand-900">{g.stepsTitle}</h3>
        <ol className="mt-4 space-y-3">
          {g.steps.map((step, i) => (
            <li key={step.title} className="card flex gap-4 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{step.title}</p>
                <p className="mt-1 text-sm text-slate-700">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h3 className="mt-10 text-lg font-semibold text-brand-900">{g.sourcesTitle}</h3>
        <div className="mt-4 space-y-2">
          {g.sources.map((src) => (
            <details key={src.name} className="card group p-4">
              <summary className="cursor-pointer font-semibold text-slate-900 marker:text-brand-600">{src.name}</summary>
              <p className="mt-2 text-sm text-slate-700">{src.text}</p>
            </details>
          ))}
        </div>

        <h3 className="mt-10 text-lg font-semibold text-brand-900">{g.afterTitle}</h3>
        <ul className="mt-4 space-y-2">
          {g.after.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
              <span className="mt-0.5 text-brand-600">•</span>
              {item}
            </li>
          ))}
        </ul>

        <h3 className="mt-10 text-lg font-semibold text-brand-900">{g.faqTitle}</h3>
        <dl className="mt-4 space-y-4">
          {g.faq.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-slate-900">{f.q}</dt>
              <dd className="mt-1 text-sm text-slate-700">{f.a}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/${lang}/dashboard/imports`} className="btn-primary px-6 py-3 text-base">
            ⇅ {g.cta}
          </Link>
          <Link href={`/${lang}/signup?type=agent`} className="btn-secondary px-6 py-3 text-base">
            {t.cta}
          </Link>
        </div>
      </section>

      <p className="mt-10 text-sm text-slate-600">
        {t.contact}{" "}
        <a className="font-medium text-brand-700 underline" href={`mailto:${brand.contactEmail}`}>
          {brand.contactEmail}
        </a>
      </p>
    </div>
  );
}
