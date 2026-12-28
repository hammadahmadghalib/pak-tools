import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public Instagram posts/Reels only. No login, no password, no private content.
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36";
const HEADERS: Record<string, string> = {
  "User-Agent": UA,
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
  "sec-ch-ua": '"Chromium";v="155", "Google Chrome";v="155", "Not(A:Brand";v="99"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
};

// Simple in-memory rate limit: 12 requests/minute/IP (per server instance).
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 12;
}

function parseShortcode(input: string): string | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (host !== "instagram.com" && host !== "www.instagram.com" && host !== "m.instagram.com") {
    return null;
  }
  const parts = u.pathname.split("/").filter(Boolean);
  // /p/CODE, /reel/CODE, /reels/CODE, /tv/CODE, /username/reel/CODE
  for (let i = 0; i < parts.length - 1; i++) {
    if (["p", "reel", "reels", "tv"].includes(parts[i].toLowerCase())) {
      const code = parts[i + 1];
      if (/^[A-Za-z0-9_-]{5,30}$/.test(code)) return code;
    }
  }
  return null;
}

function unescapeJsonUrl(s: string): string {
  return s
    .replace(/\\\//g, "/")
    .replace(/\\u0026/g, "&")
    .replace(/&amp;/g, "&");
}

async function fetchPage(code: string): Promise<string> {
  // Warm-up request to collect anonymous cookies, like a normal browser visit.
  let cookie = "";
  try {
    const home = await fetch("https://www.instagram.com/", {
      headers: HEADERS,
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    const setCookies =
      typeof home.headers.getSetCookie === "function"
        ? home.headers.getSetCookie()
        : [home.headers.get("set-cookie") || ""];
    cookie = setCookies
      .map((c) => c.split(";")[0])
      .filter(Boolean)
      .join("; ");
    await home.text().catch(() => "");
  } catch {
    // continue without cookies
  }
  const res = await fetch(`https://www.instagram.com/p/${code}`, {
    headers: cookie ? { ...HEADERS, Cookie: cookie } : HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`instagram_status_${res.status}`);
  return res.text();
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Bohat zyada requests ho gayi hain. Ek minute ruk kar dobara try karein." },
      { status: 429 }
    );
  }

  let url = "";
  try {
    const body = await req.json();
    url = String(body?.url || "");
  } catch {
    // fall through to validation error
  }
  const code = parseShortcode(url);
  if (!code) {
    return NextResponse.json(
      {
        error:
          "Yeh sahi Instagram link nahi lag raha. Kisi public Reel ya video post ka link paste karein, maslan https://www.instagram.com/reel/XXXX/",
      },
      { status: 400 }
    );
  }

  let html: string;
  try {
    html = await fetchPage(code);
  } catch {
    return NextResponse.json(
      {
        error:
          "Instagram ne abhi jawab nahi diya (kabhi kabhi woh block kar deta hai). Thori dair baad dobara try karein.",
      },
      { status: 502 }
    );
  }

  // Collect every video_versions entry (carousel posts can have several videos).
  const found = new Map<string, { url: string; type: string }>();
  const re = /"video_versions":(\[.*?\])\s*[,}]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      const versions = JSON.parse(m[1]) as Array<{ type?: string | number; url?: string }>;
      for (const v of versions) {
        if (v?.url && /^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(v.url)) {
          const clean = unescapeJsonUrl(v.url);
          // Same file is often listed under several type codes; dedupe by path.
          const key = clean.split("?")[0];
          if (!found.has(key)) found.set(key, { url: clean, type: String(v.type ?? "") });
        }
      }
    } catch {
      // ignore malformed chunk
    }
  }

  if (found.size === 0) {
    return NextResponse.json(
      {
        error:
          "Is link se video nahi mili. Yeh private account ki post ho sakti hai, sirf photo ho sakti hai, ya Instagram ne block kiya hai. Sirf public Reel/video ka link try karein.",
      },
      { status: 404 }
    );
  }

  const thumbMatch = html.match(/property="og:image" content="([^"]+)"/);
  const thumbnail = thumbMatch ? unescapeJsonUrl(thumbMatch[1]) : null;
  const titleMatch = html.match(/property="og:title" content="([^"]+)"/);
  const title = titleMatch
    ? titleMatch[1]
        .replace(/&quot;/g, '"')
        .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
        .replace(/&amp;/g, "&")
        .split("\n")[0]
        .slice(0, 140)
    : null;

  const videos = await Promise.all(
    [...found.values()].slice(0, 10).map(async (v) => {
      let size: number | null = null;
      try {
        const head = await fetch(v.url, {
          method: "HEAD",
          headers: { "User-Agent": UA },
          signal: AbortSignal.timeout(8000),
        });
        const len = head.headers.get("content-length");
        if (len) size = parseInt(len, 10);
      } catch {
        // size is optional
      }
      return { url: v.url, size };
    })
  );

  return NextResponse.json({ code, title, thumbnail, videos });
}
