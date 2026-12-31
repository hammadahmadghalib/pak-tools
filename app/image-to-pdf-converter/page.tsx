import type { Metadata } from "next";
import Link from "next/link";
import AdSlot from "@/components/AdSlot";
import Faq from "@/components/Faq";
import RelatedTools from "@/components/RelatedTools";
import ToolJsonLd from "@/components/ToolJsonLd";
import PdfTool from "./PdfTool";

const title = "Image to PDF Converter Free — JPG To PDF Online";
const description =
  "Image to PDF converter free: JPG, PNG aur WebP photos ko ek PDF mein badlein, order set karein, A4/Letter page, margin aur quality select karein. Photos browser mein hi PDF banti hain, server par upload nahi hoti — CNIC/documents ke liye mehfooz. HisabYaar par bilkul free, bina signup.";

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "hisabyaar image to pdf converter",
    "image to pdf converter free",
    "image to pdf",
    "jpg to pdf",
    "jpg to pdf converter",
    "photo to pdf",
    "photo pdf banayein",
    "png to pdf",
    "images to pdf online",
    "cnic photo to pdf",
    "document photo to pdf pakistan",
  ],
  alternates: { canonical: "/image-to-pdf-converter" },
  openGraph: { title, description, url: "/image-to-pdf-converter", type: "website" },
};

export default function ImageToPdfPage() {
  return (
    <section className="tool-page">
      <ToolJsonLd slug="image-to-pdf-converter" name={title} description={description} />
      <h1>Image to PDF Converter Free — Photos Se PDF Banayein</h1>
      <p className="subtitle">
        Apni photos select karein — CNIC, domicile, certificate, assignment ya dukaan ke
        documents — order set karein aur ek hi PDF download kar lein. Har photo ek page
        par aayegi. <strong>Photos aap ke browser mein hi PDF banti hain, server par
        upload nahi hoti</strong>, is liye zaati documents ke liye mehfooz hai. Yeh
        HisabYaar ka free tool hai, signup bhi nahi chahiye.
      </p>
      <PdfTool />
      <AdSlot />
      <div className="content">
        <h2>Photo ko PDF kese banayein?</h2>
        <p>
          Upar photos select karein, ek saath bohat si bhi ho sakti hain. Har photo ke
          neeche teer (⬆️⬇️) se <strong>order</strong> badlein — jo photo pehle hogi woh
          PDF ka pehla page banegi. Photo ulti/sidhi ho to <strong>🔄 rotate</strong>{" "}
          button se ghuma lein. Phir page size (A4 aam hai), margin aur quality select
          karke <strong>PDF Banayein</strong> dabayein aur download kar lein.
        </p>
        <h2>CNIC aur documents ki PDF mehfooz hai?</h2>
        <p>
          Ji haan. Bohat si websites aap ki file apne server par upload karti hain, lekin
          HisabYaar Image to PDF Converter mein PDF aap ke <strong>apne phone/computer ke
          browser mein</strong> banti hai — photo kahin bheji hi nahi jati. Isi liye CNIC,
          domicile, degree aur doosray zaati documents ke liye yeh tareeqa mehfooz hai.
        </p>
        <h2>Quality high rakhoon ya medium?</h2>
        <p>
          <strong>High quality</strong> mein JPG photo bilkul asal jaisi rehti hai — print
          aur official jama karwane ke liye best hai. <strong>Medium</strong> mein file
          size chota ho jata hai, WhatsApp ya email par bhejne ke liye theek hai lekin
          photo halki si kam saaf ho sakti hai. PDF banne se pehle andaza size bhi nazar
          aata hai. Photo ka size aur kam karna ho to pehle{" "}
          <Link href="/image-compressor">image compressor</Link> use kar lein.
        </p>
        <h2>Margin aur page ki simt kya rakhoon?</h2>
        <p>
          Aam documents ke liye <strong>chota margin</strong> best hai — photo kinaron se
          chipki nahi lagti aur print mein bhi nahi kat-ti. Photo poora page bharna ho to
          margin "bilkul nahi" select karein. <strong>Auto orientation</strong> mein leti
          photo ke liye page leta aur khari photo ke liye khara khud ban jata hai.
        </p>
      </div>
      <div className="content">
        <p>
          HisabYaar Image to PDF Converter Pakistan ke students, job apply karne walon aur
          dukaan-daron ke liye banaya gaya hai — HisabYaar par yeh tool bilkul free hai,
          bina signup, aur mobile par bhi asaani se chalta hai.
        </p>
      </div>
      <RelatedTools slug="image-to-pdf-converter" />
      <Faq
        items={[
          {
            q: "Image to PDF converter free hai?",
            a: "Ji haan, bilkul free hai. Bohat si photos ek saath PDF mein badal sakte hain, signup bhi nahi chahiye aur koi watermark bhi nahi lagta.",
          },
          {
            q: "Meri photos kahin upload to nahi hoti?",
            a: "Nahi. PDF aap ke browser mein banti hai, photos server par upload nahi hoti. Isi liye CNIC aur zaati documents ke liye yeh mehfooz hai.",
          },
          {
            q: "Kitni photos ek PDF mein daal sakta hoon?",
            a: "Ek saath 50 photos tak. Har photo PDF ka ek page banegi, aur order aap upar/neeche walay button se set kar sakte hain.",
          },
          {
            q: "Photo ki quality PDF mein kharab to nahi hogi?",
            a: "High quality mein JPG photo bilkul asal jaisi rehti hai. Medium quality mein file size chota karne ke liye photo halki si compress hoti hai.",
          },
          {
            q: "Photo ulti hai, PDF mein sidhi kese hogi?",
            a: "Har photo ke neeche rotate (🔄) button hai. Usay dabakar photo ghumayein, phir PDF banayein — page par photo waisi hi aayegi jaisi preview mein dikh rahi hai.",
          },
          {
            q: "PDF ka size bohat bara hai, chota kese karoon?",
            a: "Quality medium select karein, size kafi kam ho jayega. Us se bhi chota chahiye to pehle HisabYaar Image Compressor se photos compress karke phir PDF banayein.",
          },
        ]}
      />
    </section>
  );
}
