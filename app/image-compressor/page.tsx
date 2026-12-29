import type { Metadata } from "next";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import ImageTool from "./ImageTool";

const title = "Image Compressor Pakistan — Photo Size Kam Karein Free";
const description =
  "Image compressor online free: JPG/PNG photo ka size kam karein aur resize karein, bina upload kiye. Photo compress online — WhatsApp, form aur website ke liye. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar image compressor",
    "image compressor online",
    "image size kam karo online",
    "photo compress online free",
    "jpg size reduce",
    "compress image pakistan",
    "photo ka size kam karein",
    "resize image online",
  ],
  alternates: { canonical: "/image-compressor" },
  openGraph: { title, description, url: "/image-compressor", type: "website" },
};

export default function ImagePage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="image-compressor" name={title} description={description} />
      <h1>Image Compressor — Photo Size Kam Karein</h1>
      <p className="subtitle">
        Photo select karein, quality aur width set karein, aur compressed photo download
        kar lein. Photo aap ke browser mein hi compress hoti hai — server par upload nahi hoti. Yeh HisabYaar ka free tool hai.
      </p>
      <ImageTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Photo compress kab karna parta hai?</h2>
        <ul>
          <li>Online form mein photo ki size limit (jese 100 KB) poori karne ke liye</li>
          <li>WhatsApp ya email par tez bhejne ke liye</li>
          <li>Website ya Facebook page par tez load hone ke liye</li>
          <li>Mobile ki storage bachane ke liye</li>
        </ul>
        <h2>Best settings</h2>
        <p>
          Aam photo ke liye quality 70% aur width 1600 px best hai — size aksar 70–90% kam ho
          jata hai aur quality mein farq nazar nahi aata. Form ke liye 800 px aur quality
          60% try karein.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Image Compressor Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="image-compressor" />
      <Faq
        items={[
          {
            q: "Kya meri photo server par upload hoti hai?",
            a: "Nahi. Compression poori tarah aap ke browser mein hoti hai, photo kahin upload nahi hoti. Is liye yeh tool private aur tez hai.",
          },
          {
            q: "Photo ka size kitna kam ho jayega?",
            a: "Aam tor par 60–90% tak, photo aur settings par depend karta hai. Quality 70% par farq taqreeban nazar nahi aata.",
          },
          {
            q: "JPG, PNG ya WebP — konsa format best hai?",
            a: "Photo ke liye JPG sab se chota size deta hai. Website ke liye WebP best hai. PNG sirf tab use karein jab transparent background chahiye.",
          },
        ]}
      />
    </section>
  );
}
