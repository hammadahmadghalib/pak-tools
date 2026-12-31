import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import { SITE_URL, TOOLS } from "@/lib/site";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "HisabYaar",
        alternateName: ["Hisab Yaar", "hisabyaar.vercel.app"],
        url: SITE_URL,
        inLanguage: ["en", "ur"],
        publisher: { "@id": `${SITE_URL}/#organization` },
        description:
          "HisabYaar — free online tools for Pakistan: invoice generator, salary tax calculator, age calculator, image compressor, profit margin calculator, committee calculator, zakat calculator, CGPA calculator, Instagram free HD video downloader without watermark, background remover free HD, image to text converter, TikTok video downloader without watermark, QR code generator free, image to PDF converter free.",
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "HisabYaar",
        alternateName: "Hisab Yaar",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.svg`,
      },
    ],
  };
  return (
    <>
      <section className="hero">
        <h1>HisabYaar — Free Online Tools, Pakistan Ke Liye</h1>
        <p>
          Aap ke har hisaab ka yaar. Dukaan ka bill banana ho, salary par tax nikalna ho, umar calculate karni ho ya
          photo ka size kam karna ho, committee ki baari, zakat ya CGPA ka hisaab nikalna ho — sab tools bilkul free, bina signup, mobile par bhi
          tez chalte hain.
        </p>
      </section>

      <section className="tools-grid" aria-label="All tools">
        {TOOLS.map((t) => (
          <Link key={t.slug} href={`/${t.slug}`} className="tool-card">
            <div className="icon" aria-hidden>{t.icon}</div>
            <h2>{t.name}</h2>
            <p className="urdu">{t.urdu}</p>
            <p>{t.desc}</p>
          </Link>
        ))}
      </section>

      <AdSlot />
      <DukaanBanner />

      <section className="content" style={{ maxWidth: 860, margin: "0 auto" }}>
        <h2>HisabYaar kyun use karein?</h2>
        <p>
          Yeh website Pakistani dukaan-daron, mulazmeen aur students ke roz ke kaamon ke liye
          banayi gayi hai. Har tool browser mein chalta hai — aap ka data hamare server par
          save nahi hota. Invoice generator se aap foran bill bana kar print ya PDF kar sakte
          hain, salary tax calculator FBR slabs ke hisaab se tax batata hai, aur image
          compressor photo ko upload kiye baghair size kam kar deta hai.
        </p>
        <h2>Har tool, har sheher ke liye</h2>
        <p>
          Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Peshawar, Multan ya kisi bhi
          sheher se — tools Roman Urdu aur English dono mein samjhaye gaye hain taake har
          Pakistani asaani se use kar sake.
        </p>
      </section>

      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <Faq
          items={[
            {
              q: "Kya yeh tools bilkul free hain?",
              a: "Ji haan, tamam tools bilkul free hain aur signup ki bhi zaroorat nahi. Website ads se chalti hai.",
            },
            {
              q: "Kya mera data save hota hai?",
              a: "Nahi. Bill, salary aur photo jaisi maloomat sirf aap ke browser mein rehti hai, hamare server par upload nahi hoti.",
            },
            {
              q: "Dukaan ke liye poora billing software chahiye, kahan milega?",
              a: "Dukaan Bill try karein — Mobile Repair, Restaurant aur Pharmacy ke liye Roman Urdu billing software, pehle 2 din free, phir Rs. 1,500/month. WhatsApp: 0335-9635567.",
            },
          ]}
        />
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  );
}
