"use client";

import { useState } from "react";

type Video = { url: string; size: number | null };
type Result = {
  code: string;
  title: string | null;
  thumbnail: string | null;
  videos: Video[];
};

function formatSize(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function InstaTool() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!url.trim()) {
      setError("Pehle Instagram Reel ya video ka link paste karein.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/instagram-download", {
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
          <label htmlFor="insta-url">Instagram Reel / video ka link paste karein</label>
          <input
            id="insta-url"
            type="url"
            inputMode="url"
            placeholder="https://www.instagram.com/reel/XXXX/"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoComplete="off"
          />
          <p className="hint">
            Sirf <strong>public</strong> posts/Reels. Login ya password kabhi nahi manga
            jayega — agar koi site mange to woh fake hai.
          </p>
        </div>
        <button className="btn" type="submit" disabled={loading} style={{ width: "100%" }}>
          {loading ? "Video dhoond rahe hain…" : "⬇️ HD Video Download Karein"}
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
              alt="Instagram video thumbnail"
              className="preview-img"
              style={{ maxWidth: 260, display: "block", marginBottom: 12 }}
            />
          ) : null}
          {result.title ? <p style={{ marginTop: 0 }}>{result.title}</p> : null}
          <p>
            <strong>Video mil gayi!</strong> HD quality, bina watermark. Neeche walay
            button se download karein:
          </p>
          {result.videos.map((v, i) => (
            <p key={v.url} style={{ margin: "10px 0" }}>
              <a
                className="btn btn-yellow"
                href={`/api/instagram-download/file?u=${encodeURIComponent(v.url)}&name=hisabyaar-instagram-${result.code}${result.videos.length > 1 ? `-${i + 1}` : ""}`}
              >
                ⬇️ Download Video{result.videos.length > 1 ? ` ${i + 1}` : ""}
                {v.size ? ` (${formatSize(v.size)})` : ""}
              </a>
            </p>
          ))}
          <p className="hint">
            Download link kuch dair ke liye hota hai — agar expire ho jaye to yehi Reel
            link dobara paste karke naya link bana lein.
          </p>
        </div>
      ) : null}
    </div>
  );
}
