import "server-only";
import { towns } from "@/config/listing-options";
import {
  cleanPhotoUrls,
  decodeEntities,
  first,
  fold,
  htmlToText,
  matchTown,
  toCoord,
  toCurrency,
  toDealType,
  toInt,
  toNumber,
  toPropertyType,
} from "../normalize";
import { IMPORTER_NAME, safeFetch } from "../safe-fetch";
import { mapLimit } from "../util";
import { ImportError, type Adapter, type ImportedListing } from "../types";

/*
 * Import from the agent's own website, with their permission (they confirm they
 * own the site when they connect it). Finds property pages through the site's
 * sitemap, then reads each page's structured data (schema.org JSON-LD and
 * Open Graph tags), which most real-estate themes and site builders publish.
 * Anything the page doesn't state clearly (price, sale or rent, town) makes
 * the listing a draft for the agent to complete.
 */

const MAX_PAGES = 250;
const LISTING_PATH =
  /\/(propiedad(es)?|property|properties|listings?|inmuebles?|estate_property|real-estate|bienes-raices|for-sale|for-rent|en-venta|en-alquiler|venta|alquiler|rent|sale|villas?|casas?|houses?|homes?|apartamentos?|apartments?|condos?|solar(es)?|terrenos?|lots?|land)\/[^/?#]+/i;
const NOT_LISTING =
  /\/(category|categoria|tag|etiqueta|author|autor|page|blog|news|noticias|wp-content|wp-json|feed|contact|contacto|about|nosotros|agent|agente|search|buscar)(\/|$)|\.(jpe?g|png|webp|gif|pdf|xml)$/i;

function sameSite(a: string, b: string) {
  const strip = (h: string) => h.replace(/^www\./, "");
  try {
    return strip(new URL(a).hostname) === strip(new URL(b).hostname);
  } catch {
    return false;
  }
}

function locs(xml: string) {
  return [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => decodeEntities(m[1]));
}

/** Property page URLs from the site's sitemaps (following sitemap indexes). */
async function sitemapUrls(site: URL, deadline: number) {
  const queue: string[] = [];
  const robots = await safeFetch(new URL("/robots.txt", site).toString(), { maxBytes: 500_000 }).catch(() => null);
  if (robots?.ok) for (const m of robots.text.matchAll(/^\s*sitemap:\s*(\S+)/gim)) queue.push(m[1]);
  queue.push(...["/sitemap.xml", "/sitemap_index.xml", "/wp-sitemap.xml"].map((p) => new URL(p, site).toString()));

  const seen = new Set<string>();
  const pages = new Set<string>();
  // URLs found in a sitemap named for properties are all listings.
  const fromPropertySitemap = new Set<string>();
  while (queue.length && seen.size < 25 && Date.now() < deadline) {
    const url = queue.shift()!;
    if (seen.has(url) || !sameSite(url, site.toString())) continue;
    seen.add(url);
    const res = await safeFetch(url, { maxBytes: 10_000_000 }).catch(() => null);
    if (!res?.ok || !/<(urlset|sitemapindex)/i.test(res.text)) continue;
    if (/<sitemapindex/i.test(res.text)) {
      // Visit property sitemaps first.
      const score = (u: string) => (/propert|propied|listing|inmueble/i.test(u) ? 1 : 0);
      const children = locs(res.text).sort((a, b) => score(b) - score(a));
      queue.unshift(...children.filter((c) => !/(post|page|category|tag|author)-sitemap/i.test(c) || /propert|propied/i.test(c)));
      continue;
    }
    const isPropertyMap = /propert|propied|listing|inmueble|estate/i.test(url);
    for (const loc of locs(res.text)) {
      if (!sameSite(loc, site.toString()) || NOT_LISTING.test(loc)) continue;
      if (isPropertyMap) fromPropertySitemap.add(loc);
      if (isPropertyMap || LISTING_PATH.test(new URL(loc).pathname)) pages.add(loc);
    }
  }
  return { pages: [...pages], fromPropertySitemap };
}

/** Without a sitemap: links on the home page (and listing index pages it links to) that look like property pages. */
async function crawlLinks(site: URL, deadline: number) {
  const pages = new Set<string>();
  const indexes = [site.toString()];
  const visited = new Set<string>();
  while (indexes.length && visited.size < 8 && Date.now() < deadline) {
    const url = indexes.shift()!;
    if (visited.has(url)) continue;
    visited.add(url);
    const res = await safeFetch(url, { maxBytes: 5_000_000 }).catch(() => null);
    if (!res?.ok) continue;
    for (const m of res.text.matchAll(/<a\s[^>]*href=["']([^"'#]+)["']/gi)) {
      let link: string;
      try {
        link = new URL(decodeEntities(m[1]), res.url).toString();
      } catch {
        continue;
      }
      if (!sameSite(link, site.toString()) || NOT_LISTING.test(link)) continue;
      const path = new URL(link).pathname.replace(/\/$/, "");
      if (LISTING_PATH.test(path + "/x") && path.split("/").filter(Boolean).length === 1) indexes.push(link);
      else if (LISTING_PATH.test(path)) pages.add(link.split("?")[0]);
    }
  }
  return [...pages];
}

type Obj = Record<string, unknown>;

/** All JSON-LD objects in the page, with @graph flattened. */
function jsonLd(html: string): Obj[] {
  const out: Obj[] = [];
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const stack = Array.isArray(data) ? data : [data];
      while (stack.length) {
        const o = stack.shift();
        if (!o || typeof o !== "object") continue;
        out.push(o);
        if (Array.isArray(o["@graph"])) stack.push(...o["@graph"]);
      }
    } catch {
      // ignore broken JSON-LD
    }
  }
  return out;
}

