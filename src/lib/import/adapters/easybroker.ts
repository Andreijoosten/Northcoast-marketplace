import "server-only";
import { cleanPhotoUrls, htmlToText, matchTown, toAmenities, toCoord, toCurrency, toInt, toNumber, toPropertyType } from "../normalize";
import { fetchJson } from "../safe-fetch";
import { mapLimit, testOverride } from "../util";
import { ImportError, type Adapter, type ImportedListing } from "../types";

// EasyBroker API v1: https://dev.easybroker.com (header "X-Authorization" with the
// agency's API key, from Settings > Integrations > API in EasyBroker).
const BASE = testOverride("EASYBROKER_API_BASE") ?? "https://api.easybroker.com/v1";

type Operation = { type?: string; amount?: number | string; currency?: string };
type ListItem = { public_id: string; status?: string };
type Page = { pagination?: { next_page?: string | null }; content?: ListItem[] };
type Detail = {
  public_id: string;
  title?: string;
  description?: string;
  public_url?: string;
  property_type?: string;
  status?: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  half_bathrooms?: number | null;
  construction_size?: number | string | null;
  lot_size?: number | string | null;
  floors?: number | null;
  age?: number | string | null;
  operations?: Operation[];
  location?: { name?: string; latitude?: number | string; longitude?: number | string } | string;
  property_images?: { url?: string }[];
  title_image_full?: string;
  features?: (string | { name?: string })[];
};

export const easyBroker: Adapter = async (source, deadline) => {
  const key = source.api_key?.trim();
  if (!key) throw new ImportError("Add your EasyBroker API key.");
  const headers = { "X-Authorization": key };

  const ids: string[] = [];
  for (let page = 1; page <= 200; page++) {
    const url = `${BASE}/properties?limit=50&page=${page}&${encodeURIComponent("search[statuses][]")}=published`;
    const res = await fetchJson<Page>(url, { headers });
    for (const p of res.content ?? []) if (p.public_id) ids.push(p.public_id);
    if (!res.pagination?.next_page || !(res.content ?? []).length) break;
  }

  let complete = true;
  const details = await mapLimit(ids, 5, async (id) => {
    if (Date.now() > deadline) {
      complete = false;
      return null;
    }
    return fetchJson<Detail>(`${BASE}/properties/${encodeURIComponent(id)}`, { headers }).catch(() => {
      complete = false;
      return null;
    });
  });

  const items: ImportedListing[] = [];
  for (const d of details) {
    if (!d || (d.status && d.status !== "published")) continue;
    const loc = typeof d.location === "string" ? { name: d.location } : (d.location ?? {});
    // EasyBroker writes locations as "Neighbourhood, City, Province".
    const parts = (loc.name ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const base = {
      url: d.public_url ?? null,
      propertyType: toPropertyType(d.property_type),
      town: matchTown(parts, parts[1] ?? parts[0]),
      neighbourhood: parts.length > 1 ? parts[0] : null,
      lat: toCoord(loc.latitude, 90),
      lng: toCoord(loc.longitude, 180),
      bedrooms: toInt(d.bedrooms),
      bathrooms: d.bathrooms != null ? (toNumber(d.bathrooms) ?? 0) + (toNumber(d.half_bathrooms) ?? 0) * 0.5 : null,
      builtM2: toNumber(d.construction_size) || null,
      lotM2: toNumber(d.lot_size) || null,
      floors: toInt(d.floors),
      amenities: toAmenities((d.features ?? []).map((f) => (typeof f === "string" ? f : f?.name))),
      title: d.title ?? null,
      description: htmlToText(d.description),
      photos: cleanPhotoUrls([...(d.property_images ?? []).map((p) => p.url), d.title_image_full]),
    } satisfies Omit<ImportedListing, "externalId" | "dealType" | "price" | "currency">;

    for (const op of d.operations ?? []) {
      // "temporary_rental" is short-term (holiday) rental, which the site does not list yet.
      const dealType = op.type === "sale" ? "sale" : op.type === "rental" ? "rent" : null;
      if (!dealType) continue;
      items.push({ ...base, externalId: `${d.public_id}:${dealType}`, dealType, price: toNumber(op.amount), currency: toCurrency(op.currency) });
    }
  }
  return { items, complete, warnings: [] };
};
