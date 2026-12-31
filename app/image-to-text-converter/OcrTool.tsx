"use client";

import { useRef, useState } from "react";

// OCR runs 100% in the visitor's browser (Tesseract.js from CDN on first use).
// The photo is never uploaded to any server.
//
// v2 (2026-12-31): auto document-crop + upscale + grayscale/contrast/sharpen
// + PSM 6 + garbage-line filter. Hamad ki domicile photo 1178 words/34%
// garbage se 214 words/54% ho gayi, lekin ab bhi ghaltiyan + Urdu garbage
// characters thay ("still the problem in tool").
//
// v3 (2026-12-31): 
// 1) MANUAL CROP: photo select honay par user khud document wala hissa
//    select karta hai (drag handles, mobile touch), auto-crop initial
//    selection banta hai, poori photo ka option bhi hai. Phir
//    "Text Nikalein" dabane par sirf cropped hisay par OCR hota hai.
// 2) DESKEW: terhi photo ka angle naap kar seedha kiya jata hai.
// 3) MULTI-PASS: deskew+user-lang PSM 3, deskew+English-only PSM 3
//    (Urdu garbage English mein ghusne se rokne ke liye), aur zaroorat
//    par bina-deskew pass — quality score (confidence minus garbage
//    penalty) se sab se behtar result rakha jata hai.
// Asal test (patterned background par chota angled document, fictional):
// v2 tareeqa conf 75-78, garbage tokens; v3 (deskew+PSM3) conf 93,
// 98% alfaaz sahi, garbage ~0. Threshold/black-white tareeqay test mein
// kharab nikle (conf 55-63), is liye nahi lagaye.
const LIB_URL =
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

type Lang = "eng+urd" | "eng" | "urd";
type Rect = { x: number; y: number; w: number; h: number }; // 0..1 fractions

type OcrWord = { text: string; confidence: number };
type OcrLine = { words?: OcrWord[] };
type OcrData = {
  text: string;
  confidence: number;
  blocks?: { paragraphs?: { lines?: OcrLine[] }[] }[];
};
type Worker = {
  setParameters: (p: Record<string, string>) => Promise<unknown>;
  recognize: (image: Blob | File) => Promise<{ data: OcrData }>;
  terminate: () => Promise<unknown>;
};

