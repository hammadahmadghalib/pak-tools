import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import QrTool from "./QrTool";

const title = "QR Code Generator Free — WhatsApp, WiFi, Video Link Aur Contact Ka QR";
const description =
  "QR code generator free: website link, WhatsApp, WiFi, video link, contact card, location, SMS aur event ka QR code banayein, frame design aur logo lagayein, HD download karein. QR scanner se photo ka QR bhi parhein. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar qr code generator",
    "qr code generator free",
    "qr code generator",
    "whatsapp qr code generator",
    "wifi qr code generator",
    "qr code banayein",
    "free qr code maker",
    "qr code with logo",
    "online qr code generator pakistan",
    "video qr code generator",
    "youtube qr code generator",
    "contact card qr code",
    "location qr code generator",
    "qr code scanner online",
    "qr code reader photo",
  ],
  alternates: { canonical: "/qr-code-generator" },
  openGraph: { title, description, url: "/qr-code-generator", type: "website" },
};

export default function QrPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="qr-code-generator" name={title} description={description} />
      <h1>QR Code Generator Free — WhatsApp, WiFi, Video Aur Contact Ka QR</h1>
      <p className="subtitle">
        Jo chahiye select karein — website link, WhatsApp, WiFi, video link, contact
        card, location, SMS ya event — QR code foran ban jayega. Rang badlein, beech mein
        logo aur neeche "Scan Karein" frame lagayein, HD download karke print kar lein.
        Neeche QR scanner se photo ka QR bhi parh sakte hain. Yeh HisabYaar ka free tool hai.
      </p>
      <QrTool />
      <AdSlot />
      <div className="content">
        <h2>QR code kahan kahan kaam aata hai?</h2>
        <p>
          Dukaan ke counter par <strong>WhatsApp QR</strong> laga dein, customer scan karke
          seedha message karega — number save karne ki zaroorat nahi. Restaurant ke table par{" "}
          <strong>menu ka link QR</strong>, ghar ya office mein <strong>WiFi QR</strong>{" "}
          (mehman scan kare, password likhe baghair connect ho jaye), visiting card par
          phone ya website ka QR — har jagah ek scan se kaam ho jata hai.
        </p>
        <h2>WhatsApp QR kese banayein?</h2>
        <p>
          Upar <strong>WhatsApp</strong> tab select karein, apna number likhein (masalan
          0335-9635567) aur chahein to pehla message bhi likh dein, masalan "Assalam o
          Alaikum, mujhe order karna hai". QR download karke dukaan par laga dein — scan
          karne walay ka WhatsApp khul jayega aur message pehle se likha hoga, sirf send
          dabana hai.
        </p>
        <h2>Video ka QR kese banta hai?</h2>
        <p>
          Seedhi baat: video file QR ke andar nahi daali ja sakti, QR mein sirf chota text
          ya link samata hai aur video MBs ki hoti hai. Is liye <strong>Video Link</strong>{" "}
          tab mein apni YouTube, TikTok ya Instagram video ka link daalein — scan karte hi
          video khul jayegi. Dukaan par apni product video, shadi card par highlights video,
          har jagah yehi tareeqa chalta hai.
        </p>
        <h2>Contact card, location aur event QR</h2>
        <p>
          <strong>Contact Card</strong> QR scan karne wala ek tap se aap ka naam aur number
          save kar lega — visiting card ke liye best hai. <strong>Location</strong> QR se
          Google Maps mein dukaan ki jagah khul jati hai. <strong>Event</strong> QR se shadi
          ya opening ki date seedha phone calendar mein save ho jati hai. Neeche frame design
          bhi laga sakte hain jis par "Scan Karein" ya apna text likha hoga, aur isi page ke
          neeche <strong>QR scanner</strong> hai — kisi QR ki photo daalein, andar ka
          link/text nikal aayega.
        </p>
      <h2>Logo lagane se QR scan hoga ya nahi?</h2>
        <p>
          Hoga. Yeh generator sab se mazboot error correction (level H) use karta hai, is
          liye beech mein chota logo lagne ke bawajood QR scan ho jata hai. Logo ka size 30%
          se zyada na rakhein aur print karne se pehle apne phone se scan karke zaroor check
          kar lein. Rang bhi gehra rakhein aur background halka — dono rang milte julte hon
          to scan mushkil ho jata hai, tool aap ko warning bhi de deta hai. Dukaan ka bill
          banana ho to <Link href="/invoice-generator">invoice generator</Link> bhi free hai.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar QR Code Generator Pakistan ke logon ke liye banaya gaya hai — HisabYaar
          par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta
          hai. Aap ka number, WiFi password aur logo sirf aap ke browser mein rehta hai,
          server par upload nahi hota.
        </p>
      </div>
      <RelatedTools slug="qr-code-generator" />
      <Faq
        items={[
          {
            q: "QR code generator free hai ya paisay lagte hain?",
            a: "Bilkul free hai. Logo lagana aur HD (2048px) download bhi free hai, signup bhi nahi chahiye. Kuch websites in cheezon ke paisay leti hain, HisabYaar par nahi.",
          },
          {
            q: "WhatsApp number ka QR kese banega?",
            a: "WhatsApp tab mein apna number likhein, chahein to pehla message bhi likh dein. QR scan karne walay ka WhatsApp aap ke number par khul jayega aur message pehle se likha hoga.",
          },
          {
            q: "WiFi ka QR scan karne se kya hoga?",
            a: "Phone WiFi se khud connect ho jayega, password type nahi karna parega. WiFi ka naam aur password bilkul sahi likhein, ek harf galat ho to connect nahi hoga.",
          },
          {
            q: "Beech mein logo lagane se QR kharab to nahi hoga?",
            a: "Nahi, generator sab se mazboot error correction use karta hai is liye logo ke bawajood QR scan hota hai. Logo 30% se bara na karein aur print se pehle scan karke check kar lein.",
          },
          {
            q: "QR code expire to nahi hota?",
            a: "Nahi. Yeh QR code ke andar data seedha likha hota hai, kisi website se nahi jurra, is liye hamesha chalega aur kabhi expire nahi hoga.",
          },
          {
            q: "Video ko QR code mein kese daalein?",
            a: "Video file QR ke andar nahi aa sakti, QR mein sirf link samata hai. Video Link tab mein YouTube/TikTok/Instagram video ka link daalein — scan karte hi video khul jayegi.",
          },
          {
            q: "Photo mein mojood QR code kese parhein?",
            a: "Isi page ke neeche QR Scanner hai. QR wali photo select karein, andar ka link ya text nikal aayega aur copy bhi kar sakte hain. Photo browser mein hi parhi jati hai, upload nahi hoti.",
          },
          {
            q: "Mera number ya WiFi password kahin save hota hai?",
            a: "Nahi. QR code aap ke browser mein banta hai, kuch bhi server par upload ya save nahi hota.",
          },
        ]}
      />
    </section>
  );
}
