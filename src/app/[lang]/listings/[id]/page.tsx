import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { brand } from "@/config/brand";
import {
  amenities as amenityLabels,
  dealTypes,
  furnishedOptions,
  kitchenTypes,
  listingStatuses,
  propertyTypes,
  townLabel,
} from "@/config/listing-options";
import { Gallery } from "@/components/Gallery";
import { LocationMap } from "@/components/LocationMap";
import { Price } from "@/components/Price";
import { TitleBadge } from "@/components/TitleBadge";
import { getDictionary, hasLocale, pick, type Locale } from "@/i18n";
import { getListing } from "@/lib/data";
import { mapPoint } from "@/lib/geo";
import { cleanPhone, formatArea, formatDate, formatMoney, formatNumber, m2ToTareas } from "@/lib/format";
import { siteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/listings/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!hasLocale(lang)) return {};
  const listing = await getListing(id);
  if (!listing) return {};
  const title = pick(lang, listing.title_es, listing.title_en);
  const description = pick(lang, listing.description_es, listing.description_en).slice(0, 160);
  const image = listing.photos[0]?.url;
  return {
    title,
    description,
    openGraph: { title, description, images: image ? [image.startsWith("/") ? `${siteUrl}${image}` : image] : [] },
  };
}

export default async function ListingPage({ params }: PageProps<"/[lang]/listings/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8 text-slate-500">…</div>}>
      <ListingContent params={params} />
    </Suspense>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{children}</dd>
    </div>
  );
}

