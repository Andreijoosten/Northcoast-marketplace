import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

/** Makes the site installable on phones ("Add to Home Screen"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: "Costa Norte",
    description: `${brand.tagline.en} · ${brand.tagline.es}`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0e7490",
    categories: ["lifestyle", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
