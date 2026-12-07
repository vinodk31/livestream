import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private areas and one-time links. Public watch pages stay crawlable; unlisted and
      // private ones send their own noindex (see src/app/watch/[slug]/page.tsx).
      disallow: ["/api/", "/dashboard", "/streams", "/studio", "/settings", "/admin", "/i/", "/join/", "/invite/", "/test-login"],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
