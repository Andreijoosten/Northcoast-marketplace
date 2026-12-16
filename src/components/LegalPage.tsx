import type { Locale } from "@/i18n";
import { draftNotice, LEGAL_UPDATED, type LegalDoc } from "@/content/legal";
import { formatDate } from "@/lib/format";

export function LegalPage({ doc, lang }: { doc: LegalDoc; lang: Locale }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <p className="rounded-lg bg-sand-100 p-3 text-sm text-amber-900">{draftNotice[lang]}</p>
      <h1 className="mt-6 text-3xl font-bold text-brand-900">{doc.title[lang]}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {lang === "es" ? "Última actualización" : "Last updated"}: {formatDate(LEGAL_UPDATED, lang)}
      </p>
      <p className="mt-6 text-slate-700">{doc.intro[lang]}</p>
      {doc.sections.map((s) => (
        <section key={s.title.en} className="mt-8">
          <h2 className="text-lg font-bold text-slate-900">{s.title[lang]}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="mt-2 leading-relaxed text-slate-700">{p[lang]}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
