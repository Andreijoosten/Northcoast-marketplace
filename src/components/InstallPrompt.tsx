"use client";
/* eslint-disable @next/next/no-img-element -- tiny static icon */

import { useEffect, useState, useSyncExternalStore } from "react";
import { getDictionary, type Locale } from "@/i18n";
import { useCookieBannerShowing } from "./Analytics";

/** Chrome/Android's install event (not in the standard TypeScript types). */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "install-dismissed-at";
const DISMISS_DAYS = 30;
const EVENT = "install-prompt-change";

type Env = "server" | "installed" | "dismissed" | "ios" | "other";

function readEnv(): Env {
  try {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return "installed";
    const at = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    if (at && Date.now() - at < DISMISS_DAYS * 864e5) return "dismissed";
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua) ? "ios" : "other";
  } catch {
    return "other";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

function dismiss() {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Storage blocked: the banner just closes for this page view.
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Registers the service worker and shows a small "Install the app" banner on phones:
 * a real Install button on Android/Chrome, and Share > Add to Home Screen steps on iPhone.
 * Hidden once installed, for 30 days after "Not now", and while the cookie notice is open.
 */
export function InstallPrompt({ lang }: { lang: Locale }) {
  const env = useSyncExternalStore(subscribe, readEnv, (): Env => "server");
  const cookieBanner = useCookieBannerShowing();
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const t = getDictionary(lang).install;

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      dismiss();
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const show = !cookieBanner && (env === "ios" || (env === "other" && installEvent));
  if (!show) return null;

  return (
    <div
      role="dialog"
      aria-label={t.title}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg"
    >
      <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">{t.title}</p>
        <p className="mt-0.5 text-slate-600">{env === "ios" ? t.iosStep : t.body}</p>
        <div className="mt-3 flex gap-2">
          {env !== "ios" && installEvent && (
            <button
              type="button"
              className="btn-primary px-4 py-1.5"
              onClick={async () => {
                await installEvent.prompt();
                await installEvent.userChoice.catch(() => null);
                setInstallEvent(null);
              }}
            >
              {t.button}
            </button>
          )}
          <button type="button" className="btn-secondary px-4 py-1.5" onClick={dismiss}>
            {t.later}
          </button>
        </div>
      </div>
    </div>
  );
}