async function ListingContent({ params }: { params: PageProps<"/[lang]/listings/[id]">["params"] }) {
  const { lang: rawLang, id } = await params;
  if (!hasLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const listing = await getListing(id);
  if (!listing) notFound();

  const t = getDictionary(lang);
  const L = t.listing;
  const title = pick(lang, listing.title_es, listing.title_en);
  const description = pick(lang, listing.description_es, listing.description_en);
  const url = `${siteUrl}/${lang}/listings/${listing.id}`;
  const whatsapp = cleanPhone(listing.contact_whatsapp || listing.owner?.whatsapp || brand.contactWhatsApp);
  const yesNo = (v: boolean | null) => (v == null ? L.notStated : v ? L.yes : L.no);
  const point = mapPoint(listing);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href={`/${lang}/listings`} className="text-sm text-brand-700 hover:underline">
        ← {L.back}
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-8">
          <Gallery photos={listing.photos} title={title} emptyLabel={L.noPhotos} />

          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                {dealTypes[listing.deal_type][lang]}
              </span>
              {listing.status !== "live" && (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                  {listingStatuses[listing.status][lang]}
                </span>
              )}
              {listing.deal_type === "sale" && <TitleBadge status={listing.title_status} lang={lang} />}
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">{title}</h1>
            <p className="mt-1 text-slate-600">
              {propertyTypes[listing.property_type][lang]} · {listing.neighbourhood ? `${listing.neighbourhood}, ` : ""}
              {townLabel(listing.town, lang)}
            </p>
            <Price listing={listing} lang={lang} className="mt-3 block text-3xl font-bold text-slate-900" />
            {listing.price_negotiable && <p className="text-sm text-emerald-700">{L.negotiable}</p>}
          </div>

          {description && (
            <section>
              <h2 className="text-lg font-semibold">{L.description}</h2>
              <p className="mt-2 whitespace-pre-line text-slate-700">{description}</p>
            </section>
          )}

          <section className="grid gap-x-8 md:grid-cols-2">
            <div>
              <h2 className="text-lg font-semibold">{L.keyFacts}</h2>
              <dl className="mt-2">
                <Fact label={L.propertyType}>{propertyTypes[listing.property_type][lang]}</Fact>
                {listing.bedrooms != null && <Fact label={L.bedrooms}>{listing.bedrooms}</Fact>}
                {listing.bathrooms != null && <Fact label={L.bathrooms}>{formatNumber(listing.bathrooms, lang)}</Fact>}
                {listing.built_m2 != null && <Fact label={L.built}>{formatArea(listing.built_m2, lang)}</Fact>}
                {listing.lot_m2 != null && (
                  <Fact label={L.lot}>
                    {formatArea(listing.lot_m2, lang)} ({formatNumber(m2ToTareas(listing.lot_m2), lang)} {L.tareas})
                  </Fact>
                )}
                {listing.floors != null && <Fact label={L.floors}>{listing.floors}</Fact>}
                {listing.year_built != null && <Fact label={L.yearBuilt}>{listing.year_built}</Fact>}
                {listing.beach_distance_m != null && (
                  <Fact label={L.beachDistance}>{formatNumber(listing.beach_distance_m, lang)} m</Fact>
                )}
              </dl>
            </div>
            <div>
              <h2 className="mt-6 text-lg font-semibold md:mt-0">{L.rooms}</h2>
              <dl className="mt-2">
                {listing.kitchen_type && <Fact label={L.kitchen}>{kitchenTypes[listing.kitchen_type][lang]}</Fact>}
                <Fact label={L.livingRoom}>{listing.has_living_room ? L.yes : L.no}</Fact>
                <Fact label={L.diningRoom}>{listing.has_dining_room ? L.yes : L.no}</Fact>
                {listing.furnished && <Fact label={L.furnished}>{furnishedOptions[listing.furnished][lang]}</Fact>}
              </dl>
              {(listing.hoa_monthly_usd != null || listing.rent_deposit != null || listing.rent_min_months != null) && (
                <>
                  <h2 className="mt-6 text-lg font-semibold">{L.costs}</h2>
                  <dl className="mt-2">
                    {listing.hoa_monthly_usd != null && (
                      <Fact label={L.hoa}>
                        {formatMoney(listing.hoa_monthly_usd, "USD", lang)} {L.perMonth}
                      </Fact>
                    )}
                    {listing.rent_deposit != null && (
                      <Fact label={L.deposit}>{formatMoney(listing.rent_deposit, listing.currency, lang)}</Fact>
                    )}
                    {listing.rent_min_months != null && (
                      <Fact label={L.minTerm}>
                        {listing.rent_min_months} {L.months}
                      </Fact>
                    )}
                  </dl>
                </>
              )}
            </div>
          </section>

          {listing.amenities.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold">{L.amenities}</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {listing.amenities.map((a) => (
                  <li key={a} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
                    {amenityLabels[a]?.[lang] ?? a}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {point && (
            <section>
              <h2 className="text-lg font-semibold">{L.location}</h2>
              <LocationMap point={point} kind={point.kind} label={L.location} className="mt-2 h-72 w-full" />
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
                <p>{point.kind === "exact" ? "" : point.kind === "area" ? L.approxLocation : L.townLocation}</p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-700 hover:underline"
                >
                  {L.openInGoogleMaps} ↗
                </a>
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 p-5">
            <h2 className="font-semibold text-slate-900">{L.trustPanel}</h2>
            <dl>
              {listing.deal_type === "sale" && (
                <>
                  <Fact label={L.titleStatus}>
                    <TitleBadge status={listing.title_status} lang={lang} />
                  </Fact>
                  <Fact label={L.titleInSellerName}>{yesNo(listing.title_in_seller_name)}</Fact>
                  <Fact label={L.confotur}>{listing.confotur ? L.yes : L.no}</Fact>
                </>
              )}
              <Fact label={L.lastConfirmed}>{formatDate(listing.last_confirmed_at, lang)}</Fact>
            </dl>
            <p className="rounded-lg bg-sand-50 p-3 text-xs text-amber-900">
              {listing.deal_type === "rent" ? L.rentNote : L.lawyerNote}
            </p>
          </div>

          <div className="card space-y-3 p-5">
            {listing.owner && (
              <div className="text-sm">
                <p className="text-slate-500">{L.listedBy}</p>
                <p className="font-semibold text-slate-900">{listing.owner.full_name}</p>
                {listing.owner.role === "owner" ? (
                  <p className="mt-1 inline-block rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                    {L.privateOwner}
                  </p>
                ) : (
                  listing.owner.agency_name && <p className="text-slate-600">{listing.owner.agency_name}</p>
                )}
              </div>
            )}
            {whatsapp && (
              <a
                className="btn w-full bg-[#25D366] text-white hover:brightness-95"
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(L.whatsAppMessage(title, url))}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {L.contactWhatsApp}
              </a>
            )}
            <div className="flex items-center gap-2 pt-1 text-sm">
              <span className="text-slate-500">{L.share}:</span>
              <a
                className="btn-secondary px-3 py-1"
                href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {L.shareWhatsApp}
              </a>
              <a
                className="btn-secondary px-3 py-1"
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {L.shareFacebook}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
