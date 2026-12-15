import {
  amenities,
  dealTypes,
  propertyTypes,
  towns,
  type Amenity,
  type DealType,
  type PropertyType,
} from "@/config/listing-options";
import type { SearchFilters } from "./types";

type RawParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function num(v: string | string[] | undefined) {
  const s = one(v);
  if (!s) return undefined;
  const n = Number(s.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Turn the URL query string (?town=sosua&minBeds=2…) into safe, typed filters. */
export function parseFilters(params: RawParams): SearchFilters {
  const deal = one(params.deal);
  const town = one(params.town);
  const type = one(params.type);
  const sort = one(params.sort);
  const amenityRaw = params.amenity;
  const amenityList = (Array.isArray(amenityRaw) ? amenityRaw : amenityRaw ? [amenityRaw] : []).filter(
    (a): a is Amenity => a in amenities,
  );
  const neighbourhood = one(params.neighbourhood);
  const townDef = towns.find((t) => t.code === town);

  return {
    deal: deal && deal in dealTypes ? (deal as DealType) : undefined,
    town: townDef?.code,
    neighbourhood: townDef && neighbourhood && townDef.neighbourhoods.includes(neighbourhood) ? neighbourhood : undefined,
    type: type && type in propertyTypes ? (type as PropertyType) : undefined,
    minPrice: num(params.minPrice),
    maxPrice: num(params.maxPrice),
    minBeds: num(params.minBeds),
    minBuilt: num(params.minBuilt),
    minLot: num(params.minLot),
    titled: one(params.titled) === "1" || undefined,
    amenity: amenityList.length ? amenityList : undefined,
    q: one(params.q)?.trim().slice(0, 80) || undefined,
    sort: sort === "price_asc" || sort === "price_desc" ? sort : "newest",
    page: Math.max(1, Math.floor(num(params.page) ?? 1)),
  };
}

/** Build a query string from filters, e.g. for pagination links. */
export function filtersToQuery(f: SearchFilters, overrides: Partial<SearchFilters> = {}) {
  const merged = { ...f, ...overrides };
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    if (k === "sort" && v === "newest") continue;
    if (k === "page" && v === 1) continue;
    if (Array.isArray(v)) v.forEach((x) => sp.append(k, String(x)));
    else sp.set(k, v === true ? "1" : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