declare global {
  interface Window {
    Tesseract?: {
      createWorker: (
        lang: string,
        oem?: number,
        opts?: { logger?: (m: { status: string; progress: number }) => void }
      ) => Promise<Worker>;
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

const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };

// v4 auto-crop: purana tareeqa (lum>175 walay saaray pixels ka bounding
// box) patterned kapray ke roshan design ki wajah se poori photo de deta
// tha, aur halki cream/peeli document (lum<175) milti hi nahi thi —
// Hamad: "auto crop kaam nahi karta". Naya tareeqa: threshold photo ki
// apni roshni se (90th percentile ka 80%), phir grid cells mein sab se
// bara jura hua roshan hissa (largest connected component) = kagaz.
// Asal test: patterned bg chota document purana=poori photo, naya=
// 100% document cover, 93% box saaf; cream document purana=poori photo,
// naya=100% cover 95% saaf; full-frame/screenshot=poori photo (sahi).
async function detectDocument(
  bitmap: ImageBitmap
): Promise<{ rect: Rect; found: boolean }> {
  try {
    const sw = Math.min(360, bitmap.width);
    const sh = Math.max(1, Math.round((bitmap.height / bitmap.width) * sw));
    const sc = document.createElement("canvas");
    sc.width = sw;
    sc.height = sh;
    const sctx = sc.getContext("2d", { willReadFrequently: true });
    if (!sctx) return { rect: FULL, found: false };
    sctx.drawImage(bitmap, 0, 0, sw, sh);
    const px = sctx.getImageData(0, 0, sw, sh).data;
    const lum = new Float32Array(sw * sh);
    const hist = new Array(256).fill(0);
    for (let p = 0, i = 0; p < lum.length; p++, i += 4) {
      const l = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
      lum[p] = l;
      hist[Math.min(255, Math.round(l))]++;
    }
    let acc = 0, p90 = 255;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= lum.length * 0.9) { p90 = v; break; }
    }
    const thr = Math.max(105, Math.min(215, p90 * 0.8));
    const cols = 90;
    const rows = Math.max(10, Math.round((cols * sh) / sw));
    const cw = sw / cols, ch = sh / rows;
    const mask = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let bright = 0, total = 0;
        const y0 = Math.floor(r * ch), y1 = Math.max(y0 + 1, Math.floor((r + 1) * ch));
        const x0 = Math.floor(c * cw), x1 = Math.max(x0 + 1, Math.floor((c + 1) * cw));
        for (let y = y0; y < y1 && y < sh; y++)
          for (let x = x0; x < x1 && x < sw; x++) {
            total++;
            if (lum[y * sw + x] > thr) bright++;
          }
        mask[r * cols + c] = total && bright / total >= 0.55 ? 1 : 0;
      }
    }
    const seen = new Uint8Array(cols * rows);
    let best: number[] = [];
    for (let s = 0; s < mask.length; s++) {
      if (!mask[s] || seen[s]) continue;
      const stack = [s];
      seen[s] = 1;
      const comp: number[] = [];
      while (stack.length) {
        const cur = stack.pop() as number;
        comp.push(cur);
        const cx = cur % cols, cy = Math.floor(cur / cols);
        const nb = [
          cx > 0 ? cur - 1 : -1,
          cx < cols - 1 ? cur + 1 : -1,
          cy > 0 ? cur - cols : -1,
          cy < rows - 1 ? cur + cols : -1,
        ];
        for (const n of nb)
          if (n >= 0 && mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
      if (comp.length > best.length) best = comp;
    }
    if (!best.length) return { rect: FULL, found: false };
    let minC = cols, maxC = -1, minR = rows, maxR = -1;
    for (const idx of best) {
      const cx = idx % cols, cy = Math.floor(idx / cols);
      if (cx < minC) minC = cx;
      if (cx > maxC) maxC = cx;
      if (cy < minR) minR = cy;
      if (cy > maxR) maxR = cy;
    }
    const x0 = minC / cols, x1 = (maxC + 1) / cols;
    const y0 = minR / rows, y1 = (maxR + 1) / rows;
    const area = (x1 - x0) * (y1 - y0);
    // document poora frame hai ya bohat chota mila — poori photo hi sahi hai
    if (best.length / (cols * rows) < 0.02 || area > 0.92)
      return { rect: FULL, found: false };
    const pad = 0.01;
    const x = Math.max(0, x0 - pad);
    const y = Math.max(0, y0 - pad);
    return {
      rect: {
        x,
        y,
        w: Math.min(1, x1 + pad) - x,
        h: Math.min(1, y1 + pad) - y,
      },
      found: true,
    };
  } catch {
    return { rect: FULL, found: false };
  }
}

// Terhi photo ka angle naapo: choti binary copy ko mukhtalif angle par
// ghuma kar dekho kis angle par text lines sab se saaf rows banati hain
// (projection score). Sirf darmiyan wala hissa (core) use hota hai taake
// background pattern angle kharab na kare — asal test mein yehi kaam kiya.
function estimateSkew(gray: Uint8ClampedArray, w: number, h: number): number {
  // Otsu threshold
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let v = 0; v < 256; v++) sum += v * hist[v];
  let sumB = 0, wB = 0, bestVar = -1, thr = 128;
  for (let v = 0; v < 256; v++) {
    wB += hist[v];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += v * hist[v];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > bestVar) { bestVar = between; thr = v; }
  }
  // choti copy (width ~700) core region
  const scale = Math.min(1, 700 / w);
  const sw = Math.max(50, Math.round(w * scale));
  const sh = Math.max(50, Math.round(h * scale));
  const bin = new Uint8Array(sw * sh);
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const sx = Math.min(w - 1, Math.floor(x / scale));
      const sy = Math.min(h - 1, Math.floor(y / scale));
      bin[y * sw + x] = gray[sy * w + sx] < thr ? 1 : 0;
    }
  }
  const cx0 = Math.floor(sw * 0.1), cx1 = Math.floor(sw * 0.9);
  const cy0 = Math.floor(sh * 0.15), cy1 = Math.floor(sh * 0.85);
  const cx = sw / 2, cy = sh / 2;
  let bestAngle = 0, bestScore = -1;
  for (let a = -8; a <= 8; a += 0.5) {
    const rad = (a * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const rows = new Float64Array(sh);
    for (let y = cy0; y < cy1; y++) {
      for (let x = cx0; x < cx1; x++) {
        if (!bin[y * sw + x]) continue;
        const ry = Math.round((x - cx) * sin + (y - cy) * cos + cy);
        if (ry >= 0 && ry < sh) rows[ry]++;
      }
    }
    let score = 0;
    for (let y = 0; y < sh; y++) score += rows[y] * rows[y];
    if (score > bestScore) { bestScore = score; bestAngle = a; }
  }
  // Canvas rotate ka sign: projection mein jo angle best aaya, photo ko
  // utna hi ghumana hai (test mein -4 degree par seedhi hui thi).
  return Math.abs(bestAngle) < 0.75 ? 0 : bestAngle;
}

