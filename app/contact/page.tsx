import type { Metadata } from "next";
import { WHATSAPP, WHATSAPP_LINK } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact — Rabta Karein",
  description: "HisabYaar se rabta karein: WhatsApp 0335-9635567. Tool mein masla ho, naya tool chahiye ho ya Dukaan Bill ki maloomat chahiye hon.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <section className="tool-page content">
      <h1>Contact — Rabta Karein</h1>
      <p>
        Kisi tool mein masla aa raha hai, naya tool chahiye, ya Dukaan Bill billing software
        ki maloomat chahiyein? WhatsApp par message karein, hum jald jawab dein ge.
      </p>
      <div className="card">
        <p><strong>WhatsApp:</strong> {WHATSAPP}</p>
        <p>
          <a className="btn" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
            WhatsApp Par Message Karein
          </a>
        </p>
        <p className="hint">Pakistan time ke mutabiq aam tor par usi din jawab mil jata hai.</p>
      </div>
    </section>
  );
}
