import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import CommitteeBanner from "@/components/CommitteeBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import CommitteeTool from "./CommitteeTool";

const title = "Committee Calculator Pakistan — BC / Kameti Hisaab Calculator";
const description =
  "Committee calculator: members aur monthly qist se total pool, duration aur baari schedule calculate karein. BC/kameti ka hisaab Roman Urdu mein, bilkul free, no signup. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar committee calculator",
    "committee calculator",
    "committee calculator pakistan",
    "bc calculator",
    "kameti calculator",
    "committee hisaab",
    "baari schedule",
    "committee qist calculator",
    "hisabyaar committee",
  ],
  alternates: { canonical: "/committee-calculator" },
  openGraph: { title, description, url: "/committee-calculator", type: "website" },
};

export default function CommitteePage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="committee-calculator" name={title} description={description} />
      <h1>Committee Calculator — BC / Kameti Hisaab</h1>
      <p className="subtitle">
        Members ki tadaad, har mahina qist aur shuru ka mahina likhein — total pool,
        committee kitne mahinay chalegi aur har member ki baari kab aayegi, sab foran
        calculate ho jayega. Yeh HisabYaar ka free tool hai.
      </p>
      <CommitteeTool />
      <AdSlot />
      <CommitteeBanner />
      <div className="content">
        <h2>Committee ka hisaab kese hota hai?</h2>
        <p>
          Agar 10 members hain aur har member har mahina Rs. 10,000 qist deta hai to har
          mahina total pool <strong>Rs. 100,000</strong> banta hai. Har mahina ek member ki
          baari hoti hai aur woh poora pool le leta hai. Committee 10 mahinay chalti hai, aur
          har member kul Rs. 100,000 deta bhi hai aur leta bhi hai — faida ye hai ke baari
          walay mahinay mein bari raqam ek saath mil jati hai.
        </p>
        <h2>Baari ka order kese tay karein?</h2>
        <p>
          Aam tor par baari qura-andazi (parchi) se ya pehle se sab ki marzi se tay hoti hai.
          Jis member ko paisay ki zyada zaroorat ho usay pehli baari di jati hai. Calculator
          ka schedule copy karke WhatsApp group mein bhej dein taake sab ko apni baari ka
          mahina pehle se pata ho.
        </p>
        <h2>Register ke baghair committee chalana hai?</h2>
        <p>
          CommitteeYaar app mein members, qist paid/partial/pending, baari schedule aur
          WhatsApp reminder sab phone mein record ho jata hai. Paisa app nahi rakhti — hisaab
          sirf record hota hai. Pehle 14 din free try karein.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Committee Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="committee-calculator" />
      <Faq
        items={[
          {
            q: "10 members aur Rs. 10,000 qist par baari kitni hogi?",
            a: "10 × 10,000 = Rs. 100,000. Har mahina ek member ko Rs. 100,000 milein ge aur committee 10 mahinay chalegi.",
          },
          {
            q: "Committee kitne mahinay chalti hai?",
            a: "Jitne members, utne mahinay. 12 members ki committee 12 mahinay, 20 members ki 20 mahinay chalegi, kyunke har mahina ek member ki baari hoti hai.",
          },
          {
            q: "Kya schedule WhatsApp par share kar sakte hain?",
            a: "Ji haan, calculator ke neeche copy aur WhatsApp share ke button hain — poora baari schedule ek message mein group mein bhej sakte hain.",
          },
          {
            q: "Kya yeh calculator free hai?",
            a: "Ji haan, bilkul free hai aur signup bhi nahi chahiye. Poori committee ka record rakhna ho to CommitteeYaar 14 din free try karein.",
          },
        ]}
      />
    </section>
  );
}
