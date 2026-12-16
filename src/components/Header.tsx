import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import { getDictionary, type Locale } from "@/i18n";
import { isDemoMode } from "@/lib/supabase/env";
import { LanguageSwitch } from "./LanguageSwitch";

export function Header({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      {isDemoMode && (
        <div className="bg-sand-100 px-4 py-1.5 text-center text-xs text-amber-900">{t.demo.banner}</div>
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-4">
        <Link href={`/${lang}`} className="flex min-w-0 items-center gap-2">
          <span className="hidden h-8 w-8 shrink-0 items-center sm:flex justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            {brand.name.slice(0, 1)}
          </span>
          <span className="truncate whitespace-nowrap text-base font-bold tracking-tight text-brand-900 sm:text-lg">{brand.name}</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 text-sm font-medium text-slate-700 md:flex">
          <Link className="rounded-md px-3 py-1.5 hover:bg-slate-100" href={`/${lang}/listings?deal=sale`}>
            {t.nav.buy}
          </Link>
          <Link className="rounded-md px-3 py-1.5 hover:bg-slate-100" href={`/${lang}/listings?deal=rent`}>
            {t.nav.rent}
          </Link>
          <Link className="rounded-md px-3 py-1.5 hover:bg-slate-100" href={`/${lang}/sell`}>
            {t.nav.toolkit}
          </Link>
          <Link className="rounded-md px-3 py-1.5 hover:bg-slate-100" href={`/${lang}/agents`}>
            {t.nav.forAgents}
          </Link>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          <Suspense fallback={null}>
            <LanguageSwitch lang={lang} label={t.nav.switchTo} />
          </Suspense>
          <Link
            href={`/${lang}/list`}
            className="btn hidden whitespace-nowrap bg-orange-500 px-4 text-sm text-white hover:bg-orange-600 md:inline-flex"
          >
            ＋ {t.nav.listProperty}
          </Link>
          <Link href={`/${lang}/dashboard`} className="btn-primary whitespace-nowrap px-3 text-xs sm:px-4 sm:text-sm">
            {t.nav.dashboard}
          </Link>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 text-sm font-medium text-slate-700 md:hidden">
        <Link className="whitespace-nowrap rounded-md bg-orange-500 px-3 py-1 font-semibold text-white" href={`/${lang}/list`}>
          ＋ {t.nav.listProperty}
        </Link>
        <Link className="rounded-md px-3 py-1 hover:bg-slate-100" href={`/${lang}/listings?deal=sale`}>
          {t.nav.buy}
        </Link>
        <Link className="rounded-md px-3 py-1 hover:bg-slate-100" href={`/${lang}/listings?deal=rent`}>
          {t.nav.rent}
        </Link>
        <Link className="whitespace-nowrap rounded-md px-3 py-1 hover:bg-slate-100" href={`/${lang}/sell`}>
          {t.nav.toolkit}
        </Link>
        <Link className="whitespace-nowrap rounded-md px-3 py-1 hover:bg-slate-100" href={`/${lang}/agents`}>
          {t.nav.forAgents}
        </Link>
      </nav>
    </header>
  );
}
