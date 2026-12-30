"use client";

import { useRef, useState } from "react";

// OCR runs 100% in the visitor's browser (Tesseract.js from CDN on first use).
// The photo is never uploaded to any server.
const LIB_URL =
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";

type Lang = "eng" | "urd" | "eng+urd";

declare global {
  interface Window {
    Tesseract?: {
      recognize: (
        image: File,
        lang: string,
        opts: { logger?: (m: { status: string; progress: number }) => void }
      ) => Promise<{ data: { text: string; confidence: number } }>;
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

export default function OcrTool() {
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [lang, setLang] = useState<Lang>("eng");
  const [processing, setProcessing] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function processFile(file: File, useLang: Lang) {
    setError("");
    setText("");
    setConfidence(null);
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
      "Text parha ja raha hai… Pehli dafa language file download hoti hai, kuch waqt lag sakta hai. Photo aap ke mobile/PC se bahar nahi jati."
    );
    try {
      const Tesseract = await loadLib();
      const { data } = await Tesseract.recognize(file, useLang, {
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
      const clean = data.text.trim();
      if (!clean) {
        setError(
          "Photo mein text nahi mila. Saaf, roshan aur seedhi photo try karein — text bara aur wazeh ho to result behtar aata hai."
        );
      } else {
        setText(clean);
        setConfidence(Math.round(data.confidence));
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
          <option value="eng">English</option>
          <option value="urd">Urdu (اردو)</option>
          <option value="eng+urd">English + Urdu dono</option>
        </select>
        <p className="hint">
          HisabYaar Image to Text Converter — photo browser mein hi parhi jati hai,
          server par upload nahi hoti.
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
          </p>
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
