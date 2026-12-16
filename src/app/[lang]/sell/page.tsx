import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { CopyButton } from "@/components/CopyButton";
import { agreements, aiPrompts, saleSteps } from "@/content/toolkit";
import { getDictionary, hasLocale } from "@/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/sell">): Promise<Metadata> {
  const { lang } = await params;
  return hasLocale(lang) ? { title: getDictionary(lang).toolkit.title } : {};
}

export default async function SellerToolkitPage({ params }: PageProps<"/[lang]/sell">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang).toolkit;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">{t.title}</h1>
      <p className="mt-3 text-lg text-slate-700">{t.intro}</p>

      <div className="mt-6 flex flex-col items-start gap-3 rounded-xl bg-brand-50 p-5 ring-1 ring-brand-100 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-semibold text-brand-900">{t.listCta}</p>
        <Link href={`/${lang}/list`} className="btn-primary shrink-0">
          ＋ {getDictionary(lang).nav.listProperty}
        </Link>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2 text-sm">
        <a href="#steps" className="btn-secondary">{lang === "es" ? "Pasos de la venta" : "Steps of a sale"}</a>
        <a href="#agreements" className="btn-secondary">{t.agreementsTitle}</a>
        <a href="#professionals" className="btn-secondary">{t.prosTitle}</a>
        <a href="#prompts" className="btn-secondary">{t.promptsTitle}</a>
      </nav>

      <section id="steps" className="mt-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-slate-900">{t.stepsTitle}</h2>
        <ol className="mt-6 space-y-4">
          {saleSteps.map((step, i) => (
            <li key={i} className="card flex gap-4 p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{step.title[lang]}</p>
                <p className="mt-1 text-sm text-slate-700">{step.body[lang]}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="agreements" className="mt-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-slate-900">{t.agreementsTitle}</h2>
        <p className="mt-2 text-slate-700">{t.agreementsIntro}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {agreements.map((a, i) => (
            <li key={i} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{a.title[lang]}</p>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t.agreementComing}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{a.body[lang]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="professionals" className="mt-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-slate-900">{t.prosTitle}</h2>
        <p className="mt-2 text-slate-700">{t.prosIntro}</p>
        <p className="card mt-4 p-5 text-sm text-slate-700">
          {t.prosComing}{" "}
          <a className="font-medium text-brand-700 underline" href={`mailto:${brand.contactEmail}`}>
            {brand.contactEmail}
          </a>
        </p>
      </section>

      <section id="prompts" className="mt-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-slate-900">{t.promptsTitle}</h2>
        <p className="mt-2 text-slate-700">{t.promptsIntro}</p>
        <div className="mt-4 space-y-4">
          {aiPrompts.map((p, i) => (
            <div key={i} className="card p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{p.title[lang]}</p>
                <CopyButton text={p.prompt[lang]} label={t.copy} copiedLabel={t.copied} />
              </div>
              <p className="mt-2 rounded-lg bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700">{p.prompt[lang]}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-12 rounded-lg bg-sand-50 p-4 text-sm text-amber-900">{t.disclaimer}</p>
    </div>
  );
}
