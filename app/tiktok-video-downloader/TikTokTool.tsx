"use client";

import { useState } from "react";

type Video = {
  index: number;
  label: string;
  width: number;
  height: number;
  size: number | null;
};
type Result = {
  id: string;
  title: string | null;
  author: string | null;
  thumbnail: string | null;
  duration: number | null;
  src: string;
  videos: Video[];
};

function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TikTokTool() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!url.trim()) {
      setError("Pehle TikTok video ka link paste karein.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tiktok-download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Kuch ghalat ho gaya, dobara try karein.");
        return;
      }
      setResult(data as Result);
    } catch {
      setError("Internet/server ka masla lag raha hai. Dobara try karein.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="tiktok-url">TikTok video ka link paste karein</label>
          <input
            id="tiktok-url"
            type="url"
            inputMode="url"
            placeholder="https://www.tiktok.com/@username/video/1234567890"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoComplete="off"
          />
          <p className="hint">
            Sirf <strong>public</strong> videos. Login ya password kabhi nahi manga
            jayega — agar koi site mange to woh fake hai. Short link
            (vm.tiktok.com) bhi chalta hai.
          </p>
        </div>
        <button className="btn" type="submit" disabled={loading} style={{ width: "100%" }}>
          {loading ? "Video dhoond rahe hain…" : "⬇️ Bina Watermark Download Karein"}
        </button>
      </form>

      {error ? (
        <p className="error-text" role="alert" style={{ marginTop: 14 }}>
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="result" aria-live="polite">
          {result.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={result.thumbnail}
              alt="TikTok video thumbnail"
              className="preview-img"
              style={{ maxWidth: 220, display: "block", marginBottom: 12, borderRadius: 10 }}
            />
          ) : null}
          {result.author || result.title ? (
            <p style={{ marginTop: 0 }}>
              {result.author ? <strong>{result.author}</strong> : null}
              {result.author && result.title ? " — " : ""}
              {result.title}
            </p>
          ) : null}
          <p>
            <strong>Video mil gayi!</strong> Bina watermark, HD quality jahan available
            ho. Neeche walay button se download karein:
          </p>
          {result.videos.map((v) => (
            <p key={v.index} style={{ margin: "10px 0" }}>
              <a
                className="btn btn-yellow"
                href={`/api/tiktok-download/file?src=${encodeURIComponent(result.src)}&i=${v.index}&name=hisabyaar-tiktok-${result.id || "video"}${result.videos.length > 1 ? `-${v.index + 1}` : ""}`}
              >
                ⬇️ Download {v.label}
                {v.width && v.height ? ` ${v.width}×${v.height}` : ""}
                {v.size ? ` (${formatSize(v.size)})` : ""}
              </a>
            </p>
          ))}
          <p className="hint">
            Download link kuch dair ke liye hota hai — agar expire ho jaye to yehi
            TikTok link dobara paste karke naya link bana lein.
          </p>
        </div>
      ) : null}
    </div>
  );
}