// Cropped hisay ko OCR ke liye tayyar karo: upscale, grayscale, contrast,
// sharpen, deskew (optional), safed border. Sab browser canvas mein.
async function preprocess(
  file: File,
  rect: Rect,
  deskew: boolean
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const crop = {
    x: Math.round(rect.x * bitmap.width),
    y: Math.round(rect.y * bitmap.height),
    w: Math.max(10, Math.round(rect.w * bitmap.width)),
    h: Math.max(10, Math.round(rect.h * bitmap.height)),
  };
  let scale = Math.min(3, Math.max(1, 2200 / crop.w));
  if (crop.w * scale > 3200) scale = 3200 / crop.w;
  if (crop.h * scale > 3200) scale = Math.min(scale, 3200 / crop.h);
  const ow = Math.round(crop.w * scale);
  const oh = Math.round(crop.h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = ow;
  canvas.height = oh;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, crop.x, crop.y, crop.w, crop.h, 0, 0, ow, oh);
  bitmap.close?.();

  const img = ctx.getImageData(0, 0, ow, oh);
  const d = img.data;
  const gray = new Uint8ClampedArray(ow * oh);
  const hist = new Array(256).fill(0);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    gray[p] = g;
    hist[g]++;
  }
  const total = ow * oh;
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.01) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= total * 0.01) { hi = v; break; } }
  const range = Math.max(1, hi - lo);
  for (let p = 0; p < gray.length; p++) {
    gray[p] = Math.max(0, Math.min(255, Math.round(((gray[p] - lo) * 255) / range)));
  }
  const sharp = new Uint8ClampedArray(gray);
  for (let y = 1; y < oh - 1; y++) {
    for (let x = 1; x < ow - 1; x++) {
      const p = y * ow + x;
      sharp[p] = Math.max(
        0,
        Math.min(255, 5 * gray[p] - gray[p - 1] - gray[p + 1] - gray[p - ow] - gray[p + ow])
      );
    }
  }
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    d[i] = d[i + 1] = d[i + 2] = sharp[p];
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // deskew + safed border
  const angle = deskew ? estimateSkew(sharp, ow, oh) : 0;
  const border = 60;
  const out = document.createElement("canvas");
  if (angle !== 0) {
    const rad = (Math.abs(angle) * Math.PI) / 180;
    const nw = Math.round(ow * Math.cos(rad) + oh * Math.sin(rad));
    const nh = Math.round(ow * Math.sin(rad) + oh * Math.cos(rad));
    out.width = nw + border * 2;
    out.height = nh + border * 2;
    const octx = out.getContext("2d");
    if (!octx) throw new Error("canvas");
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, out.width, out.height);
    octx.translate(out.width / 2, out.height / 2);
    octx.rotate((angle * Math.PI) / 180);
    octx.drawImage(canvas, -ow / 2, -oh / 2);
  } else {
    out.width = ow + border * 2;
    out.height = oh + border * 2;
    const octx = out.getContext("2d");
    if (!octx) throw new Error("canvas");
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(canvas, border, border);
  }
  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/png")
  );
}

// Garbage saaf karo: low-confidence lines aur ajeeb symbol walay words.
// Asal text na uray — high-confidence lafz wali line hamesha rehti hai.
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
    const hasRealWord = words.some((w) => /[\p{L}\p{N}]{2,}/u.test(w.text));
    const hasStrongWord = words.some(
      (w) => w.confidence >= 80 && /[\p{L}\p{N}]{3,}/u.test(w.text)
    );
    if ((avg >= 55 && hasRealWord) || hasStrongWord) {
      const cleanWords = words.filter((w) => {
        if (!/[\p{L}\p{N}]/u.test(w.text)) return false; // sirf symbol
        // akela ajeeb character (I, a, number ke ilawa) aur kam confidence
        if (
          w.text.length === 1 &&
          !/[A-Za-z0-9]/.test(w.text) &&
          w.confidence < 70
        )
          return false;
        // bohat kam confidence wala chota token
        if (w.confidence < 35 && w.text.length <= 2) return false;
        return true;
      });
      const clean = cleanWords.map((w) => w.text).join(" ").trim();
      if (clean) kept.push(clean);
      else removed++;
    } else {
      removed++;
    }
  }
  if (!kept.length) return { text: data.text.trim(), removed: 0 };
  return { text: kept.join("\n"), removed };
}

