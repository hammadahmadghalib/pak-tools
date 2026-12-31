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
  // Collar sits at the base of the neck (a neck-length below the chin);
  // a drawn neck in the sampled skin tone bridges chin to collar.
  const neckY = Math.max(h * 0.42, Math.min(h * 0.82, chinY + h * 0.058));
  const centerY = Math.max(neckY + h * 0.01, Math.min(h * 0.88, chinY + h * 0.07));
  const shoulderY = neckY + h * 0.004;
  const neckHalf = Math.max(w * 0.11, Math.min(w * 0.23, faceW * 0.27));
  return { neckY, centerY, shoulderY, neckHalf };
}

// Formal-clothes graphic overlay drawn over the shoulders. This is a drawn
// graphic, not a real clothes change — the page says so plainly. It is
// rendered with layered gradients, lapel/collar shading, fabric folds and a
// soft shadow under the chin so it reads as clothing, not a flat block.
function drawCloth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chinY: number,
  faceW: number,
  cloth: Cloth,
  neckColor = "#c89878"
) {
  if (cloth === "none") return;
  const cx = w / 2;
  const { neckY, centerY, shoulderY, neckHalf } = clothGeometry(w, h, chinY, faceW);
  const edgeY = shoulderY;

  // --- small drawing helpers ---------------------------------------------
  const path = (pts: [number, number][], close = true) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    if (close) ctx.closePath();
  };
  const poly = (pts: [number, number][], fill: string | CanvasGradient) => {
    path(pts);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  // vertical gradient between two shades of a base colour
  const vGrad = (color: string, top: number, bottom: number, y0 = neckY, y1 = h) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, shade(color, top));
    g.addColorStop(0.55, shade(color, Math.round((top + bottom) / 2)));
    g.addColorStop(1, shade(color, bottom));
    return g;
  };
  // soft blurred stroke, for fabric folds and shadows
  const softLine = (
    pts: [number, number][],
    color: string,
    width: number,
    blur: number
  ) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke();
    ctx.restore();
  };
  // deterministic fine grain so the fabric is not perfectly flat
  const grain = (alpha: number) => {
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const n = Math.round((w * h) / 260);
    for (let i = 0; i < n; i++) {
      const x = rnd() * w;
      const y = neckY + rnd() * (h - neckY);
      ctx.fillStyle =
        rnd() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(x, y, 1.4, 1.4);
    }
  };
  // Top edge: shoulder tips lower at the sides, rising in a natural slope
  // to the sides of the neck, then dipping in the centre to just below
  // the chin so the collar hugs the neck instead of cutting across it.
  const traceTop = (moveFirst: boolean) => {
    if (moveFirst) ctx.moveTo(0, edgeY);
    ctx.bezierCurveTo(
      w * 0.08, neckY - h * 0.03,
      cx - neckHalf * 1.7, neckY - h * 0.062,
      cx - neckHalf, neckY - h * 0.032
    );
    ctx.quadraticCurveTo(cx - neckHalf * 0.5, centerY - h * 0.006, cx, centerY);
    ctx.quadraticCurveTo(cx + neckHalf * 0.5, centerY - h * 0.006, cx + neckHalf, neckY - h * 0.032);
    ctx.bezierCurveTo(
      cx + neckHalf * 1.7, neckY - h * 0.062,
      w * 0.92, neckY - h * 0.03,
      w, edgeY
    );
  };
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, edgeY);
    traceTop(false);
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  // Jacket/shirt body: light falls from upper centre, sides and bottom
  // fall into shadow, shoulders get a soft highlight, folds drape down.
  const body = (color: string, light = 26) => {
    bodyPath();
    ctx.fillStyle = vGrad(color, light, -30);
    ctx.fill();
    ctx.save();
    bodyPath();
    ctx.clip();
    // radial light from above the chest
    const rg = ctx.createRadialGradient(cx, neckY, w * 0.05, cx, neckY, w * 0.95);
    rg.addColorStop(0, "rgba(255,255,255,.07)");
    rg.addColorStop(0.55, "rgba(255,255,255,0)");
    rg.addColorStop(1, "rgba(0,0,0,.18)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, neckY, w, h - neckY);
    // side fall-off (arms/sides in shadow)
    const side = ctx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, "rgba(0,0,0,.42)");
    side.addColorStop(0.18, "rgba(0,0,0,.05)");
    side.addColorStop(0.5, "rgba(0,0,0,0)");
    side.addColorStop(0.82, "rgba(0,0,0,.05)");
    side.addColorStop(1, "rgba(0,0,0,.42)");
    ctx.fillStyle = side;
    ctx.fillRect(0, neckY, w, h - neckY);
    // drape folds: dark crease + light ridge beside it, both sides
    const fold = (sx: number, dir: number) => {
      softLine(
        [[sx, neckY + h * 0.14], [sx + dir * w * 0.035, neckY + h * 0.28], [sx + dir * w * 0.02, h]],
        "rgba(0,0,0,.07)", w * 0.03, w * 0.055
      );
      softLine(
        [[sx + dir * w * 0.04, neckY + h * 0.14], [sx + dir * w * 0.075, neckY + h * 0.28], [sx + dir * w * 0.06, h]],
        "rgba(255,255,255,.05)", w * 0.02, w * 0.04
      );
    };
    fold(w * 0.13, 1);
    fold(w * 0.87, -1);
    grain(0.05);
    ctx.restore();
  };
  // Soft shadow the chin/neck casts onto the collar — this is what joins
  // the clothes to the neck instead of a hard cut line.
  const neckShadow = (strength = 0.34) => {
    ctx.save();
    const g = ctx.createRadialGradient(cx, centerY - h * 0.01, 2, cx, centerY - h * 0.01, neckHalf * 1.5);
    g.addColorStop(0, `rgba(30,18,12,${strength})`);
    g.addColorStop(0.6, `rgba(30,18,12,${strength * 0.45})`);
    g.addColorStop(1, "rgba(30,18,12,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, centerY, neckHalf * 1.5, h * 0.055, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();
  };
  const button = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
    g.addColorStop(0, shade(color, 46));
    g.addColorStop(1, shade(color, -30));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  };


  // Drawn neck in the sampled skin tone, from under the jaw to the collar,
  // shaded at the sides with a jaw shadow — joins head to clothes.
  const drawNeck = () => {
    const topY = Math.min(chinY - h * 0.014, neckY - h * 0.04);
    const botY = centerY + h * 0.03;
    const topHalf = neckHalf * 0.76;
    const botHalf = neckHalf * 0.86;
    const g = ctx.createLinearGradient(cx - botHalf, 0, cx + botHalf, 0);
    g.addColorStop(0, shade(neckColor, -66));
    g.addColorStop(0.28, shade(neckColor, -44));
    g.addColorStop(0.5, shade(neckColor, -30));
    g.addColorStop(0.72, shade(neckColor, -44));
    g.addColorStop(1, shade(neckColor, -66));
    ctx.beginPath();
    ctx.moveTo(cx - topHalf, topY);
    ctx.quadraticCurveTo(cx - botHalf * 0.8, (topY + botY) / 2, cx - botHalf, botY);
    ctx.lineTo(cx + botHalf, botY);
    ctx.quadraticCurveTo(cx + botHalf * 0.8, (topY + botY) / 2, cx + topHalf, topY);
    ctx.quadraticCurveTo(cx, topY + h * 0.045, cx - topHalf, topY);
    ctx.closePath();
    ctx.fillStyle = g;
    // feathered edges so the drawn neck melts into the photo
    ctx.save();
    ctx.shadowColor = shade(neckColor, -34);
    ctx.shadowBlur = w * 0.028;
    ctx.fill();
    ctx.fill();
    ctx.restore();
    ctx.fill();
    // jaw shadow across the top of the neck
    const jg = ctx.createLinearGradient(0, topY, 0, topY + h * 0.045);
    jg.addColorStop(0, "rgba(40,22,14,.42)");
    jg.addColorStop(1, "rgba(40,22,14,0)");
    ctx.save();
    ctx.clip();
    ctx.fillStyle = jg;
    ctx.fillRect(cx - botHalf, topY, botHalf * 2, h * 0.05);
    ctx.restore();
  };

  // --- plain shirt ---------------------------------------------------------
  if (cloth.startsWith("shirt")) {
    const color = cloth === "shirt-white" ? "#eef1f4" : "#7fb2dd";
    body(color, cloth === "shirt-white" ? 10 : 30);
    drawNeck();
    // collar leaves with shading and a crisp edge
    const leaf = (dir: number) => {
      const pts: [number, number][] = [
        [cx + dir * neckHalf * 1.0, neckY - h * 0.028],
        [cx + dir * w * 0.012, centerY + h * 0.008],
        [cx + dir * neckHalf * 0.52, centerY + h * 0.1],
        [cx + dir * neckHalf * 1.18, neckY + h * 0.035],
      ];
      poly(pts, vGrad(color, 16, -16, neckY, centerY + h * 0.09));
      path(pts);
      ctx.strokeStyle = "rgba(0,0,0,.22)";
      ctx.lineWidth = Math.max(1.2, w * 0.003);
      ctx.stroke();
      // shadow under the leaf
      softLine(
        [[cx + dir * neckHalf * 0.52, centerY + h * 0.1], [cx + dir * neckHalf * 1.05, neckY + h * 0.045]],
        "rgba(0,0,0,.18)", w * 0.012, w * 0.016
      );
    };
    leaf(-1);
    leaf(1);
    neckShadow(0.26);
    // placket: centre strip, stitching, buttons with highlight
    const pw = w * 0.052;
    const pg = ctx.createLinearGradient(cx - pw / 2, 0, cx + pw / 2, 0);
    pg.addColorStop(0, "rgba(0,0,0,.14)");
    pg.addColorStop(0.5, "rgba(255,255,255,.10)");
    pg.addColorStop(1, "rgba(0,0,0,.14)");
    ctx.fillStyle = pg;
    ctx.fillRect(cx - pw / 2, centerY + h * 0.03, pw, h - centerY);
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,.28)";
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(cx + dir * pw * 0.36, centerY + h * 0.035);
      ctx.lineTo(cx + dir * pw * 0.36, h);
      ctx.stroke();
    });
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      button(cx, centerY + h * (0.085 + i * 0.075), Math.max(3.2, w * 0.011), color);
    }
    // chest pocket with stitching
    const pkx = cx + w * 0.14;
    const pky = centerY + h * 0.13;
    const pkw = w * 0.15;
    const pkh = h * 0.1;
    ctx.save();
    ctx.strokeStyle = "rgba(0,0,0,.25)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(pkx, pky, pkw, pkh);
    ctx.restore();
    softLine([[pkx, pky + pkh], [pkx + pkw, pky + pkh]], "rgba(0,0,0,.16)", w * 0.01, w * 0.014);
    return;
  }

  // --- suit / blazer --------------------------------------------------------
  const isBlazer = cloth.startsWith("blazer");
  const coat =
    cloth === "suit-black"
      ? "#26262f"
      : cloth === "suit-navy"
        ? "#1d2c56"
        : cloth === "suit-grey"
          ? "#55555f"
          : cloth === "blazer-maroon"
            ? "#66222f"
            : "#17565e";
  const tie =
    cloth === "suit-black" ? "#9e1b30" : cloth === "suit-navy" ? "#7a1f2b" : "#2b3a67";
  body(coat);
  drawNeck();

  // Shirt / inner top visible in the V, shaded with the chin shadow at top.
  const vHalf = neckHalf * (isBlazer ? 1.0 : 0.9);
  const buttonY = Math.min(h * 0.97, centerY + h * 0.34);
  const inner = isBlazer ? "#f1e4da" : "#eef1f4";
  ctx.save();
  path([
    [cx - vHalf, neckY + h * 0.004],
    [cx, centerY],
    [cx + vHalf, neckY + h * 0.004],
    [cx + w * 0.012, buttonY],
    [cx - w * 0.012, buttonY],
  ]);
  ctx.fillStyle = vGrad(inner, 8, -26, neckY, buttonY);
  ctx.fill();
  ctx.clip();
  // shadow the lapels cast onto the shirt
  softLine([[cx - vHalf, neckY], [cx - w * 0.012, buttonY]], "rgba(0,0,0,.30)", w * 0.03, w * 0.035);
  softLine([[cx + vHalf, neckY], [cx + w * 0.012, buttonY]], "rgba(0,0,0,.30)", w * 0.03, w * 0.035);
  grain(0.035);
  ctx.restore();

  // Lapels: notch shape, gradient across the fold, bright roll edge and a
  // shadow where the lapel meets the chest.
  const lapel = (dir: number) => {
    const gorge: [number, number] = [cx + dir * neckHalf * 1.02, neckY - h * 0.028];
    const notch: [number, number] = [cx + dir * neckHalf * 1.28, neckY + h * 0.075];
    const tip: [number, number] = [cx + dir * neckHalf * 0.62, neckY + h * 0.105];
    const rollBottom: [number, number] = [cx + dir * w * 0.014, buttonY];
    const outerBottom: [number, number] = [cx + dir * neckHalf * 1.5, centerY + h * 0.2];
    const pts: [number, number][] = [gorge, notch, tip, rollBottom, outerBottom];
    const g = ctx.createLinearGradient(cx, 0, cx + dir * neckHalf * 1.6, 0);
    g.addColorStop(0, shade(coat, -22));
    g.addColorStop(0.45, shade(coat, 9));
    g.addColorStop(1, shade(coat, -12));
    poly(pts, g);
    // fold highlight along the roll line
    softLine([tip, [cx + dir * neckHalf * 0.3, centerY + h * 0.17], rollBottom],
      "rgba(255,255,255,.16)", w * 0.008, w * 0.012);
    // shadow under the lapel's outer edge
    softLine([notch, outerBottom, [cx + dir * neckHalf * 1.35, buttonY + h * 0.06]],
      "rgba(0,0,0,.18)", w * 0.018, w * 0.03);
    // gorge seam
    softLine([gorge, notch], "rgba(0,0,0,.4)", w * 0.006, w * 0.008);
  };
  lapel(-1);
  lapel(1);

  // Jacket front edges below the button point + the button itself.
  softLine([[cx - w * 0.012, buttonY], [cx - w * 0.03, h]], "rgba(0,0,0,.38)", w * 0.01, w * 0.012);
  softLine([[cx + w * 0.012, buttonY], [cx + w * 0.03, h]], "rgba(255,255,255,.10)", w * 0.008, w * 0.01);
  if (buttonY < h * 0.95) button(cx, buttonY + h * 0.012, Math.max(4.5, w * 0.016), coat);
  // welt pocket + pocket square (suit only)
  if (!isBlazer) {
    const pkx = cx - w * 0.3;
    const pky = centerY + h * 0.19;
    poly(
      [[pkx, pky], [pkx + w * 0.11, pky - h * 0.008], [pkx + w * 0.11, pky + h * 0.016], [pkx, pky + h * 0.024]],
      shade(coat, -24)
    );
    poly(
      [[pkx + w * 0.014, pky + h * 0.002], [pkx + w * 0.02, pky - h * 0.018], [pkx + w * 0.092, pky - h * 0.024], [pkx + w * 0.096, pky + h * 0.002]],
      "#e8ecf0"
    );
  }

  if (isBlazer) {
    // soft inner-top neckline + necklace with pendant
    softLine(
      [[cx - vHalf * 0.8, neckY + h * 0.03], [cx, centerY + h * 0.045], [cx + vHalf * 0.8, neckY + h * 0.03]],
      "rgba(0,0,0,.18)", w * 0.012, w * 0.016
    );
    ctx.save();
    ctx.strokeStyle = "rgba(190,150,70,.95)";
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.beginPath();
    ctx.arc(cx, centerY - h * 0.015, neckHalf * 0.6, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
    const py = centerY - h * 0.015 + neckHalf * 0.6;
    const pg = ctx.createRadialGradient(cx - 2, py - 2, 1, cx, py, w * 0.02);
    pg.addColorStop(0, "#ffe9a8");
    pg.addColorStop(1, "#b8860b");
    ctx.beginPath();
    ctx.arc(cx, py, Math.max(3.5, w * 0.013), 0, Math.PI * 2);
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.restore();
  } else {
    // Shirt collar leaves hugging the neck, behind the tie knot.
    const collar = (dir: number) => {
      const pts: [number, number][] = [
        [cx + dir * vHalf * 1.04, neckY - h * 0.026],
        [cx + dir * w * 0.014, centerY + h * 0.004],
        [cx + dir * neckHalf * 0.46, centerY + h * 0.088],
        [cx + dir * neckHalf * 1.12, neckY + h * 0.035],
      ];
      poly(pts, vGrad("#f4f6f8", 6, -30, neckY, centerY + h * 0.09));
      path(pts);
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = Math.max(1.2, w * 0.003);
      ctx.stroke();
    };
    collar(-1);
    collar(1);

    // Tie: knot with dimple, blade widening to a point, diagonal stripes,
    // centre sheen and a drop shadow on the shirt.
    const knotTop = centerY - h * 0.002;
    const knotH = h * 0.052;
    const knotHalf = Math.max(9, w * 0.032);
    const bladeTop = knotTop + knotH;
    const bladeEnd = Math.min(buttonY + h * 0.02, centerY + h * 0.3);
    const bladeHalf = Math.max(13, w * 0.045);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.4)";
    ctx.shadowBlur = w * 0.02;
    ctx.shadowOffsetY = h * 0.008;
    // blade
    const blade: [number, number][] = [
      [cx - knotHalf * 0.62, bladeTop],
      [cx + knotHalf * 0.62, bladeTop],
      [cx + bladeHalf, bladeEnd - h * 0.045],
      [cx, bladeEnd],
      [cx - bladeHalf, bladeEnd - h * 0.045],
    ];
    const bg = ctx.createLinearGradient(cx - bladeHalf, 0, cx + bladeHalf, 0);
    bg.addColorStop(0, shade(tie, -34));
    bg.addColorStop(0.42, shade(tie, 26));
    bg.addColorStop(0.58, shade(tie, 8));
    bg.addColorStop(1, shade(tie, -40));
    poly(blade, bg);
    ctx.restore();
    // diagonal stripes clipped to the blade
    ctx.save();
    path(blade);
    ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,.13)";
    ctx.lineWidth = w * 0.012;
    for (let i = -3; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - bladeHalf * 1.6, bladeTop + i * h * 0.045);
      ctx.lineTo(cx + bladeHalf * 1.6, bladeTop + i * h * 0.045 - h * 0.05);
      ctx.stroke();
    }
    grain(0.04);
    ctx.restore();
    // knot
    const kg = ctx.createLinearGradient(cx - knotHalf, 0, cx + knotHalf, 0);
    kg.addColorStop(0, shade(tie, -30));
    kg.addColorStop(0.45, shade(tie, 30));
    kg.addColorStop(1, shade(tie, -36));
    poly(
      [
        [cx - knotHalf, knotTop],
        [cx + knotHalf, knotTop],
        [cx + knotHalf * 0.62, bladeTop],
        [cx - knotHalf * 0.62, bladeTop],
      ],
      kg
    );
    // dimple under the knot
    softLine([[cx, knotTop + knotH * 0.55], [cx, bladeTop + h * 0.02]],
      "rgba(0,0,0,.35)", w * 0.008, w * 0.01);
    softLine([[cx - knotHalf, knotTop + h * 0.004], [cx + knotHalf, knotTop + h * 0.004]],
      "rgba(0,0,0,.30)", w * 0.007, w * 0.009);
  }

  // Chin shadow last, over collar and knot top, joining clothes to neck.
  neckShadow(0.3);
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
      // Sample cheek skin tone so the drawn neck matches the person.
      let neckColor = "#c89878";
      try {
        const sx = Math.max(0, Math.min(w - 6, Math.round(w / 2 - faceW * 0.27)));
        const sy = Math.max(0, Math.min(h - 6, Math.round(chinY - h * 0.16)));
        const d = ctx.getImageData(sx, sy, 6, 6).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        const toHex = (v: number) => Math.round(v / n).toString(16).padStart(2, "0");
        neckColor = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
      } catch {
        // keep default tone
      }
      drawCloth(ctx, w, h, chinY, faceW, cloth, neckColor);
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
