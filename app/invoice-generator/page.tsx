import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import InvoiceTool from "./InvoiceTool";

const title = "Invoice Generator Pakistan — Free Online Bill Maker";
const description =
  "Free invoice generator Pakistan: dukaan ka bill online banayein, items, tax, discount aur advance lagayein, print ya PDF save karein. Bill banane wala software, bina signup. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar invoice generator",
    "invoice generator pakistan",
    "invoice generator online free",
    "online bill maker pakistan",
    "bill banane wala software",
    "dukaan ka bill kese banayein",
    "free bill maker",
    "receipt generator pakistan",
  ],
  alternates: { canonical: "/invoice-generator" },
  openGraph: { title, description, url: "/invoice-generator", type: "website" },
};

export default function InvoicePage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="invoice-generator" name={title} description={description} />
      <h1>Invoice Generator Pakistan — Free Online Bill Maker</h1>
      <p className="subtitle">
        Dukaan ka bill online banayein: shop aur customer ka naam likhein, items add karein,
        discount/tax lagayein aur print ya PDF save kar lein. Bilkul free, signup nahi chahiye. Yeh HisabYaar ka free tool hai.
      </p>
      <InvoiceTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Online bill kese banayein?</h2>
        <ol>
          <li>Dukaan ka naam aur phone number likhein.</li>
          <li>Customer ka naam aur bill number daalein.</li>
          <li>Har item ka naam, quantity aur rate likhein — total khud ban jayega.</li>
          <li>Discount, GST tax % aur advance payment lagayein, baqaya/udhaar khud nikal aayega.</li>
          <li>Print button dabayein, printer se print karein ya "Save as PDF" chun lein.</li>
        </ol>
        <h2>Kis ke liye hai?</h2>
        <p>
          Mobile repair shops, restaurants, pharmacies, kiryana stores aur har choti bari
          dukaan ke liye. Agar aap ko roz ke bills, udhaar record aur aaj ki sale ka hisaab
          bhi chahiye to Dukaan Bill software try karein — pehle 2 din free.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Invoice Generator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="invoice-generator" />
      <Faq
        items={[
          {
            q: "Kya yeh bill maker bilkul free hai?",
            a: "Ji haan, invoice generator bilkul free hai aur signup bhi nahi chahiye. Jitne chahein bill banayein.",
          },
          {
            q: "Bill PDF mein kese save karoon?",
            a: "Print / PDF button dabayein, phir printer ki jagah 'Save as PDF' select karke save kar lein. Yeh PDF WhatsApp par customer ko bhej sakte hain.",
          },
          {
            q: "Kya mera bill data save hota hai?",
            a: "Nahi, bill sirf aap ke browser mein banta hai. Page band karne par data khatam ho jata hai. Roz ke bills aur udhaar record ke liye Dukaan Bill software istemal karein.",
          },
          {
            q: "GST tax bill mein kese lagaoon?",
            a: "Tax / GST % wale khane mein percentage likhein, jese 18. Tax discount ke baad wali raqam par lagega aur total mein shamil ho jayega.",
          },
        ]}
      />
    </section>
  );
}
