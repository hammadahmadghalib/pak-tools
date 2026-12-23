# ToolYaar — Free Online Tools for Pakistan

Aap ke roz ke kaam ka yaar. (Renamed from "Pak Tools" on 2026-12-23; GitHub repo and Vercel project keep their original names.)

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

## Environment variables (Vercel → Settings → Environment Variables)
| Key | Value |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://toolyaar-pk.vercel.app` (your real domain, no trailing slash) |
| `NEXT_PUBLIC_ADSENSE_ID` | `ca-pub-...` after AdSense approval (empty = no ads shown) |
| `NEXT_PUBLIC_GA_ID` | `G-...` Google Analytics 4 ID (optional) |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Search Console HTML-tag verification value (optional) |

After changing env vars, redeploy (Deployments → Redeploy).

## Deploy steps
1. **GitHub:** create repo `pak-tools`, upload/push all files in this folder
   (package.json must be at repo root).
2. **Vercel:** Add New → Project → import `pak-tools` → Framework: Next.js →
   Root Directory `./` → add env vars above → Deploy.
3. **Domain:** live free address is the Vercel domain added in Vercel project →
   Settings → Domains (target: `toolyaar-pk.vercel.app`). If a paid domain is bought
   later, add it there, add the DNS records Vercel shows at the registrar, set
   `NEXT_PUBLIC_SITE_URL` to the domain and redeploy.
4. **Google Search Console:** search.google.com/search-console → Add property (domain) →
   verify (DNS TXT, or HTML tag → put value in `NEXT_PUBLIC_GSC_VERIFICATION` + redeploy) →
   Sitemaps → submit `sitemap.xml`. Then URL Inspection → Request indexing for each tool page.
5. **Google Analytics (optional):** analytics.google.com → create GA4 property →
   copy Measurement ID `G-...` into `NEXT_PUBLIC_GA_ID`, redeploy.
6. **Google AdSense:** adsense.google.com → add site → wait for approval (needs live
   site, privacy policy — included — and some original content/traffic). After approval:
   put publisher ID in `NEXT_PUBLIC_ADSENSE_ID`, replace `public/ads.txt` with the line
   AdSense gives you, redeploy. Ad slots then appear automatically.
7. **Errors:** if anything breaks, check Vercel → Deployments → build logs. Fix, push to
   GitHub, Vercel redeploys automatically.

## Local development
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build check
```

## Adding a new tool later
1. Create `app/<tool-slug>/page.tsx` (+ client component if interactive).
2. Add it to `TOOLS` in `lib/site.ts` (home grid, nav, footer, sitemap update automatically).
3. Give it SEO metadata with English + Roman Urdu search phrases, FAQ, Dukaan Bill banner.