const typeOf = (o: Obj) => (Array.isArray(o["@type"]) ? o["@type"] : [o["@type"]]).map((t) => String(t ?? ""));
const PLACE_TYPES = /^(RealEstateListing|Product|Offer|Residence|House|SingleFamilyResidence|Apartment|ApartmentComplex|Accommodation|Place|LandmarksOrHistoricalBuildings|Landform)$/;

function meta(html: string, name: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, "gi");
  return [...html.matchAll(re)].map((m) => decodeEntities(m[0].match(/content=["']([^"']*)["']/i)?.[1] ?? "")).filter(Boolean);
}

/** A price written on the page, like "US$ 250,000" or "RD$ 45,000". */
function priceFromText(text: string) {
  const m = text.match(/(US\$|USD|RD\$|DOP|\$)\s?([\d][\d.,]{2,})/i) ?? text.match(/([\d][\d.,]{3,})\s?(USD|DOP|US\$|RD\$)/i);
  if (!m) return null;
  const [cur, num] = /^\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
  return { price: toNumber(num), currency: toCurrency(cur.startsWith("$") ? "USD" : cur) };
}

/** Photos in the page body: between the title and any "similar properties" section. */
function bodyImages(html: string, base: string) {
  const start = Math.max(0, html.search(/<h1[\s>]/i));
  const rest = html.slice(start);
  const stop = rest.search(/(similar|related|relacionad|similares|otras propiedades|you may also like|tambi[eé]n te puede)/i);
  const section = stop > 0 ? rest.slice(0, stop) : rest;
  const urls: string[] = [];
  for (const m of section.matchAll(/(?:src|data-src|data-lazy-src|href|data-bg|data-image)=["']([^"']+\.(?:jpe?g|webp|png))(?:\?[^"']*)?["']/gi)) {
    const u = m[1];
    if (/(logo|icon|avatar|favicon|sprite|placeholder|banner|flag|marker|whatsapp|loader)/i.test(u)) continue;
    urls.push(u.replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, ""));
  }
  return cleanPhotoUrls(urls, base, 30);
}

