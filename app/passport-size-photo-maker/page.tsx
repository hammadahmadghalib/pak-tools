import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import PassportTool from "./PassportTool";

const title = "Passport Size Photo Maker Free — 35x45mm Photo Online";
const description =
  "Passport size photo maker free — HisabYaar par 35x45mm passport photo online banayein, white ya blue background, A4 print sheet 8 copies ke saath. Passport photo online Pakistan ke job form, CNIC aur admission ke liye. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar passport size photo maker",
    "passport size photo maker free",
    "passport photo online pakistan",
    "35x45 photo maker",
    "passport size photo online",
    "id card photo maker",
    "photo print sheet 8 copies",
  ],
  alternates: { canonical: "/passport-size-photo-maker" },
  openGraph: { title, description, url: "/passport-size-photo-maker", type: "website" },
};

export default function PassportPhotoPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="passport-size-photo-maker" name={title} description={description} />
      <h1>Passport Size Photo Maker Free — 35x45mm Photo Online</h1>
      <p className="subtitle">
        HisabYaar Passport Size Photo Maker se ghar baithe 35×45mm ki passport photo
        banayein — bas photo select karein, chehra khud detect hokar automatic
        passport size mein set ho jayega. Formal kapray (suit/shirt) aur AI background
        white/blue karne ka option bhi hai. Yeh HisabYaar ka free tool hai.
      </p>
      <PassportTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>HisabYaar par passport size photo kese banayein?</h2>
        <p>
          <strong>1)</strong> Apni saaf, seedhi (front) photo select karein.{" "}
          <strong>2)</strong> Chehra automatic detect hokar photo khud 35×45mm size
          mein set ho jayegi — drag/zoom ki zaroorat nahi (manual adjust backup mein
          maujood hai). <strong>3)</strong> Chahein to formal kapray (suit, shirt,
          blazer) lagayein aur AI se background white/blue kar lein, phir ek photo ya
          poori print sheet download kar lein. HisabYaar par yeh sab bilkul free hai,
          koi signup nahi.
        </p>
        <h2>35x45mm size kyun?</h2>
        <p>
          Pakistan mein passport, CNIC, job form, school/college admission aur zyada tar
          sarkari formon par <strong>35×45mm</strong> ki photo mangi jati hai. HisabYaar
          ka yeh 35x45 photo maker photo ko bilkul isi size mein 300dpi quality
          (413×531px) par tayyar karta hai, taake print saaf aaye aur form reject na ho.
        </p>
        <h2>Passport Size Photo Maker — features</h2>
        <ul>
          <li>35×45mm (413×531px, 300dpi) exact passport size, print-ready quality</li>
          <li>Automatic chehra detection — photo khud passport rules ke mutabiq crop hoti hai</li>
          <li>Formal kapray options: suit + tie, shirt, women blazer (graphic overlay)</li>
          <li>AI background remove karke white, blue, red ya apna rang</li>
          <li>Auto roshni/contrast, manual drag/zoom backup mein</li>
          <li>A4 print sheet par 8 copies, 4×6 inch par 6 copies</li>
          <li>Photo upload nahi hoti, bina signup, bilkul free</li>
        </ul>
        <h2>Print sheet — ek page par 8 copies</h2>
        <p>
          Studio walay ek sheet ke paisay lete hain. HisabYaar Passport Size Photo Maker
          se A4 page par <strong>8 copies</strong> ya 4×6 inch photo paper par{" "}
          <strong>6 copies</strong> ki sheet download karein, photo paper par 100% size
          (Actual size) mein print karein aur lineon se kaat lein.
        </p>
        <h2>Background white ya blue karna ho to?</h2>
        <p>
          Agar aap ki photo ke peeche deewaar ya koi aur background hai to isi tool
          mein "AI se Background Remove Karein" wala button dabayein — background hat
          jayega aur white/blue jo rang chunein ge wohi lag jayega. Pehli dafa AI model
          takreeban 42 MB download hota hai, is liye WiFi behtar hai; phir cache ho
          jata hai. Alag se HisabYaar{" "}
          <Link href="/background-remover">Background Remover</Link> bhi maujood hai.
          Photo ka size kam karna ho to HisabYaar{" "}
          <Link href="/image-compressor">Image Compressor</Link> bhi maujood hai.
        </p>
      </div>
      <RelatedTools slug="passport-size-photo-maker" />
      <Faq
        items={[
          {
            q: "Kya HisabYaar passport size photo maker free waqai free hai?",
            a: "Ji haan, HisabYaar par yeh tool bilkul free hai — na paisay, na signup, na watermark. Ek photo bhi download karein aur 8 copies wali print sheet bhi.",
          },
          {
            q: "Passport photo ka sahi size kya hota hai Pakistan mein?",
            a: "Aam tor par 35×45mm (413×531px at 300dpi) chalta hai — passport, CNIC, job aur admission formon ke liye. HisabYaar ka tool photo bilkul isi size mein banata hai.",
          },
          {
            q: "Passport photo online Pakistan — background white ho ya blue?",
            a: "Zyada tar formon par white ya halka blue background chalta hai, kuch par blue lazmi hota hai. Form ki hidayat parh lein. Isi tool mein AI background remove karke white/blue rang lag sakta hai.",
          },
          {
            q: "Print sheet print kese karoon ke size ghalat na ho?",
            a: "Sheet download karke print karte waqt 'Actual size' ya 100% scale chunein, 'Fit to page' na chunein. Phir har photo bilkul 35×45mm hogi, lineon se kaat lein.",
          },
          {
            q: "Kya meri photo HisabYaar ke server par upload hoti hai?",
            a: "Nahi. Photo sirf aap ke browser mein rehti hai, HisabYaar ke server par upload ya save nahi hoti.",
          },
          {
            q: "Chehra photo mein kitna bara hona chahiye?",
            a: "Chehra photo ki oonchai ka takreeban 70-80% hona chahiye, sar ke upar thori si jagah aur kandhay nazar aayein. HisabYaar tool chehra automatic detect karke yehi setting khud laga deta hai; zaroorat ho to manual drag/zoom bhi maujood hai.",
          },
          {
            q: "Kya kapray asal mein badal jate hain?",
            a: "Nahi, suit/shirt/blazer graphic overlay hain jo kandhon par lagte hain — kuch photos par graphic nazar aa sakta hai. Sarkari form ke liye asal formal kapron wali photo hi sab se best hai; ye option aam istemal ke liye hai.",
          },
        ]}
      />
    </section>
  );
}
