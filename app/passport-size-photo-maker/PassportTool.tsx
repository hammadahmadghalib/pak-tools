"use client";

import { useEffect, useRef, useState } from "react";

// 100% client-side. Photo never leaves the browser.
// Passport size 35x45mm at 300dpi = 413x531px.
// Automatic face detection (face-api.js tiny detector, ~860KB total from CDN,
// loaded only on this page) sets the crop by passport rules; manual drag/zoom
// stays as backup. Optional AI background removal reuses the Background
// Remover model (heavy first download, only when the user asks for it).
const PW = 413;
const PH = 531;
const FACE_LIB =
  "https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js";
const FACE_WEIGHTS =
  "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";
const BG_LIB =
  "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm";

type BgChoice = "white" | "blue" | "lightblue" | "red" | "custom";
const BG_COLORS: Record<Exclude<BgChoice, "custom">, string> = {
  white: "#ffffff",
  blue: "#2b6cb0",
  lightblue: "#cfe8f7",
  red: "#c53030",
};

type Cloth =
  | "none"
  | "suit-black"
  | "suit-navy"
  | "suit-grey"
  | "shirt-white"
  | "shirt-blue"
  | "blazer-maroon"
  | "blazer-teal";

const CLOTHES: [Cloth, string][] = [
  ["none", "Asal kapray"],
  ["suit-black", "Black Suit + Tie"],
  ["suit-navy", "Navy Suit + Tie"],
  ["suit-grey", "Grey Suit + Tie"],
  ["shirt-white", "White Shirt"],
  ["shirt-blue", "Blue Shirt"],
  ["blazer-maroon", "Maroon Blazer (Women)"],
  ["blazer-teal", "Teal Blazer (Women)"],
];

type Crop = { x: number; y: number; w: number; h: number };
type Face = { x: number; y: number; w: number; h: number; score: number };

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// Where the clothes overlay sits, from the chin position in output coords.
// The collar starts just below the chin so the original collar/hoodie is
// covered and the whole torso becomes the suit/shirt — never a thin strip
// at the bottom. neckY is clamped to at most 0.78h (even if the user zooms
// or drags the chin lower), and the centre of the neckline dips to below
// the chin (centerY) so the face itself is never covered.
function clothGeometry(w: number, h: number, chinY: number, faceW: number) {
  const neckY = Math.max(h * 0.38, Math.min(h * 0.78, chinY + h * 0.018));
  const centerY = Math.max(neckY + h * 0.012, Math.min(h * 0.88, chinY + h * 0.014));
  const shoulderY = neckY + h * 0.065;
  const neckHalf = Math.max(w * 0.11, Math.min(w * 0.23, faceW * 0.27));
  return { neckY, centerY, shoulderY, neckHalf };
}

