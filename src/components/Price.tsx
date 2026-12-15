import type { Locale } from "@/i18n";
import { getDictionary } from "@/i18n";
import { formatMoney } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function Price({ listing, lang, className = "" }: { listing: Listing; lang: Locale; className?: string }) {
  const t = getDictionary(lang);
  return (
    <span className={className}>
      {formatMoney(listing.price, listing.currency, lang)}
      {listing.deal_type === "rent" && <span className="text-sm font-normal text-slate-500"> {t.listing.perMonth}</span>}
      {listing.currency === "DOP" && (
        <span className="ml-1 text-xs font-normal text-slate-500">
          ({t.listing.approxUsd} {formatMoney(listing.price_usd, "USD", lang)})
        </span>
      )}
    </span>
  );
}
