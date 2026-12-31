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

// AI mask refine: chota model (isnet_quint8) kabhi jism ke hisay (haath,
// baazu) ko aadha transparent ya ghayab kar deta hai jab un ka rang
// background/kapron se milta ho (Hamad ki photo mein god wala haath kat
// gaya tha). Asal test mein dahina hissa alpha ~159/255 aaya — matlab
// model ko shak tha, hissa tha lekin kamzor. Is liye:
// 1) Alpha boost (gamma 0.55): kamzor foreground solid ho jata hai,
//    background ka alpha ~0 rehta hai (6 se neeche noise saaf).
// 2) Morphological closing: choti katauti/gap bhar jata hai.
// 3) Hole fill: foreground se ghira transparent hissa (masalan god mein
//    haath) asal photo ke rang ke saath wapas aa jata hai — is liye
//    output asal photo ke RGB + refined alpha se banta hai, kyunke
//    model ke result mein transparent jagah ka rang kharab hota hai.
async function refineResult(original: Blob, result: Blob): Promise<Blob> {
  const [origBmp, resBmp] = await Promise.all([
    createImageBitmap(original),
    createImageBitmap(result),
  ]);
  const w = resBmp.width;
  const h = resBmp.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return result;
  ctx.drawImage(origBmp, 0, 0, w, h);
  const origData = ctx.getImageData(0, 0, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(resBmp, 0, 0, w, h);
  const resData = ctx.getImageData(0, 0, w, h);
  const n = w * h;
  const alpha = new Float32Array(n);
  const binary = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = resData.data[i * 4 + 3];
    const boosted = a < 6 ? 0 : 255 * Math.pow(a / 255, 0.55);
    alpha[i] = boosted;
    binary[i] = boosted > 128 ? 1 : 0;
  }
  // Closing (dilate phir erode), separable sliding window — bari photo
  // par bhi tez. Radius photo ke size ke hisaab se, zyada se zyada 10.
  const r = Math.max(2, Math.min(10, Math.round(Math.min(w, h) * 0.008)));
  const morph = (src: Uint8Array, dilate: boolean) => {
    const tmp = new Uint8Array(n);
    const out = new Uint8Array(n);
    const pass = (
      get: (a: number, b: number) => number,
      set: (a: number, b: number, v: number) => void,
      outer: number,
      inner: number
    ) => {
      for (let o = 0; o < outer; o++) {
        let sum = 0;
        for (let i = -r; i <= r; i++)
          sum += get(o, Math.max(0, Math.min(inner - 1, i)));
        for (let i = 0; i < inner; i++) {
          set(o, i, dilate ? (sum > 0 ? 1 : 0) : sum === 2 * r + 1 ? 1 : 0);
          sum -= get(o, Math.max(0, i - r));
          sum += get(o, Math.min(inner - 1, i + r + 1));
        }
      }
    };
    pass((y, x) => src[y * w + x], (y, x, v) => (tmp[y * w + x] = v), h, w);
    pass((x, y) => tmp[y * w + x], (x, y, v) => (out[y * w + x] = v), w, h);
    return out;
  };
  const closed = morph(morph(binary, true), false);
  // Hole fill: border se flood fill, jo transparent hissa border tak
  // nahi pohanchta woh foreground se ghira hua hai — wapas bhar do.
  const seen = new Uint8Array(n);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!seen[i] && !closed[i]) {
      seen[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop() as number;
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < n - w) push(i + w);
  }
  for (let i = 0; i < n; i++) {
    let a = alpha[i];
    if (closed[i]) a = Math.max(a, 235);
    if (!closed[i] && !seen[i]) a = 255; // ghira hua hissa (haath waghera)
    origData.data[i * 4 + 3] = Math.round(a);
  }
  ctx.putImageData(origData, 0, 0);
  return new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b ?? result), "image/png")
  );
}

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
  const processingRef = useRef(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  async function processFile(file: File) {
    // Processing ke darmiyan drag-drop se doosri photo aa jaye to pehli
    // wali ka result ghalat photo ke neeche lag sakta tha — race roko.
    if (processingRef.current) return;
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
    urlsRef.current.push(url);
    setOriginalUrl(url);
    processingRef.current = true;
    setProcessing(true);
    setProgressPct(null);
    setProgressText(
      "AI model tayyar ho raha hai… Pehli dafa taqreeban 54 MB model download hota hai (WiFi par behtar hai), phir cache ho jata hai. Photo aap ke mobile/PC se bahar nahi jati."
    );
    // Slow network par chunk download mein dair lagay to user ko lage
    // tool atak gaya hai — 45 second progress na badle to wazahat do.
    let lastProgressAt = Date.now();
    const stallTimer = setInterval(() => {
      if (Date.now() - lastProgressAt > 45000) {
        setProgressText(
          "Internet slow lag raha hai, model ab bhi download ho raha hai — page band na karein, kuch dair intezaar karein. Download sirf pehli dafa hota hai."
        );
        lastProgressAt = Date.now();
      }
    }, 5000);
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
      let mod = null;
      // Library CDN se aati hai — slow network par pehli koshish fail ho
      // to khud dobara try karo (cache-bust query taake browser purani
      // failed import hi na pakray rahe), user ko manual retry na karna pare.
      for (let attempt = 1; attempt <= 3 && !mod; attempt++) {
        try {
          mod = await importModule(
            attempt === 1 ? LIB_URL : `${LIB_URL}?retry=${attempt}`
          );
        } catch {
          if (attempt < 3)
            await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
      if (!mod) throw new Error("LIB_LOAD");
      const removeBackground = mod.removeBackground || mod.default;
      if (!removeBackground) throw new Error("LIB_LOAD");

      // Model files are served from OUR OWN domain via /api/bg-model/
      // (proxy to imgly's CDN with hard caching). Direct staticimgly.com
      // downloads failed on real Pakistani mobile networks.
      // Model: isnet_quint8 (~42 MB) instead of isnet_fp16 (~84 MB) —
      // half the first download, quality verified on a real photo.
      // Progress har resource (model, phir wasm) ke liye alag 0-100 aata
      // hai — seedha dikhane se % peeche girta tha aur lagta tha download
      // dobara shuru ho gaya. Kul size (model 42.3 MB + wasm 11.3 MB)
      // par jama karke ek hi barhti hui % dikhao; retry par bhi peeche
      // nahi girti (cache walay chunks foran wapas aa jate hain).
      const EXPECTED_TOTAL = 44348940 + 11819815 + 25539;
      const downloadedByKey = new Map<string, number>();
      let shownPct = 0;
      const config = {
        publicPath: `${window.location.origin}/api/bg-model/`,
        model: "isnet_quint8",
        // CPU lock: GPU path 21.9 MB wala jsep wasm mangta hai (kul
        // ~64 MB) — mobile data par chota download hi sahi hai.
        device: "cpu",
        // Main thread: worker-blob loading fails on some mobile browsers.
        proxyToWorker: false,
        output: { format: "image/png", quality: 1, type: "foreground" },
        progress: (key: string, current: number, total: number) => {
          lastProgressAt = Date.now();
          if (key.includes("fetch") && total > 0) {
            downloadedByKey.set(
              key,
              Math.max(downloadedByKey.get(key) ?? 0, current)
            );
            const done = [...downloadedByKey.values()].reduce(
              (a, b) => a + b,
              0
            );
            const pct = Math.min(
              99,
              Math.max(shownPct, Math.round((done / EXPECTED_TOTAL) * 100))
            );
            shownPct = pct;
            setProgressPct(pct);
            setProgressText(
              `AI model download ho raha hai… ${pct}% (sirf pehli dafa, phir cache ho jata hai)`
            );
          } else {
            setProgressPct(null);
            setProgressText("Background remove ho raha hai… thora intezaar karein.");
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
          // Sirf download/network walay error par retry faida deta hai.
          // Inference/memory error ko 3 dafa dohrana mobile ko minutes
          // tak phansa deta tha — woh foran bata do.
          const m = err instanceof Error ? err.message : "";
          if (!/fetch|network|load|wasm|resource|publicPath|session/i.test(m))
            break;
        }
      }
      if (!blob) throw lastErr instanceof Error ? lastErr : new Error("fetch");
      // Kamzor/ghira hua foreground (haath waghera) wapas solid karo.
      // Refine fail ho to asal result hi dikhao, tool na ruke.
      blob = await refineResult(file, blob).catch(() => blob as Blob);
      resultBlobRef.current = blob;
      setResultSize(blob.size);
      const rUrl = URL.createObjectURL(blob);
      urlsRef.current.push(rUrl);
      setResultUrl(rUrl);
      setProgressText("");
      setProgressPct(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setError(
        msg === "LIB_LOAD"
          ? "AI tool load nahi ho saka — internet connection check karke Dobara Try dabayein. Pehli dafa taqreeban 54 MB model download hota hai, slow internet par kai minute lag sakte hain (WiFi behtar hai)."
          : /fetch|network|load|wasm|resource|publicPath|session/i.test(msg)
            ? "AI model download nahi ho saka — internet check karke Dobara Try dabayein. Model (taqreeban 54 MB) sirf pehli dafa download hota hai, phir cache ho jata hai."
            : "Is photo par background remove nahi ho saka. Saaf, roshan photo try karein jismein shakhs/cheez wazeh nazar aaye, ya Dobara Try dabayein."
      );
      setProgressText("");
      setProgressPct(null);
    } finally {
      clearInterval(stallTimer);
      processingRef.current = false;
      setProcessing(false);
    }
  }

  async function download() {
    const blob = resultBlobRef.current;
    if (!blob) return;
    try {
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
    } catch {
      setError("Download nahi ho saka — Dobara Try karke phir download karein.");
    }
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
          chalta hai. Pehli dafa AI model download hoga (taqreeban 54 MB, WiFi
          par behtar hai), phir cache ho jayega aur dobara download nahi hoga.
          HD quality, bilkul free, koi watermark nahi.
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
            chuka hai, ab tez hoga. Note: AI kabhi kabhi jism ka koi hissa
            (haath/baazu) galti se kaat sakta hai jab us ka rang background se
            milta ho — download se pehle result ek dafa check kar lein.
          </p>
        </div>
      ) : null}
    </div>
  );
}
