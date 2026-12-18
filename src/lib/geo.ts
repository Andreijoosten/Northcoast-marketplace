/**
 * Map helpers. The site only covers the DR North Coast, so coordinates far
 * outside it (for example Santo Domingo, which laptops often report when
 * "Use my current location" falls back to the internet provider's address)
 * are treated as a mistake and the map falls back to the town centre.
 */
import { towns } from "@/config/listing-options";

export type LatLng = { lat: number; lng: number };

// Generous box around Puerto Plata, Espaillat and María Trinidad Sánchez provinces.
export const NORTH_COAST_BOUNDS = { south: 19.3, north: 20.05, west: -71.75, east: -69.6 };

export function inNorthCoast(lat: number, lng: number) {
  const b = NORTH_COAST_BOUNDS;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}

export function townCenter(code: string | null | undefined): LatLng | null {
  const t = towns.find((x) => x.code === code);
  return t ? { lat: t.lat, lng: t.lng } : null;
}

/** Centre of the whole region, used when nothing else is known. */
export const REGION_CENTER: LatLng = { lat: 19.77, lng: -70.52 };

/**
 * Where to put the map for a listing.
 * - exact: the listing's own coordinates (pin on the spot)
 * - area: the listing's coordinates rounded to about 1 km (owner chose "approximate")
 * - town: no usable coordinates, so the town centre
 */
export function mapPoint(listing: {
  lat: number | null;
  lng: number | null;
  town: string | null;
  location_approximate: boolean | null;
}): (LatLng & { kind: "exact" | "area" | "town" }) | null {
  const { lat, lng } = listing;
  if (lat != null && lng != null && inNorthCoast(lat, lng)) {
    if (listing.location_approximate) {
      return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, kind: "area" };
    }
    return { lat, lng, kind: "exact" };
  }
  const c = townCenter(listing.town);
  return c ? { ...c, kind: "town" } : null;
}

/**
 * Reads coordinates from what people paste: "19.7569, -70.4296",
 * "19,7569 -70,4296", or a Google Maps / OpenStreetMap / Apple Maps link.
 */
export function parseCoords(input: string): LatLng | null {
  const s = input.trim();
  if (!s) return null;
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/, // google.com/maps/...@19.75,-70.42,17z
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, // google place data
    /[?&](?:q|query|ll|sll|destination|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i,
    /[?&]mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/,
    /#map=\d+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/, // openstreetmap.org/#map=17/19.75/-70.42
    /^(-?\d{1,2}[.,]\d+)\s*[,;\s]\s*(-?\d{1,3}[.,]\d+)$/, // plain pair
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (!m) continue;
    const lat = Number(m[1].replace(",", "."));
    const lng = Number(m[2].replace(",", "."));
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return { lat, lng };
    }
  }
  return null;
}
