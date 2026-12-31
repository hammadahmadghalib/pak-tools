import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import OcrTool from "./OcrTool";

const title = "Image to Text Converter Free — Photo Se Text Nikalein Online";
const description =
  "HisabYaar Image to Text Converter — image to text free online, photo se text nikalein bina type kiye. Extract text from image, picture to text aur OCR online free, English aur Urdu, bina signup. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar image to text converter",
    "image to text converter free",
    "image to text online",
    "photo se text nikalein",
    "extract text from image",
    "picture to text converter",
    "ocr online free",
    "urdu image to text",
    "jpg to text converter",
  ],
  alternates: { canonical: "/image-to-text-converter" },
  openGraph: { title, description, url: "/image-to-text-converter", type: "website" },
};

export default function ImageToTextPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="image-to-text-converter" name={title} description={description} />
      <h1>Image to Text Converter Free — Photo Se Text Nikalein Online</h1>
      <p className="subtitle">
        Kitab, notes, bill ya screenshot ki photo select karein, yeh image to text
        converter us mein likha text nikaal kar copy karne ke qabil bana dega — bina
        type kiye, bina signup. Photo aap ke mobile/PC se bahar upload nahi hoti.
        Yeh HisabYaar ka free tool hai.
      </p>
      <OcrTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Photo se text kese nikalein?</h2>
        <p>
          HisabYaar Image to Text Converter par teen asaan steps: <strong>1)</strong>{" "}
          Language chunein — English, Urdu ya dono. <strong>2)</strong> Photo select ya
          drag karein, phir crop handles se document wala hissa select karke
          &quot;Text Nikalein&quot; dabayein — sirf usi hisay ka text niklega. Pehli dafa
          language file download hoti hai, is liye kuch waqt lag sakta hai.{" "}
          <strong>3)</strong> Text edit karke copy
          karein ya .txt file download kar lein. Koi app install nahi karni.
        </p>
        <h2>Extract text from image — kis kaam aata hai?</h2>
        <p>
          Students kitab ya lecture notes ki photo se text nikaal kar assignment mein
          laga sakte hain. Office mein printed document, CNIC ki tafseel, bill ya
          visiting card ka text type kiye baghair mil jata hai. Screenshot mein likha
          number ya address copy karna ho to picture to text converter sab se tez
          tareeqa hai.
        </p>
        <h2>Image to Text Converter Free — features</h2>
        <ul>
          <li>Photo crop karke sirf document walay hisay ka text — mobile touch handles ke saath</li>
          <li>English aur Urdu printed text, dono language option ke saath</li>
          <li>Text edit, one-click copy aur .txt file download</li>
          <li>Word count aur accuracy andaaza bhi dikhta hai</li>
          <li>Photo server par upload nahi hoti — OCR browser mein chalta hai</li>
          <li>Mobile aur PC dono par, bina signup, bilkul free</li>
        </ul>
        <h2>Behtar result ke liye tips</h2>
        <p>
          Document ko <strong>qareeb se</strong> photo lein taake woh poora frame
          bhar le — door se li gayi choti photo mein akshar bohat chotay ho jate
          hain. Photo <strong>seedhi</strong> aur <strong>roshni</strong> mein ho,
          peeche <strong>saada background</strong> ho: pattern wala kapra ya
          design wali chaadar OCR ko text lag sakti hai aur garbage akshar aa
          sakte hain. Photo select karne ke baad crop handles se document wala
          hissa khud select kar lein — tool us hisay ko seedha, saaf aur bara
          karke kai tareeqon se parhta hai aur sab se behtar result deta hai.
          Lekin asal photo achi ho to result sab se best aata
          hai. CNIC, domicile jaisay document ke liye{" "}
          <strong>English + Urdu dono</strong> wala option chunein. English
          printed text sab se zyada accurate aata hai. Urdu printed text par bhi
          kaam karta hai lekin English jitna accurate nahi hota, is liye Urdu
          text ek dafa check kar lein. Haath ki likhai (handwriting) aur stamp
          (mohar) OCR sahi nahi parh sakta. Accuracy andaaza kam aaye to text
          lazmi check karein aur behtar photo se dobara try karein. Photo ka size kam karna
          ho to <Link href="/image-compressor">image compressor</Link> free hai, aur
          photo ka background hatana ho to{" "}
          <Link href="/background-remover">background remover</Link> bhi HisabYaar par
          free hai.
        </p>
        <h2>Photo private rehti hai?</h2>
        <p>
          Ji haan. OCR aap ke <strong>browser ke andar</strong> chalta hai, photo
          hamaray server par upload nahi hoti aur kahin save nahi hoti. Sirf pehli
          dafa language file download hoti hai, aap ki photo nahi jati.
        </p>
      </div>
      <RelatedTools slug="image-to-text-converter" />
      <Faq
        items={[
          {
            q: "Kya HisabYaar image to text converter waqai free hai?",
            a: "Ji haan, HisabYaar par bilkul free hai. Na paisay, na signup, na limit. Photo select karein aur text copy ya download kar lein.",
          },
          {
            q: "Photo se text nikalein — mobile par hoga?",
            a: "Ji, mobile aur PC dono par chalta hai. Mobile par pehli dafa language file download mein waqt lagega, is liye Wi-Fi par pehli photo try karna behtar hai.",
          },
          {
            q: "Urdu image to text bhi hota hai?",
            a: "Ji, Urdu option hai aur printed Urdu text par kaam karta hai, lekin accuracy English jitni nahi hoti. Urdu text nikaalne ke baad ek dafa parh kar theek kar lein.",
          },
          {
            q: "Handwriting se text nikal sakta hai?",
            a: "Printed text sab se best aata hai. Haath ki likhai par result kamzor ho sakta hai, khaas tor par agar likhai saaf na ho.",
          },
          {
            q: "Pehli dafa itna waqt kyun lagta hai?",
            a: "Pehli dafa language file download hoti hai taake photo aap ke browser mein hi parhi jaye aur server par upload na ho. Us ke baad agli photos tez hoti hain.",
          },
          {
            q: "Kya meri photo server par upload hoti hai?",
            a: "Nahi. Poora OCR process aap ke browser mein hota hai, photo kahin upload ya save nahi hoti.",
          },
        ]}
      />
    </section>
  );
}
