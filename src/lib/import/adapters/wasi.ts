import "server-only";
import { cleanPhotoUrls, htmlToText, matchTown, toAmenities, toCoord, toCurrency, toInt, toNumber, toPropertyType } from "../normalize";
import { fetchJson } from "../safe-fetch";
import { testOverride } from "../util";
import { ImportError, type Adapter, type ImportedListing } from "../types";

// Wasi API v1: https://api.wasi.co/docs (id_company + wasi_token, which Wasi
// support gives to Pro and Enterprise plans).
const BASE = testOverride("WASI_API_BASE") ?? "https://api.wasi.co/v1";

type Property = Record<string, unknown> & {
  id_property: number | string;
  title?: string;
  for_sale?: boolean | string;
  for_rent?: boolean | string;
  galleries?: unknown;
  main_image?: { url_big?: string; url_original?: string; url?: string };
  features?: { internal?: { nombre?: string; name?: string }[]; external?: { nombre?: string; name?: string }[] };
};

const yes = (v: unknown) => v === true || v === 1 || v === "1" || v === "true";

/** Collect the largest version of every image in Wasi's nested gallery objects. */
function galleryUrls(g: unknown, out: string[] = []): string[] {
  if (!g || typeof g !== "object") return out;
  const o = g as Record<string, unknown>;
  const best = o.url_original ?? o.url_big ?? o.url;
  if (typeof best === "string") {
    out.push(best);
    return out;
  }
  for (const v of Object.values(o)) galleryUrls(v, out);
  return out;
}

/** Wasi returns lists as an object with keys "0", "1", ... next to "total" and "status". */
function rows<T>(res: Record<string, unknown>): T[] {
  return Object.entries(res)
    .filter(([k]) => /^\d+$/.test(k))
    .map(([, v]) => v as T);
}

export const wasi: Adapter = async (source) => {
  const company = source.account_id?.trim();
  const token = source.api_key?.trim();
  if (!company || !token) throw new ImportError("Add your Wasi company id and token.");
  const auth = { id_company: company, wasi_token: token };
  const post = (path: string, extra: Record<string, string> = {}) =>
    fetchJson<Record<string, unknown>>(`${BASE}${path}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...auth, ...extra }),
    });

  const typeNames = new Map<string, string>();
  const types = await post("/property-type/all").catch(() => ({}) as Record<string, unknown>);
  for (const t of rows<{ id_property_type: number; nombre?: string; name?: string }>(types)) {
    typeNames.set(String(t.id_property_type), t.nombre ?? t.name ?? "");
  }

  const all: Property[] = [];
  for (let skip = 0; skip < 20000; skip += 100) {
    const res = await post("/property/search", { skip: String(skip), take: "100" });
    if (res.status === "error") throw new ImportError(String(res.message ?? "Wasi refused the company id or token."));
    const page = rows<Property>(res);
    all.push(...page);
    if (page.length < 100) break;
  }

  const items: ImportedListing[] = [];
  for (const p of all) {
    const availability = String(p.availability_label ?? "").toLowerCase();
    const status = /vendid|sold/.test(availability) ? "sold" : /alquilad|rented/.test(availability) ? "rented" : /reserv/.test(availability) ? "under_offer" : null;
    const features = [...(p.features?.internal ?? []), ...(p.features?.external ?? [])].map((f) => f.nombre ?? f.name);
    const base = {
      url: (p.link as string) ?? null,
      propertyType: toPropertyType(typeNames.get(String(p.id_property_type)) ?? p.property_type_label),
      town: matchTown([p.zone_label as string, p.location_label as string, p.city_label as string], p.city_label as string),
      neighbourhood: ((p.zone_label || p.location_label) as string) || null,
      lat: toCoord(p.latitude, 90),
      lng: toCoord(p.longitude, 180),
      bedrooms: toInt(p.bedrooms),
      bathrooms: toNumber(p.bathrooms),
      builtM2: toNumber(p.built_area) || null,
      lotM2: toNumber(p.area) || null,
      amenities: toAmenities(features),
      title: p.title ?? null,
      description: htmlToText((p.observations as string) ?? (p.comment as string)),
      photos: cleanPhotoUrls([p.main_image?.url_original ?? p.main_image?.url_big ?? p.main_image?.url, ...galleryUrls(p.galleries)]),
      status,
    } satisfies Omit<ImportedListing, "externalId" | "dealType" | "price" | "currency">;
    const currency = toCurrency(p.iso_currency);
    if (yes(p.for_sale)) items.push({ ...base, externalId: `${p.id_property}:sale`, dealType: "sale", price: toNumber(p.sale_price), currency });
    if (yes(p.for_rent)) items.push({ ...base, externalId: `${p.id_property}:rent`, dealType: "rent", price: toNumber(p.rent_price), currency });
  }
  return { items, complete: true, warnings: [] };
};
