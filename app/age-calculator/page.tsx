import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import AgeTool from "./AgeTool";

const title = "Age Calculator Pakistan — Date of Birth Se Umar Nikalein";
const description =
  "Age calculator: date of birth se exact umar years, months aur days mein nikalein. Meri umar kitni hai — CNIC, school admission aur job form ke liye free tool. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar age calculator",
    "age calculator",
    "meri umar kitni hai calculator",
    "date of birth se age nikalo",
    "age calculator pakistan",
    "umar calculator",
    "exact age calculator",
  ],
  alternates: { canonical: "/age-calculator" },
  openGraph: { title, description, url: "/age-calculator", type: "website" },
};

export default function AgePage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="age-calculator" name={title} description={description} />
      <h1>Age Calculator — Umar Nikalein</h1>
      <p className="subtitle">
        Apni date of birth select karein aur exact umar saal, mahine aur din mein pata
        karein. Kisi khaas date par age chahiye to woh date bhi chun sakte hain. Yeh HisabYaar ka free tool hai.
      </p>
      <AgeTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Age calculator kab kaam aata hai?</h2>
        <ul>
          <li>School/college admission form par bache ki exact umar</li>
          <li>Government job ke liye age limit check karna</li>
          <li>CNIC ya passport form ke liye umar ki tasdeeq</li>
          <li>Agli salgirah mein kitne din reh gaye</li>
        </ul>
      </div>
      <div className="content">
        <p>
          HisabYaar Age Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="age-calculator" />
      <Faq
        items={[
          {
            q: "Exact age kese calculate hoti hai?",
            a: "Date of birth se aaj ki date tak saal, phir mahine, phir din ginay jatay hain — leap year ka bhi hisaab rakha jata hai, is liye natija exact hota hai.",
          },
          {
            q: "Kisi purani ya aane wali date par age nikal sakti hai?",
            a: "Ji haan, doosri date wale khane mein woh date chun lein jis din ki umar chahiye, jese job ki last date.",
          },
          {
            q: "Kya meri date of birth save hoti hai?",
            a: "Nahi, calculation sirf aap ke browser mein hoti hai, koi data server par nahi jata.",
          },
        ]}
      />
    </section>
  );
}
