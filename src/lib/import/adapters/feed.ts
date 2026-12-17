import "server-only";
import { XMLParser } from "fast-xml-parser";
import {
  cleanPhotoUrls,
  first,
  fold,
  htmlToText,
  matchTown,
  toAmenities,
  toCoord,
  toCurrency,
  toDealType,
  toFurnished,
  toInt,
  toNumber,
  toPropertyType,
} from "../normalize";
import { safeFetch } from "../safe-fetch";
import { ImportError, type Adapter, type ImportedListing } from "../types";

/*
 * A property feed URL (XML or JSON) that the agent's CRM or website exports.
 * Reads the Kyero v3 format, which most Spanish-language CRMs can export, and
 * most other XML/JSON feeds by looking for common field names in English and
 * Spanish.
 */

type Obj = Record<string, unknown>;

const LIST_NAMES = ["property", "properties", "listing", "listings", "inmueble", "inmuebles", "propiedad", "propiedades", "item", "items", "ad", "ads", "anuncio", "anuncios", "results", "data", "content"];

/** Find the array of property records anywhere in the parsed document. */
function findRecords(doc: unknown, depth = 0): Obj[] {
  if (depth > 6 || !doc || typeof doc !== "object") return [];
  if (Array.isArray(doc)) {
    if (doc.length && doc.every((d) => d && typeof d === "object" && !Array.isArray(d))) return doc as Obj[];
    return [];
  }
  const o = doc as Obj;
  for (const name of LIST_NAMES) {
    const key = Object.keys(o).find((k) => k.toLowerCase() === name);
    if (!key) continue;
    const v = o[key];
    if (Array.isArray(v) && v.length && typeof v[0] === "object") return v as Obj[];
    if (v && typeof v === "object") {
      const inner = findRecords(v, depth + 1);
      if (inner.length) return inner;
      // A single property is parsed as an object, not an array.
      if (name === "property" || name === "listing" || name === "inmueble" || name === "propiedad") return [v as Obj];
    }
  }
  let best: Obj[] = [];
  for (const v of Object.values(o)) {
    const found = findRecords(v, depth + 1);
    if (found.length > best.length) best = found;
  }
  return best;
}

/** Text of a field that may be a string, a number, or an XML node with "#text". */
function text(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === "string") return v.trim() || null;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (typeof v === "object" && !Array.isArray(v) && "#text" in (v as Obj)) return text((v as Obj)["#text"]);
  return null;
}

/** First field whose name (case-insensitive) matches one of `names`. Supports "a.b" paths. */
function get(o: Obj, ...names: string[]): unknown {
  for (const name of names) {
    let cur: unknown = o;
    for (const part of name.split(".")) {
      if (!cur || typeof cur !== "object" || Array.isArray(cur)) {
        cur = undefined;
        break;
      }
      const key = Object.keys(cur as Obj).find((k) => k.toLowerCase() === part);
      cur = key ? (cur as Obj)[key] : undefined;
    }
    if (cur != null && cur !== "") return cur;
  }
  return undefined;
}

/** Every string under a node that looks like an image URL. */
function imageUrls(v: unknown, out: string[] = []): string[] {
  if (v == null) return out;
  if (typeof v === "string") {
    if (/^https?:\/\//i.test(v.trim())) out.push(v.trim());
    return out;
  }
  if (Array.isArray(v)) {
    for (const x of v) imageUrls(x, out);
    return out;
  }
  if (typeof v === "object") for (const x of Object.values(v as Obj)) imageUrls(x, out);
  return out;
}

/** A field with language versions: <desc><es>..</es><en>..</en></desc> or { es, en }. */
function langField(v: unknown): { es: string | null; en: string | null; any: string | null } {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o = v as Obj;
    const es = text(get(o, "es", "spa", "spanish", "espanol"));
    const en = text(get(o, "en", "eng", "english", "ingles"));
    return { es, en, any: es || en ? null : text(v) };
  }
  return { es: null, en: null, any: text(v) };
}

function list(v: unknown): unknown[] {
  if (v == null) return [];
  if (Array.isArray(v)) return v.flatMap((x) => list(x));
  if (typeof v === "object") {
    const o = v as Obj;
    if ("#text" in o) return [o["#text"]];
    return Object.values(o).flatMap((x) => list(x));
  }
  return String(v).split(/[,;|]/);
}

