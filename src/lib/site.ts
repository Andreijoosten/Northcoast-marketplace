/**
 * The public web address of the site, used in share links, search-engine
 * metadata and the sitemap. Set NEXT_PUBLIC_SITE_URL in Vercel to override it.
 */
export const PRODUCTION_URL = "https://northcoastcasas.com";

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_URL : "http://localhost:3000")
).replace(/\/$/, "");
