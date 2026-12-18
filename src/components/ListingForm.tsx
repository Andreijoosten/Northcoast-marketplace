"use client";
import { useActionState, useState, type ReactNode } from "react";
import { saveListing, type FormState } from "@/app/[lang]/dashboard/actions";
import {
  amenities,
  dealTypes,
  furnishedOptions,
  kitchenTypes,
  listingStatuses,
  propertyTypes,
  titleStatuses,
  towns,
} from "@/config/listing-options";
import { getDictionary, type Locale } from "@/i18n";
import { inNorthCoast, parseCoords, townCenter } from "@/lib/geo";
import type { ListingWithPhotos } from "@/lib/types";
import { LocationMap } from "./LocationMap";
import { PhotoUploader } from "./PhotoUploader";

function Section({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {help && <p className="mt-1 text-sm text-slate-600">{help}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

export function ListingForm({ lang, userId, listing }: { lang: Locale; userId: string; listing?: ListingWithPhotos }) {
  const t = getDictionary(lang).form;
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveListing, {});
  const [uploading, setUploading] = useState(false);
  const [town, setTown] = useState(listing?.town ?? "");
  const [deal, setDeal] = useState(listing?.deal_type ?? "sale");
  const [lat, setLat] = useState(listing?.lat?.toString() ?? "");
  const [lng, setLng] = useState(listing?.lng?.toString() ?? "");
  const neighbourhoods = towns.find((x) => x.code === town)?.neighbourhoods ?? [];
  const l = listing;
  const busy = saving || uploading;

  const [paste, setPaste] = useState("");
  const [locNote, setLocNote] = useState("");

  const latN = Number(lat.replace(",", "."));
  const lngN = Number(lng.replace(",", "."));
  const hasPin = lat.trim() !== "" && lng.trim() !== "" && Number.isFinite(latN) && Number.isFinite(lngN);
  const outside = hasPin && !inNorthCoast(latN, lngN);
  const pin = hasPin && !outside ? { lat: latN, lng: lngN } : null;
  // With no pin yet, centre the map on the chosen town so it is quick to find the spot.
  const mapCentre = pin ?? townCenter(town);

  function setPoint(p: { lat: number; lng: number }) {
    setLat(p.lat.toFixed(6));
    setLng(p.lng.toFixed(6));
  }

  function useMyLocation() {
    setLocNote("");
    if (!navigator.geolocation) return setLocNote(t.locationFailed);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        // Laptops often only know the internet provider's address, which in the DR is usually Santo Domingo.
        if (pos.coords.accuracy > 200) {
          setLocNote(t.locationRough.replace("{km}", String(Math.max(1, Math.round(pos.coords.accuracy / 1000)))));
        }
      },
      () => setLocNote(t.locationFailed),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function onPaste(value: string) {
    setPaste(value);
    const p = parseCoords(value);
    if (p) {
      setPoint(p);
      setLocNote("");
    } else if (value.trim()) {
      setLocNote(t.pasteNotFound);
    } else {
      setLocNote("");
    }
  }

  const numberInput = (name: string, value: number | null | undefined, step = "1") => (
    <input id={name} name={name} type="number" min={0} step={step} inputMode="decimal" defaultValue={value ?? ""} className="input" />
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="lang" value={lang} />
      {l && <input type="hidden" name="id" value={l.id} />}
      {l?.source_id && !l.import_locked && (
        <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-800">⇅ {getDictionary(lang).imports.lockedNotice}</p>
      )}

      <Section title={t.stepPhotos} help={t.stepPhotosHelp}>
        <PhotoUploader lang={lang} userId={userId} initial={l?.photos.map((p) => p.storage_path) ?? []} onBusyChange={setUploading} />
      </Section>

      <Section title={t.stepWhere}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t.town} *`} htmlFor="town">
            <select id="town" name="town" required value={town} onChange={(e) => setTown(e.target.value)} className="input">
              <option value="">{t.chooseTown}</option>
              {towns.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.label[lang]}
                </option>
              ))}
              {/* An imported listing can be in a town that is not on our list yet. */}
              {l?.town && !towns.some((x) => x.code === l.town) && <option value={l.town}>{l.town}</option>}
            </select>
          </Field>
          <Field label={t.neighbourhood} htmlFor="neighbourhood">
            {neighbourhoods.length ? (
              <select id="neighbourhood" name="neighbourhood" defaultValue={l?.neighbourhood ?? ""} key={town} className="input">
                <option value="">{t.notSet}</option>
                {neighbourhoods.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <input id="neighbourhood" name="neighbourhood" defaultValue={l?.neighbourhood ?? ""} className="input" />
            )}
          </Field>
          <Field label={t.lat} htmlFor="lat">
            <input id="lat" name="lat" value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" placeholder="19.7569" className="input" />
          </Field>
          <Field label={t.lng} htmlFor="lng">
            <input id="lng" name="lng" value={lng} onChange={(e) => setLng(e.target.value)} inputMode="decimal" placeholder="-70.4296" className="input" />
          </Field>
        </div>
        <p className="text-xs text-slate-500">{t.coordsHelp}</p>
        <div className="space-y-2">
          <p className="text-sm text-slate-700">{t.mapHelp}</p>
          <LocationMap
            point={mapCentre}
            kind={pin ? "exact" : "town"}
            onPick={(p) => {
              setPoint(p);
              setLocNote("");
            }}
            label={t.stepWhere}
            className="h-80 w-full"
          />
        </div>
        <Field label={t.pasteLink} htmlFor="coords_paste">
          <input
            id="coords_paste"
            value={paste}
            onChange={(e) => onPaste(e.target.value)}
            placeholder={t.pastePlaceholder}
            className="input"
            autoComplete="off"
          />
        </Field>
        {outside && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">⚠️ {t.outsideRegion}</p>}
        {locNote && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{locNote}</p>}
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={useMyLocation} className="btn-secondary">
            📍 {t.useMyLocation}
          </button>
          {hasPin && (
            <button
              type="button"
              onClick={() => {
                setLat("");
                setLng("");
                setPaste("");
                setLocNote("");
              }}
              className="text-sm text-slate-600 underline"
            >
              {t.clearPin}
            </button>
          )}
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="location_approximate" defaultChecked={l?.location_approximate ?? true} />
            {t.approximate}
          </label>
        </div>
      </Section>

      <Section title={t.stepFacts}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.deal} htmlFor="deal_type">
            <select id="deal_type" name="deal_type" value={deal} onChange={(e) => setDeal(e.target.value as typeof deal)} className="input">
              {Object.entries(dealTypes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.type} htmlFor="property_type">
            <select id="property_type" name="property_type" defaultValue={l?.property_type ?? "house"} className="input">
              {Object.entries(propertyTypes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`${deal === "rent" ? t.pricePerMonth : t.price} *`} htmlFor="price">
            <input id="price" name="price" type="number" min={0} step="any" required inputMode="numeric" defaultValue={l?.price ?? ""} className="input" />
          </Field>
          <Field label={t.currency} htmlFor="currency">
            <select id="currency" name="currency" defaultValue={l?.currency ?? "USD"} className="input">
              <option value="USD">US$ (USD)</option>
              <option value="DOP">RD$ (DOP)</option>
            </select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="price_negotiable" defaultChecked={l?.price_negotiable} />
          {t.negotiable}
        </label>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label={t.bedrooms} htmlFor="bedrooms">{numberInput("bedrooms", l?.bedrooms)}</Field>
          <Field label={t.bathrooms} htmlFor="bathrooms">{numberInput("bathrooms", l?.bathrooms, "0.5")}</Field>
          <Field label={t.floors} htmlFor="floors">{numberInput("floors", l?.floors)}</Field>
          <Field label={t.built} htmlFor="built_m2">{numberInput("built_m2", l?.built_m2, "any")}</Field>
          <Field label={t.lot} htmlFor="lot_m2">{numberInput("lot_m2", l?.lot_m2, "any")}</Field>
          <Field label={t.yearBuilt} htmlFor="year_built">
            <input id="year_built" name="year_built" type="number" min={1900} max={2100} defaultValue={l?.year_built ?? ""} className="input" />
          </Field>
          <Field label={t.kitchen} htmlFor="kitchen_type">
            <select id="kitchen_type" name="kitchen_type" defaultValue={l?.kitchen_type ?? ""} className="input">
              <option value="">{t.notSet}</option>
              {Object.entries(kitchenTypes).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.furnished} htmlFor="furnished">
            <select id="furnished" name="furnished" defaultValue={l?.furnished ?? ""} className="input">
              <option value="">{t.notSet}</option>
              {Object.entries(furnishedOptions).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.beachDistance} htmlFor="beach_distance_m">{numberInput("beach_distance_m", l?.beach_distance_m)}</Field>
        </div>
        <div className="flex flex-wrap gap-6 text-sm text-slate-700">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="has_living_room" defaultChecked={l?.has_living_room ?? true} />
            {t.livingRoom}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="has_dining_room" defaultChecked={l?.has_dining_room ?? true} />
            {t.diningRoom}
          </label>
        </div>
        <fieldset>
          <legend className="label">{t.amenities}</legend>
          <div className="grid grid-cols-2 gap-2 text-sm text-slate-700 sm:grid-cols-3">
            {Object.entries(amenities).map(([code, label]) => (
              <label key={code} className="flex items-center gap-2">
                <input type="checkbox" name="amenities" value={code} defaultChecked={l?.amenities.includes(code as never)} />
                {label[lang]}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title={deal === "rent" ? t.costsTitle : t.legalTitle}>
        {/* Title and CONFOTUR only matter when buying; rentals skip them. */}
        {deal === "sale" && (
        <>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.titleStatus} htmlFor="title_status">
            <select id="title_status" name="title_status" defaultValue={l?.title_status ?? "unknown"} className="input">
              {Object.entries(titleStatuses).map(([code, label]) => (
                <option key={code} value={code}>
                  {label[lang]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t.titleInSellerName} htmlFor="title_in_seller_name">
            <select
              id="title_in_seller_name"
              name="title_in_seller_name"
              defaultValue={l?.title_in_seller_name == null ? "" : l.title_in_seller_name ? "yes" : "no"}
              className="input"
            >
              <option value="">{t.notSet}</option>
              <option value="yes">{lang === "es" ? "Sí" : "Yes"}</option>
              <option value="no">No</option>
            </select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="confotur" defaultChecked={l?.confotur} />
          {t.confotur}
        </label>
        <h3 className="pt-2 font-medium text-slate-900">{t.costsTitle}</h3>
        </>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.hoa} htmlFor="hoa_monthly_usd">{numberInput("hoa_monthly_usd", l?.hoa_monthly_usd, "any")}</Field>
          {deal === "rent" && (
            <>
              <Field label={t.deposit} htmlFor="rent_deposit">{numberInput("rent_deposit", l?.rent_deposit, "any")}</Field>
              <Field label={t.minMonths} htmlFor="rent_min_months">{numberInput("rent_min_months", l?.rent_min_months)}</Field>
            </>
          )}
        </div>
      </Section>

      <Section title={t.stepDescription} help={t.descriptionHelp}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <Field label={t.titleEs} htmlFor="title_es">
              <input id="title_es" name="title_es" maxLength={120} defaultValue={l?.title_es ?? ""} className="input" />
            </Field>
            <Field label={t.descriptionEs} htmlFor="description_es">
              <textarea id="description_es" name="description_es" rows={6} maxLength={5000} defaultValue={l?.description_es ?? ""} className="input" />
            </Field>
          </div>
          <div className="space-y-4">
            <Field label={t.titleEn} htmlFor="title_en">
              <input id="title_en" name="title_en" maxLength={120} defaultValue={l?.title_en ?? ""} className="input" />
            </Field>
            <Field label={t.descriptionEn} htmlFor="description_en">
              <textarea id="description_en" name="description_en" rows={6} maxLength={5000} defaultValue={l?.description_en ?? ""} className="input" />
            </Field>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.contactWhatsApp} htmlFor="contact_whatsapp">
            <input id="contact_whatsapp" name="contact_whatsapp" inputMode="tel" defaultValue={l?.contact_whatsapp ?? ""} className="input" />
            <p className="mt-1 text-xs text-slate-500">{t.contactHelp}</p>
          </Field>
          {l && (
            <Field label={t.status} htmlFor="status">
              <select id="status" name="status" defaultValue={l.status === "draft" ? "live" : l.status} className="input">
                {Object.entries(listingStatuses)
                  .filter(([code]) => code !== "draft")
                  .map(([code, label]) => (
                    <option key={code} value={code}>
                      {label[lang]}
                    </option>
                  ))}
              </select>
            </Field>
          )}
        </div>
      </Section>

      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <button type="submit" name="intent" value="publish" disabled={busy} className="btn-primary px-6">
          {saving ? "…" : l ? t.saveChanges : t.publish}
        </button>
        <button type="submit" name="intent" value="draft" disabled={busy} className="btn-secondary">
          {t.saveDraft}
        </button>
        {uploading && <span className="self-center text-sm text-slate-600">{t.uploading}</span>}
      </div>
    </form>
  );
}
