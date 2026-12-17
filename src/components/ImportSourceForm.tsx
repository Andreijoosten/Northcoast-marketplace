"use client";
import { useActionState, useState } from "react";
import { addSource, type ImportFormState } from "@/app/[lang]/dashboard/imports/actions";
import { brand } from "@/config/brand";
import { getDictionary, type Locale } from "@/i18n";
import { SOURCE_KINDS, type SourceKind } from "@/lib/import/types";

export function ImportSourceForm({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).imports;
  const [kind, setKind] = useState<SourceKind>("alterestate");
  const [state, action, pending] = useActionState<ImportFormState, FormData>(addSource, {});
  const needsKey = kind === "alterestate" || kind === "easybroker" || kind === "wasi";
  const needsUrl = kind === "xml_feed" || kind === "website";

  return (
    <form action={action} className="card space-y-4 p-6">
      <input type="hidden" name="lang" value={lang} />
      <fieldset>
        <legend className="label">{t.kind}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SOURCE_KINDS.map((k) => (
            <label key={k} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${kind === k ? "border-brand-600 bg-brand-50" : "border-slate-200"}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
              {t.kinds[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{t.help[kind]}</p>

      {kind === "wasi" && (
        <div>
          <label className="label" htmlFor="account_id">{t.accountId}</label>
          <input id="account_id" name="account_id" className="input" autoComplete="off" required />
        </div>
      )}
      {needsKey && (
        <div>
          <label className="label" htmlFor="api_key">{t.apiKey}</label>
          <input id="api_key" name="api_key" className="input font-mono" autoComplete="off" spellCheck={false} required />
        </div>
      )}
      {needsUrl && (
        <div>
          <label className="label" htmlFor="url">{kind === "website" ? t.siteUrl : t.url}</label>
          <input
            id="url"
            name="url"
            className="input"
            inputMode="url"
            placeholder={kind === "website" ? "https://www.my-agency.com" : "https://…/feed.xml"}
            required
          />
        </div>
      )}
      <div>
        <label className="label" htmlFor="label">{t.label}</label>
        <input id="label" name="label" className="input" placeholder={t.labelPlaceholder} />
      </div>
      <fieldset>
        <legend className="label">{t.publishMode}</legend>
        <div className="space-y-1 text-sm text-slate-700">
          <label className="flex items-center gap-2">
            <input type="radio" name="publish_mode" value="live" defaultChecked /> {t.publishLive}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="publish_mode" value="draft" /> {t.publishDraft}
          </label>
        </div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="owns" className="mt-1" required />
        <span>{t.ownsSite.replace("{brand}", brand.name)}</span>
      </label>
      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? t.adding : t.add}
      </button>
    </form>
  );
}
