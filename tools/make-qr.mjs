#!/usr/bin/env node
/**
 * Printable QR posters for the two addresses that matter.
 *
 *   node tools/make-qr.mjs
 *
 * Uses the encoder already vendored for the story card (vendor/qr/qrcode.js,
 * MIT), so there is no third-party service, no account and no watermark. Both
 * outputs are drawn here: SVG is vector and stays sharp at poster size, PNG is
 * a high-resolution raster for slides and chat.
 *
 * Scan safety beats decoration: dark ink on the paper colour, a four-module
 * quiet zone on every side, error correction M, and nothing drawn inside the
 * symbol or its margin.
 */

import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { qrcode } from "../vendor/qr/qrcode.js";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(REPO, "qr");

const INK = "#14110d";
const PAPER = "#fdf7f2";

/** The two addresses, each with the label a student reading a poster needs. */
export const TARGETS = [
  {
    slug: "vignan-website",
    url: "https://vignanvidyanikethanai.vercel.app/",
    eyebrow: "VIGNAN VIDYANIKETHAN AI",
    title: "Open the study app",
    caption: "Scan with any phone camera",
    note: "vignanvidyanikethanai.vercel.app",
  },
  {
    slug: "vignan-backend",
    url: "https://vignan-vidyanikethan-ai-1.onrender.com/",
    eyebrow: "BACKEND ADDRESS",
    title: "AI and search service",
    caption: "The server the app talks to",
    note: "vignan-vidyanikethan-ai-1.onrender.com",
  },
];

/** Build the module matrix once, at the smallest version that fits. */
export function buildMatrix(url, level = "M") {
  const code = qrcode(0, level);
  code.addData(url);
  code.make();
  const count = code.getModuleCount();
  const rows = [];
  for (let row = 0; row < count; row += 1) {
    const cells = [];
    for (let column = 0; column < count; column += 1) cells.push(code.isDark(row, column));
    rows.push(cells);
  }
  return { count, rows, version: code.getVersion?.() ?? (count - 17) / 4 };
}

const esc = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Poster SVG: 1200 wide, the symbol on top and the words underneath. The QR
 * itself is drawn from rectangles with no rounding, so a scanner sees squares.
 */
export function posterSvg({ eyebrow, title, caption, note, url }, { count, rows }, { size = 1200 } = {}) {
  const quiet = 4;
  const modules = count + quiet * 2;
  const symbol = 880;
  const moduleSize = symbol / modules;
  const symbolX = (size - symbol) / 2;
  const symbolY = 120;
  const totalHeight = symbolY + symbol + 260;

  let rects = "";
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (!rows[row][column]) continue;
      const x = symbolX + (column + quiet) * moduleSize;
      const y = symbolY + (row + quiet) * moduleSize;
      // Merge horizontal runs so the file stays small without changing a pixel.
      let run = 1;
      while (column + run < count && rows[row][column + run]) run += 1;
      rects += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(run * moduleSize).toFixed(2)}" height="${moduleSize.toFixed(2)}"/>`;
      column += run - 1;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${totalHeight}" viewBox="0 0 ${size} ${totalHeight}" role="img" aria-label="${esc(title)}: ${esc(url)}">
  <title>${esc(title)}</title>
  <desc>QR code that opens ${esc(url)}</desc>
  <rect width="${size}" height="${totalHeight}" fill="${PAPER}"/>
  <rect x="${symbolX}" y="${symbolY}" width="${symbol}" height="${symbol}" fill="#ffffff"/>
  <g fill="${INK}">${rects}</g>
  <text x="${size / 2}" y="70" font-family="'Space Grotesk', 'Segoe UI', system-ui, sans-serif" font-size="26" letter-spacing="6" text-anchor="middle" fill="${INK}" opacity="0.75">${esc(eyebrow)}</text>
  <text x="${size / 2}" y="${symbolY + symbol + 74}" font-family="'Space Grotesk', 'Segoe UI', system-ui, sans-serif" font-size="52" font-weight="600" text-anchor="middle" fill="${INK}">${esc(title)}</text>
  <text x="${size / 2}" y="${symbolY + symbol + 126}" font-family="'Space Grotesk', 'Segoe UI', system-ui, sans-serif" font-size="30" text-anchor="middle" fill="${INK}" opacity="0.8">${esc(caption)}</text>
  <text x="${size / 2}" y="${symbolY + symbol + 180}" font-family="'Space Grotesk', 'Segoe UI', system-ui, sans-serif" font-size="27" text-anchor="middle" fill="${INK}" opacity="0.62">${esc(note)}</text>
</svg>
`;
}

// ---------------------------------------------------------------------------
// A minimal PNG writer. Node ships zlib, so a raster QR needs no dependency.
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

/** RGBA PNG from a function that returns [r,g,b] for a pixel. */
export function writePng(width, height, pixelAt) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let offset = 0;
  for (let y = 0; y < height; y += 1) {
    raw[offset] = 0; // filter: none
    offset += 1;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixelAt(x, y);
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      offset += 3;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const hex = (value) => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
];

/**
 * Square, quiet-zoned PNG. Each module becomes `scale` pixels and the margin is
 * a real four modules, so the file scans from a printed page or a screen.
 */
export function qrPng({ count, rows }, { scale = 14, ink = INK, paper = "#ffffff" } = {}) {
  const quiet = 4;
  const modules = count + quiet * 2;
  const size = modules * scale;
  const [ir, ig, ib] = hex(ink);
  const [pr, pg, pb] = hex(paper);
  return writePng(size, size, (x, y) => {
    const column = Math.floor(x / scale) - quiet;
    const row = Math.floor(y / scale) - quiet;
    if (row < 0 || column < 0 || row >= count || column >= count) return [pr, pg, pb];
    return rows[row][column] ? [ir, ig, ib] : [pr, pg, pb];
  });
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const target of TARGETS) {
    const matrix = buildMatrix(target.url);
    const svg = posterSvg(target, matrix);
    const png = qrPng(matrix);
    await fs.writeFile(path.join(OUT_DIR, `${target.slug}.svg`), svg);
    await fs.writeFile(path.join(OUT_DIR, `${target.slug}.png`), png);
    console.log(
      `${target.slug.padEnd(16)} v${String(matrix.version).padStart(2)} · ${matrix.count}×${matrix.count} modules · ${target.url}`,
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
