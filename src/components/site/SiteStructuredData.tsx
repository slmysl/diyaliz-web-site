import { unstable_rethrow } from "next/navigation";
import { getPublicSiteSettings } from "@/lib/server-data";
import { canonicalUrl, parseOpeningHours, serializeJsonLd } from "@/lib/site-seo";

export default async function SiteStructuredData() {
  let settings;
  try {
    settings = await getPublicSiteSettings();
  } catch (error) {
    unstable_rethrow(error);
    console.error("SEO structured business data could not be loaded:", error);
    return null;
  }

  const name = settings?.siteName?.trim() || "Afyon Can Diyaliz";
  const logo = canonicalUrl("/images/afyoncan-logo.png");
  const clinic = {
    "@type": "MedicalClinic",
    "@id": `${canonicalUrl("/")}#clinic`,
    name,
    url: canonicalUrl("/"),
    logo,
    image: canonicalUrl("/images/hero.jpg"),
    ...(settings?.phone?.trim() ? { telephone: settings.phone.trim() } : {}),
    ...(settings?.email?.trim() ? { email: settings.email.trim() } : {}),
    ...(settings?.address?.trim()
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: settings.address.trim(),
            addressLocality: "Afyonkarahisar",
            addressCountry: "TR",
          },
        }
      : {}),
    ...(parseOpeningHours(settings?.workingHours).length
      ? { openingHoursSpecification: parseOpeningHours(settings?.workingHours) }
      : {}),
  };
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      clinic,
      {
        "@type": "WebSite",
        "@id": `${canonicalUrl("/")}#website`,
        url: canonicalUrl("/"),
        name,
        inLanguage: "tr-TR",
        publisher: { "@id": `${canonicalUrl("/")}#clinic` },
      },
    ],
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }} />;
}
