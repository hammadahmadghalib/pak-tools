import { SITE_URL } from "@/lib/site";

export default function ToolJsonLd({
  slug,
  name,
  description,
}: {
  slug: string;
  name: string;
  description: string;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url: `${SITE_URL}/${slug}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (web browser)",
    inLanguage: ["en", "ur"],
    isPartOf: { "@type": "WebSite", name: "HisabYaar", url: SITE_URL },
    publisher: { "@type": "Organization", name: "HisabYaar", url: SITE_URL },
    offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" },
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "HisabYaar", item: SITE_URL },
      { "@type": "ListItem", position: 2, name, item: `${SITE_URL}/${slug}` },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
    </>
  );
}
