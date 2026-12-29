import { NextRequest, NextResponse } from "next/server";
import {
  fetchTikTokVideo,
  parseTikTokUrl,
  tiktokRateLimited,
  TIKTOK_UA,
} from "@/lib/tiktok";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 200 * 1024 * 1024; // 200 MB safety cap

// Streams a public TikTok video (watermark-free play version) as a download.
// The client passes the original TikTok page link, never a raw CDN URL, so
// this cannot be used as an open proxy. Extraction is re-run here because
// TikTok's CDN requires the session cookie from the page fetch.
export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tiktokRateLimited(ip)) {
    return NextResponse.json(
      { error: "Bohat zyada requests ho gayi hain. Ek minute ruk kar dobara try karein." },
      { status: 429 }
    );
  }

  const src = parseTikTokUrl(req.nextUrl.searchParams.get("src") || "");
  if (!src) {
    return NextResponse.json({ error: "Ghalat link." }, { status: 400 });
  }
  const index = Math.max(0, parseInt(req.nextUrl.searchParams.get("i") || "0", 10) || 0);

  let result;
  try {
    result = await fetchTikTokVideo(src);
  } catch {
    return NextResponse.json(
      { error: "Video nahi mil saki. Wapas ja kar link dobara paste karein." },
      { status: 502 }
    );
  }
  const option = result.options[Math.min(index, result.options.length - 1)];
  if (option.size && option.size > MAX_BYTES) {
    return NextResponse.json({ error: "Video bohat bari hai." }, { status: 413 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(option.url, {
      headers: {
        "User-Agent": TIKTOK_UA,
        Referer: "https://www.tiktok.com/",
        ...(result.cookie ? { Cookie: result.cookie } : {}),
      },
      signal: AbortSignal.timeout(120000),
    });
  } catch {
    return NextResponse.json(
      { error: "Video download nahi ho saki, dobara try karein." },
      { status: 502 }
    );
  }
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { error: "Video ka link expire ho gaya hai. Wapas ja kar dobara link banayein." },
      { status: 502 }
    );
  }
  const len = upstream.headers.get("content-length");
  if (len && parseInt(len, 10) > MAX_BYTES) {
    return NextResponse.json({ error: "Video bohat bari hai." }, { status: 413 });
  }

  const name =
    (req.nextUrl.searchParams.get("name") || "tiktok-video")
      .replace(/[^A-Za-z0-9_-]/g, "")
      .slice(0, 60) || "tiktok-video";

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "video/mp4",
      ...(len ? { "Content-Length": len } : {}),
      "Content-Disposition": `attachment; filename="${name}.mp4"`,
      "Cache-Control": "private, no-store",
    },
  });
}
