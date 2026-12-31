import { NextRequest, NextResponse } from "next/server";

// Proxy for the AI background-removal model files.
//
// Why: the model chunks live on staticimgly.com, which can be slow or
// unreachable on some Pakistani mobile networks — Hamad's phone failed to
// download the model from there. Serving the same files from our own domain
// (hisabyaar.vercel.app) removes that third-party dependency. Files are
// immutable (content-hash names), so they cache hard at the edge and in the
// visitor's browser: the model downloads once, then works from cache.
//
// Only two shapes are allowed through: resources.json and 64-char hex chunk
// names. Anything else is rejected — this is not an open proxy.

const UPSTREAM =
  "https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const name = path.join("/");

  const isResources = name === "resources.json";
  const isChunk = /^[a-f0-9]{64}$/.test(name);
  if (!isResources && !isChunk) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(UPSTREAM + name, {
      // Model files never change; let Next/Vercel cache the upstream fetch.
      next: { revalidate: 60 * 60 * 24 * 30 },
      // Upstream atak jaye to client ka chunk fetch hamesha ke liye latka
      // rehta tha aur browser-side auto-retry kabhi trigger nahi hota tha.
      // 30s mein 4 MB chunk na aaye to fail karo — client dobara try karega
      // aur cache walay chunks foran wapas milenge.
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    return NextResponse.json(
      { error: "Model file abhi nahi mil saki, dobara try karein." },
      { status: 502 }
    );
  }
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { error: "Model file abhi nahi mil saki, dobara try karein." },
      { status: 502 }
    );
  }

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": isResources
        ? "application/json"
        : "application/octet-stream",
      // Chunks are immutable content-hash files: cache a year in browser
      // + edge. resources.json is the index pointing at them — if it were
      // also cached for a year, a future model/library version bump would
      // leave returning visitors with a stale index, so it gets one day
      // plus stale-while-revalidate (still instant on repeat visits).
      "Cache-Control": isResources
        ? "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800"
        : "public, max-age=31536000, s-maxage=31536000, immutable",
      // Content-Length upstream se forward NAHI karte: fetch() gzip body
      // ko decompress kar deta hai, to upstream ki (compressed) length
      // asal body se choti ho sakti hai — ghalat length browser ko chunk
      // truncate/hang kar deti. Platform khud sahi length/chunking lagata hai.
    },
  });
}
