import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import DukaanBanner from "@/components/DukaanBanner";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import InstaTool from "./InstaTool";

const title = "Instagram Free HD Video Downloader Without Watermark";
const description =
  "Instagram free HD video downloader without watermark — public Instagram Reel ya video ka link paste karein aur download instagram video HD quality mein, bina watermark, bina login. Free instagram reel downloader, mobile aur PC dono par. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar instagram video downloader",
    "instagram free hd video downloader without watermark",
    "instagram video downloader",
    "instagram reel downloader",
    "download instagram video hd",
    "instagram video download without watermark",
    "instagram video download karne wala",
    "reel download online free",
    "insta video saver",
  ],
  alternates: { canonical: "/instagram-video-downloader" },
  openGraph: { title, description, url: "/instagram-video-downloader", type: "website" },
};

export default function InstagramDownloaderPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="instagram-video-downloader" name={title} description={description} />
      <h1>Instagram Free HD Video Downloader Without Watermark</h1>
      <p className="subtitle">
        Kisi public Instagram Reel ya video ka link paste karein — yeh instagram video
        downloader aap ko HD quality mein video dega, bina kisi watermark ke aur bina
        login kiye. Bilkul free, mobile aur computer dono par chalta hai. Yeh HisabYaar ka free tool hai.
      </p>
      <InstaTool />
      <AdSlot />
      <DukaanBanner />
      <div className="content">
        <h2>Instagram video download kese karein?</h2>
        <p>
          Teen asaan steps hain: <strong>1)</strong> Instagram app mein woh public Reel
          ya video kholein jo download karni hai, Share par tap karke{" "}
          <strong>Copy link</strong> karein. <strong>2)</strong> Woh link upar walay box
          mein paste karke button dabayein. <strong>3)</strong> Video milte hi{" "}
          <strong>Download</strong> button se HD video apne mobile ya PC mein save kar
          lein. Koi app install nahi karni, koi signup nahi.
        </p>
        <h2>HD quality aur bina watermark — matlab kya hai?</h2>
        <p>
          Kuch apps video par apna logo (watermark) laga deti hain aur quality bhi gira
          deti hain. Yeh instagram reel downloader video ko usi quality mein deta hai jis
          mein woh Instagram par hai — aam tor par <strong>720×1280 HD</strong> — aur
          us par koi extra logo nahi hota. Yani download instagram video HD, bilkul saaf.
        </p>
        <h2>Sirf public videos kyun?</h2>
        <p>
          Yeh tool sirf <strong>public</strong> posts aur Reels ke liye hai. Private
          account ki video download nahi hoti, aur hum aap se kabhi Instagram login ya
          password nahi mangte — jo website password mange, us se bach kar rahein.
          Download ki hui video sirf apne personal use ke liye rakhein aur asal creator
          ki ijazat ke baghair dobara upload na karein.
        </p>
        <p>
          Video ka size kam karna ho ya photo compress karni ho to hamara{" "}
          <Link href="/image-compressor">image compressor</Link> try karein, aur dukaan ke
          bill ke liye <Link href="/invoice-generator">invoice generator</Link> bhi free
          hai.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Instagram Video Downloader Pakistan ke logon ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai, bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="instagram-video-downloader" />
      <Faq
        items={[
          {
            q: "Kya yeh Instagram free HD video downloader without watermark waqai free hai?",
            a: "Ji haan, bilkul free hai. Na paisay, na signup, na login. Public Reel ka link paste karein aur HD video bina watermark download karein.",
          },
          {
            q: "Instagram reel downloader se video ki quality kesi milegi?",
            a: "Video usi quality mein milti hai jis mein Instagram par hai — aam tor par 720×1280 HD. Agar asal video hi low quality mein upload hui thi to download bhi waisi hi hogi.",
          },
          {
            q: "Kya private account ki Instagram video download ho sakti hai?",
            a: "Nahi. Yeh tool sirf public posts aur Reels ke liye hai. Private content ke liye login mangne wali websites se bach kar rahein, woh aap ka account chura sakti hain.",
          },
          {
            q: "Download instagram video HD — mobile par kese hoga?",
            a: "Mobile par bhi wohi tareeqa hai: Instagram app se Reel ka link copy karein, yahan paste karein, aur Download button dabayein. Video aap ke mobile ke Downloads folder mein save ho jayegi.",
          },
          {
            q: "Video download nahi ho rahi, kya karoon?",
            a: "Pehle check karein ke link kisi public Reel/video ka hai, photo post ka nahi. Kabhi kabhi Instagram kuch dair ke liye block kar deta hai — thori dair baad dobara try karein. Download link expire ho jaye to Reel ka link dobara paste karke naya link bana lein.",
          },
          {
            q: "Kya download ki hui video dobara upload kar sakta hoon?",
            a: "Video asal creator ki hoti hai, is liye sirf personal use ke liye rakhein. Dobara upload karna ho to pehle creator se ijazat lein aur credit dein.",
          },
        ]}
      />
    </section>
  );
}
