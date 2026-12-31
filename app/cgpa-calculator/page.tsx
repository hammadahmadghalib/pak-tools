import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import CgpaTool from "./CgpaTool";

const title = "CGPA Calculator Pakistan — GPA / CGPA 4.0 Scale";
const description =
  "CGPA calculator Pakistan: subjects ke credit hours aur grades se semester GPA aur overall CGPA (4.0 scale) calculate karein, percentage andaaza ke saath. Students ke liye free, no signup. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar cgpa calculator",
    "cgpa calculator",
    "cgpa calculator pakistan",
    "gpa calculator",
    "semester gpa calculator",
    "cgpa to percentage",
    "credit hours gpa",
    "university cgpa calculator",
    "cgpa kese calculate karein",
  ],
  alternates: { canonical: "/cgpa-calculator" },
  openGraph: { title, description, url: "/cgpa-calculator", type: "website" },
};

export default function CgpaPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="cgpa-calculator" name={title} description={description} />
      <h1>CGPA Calculator — Semester GPA Aur Overall CGPA</h1>
      <p className="subtitle">
        Har subject ke credit hours aur grade select karein — semester GPA foran ban
        jayega. Pichla CGPA likh dein to overall CGPA bhi calculate ho jayega. Yeh HisabYaar ka free tool hai.
      </p>
      <CgpaTool />
      <AdSlot />
      <div className="content">
        <h2>GPA kese calculate hota hai?</h2>
        <p>
          Har subject ke <strong>credit hours × grade points</strong> jama karein aur kul
          credit hours par taqseem kar dein. Misal: 3 credit ka subject A grade (4.0) mein
          12 points deta hai, 3 credit ka B (3.0) 9 points — dono mila kar GPA (12+9) ÷ 6 ={" "}
          <strong>3.50</strong> banta hai. Zyada credit hours walay subject ka GPA par asar
          zyada hota hai, is liye 3-credit subject ki grade 1-credit lab se zyada ahem hai.
        </p>
        <h2>CGPA aur GPA mein kya farq hai?</h2>
        <p>
          GPA sirf ek semester ka hota hai, CGPA tamam semesters ka majmooi (cumulative)
          average hai. Overall CGPA nikalne ke liye pichla CGPA aur us ke kul credit hours
          likhein, is semester ke subjects add karein — calculator dono ko credit hours ke
          hisaab se mila kar naya CGPA de dega.
        </p>
        <h2>Grade points har university mein ek jese hain?</h2>
        <p>
          Nahi. Zyada tar Pakistani universities 4.0 scale use karti hain lekin grade points
          ka table thora alag ho sakta hai — kahin A− 3.7 hai, kahin B+ 3.5. Calculator mein
          do aam systems diye gaye hain; agar aap ki university ka table in se alag hai to
          "Apna grade system banayein" select karke har grade ka naam aur points khud likh
          dein — naya grade add ya delete bhi ho sakta hai, aur aap ka custom system
          browser mein save reh jata hai.
          Admission ya job form ke liye umar chahiye ho to{" "}
          <Link href="/age-calculator">age calculator</Link> bhi use karein.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar CGPA Calculator Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="cgpa-calculator" />
      <Faq
        items={[
          {
            q: "CGPA kese calculate karein?",
            a: "Har subject ke credit hours ko us ke grade points se zarb dein, sab jama karein aur kul credit hours par taqseem kar dein. Calculator yeh khud kar deta hai — sirf subjects, credit hours aur grades likhne hain.",
          },
          {
            q: "3.5 CGPA ki percentage kitni hoti hai?",
            a: "Andaazan 3.5 ÷ 4 × 100 = 87.5%. Lekin har university ka CGPA se percentage ka formula alag hota hai, is liye official percentage ke liye apni university ka conversion table dekhein.",
          },
          {
            q: "Pichlay semester ke saath overall CGPA kese nikalein?",
            a: "Calculator mein pichla CGPA aur us ke kul credit hours likhein, phir is semester ke subjects add karein. Overall CGPA credit hours ke hisaab se dono ko mila kar ban jayega.",
          },
          {
            q: "Meri university ka grade system alag hai, kya main khud bana sakta hoon?",
            a: "Ji haan. Upar grade system mein 'Apna grade system banayein' select karein, phir har grade ka naam aur points apni university ke table ke mutabiq likh dein. Naya grade add ya delete bhi kar sakte hain, subjects ke Grade dropdowns khud usi list se bhar jayenge, aur system browser mein save reh jayega.",
          },
          {
            q: "Kya yeh calculator free hai?",
            a: "Ji haan, bilkul free hai aur signup bhi nahi chahiye. Aap ke grades sirf aap ke browser mein rehte hain, server par save nahi hote.",
          },
        ]}
      />
    </section>
  );
}
