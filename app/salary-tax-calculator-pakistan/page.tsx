import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import TaxTool from "./TaxTool";

const title = "Salary Tax Calculator Pakistan 2026-27 — FBR Income Tax Calculator";
const description =
  "Salary tax calculator Pakistan: FBR slabs tax year 2026-27 aur 2025-26 ke hisaab se monthly aur annual income tax calculate karein. Meri salary par kitna tax lagega — foran jawab. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar salary tax calculator",
    "salary tax calculator pakistan",
    "income tax calculator pakistan",
    "salary tax calculator pakistan 2026",
    "fbr tax slabs salaried",
    "meri salary par kitna tax lagega",
    "income tax calculator fbr",
    "tax calculator pakistan 2026-27",
  ],
  alternates: { canonical: "/salary-tax-calculator-pakistan" },
  openGraph: { title, description, url: "/salary-tax-calculator-pakistan", type: "website" },
};

export default function TaxPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="salary-tax-calculator-pakistan" name={title} description={description} />
      <h1>Salary Tax Calculator Pakistan</h1>
      <p className="subtitle">
        Apni monthly ya annual salary likhein aur FBR tax slabs ke hisaab se foran pata
        karein ke kitna income tax lagega — tax year 2026-27 aur 2025-26 dono ke liye. Yeh HisabYaar ka free tool hai.
      </p>
      <TaxTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Salary par tax kese calculate hota hai?</h2>
        <p>
          Pakistan mein salaried individuals ki annual taxable income par slab system se tax
          lagta hai. Pehle Rs. 600,000 saal (Rs. 50,000 mahina) tak tax zero hai. Us se zyada
          income par slab ke hisaab se 1% se 35% tak tax lagta hai — lekin sirf us hissay par
          jo slab se upar ho, poori salary par nahi.
        </p>
        <h2>Example</h2>
        <p>
          Agar monthly salary Rs. 150,000 hai to annual income Rs. 18,00,000 banti hai, jo
          doosre slab mein aati hai. Calculator upar exact tax, tax ke baad ki salary aur
          effective rate dikha deta hai.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Salary Tax Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="salary-tax-calculator-pakistan" />
      <Faq
        items={[
          {
            q: "Kitni salary par tax nahi lagta?",
            a: "Annual Rs. 600,000 yani monthly Rs. 50,000 tak salary par income tax zero hai, dono tax years 2025-26 aur 2026-27 mein.",
          },
          {
            q: "Kya yeh calculator FBR ke official slabs use karta hai?",
            a: "Ji, salaried individuals ke Finance Act slabs use hotay hain. Phir bhi yeh estimate hai — return file karne se pehle FBR se verify karein.",
          },
          {
            q: "Monthly tax kese nikala jata hai?",
            a: "Pehle annual income par saal ka tax calculate hota hai, phir usay 12 par taqseem karke monthly tax nikala jata hai. Employer aam tor par yehi raqam har mahine kaat-ta hai.",
          },
          {
            q: "Business ya freelance income par bhi yehi slabs hain?",
            a: "Nahi, business, freelance aur rental income ke slabs alag hain. Yeh calculator sirf salary (mulazmat ki income) ke liye hai.",
          },
        ]}
      />
    </section>
  );
}