function toRecord(r: Obj, base: string): ImportedListing | null {
  const id = text(get(r, "id", "ref", "reference", "referencia", "codigo", "code", "property_id", "listing_id", "uid", "guid", "url", "link"));
  if (!id) return null;

  const freq = text(get(r, "price_freq", "operation", "operacion", "operation_type", "transaction", "transaccion", "listing_type", "deal_type", "tipo_operacion", "business_type", "category"));
  let dealType = toDealType(freq);
  const rentPrice = toNumber(text(get(r, "rent_price", "precio_alquiler", "rental_price", "price_rent")));
  const salePrice = toNumber(text(get(r, "sale_price", "precio_venta", "price_sale")));
  if (!dealType) dealType = salePrice ? "sale" : rentPrice ? "rent" : null;
  // Kyero uses price_freq "sale", "month" or "week"; weekly and nightly prices are holiday rentals.
  if (freq && /^(week|night|day|semana|noche|dia)/.test(fold(freq))) return null;

  const title = langField(get(r, "title", "titulo", "name", "nombre", "headline"));
  const desc = langField(get(r, "desc", "description", "descripcion", "body", "content", "observaciones"));
  const town = text(get(r, "town", "city", "ciudad", "municipio", "location.town", "location.city", "address.city", "address.locality", "localidad"));
  const area = text(get(r, "area", "sector", "zone", "zona", "barrio", "neighbourhood", "neighborhood", "location.area", "location_detail", "address.area"));
  const province = text(get(r, "province", "provincia", "region", "state", "address.province"));

  const features = list(get(r, "features", "feature", "amenities", "amenidades", "caracteristicas", "extras"));
  const pool = get(r, "pool", "piscina");
  if (pool && text(pool) !== "0" && text(pool) !== "false") features.push("pool");

  const availability = fold(text(get(r, "status", "estado", "availability", "disponibilidad")) ?? "");
  const status = /(sold|vendid)/.test(availability)
    ? "sold"
    : /(rented|alquilad)/.test(availability)
      ? "rented"
      : /(reserv|under offer|pending)/.test(availability)
        ? "under_offer"
        : null;

  const price = toNumber(text(get(r, "price", "precio", "amount", "monto"))) ?? (dealType === "rent" ? rentPrice : salePrice);

  return {
    externalId: id.slice(0, 200),
    url: text(get(r, "url", "link", "permalink", "web_url", "public_url")),
    dealType,
    propertyType: toPropertyType(text(get(r, "type", "property_type", "tipo", "tipo_inmueble", "categoria", "category"))),
    price,
    currency: toCurrency(text(get(r, "currency", "moneda", "price_currency", "divisa"))),
    town: matchTown([area, town, province], town),
    neighbourhood: area,
    lat: toCoord(text(get(r, "latitude", "lat", "latitud", "location.latitude", "location.lat", "geo.lat", "geo.latitude")), 90),
    lng: toCoord(text(get(r, "longitude", "lng", "lon", "longitud", "location.longitude", "location.lng", "location.lon", "geo.lng", "geo.longitude")), 180),
    bedrooms: toInt(text(get(r, "beds", "bedrooms", "habitaciones", "dormitorios", "rooms", "recamaras"))),
    bathrooms: toNumber(text(get(r, "baths", "bathrooms", "banos", "baños"))),
    builtM2: toNumber(text(get(r, "surface_area.built", "built", "built_area", "construction_size", "area_construida", "metros_construidos", "m2", "size"))) || null,
    lotM2: toNumber(text(get(r, "surface_area.plot", "plot", "lot_size", "terrain_area", "solar", "area_terreno", "metros_terreno", "land_size"))) || null,
    yearBuilt: toInt(text(get(r, "year_built", "ano_construccion", "year"))),
    furnished: toFurnished(text(get(r, "furnished", "amueblado"))),
    amenities: toAmenities(features),
    titleEs: title.es,
    titleEn: title.en,
    title: title.any,
    descriptionEs: desc.es ? htmlToText(desc.es) : null,
    descriptionEn: desc.en ? htmlToText(desc.en) : null,
    description: desc.any ? htmlToText(desc.any) : null,
    photos: cleanPhotoUrls(imageUrls(first(get(r, "images", "image", "photos", "photo", "fotos", "foto", "pictures", "gallery", "galeria", "imagenes"))), base),
    status,
  };
}

export const xmlFeed: Adapter = async (source) => {
  if (!source.url) throw new ImportError("Add the address of your property feed.");
  const res = await safeFetch(source.url, { headers: { accept: "application/xml, text/xml, application/json;q=0.9, */*;q=0.5" } });
  if (!res.ok) throw new ImportError(`The feed address answered with error ${res.status}.`);
  const body = res.text.trim().replace(/^\uFEFF/, "");

  let doc: unknown;
  if (body.startsWith("{") || body.startsWith("[")) {
    try {
      doc = JSON.parse(body);
    } catch {
      throw new ImportError("The feed is not valid JSON.");
    }
  } else if (body.startsWith("<")) {
    if (/^<!doctype html|^<html/i.test(body)) throw new ImportError("That address is a web page, not a feed. Use the 'My website' option for web pages.");
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", textNodeName: "#text", parseTagValue: false, processEntities: true });
    try {
      doc = parser.parse(body);
    } catch {
      throw new ImportError("The feed is not valid XML.");
    }
  } else {
    throw new ImportError("The feed is not XML or JSON.");
  }

  const records = findRecords(doc);
  if (!records.length) throw new ImportError("No properties were found in the feed.");
  const items = records.map((r) => toRecord(r, res.url)).filter((x): x is ImportedListing => !!x);
  return { items, complete: true, warnings: [] };
};
