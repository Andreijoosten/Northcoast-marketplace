"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useRef } from "react";
import type { Map as LeafletMap, Layer } from "leaflet";
import { REGION_CENTER, type LatLng } from "@/lib/geo";

/**
 * OpenStreetMap map (no API key) built on Leaflet.
 * - kind "exact": a pin on the spot.
 * - kind "area" / "town": a shaded circle, so the exact address stays private.
 * - With onPick, clicking or tapping the map moves the pin (used in the listing form).
 */
export function LocationMap({
  point,
  kind = "exact",
  onPick,
  className = "h-72 w-full",
  label,
}: {
  point: LatLng | null;
  kind?: "exact" | "area" | "town";
  onPick?: (p: LatLng) => void;
  className?: string;
  label: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<Layer | null>(null);
  const lib = useRef<typeof import("leaflet") | null>(null);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  const lat = point?.lat;
  const lng = point?.lng;

  // Puts the pin (exact) or a shaded circle (area / town) on the map.
  const draw = useCallback(() => {
    const L = lib.current;
    const m = map.current;
    if (!L || !m) return;
    layer.current?.remove();
    layer.current = null;
    if (lat == null || lng == null) {
      m.setView([REGION_CENTER.lat, REGION_CENTER.lng], 10);
      return;
    }
    const at: [number, number] = [lat, lng];
    if (kind === "exact") {
      const icon = L.divIcon({
        className: "",
        html: '<div style="width:28px;height:28px;margin:-28px 0 0 -14px;font-size:28px;line-height:28px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))">📍</div>',
        iconSize: [0, 0],
      });
      layer.current = L.marker(at, { icon, keyboard: false }).addTo(m);
      // Keep the zoom the person chose while moving the pin, but zoom in from far out.
      m.setView(at, Math.max(m.getZoom() || 0, 16));
    } else {
      const radius = kind === "town" ? 1500 : 700;
      layer.current = L.circle(at, { radius, color: "#0e7490", fillColor: "#0891b2", fillOpacity: 0.2, weight: 2 }).addTo(m);
      m.setView(at, kind === "town" ? 13 : 14);
    }
  }, [lat, lng, kind]);
  const drawRef = useRef(draw);

  useEffect(() => {
    drawRef.current = draw;
    draw();
  }, [draw]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current || map.current) return;
      lib.current = L;
      const m = L.map(el.current, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      m.on("click", (e) => pick.current?.({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));
      map.current = m;
      drawRef.current();
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  return (
    <div
      ref={el}
      role="region"
      aria-label={label}
      className={`${className} relative isolate z-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${onPick ? "cursor-crosshair" : ""}`}
    />
  );
}
