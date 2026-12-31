import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import BgTool from "./BgTool";

const title = "Background Remover Free HD — Photo Ka Background Remove Karein";
const description =
  "HisabYaar Background Remover — background remover free HD — photo ka background remove karein online, transparent background maker, bina watermark aur bina signup. Remove background from image free, photo background remove online mobile aur PC par. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar background remover",
    "background remover free hd",
    "remove background from image free",
    "photo background remove online",
    "transparent background maker",
    "background remove karne wala",
    "photo ka background change karein",
    "png background remover",
  ],
  alternates: { canonical: "/background-remover" },
  openGraph: { title, description, url: "/background-remover", type: "website" },
};

export default function BackgroundRemoverPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="background-remover" name={title} description={description} />
      <h1>Background Remover Free HD — Photo Ka Background Remove Karein</h1>
      <p className="subtitle">
        Koi bhi photo select karein, yeh background remover free HD quality mein us ka
        background hata kar transparent PNG de dega — bina watermark, bina signup.
        Photo aap ke mobile/PC se bahar upload nahi hoti. Yeh HisabYaar ka free tool hai.
      </p>
      <BgTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Photo ka background remove kese karein?</h2>
        <p>
          HisabYaar Background Remover par teen asaan steps: <strong>1)</strong> Upar photo select ya drag karein.{" "}
          <strong>2)</strong> AI khud background remove kar dega — pehli dafa AI model
          download hota hai, is liye kuch waqt lag sakta hai, phir har photo tez hogi.{" "}
          <strong>3)</strong> Transparent, white, blue, red ya apna rang chun kar HD PNG
          download kar lein. Koi app install nahi karni.
        </p>
        <h2>HD quality aur bina watermark — doosri sites se farq kya hai?</h2>
        <p>
          Mashoor background remover sites free mein chhoti, low-quality photo deti hain
          aur HD ke paisay mangti hain. Yeh photo background remove online tool photo ko{" "}
          <strong>asal resolution</strong> mein transparent PNG deta hai, us par koi logo
          ya watermark nahi hota — bilkul free. Remove background from image free, woh
          bhi poori quality mein.
        </p>
        <h2>Background Remover Free HD — features</h2>
        <ul>
          <li>Transparent background maker — asal resolution mein HD PNG, koi watermark nahi</li>
          <li>White, blue, red ya apna background rang download ke liye</li>
          <li>Photo server par upload nahi hoti — AI browser mein chalta hai, privacy mehfooz</li>
          <li>Mobile aur PC dono par, bina signup, bilkul free</li>
          <li>Product photo, passport photo aur social media cut-out ke liye best</li>
          <li>
            Note: AI kabhi kabhi jism ka koi hissa (haath/baazu) galti se kaat
            sakta hai jab us ka rang background se milta ho — download se pehle
            result ek dafa check kar lein
          </li>
        </ul>
        <h2>Kis kaam aata hai yeh transparent background maker?</h2>
        <p>
          Dukaan ke product ki photo saaf background par lagani ho, passport photo ke
          peeche white/blue rang chahiye ho, CV ya ID card ki photo ho, ya social media
          post ke liye cut-out chahiye ho — sab ke liye kaam aata hai. Photo ka size
          kam karna ho to{" "}
          <Link href="/image-compressor">image compressor</Link> bhi free hai.
        </p>
        <h2>Photo private rehti hai?</h2>
        <p>
          Ji haan. AI model aap ke <strong>browser ke andar</strong> chalta hai, photo
          hamaray server par upload nahi hoti aur kahin save nahi hoti. Sirf pehli dafa
          AI model ki files download hoti hain, aap ki photo nahi jati.
        </p>
      </div>
      <RelatedTools slug="background-remover" />
      <Faq
        items={[
          {
            q: "Kya HisabYaar background remover free HD waqai free hai?",
            a: "Ji haan, HisabYaar par bilkul free hai. Na paisay, na signup, na watermark. Photo select karein aur asal resolution mein transparent HD PNG download karein.",
          },
          {
            q: "Pehli dafa itna waqt kyun lagta hai?",
            a: "Pehli dafa AI model download hota hai taake photo aap ke browser mein hi process ho aur server par upload na ho. Model cache ho jane ke baad agli photos bohat tez banti hain.",
          },
          {
            q: "Remove background from image free — mobile par hoga?",
            a: "Ji, mobile aur PC dono par chalta hai. Mobile par pehli dafa model download mein waqt aur data lagega, is liye Wi-Fi par pehli photo banana behtar hai.",
          },
          {
            q: "Transparent background ki jagah white ya blue background mil sakta hai?",
            a: "Ji haan. Background remove honay ke baad Transparent, White, Blue, Red ya apna pasandeeda rang chun kar download karein. Passport photo ke liye white/blue aam tor par chalta hai.",
          },
          {
            q: "Photo background remove online karne se quality girti hai?",
            a: "Nahi, download asal photo ki resolution mein HD PNG hota hai. Haan, agar asal photo hi dhundli ho to kinare bhi waisay hi aayenge — saaf aur roshan photo best result deti hai.",
          },
          {
            q: "Kya meri photo server par upload hoti hai?",
            a: "Nahi. Poora process aap ke browser mein hota hai, photo kahin upload ya save nahi hoti.",
          },
        ]}
      />
    </section>
  );
}
