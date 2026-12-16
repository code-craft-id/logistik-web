import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

/** Only the public pages are worth crawling; the rest asks for a login. */
export default function robots(): MetadataRoute.Robots {
  const sitemap = absoluteUrl("/sitemap.xml");
  return {
    rules: {
      userAgent: "*",
      allow: ["/landing"],
      disallow: ["/api/", "/login"],
    },
    ...(sitemap ? { sitemap } : {}),
  };
}
