import Link from "next/link";
import { CookieSettingsLink } from "@/components/Analytics";
import { brand } from "@/config/brand";
import { towns } from "@/config/listing-options";
import { getDictionary, type Locale } from "@/i18n";

export function Footer({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-slate-600 md:grid-cols-3">
        <div>
          <p className="text-base font-bold text-brand-900">{brand.name}</p>
          <p className="mt-1">{brand.tagline[lang]}</p>
          <p className="mt-4 text-xs">{t.footer.disclaimer}</p>
        </div>
        <ul className="space-y-1">
          {towns.slice(0, 3).map((town) => (
            <li key={town.code}>
              <Link className="hover:text-brand-700" href={`/${lang}/listings?town=${town.code}`}>
                {town.label[lang]}
              </Link>
            </li>
          ))}
          <li>
            <Link className="hover:text-brand-700" href={`/${lang}/sell`}>
              {t.nav.toolkit}
            </Link>
          </li>
          <li>
            <Link className="hover:text-brand-700" href={`/${lang}/list`}>
              {t.nav.listProperty}
            </Link>
          </li>
          <li>
            <Link className="hover:text-brand-700" href={`/${lang}/agents`}>
              {t.nav.forAgents}
            </Link>
          </li>
        </ul>
        <div>
          <p className="font-semibold text-slate-800">{t.footer.contact}</p>
          <a className="hover:text-brand-700" href={`mailto:${brand.contactEmail}`}>
            {brand.contactEmail}
          </a>
          <p className="mt-6 text-xs">
            © {brand.name}. {t.footer.rights}
          </p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            <Link className="hover:text-brand-700" href={`/${lang}/terms`}>
              {t.footer.terms}
            </Link>
            <Link className="hover:text-brand-700" href={`/${lang}/privacy`}>
              {t.footer.privacy}
            </Link>
            <CookieSettingsLink label={t.cookies.settings} />
          </p>
        </div>
      </div>
    </footer>
  );
}