// Formal-clothes graphic overlay drawn over the shoulders. This is a drawn
// graphic, not a real clothes change — the page says so plainly.
function drawCloth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chinY: number,
  faceW: number,
  cloth: Cloth
) {
  if (cloth === "none") return;
  const cx = w / 2;
  const { neckY, centerY, shoulderY, neckHalf } = clothGeometry(w, h, chinY, faceW);
  const edgeY = shoulderY;
  const poly = (pts: [number, number][], fill: string) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // Top edge: shoulder tips lower at the sides, rising to the sides of the
  // neck, then dipping in the centre to just below the chin.
  const traceTop = (moveFirst: boolean) => {
    if (moveFirst) ctx.moveTo(0, edgeY);
    ctx.quadraticCurveTo(w * 0.16, neckY + h * 0.038, cx - neckHalf, neckY);
    ctx.quadraticCurveTo(cx - neckHalf * 0.45, centerY, cx, centerY);
    ctx.quadraticCurveTo(cx + neckHalf * 0.45, centerY, cx + neckHalf, neckY);
    ctx.quadraticCurveTo(w * 0.84, neckY + h * 0.038, w, edgeY);
  };
  const body = (color: string) => {
    const grad = ctx.createLinearGradient(0, neckY, 0, h);
    grad.addColorStop(0, shade(color, 14));
    grad.addColorStop(1, shade(color, -22));
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, edgeY);
    traceTop(false);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    // side shading so it does not look completely flat
    const side = ctx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, "rgba(0,0,0,.38)");
    side.addColorStop(0.22, "rgba(0,0,0,0)");
    side.addColorStop(0.78, "rgba(0,0,0,0)");
    side.addColorStop(1, "rgba(0,0,0,.38)");
    ctx.fillStyle = side;
    ctx.fill();
    // soft shadow line along the top edge (under the chin/neck)
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.lineWidth = Math.max(2, h * 0.006);
    ctx.beginPath();
    traceTop(true);
    ctx.stroke();
    ctx.restore();
  };

  if (cloth.startsWith("shirt")) {
    const color = cloth === "shirt-white" ? "#f2f4f6" : "#7fb2dd";
    body(color);
    // collar
    poly(
      [
        [cx - neckHalf * 0.85, neckY],
        [cx - 4, centerY],
        [cx - neckHalf * 0.34, centerY + h * 0.055],
      ],
      shade(color, -18)
    );
    poly(
      [
        [cx + neckHalf * 0.85, neckY],
        [cx + 4, centerY],
        [cx + neckHalf * 0.34, centerY + h * 0.055],
      ],
      shade(color, -18)
    );
    // button line + buttons
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.beginPath();
    ctx.moveTo(cx, centerY + h * 0.02);
    ctx.lineTo(cx, h);
    ctx.stroke();
    ctx.fillStyle = "rgba(60,60,60,.8)";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, centerY + h * (0.065 + i * 0.055), Math.max(2.5, w * 0.008), 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  const isBlazer = cloth.startsWith("blazer");
  const coat =
    cloth === "suit-black"
      ? "#1c1c22"
      : cloth === "suit-navy"
        ? "#1a2a54"
        : cloth === "suit-grey"
          ? "#4a4a52"
          : cloth === "blazer-maroon"
            ? "#5e1e2c"
            : "#14555a";
  const tie =
    cloth === "suit-black" ? "#a5202a" : cloth === "suit-navy" ? "#2a5fb5" : "#222228";
  body(coat);
  // inner shirt / top V
  const vHalf = neckHalf * (isBlazer ? 0.95 : 0.82);
  poly(
    [
      [cx - vHalf, neckY + h * 0.006],
      [cx, centerY],
      [cx + vHalf, neckY + h * 0.006],
      [cx, h],
    ],
    isBlazer ? "#f3e9e2" : "#f2f4f6"
  );
  // lapels
  poly(
    [
      [cx - neckHalf, neckY],
      [cx - neckHalf * 0.24, centerY],
      [cx - w * 0.01, centerY + h * 0.16],
      [cx - neckHalf * 0.88, neckY + h * 0.11],
    ],
    shade(coat, -26)
  );
  poly(
    [
      [cx + neckHalf, neckY],
      [cx + neckHalf * 0.24, centerY],
      [cx + w * 0.01, centerY + h * 0.16],
      [cx + neckHalf * 0.88, neckY + h * 0.11],
    ],
    shade(coat, -26)
  );
  if (isBlazer) {
    // simple necklace arc
    ctx.strokeStyle = "rgba(180,140,60,.9)";
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.beginPath();
    ctx.arc(cx, centerY - h * 0.02, neckHalf * 0.62, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();
  } else {
    // shirt collar + tie (knot sits at the centre dip, below the chin)
    poly(
      [
        [cx - vHalf, neckY + h * 0.004],
        [cx - 4, centerY],
        [cx - neckHalf * 0.32, centerY + h * 0.055],
      ],
      "#ffffff"
    );
    poly(
      [
        [cx + vHalf, neckY + h * 0.004],
        [cx + 4, centerY],
        [cx + neckHalf * 0.32, centerY + h * 0.055],
      ],
      "#ffffff"
    );
    const tw = Math.max(7, w * 0.024);
    poly(
      [
        [cx - tw, centerY],
        [cx + tw, centerY],
        [cx + tw * 0.62, centerY + h * 0.046],
        [cx - tw * 0.62, centerY + h * 0.046],
      ],
      tie
    );
    poly(
      [
        [cx - tw * 0.62, centerY + h * 0.046],
        [cx + tw * 0.62, centerY + h * 0.046],
        [cx + tw * 1.25, h],
        [cx - tw * 1.25, h],
      ],
      shade(tie, -12)
    );
  }
}

export default function PassportTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileRef = useRef<File | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [autoCrop, setAutoCrop] = useState<Crop | null>(null);
  const [face, setFace] = useState<Face | null>(null);
  const [status, setStatus] = useState("");
  const [bg, setBg] = useState<BgChoice>("white");
  const [customColor, setCustomColor] = useState("#ffffff");
  const [cloth, setCloth] = useState<Cloth>("none");
  const [enhance, setEnhance] = useState(true);
  // Guides off by default (they confused users on the face); they are a
  // preview-only aid and are never drawn into downloads (withGuides=false).
  const [guides, setGuides] = useState(false);
  const [bgRemoved, setBgRemoved] = useState(false);
  const [bgBusy, setBgBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const bgColor = bg === "custom" ? customColor : BG_COLORS[bg];

  function drawTo(ctx: CanvasRenderingContext2D, w: number, h: number, withGuides: boolean) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    const img = imgRef.current;
    if (img && crop) {
      ctx.save();
      if (enhance) ctx.filter = "brightness(1.05) contrast(1.06) saturate(1.05)";
      ctx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
      ctx.restore();
      // chin / face width in output coords, for the clothes overlay.
      // The detector box bottom sits at the chin, so chin = box bottom
      // (adding extra pushed the suit down into a thin strip). Computed
      // from the current crop, so manual zoom/drag keeps the overlay in
      // place. Without a detected face, assume the chin is at 0.64h.
      let chinY = h * 0.64;
      let faceW = w * 0.55;
      if (face) {
        chinY = ((face.y + face.h - crop.y) / crop.h) * h;
        faceW = (face.w / crop.w) * w;
      }
      drawCloth(ctx, w, h, chinY, faceW, cloth);
    }
    if (withGuides) {
      ctx.save();
      ctx.strokeStyle = "rgba(10,107,58,.85)";
      ctx.lineWidth = Math.max(2, w / 160);
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.42, w * 0.3, h * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.4);
      ctx.lineTo(w * 0.88, h * 0.4);
      ctx.stroke();
      ctx.restore();
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawTo(ctx, PW, PH, guides);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPhoto, crop, face, bg, customColor, cloth, enhance, guides]);

  function centerCrop(img: HTMLImageElement): Crop {
    const ch = Math.min(img.naturalHeight, (img.naturalWidth * PH) / PW);
    const cw = (ch * PW) / PH;
    return {
      x: (img.naturalWidth - cw) / 2,
      y: Math.max(0, img.naturalHeight * 0.05),
      w: cw,
      h: ch,
    };
  }

  // Passport-rule crop from a detected face box: head (crown to chin) is
  // ~1.65x the detector box height; target head = 68% of photo height,
  // small margin above the hair, face centered.
  function cropFromFace(img: HTMLImageElement, f: Face): Crop {
    let ch = (f.h * 1.65) / 0.68;
    let cw = (ch * PW) / PH;
    if (cw > img.naturalWidth * 1.15) {
      cw = img.naturalWidth * 1.15;
      ch = (cw * PH) / PW;
    }
    const cx = f.x + f.w / 2;
    const hairTop = f.y - 0.58 * f.h;
    return { x: cx - cw / 2, y: hairTop - 0.07 * ch, w: cw, h: ch };
  }

  async function detectFace(img: HTMLImageElement): Promise<Face | null> {
    const w = window as unknown as { faceapi?: any };
    if (!w.faceapi) {
      await new Promise<void>((resolve, reject) => {
        const s = document.createElement("script");
        s.src = FACE_LIB;
        s.onload = () => resolve();
        s.onerror = () => reject(new Error("lib"));
        document.head.appendChild(s);
      });
    }
    const faceapi = w.faceapi;
    if (!faceapi.nets.tinyFaceDetector.isLoaded) {
      await faceapi.nets.tinyFaceDetector.loadFromUri(FACE_WEIGHTS);
    }
    // Detect on a downscaled copy (max 1024px) for speed, scale box back.
    const scale = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const dets = await faceapi.detectAllFaces(
      c,
      new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.4 })
    );
    if (!dets.length) return null;
    const d = dets.reduce((a: any, b: any) =>
      b.box.width * b.box.height > a.box.width * a.box.height ? b : a
    );
    return {
      x: d.box.x / scale,
      y: d.box.y / scale,
      w: d.box.width / scale,
      h: d.box.height / scale,
      score: d.score,
    };
  }

  async function onFile(file: File) {
    setError("");
    setDoneMsg("");
    setBgRemoved(false);
    setCloth("none");
    if (!file.type.startsWith("image/")) {
      setError("Yeh photo nahi lag rahi. JPG ya PNG photo select karein.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("Photo bohat bari hai (20 MB se zyada). Chhoti photo try karein.");
      return;
    }
    fileRef.current = file;
    const img = new Image();
    img.onload = async () => {
      imgRef.current = img;
      const cc = centerCrop(img);
      setCrop(cc);
      setAutoCrop(cc);
      setFace(null);
      setHasPhoto(true);
      setStatus("Chehra khud dhoondha ja raha hai… (automatic crop)");
      try {
        const f = await detectFace(img);
        if (f) {
          const ac = cropFromFace(img, f);
          setFace(f);
          setCrop(ac);
          setAutoCrop(ac);
          setStatus(
            `✅ Chehra mil gaya (${Math.round(f.score * 100)}% confidence) — photo automatic passport size mein set ho gayi hai. Chahein to neeche se kapray/background badal lein, ya drag/zoom se thora adjust kar lein.`
          );
        } else {
          setStatus(
            "Chehra wazeh nahi mila, is liye photo center se set ki hai. Drag aur zoom se chehra guide ke andar layein, ya saaf seedhi photo try karein."
          );
        }
      } catch {
        setStatus(
          "Automatic chehra detection load nahi ho saka (internet check karein). Photo center se set hai — drag aur zoom se adjust kar lein."
        );
      }
    };
    img.onerror = () => setError("Photo khul nahi saki. Doosri photo try karein.");
    img.src = URL.createObjectURL(file);
  }

  // Picking clothes needs the chin position. If face detection failed when
  // the photo was loaded, retry it now (crop stays where the user put it;
  // only the overlay placement improves).
  async function pickCloth(value: Cloth) {
    setCloth(value);
    if (value !== "none" && !face && imgRef.current) {
      try {
        const f = await detectFace(imgRef.current);
        if (f) setFace(f);
      } catch {
        // keep the fallback chin position
      }
    }
  }

  async function removeBgAI() {
    const file = fileRef.current;
    if (!file || bgBusy) return;
    setError("");
    setBgBusy(true);
    setStatus(
      "AI background remove ho raha hai… Pehli dafa model download hota hai (takreeban 42 MB, WiFi behtar hai), phir cache ho jata hai. Photo browser se bahar nahi jati."
    );
    try {
      const importModule = new Function("u", "return import(u)") as (
        u: string
      ) => Promise<{
        removeBackground?: (img: Blob, config: unknown) => Promise<Blob>;
        default?: (img: Blob, config: unknown) => Promise<Blob>;
      }>;
      const mod = await importModule(BG_LIB);
      const removeBackground = mod.removeBackground || mod.default;
      if (!removeBackground) throw new Error("lib");
      const config = {
        publicPath: `${window.location.origin}/api/bg-model/`,
        model: "isnet_quint8",
        proxyToWorker: false,
        output: { format: "image/png", quality: 1, type: "foreground" },
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(100, Math.round((current / total) * 100));
            setStatus(
              key.includes("fetch") || key.includes("download")
                ? `AI model download ho raha hai… ${pct}% (sirf pehli dafa)`
                : `Background remove ho raha hai… ${pct}%`
            );
          }
        },
      };
      let blob: Blob | null = null;
      let lastErr: unknown = null;
      for (let attempt = 1; attempt <= 3 && !blob; attempt++) {
        try {
          if (attempt > 1) await new Promise((r) => setTimeout(r, 1500 * attempt));
          blob = await removeBackground(file, config);
        } catch (e) {
          lastErr = e;
        }
      }
      if (!blob) throw lastErr instanceof Error ? lastErr : new Error("fetch");
      const img = new Image();
      img.onload = () => {
        imgRef.current = img;
        setBgRemoved(true);
        setStatus(
          "✅ Background remove ho gaya — ab neeche se white/blue jo rang chunein ge, wohi background lagega."
        );
        // force redraw
        setCrop((c) => (c ? { ...c } : c));
      };
      img.src = URL.createObjectURL(blob);
    } catch {
      setError(
        "AI background remove nahi ho saka — internet check karke dobara try karein. Model sirf pehli dafa download hota hai."
      );
      setStatus("");
    } finally {
      setBgBusy(false);
    }
  }

  function makePhotoCanvas(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = PW;
    c.height = PH;
    drawTo(c.getContext("2d")!, PW, PH, false);
    return c;
  }

  function downloadCanvas(canvas: HTMLCanvasElement, name: string) {
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        setDoneMsg("Download ho gaya! File aap ke Downloads folder mein hai.");
      },
      "image/jpeg",
      0.95
    );
  }

  function downloadSingle() {
    if (!hasPhoto) return setError("Pehle photo select karein.");
    downloadCanvas(makePhotoCanvas(), "hisabyaar-passport-photo-35x45.jpg");
  }

  function downloadSheet(kind: "a4" | "4x6") {
    if (!hasPhoto) return setError("Pehle photo select karein.");
    const photo = makePhotoCanvas();
    const sheet = document.createElement("canvas");
    const cols = kind === "a4" ? 4 : 2;
    const rows = kind === "a4" ? 2 : 3;
    sheet.width = kind === "a4" ? 2480 : 1200;
    sheet.height = kind === "a4" ? 3508 : 1800;
    const ctx = sheet.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const gapX = (sheet.width - cols * PW) / (cols + 1);
    const gapY = kind === "a4" ? 90 : (sheet.height - rows * PH) / (rows + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = gapX + c * (PW + gapX);
        const y = gapY + r * (PH + gapY);
        ctx.drawImage(photo, x, y);
        ctx.strokeStyle = "#bbbbbb";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, PW, PH);
      }
    }
    downloadCanvas(
      sheet,
      kind === "a4"
        ? "hisabyaar-passport-photos-a4-8-copies.jpg"
        : "hisabyaar-passport-photos-4x6-6-copies.jpg"
    );
  }

  // Manual adjust (backup): drag moves the crop, slider zooms it.
  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    dragRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current || !crop) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.x) / rect.width) * crop.w;
    const dy = ((e.clientY - dragRef.current.y) / rect.height) * crop.h;
    dragRef.current = { x: e.clientX, y: e.clientY };
    setCrop((c) => (c ? { ...c, x: c.x - dx, y: c.y - dy } : c));
  }
  function onPointerUp() {
    dragRef.current = null;
  }
  const zoomVal = autoCrop && crop ? autoCrop.w / crop.w : 1;
  function onZoom(v: number) {
    if (!autoCrop || !crop) return;
    const nw = autoCrop.w / v;
    const nh = (nw * PH) / PW;
    const cx = crop.x + crop.w / 2;
    const cy = crop.y + crop.h / 2;
    setCrop({ x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh });
  }

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="passport-file">Apni photo select karein — baqi sab automatic</label>
        <input
          id="passport-file"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
        <p className="hint">
          Photo select karte hi chehra khud detect hokar 35×45mm passport size mein
          set ho jayega — zoom/drag ki zaroorat nahi. Photo server par upload nahi
          hoti, sab browser mein hota hai. Saaf, roshan, seedhi (front) photo best
          rehti hai.
        </p>
      </div>

      {status ? (
        <p aria-live="polite" style={{ fontWeight: 600 }}>
          {status}
        </p>
      ) : null}

      <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "flex-start" }}>
        <figure style={{ margin: 0 }}>
          <canvas
            ref={canvasRef}
            width={PW}
            height={PH}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              width: 220,
              height: Math.round((220 * PH) / PW),
              maxWidth: "70vw",
              border: "2px solid var(--border)",
              borderRadius: 8,
              touchAction: "none",
              cursor: hasPhoto ? "grab" : "default",
              background: "#fff",
            }}
            aria-label="Passport photo preview"
          />
          <figcaption className="hint">
            {hasPhoto
              ? "Automatic set hai. Zaroorat ho to drag karke thora adjust kar lein."
              : "Yahan 35×45mm photo ka preview aayega."}
          </figcaption>
        </figure>

        <div style={{ flex: "1 1 250px", minWidth: 230 }}>
          <div className="field">
            <label>Kapray (formal dress)</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {CLOTHES.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  disabled={!hasPhoto}
                  className={cloth === value ? "btn btn-small" : "btn btn-outline btn-small"}
                  onClick={() => pickCloth(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="hint">
              Ye kapray graphic overlay hain jo kandhon par lagte hain — asal kapray
              nahi badalte, is liye kuch photos par graphic saaf nazar aa sakta hai.
              Sarkari form ke liye asal formal kapron wali photo hi best hai.
            </p>
          </div>

          <div className="field">
            <label>Background</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-small"
                disabled={!hasPhoto || bgBusy || bgRemoved}
                onClick={removeBgAI}
              >
                {bgRemoved
                  ? "✅ Background remove ho gaya"
                  : bgBusy
                    ? "AI kaam kar raha hai…"
                    : "🤖 AI se Background Remove Karein"}
              </button>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {(
                [
                  ["white", "White"],
                  ["blue", "Blue"],
                  ["lightblue", "Halka Blue"],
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
            <p className="hint">
              Rang tab lagega jab AI se background remove kar lein. Pehli dafa AI model
              takreeban 42 MB download hota hai (WiFi behtar hai), phir cache ho jata
              hai.
            </p>
          </div>

          <div className="field">
            <label htmlFor="passport-zoom">Manual zoom (sirf zaroorat par)</label>
            <input
              id="passport-zoom"
              type="range"
              min={0.6}
              max={2.2}
              step={0.01}
              value={zoomVal}
              disabled={!hasPhoto}
              onChange={(e) => onZoom(parseFloat(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={enhance}
              onChange={(e) => setEnhance(e.target.checked)}
            />
            Auto roshni/contrast behtar karein
          </label>
          <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
            <input
              type="checkbox"
              checked={guides}
              onChange={(e) => setGuides(e.target.checked)}
            />
            Guide lines dikhayein (download mein nahi aati)
          </label>
          <p style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={!hasPhoto || !autoCrop}
              onClick={() => autoCrop && setCrop(autoCrop)}
            >
              🔄 Automatic setting par wapas layein
            </button>
          </p>
        </div>
      </div>

      {error ? (
        <p className="error-text" role="alert" style={{ marginTop: 12 }}>
          {error}
        </p>
      ) : null}
      {doneMsg ? (
        <p aria-live="polite" style={{ marginTop: 12, fontWeight: 600 }}>
          ✅ {doneMsg}
        </p>
      ) : null}

      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        <button className="btn btn-yellow" type="button" disabled={!hasPhoto} onClick={downloadSingle}>
          ⬇️ Ek Passport Photo Download (35×45mm, 413×531px)
        </button>
        <button className="btn" type="button" disabled={!hasPhoto} onClick={() => downloadSheet("a4")}>
          ⬇️ Print Sheet A4 — 8 Copies
        </button>
        <button className="btn btn-outline" type="button" disabled={!hasPhoto} onClick={() => downloadSheet("4x6")}>
          ⬇️ Print Sheet 4×6 inch — 6 Copies
        </button>
      </div>
      <p className="hint">
        Print sheet ko photo paper par 100% size (Actual size) mein print karein, phir
        lineon se kaat lein — har photo bilkul 35×45mm hogi.
      </p>
    </div>
  );
}
