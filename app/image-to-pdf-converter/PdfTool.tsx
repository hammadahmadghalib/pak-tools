"use client";
import { useEffect, useRef, useState } from "react";
import { buildPdf, jpegExifOrientation, type PdfImage } from "./pdf";

type Item = {
  id: number;
  file: File;
  url: string;
  width: number;
  height: number;
  rotation: 0 | 90 | 180 | 270;
};

function kb(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

let nextId = 1;

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return createImageBitmap(file);
  }
}

export default function PdfTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [pageSize, setPageSize] = useState<"a4" | "letter">("a4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = useState<"none" | "small" | "large">("small");
  const [quality, setQuality] = useState<"high" | "medium">("high");
  const [result, setResult] = useState<{ url: string; size: number; pages: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<Item[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url));
    };
  }, []);

  const addFiles = async (files: FileList | File[] | null | undefined) => {
    if (!files) return;
    setError("");
    setResult(null);
    const list = Array.from(files);
    const added: Item[] = [];
    for (const f of list) {
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
        setError(`"${f.name}" JPG/PNG/WebP nahi hai, woh shamil nahi ki.`);
        continue;
      }
      if (f.size > 30 * 1024 * 1024) {
        setError(`"${f.name}" 30 MB se bari hai, woh shamil nahi ki.`);
        continue;
      }
      try {
        const bmp = await decode(f);
        added.push({
          id: nextId++,
          file: f,
          url: URL.createObjectURL(f),
          width: bmp.width,
          height: bmp.height,
          rotation: 0,
        });
        bmp.close();
      } catch {
        setError(`"${f.name}" khul nahi saki, woh shamil nahi ki.`);
      }
    }
    if (added.length) {
      setItems((prev) => [...prev, ...added].slice(0, 50));
    }
  };

  const move = (id: number, dir: -1 | 1) => {
    setResult(null);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      const swap = idx + dir;
      if (idx < 0 || swap < 0 || swap >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[swap]] = [copy[swap], copy[idx]];
      return copy;
    });
  };

  const remove = (id: number) => {
    setResult(null);
    setItems((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const rotate = (id: number) => {
    setResult(null);
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, rotation: ((i.rotation + 90) % 360) as Item["rotation"] } : i
      )
    );
  };

  const totalBytes = items.reduce((s, i) => s + i.file.size, 0);
  // Rough estimate only: high keeps JPG bytes as-is; medium re-encodes
  // smaller. Actual size is shown after the PDF is made.
  const estimate =
    quality === "high" ? totalBytes + items.length * 1024 : Math.round(totalBytes * 0.4) + items.length * 1024;

  const makePdf = async () => {
    if (!items.length) return;
    setBusy(true);
    setError("");
    try {
      const images: PdfImage[] = [];
      for (const item of items) {
        const isJpeg = item.file.type === "image/jpeg";
        if (isJpeg && item.rotation === 0 && quality === "high") {
          const bytes = new Uint8Array(await item.file.arrayBuffer());
          // Embed the original JPG untouched (100% same photo) unless
          // EXIF says it is rotated, which PDF viewers would ignore.
          if (jpegExifOrientation(bytes) === 1) {
            images.push({ jpeg: bytes, width: item.width, height: item.height });
            continue;
          }
        }
        const bmp = await decode(item.file);
        const rotated = item.rotation === 90 || item.rotation === 270;
        const srcW = rotated ? bmp.height : bmp.width;
        const srcH = rotated ? bmp.width : bmp.height;
        const maxDim = quality === "high" ? 2480 : 1600;
        const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
        const w = Math.max(1, Math.round(srcW * scale));
        const h = Math.max(1, Math.round(srcH * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas supported nahi hai.");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.translate(w / 2, h / 2);
        ctx.rotate((item.rotation * Math.PI) / 180);
        // Draw at scaled source size, centered; rotation applied above.
        const drawW = bmp.width * scale;
        const drawH = bmp.height * scale;
        ctx.drawImage(bmp, -drawW / 2, -drawH / 2, drawW, drawH);
        bmp.close();
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality === "high" ? 0.92 : 0.72)
        );
        if (!blob) throw new Error(`"${item.file.name}" convert nahi ho saki.`);
        images.push({
          jpeg: new Uint8Array(await blob.arrayBuffer()),
          width: w,
          height: h,
        });
      }
      const pdf = buildPdf(images, {
        pageSize,
        orientation,
        marginPt: margin === "none" ? 0 : margin === "small" ? 36 : 72,
      });
      const blob = new Blob([pdf.buffer as ArrayBuffer], { type: "application/pdf" });
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url: URL.createObjectURL(blob), size: blob.size, pages: images.length };
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "PDF banane mein masla aaya.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div
        className={`drop-zone${drag ? " drag" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Photos select karein"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
      >
        <div style={{ fontSize: "2.2rem" }} aria-hidden>📄</div>
        <strong>Photos yahan drag karein ya click karke select karein</strong>
        <p className="hint">
          JPG, PNG, WebP — ek saath bohat si photos. 🔒 Photos aap ke browser mein hi
          PDF banti hain, server par upload nahi hoti — CNIC aur documents ke liye mehfooz.
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }}
      />
      {error ? <p className="error-text">{error}</p> : null}

      {items.length ? (
        <>
          <p>
            <strong>{items.length} photo{items.length > 1 ? "s" : ""}</strong> — kul {kb(totalBytes)}.
            Order upar/neeche se badlein, har photo ek page par aayegi.
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
              gap: 12,
            }}
          >
            {items.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: 8,
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    height: 130,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    background: "#f4f8f5",
                    borderRadius: 8,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={`Photo ${idx + 1}`}
                    style={{
                      maxWidth: "100%",
                      maxHeight: 130,
                      transform: `rotate(${item.rotation}deg) scale(${item.rotation === 90 || item.rotation === 270 ? 0.72 : 1})`,
                    }}
                  />
                </div>
                <p className="hint" style={{ wordBreak: "break-all" }}>
                  {idx + 1}. {item.file.name} ({kb(item.file.size)})
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  <button type="button" className="btn btn-outline btn-small" onClick={() => move(item.id, -1)} disabled={idx === 0} aria-label="Upar karein">⬆️</button>
                  <button type="button" className="btn btn-outline btn-small" onClick={() => move(item.id, 1)} disabled={idx === items.length - 1} aria-label="Neeche karein">⬇️</button>
                  <button type="button" className="btn btn-outline btn-small" onClick={() => rotate(item.id)} aria-label="Photo ghumayein">🔄</button>
                  <button type="button" className="btn btn-danger btn-small" onClick={() => remove(item.id)} aria-label="Photo delete karein">🗑️</button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid-2" style={{ marginTop: 16 }}>
            <div className="field">
              <label htmlFor="psize">Page size</label>
              <select id="psize" value={pageSize} onChange={(e) => { setPageSize(e.target.value as typeof pageSize); setResult(null); }}>
                <option value="a4">A4 (Pakistan mein aam)</option>
                <option value="letter">Letter</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="orient">Page ki simt (orientation)</label>
              <select id="orient" value={orientation} onChange={(e) => { setOrientation(e.target.value as typeof orientation); setResult(null); }}>
                <option value="auto">Auto — photo ke hisaab se</option>
                <option value="portrait">Portrait (khara page)</option>
                <option value="landscape">Landscape (leta page)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="margin">Margin (kinare ki khaali jagah)</label>
              <select id="margin" value={margin} onChange={(e) => { setMargin(e.target.value as typeof margin); setResult(null); }}>
                <option value="none">Bilkul nahi — photo poora page</option>
                <option value="small">Chota margin (recommended)</option>
                <option value="large">Bara margin</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="qual">Quality</label>
              <select id="qual" value={quality} onChange={(e) => { setQuality(e.target.value as typeof quality); setResult(null); }}>
                <option value="high">High — asal photo jaisi quality</option>
                <option value="medium">Medium — file size chota (WhatsApp/email)</option>
              </select>
              <p className="hint">PDF ka andaza size: takreeban {kb(estimate)}</p>
            </div>
          </div>

          <p>
            <button type="button" className="btn" onClick={() => void makePdf()} disabled={busy}>
              {busy ? "PDF ban rahi hai…" : `📄 PDF Banayein (${items.length} page${items.length > 1 ? "s" : ""})`}
            </button>
          </p>
        </>
      ) : null}

      {result ? (
        <div className="result" aria-live="polite">
          <div>PDF tayyar hai</div>
          <div className="big">{result.pages} pages • {kb(result.size)}</div>
          <p>
            <a className="btn" href={result.url} download="hisabyaar-photos.pdf">
              ⬇️ PDF Download Karein
            </a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
