"use client";
import { useState } from "react";
import { amenities, dealTypes, propertyTypes, towns } from "@/config/listing-options";
import { getDictionary, type Locale } from "@/i18n";
import type { SearchFilters as Filters } from "@/lib/types";

/** The filter panel on the search page. It submits as a normal form, so results are shareable links. */
export function SearchFilters({ lang, filters }: { lang: Locale; filters: Filters }) {
  const t = getDictionary(lang);
  const [town, setTown] = useState(filters.town ?? "");
  const [deal, setDeal] = useState(filters.deal ?? "");
  const neighbourhoods = towns.find((x) => x.code === town)?.neighbourhoods ?? [];
  const featured = ["pool", "ocean_view", "gated", "generator"].filter(
    (a) => a in amenities,
  ) as (keyof typeof amenities)[];

  return (
    <form action={`/${lang}/listings`} method="get" className="card space-y-4 p-4">
      <p className="font-semibold text-slate-900">{t.search.filters}</p>
      <div>
        <label className="label" htmlFor="f-deal">{t.search.deal}</label>
        <select id="f-deal" name="deal" value={deal} onChange={(e) => setDeal(e.target.value as typeof deal)} className="input">
          <option value="">{t.search.any}</option>
          {Object.entries(dealTypes).map(([code, label]) => (
            <option key={code} value={code}>{label[lang]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="f-town">{t.search.town}</label>
        <select id="f-town" name="town" value={town} onChange={(e) => setTown(e.target.value)} className="input">
          <option value="">{t.search.any}</option>
          {towns.map((x) => (
            <option key={x.code} value={x.code}>{x.label[lang]}</option>
          ))}
        </select>
      </div>
      {neighbourhoods.length > 0 && (
        <div>
          <label className="label" htmlFor="f-nb">{t.search.neighbourhood}</label>
          <select id="f-nb" name="neighbourhood" defaultValue={filters.neighbourhood ?? ""} className="input" key={town}>
            <option value="">{t.search.any}</option>
            {neighbourhoods.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="label" htmlFor="f-type">{t.search.type}</label>
        <select id="f-type" name="type" defaultValue={filters.type ?? ""} className="input">
          <option value="">{t.search.any}</option>
          {Object.entries(propertyTypes).map(([code, label]) => (
            <option key={code} value={code}>{label[lang]}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="f-min">{t.search.minPrice}</label>
          <input id="f-min" name="minPrice" type="number" min={0} step={1000} inputMode="numeric" defaultValue={filters.minPrice ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="f-max">{t.search.maxPrice}</label>
          <input id="f-max" name="maxPrice" type="number" min={0} step={1000} inputMode="numeric" defaultValue={filters.maxPrice ?? ""} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="f-beds">{t.search.minBeds}</label>
        <select id="f-beds" name="minBeds" defaultValue={filters.minBeds ?? ""} className="input">
          <option value="">{t.search.any}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="f-built">{t.search.minBuilt}</label>
          <input id="f-built" name="minBuilt" type="number" min={0} inputMode="numeric" defaultValue={filters.minBuilt ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="f-lot">{t.search.minLot}</label>
          <input id="f-lot" name="minLot" type="number" min={0} inputMode="numeric" defaultValue={filters.minLot ?? ""} className="input" />
        </div>
      </div>
      <fieldset>
        <legend className="label">{t.search.amenities}</legend>
        <div className="space-y-1">
          {featured.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="amenity" value={a} defaultChecked={filters.amenity?.includes(a)} />
              {amenities[a][lang]}
            </label>
          ))}
        </div>
      </fieldset>
      {deal !== "rent" && (
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="titled" value="1" defaultChecked={filters.titled} className="mt-0.5" />
        {t.search.titledOnly}
      </label>
      )}
      <div>
        <label className="label" htmlFor="f-q">{t.search.keyword}</label>
        <input id="f-q" name="q" defaultValue={filters.q ?? ""} placeholder={t.search.keywordPlaceholder} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="f-sort">{t.search.sort}</label>
        <select id="f-sort" name="sort" defaultValue={filters.sort ?? "newest"} className="input">
          <option value="newest">{t.search.newest}</option>
          <option value="price_asc">{t.search.priceAsc}</option>
          <option value="price_desc">{t.search.priceDesc}</option>
        </select>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="btn-primary flex-1">{t.search.apply}</button>
        <a href={`/${lang}/listings`} className="btn-secondary">{t.search.reset}</a>
      </div>
    </form>
  );
}
