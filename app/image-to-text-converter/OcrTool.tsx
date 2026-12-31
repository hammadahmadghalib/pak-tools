"use client";

import { useRef, useState } from "react";

// OCR runs 100% in the visitor's browser (Tesseract.js from CDN on first use).
// The photo is never uploaded to any server.
//
// v2 (2026-12-31): Hamad ki domicile photo par garbage result aaya tha —
// document frame mein chota tha, peeche patterned kapra tha, OCR ne pattern
// ko bhi text samajh liya (1178 words, 34%). Fix: photo ko pehle browser
// mein hi tayyar karte hain — roshan document wala hissa auto-crop, upscale,
// grayscale + contrast, sharpen, white border — phir PSM 6 mode mein OCR,
// aur low-confidence garbage lines filter. Asal test (patterned background
// par chota angled document): word-recall 5% -> 95%, confidence 40% -> 68%.
// Saaf English photo: pehle bhi 100%, ab bhi 100%.
const LIB_URL =
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

type Lang = "eng+urd" | "eng" | "urd";

type OcrWord = { text: string; confidence: number };
type OcrLine = { words?: OcrWord[] };
type OcrData = {
  text: string;
  confidence: number;
  blocks?: { paragraphs?: { lines?: OcrLine[] }[] }[];
};

declare global {
  interface Window {
    Tesseract?: {
      createWorker: (
        lang: string,
        oem?: number,
        opts?: { logger?: (m: { status: string; progress: number }) => void }
      ) => Promise<{
        setParameters: (p: Record<string, string>) => Promise<unknown>;
        recognize: (image: Blob | File) => Promise<{ data: OcrData }>;
        terminate: () => Promise<unknown>;
      }>;
    };
  }
}

function loadLib(): Promise<NonNullable<Window["Tesseract"]>> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = LIB_URL;
    s.onload = () =>
      window.Tesseract ? resolve(window.Tesseract) : reject(new Error("load"));
    s.onerror = () => reject(new Error("load"));
    document.head.appendChild(s);
  });
}

// Photo ko OCR ke liye tayyar karo — sab kuch browser ke canvas mein.
// 1) Roshan (safed kagaz) wala hissa dhoondo, document chota ho to crop karo
//    taake peeche ka patterned kapra/deewar text na ban jaye.
// 2) Choti photo ko bara karo (OCR ko bare akshar chahiye).
// 3) Grayscale + contrast stretch + halki sharpen.
// 4) Charon taraf safed border (Tesseract kinare wala text miss karta hai).
async function preprocess(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const W = bitmap.width;
  const H = bitmap.height;

  // --- document crop detection (choti copy par, tez) ---
  let crop = { x: 0, y: 0, w: W, h: H };
  try {
    const step = 4;
    const sw = Math.max(1, Math.floor(W / step));
    const sh = Math.max(1, Math.floor(H / step));
    const sc = document.createElement("canvas");
    sc.width = sw;
    sc.height = sh;
    const sctx = sc.getContext("2d", { willReadFrequently: true });
    if (sctx) {
      sctx.drawImage(bitmap, 0, 0, sw, sh);
      const px = sctx.getImageData(0, 0, sw, sh).data;
      let minX = sw, minY = sh, maxX = -1, maxY = -1, bright = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          if (lum > 175) {
            bright++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      const frac = bright / (sw * sh);
      // Sirf tab crop karo jab roshan hissa frame ka kuch hissa ho
      // (poori photo safed ho to crop ki zaroorat nahi).
      if (maxX > minX && maxY > minY && frac > 0.03 && frac < 0.85) {
        const pad = 8 * step;
        const x = Math.max(0, minX * step - pad);
        const y = Math.max(0, minY * step - pad);
        crop = {
          x,
          y,
          w: Math.min(W, maxX * step + pad) - x,
          h: Math.min(H, maxY * step + pad) - y,
        };
      }
    }
  } catch {
    // crop fail ho to poori photo use hogi
  }

  // --- upscale + grayscale + contrast + sharpen + border ---
  let scale = Math.min(3, Math.max(1, 2200 / crop.w));
  if (crop.w * scale > 3200) scale = 3200 / crop.w;
  if (crop.h * scale > 3200) scale = Math.min(scale, 3200 / crop.h);
  const ow = Math.round(crop.w * scale);
  const oh = Math.round(crop.h * scale);
  const border = 60;
  const canvas = document.createElement("canvas");
  canvas.width = ow + border * 2;
  canvas.height = oh + border * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, crop.x, crop.y, crop.w, crop.h, border, border, ow, oh);
  bitmap.close?.();

  const img = ctx.getImageData(border, border, ow, oh);
  const d = img.data;
  const gray = new Uint8ClampedArray(ow * oh);
  const hist = new Array(256).fill(0);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    gray[p] = g;
    hist[g]++;
  }
  // contrast stretch: 1% aur 99% percentile
  const total = ow * oh;
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.01) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= total * 0.01) { hi = v; break; } }
  const range = Math.max(1, hi - lo);
  for (let p = 0; p < gray.length; p++) {
    gray[p] = Math.max(0, Math.min(255, Math.round(((gray[p] - lo) * 255) / range)));
  }
  // halki sharpen (unsharp jaisi): center 5, neighbours -1
  const sharp = new Uint8ClampedArray(gray);
  for (let y = 1; y < oh - 1; y++) {
    for (let x = 1; x < ow - 1; x++) {
      const p = y * ow + x;
      const v = 5 * gray[p] - gray[p - 1] - gray[p + 1] - gray[p - ow] - gray[p + ow];
      sharp[p] = Math.max(0, Math.min(255, v));
    }
  }
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    d[i] = d[i + 1] = d[i + 2] = sharp[p];
    d[i + 3] = 255;
  }
  ctx.putImageData(img, border, border);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("blob"))),
      "image/png"
    )
  );
}

