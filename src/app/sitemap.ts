import type { MetadataRoute } from "next";

const base = "https://monstech.inc";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/episodes",
    "/series",
    "/topics",
    "/about",
    "/partnership",
    "/search",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
