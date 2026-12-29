// Shared helpers for the TikTok downloader API routes.
// Public videos only — no login, no password, no private content.

export const TIKTOK_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36";

const HEADERS: Record<string, string> = {
  "User-Agent": TIKTOK_UA,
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
export function tiktokRateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > 12;
}

export function parseTikTokUrl(input: string): string | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase();
  const allowed = [
    "tiktok.com",
    "www.tiktok.com",
    "m.tiktok.com",
    "vm.tiktok.com",
    "vt.tiktok.com",
  ];
  if (!allowed.includes(host)) return null;
  const parts = u.pathname.split("/").filter(Boolean);
  const isVideoPath =
    (parts.length >= 3 && parts[0].startsWith("@") && parts[1] === "video" && /^\d+$/.test(parts[2])) ||
    (parts.length >= 2 && parts[0] === "video" && /^\d+$/.test(parts[1])) ||
    (parts.length >= 2 && parts[0] === "v" && /^\d+$/.test(parts[1]));
  const isShortLink =
    (host === "vm.tiktok.com" || host === "vt.tiktok.com") && parts.length >= 1;
  if (!isVideoPath && !isShortLink) return null;
  return u.toString();
}

export type TikTokVideoOption = {
  label: string;
  width: number;
  height: number;
  size: number | null;
  url: string;
};

export type TikTokResult = {
  id: string;
  title: string | null;
  author: string | null;
  thumbnail: string | null;
  duration: number | null;
  canonicalUrl: string;
  cookie: string;
  options: TikTokVideoOption[];
};

function isTikTokCdn(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    return (
      u.protocol === "https:" &&
      (host.endsWith(".tiktok.com") ||
        host.endsWith(".tiktokcdn.com") ||
        host.endsWith(".tiktokcdn-us.com") ||
        host.endsWith(".tiktokcdn-eu.com") ||
        host.endsWith(".muscdn.com") ||
        host.endsWith(".byteoversea.com") ||
        host.endsWith(".ibyteimg.com"))
    );
  } catch {
    return false;
  }
}

// Fetches the public video page and extracts watermark-free play URLs.
// The session cookie from this fetch is required by TikTok's CDN, so the
// download proxy re-runs this and streams with the same cookie.
export async function fetchTikTokVideo(inputUrl: string): Promise<TikTokResult> {
  const res = await fetch(inputUrl, {
    headers: HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`tiktok_status_${res.status}`);
  const setCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [res.headers.get("set-cookie") || ""];
  const cookie = setCookies
    .map((c) => c.split(";")[0])
    .filter(Boolean)
    .join("; ");
  const html = await res.text();

  const match = html.match(
    /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application\/json">([\s\S]*?)<\/script>/
  );
  if (!match) throw new Error("tiktok_no_data");
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(match[1]);
  } catch {
    throw new Error("tiktok_no_data");
  }
  const scope = (data["__DEFAULT_SCOPE__"] || {}) as Record<string, unknown>;
  const detail = scope["webapp.video-detail"] as
    | { statusCode?: number; itemInfo?: { itemStruct?: Record<string, unknown> } }
    | undefined;
  const item = detail?.itemInfo?.itemStruct;
  if (!item || (detail?.statusCode ?? 0) !== 0) throw new Error("tiktok_not_found");
  if ((item as { imagePost?: unknown }).imagePost) throw new Error("tiktok_photo_post");

  const video = (item.video || {}) as Record<string, unknown>;
  const options: TikTokVideoOption[] = [];
  const seen = new Set<string>();

  const bitrates = Array.isArray(video.bitrateInfo) ? video.bitrateInfo : [];
  const sorted = [...bitrates].sort((a, b) => {
    const pa = (a as { PlayAddr?: { Width?: number; Height?: number } }).PlayAddr;
    const pb = (b as { PlayAddr?: { Width?: number; Height?: number } }).PlayAddr;
    return (pb?.Width || 0) * (pb?.Height || 0) - (pa?.Width || 0) * (pa?.Height || 0);
  });
  for (const entry of sorted) {
    const play = (entry as { PlayAddr?: Record<string, unknown> }).PlayAddr;
    const url = Array.isArray(play?.UrlList) ? String(play.UrlList[0] || "") : "";
    if (!url || !isTikTokCdn(url)) continue;
    const key = url.split("?")[0];
    if (seen.has(key)) continue;
    seen.add(key);
    const width = Number(play?.Width || video.width || 0);
    const height = Number(play?.Height || video.height || 0);
    options.push({
      label: Math.min(width, height) >= 720 ? "HD" : "SD",
      width,
      height,
      size: play?.DataSize ? parseInt(String(play.DataSize), 10) : null,
      url,
    });
    if (options.length >= 3) break;
  }

  // Fallback: the plain playAddr (watermark-free). downloadAddr is the
  // watermarked version, so it is deliberately never used.
  if (options.length === 0 && typeof video.playAddr === "string" && isTikTokCdn(video.playAddr)) {
    options.push({
      label: "Video",
      width: Number(video.width || 0),
      height: Number(video.height || 0),
      size: video.size ? Number(video.size) : null,
      url: video.playAddr,
    });
  }
  if (options.length === 0) throw new Error("tiktok_no_video");

  const author = (item.author || {}) as { uniqueId?: string };
  return {
    id: String(item.id || video.id || ""),
    title: typeof item.desc === "string" ? item.desc.slice(0, 160) : null,
    author: author.uniqueId ? `@${author.uniqueId}` : null,
    thumbnail:
      typeof video.cover === "string"
        ? video.cover
        : typeof video.originCover === "string"
          ? video.originCover
          : null,
    duration: video.duration ? Number(video.duration) : null,
    canonicalUrl: res.url,
    cookie,
    options,
  };
}
