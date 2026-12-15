import { getDictionary, type Locale } from "@/i18n";

export function DemoNotice({ lang }: { lang: Locale }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <p className="card bg-sand-50 p-6 text-amber-900">{getDictionary(lang).auth.demoNotice}</p>
    </div>
  );
}