export function readPage(url: string, html: string): ImportedListing {
  const nodes = jsonLd(html);
  const place = nodes.find((o) => typeOf(o).some((t) => PLACE_TYPES.test(t)) && typeOf(o).every((t) => t !== "Organization")) ?? {};
  const offers = (Array.isArray(place.offers) ? place.offers[0] : place.offers) as Obj | undefined;
  const offerNode = offers ?? (typeOf(place).includes("Offer") ? place : nodes.find((o) => typeOf(o).includes("Offer")));
  const about = (place.itemOffered ?? place.about ?? (offerNode as Obj | undefined)?.itemOffered ?? {}) as Obj;
  const address = (place.address ?? about.address ?? {}) as Obj;
  const geo = (place.geo ?? about.geo ?? {}) as Obj;

  const title = first(
    typeof place.name === "string" ? place.name : null,
    meta(html, "og:title")[0],
    htmlToText(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ""),
  );
  const description = first(
    typeof place.description === "string" ? htmlToText(place.description) : null,
    meta(html, "og:description")[0],
    meta(html, "description")[0],
  );

  let price = toNumber(offerNode?.price ?? (offerNode?.priceSpecification as Obj | undefined)?.price ?? meta(html, "product:price:amount")[0]);
  let currency = toCurrency(offerNode?.priceCurrency ?? meta(html, "product:price:currency")[0]);
  let guessed = false;
  const pageText = htmlToText(html.replace(/<(header|footer|nav)[\s\S]*?<\/\1>/gi, "")).slice(0, 20000);
  if (!price) {
    const p = priceFromText(pageText);
    if (p?.price) {
      price = p.price;
      currency = p.currency;
      guessed = true;
    }
  }

  const haystack = `${url} ${title ?? ""}`;
  const dealType = toDealType(offerNode?.businessFunction) ?? toDealType(haystack.match(/(alquiler|rent|for-rent|en-alquiler|renta|venta|sale|for-sale|en-venta)/i)?.[0]);
  const locality = first(address.addressLocality as string, address.addressRegion as string);
  // Look for one of our towns in the address, title or text; otherwise use the address locality.
  const townCandidates = [locality, title, pageText.slice(0, 3000)].filter(Boolean) as string[];
  let town = matchTown(townCandidates.slice(0, 2), locality);
  if (!town || !towns.some((t) => t.code === town)) {
    const inText = towns.find((t) => fold(pageText.slice(0, 3000)).includes(fold(t.label.es)));
    if (inText) town = inText.code;
  }

  const ldImages = [place.image, about.image, place.photo]
    .flat()
    .map((i) => (typeof i === "string" ? i : (i as Obj | undefined)?.url ?? (i as Obj | undefined)?.contentUrl));
  let photos = cleanPhotoUrls([...ldImages, ...meta(html, "og:image")], url);
  if (photos.length < 3) photos = cleanPhotoUrls([...photos, ...bodyImages(html, url)], url);

  const floor = (place.floorSize ?? about.floorSize) as Obj | undefined;
  return {
    externalId: url.replace(/[?#].*$/, "").replace(/\/$/, ""),
    url,
    dealType,
    propertyType: toPropertyType(first(about["@type"] as string, typeOf(place).find((t) => /House|Apartment|Residence/.test(t)), haystack)),
    price,
    currency,
    town,
    lat: toCoord(geo.latitude, 90),
    lng: toCoord(geo.longitude, 180),
    bedrooms: toInt(place.numberOfBedrooms ?? about.numberOfBedrooms ?? place.numberOfRooms ?? about.numberOfRooms),
    bathrooms: toNumber(place.numberOfBathroomsTotal ?? about.numberOfBathroomsTotal),
    builtM2: toNumber(floor?.value) || null,
    title: title ? title.split(/\s[|–-]\s/)[0].trim() : null,
    description,
    photos,
    guessed,
  };
}

export const website: Adapter = async (source, deadline) => {
  if (!source.url) throw new ImportError("Add your website address.");
  let site: URL;
  try {
    site = new URL(/^https?:\/\//i.test(source.url) ? source.url : `https://${source.url}`);
  } catch {
    throw new ImportError("That website address is not valid.");
  }
  const home = await safeFetch(site.toString(), { maxBytes: 5_000_000 });
  if (!home.ok) throw new ImportError(`Your website answered with error ${home.status}.`);
  site = new URL(home.url);

  const robots = await safeFetch(new URL("/robots.txt", site).toString(), { maxBytes: 500_000 }).catch(() => null);
  const blocked = new RegExp(`user-agent:\\s*${IMPORTER_NAME}\\s*\\n(?:[^\\n]*\\n)*?\\s*disallow:\\s*\\/\\s*$`, "im");
  if (robots?.ok && blocked.test(robots.text)) {
    throw new ImportError("Your website's robots.txt blocks our importer.");
  }

  let { pages } = await sitemapUrls(site, deadline);
  if (!pages.length) pages = await crawlLinks(site, deadline);
  if (!pages.length) throw new ImportError("No property pages were found on your website. Send us the address of one property page so we can look.");

  const warnings: string[] = [];
  let complete = true;
  if (pages.length > MAX_PAGES) {
    warnings.push(`Only the first ${MAX_PAGES} of ${pages.length} pages were read.`);
    pages = pages.slice(0, MAX_PAGES);
    complete = false;
  }

  const results = await mapLimit(pages, 4, async (url) => {
    if (Date.now() > deadline) {
      complete = false;
      return null;
    }
    const res = await safeFetch(url, { maxBytes: 5_000_000 }).catch(() => null);
    if (!res?.ok) {
      complete = false;
      return null;
    }
    const item = readPage(res.url, res.text);
    // A page without a title or photos is probably not a property page.
    return item.title && item.photos.length ? item : null;
  });
  return { items: results.filter((x): x is ImportedListing => !!x), complete, warnings };
};
