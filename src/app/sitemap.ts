import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

/** The public landing is the one page meant for search results. */
export default function sitemap(): MetadataRoute.Sitemap {
  const landing = absoluteUrl("/landing");
  return landing
    ? [{ url: landing, changeFrequency: "monthly", priority: 1 }]
    : [];
}
