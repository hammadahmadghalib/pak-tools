// Pure, dependency-free PDF builder: embeds JPEG bytes directly
// (DCTDecode), one photo per page, fit inside the page with margin.
// No AI, no re-encoding here — the photo in the PDF is byte-for-byte
// the JPEG handed to buildPdf().

export type PdfImage = {
  jpeg: Uint8Array;
  width: number; // pixels
  height: number; // pixels
};

export type PdfOptions = {
  pageSize: "a4" | "letter";
  orientation: "auto" | "portrait" | "landscape";
  marginPt: number; // 0 = none, 36 = small, 72 = large
};

export const PAGE_SIZES = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;

export type PageLayout = {
  pageWidth: number;
  pageHeight: number;
  x: number;
  y: number;
  drawWidth: number;
  drawHeight: number;
};

export function layoutPage(img: PdfImage, opts: PdfOptions): PageLayout {
  const base = PAGE_SIZES[opts.pageSize];
  const landscape =
    opts.orientation === "landscape" ||
    (opts.orientation === "auto" && img.width > img.height);
  const pageWidth = landscape ? base.height : base.width;
  const pageHeight = landscape ? base.width : base.height;
  const availW = Math.max(1, pageWidth - opts.marginPt * 2);
  const availH = Math.max(1, pageHeight - opts.marginPt * 2);
  const scale = Math.min(availW / img.width, availH / img.height);
  const drawWidth = img.width * scale;
  const drawHeight = img.height * scale;
  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - drawWidth) / 2,
    y: (pageHeight - drawHeight) / 2,
    drawWidth,
    drawHeight,
  };
}

function ascii(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function buildPdf(images: PdfImage[], opts: PdfOptions): Uint8Array {
  if (images.length === 0) throw new Error("Koi photo nahi hai.");
  // Object plan: 1 = Catalog, 2 = Pages, then per photo:
  // page object, content object, image XObject.
  const pageObj = (i: number) => 3 + i * 3;
  const contentObj = (i: number) => 4 + i * 3;
  const imageObj = (i: number) => 5 + i * 3;
  const totalObjects = 2 + images.length * 3;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = new Array(totalObjects + 1).fill(0);
  let length = 0;
  const push = (data: Uint8Array) => {
    chunks.push(data);
    length += data.length;
  };
  const pushObj = (num: number, body: Uint8Array) => {
    offsets[num] = length;
    push(ascii(`${num} 0 obj\n`));
    push(body);
    push(ascii("\nendobj\n"));
  };

  push(ascii("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"));
  pushObj(1, ascii("<< /Type /Catalog /Pages 2 0 R >>"));
  const kids = images.map((_, i) => `${pageObj(i)} 0 R`).join(" ");
  pushObj(2, ascii(`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`));

  images.forEach((img, i) => {
    const l = layoutPage(img, opts);
    pushObj(
      pageObj(i),
      ascii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(l.pageWidth)} ${fmt(l.pageHeight)}] ` +
          `/Resources << /XObject << /Im0 ${imageObj(i)} 0 R >> >> /Contents ${contentObj(i)} 0 R >>`
      )
    );
    const stream =
      `q ${fmt(l.drawWidth)} 0 0 ${fmt(l.drawHeight)} ${fmt(l.x)} ${fmt(l.y)} cm /Im0 Do Q\n`;
    pushObj(
      contentObj(i),
      ascii(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
    );
    offsets[imageObj(i)] = length;
    push(ascii(`${imageObj(i)} 0 obj\n`));
    push(
      ascii(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.length} >>\nstream\n`
      )
    );
    push(img.jpeg);
    push(ascii("\nendstream\nendobj\n"));
  });

  const xrefAt = length;
  let xref = `xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= totalObjects; n++) {
    xref += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  push(ascii(xref));

  const out = new Uint8Array(length);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

// Read EXIF orientation (tag 0x0112) from JPEG bytes. Returns 1 when
// absent/unreadable. Needed because PDF viewers ignore EXIF: a phone
// photo with orientation 6 embedded as-is would appear sideways.
export function jpegExifOrientation(bytes: Uint8Array): number {
  try {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
    let off = 2;
    while (off + 4 <= bytes.length) {
      if (bytes[off] !== 0xff) return 1;
      const marker = bytes[off + 1];
      if (marker === 0xda) break; // start of scan
      const segLen = (bytes[off + 2] << 8) | bytes[off + 3];
      if (segLen < 2) return 1;
      if (marker === 0xe1 && off + 10 <= bytes.length) {
        // "Exif\0\0"
        if (
          bytes[off + 4] === 0x45 && bytes[off + 5] === 0x78 &&
          bytes[off + 6] === 0x69 && bytes[off + 7] === 0x66
        ) {
          const tiff = off + 10;
          const little = bytes[tiff] === 0x49 && bytes[tiff + 1] === 0x49;
          const u16 = (p: number) =>
            little ? bytes[p] | (bytes[p + 1] << 8) : (bytes[p] << 8) | bytes[p + 1];
          const u32 = (p: number) =>
            little
              ? (bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16) | (bytes[p + 3] << 24)) >>> 0
              : ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;
          const ifd = tiff + u32(tiff + 4);
          const entries = u16(ifd);
          for (let e = 0; e < entries; e++) {
            const entry = ifd + 2 + e * 12;
            if (u16(entry) === 0x0112) return u16(entry + 8) || 1;
          }
          return 1;
        }
      }
      off += 2 + segLen;
    }
  } catch {
    return 1;
  }
  return 1;
}