// Garbage lines hatao: pattern/stamp se bane low-confidence akshar.
// Asli line rakho agar us ki average confidence theek ho aur koi asal
// lafz (2+ akshar) ho, ya koi lafz bohat high confidence ka ho.
function filterGarbage(data: OcrData): { text: string; removed: number } {
  const lines: OcrLine[] = [];
  for (const b of data.blocks ?? [])
    for (const p of b.paragraphs ?? [])
      for (const l of p.lines ?? []) lines.push(l);
  if (!lines.length) return { text: data.text.trim(), removed: 0 };

  const kept: string[] = [];
  let removed = 0;
  for (const line of lines) {
    const words = (line.words ?? []).filter((w) => w.text.trim());
    if (!words.length) continue;
    const avg = words.reduce((a, w) => a + w.confidence, 0) / words.length;
    const hasRealWord = words.some(
      (w) => /[\p{L}\p{N}]{2,}/u.test(w.text)
    );
    const hasStrongWord = words.some(
      (w) => w.confidence >= 80 && /[\p{L}\p{N}]{3,}/u.test(w.text)
    );
    if ((avg >= 55 && hasRealWord) || hasStrongWord) {
      // line ke andar sirf symbol walay token (©, @, \) hatao
      const clean = words
        .filter((w) => /[\p{L}\p{N}]/u.test(w.text))
        .map((w) => w.text)
        .join(" ")
        .trim();
      if (clean) kept.push(clean);
      else removed++;
    } else {
      removed++;
    }
  }
  // Filter sab kuch hata de to asal text hi dikhao (khaali se behtar)
  if (!kept.length) return { text: data.text.trim(), removed: 0 };
  return { text: kept.join("\n"), removed };
}

