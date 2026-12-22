import QRCode from "qrcode";

// QR codes for a store's catalog link: a small plain code for the dashboard, and a
// ready-to-print poster (store name, "Scan to see…", the code, the link) as a PNG the
// owner downloads, shares or prints. Drawn in the browser, so it works offline too.

const INK = "#01123c";
const SLATE = "#5b6270";
const LINE = "#e3e6ee";
const PRIMARY = "#fc6c26";
const CODE = "#143e3b";

/** The plain code as a PNG data URL (dark modules, no margin). */
export function qrImage(text: string, size = 160): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 0,
    width: size,
    color: { dark: CODE, light: "#ffffff" },
  });
}

export type PosterInput = {
  storeName: string;
  /** What the code opens, e.g. https://demostore.catalog24.in/sofas */
  url: string;
  /** "catalog" for the whole store, or a category's name as customers see it. */
  what: string;
};

const W = 1200;
const H = 1440;

/** The poster, 1200×1440 (5:6, prints well as A6/A5 with a margin). */
export async function drawPoster({ storeName, url, what }: PosterInput): Promise<HTMLCanvasElement> {
  // The page's own font, once it has loaded (the canvas can't wait for it by itself).
  await document.fonts?.ready;
  const family = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const font = (weight: number, px: number) => `${weight} ${px}px ${family}`;
  // One line of text, made smaller until it fits.
  const fitText = (text: string, weight: number, px: number, maxWidth: number, min = 22) => {
    let size = px;
    ctx.font = font(weight, size);
    while (ctx.measureText(text).width > maxWidth && size > min) {
      size -= 2;
      ctx.font = font(weight, size);
    }
    return text;
  };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Top band: the store's name.
  ctx.fillStyle = PRIMARY;
  ctx.fillRect(0, 0, W, 180);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(fitText(storeName, 800, 58, W - 200), W / 2, 90);

  // What scanning opens.
  ctx.fillStyle = INK;
  ctx.fillText(fitText(`Scan to see our ${what}`, 800, 54, W - 160), W / 2, 315);

  // The code, in a framed white box with corner marks.
  const box = 620;
  const bx = (W - box) / 2;
  const by = 405;
  roundRect(ctx, bx, by, box, box, 30);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  cornerMarks(ctx, bx - 20, by - 20, box + 40, 60, PRIMARY);

  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const count = qr.modules.size;
  const inner = box - 80;
  const cell = Math.floor(inner / count);
  const drawn = cell * count;
  const ox = bx + (box - drawn) / 2;
  const oy = by + (box - drawn) / 2;
  ctx.fillStyle = CODE;
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.modules.get(r, c)) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
    }
  }

  // The link, for anyone who'd rather type it.
  const link = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  ctx.fillStyle = INK;
  ctx.fillText(fitText(link, 700, 38, W - 200), W / 2, 1125);

  ctx.fillStyle = SLATE;
  ctx.fillText(fitText("See all products · Ask for the best price on WhatsApp", 500, 30, W - 160), W / 2, 1205);

  // Footer.
  ctx.fillStyle = "#f6f7fb";
  ctx.fillRect(0, H - 110, W, 110);
  ctx.fillStyle = SLATE;
  ctx.font = font(600, 26);
  ctx.fillText("Open your phone camera and point it at the code", W / 2, H - 55);

  return canvas;
}

export function posterBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the picture"))), "image/png"),
  );
}

/** A file name like "homestyle-sofas-qr.png". */
export function posterFileName(slug: string, category?: string) {
  const part = category ? `-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` : "";
  return `${slug}${part}-qr.png`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Scanner-style corner brackets around a square.
function cornerMarks(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, len: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  const e = x + size;
  const b = y + size;
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  ctx.moveTo(e - len, y); ctx.lineTo(e, y); ctx.lineTo(e, y + len);
  ctx.moveTo(e, b - len); ctx.lineTo(e, b); ctx.lineTo(e - len, b);
  ctx.moveTo(x + len, b); ctx.lineTo(x, b); ctx.lineTo(x, b - len);
  ctx.stroke();
  ctx.restore();
}
