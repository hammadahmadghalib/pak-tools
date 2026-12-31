import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { SITE_NAME, SITE_URL, TOOLS, WHATSAPP } from "@/lib/site";
import "./globals.css";

const adsenseId = process.env.NEXT_PUBLIC_ADSENSE_ID;
const gaId = process.env.NEXT_PUBLIC_GA_ID;
const gsc = process.env.NEXT_PUBLIC_GSC_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HisabYaar — Free Online Tools for Pakistan | Bill Maker, Tax Calculator, Age Calculator",
    template: "%s | HisabYaar",
  },
  description:
    "HisabYaar — aap ke har hisaab ka yaar. Pakistan ke liye free online tools: invoice generator (dukaan ka bill maker), salary tax calculator FBR slabs, age calculator, image compressor, profit margin calculator, committee calculator, zakat calculator, CGPA calculator, background remover free HD, image to text converter, TikTok video downloader without watermark, QR code generator free aur image to PDF converter free. No signup, mobile friendly.",
  keywords: [
    "hisabyaar",
    "free online tools pakistan",
    "invoice generator pakistan",
    "salary tax calculator pakistan",
    "age calculator",
    "image compressor pakistan",
    "hisab yaar",
    "profit margin calculator",
    "committee calculator pakistan",
    "zakat calculator pakistan",
    "cgpa calculator pakistan",
    "instagram free hd video downloader without watermark",
    "instagram reel downloader",
    "hisabyaar background remover",
    "background remover free hd",
    "hisabyaar image to text converter",
    "image to text converter free",
    "hisabyaar tiktok downloader",
    "tiktok video downloader without watermark",
    "hisabyaar image to pdf converter",
    "image to pdf converter free",
    "jpg to pdf",
    "dukaan ka bill",
    "bill banane wala software",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_PK",
    url: SITE_URL,
    title: "HisabYaar — Free Online Tools for Pakistan",
    description:
      "Bill maker, salary tax calculator, age calculator, image compressor aur profit calculator — sab free, no signup.",
  },
  twitter: { card: "summary" },
  robots: { index: true, follow: true },
  ...(gsc ? { verification: { google: gsc } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header no-print">
          <div className="wrap header-inner">
            <Link href="/" className="logo" aria-label="HisabYaar home">
              <span className="logo-mark">🧰</span> Hisab<span>Yaar</span>
            </Link>
            <nav className="main-nav" aria-label="Tools">
              {TOOLS.map((t) => (
                <Link key={t.slug} href={`/${t.slug}`}>
                  {t.name.replace(" Pakistan", "").replace(" Online", "")}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <main className="wrap">{children}</main>

        <footer className="site-footer no-print">
          <div className="wrap">
            <div className="footer-grid">
              <div>
                <strong>HisabYaar</strong>
                <p>Aap ke har hisaab ka yaar — Pakistan ke liye free online tools. Koi signup nahi, koi charge nahi.</p>
                <p>WhatsApp: {WHATSAPP}</p>
              </div>
              <div>
                <strong>Tools</strong>
                <ul>
                  {TOOLS.map((t) => (
                    <li key={t.slug}>
                      <Link href={`/${t.slug}`}>{t.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <strong>Website</strong>
                <ul>
                  <li><Link href="/privacy-policy">Privacy Policy</Link></li>
                  <li><Link href="/terms">Terms of Use</Link></li>
                  <li><Link href="/contact">Contact</Link></li>
                </ul>
              </div>
            </div>
            <p className="copyright">
              © {new Date().getFullYear()} HisabYaar. Calculators sirf estimate ke liye hain —
              tax ke liye FBR se verify karein.
            </p>
          </div>
        </footer>

        {adsenseId ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}
        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
