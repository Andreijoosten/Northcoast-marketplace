"use client";
import Link from "next/link";
import { useState } from "react";
import { getDictionary, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/browser";

export type AccountType = "owner" | "agent";

export function AuthForm({
  lang,
  mode,
  demo,
  initialType = "owner",
}: {
  lang: Locale;
  mode: "login" | "signup";
  demo: boolean;
  initialType?: AccountType;
}) {
  const t = getDictionary(lang).auth;
  const [accountType, setAccountType] = useState<AccountType>(initialType);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (demo) return;
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const supabase = createClient();

    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setBusy(false);
        return;
      }
      // Full page load, so no page cached from before login is reused.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload is intended here
      window.location.assign(`/${lang}/dashboard`);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/${lang}/dashboard`,
        data: {
          full_name: String(form.get("full_name") ?? "").trim(),
          agency_name: accountType === "agent" ? String(form.get("agency_name") ?? "").trim() : "",
          account_type: accountType,
          whatsapp: String(form.get("whatsapp") ?? "").replace(/\D/g, ""),
        },
      },
    });
    setBusy(false);
    if (error) return setError(error.message);
    if (data.session) {
      // Email confirmation is switched off in Supabase: go straight in.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full reload is intended here
      window.location.assign(`/${lang}/dashboard`);
    } else {
      setSent(true);
    }
  }

  if (sent) return <p className="card p-6 text-slate-700">{t.checkEmail}</p>;

  return (
    <form method="post" onSubmit={onSubmit} className="card space-y-4 p-6">
      {demo && <p className="rounded-lg bg-sand-100 p-3 text-sm text-amber-900">{t.demoNotice}</p>}
      {mode === "signup" && (
        <>
          <fieldset>
            <legend className="label">{t.accountType}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["owner", "agent"] as const).map((type) => (
                <label
                  key={type}
                  className={`flex cursor-pointer gap-2 rounded-lg border p-3 text-sm ${
                    accountType === type ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-slate-200"
                  }`}
                >
                  <input
                    type="radio"
                    name="account_type"
                    value={type}
                    checked={accountType === type}
                    onChange={() => setAccountType(type)}
                    className="mt-1"
                  />
                  <span>
                    <span className="block font-semibold text-slate-900">{t[type]}</span>
                    <span className="block text-xs text-slate-600">{type === "owner" ? t.ownerHint : t.agentHint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="label" htmlFor="full_name">{t.fullName}</label>
            <input id="full_name" name="full_name" required className="input" autoComplete="name" />
          </div>
          {accountType === "agent" && (
            <div>
              <label className="label" htmlFor="agency_name">{t.agency}</label>
              <input id="agency_name" name="agency_name" className="input" autoComplete="organization" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="whatsapp">{t.whatsapp}</label>
            <input id="whatsapp" name="whatsapp" required className="input" inputMode="tel" autoComplete="tel" />
            <p className="mt-1 text-xs text-slate-500">{t.whatsappHint}</p>
          </div>
        </>
      )}
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" required className="input" autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          className="input"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        {mode === "signup" && <p className="mt-1 text-xs text-slate-500">{t.passwordHint}</p>}
      </div>
      {mode === "signup" && (
        <p className="text-xs text-slate-600">
          {t.agreeStart}{" "}
          <Link className="underline" href={`/${lang}/terms`} target="_blank">
            {getDictionary(lang).footer.terms}
          </Link>{" "}
          {t.agreeAnd}{" "}
          <Link className="underline" href={`/${lang}/privacy`} target="_blank">
            {getDictionary(lang).footer.privacy}
          </Link>
          .
        </p>
      )}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || demo} className="btn-primary w-full">
        {busy ? t.working : mode === "login" ? t.loginButton : t.signupButton}
      </button>
      <p className="text-center text-sm text-slate-600">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link className="font-medium text-brand-700 underline" href={`/${lang}/${mode === "login" ? "signup" : "login"}`}>
          {mode === "login" ? t.signupButton : t.loginButton}
        </Link>
      </p>
    </form>
  );
}
