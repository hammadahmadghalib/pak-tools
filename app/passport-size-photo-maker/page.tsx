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
        banayein — photo select karein, chehra guide mein set karein, aur ek photo ya
        print sheet (A4 par 8 copies) download kar lein. Studio jane ki zaroorat nahi.
        Yeh HisabYaar ka free tool hai.
      </p>
      <PassportTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>HisabYaar par passport size photo kese banayein?</h2>
        <p>
          <strong>1)</strong> Apni saaf, seedhi (front) photo select karein.{" "}
          <strong>2)</strong> Photo ko drag aur zoom karke chehra green guide lines ke
          andar layein — aankhein darmiyan wali line par, kandhay neeche wali line ke
          aas paas. <strong>3)</strong> Background rang chunein (white ya blue aam tor
          par chalta hai) aur ek photo ya poori print sheet download kar lein. HisabYaar
          par yeh sab bilkul free hai, koi signup nahi.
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
          <li>Chehray ki guide lines, drag aur zoom se photo sahi jagah set karein</li>
          <li>White, blue, halka blue ya apna background rang</li>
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
          Agar aap ki photo ke peeche deewaar ya koi aur background hai, pehle HisabYaar{" "}
          <Link href="/background-remover">Background Remover</Link> se background hata
          kar transparent photo bana lein, phir wohi photo yahan select karke white ya
          blue background laga lein — bilkul studio jaisi photo, HisabYaar par free.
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
            a: "Zyada tar formon par white ya halka blue background chalta hai, kuch par blue lazmi hota hai. Form ki hidayat parh lein. HisabYaar par dono rang milte hain — pehle HisabYaar Background Remover se background hata lein, phir yahan rang laga lein.",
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
            a: "Chehra photo ki oonchai ka takreeban 70-80% hona chahiye, sar ke upar thori si jagah aur kandhay nazar aayein. HisabYaar tool ki green guide lines isi liye di gayi hain — chehra oval ke andar rakhein.",
          },
        ]}
      />
    </section>
  );
}
