"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import type { Locale } from "@/i18n";
import { getDictionary } from "@/i18n";

/** Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX). Empty = analytics off. */
const GA_ID = (process.env.NEXT_PUBLIC_GA_ID ?? "").trim();

const KEY = "cookie-consent";
const EVENT = "cookie-consent-change";
type Consent = "granted" | "denied" | null;

function read(): Consent {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function save(value: Consent) {
  try {
    if (value) window.localStorage.setItem(KEY, value);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private browsing can block storage; the choice then lasts for this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

/** "undecided" on the server so the banner never flashes for people who already chose. */
const SERVER: Consent | "unknown" = "unknown";

/**
 * Loads Google Analytics only after the visitor accepts cookies, and shows the
 * cookie notice until they choose. Page views on every page change are counted
 * by GA4's built-in "enhanced measurement".
 */
export function Analytics({ lang }: { lang: Locale }) {
  const consent = useSyncExternalStore(subscribe, read, () => SERVER);
  if (!GA_ID || consent === "unknown") return null;
  const t = getDictionary(lang).cookies;

  return (
    <>
      {consent === "granted" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
          </Script>
        </>
      )}
      {consent === null && (
        <div
          role="dialog"
          aria-label={t.title}
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg"
        >
          <p>{t.text}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="btn-primary px-4 py-1.5" onClick={() => save("granted")}>
              {t.accept}
            </button>
            <button type="button" className="btn-secondary px-4 py-1.5" onClick={() => save("denied")}>
              {t.decline}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** True while the cookie notice is on screen, so other bottom banners can wait. */
export function useCookieBannerShowing() {
  const consent = useSyncExternalStore(subscribe, read, () => SERVER);
  return !!GA_ID && consent === null;
}

/** Footer link that lets a visitor change their cookie choice. */
export function CookieSettingsLink({ label }: { label: string }) {
  if (!GA_ID) return null;
  return (
    <button type="button" className="hover:text-brand-700" onClick={() => save(null)}>
      {label}
    </button>
  );
}
