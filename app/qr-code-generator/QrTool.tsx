"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import qrcode from "qrcode-generator";

// Urdu/emoji text bhi sahi encode ho, is liye UTF-8 bytes use karein.
qrcode.stringToBytes = (s: string) => Array.from(new TextEncoder().encode(s));

type QrType = "link" | "whatsapp" | "wifi" | "text" | "phone" | "email";

const TYPES: { id: QrType; label: string }[] = [
  { id: "link", label: "Website Link" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "wifi", label: "WiFi" },
  { id: "text", label: "Text" },
  { id: "phone", label: "Phone Number" },
  { id: "email", label: "Email" },
];

function pkNumber(raw: string): string {
  let d = raw.replace(/[^\d]/g, "");
  if (d.startsWith("0092")) d = d.slice(2);
  if (d.startsWith("0")) d = "92" + d.slice(1);
  return d;
}

function wifiEscape(s: string): string {
  return s.replace(/([\\;,:"'])/g, "\\$1");
}

function luminance(hex: string): number {
  const c = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export default function QrTool() {
  const [type, setType] = useState<QrType>("link");
  const [link, setLink] = useState("https://hisabyaar.vercel.app");
  const [waNumber, setWaNumber] = useState("");
  const [waMsg, setWaMsg] = useState("");
  const [wifiName, setWifiName] = useState("");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiSec, setWifiSec] = useState("WPA");
  const [text, setText] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [fg, setFg] = useState("#064e2a");
  const [bg, setBg] = useState("#ffffff");
  const [logo, setLogo] = useState<string | null>(null);
  const [logoShape, setLogoShape] = useState<"round" | "square">("round");
  const [logoSize, setLogoSize] = useState(22);
  const [dlSize, setDlSize] = useState(1024);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const [logoReady, setLogoReady] = useState(0);

  const payload = useMemo(() => {
    switch (type) {
      case "link": {
        const v = link.trim();
        if (!v) return "";
        return /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : "https://" + v;
      }
      case "whatsapp": {
        const n = pkNumber(waNumber);
        if (!n) return "";
        return "https://wa.me/" + n + (waMsg.trim() ? "?text=" + encodeURIComponent(waMsg.trim()) : "");
      }
      case "wifi": {
        if (!wifiName.trim()) return "";
        const sec = wifiSec === "nopass" ? "nopass" : wifiSec;
        return `WIFI:T:${sec};S:${wifiEscape(wifiName.trim())};${sec === "nopass" ? "" : `P:${wifiEscape(wifiPass)};`}H:false;;`;
      }
      case "text":
        return text.trim();
      case "phone": {
        const n = pkNumber(phone);
        return n ? "tel:+" + n : "";
      }
      case "email": {
        const e = email.trim();
        if (!e) return "";
        return "mailto:" + e + (emailSubject.trim() ? "?subject=" + encodeURIComponent(emailSubject.trim()) : "");
      }
    }
  }, [type, link, waNumber, waMsg, wifiName, wifiPass, wifiSec, text, phone, email, emailSubject]);

  const qr = useMemo(() => {
    if (!payload) return null;
    try {
      const q = qrcode(0, "H"); // H = sab se zyada error correction, logo ke liye mehfooz
      q.addData(payload, "Byte");
      q.make();
      return q;
    } catch {
      return "too-long" as const;
    }
  }, [payload]);

  const contrast = useMemo(() => {
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }, [fg, bg]);

  function draw(canvas: HTMLCanvasElement, size: number) {
    if (!qr || qr === "too-long") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = size;
    canvas.height = size;
    const count = qr.getModuleCount();
    const quiet = 4;
    const cell = size / (count + quiet * 2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = fg;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!qr.isDark(r, c)) continue;
        const x = Math.floor((c + quiet) * cell);
        const y = Math.floor((r + quiet) * cell);
        const w = Math.ceil((c + quiet + 1) * cell) - x;
        const h = Math.ceil((r + quiet + 1) * cell) - y;
        ctx.fillRect(x, y, w, h);
      }
    }
    const img = logoImgRef.current;
    if (logo && img && img.complete && img.naturalWidth > 0) {
      const logoPx = (size * logoSize) / 100;
      const pad = logoPx * 0.12;
      const box = logoPx + pad * 2;
      const bx = (size - box) / 2;
      const by = (size - box) / 2;
      ctx.save();
      ctx.beginPath();
      if (logoShape === "round") ctx.arc(size / 2, size / 2, box / 2, 0, Math.PI * 2);
      else ctx.roundRect(bx, by, box, box, box * 0.12);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.clip();
      // cover-fit logo
      const scale = Math.max(logoPx / img.naturalWidth, logoPx / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      ctx.restore();
    }
  }

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, 640);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qr, fg, bg, logo, logoShape, logoSize, logoReady]);

  function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const img = new Image();
      img.onload = () => {
        logoImgRef.current = img;
        setLogo(url);
        setLogoReady((n) => n + 1);
      };
      img.src = url;
    };
    reader.readAsDataURL(f);
  }

  function downloadPng() {
    const canvas = document.createElement("canvas");
    draw(canvas, dlSize);
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `hisabyaar-qr-code-${dlSize}px.png`;
    a.click();
  }

  function downloadSvg() {
    if (!qr || qr === "too-long") return;
    const count = qr.getModuleCount();
    const quiet = 4;
    const total = count + quiet * 2;
    let path = "";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) path += `M${c + quiet} ${r + quiet}h1v1h-1z`;
      }
    }
    const logoPx = (total * logoSize) / 100;
    const pad = logoPx * 0.12;
    const box = logoPx + pad * 2;
    const bx = (total - box) / 2;
    const logoSvg =
      logo && logoImgRef.current
        ? `<clipPath id="lc">${logoShape === "round" ? `<circle cx="${total / 2}" cy="${total / 2}" r="${box / 2}"/>` : `<rect x="${bx}" y="${bx}" width="${box}" height="${box}" rx="${box * 0.12}"/>`}</clipPath>` +
          `<g clip-path="url(#lc)"><rect x="${bx}" y="${bx}" width="${box}" height="${box}" fill="${bg}"/>` +
          `<image href="${logo}" x="${(total - logoPx) / 2}" y="${(total - logoPx) / 2}" width="${logoPx}" height="${logoPx}" preserveAspectRatio="xMidYMid slice"/></g>`
        : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${dlSize}" height="${dlSize}"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${path}" fill="${fg}"/>${logoSvg}</svg>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.download = "hisabyaar-qr-code.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: "8px 14px",
    borderRadius: 999,
    border: "2px solid var(--green)",
    background: active ? "var(--green)" : "#fff",
    color: active ? "#fff" : "var(--green)",
    fontWeight: 700,
    cursor: "pointer",
    fontSize: ".92rem",
  });

  return (
    <div className="card">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {TYPES.map((t) => (
          <button key={t.id} type="button" style={tabStyle(type === t.id)} onClick={() => setType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {type === "link" && (
        <div className="field">
          <label>Website ka link</label>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="masalan: hisabyaar.vercel.app ya https://..." inputMode="url" />
          <p className="hint">Dukaan ki website, menu ya kisi bhi page ka link likhein.</p>
        </div>
      )}
      {type === "whatsapp" && (
        <>
          <div className="field">
            <label>WhatsApp number</label>
            <input value={waNumber} onChange={(e) => setWaNumber(e.target.value)} placeholder="masalan: 0335-9635567" inputMode="tel" />
          </div>
          <div className="field">
            <label>Pehla message (optional)</label>
            <input value={waMsg} onChange={(e) => setWaMsg(e.target.value)} placeholder="masalan: Assalam o Alaikum, mujhe order karna hai" />
            <p className="hint">Scan karne walay ke WhatsApp mein ye message pehle se likha aayega.</p>
          </div>
        </>
      )}
      {type === "wifi" && (
        <>
          <div className="field">
            <label>WiFi ka naam (SSID)</label>
            <input value={wifiName} onChange={(e) => setWifiName(e.target.value)} placeholder="masalan: MyHomeWiFi" />
          </div>
          <div className="grid-2">
            <div className="field">
              <label>WiFi password</label>
              <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="WiFi ka password" />
            </div>
            <div className="field">
              <label>Security type</label>
              <select value={wifiSec} onChange={(e) => setWifiSec(e.target.value)}>
                <option value="WPA">WPA / WPA2 (aam)</option>
                <option value="WEP">WEP (purana)</option>
                <option value="nopass">Password nahi hai</option>
              </select>
            </div>
          </div>
          <p className="hint">Mehman scan karega to baghair password likhe WiFi connect ho jayega.</p>
        </>
      )}
      {type === "text" && (
        <div className="field">
          <label>Text likhein</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Jo text QR scan karne par dikhana hai" />
        </div>
      )}
      {type === "phone" && (
        <div className="field">
          <label>Phone number</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="masalan: 0335-9635567" inputMode="tel" />
          <p className="hint">Scan karte hi call karne ka option aayega.</p>
        </div>
      )}
      {type === "email" && (
        <>
          <div className="field">
            <label>Email address</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="masalan: shop@example.com" inputMode="email" />
          </div>
          <div className="field">
            <label>Subject (optional)</label>
            <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="masalan: Order ke baray mein" />
          </div>
        </>
      )}

      <div className="grid-2">
        <div className="field">
          <label>QR ka rang</label>
          <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} style={{ height: 48, padding: 4 }} />
        </div>
        <div className="field">
          <label>Background ka rang</label>
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} style={{ height: 48, padding: 4 }} />
        </div>
      </div>
      {contrast < 3 && (
        <p className="error-text">
          ⚠️ Dono rang bohat milte julte hain — QR scan mein masla ho sakta hai. Gehra QR aur halka background rakhein.
        </p>
      )}

      <div className="grid-2">
        <div className="field">
          <label>Beech mein logo (optional)</label>
          <input type="file" accept="image/*" onChange={onLogo} />
          {logo && (
            <button
              type="button"
              className="btn btn-outline btn-small"
              style={{ marginTop: 8 }}
              onClick={() => {
                setLogo(null);
                logoImgRef.current = null;
              }}
            >
              Logo hata dein
            </button>
          )}
        </div>
        <div className="field">
          <label>Logo ki shape</label>
          <select value={logoShape} onChange={(e) => setLogoShape(e.target.value as "round" | "square")}>
            <option value="round">Gol (round)</option>
            <option value="square">Chokor (square)</option>
          </select>
          <label style={{ marginTop: 10 }}>Logo ka size: {logoSize}%</label>
          <input type="range" min={12} max={30} value={logoSize} onChange={(e) => setLogoSize(Number(e.target.value))} />
        </div>
      </div>

      <div style={{ textAlign: "center", margin: "10px 0" }}>
        {qr && qr !== "too-long" ? (
          <canvas
            ref={canvasRef}
            style={{ width: "min(320px, 100%)", height: "auto", border: "1px solid var(--border)", borderRadius: 12 }}
            aria-label="QR code preview"
          />
        ) : (
          <p className="hint" style={{ padding: "40px 0" }}>
            {qr === "too-long"
              ? "⚠️ Data bohat lamba hai, QR mein nahi sama raha. Thora chota text/link likhein."
              : "Upar data likhein, QR code yahan ban jayega."}
          </p>
        )}
        {payload && qr !== "too-long" && (
          <p className="hint" style={{ wordBreak: "break-all" }}>
            QR ke andar ye data hai: <strong>{payload}</strong>
          </p>
        )}
      </div>

      <div className="grid-2">
        <div className="field">
          <label>Download size (HD)</label>
          <select value={dlSize} onChange={(e) => setDlSize(Number(e.target.value))}>
            <option value={512}>512 × 512 px</option>
            <option value={1024}>1024 × 1024 px (HD)</option>
            <option value={2048}>2048 × 2048 px (print quality)</option>
          </select>
        </div>
        <div className="field" style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
          <button type="button" className="btn" disabled={!qr || qr === "too-long"} onClick={downloadPng}>
            PNG Download
          </button>
          <button type="button" className="btn btn-outline" disabled={!qr || qr === "too-long"} onClick={downloadSvg}>
            SVG Download
          </button>
        </div>
      </div>
      <p className="hint">
        Sab kuch aap ke browser mein banta hai — number, password ya logo server par upload nahi hota.
        Print karne se pehle phone se scan karke check kar lein.
      </p>
    </div>
  );
}
