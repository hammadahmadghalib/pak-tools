# HisabYaar — Free Online Tools for Pakistan

Aap ke har hisaab ka yaar. (Renamed from "Pak Tools" on 2026-12-23; GitHub repo and Vercel project keep their original names.)

Professional micro-tools website for Pakistani searches. Next.js (App Router, TypeScript),
fully static pages, no database — heavy traffic ready on Vercel CDN.

## Tools
- `/invoice-generator` — Invoice Generator Pakistan, free online bill maker (print/PDF)
- `/salary-tax-calculator-pakistan` — FBR salary tax slabs 2026-27 + 2025-26
- `/age-calculator` — exact age years/months/days
- `/image-compressor` — client-side photo compress/resize (no upload)
- `/profit-margin-calculator` — profit, margin %, markup %
- `/privacy-policy`, `/terms`, `/contact` (AdSense approval pages)
- `sitemap.xml`, `robots.txt`, JSON-LD (WebApplication + FAQ), OpenGraph

Every tool page: SEO title/description/keywords (English + Roman Urdu search phrases),
how-to content, FAQ, and a Dukaan Bill banner (2 din FREE, Rs. 1,500/month,
WhatsApp 0335-9635567).

## Heavy traffic design
- All pages statically generated at build; served from Vercel CDN edge cache.
- No database, no API routes, no server uploads — image tool runs in the browser.
- Immutable cache headers for `/_next/static/*`, compression on, security headers.
- No heavy dependencies (only Next.js + React).
- If traffic grows very large: put Cloudflare (free plan) in front for extra CDN/WAF
  and rate limiting; Vercel scales automatically meanwhile.