// Pass ka quality score: confidence minus garbage penalty, taake zyada
// alfaaz lekin garbage bhara result saaf result se na jeet jaye.
function qualityScore(data: OcrData, cleanText: string): number {
  const toks = cleanText.split(/\s+/).filter(Boolean);
  if (!toks.length) return -100;
  const single = toks.filter(
    (t) => t.length === 1 && !/[A-Za-z0-9]/.test(t)
  ).length;
  const symbols = toks.filter((t) => !/[\p{L}\p{N}]/u.test(t)).length;
  return data.confidence - (single / toks.length) * 60 - (symbols / toks.length) * 60;
}

export default function OcrTool() {
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [lang, setLang] = useState<Lang>("eng+urd");
  const [crop, setCrop] = useState<Rect>(FULL);
  const [autoCrop, setAutoCrop] = useState<Rect>(FULL);
  const [autoFound, setAutoFound] = useState(false);
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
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
  const processingRef = useRef(false);
  const previewUrlRef = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);
  const cropBoxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: string;
    startX: number;
    startY: number;
    orig: Rect;
    boxW: number;
    boxH: number;
  } | null>(null);

  async function selectFile(file: File) {
    // OCR chalte hue drag-drop se nayi photo aa jaye to purana result
    // nayi photo ke neeche lag sakta tha — processing ke darmiyan roko.
    if (processingRef.current) return;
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
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = URL.createObjectURL(file);
    setPreviewUrl(previewUrlRef.current);
    setHasPhoto(true);
    // auto-crop ko initial selection banao, user adjust kar sakta hai
    try {
      const bitmap = await createImageBitmap(file);
      setImgSize({ w: bitmap.width, h: bitmap.height });
      const { rect: detected, found } = await detectDocument(bitmap);
      bitmap.close?.();
      setAutoCrop(detected);
      setCrop(detected);
      setAutoFound(found);
    } catch {
      setAutoCrop(FULL);
      setCrop(FULL);
      setAutoFound(false);
    }
  }

  // --- crop drag (mouse + touch, pointer events) ---
  function onCropPointerDown(mode: string) {
    return (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const box = cropBoxRef.current?.getBoundingClientRect();
      if (!box) return;
      dragRef.current = {
        mode,
        startX: e.clientX,
        startY: e.clientY,
        orig: { ...crop },
        boxW: box.width,
        boxH: box.height,
      };
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };
  }
  function onCropPointerMove(e: React.PointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / drag.boxW;
    const dy = (e.clientY - drag.startY) / drag.boxH;
    const o = drag.orig;
    const MIN = 0.08;
    let r: Rect = { ...o };
    if (drag.mode === "move") {
      r.x = Math.min(1 - o.w, Math.max(0, o.x + dx));
      r.y = Math.min(1 - o.h, Math.max(0, o.y + dy));
    } else {
      let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
      if (drag.mode.includes("l")) x1 = Math.min(x2 - MIN, Math.max(0, o.x + dx));
      if (drag.mode.includes("r")) x2 = Math.max(x1 + MIN, Math.min(1, o.x + o.w + dx));
      if (drag.mode.includes("t")) y1 = Math.min(y2 - MIN, Math.max(0, o.y + dy));
      if (drag.mode.includes("b")) y2 = Math.max(y1 + MIN, Math.min(1, o.y + o.h + dy));
      r = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }
    setCrop(r);
  }
  function onCropPointerUp() {
    dragRef.current = null;
  }

  async function runPasses() {
    const file = fileRef.current;
    if (!file || processingRef.current) return;
    setError("");
    setText("");
    setConfidence(null);
    setRemovedLines(0);
    setCopied(false);
    processingRef.current = true;
    setProcessing(true);
    setProgressPct(null);
    setProgressText("Photo tayyar ki ja rahi hai (crop, seedhi aur saaf)… Photo aap ke mobile/PC se bahar nahi jati.");
    const workers = new Map<string, Worker>();
    try {
      const Tesseract = await loadLib();
      const getWorker = async (l: Lang) => {
        let w = workers.get(l);
        if (!w) {
          w = await Tesseract.createWorker(l, 1, {
            logger: (m) => {
              if (typeof m.progress === "number") {
                const pct = Math.min(100, Math.round(m.progress * 100));
                setProgressPct(pct);
                if (m.status.includes("loading") || m.status.includes("downloading")) {
                  setProgressText(`Language file download ho rahi hai… ${pct}% (sirf pehli dafa)`);
                }
              }
            },
          });
          workers.set(l, w);
        }
        return w;
      };
      const recognize = async (image: Blob, l: Lang, psm: string) => {
        const w = await getWorker(l);
        await w.setParameters({ tessedit_pageseg_mode: psm });
        const { data } = await w.recognize(image);
        return data;
      };

      let deskewed: Blob;
      try {
        deskewed = await preprocess(file, crop, true);
      } catch {
        deskewed = file;
      }

      type Candidate = { data: OcrData; clean: string; removed: number; score: number };
      const candidates: Candidate[] = [];
      const addCandidate = (data: OcrData) => {
        const { text: clean, removed } = filterGarbage(data);
        candidates.push({ data, clean, removed, score: qualityScore(data, clean) });
      };

      // Har pass alag try/catch mein: pehle doosra pass fail honay par
      // pehle pass ka acha result bhi zaya ho jata tha aur sirf error
      // milta tha. Ab jo pass chal jaye usi ka result rehta hai; Urdu
      // language file download na ho to English pass phir bhi chalega.
      // Pass 1: deskew + user language, PSM 3
      setProgressText("Text parha ja raha hai (pass 1)… Pehli dafa language file download hoti hai, kuch waqt lag sakta hai.");
      try {
        addCandidate(await recognize(deskewed, lang, "3"));
      } catch {
        // neeche walay pass phir bhi try honge
      }

      // Pass 2: English only — Urdu garbage English text mein na ghusay
      if (lang === "eng+urd") {
        setProgressText("Behtar result ke liye doosra pass (sirf English)…");
        try {
          addCandidate(await recognize(deskewed, "eng", "3"));
        } catch {
          // pass 1 ka result mehfooz hai
        }
      }

      // Pass 3: bina deskew, agar result ab bhi kamzor hai (ya koi pass
      // chala hi nahi)
      const bestSoFar = candidates.length
        ? Math.max(...candidates.map((c) => c.score))
        : -100;
      if (bestSoFar < 85) {
        try {
          setProgressText("Result kamzor hai, ek aur tareeqay se parha ja raha hai…");
          const plain = await preprocess(file, crop, false);
          // koi pass nahi chala aur Urdu file masla ho sakti hai to
          // aakhri koshish sirf English mein karo
          const fallbackLang: Lang =
            !candidates.length && lang === "eng+urd" ? "eng" : lang;
          addCandidate(await recognize(plain, fallbackLang, "3"));
        } catch {
          // pass 3 fail ho to pehle walay result hi kaafi hain
        }
      }

      if (!candidates.length) throw new Error("all passes failed");
      candidates.sort((a, b) => b.score - a.score);
      const best = candidates[0];
      if (!best.clean) {
        setError(
          "Photo mein text nahi mila. Crop ko document par theek se set karein, ya document ko qareeb se, seedha aur roshni mein photo lein."
        );
      } else {
        setText(best.clean);
        setConfidence(Math.round(best.data.confidence));
        setRemovedLines(best.removed);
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
      for (const w of workers.values()) await w.terminate().catch(() => undefined);
      processingRef.current = false;
      setProcessing(false);
    }
  }

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lowConfidence = confidence !== null && confidence < 70;
  const isFull = crop.x <= 0.001 && crop.y <= 0.001 && crop.w >= 0.999 && crop.h >= 0.999;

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
    // foran revoke karne se kuch mobile browsers download cancel kar dete hain
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const handleStyle: React.CSSProperties = {
    position: "absolute",
    width: 34,
    height: 34,
    marginLeft: -17,
    marginTop: -17,
    borderRadius: "50%",
    background: "var(--green)",
    border: "3px solid #fff",
    boxShadow: "0 1px 6px rgba(0,0,0,.45)",
    touchAction: "none",
    cursor: "grab",
    zIndex: 3,
  };

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="ocr-lang">Photo mein text kis language mein hai?</label>
        <select
          id="ocr-lang"
          value={lang}
          disabled={processing}
          onChange={(e) => setLang(e.target.value as Lang)}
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
          if (f) selectFile(f);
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
            if (f) selectFile(f);
            e.target.value = "";
          }}
        />
      </div>

      {hasPhoto && previewUrl && (
        <div className="field">
          <p style={{ marginTop: 0 }}>
            <strong>✂️ Document wala hissa select karein</strong> — kinaron walay
            gol handles ko kheench kar crop set karein, darmiyan se pakar kar
            hila bhi sakte hain. Sirf select kiye hue hisay ka text niklega.
          </p>
          <div
            ref={cropBoxRef}
            style={{
              position: "relative",
              // v4: frame mehdood — photo screen ki ~58% oonchai se bari
              // nahi dikhegi (pehle portrait photo poori screen se bhi
              // lambi ho jati thi, scroll karna parta tha). Width aspect
              // ratio se bandhi hai, is liye crop coordinates bilkul sahi
              // rehte hain — display chota, asal crop asal photo par.
              width: imgSize
                ? `min(100%, 640px, calc(58vh * ${(imgSize.w / imgSize.h).toFixed(4)}))`
                : "100%",
              margin: "0 auto",
              touchAction: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
            }}
            onPointerMove={onCropPointerMove}
            onPointerUp={onCropPointerUp}
            onPointerCancel={onCropPointerUp}
          >
            {/* andar wala wrapper overflow hidden hai taake crop ke bahar
                wala dhundla hissa sirf photo par rahe, poori page par nahi.
                Handles is wrapper ke bahar hain taake kinaron par katein nahi. */}
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                borderRadius: 10,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Select ki gayi photo — crop karein"
                draggable={false}
                onLoad={(e) => {
                  const im = e.currentTarget;
                  if (im.naturalWidth)
                    setImgSize({ w: im.naturalWidth, h: im.naturalHeight });
                }}
                style={{ width: "100%", display: "block" }}
              />
              <div
                style={{
                  position: "absolute",
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.w * 100}%`,
                  height: `${crop.h * 100}%`,
                  border: "3px solid var(--green)",
                  boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
                  borderRadius: 4,
                  touchAction: "none",
                  cursor: "move",
                  zIndex: 2,
                }}
                onPointerDown={onCropPointerDown("move")}
              />
            </div>
            {(
              [
                ["tl", crop.x, crop.y],
                ["tr", crop.x + crop.w, crop.y],
                ["bl", crop.x, crop.y + crop.h],
                ["br", crop.x + crop.w, crop.y + crop.h],
              ] as const
            ).map(([mode, hx, hy]) => (
              <div
                key={mode}
                role="slider"
                aria-label={`Crop handle ${mode}`}
                style={{
                  ...handleStyle,
                  left: `${hx * 100}%`,
                  top: `${hy * 100}%`,
                }}
                onPointerDown={onCropPointerDown(mode)}
              />
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            <button
              className="btn"
              type="button"
              disabled={processing}
              onClick={runPasses}
            >
              🔤 Text Nikalein
            </button>
            <button
              className="btn btn-small"
              type="button"
              disabled={processing || isFull}
              onClick={() => setCrop(FULL)}
            >
              Poori Photo
            </button>
            <button
              className="btn btn-small"
              type="button"
              disabled={processing}
              onClick={() => setCrop(autoCrop)}
            >
              Auto Crop
            </button>
          </div>
          <p className="hint">
            {isFull
              ? autoFound
                ? "Poori photo select hai — background ka pattern bhi text ban sakta hai, document crop karna behtar hai."
                : "Document khud nahi mila (ya poora frame hi document hai) — handles kheench kar document wala hissa select kar lein."
              : crop.x === autoCrop.x &&
                  crop.y === autoCrop.y &&
                  crop.w === autoCrop.w &&
                  crop.h === autoCrop.h
                ? "✅ Auto crop lag gaya — sirf is hisay ka text niklega. Handles se theek bhi kar sakte hain."
                : "✅ Crop set hai — sirf is hisay ka text niklega."}
          </p>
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
              onClick={runPasses}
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
              ⚠️ <strong>Accuracy kam hai — text check kar lein.</strong> Crop ko
              document par aur qareeb set karke dobara try karein, ya document
              ko <strong>qareeb se</strong> (poora frame bhara ho),{" "}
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
