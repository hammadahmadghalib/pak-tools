"use client";

import { useEffect, useRef, useState } from "react";

// AI background removal runs 100% in the visitor's browser (ONNX/WASM model
// loaded from CDN on first use). The photo is never uploaded to any server.
const LIB_URL =
  "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm";

type BgChoice = "transparent" | "white" | "blue" | "red" | "custom";

const BG_COLORS: Record<Exclude<BgChoice, "transparent" | "custom">, string> = {
  white: "#ffffff",
  blue: "#2b6cb0",
  red: "#c53030",
};

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function BgTool() {
  const [originalUrl, setOriginalUrl] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [resultSize, setResultSize] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [bg, setBg] = useState<BgChoice>("transparent");
  const [customColor, setCustomColor] = useState("#0a6b3a");
  const [dragOver, setDragOver] = useState(false);
  const resultBlobRef = useRef<Blob | null>(null);
  const lastFileRef = useRef<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function processFile(file: File) {
    setError("");
    setResultUrl("");
    resultBlobRef.current = null;
    if (!file.type.startsWith("image/")) {
      setError("Yeh photo nahi lag rahi. JPG, PNG ya WebP photo select karein.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("Photo bohat bari hai (20 MB se zyada). Pehle image compressor se size kam kar lein.");
      return;
    }
    lastFileRef.current = file;
    setFileName(file.name.replace(/\.[^.]+$/, "") || "photo");
    const url = URL.createObjectURL(file);
    setOriginalUrl(url);
    setProcessing(true);
    setProgressPct(null);
    setProgressText(
      "AI model tayyar ho raha hai… Pehli dafa model download hota hai, is mein kuch waqt lag sakta hai. Photo aap ke mobile/PC se bahar nahi jati."
    );
    try {
      const bmp = await createImageBitmap(file).catch(() => null);
      if (bmp) setDims({ w: bmp.width, h: bmp.height });

      // Dynamic CDN import (kept out of the bundle; loaded only on this page).
      // NOTE: the jsDelivr +esm bundle has NO default export — the function
      // is the named export `removeBackground`. (Using mod.default was the
      // bug that made every attempt fail.)
      const importModule = new Function("u", "return import(u)") as (
        u: string
      ) => Promise<{
        removeBackground?: (img: Blob, config: unknown) => Promise<Blob>;
        default?: (img: Blob, config: unknown) => Promise<Blob>;
      }>;
      let mod;
      try {
        mod = await importModule(LIB_URL);
      } catch {
        throw new Error("LIB_LOAD");
      }
      const removeBackground = mod.removeBackground || mod.default;
      if (!removeBackground) throw new Error("LIB_LOAD");

      // Model files are served from OUR OWN domain via /api/bg-model/
      // (proxy to imgly's CDN with hard caching). Direct staticimgly.com
      // downloads failed on real Pakistani mobile networks.
      // Model: isnet_quint8 (~42 MB) instead of isnet_fp16 (~84 MB) —
      // half the first download, quality verified on a real photo.
      const config = {
        publicPath: `${window.location.origin}/api/bg-model/`,
        model: "isnet_quint8",
        // Main thread: worker-blob loading fails on some mobile browsers.
        proxyToWorker: false,
        output: { format: "image/png", quality: 1, type: "foreground" },
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(100, Math.round((current / total) * 100));
            setProgressPct(pct);
            setProgressText(
              key.includes("fetch") || key.includes("download")
                ? `AI model download ho raha hai… ${pct}% (sirf pehli dafa, phir cache ho jata hai)`
                : `Background remove ho raha hai… ${pct}%`
            );
          }
        },
      };
      // Auto-retry: a dropped chunk on a slow connection should not kill
      // the whole attempt. Already-downloaded chunks come from cache.
      let blob: Blob | null = null;
      let lastErr: unknown = null;
      for (let attempt = 1; attempt <= 3 && !blob; attempt++) {
        try {
          if (attempt > 1) {
            setProgressText(
              `Download ruk gaya tha, dobara koshish ho rahi hai (${attempt}/3)…`
            );
            await new Promise((r) => setTimeout(r, 1500 * attempt));
          }
          blob = await removeBackground(file, config);
        } catch (err) {
          lastErr = err;
        }
      }
      if (!blob) throw lastErr instanceof Error ? lastErr : new Error("fetch");
      resultBlobRef.current = blob;
      setResultSize(blob.size);
      setResultUrl(URL.createObjectURL(blob));
      setProgressText("");
      setProgressPct(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setError(
        msg === "LIB_LOAD"
          ? "AI tool load nahi ho saka — internet connection check karke Dobara Try dabayein. Pehli dafa AI model download hota hai, slow internet par 1-2 minute lag sakte hain."
          : /fetch|network|load|wasm|resource|publicPath/i.test(msg)
            ? "AI model download nahi ho saka — internet check karke Dobara Try dabayein. Model sirf pehli dafa download hota hai, phir cache ho jata hai."
            : "Is photo par background remove nahi ho saka. Saaf, roshan photo try karein jismein shakhs/cheez wazeh nazar aaye, ya Dobara Try dabayein."
      );
      setProgressText("");
      setProgressPct(null);
    } finally {
      setProcessing(false);
    }
  }

  async function download() {
    const blob = resultBlobRef.current;
    if (!blob) return;
    let out: Blob = blob;
    let suffix = "transparent";
    if (bg !== "transparent") {
      const color = bg === "custom" ? customColor : BG_COLORS[bg];
      suffix = bg;
      const img = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      out = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("canvas"))),
          "image/png"
        )
      );
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(out);
    a.download = `hisabyaar-${fileName}-background-removed-${suffix}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const previewBg =
    bg === "transparent"
      ? undefined
      : bg === "custom"
        ? customColor
        : BG_COLORS[bg];

  return (
    <div className="card">
      <div
        className="field"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) processFile(f);
        }}
        style={{
          border: `2px dashed ${dragOver ? "var(--green)" : "var(--border)"}`,
          borderRadius: 14,
          padding: 18,
          textAlign: "center",
          background: dragOver ? "var(--green-light)" : undefined,
        }}
      >
        <p style={{ margin: "0 0 10px", fontWeight: 700 }}>
          Photo yahan drag karein, ya select karein
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f);
            e.target.value = "";
          }}
        />
        <button
          className="btn"
          type="button"
          disabled={processing}
          onClick={() => fileInputRef.current?.click()}
        >
          {processing ? "Processing ho rahi hai…" : "📷 Photo Select Karein"}
        </button>
        <p className="hint">
          Photo server par <strong>upload nahi hoti</strong> — AI aap ke browser mein
          chalta hai. Pehli dafa AI model download hoga (kuch MB), phir cache ho
          jayega. HD quality, bilkul free, koi watermark nahi.
        </p>
      </div>

      {processing ? (
        <div className="result" aria-live="polite">
          <p style={{ margin: 0 }}>{progressText}</p>
          {progressPct !== null ? (
            <div
              style={{
                height: 10,
                background: "var(--green-light)",
                borderRadius: 999,
                marginTop: 10,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progressPct}%`,
                  background: "var(--green)",
                  transition: "width .3s",
                }}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <div style={{ marginTop: 14 }}>
          <p className="error-text" role="alert">
            {error}
          </p>
          {lastFileRef.current && !processing ? (
            <button
              className="btn btn-small"
              type="button"
              onClick={() =>
                lastFileRef.current && processFile(lastFileRef.current)
              }
            >
              🔄 Dobara Try Karein
            </button>
          ) : null}
        </div>
      ) : null}

      {originalUrl && !resultUrl && !processing ? (
        <p className="hint">Photo select ho gayi hai.</p>
      ) : null}

      {resultUrl ? (
        <div className="result" aria-live="polite">
          <p style={{ marginTop: 0 }}>
            <strong>Background remove ho gaya!</strong>{" "}
            {dims ? `${dims.w}×${dims.h}px HD PNG` : "HD PNG"} •{" "}
            {formatSize(resultSize)}
          </p>
          <div className="grid-2">
            <figure style={{ margin: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={originalUrl}
                alt="Asal photo background ke saath"
                className="preview-img"
                style={{ width: "100%", borderRadius: 10 }}
              />
              <figcaption className="hint">Pehle (asal photo)</figcaption>
            </figure>
            <figure style={{ margin: 0 }}>
              <div
                style={{
                  borderRadius: 10,
                  backgroundColor: previewBg,
                  backgroundImage:
                    bg === "transparent"
                      ? "repeating-conic-gradient(#d9d9d9 0% 25%, #ffffff 0% 50%)"
                      : undefined,
                  backgroundSize: "20px 20px",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl}
                  alt="Background remove ki hui transparent photo"
                  className="preview-img"
                  style={{ width: "100%", display: "block", borderRadius: 10 }}
                />
              </div>
              <figcaption className="hint">
                Baad mein ({bg === "transparent" ? "transparent" : bg} background)
              </figcaption>
            </figure>
          </div>

          <div className="field" style={{ marginTop: 14 }}>
            <label>Download ke liye background chunein</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {(
                [
                  ["transparent", "Transparent"],
                  ["white", "White"],
                  ["blue", "Blue"],
                  ["red", "Red"],
                  ["custom", "Apna rang"],
                ] as [BgChoice, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={bg === value ? "btn btn-small" : "btn btn-outline btn-small"}
                  onClick={() => setBg(value)}
                >
                  {label}
                </button>
              ))}
              {bg === "custom" ? (
                <input
                  type="color"
                  value={customColor}
                  onChange={(e) => setCustomColor(e.target.value)}
                  aria-label="Apna background rang chunein"
                  style={{ width: 48, height: 36, padding: 2 }}
                />
              ) : null}
            </div>
          </div>

          <button className="btn btn-yellow" type="button" onClick={download} style={{ width: "100%" }}>
            ⬇️ HD PNG Download Karein ({formatSize(resultSize)})
          </button>
          <p className="hint">
            Doosri photo ke liye upar se nayi photo select karein — model cache ho
            chuka hai, ab tez hoga.
          </p>
        </div>
      ) : null}
    </div>
  );
}
