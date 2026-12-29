import { NextRequest, NextResponse } from "next/server";
import { fetchTikTokVideo, parseTikTokUrl, tiktokRateLimited } from "@/lib/tiktok";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tiktokRateLimited(ip)) {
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
  const valid = parseTikTokUrl(url);
  if (!valid) {
    return NextResponse.json(
      {
        error:
          "Yeh sahi TikTok link nahi lag raha. Kisi public TikTok video ka link paste karein, maslan https://www.tiktok.com/@username/video/1234567890 ya vm.tiktok.com wala short link.",
      },
      { status: 400 }
    );
  }

  try {
    const result = await fetchTikTokVideo(valid);
    return NextResponse.json({
      id: result.id,
      title: result.title,
      author: result.author,
      thumbnail: result.thumbnail,
      duration: result.duration,
      src: result.canonicalUrl,
      videos: result.options.map((o, i) => ({
        index: i,
        label: o.label,
        width: o.width,
        height: o.height,
        size: o.size,
      })),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "tiktok_photo_post") {
      return NextResponse.json(
        { error: "Yeh TikTok photo post hai, video nahi. Kisi video ka link paste karein." },
        { status: 404 }
      );
    }
    if (msg === "tiktok_not_found" || msg === "tiktok_no_video" || msg === "tiktok_no_data") {
      return NextResponse.json(
        {
          error:
            "Is link se video nahi mili. Yeh private account ki video ho sakti hai, delete ho chuki ho sakti hai, ya TikTok ne block kiya hai. Sirf public video ka link try karein.",
        },
        { status: 404 }
      );
    }
    return NextResponse.json(
      {
        error:
          "TikTok ne abhi jawab nahi diya (kabhi kabhi woh block kar deta hai). Thori dair baad dobara try karein.",
      },
      { status: 502 }
    );
  }
}
