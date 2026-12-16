import type { MetadataRoute } from "next";
import { locales } from "@/i18n";
import { getSitemapListings } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/listings", "/list", "/sell", "/agents", "/terms", "/privacy"];
  const listings = await getSitemapListings();
  const both = (path: string) => ({
    languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}${path}`])),
  });
  return [
    ...pages.flatMap((p) => locales.map((l) => ({ url: `${siteUrl}/${l}${p}`, alternates: both(p) }))),
    ...listings.flatMap((x) =>
      locales.map((l) => ({
        url: `${siteUrl}/${l}/listings/${x.id}`,
        lastModified: x.updated_at,
        alternates: both(`/listings/${x.id}`),
      })),
    ),
  ];
}
