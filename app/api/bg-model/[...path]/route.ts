import { NextRequest, NextResponse } from "next/server";

// Proxy for the AI background-removal model files.
//
// Why: the model chunks live on staticimgly.com, which can be slow or
// unreachable on some Pakistani mobile networks — Hamad's phone failed to
// download the model from there. Serving the same files from our own domain
// (pak-tools.vercel.app) removes that third-party dependency. Files are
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
      // Immutable content-hash files: cache for a year in browser + edge.
      "Cache-Control":
        "public, max-age=31536000, s-maxage=31536000, immutable",
      ...(upstream.headers.get("content-length")
        ? { "Content-Length": upstream.headers.get("content-length")! }
        : {}),
    },
  });
}
