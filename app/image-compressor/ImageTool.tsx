"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Result = { url: string; size: number; width: number; height: number; name: string };

function kb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string>("");
  const [quality, setQuality] = useState(70);
  const [maxWidth, setMaxWidth] = useState("1600");
  const [format, setFormat] = useState<"image/jpeg" | "image/webp" | "image/png">("image/jpeg");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (result) URL.revokeObjectURL(result.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (f: File | undefined) => {
    setError("");
    setResult(null);
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Sirf image file select karein (JPG, PNG, WebP).");
      return;
    }
    if (f.size > 30 * 1024 * 1024) {
      setError("Photo 30 MB se bari hai, choti photo select karein.");
      return;
    }
    setFile(f);
    setOriginalUrl(URL.createObjectURL(f));
  };

  const compress = useCallback(async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      // Respect phone-photo EXIF orientation so portrait photos do not come
      // out sideways; fall back to plain decode where the option is unsupported.
      let bitmap: ImageBitmap;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      } catch {
        bitmap = await createImageBitmap(file);
      }
      const limit = parseInt(maxWidth, 10);
      const scale = isFinite(limit) && limit > 0 && bitmap.width > limit ? limit / bitmap.width : 1;
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas supported nahi hai.");
      if (format === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === "image/png" ? undefined : quality / 100)
      );
      if (!blob) throw new Error("Compress nahi ho saka, doosra format try karein.");
      // Some browsers silently return PNG when WebP encode is unsupported,
      // so name the file after the blob's real type, not the requested one.
      const ext =
        blob.type === "image/jpeg" ? "jpg" : blob.type === "image/webp" ? "webp" : "png";
      const base = file.name.replace(/\.[^.]+$/, "") || "photo";
      setResult({
        url: URL.createObjectURL(blob),
        size: blob.size,
        width,
        height,
        name: `${base}-compressed.${ext}`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Compress karne mein masla aaya.");
    } finally {
      setBusy(false);
    }
  }, [file, format, maxWidth, quality]);

  const saved = file && result ? Math.max(0, Math.round((1 - result.size / file.size) * 100)) : 0;

  return (
    <div className="card">
      <div
        className={`drop-zone${drag ? " drag" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Photo select karein"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
      >
        <div style={{ fontSize: "2.2rem" }} aria-hidden>🖼️</div>
        <strong>Photo yahan drag karein ya click karke select karein</strong>
        <p className="hint">JPG, PNG, WebP — photo aap ke browser mein rehti hai, server par upload nahi hoti.</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {error ? <p className="error-text">{error}</p> : null}

      {file ? (
        <>
          <p>
            <strong>{file.name}</strong> — {kb(file.size)}
          </p>
          {originalUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={originalUrl} alt="Original photo preview" className="preview-img" style={{ maxHeight: 260 }} />
          ) : null}
          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="field">
              <label htmlFor="quality">Quality: {quality}%</label>
              <input
                id="quality"
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(parseInt(e.target.value, 10))}
                disabled={format === "image/png"}
              />
              <p className="hint">Kam quality = chota size. 60–80% aam tor par best hai.</p>
            </div>
            <div className="field">
              <label htmlFor="maxw">Max width (pixels)</label>
              <select id="maxw" value={maxWidth} onChange={(e) => setMaxWidth(e.target.value)}>
                <option value="800">800 px (WhatsApp / form)</option>
                <option value="1200">1200 px</option>
                <option value="1600">1600 px (recommended)</option>
                <option value="2400">2400 px</option>
                <option value="0">Original size (resize nahi)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="fmt">Output format</label>
              <select id="fmt" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                <option value="image/jpeg">JPG (sab se chota size)</option>
                <option value="image/webp">WebP (website ke liye best)</option>
                <option value="image/png">PNG (quality full, size bara)</option>
              </select>
            </div>
          </div>
          <p>
            <button type="button" className="btn" onClick={compress} disabled={busy}>
              {busy ? "Compress ho raha hai…" : "Photo Compress Karein"}
            </button>
          </p>
        </>
      ) : null}

      {result && file ? (
        <div className="result" aria-live="polite">
          <div>Compressed photo tayyar hai</div>
          <div className="big">{kb(result.size)} <span style={{ fontSize: "1rem" }}>({saved}% size kam)</span></div>
          <p>{result.width} × {result.height} px — pehle {kb(file.size)} thi.</p>
          {result.size >= file.size ? (
            <p className="hint">
              ⚠️ Yeh photo pehle hi choti/optimized hai, is liye size kam nahi hua.
              Quality slider kam karke ya max width chota karke dobara try karein.
            </p>
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.url} alt="Compressed photo preview" className="preview-img" style={{ maxHeight: 260 }} />
          <p>
            <a className="btn" href={result.url} download={result.name}>
              ⬇️ Compressed Photo Download Karein
            </a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
