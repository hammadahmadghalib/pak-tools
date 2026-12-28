import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36";
const MAX_BYTES = 150 * 1024 * 1024; // 150 MB safety cap

// Streams a public Instagram CDN video back as a real file download.
// Only Instagram/Facebook CDN hosts are allowed — this is not an open proxy.
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("u") || "";
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return NextResponse.json({ error: "Ghalat link." }, { status: 400 });
  }
  const host = u.hostname.toLowerCase();
  const allowed =
    u.protocol === "https:" &&
    (host.endsWith(".cdninstagram.com") || host.endsWith(".fbcdn.net"));
  if (!allowed) {
    return NextResponse.json({ error: "Yeh link allowed nahi hai." }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(u.toString(), {
      headers: { "User-Agent": UA, Referer: "https://www.instagram.com/" },
      signal: AbortSignal.timeout(60000),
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
    (req.nextUrl.searchParams.get("name") || "instagram-video")
      .replace(/[^A-Za-z0-9_-]/g, "")
      .slice(0, 60) || "instagram-video";

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "video/mp4",
      ...(len ? { "Content-Length": len } : {}),
      "Content-Disposition": `attachment; filename="${name}.mp4"`,
      "Cache-Control": "private, no-store",
    },
  });
}
