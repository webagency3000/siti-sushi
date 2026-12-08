import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return ["", "/menu", "/box", "/prezzi", "/prenota", "/asporto", "/chi-siamo", "/contatti", "/privacy", "/cookie"].map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" }));
}
