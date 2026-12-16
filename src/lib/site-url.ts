/**
 * Public address of the site, for canonical links, the sitemap, Open Graph
 * and structured data. Set SITE_URL (for example https://www.example.co.id);
 * when it is empty, BETTER_AUTH_URL is used, since the app already runs there.
 * Returns null when neither is a usable http(s) address.
 */
export function siteUrl(
  environment: Record<string, string | undefined> = process.env,
): URL | null {
  for (const value of [environment.SITE_URL, environment.BETTER_AUTH_URL]) {
    const text = value?.trim();
    if (!text) continue;
    try {
      const url = new URL(text);
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      // Origin and base path only: no query or fragment.
      url.search = "";
      url.hash = "";
      return url;
    } catch {}
  }
  return null;
}

/** Absolute address of a path on the site, or null without a site URL. */
export function absoluteUrl(
  path: string,
  environment: Record<string, string | undefined> = process.env,
): string | null {
  const base = siteUrl(environment);
  if (!base) return null;
  // A URL keeps "/" as the path of a bare origin, so trim it here.
  const prefix = base.pathname.replace(/\/+$/, "");
  return `${base.origin}${prefix}${path.startsWith("/") ? path : `/${path}`}`;
}
