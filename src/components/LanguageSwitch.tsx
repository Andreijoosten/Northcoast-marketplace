"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { otherLocale, type Locale } from "@/i18n";

export function LanguageSwitch({ lang, label }: { lang: Locale; label: string }) {
  const pathname = usePathname() ?? `/${lang}`;
  const search = useSearchParams()?.toString();
  const target = otherLocale(lang);
  const href = pathname.replace(/^\/(es|en)(?=\/|$)/, `/${target}`) + (search ? `?${search}` : "");
  return (
    <Link href={href} hrefLang={target} aria-label={label} className="rounded-md px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100">
      <span className="sm:hidden">{target.toUpperCase()}</span>
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
