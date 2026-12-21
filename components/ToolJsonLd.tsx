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
    offers: { "@type": "Offer", price: "0", priceCurrency: "PKR" },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
