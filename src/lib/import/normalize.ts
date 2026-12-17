import {
  amenities as amenityLabels,
  dealTypes,
  propertyTypes,
  towns,
  type Amenity,
  type Currency,
  type DealType,
  type Furnished,
  type PropertyType,
} from "@/config/listing-options";

/** Lower case, no accents, single spaces. */
export function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

/** Turn HTML into plain text with paragraph breaks. */
export function htmlToText(html: string | null | undefined) {
  if (!html) return "";
  return decodeEntities(
    String(html)
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h\d)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** A positive number from text like "US$ 185,000", "185.000,00" or 185000. */
export function toNumber(v: unknown): number | null {
  if (v == null || v === "" || v === false) return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : null;
  let s = String(v).replace(/[^\d.,-]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > -1 && lastDot > -1) {
    // The later separator is the decimal one.
    s = lastComma > lastDot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (lastComma > -1) {
    // "185,000" is thousands; "2,5" is a decimal.
    s = /,\d{3}$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  } else if ((s.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function toInt(v: unknown) {
  const n = toNumber(v);
  return n == null ? null : Math.round(n);
}

export function toCoord(v: unknown, limit: number) {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n !== 0 && Math.abs(n) <= limit ? n : null;
}

export function toCurrency(v: unknown): Currency | null {
  const s = fold(String(v ?? ""));
  if (!s) return null;
  if (s === "usd" || s === "us$" || s === "$" || s.includes("dolar") || s.includes("dollar")) return "USD";
  if (s === "dop" || s === "rd$" || s.includes("peso")) return "DOP";
  return null;
}

/** "sale" or "rent" from words like Venta, Alquiler, rental, for_rent. */
export function toDealType(v: unknown): DealType | null {
  const s = fold(String(v ?? ""));
  if (!s) return null;
  if (s in dealTypes) return s as DealType;
  if (/(vacacion|vacation|nightly|temporar|short|diario|daily|semanal|weekly)/.test(s)) return null;
  if (/(alquil|rent|arriendo|lease|month|mensual)/.test(s)) return "rent";
  if (/(venta|vend|sale|sell|compra|buy)/.test(s)) return "sale";
  return null;
}

const TYPE_WORDS: [RegExp, PropertyType][] = [
  [/(penthouse|apartament|apartment|departamento|apto|estudio|studio|flat|loft|duplex)/, "apartment"],
  [/(condo)/, "condo"],
  [/villa/, "villa"],
  [/(solar|terreno|lote|land|lot\b|parcela|plot)/, "land"],
  [/finca|farm|ranch|rancho|quinta/, "finca"],
  [/(edificio|building|hotel)/, "building"],
  [/(local|oficina|office|comercial|commercial|nave|bodega|warehouse|negocio|business|plaza|retail)/, "commercial"],
  [/(casa|house|home|townhouse|chalet|residencia|bungalow|cabana)/, "house"],
];

export function toPropertyType(v: unknown): PropertyType | null {
  const s = fold(String(v ?? ""));
  if (!s) return null;
  if (s in propertyTypes) return s as PropertyType;
  for (const [re, type] of TYPE_WORDS) if (re.test(s)) return type;
  return null;
}

export function toFurnished(v: unknown): Furnished | null {
  if (v === true) return "furnished";
  const s = fold(String(v ?? ""));
  if (!s || v === false) return null;
  if (/semi/.test(s)) return "semi";
  if (/(sin amueblar|unfurnished|no amueblad)/.test(s)) return "unfurnished";
  if (/(amueblad|furnished|true|^si$|^yes$|^1$)/.test(s)) return "furnished";
  return null;
}

const AMENITY_WORDS: [RegExp, Amenity][] = [
  [/(piscina|pool|alberca)/, "pool"],
  [/(vista al mar|ocean view|sea view|vista mar|oceanfront|frente al mar|beachfront)/, "ocean_view"],
  [/(seguridad|security|gated|cerrado|vigilancia|guard|porter)/, "gated"],
  [/(planta|generador|generator|inversor|inverter|backup power)/, "generator"],
  [/(cisterna|cistern|water tank)/, "cistern"],
  [/(solar)/, "solar"],
  [/(aire acondicionado|air condition|a\/c|\bac\b|climatiz)/, "ac"],
  [/(parqueo|parking|garage|garaje|estacionamiento|marquesina)/, "parking"],
  [/(internet|fibra|fiber|fibre|wifi|wi-fi)/, "internet"],
  [/(mascota|pet)/, "pets"],
  [/(terraza|balcon|terrace|balcony|patio)/, "terrace"],
  [/(servicio|maid|staff quarters)/, "maid_room"],
  [/(oficina|office|estudio|study)/, "office"],
  [/(jardin|garden)/, "garden"],
];

/** Match a list of feature names (in any language) to our amenity codes. */
export function toAmenities(features: unknown[]): Amenity[] {
  const found = new Set<Amenity>();
  for (const f of features) {
    const s = fold(String(f ?? ""));
    if (!s) continue;
    if (s in amenityLabels) {
      found.add(s as Amenity);
      continue;
    }
    for (const [re, code] of AMENITY_WORDS) if (re.test(s)) found.add(code);
  }
  return [...found];
}

/**
 * Our town code when the source names one of our towns (checked in the order
 * given, most specific first); otherwise the source's own town name, so
 * listings from anywhere in the country still import.
 */
export function matchTown(candidates: (string | null | undefined)[], fallback?: string | null) {
  const texts = candidates.filter((c): c is string => !!c && !!c.trim());
  for (const text of texts) {
    const f = fold(text);
    for (const t of towns) {
      if (f === t.code.replace(/-/g, " ") || f.includes(fold(t.label.es)) || f.includes(fold(t.label.en))) return t.code;
    }
  }
  const name = fallback?.trim() || texts[0];
  return name ? titleCase(name.split(",")[0].trim()).slice(0, 80) : null;
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}

const ES_WORDS = /\b(de|la|el|en|con|para|los|las|del|una|venta|alquiler|habitaciones|baños|cocina|piscina|playa|ubicad[ao])\b/g;
const EN_WORDS = /\b(the|and|with|for|of|in|this|bedrooms?|bathrooms?|kitchen|pool|beach|located|sale|rent)\b/g;

/** Guess whether a text is Spanish or English by counting common words. */
export function guessLanguage(text: string): "es" | "en" {
  const s = fold(text);
  const es = s.match(ES_WORDS)?.length ?? 0;
  const en = s.match(EN_WORDS)?.length ?? 0;
  return en > es ? "en" : "es";
}

/** Clean, absolute, de-duplicated https photo URLs. */
export function cleanPhotoUrls(urls: unknown[], base?: string, max = 30) {
  const out: string[] = [];
  for (const u of urls) {
    if (typeof u !== "string" || !u.trim()) continue;
    try {
      const url = new URL(decodeEntities(u.trim()), base);
      if (url.protocol === "http:") url.protocol = "https:";
      if (url.protocol !== "https:") continue;
      const s = url.toString();
      if (!out.includes(s)) out.push(s);
    } catch {
      // skip broken URLs
    }
    if (out.length >= max) break;
  }
  return out;
}

/** Keep the first non-empty value. */
export function first<T>(...values: (T | null | undefined | "")[]): T | null {
  for (const v of values) if (v != null && v !== "") return v as T;
  return null;
}
