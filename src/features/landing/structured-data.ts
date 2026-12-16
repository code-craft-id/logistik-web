import { type LandingContent, phoneHref } from "./content";

/**
 * schema.org JSON-LD for search engines: the business, its contact details
 * and its services, all from the landing content tables. Returned as text
 * that is safe inside a <script> element.
 */
export function landingStructuredData(
  { settings, services }: LandingContent,
  pageUrl: string | null,
): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "RED Logistik",
    description: settings.heroSubtitle,
    slogan: settings.tagline,
    telephone: phoneHref(settings.phone).replace(/^tel:/, ""),
    email: settings.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressCountry: "ID",
    },
    areaServed: { "@type": "Country", name: "Indonesia" },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${settings.whatsappNumber}`,
      availableLanguage: "id",
    },
    ...(pageUrl ? { url: pageUrl, "@id": `${pageUrl}#bisnis` } : {}),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Layanan pengiriman",
      itemListElement: services.map((service) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: service.name,
          description: service.summary,
          ...(pageUrl ? { url: `${pageUrl}#${service.slug}` } : {}),
        },
      })),
    },
  };
  // "<" is escaped so text from the database can never close the script.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
