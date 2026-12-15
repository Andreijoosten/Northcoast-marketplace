import en from "./en";
import es from "./es";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

const dictionaries = { en, es };

/** Text for one language. Safe to use in server and client components. */
export function getDictionary(lang: Locale) {
  return dictionaries[lang];
}

export type { Dictionary } from "./en";

/** Pick the Spanish or English version of a bilingual field, falling back to the other. */
export function pick(lang: Locale, es: string | null | undefined, en: string | null | undefined) {
  return (lang === "es" ? es || en : en || es) ?? "";
}

export function otherLocale(lang: Locale): Locale {
  return lang === "es" ? "en" : "es";
}
