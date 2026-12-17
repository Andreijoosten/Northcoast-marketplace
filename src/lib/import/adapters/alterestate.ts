import "server-only";
import {
  cleanPhotoUrls,
  htmlToText,
  matchTown,
  toAmenities,
  toCoord,
  toCurrency,
  toFurnished,
  toInt,
  toNumber,
  toPropertyType,
} from "../normalize";
import { fetchJson } from "../safe-fetch";
import { mapLimit, testOverride } from "../util";
import { ImportError, type Adapter, type ImportedListing } from "../types";

// AlterEstate public API: https://dev.alterestate.com (header "aetoken", the agency's
// Public API Token from Settings > Public API Token).
const BASE = testOverride("ALTERESTATE_API_BASE") ?? "https://secure.alterestate.com/api/v1";

type Page = { count: number; next: string | null; results: { slug: string; uid?: string; show_on_website?: boolean }[] };
type Detail = Record<string, unknown> & {
  uid?: string;
  slug: string;
  name?: string;
  description?: string;
  short_description?: string;
  listing_type?: { id: number; listing?: string }[];
  category?: { name?: string; name_en?: string };
  gallery_image?: { image: string; priority?: number }[];
  featured_image?: string;
  lat_long?: { latitude?: number | string; longitude?: number | string } | false;
  amenities?: unknown[];
  show_on_website?: boolean;
};

function sqm(value: unknown, unit: unknown) {
  const n = toNumber(value);
  if (n == null || n === 0) return null;
  const u = String(unit ?? "").toLowerCase();
  if (u.includes("ft") || u.includes("pie")) return Math.round(n * 0.092903);
  if (u.includes("tarea")) return Math.round(n * 628.86);
  return n;
}

export const alterEstate: Adapter = async (source, deadline) => {
  const token = source.api_key?.trim();
  if (!token) throw new ImportError("Add your AlterEstate Public API Token.");
  const headers = { aetoken: token };

  const slugs: string[] = [];
  let url: string | null = `${BASE}/properties/filter/?page_size=30&page=1`;
  for (let i = 0; url && i < 200; i++) {
    const page: Page = await fetchJson<Page>(url, { headers });
    for (const r of page.results ?? []) if (r.slug && r.show_on_website !== false) slugs.push(r.slug);
    url = page.next;
  }

  let complete = true;
  const details = await mapLimit(slugs, 5, async (slug) => {
    if (Date.now() > deadline) {
      complete = false;
      return null;
    }
    return fetchJson<Detail>(`${BASE}/properties/view/${encodeURIComponent(slug)}/`, { headers }).catch(() => {
      complete = false;
      return null;
    });
  });

  const items: ImportedListing[] = [];
  for (const d of details) {
    if (!d || d.show_on_website === false) continue;
    const types = (d.listing_type ?? []).map((t) => t.id);
    const photos = cleanPhotoUrls([
      d.featured_image,
      ...(d.gallery_image ?? []).slice().sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)).map((g) => g.image),
    ]);
    const geo = d.lat_long || null;
    const amenityNames = (d.amenities ?? []).map((a) =>
      typeof a === "object" && a ? ((a as { name?: string; name_en?: string }).name_en ?? (a as { name?: string }).name) : a,
    );
    const base = {
      url: null,
      propertyType: toPropertyType(d.category?.name_en ?? d.category?.name),
      town: matchTown([d.sector as string, d.city as string, d.province as string], d.city as string),
      neighbourhood: (d.sector as string) || null,
      lat: geo ? toCoord(geo.latitude, 90) : null,
      lng: geo ? toCoord(geo.longitude, 180) : null,
      bedrooms: toInt(d.room),
      bathrooms: toNumber(d.bathroom),
      builtM2: sqm(d.property_area, d.property_area_measurer),
      lotM2: sqm(d.terrain_area, d.terrain_area_measurer),
      floors: toInt(d.total_floors),
      yearBuilt: toInt(d.year_construction),
      amenities: toAmenities(amenityNames),
      title: (d.name as string) ?? null,
      description: htmlToText(d.description || d.short_description),
      photos,
    } satisfies Omit<ImportedListing, "externalId" | "dealType" | "price" | "currency">;
    const id = d.uid || d.slug;

    if (types.includes(1) || toNumber(d.sale_price)) {
      items.push({ ...base, externalId: `${id}:sale`, dealType: "sale", price: toNumber(d.sale_price), currency: toCurrency(d.currency_sale) });
    }
    if (types.includes(2) || types.includes(4) || toNumber(d.rent_price) || toNumber(d.furnished_price)) {
      const furnishedRent = !toNumber(d.rent_price) && toNumber(d.furnished_price);
      items.push({
        ...base,
        externalId: `${id}:rent`,
        dealType: "rent",
        price: furnishedRent ? toNumber(d.furnished_price) : toNumber(d.rent_price),
        currency: toCurrency(furnishedRent ? d.currency_furnished : d.currency_rent),
        furnished: furnishedRent ? "furnished" : toFurnished(d.furnished),
      });
    }
  }
  return { items, complete, warnings: [] };
};
