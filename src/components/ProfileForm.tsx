"use client";
import { useActionState } from "react";
import { saveProfile, type FormState } from "@/app/[lang]/dashboard/actions";
import { getDictionary, type Locale } from "@/i18n";
import type { Profile } from "@/lib/types";

const LANGS = [
  ["es", "Español"],
  ["en", "English"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["it", "Italiano"],
  ["ru", "Русский"],
] as const;

export function ProfileForm({ lang, profile }: { lang: Locale; profile: Profile | null }) {
  const t = getDictionary(lang);
  const [state, action, saving] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <form action={action} className="card space-y-4 p-6">
      {profile && profile.role !== "admin" && (
        <fieldset>
          <legend className="label">{t.auth.accountType}</legend>
          <div className="flex flex-wrap gap-4 text-sm text-slate-700">
            {(["owner", "agent"] as const).map((type) => (
              <label key={type} className="flex items-center gap-2">
                <input type="radio" name="account_type" value={type} defaultChecked={profile.role === type} />
                {t.auth[type]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor="full_name">{t.auth.fullName}</label>
        <input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="agency_name">{t.auth.agency}</label>
        <input id="agency_name" name="agency_name" defaultValue={profile?.agency_name ?? ""} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="whatsapp">{t.auth.whatsapp}</label>
        <input id="whatsapp" name="whatsapp" inputMode="tel" defaultValue={profile?.whatsapp ?? ""} className="input" />
        <p className="mt-1 text-xs text-slate-500">{t.auth.whatsappHint}</p>
      </div>
      <fieldset>
        <legend className="label">{lang === "es" ? "Idiomas" : "Languages"}</legend>
        <div className="flex flex-wrap gap-4 text-sm text-slate-700">
          {LANGS.map(([code, name]) => (
            <label key={code} className="flex items-center gap-2">
              <input type="checkbox" name="languages" value={code} defaultChecked={profile?.languages?.includes(code)} />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="bio">Bio</label>
        <textarea id="bio" name="bio" rows={4} defaultValue={profile?.bio ?? ""} className="input" />
      </div>
      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state.ok && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">✓ {t.dashboard.saved}</p>}
      <button type="submit" disabled={saving} className="btn-primary">{t.dashboard.saveProfile}</button>
    </form>
  );
}