export default function OcrTool() {
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [lang, setLang] = useState<Lang>("eng+urd");
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [removedLines, setRemovedLines] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function runOcr(
    Tesseract: NonNullable<Window["Tesseract"]>,
    image: Blob | File,
    useLang: Lang,
    psm: string
  ): Promise<OcrData> {
    const worker = await Tesseract.createWorker(useLang, 1, {
      logger: (m) => {
        if (typeof m.progress === "number") {
          const pct = Math.min(100, Math.round(m.progress * 100));
          setProgressPct(pct);
          setProgressText(
            m.status.includes("loading") || m.status.includes("downloading")
              ? `Language file download ho rahi hai… ${pct}% (sirf pehli dafa)`
              : `Photo se text nikala ja raha hai… ${pct}%`
          );
        }
      },
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: psm });
      const { data } = await worker.recognize(image);
      return data;
    } finally {
      await worker.terminate().catch(() => undefined);
    }
  }

  async function processFile(file: File, useLang: Lang) {
    setError("");
    setText("");
    setConfidence(null);
    setRemovedLines(0);
    setCopied(false);
    if (!file.type.startsWith("image/")) {
      setError("Yeh photo nahi lag rahi. JPG, PNG ya WebP photo select karein.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Photo bohat bari hai (15 MB se zyada). Pehle image compressor se size kam kar lein.");
      return;
    }
    fileRef.current = file;
    setFileName(file.name.replace(/\.[^.]+$/, "") || "photo");
    setPreviewUrl(URL.createObjectURL(file));
    setProcessing(true);
    setProgressPct(null);
    setProgressText(
      "Photo tayyar ki ja rahi hai (document crop, saaf aur bara)… Photo aap ke mobile/PC se bahar nahi jati."
    );
    try {
      const Tesseract = await loadLib();
      let prepared: Blob | File = file;
      try {
        prepared = await preprocess(file);
      } catch {
        prepared = file; // preprocessing fail ho to asal photo
      }
      setProgressText(
        "Text parha ja raha hai… Pehli dafa language file download hoti hai, kuch waqt lag sakta hai."
      );
      let data = await runOcr(Tesseract, prepared, useLang, "6");
      // Result bohat kamzor ho to asal photo par doosra tareeqa (auto mode)
      // try karke jo behtar ho woh rakho.
      if (data.confidence < 50 && prepared !== file) {
        setProgressText("Result kamzor hai, doosray tareeqay se dobara parha ja raha hai…");
        const retry = await runOcr(Tesseract, file, useLang, "3");
        if (retry.confidence > data.confidence) data = retry;
      }
      const { text: clean, removed } = filterGarbage(data);
      if (!clean) {
        setError(
          "Photo mein text nahi mila. Document ko qareeb se, seedha aur roshni mein photo lein — document poora frame mein ho, peeche saada background ho."
        );
      } else {
        setText(clean);
        setConfidence(Math.round(data.confidence));
        setRemovedLines(removed);
      }
      setProgressText("");
      setProgressPct(null);
    } catch {
      setError(
        "Text nahi nikala ja saka. Internet check karke Dobara Try dabayein — pehli dafa language file download hoti hai, slow internet par waqt lagta hai."
      );
      setProgressText("");
      setProgressPct(null);
    } finally {
      setProcessing(false);
    }
  }

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lowConfidence = confidence !== null && confidence < 70;

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Copy nahi ho saka — text select karke khud copy kar lein.");
    }
  }

  function downloadTxt() {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName || "photo"}-text.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="ocr-lang">Photo mein text kis language mein hai?</label>
        <select
          id="ocr-lang"
          value={lang}
          disabled={processing}
          onChange={(e) => {
            const l = e.target.value as Lang;
            setLang(l);
            if (fileRef.current) processFile(fileRef.current, l);
          }}
        >
          <option value="eng+urd">English + Urdu dono (document ke liye best)</option>
          <option value="eng">Sirf English</option>
          <option value="urd">Sirf Urdu (اردو)</option>
        </select>
        <p className="hint">
          CNIC, domicile, bill jaisay document mein English aur Urdu dono hote
          hain — is liye dono wala option best hai. Photo browser mein hi parhi
          jati hai, server par upload nahi hoti.
        </p>
      </div>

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
          if (f) processFile(f, lang);
        }}
        style={{
          border: `2px dashed ${dragOver ? "var(--green)" : "var(--border)"}`,
          borderRadius: 12,
          padding: 18,
          textAlign: "center",
        }}
      >
        <button
          className="btn"
          type="button"
          disabled={processing}
          onClick={() => inputRef.current?.click()}
        >
          📷 Photo Select Karein
        </button>
        <p className="hint">ya photo yahan drag karke chor dein — JPG, PNG, WebP</p>
        <p className="hint" style={{ marginTop: 8 }}>
          📸 Acha result ke liye: document <strong>qareeb se</strong> lein taake
          poora frame bhar jaye, photo <strong>seedhi</strong> aur{" "}
          <strong>roshni</strong> mein ho, peeche <strong>saada background</strong>{" "}
          ho (pattern wala kapra text ban sakta hai).
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) processFile(f, lang);
            e.target.value = "";
          }}
        />
      </div>

      {previewUrl && (
        <div className="field" style={{ textAlign: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Select ki gayi photo"
            style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 10 }}
          />
        </div>
      )}

      {processing && (
        <div className="result" aria-live="polite">
          <p style={{ margin: 0 }}>{progressText}</p>
          {progressPct !== null && (
            <div
              style={{
                height: 10,
                background: "#fff",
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
          )}
        </div>
      )}

      {error && (
        <div className="result" aria-live="polite">
          <p className="error-text" role="alert" style={{ marginTop: 0 }}>
            {error}
          </p>
          {fileRef.current && (
            <button
              className="btn btn-small"
              type="button"
              onClick={() => fileRef.current && processFile(fileRef.current, lang)}
            >
              🔄 Dobara Try Karein
            </button>
          )}
        </div>
      )}

      {text && (
        <div className="result" aria-live="polite">
          <p style={{ marginTop: 0 }}>
            <strong>Text mil gaya!</strong> {words} words
            {confidence !== null && <> · accuracy andaaza {confidence}%</>} — neeche
            edit bhi kar sakte hain.
            {removedLines > 0 && (
              <> ({removedLines} garbage lines hata di gayi hain)</>
            )}
          </p>
          {lowConfidence && (
            <p
              role="alert"
              style={{
                background: "#fff7e0",
                border: "1px solid #e6c65c",
                borderRadius: 10,
                padding: "10px 12px",
                marginTop: 0,
              }}
            >
              ⚠️ <strong>Accuracy kam hai — text check kar lein.</strong> Photo
              door se, terhi ya kam roshni mein lagti hai, ya peeche pattern
              wala background hai. Behtar result ke liye document ko{" "}
              <strong>qareeb se</strong> (poora frame bhara ho),{" "}
              <strong>seedha</strong>, <strong>roshni</strong> mein aur{" "}
              <strong>saada background</strong> par rakh kar dobara photo lein.
              Stamp aur haath ki likhai OCR sahi nahi parh sakta.
            </p>
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            dir={lang === "urd" ? "rtl" : "ltr"}
            aria-label="Photo se nikala gaya text"
          />
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button className="btn btn-small" type="button" onClick={copyText}>
              {copied ? "✅ Copy ho gaya" : "📋 Text Copy Karein"}
            </button>
            <button className="btn btn-yellow btn-small" type="button" onClick={downloadTxt}>
              ⬇️ .txt File Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
