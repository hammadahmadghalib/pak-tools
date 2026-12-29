"use client";

import { useEffect, useRef, useState } from "react";

// 100% client-side canvas tool. Photo never leaves the browser.
// Passport size 35x45mm at 300dpi = 413x531px.
const PW = 413;
const PH = 531;

type BgChoice = "white" | "blue" | "lightblue" | "custom";
const BG_COLORS: Record<Exclude<BgChoice, "custom">, string> = {
  white: "#ffffff",
  blue: "#2b6cb0",
  lightblue: "#cfe8f7",
};

export default function PassportTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [bg, setBg] = useState<BgChoice>("white");
  const [customColor, setCustomColor] = useState("#ffffff");
  const [guides, setGuides] = useState(true);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const bgColor = bg === "custom" ? customColor : BG_COLORS[bg];

  function drawTo(ctx: CanvasRenderingContext2D, w: number, h: number, withGuides: boolean) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
    const img = imgRef.current;
    if (img) {
      const cover = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const scale = cover * zoom;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (w - dw) / 2 + offset.x * (w / PW);
      const dy = (h - dh) / 2 + offset.y * (h / PH);
      ctx.drawImage(img, dx, dy, dw, dh);
    }
    if (withGuides) {
      ctx.save();
      ctx.strokeStyle = "rgba(10,107,58,.85)";
      ctx.lineWidth = Math.max(2, w / 160);
      ctx.setLineDash([8, 6]);
      // Face oval guide + eye line (preview only, never in downloads)
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.42, w * 0.30, h * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h * 0.40);
      ctx.lineTo(w * 0.88, h * 0.40);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.78);
      ctx.lineTo(w * 0.92, h * 0.78);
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
  }, [hasPhoto, zoom, offset, bg, customColor, guides]);

  function onFile(file: File) {
    setError("");
    setDoneMsg("");
    if (!file.type.startsWith("image/")) {
      setError("Yeh photo nahi lag rahi. JPG ya PNG photo select karein.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("Photo bohat bari hai (20 MB se zyada). Chhoti photo try karein.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setHasPhoto(true);
    };
    img.onerror = () => setError("Photo khul nahi saki. Doosri photo try karein.");
    img.src = url;
  }

  function makePhotoCanvas(): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = PW;
    c.height = PH;
    const ctx = c.getContext("2d")!;
    drawTo(ctx, PW, PH, false);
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
    // A4 @300dpi = 2480x3508 (8 copies, 4x2), 4x6 inch @300dpi = 1200x1800 (6 copies, 2x3)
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

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    dragRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dragRef.current || !hasPhoto) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = PW / rect.width;
    const sy = PH / rect.height;
    const dx = (e.clientX - dragRef.current.x) * sx;
    const dy = (e.clientY - dragRef.current.y) * sy;
    dragRef.current = { x: e.clientX, y: e.clientY };
    setOffset((o) => ({ x: o.x + dx, y: o.y + dy }));
  }
  function onPointerUp() {
    dragRef.current = null;
  }

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="passport-file">Apni photo select karein</label>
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
          Photo server par upload nahi hoti — sab kuch browser mein hota hai. Saaf,
          roshan aur seedhi (front) photo best rehti hai.
        </p>
      </div>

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
            aria-label="Passport photo preview — photo ko drag karke sahi jagah par layein"
          />
          <figcaption className="hint">
            {hasPhoto
              ? "Photo ko ungli/mouse se drag karein, chehra green guide ke andar rakhein."
              : "Yahan 35×45mm photo ka preview aayega."}
          </figcaption>
        </figure>

        <div style={{ flex: "1 1 240px", minWidth: 230 }}>
          <div className="field">
            <label htmlFor="passport-zoom">Zoom (photo bara/chhota karein)</label>
            <input
              id="passport-zoom"
              type="range"
              min={0.6}
              max={3}
              step={0.01}
              value={zoom}
              disabled={!hasPhoto}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>
          <div className="field">
            <label>Background rang</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              {(
                [
                  ["white", "White"],
                  ["blue", "Blue"],
                  ["lightblue", "Halka Blue"],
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
              Rang transparent photo ke peeche aur khali jagah par lagta hai. Background
              badalna ho to pehle hamaray Background Remover se photo transparent kar
              lein, phir yahan white/blue laga lein.
            </p>
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={guides}
              onChange={(e) => setGuides(e.target.checked)}
            />
            Chehray ki guide lines dikhayein (download mein nahi aati)
          </label>
          <p style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={!hasPhoto}
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
            >
              Photo center par wapas layein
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
