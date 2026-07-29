import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Nothing behind these paths is public, and crawling them only produces
      // redirects to the login page.
      disallow: [
        "/api/",
        "/dashboard/",
        "/login",
        "/register",
        "/passwort-neu",
        "/passwort-vergessen",
        "/kuendigen",
      ],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
