import { brand } from "@/config/brand";
import { M2_PER_TAREA, type Currency } from "@/config/listing-options";
import type { Locale } from "@/i18n";

const intl = (lang: Locale) => (lang === "es" ? "es-DO" : "en-US");

export function formatMoney(amount: number, currency: Currency, lang: Locale) {
  const n = new Intl.NumberFormat(intl(lang), { maximumFractionDigits: 0 }).format(amount);
  return currency === "USD" ? `US$${n}` : `RD$${n}`;
}

export function toUsd(amount: number, currency: Currency) {
  return currency === "USD" ? amount : Math.round(amount / brand.dopPerUsd);
}

export function formatNumber(n: number, lang: Locale) {
  return new Intl.NumberFormat(intl(lang), { maximumFractionDigits: 1 }).format(n);
}

export function formatArea(m2: number, lang: Locale) {
  return `${formatNumber(m2, lang)} m²`;
}

export function m2ToTareas(m2: number) {
  return Math.round((m2 / M2_PER_TAREA) * 10) / 10;
}

export function formatDate(iso: string, lang: Locale) {
  return new Intl.DateTimeFormat(intl(lang), { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

/** Keep digits only, for wa.me links. */
export function cleanPhone(phone: string | null | undefined) {
  return (phone ?? "").replace(/\D/g, "");
}
