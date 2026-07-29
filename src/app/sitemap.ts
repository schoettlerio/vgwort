import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

/** Public, indexable pages only. Everything behind the login stays out. */
const ROUTES: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/preise", changeFrequency: "monthly", priority: 0.9 },
  { path: "/docs", changeFrequency: "monthly", priority: 0.8 },
  { path: "/agb", changeFrequency: "yearly", priority: 0.3 },
  { path: "/widerruf", changeFrequency: "yearly", priority: 0.3 },
  { path: "/datenschutz", changeFrequency: "yearly", priority: 0.3 },
  { path: "/avv", changeFrequency: "yearly", priority: 0.3 },
  { path: "/impressum", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  return ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
