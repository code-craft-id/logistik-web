import { describe, expect, it } from "vitest";
import { fallbackLandingContent } from "../../src/features/landing/content";
import { landingStructuredData } from "../../src/features/landing/structured-data";
import { isPublicPath } from "../../src/lib/routes";
import { absoluteUrl, siteUrl } from "../../src/lib/site-url";

describe("landing SEO", () => {
  it("prefers SITE_URL, falls back to BETTER_AUTH_URL and ignores bad values", () => {
    expect(
      absoluteUrl("/landing", {
        SITE_URL: "https://www.contoh.test/",
        BETTER_AUTH_URL: "https://app.contoh.test",
      }),
    ).toBe("https://www.contoh.test/landing");
    expect(
      absoluteUrl("sitemap.xml", {
        BETTER_AUTH_URL: "https://app.contoh.test",
      }),
    ).toBe("https://app.contoh.test/sitemap.xml");
    expect(
      absoluteUrl("/landing", { SITE_URL: "https://contoh.test/red/?a=1#x" }),
    ).toBe("https://contoh.test/red/landing");
    expect(siteUrl({ SITE_URL: "ftp://contoh.test" })).toBeNull();
    expect(absoluteUrl("/landing", { SITE_URL: "bukan alamat" })).toBeNull();
  });

  it("describes the business from the landing content", () => {
    const data = JSON.parse(
      landingStructuredData(
        fallbackLandingContent,
        "https://www.contoh.test/landing",
      ),
    );
    expect(data["@type"]).toBe("LocalBusiness");
    expect(data.telephone).toBe("+628131600668");
    expect(data.url).toBe("https://www.contoh.test/landing");
    expect(data.hasOfferCatalog.itemListElement).toHaveLength(4);
    expect(data.hasOfferCatalog.itemListElement[1].itemOffered.url).toBe(
      "https://www.contoh.test/landing#trucking",
    );
  });

  it("never lets database text close the script element", () => {
    const text = landingStructuredData(
      {
        ...fallbackLandingContent,
        settings: {
          ...fallbackLandingContent.settings,
          tagline: "</script><script>alert(1)</script>",
        },
      },
      null,
    );
    expect(text).not.toContain("<");
    expect(JSON.parse(text).slogan).toBe("</script><script>alert(1)</script>");
    expect(JSON.parse(text).url).toBeUndefined();
  });

  it("lets crawlers fetch the share image, robots and sitemap without a login", () => {
    for (const path of [
      "/landing",
      "/landing/opengraph-image",
      "/robots.txt",
      "/sitemap.xml",
    ])
      expect(isPublicPath(path), path).toBe(true);
    expect(isPublicPath("/landing/opengraph-image-extra")).toBe(false);
  });
});
