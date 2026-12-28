import Link from "next/link";
import { TOOLS } from "@/lib/site";

// Internal links with tool-name anchor text so search engines (and visitors)
// connect every tool page with the HisabYaar brand and with each other.
export default function RelatedTools({ slug }: { slug: string }) {
  const idx = TOOLS.findIndex((t) => t.slug === slug);
  const related = [1, 2, 3].map((n) => TOOLS[(idx + n) % TOOLS.length]);
  return (
    <div className="content">
      <h2>HisabYaar ke aur free tools</h2>
      <p>
        {related.map((t, i) => (
          <span key={t.slug}>
            {i > 0 && (i === related.length - 1 ? " aur " : ", ")}
            <Link href={`/${t.slug}`}>HisabYaar {t.name}</Link>
          </span>
        ))}{" "}
        bhi bilkul free hain — bina signup, mobile par bhi chalte hain.
      </p>
    </div>
  );
}
