import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import ProfitTool from "./ProfitTool";

const title = "Profit Margin Calculator — Munafa Calculator Pakistan";
const description =
  "Profit margin calculator: cost price aur selling price se profit, margin % aur markup % calculate karein. Munafa calculator dukaan-daron ke liye — kitne percent profit rakhoon? HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar profit margin calculator",
    "profit margin calculator",
    "munafa calculator",
    "profit calculator pakistan",
    "kitne percent profit rakhoon",
    "markup calculator",
    "margin calculator",
  ],
  alternates: { canonical: "/profit-margin-calculator" },
  openGraph: { title, description, url: "/profit-margin-calculator", type: "website" },
};

export default function ProfitPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="profit-margin-calculator" name={title} description={description} />
      <h1>Profit Margin Calculator — Munafa Calculator</h1>
      <p className="subtitle">
        Khareed qeemat aur farokht qeemat likhein, foran pata karein har item par kitna
        munafa hai, margin kitne percent hai aur markup kitna hai. Yeh HisabYaar ka free tool hai.
      </p>
      <ProfitTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Margin aur markup mein kya farq hai?</h2>
        <p>
          Agar cheez Rs. 800 ki khareedi aur Rs. 1,000 ki bechi to munafa Rs. 200 hai.
          <strong> Markup</strong> 25% hai (200 ÷ 800) aur <strong>margin</strong> 20% hai
          (200 ÷ 1,000). Qeemat lagate waqt dono samajhna zaroori hai warna munafa umeed se
          kam reh jata hai.
        </p>
        <h2>Dukaan ke liye mashwara</h2>
        <p>
          Har item ka munafa alag hota hai. Dukaan Bill software se aap har bill, aaj ki sale
          aur udhaar ka record rakh sakte hain — pehle 2 din free try karein.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Profit Margin Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="profit-margin-calculator" />
      <Faq
        items={[
          {
            q: "Profit margin kese calculate hota hai?",
            a: "Margin % = (Selling Price − Cost Price) ÷ Selling Price × 100. Calculator yeh khud kar deta hai.",
          },
          {
            q: "20% margin ke liye qeemat kitni rakhoon?",
            a: "Cost ko 0.8 par taqseem karein. Jese cost Rs. 800 hai to 800 ÷ 0.8 = Rs. 1,000 selling price par 20% margin milega.",
          },
          {
            q: "Kya yeh calculator free hai?",
            a: "Ji haan, bilkul free hai aur signup bhi nahi chahiye.",
          },
        ]}
      />
    </section>
  );
}
