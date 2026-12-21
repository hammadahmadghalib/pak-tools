import Link from "next/link";
import { TOOLS } from "@/lib/site";

export default function NotFound() {
  return (
    <section className="tool-page">
      <h1>404 — Page nahi mila</h1>
      <p>Jo tool aap dhoond rahe hain woh yahan hai:</p>
      <ul>
        {TOOLS.map((t) => (
          <li key={t.slug}><Link href={`/${t.slug}`}>{t.name}</Link> — {t.urdu}</li>
        ))}
      </ul>
    </section>
  );
}
