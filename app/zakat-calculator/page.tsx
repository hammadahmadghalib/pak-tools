import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import ZakatTool from "./ZakatTool";

const title = "Zakat Calculator Pakistan — Sona, Chandi, Cash Par Zakat";
const description =
  "Zakat calculator Pakistan: cash, bank balance, sona (tola/gram), chandi, dukaan stock aur udhaar se nisab check karke 2.5% zakat calculate karein. Roman Urdu mein, bilkul free. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar zakat calculator",
    "zakat calculator",
    "zakat calculator pakistan",
    "zakat kitni banti hai",
    "sona par zakat",
    "nisab calculator",
    "zakat ka hisaab",
    "chandi nisab",
    "ramzan zakat calculator",
  ],
  alternates: { canonical: "/zakat-calculator" },
  openGraph: { title, description, url: "/zakat-calculator", type: "website" },
};

export default function ZakatPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="zakat-calculator" name={title} description={description} />
      <h1>Zakat Calculator Pakistan — Zakat Ka Hisaab</h1>
      <p className="subtitle">
        Cash, bank balance, sona, chandi, dukaan ka stock aur lena wala udhaar likhein,
        dena wala qarz minus karein — calculator nisab check karke batayega ke 2.5% zakat
        kitni banti hai. Yeh HisabYaar ka free tool hai.
      </p>
      <ZakatTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Zakat kitni hoti hai aur nisab kya hai?</h2>
        <p>
          Zakat zakat-walay maal ka <strong>2.5%</strong> hoti hai, jab maal nisab tak
          pohanchay aur us par ek saal guzar jaye. Nisab <strong>7.5 tola sona</strong> ya{" "}
          <strong>52.5 tola chandi</strong> ke barabar maal hai. Pakistan mein aam tor par
          chandi wala nisab use hota hai kyunke woh kam hota hai aur ghareebon ka zyada
          faida hota hai. Misal: agar zakat wala kul maal Rs. 10,00,000 hai aur nisab se
          zyada hai to zakat Rs. 25,000 banti hai.
        </p>
        <h2>Kin cheezon par zakat hai?</h2>
        <p>
          Naqad cash, bank balance, sona, chandi, dukaan/business ka stock (farokht ke liye
          rakha maal) aur woh udhaar jo milne ki umeed ho — in sab par zakat hai. Ghar,
          gaari, furniture aur roz istemal ki cheezon par zakat nahi hoti. Dena wala qarz
          kul maal se minus kar diya jata hai.
        </p>
        <h2>Sona/chandi ka rate khud kyun likhna hai?</h2>
        <p>
          Sona aur chandi ka rate roz badalta hai aur har sheher mein thora farq hota hai,
          is liye calculator purana rate laga kar ghalat hisaab nahi deta. Aaj ka per tola
          rate likhein, hisaab bilkul taaza hoga. Dukaan ka stock aur udhaar ka record saaf
          rakhna ho to{" "}
          <Link href="/profit-margin-calculator">profit margin calculator</Link> aur{" "}
          <Link href="/invoice-generator">invoice generator</Link> bhi try karein.
        </p>
        <p>
          <strong>Note:</strong> Yeh calculator sirf estimate deta hai. Plot, shares,
          pension ya kisi khaas case mein apne mufti/aalim se zaroor mashwara karein.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Zakat Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="zakat-calculator" />
      <Faq
        items={[
          {
            q: "10 lakh (Rs. 1,000,000) par zakat kitni banti hai?",
            a: "Agar kul zakat wala maal Rs. 1,000,000 hai aur nisab se zyada hai to zakat 2.5% yani Rs. 25,000 banti hai.",
          },
          {
            q: "Nisab kitna hai — sona ya chandi?",
            a: "Nisab 7.5 tola sona ya 52.5 tola chandi ke barabar maal hai. Pakistan mein aam tor par chandi wala nisab (52.5 tola) use hota hai. Calculator mein dono options hain.",
          },
          {
            q: "Kya ghar aur gaari par zakat hai?",
            a: "Nahi, rehne walay ghar, gaari aur roz istemal ki cheezon par zakat nahi hoti. Zakat cash, bank, sona, chandi, business stock aur milne walay udhaar par hoti hai.",
          },
          {
            q: "Dukaan ke stock par zakat kese nikalein?",
            a: "Stock ki woh qeemat likhein jis par woh bik sakta hai (aam tor par cost price), phir calculator kul maal mein shamil karke 2.5% zakat nikal dega. Dena wala qarz minus ho jata hai.",
          },
          {
            q: "Kya yeh calculator free hai?",
            a: "Ji haan, bilkul free hai aur signup bhi nahi chahiye. Aap ka hisaab sirf aap ke browser mein rehta hai, server par save nahi hota.",
          },
        ]}
      />
    </section>
  );
}
