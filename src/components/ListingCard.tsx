/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { dealTypes, propertyTypes, townLabel } from "@/config/listing-options";
import { getDictionary, pick, type Locale } from "@/i18n";
import { formatArea } from "@/lib/format";
import type { ListingWithPhotos } from "@/lib/types";
import { Price } from "./Price";
import { TitleBadge } from "./TitleBadge";

export function ListingCard({ listing, lang }: { listing: ListingWithPhotos; lang: Locale }) {
  const t = getDictionary(lang);
  const cover = listing.photos[0]?.url;
  const title = pick(lang, listing.title_es, listing.title_en);
  return (
    <Link href={`/${lang}/listings/${listing.id}`} className="card group block overflow-hidden transition hover:shadow-md">
      <div className="relative aspect-[4/3] bg-slate-100">
        {cover ? (
          <img src={cover} alt={title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">{t.listing.noPhotos}</div>
        )}
        <span className="absolute left-2 top-2 rounded-md bg-white/90 px-2 py-0.5 text-xs font-semibold text-slate-800">
          {dealTypes[listing.deal_type][lang]}
        </span>
      </div>
      <div className="space-y-1.5 p-4">
        <Price listing={listing} lang={lang} className="text-lg font-bold text-slate-900" />
        <p className="line-clamp-2 text-sm font-medium text-slate-800">{title}</p>
        <p className="text-xs text-slate-500">
          {propertyTypes[listing.property_type][lang]} · {listing.neighbourhood ? `${listing.neighbourhood}, ` : ""}
          {townLabel(listing.town, lang)}
        </p>
        <p className="flex flex-wrap gap-x-3 text-xs text-slate-600">
          {listing.bedrooms != null && <span>{t.listing.beds(listing.bedrooms)}</span>}
          {listing.bathrooms != null && <span>{t.listing.baths(listing.bathrooms)}</span>}
          {listing.built_m2 != null && <span>{formatArea(listing.built_m2, lang)}</span>}
          {listing.built_m2 == null && listing.lot_m2 != null && <span>{formatArea(listing.lot_m2, lang)}</span>}
        </p>
        {listing.deal_type === "sale" && (
          <div className="pt-1">
            <TitleBadge status={listing.title_status} lang={lang} />
          </div>
        )}
      </div>
    </Link>
  );
}
