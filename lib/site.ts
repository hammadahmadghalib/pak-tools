export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://hisabyaar.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "HisabYaar";
export const DUKAAN_URL = "https://bills-creator.vercel.app/";
export const COMMITTEE_URL = "https://committeeyaar.vercel.app";
export const WHATSAPP = "0335-9635567";
export const WHATSAPP_LINK = "https://wa.me/923359635567";

export type Tool = {
  slug: string;
  name: string;
  urdu: string;
  desc: string;
  icon: string;
};

export const TOOLS: Tool[] = [
  {
    slug: "invoice-generator",
    name: "Invoice Generator Pakistan",
    urdu: "Dukaan ka bill online banayein, free",
    desc: "Free online bill maker — items add karein, tax aur discount lagayein, print ya PDF save karein. No signup.",
    icon: "🧾",
  },
  {
    slug: "salary-tax-calculator-pakistan",
    name: "Salary Tax Calculator Pakistan",
    urdu: "Meri salary par kitna tax lagega?",
    desc: "FBR salary tax slabs ke hisaab se monthly aur annual income tax calculate karein, tax year 2026-27 aur 2025-26.",
    icon: "💼",
  },
  {
    slug: "age-calculator",
    name: "Age Calculator Pakistan",
    urdu: "Date of birth se umar nikalein",
    desc: "Exact age years, months aur days mein — CNIC, school admission aur job form ke liye.",
    icon: "🎂",
  },
  {
    slug: "image-compressor",
    name: "Image Compressor Pakistan",
    urdu: "Photo ka size kam karein, free",
    desc: "JPG/PNG photo compress aur resize karein browser mein hi — photo server par upload nahi hoti.",
    icon: "🖼️",
  },
  {
    slug: "profit-margin-calculator",
    name: "Profit Margin Calculator Pakistan",
    urdu: "Munafa calculator — kitna percent rakhoon?",
    desc: "Cost price aur selling price se profit, margin % aur markup % foran calculate karein.",
    icon: "📈",
  },
  {
    slug: "committee-calculator",
    name: "Committee Calculator Pakistan",
    urdu: "BC / kameti ka hisaab aur baari schedule",
    desc: "Members aur monthly qist se total pool, duration aur baari schedule calculate karein, WhatsApp par share karein.",
    icon: "🤝",
  },
  {
    slug: "zakat-calculator",
    name: "Zakat Calculator Pakistan",
    urdu: "Sona, chandi aur cash par zakat kitni?",
    desc: "Cash, bank, sona, chandi, stock aur udhaar se nisab check karke 2.5% zakat calculate karein.",
    icon: "🌙",
  },
  {
    slug: "instagram-video-downloader",
    name: "Instagram Video Downloader",
    urdu: "Reel HD download karein, bina watermark",
    desc: "Instagram free HD video downloader without watermark — public Reel ka link paste karein, HD video download karein. No login.",
    icon: "📥",
  },
  {
    slug: "cgpa-calculator",
    name: "CGPA Calculator Pakistan",
    urdu: "Semester GPA aur overall CGPA nikalein",
    desc: "Subjects ke credit hours aur grades se GPA/CGPA (4.0 scale) aur percentage andaaza calculate karein.",
    icon: "🎓",
  },
  {
    slug: "background-remover",
    name: "Background Remover Free HD",
    urdu: "Photo ka background remove karein, free HD",
    desc: "HisabYaar Background Remover — photo ka background hata kar transparent HD PNG banayein, white/blue background bhi. Photo upload nahi hoti.",
    icon: "✂️",
  },
  {
    slug: "tiktok-video-downloader",
    name: "TikTok Video Downloader",
    urdu: "TikTok video bina watermark HD download",
    desc: "HisabYaar TikTok Video Downloader — public TikTok video bina watermark HD quality mein download karein. No login.",
    icon: "🎵",
  },
  {
    slug: "image-to-text-converter",
    name: "Image to Text Converter",
    urdu: "Photo se text nikalein, bina type kiye",
    desc: "HisabYaar Image to Text Converter — image to text free online, photo se English/Urdu text nikalein, copy ya .txt download. Photo upload nahi hoti.",
    icon: "🔤",
  },
  {
    slug: "qr-code-generator",
    name: "QR Code Generator Free",
    urdu: "WhatsApp, WiFi aur link ka QR banayein",
    desc: "HisabYaar QR Code Generator Free — link, WhatsApp number, WiFi aur text ka QR code logo ke saath banayein, HD PNG/SVG download. Bina signup.",
    icon: "🔳",
  },
  {
    slug: "image-to-pdf-converter",
    name: "Image to PDF Converter Free",
    urdu: "Photos se PDF banayein, free",
    desc: "HisabYaar Image to PDF Converter Free — JPG/PNG photos ko ek PDF mein badlein, order aur margin set karein. Photos upload nahi hoti, browser mein hi PDF banti hai.",
    icon: "📄",
  },
];


export function formatRs(n: number): string {
  if (!isFinite(n)) return "Rs. 0";
  return "Rs. " + Math.round(n).toLocaleString("en-PK");
}
