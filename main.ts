// news-image-20261127 entry program.
// Draws one 1024x1024 PNG summing up the world news of 27 November 2026
// and writes it as entry.png into MAKEFUN_OUTPUT_DIR (fallback /output).
// Node 22 standard library only; no network; deterministic output.

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

type RGB = [number, number, number];

const BG: RGB = [10, 27, 51];
const PANEL: RGB = [18, 41, 77];
const PANEL_EDGE: RGB = [38, 74, 128];
const INK: RGB = [245, 247, 250];
const MUTED: RGB = [159, 179, 200];
const GOLD: RGB = [242, 194, 48];
const RED: RGB = [214, 69, 69];
const TEAL: RGB = [46, 196, 182];
const EU_BLUE: RGB = [0, 51, 153];
const SKY: RGB = [120, 180, 240];

const pixels = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  pixels[i] = c[0];
  pixels[i + 1] = c[1];
  pixels[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
  }
}

function frameRect(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t: number): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
      if (Math.abs(d - r) <= t / 2) setPx(x, y, c);
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, c: RGB, t: number): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + ((x1 - x0) * s) / steps);
    const y = Math.round(y0 + ((y1 - y0) * s) / steps);
    disc(x, y, Math.floor(t / 2), c);
  }
}

function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const edge = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
    (px - ax) * (by - ay) - (py - ay) * (bx - ax);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = edge(x0, y0, x1, y1, x, y);
      const b = edge(x1, y1, x2, y2, x, y);
      const d = edge(x2, y2, x0, y0, x, y);
      if ((a >= 0 && b >= 0 && d >= 0) || (a <= 0 && b <= 0 && d <= 0)) setPx(x, y, c);
    }
  }
}

// 5x7 bitmap font, uppercase letters, digits and basic punctuation.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#", "...#", "...#", "...#", "#..#", ".##."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", "#####"],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": ["..#..", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".#..."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", ".#.#.", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const glyph = FONT[ch] ?? FONT[" "];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "#") {
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(Math.round(cx - textWidth(s, scale) / 2), y, s, scale, c);
}

// ---- background ----
fillRect(0, 0, W, H, BG);
for (let gy = 24; gy < H; gy += 48) {
  for (let gx = 24; gx < W; gx += 48) {
    setPx(gx, gy, PANEL_EDGE);
    setPx(gx + 1, gy, PANEL_EDGE);
    setPx(gx, gy + 1, PANEL_EDGE);
    setPx(gx + 1, gy + 1, PANEL_EDGE);
  }
}

// ---- masthead ----
drawText(40, 34, "WORLD NEWS", 11, INK);
drawText(42, 126, "27 NOVEMBER 2026", 6, GOLD);
fillRect(40, 172, 944, 6, RED);
drawText(984 - textWidth("ONE DAY IN ONE IMAGE", 2), 140, "ONE DAY IN ONE IMAGE", 2, MUTED);

// ---- lead panel ----
fillRect(40, 200, 944, 348, PANEL);
frameRect(40, 200, 944, 348, PANEL_EDGE, 3);
drawText(64, 222, "LEAD STORY", 3, RED);

// EU flag disc with a circle of twelve stars.
disc(206, 386, 118, EU_BLUE);
ring(206, 386, 118, GOLD, 4);
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
  disc(Math.round(206 + Math.cos(a) * 76), Math.round(386 + Math.sin(a) * 76), 9, GOLD);
}
disc(206, 386, 16, GOLD);

drawText(366, 248, "EU FAILS TO AGREE", 6, INK);
drawText(366, 306, "45 BILLION EURO", 6, GOLD);
drawText(366, 364, "LOAN FOR UKRAINE", 6, INK);
drawText(366, 442, "24 OF 27 STATES BACKED IT", 3, MUTED);
drawText(366, 476, "DECISION PUSHED TO DECEMBER", 3, MUTED);
fillRect(366, 428, 560, 3, PANEL_EDGE);

// ---- story panels ----
function panel(x: number, y: number, w: number, h: number, tag: string, tagColor: RGB): void {
  fillRect(x, y, w, h, PANEL);
  frameRect(x, y, w, h, PANEL_EDGE, 3);
  drawText(x + 18, y + 14, tag, 2, tagColor);
}

const rowY = 576;
const rowH = 196;
const smallW = 304;

// Oil panel: barrel with a rising arrow.
panel(40, rowY, smallW, rowH, "ENERGY", GOLD);
fillRect(66, rowY + 44, 56, 62, [70, 52, 30]);
frameRect(66, rowY + 44, 56, 62, GOLD, 3);
fillRect(66, rowY + 62, 56, 4, GOLD);
fillRect(66, rowY + 84, 56, 4, GOLD);
thickLine(134, rowY + 100, 166, rowY + 52, TEAL, 7);
triangle(168, rowY + 36, 152, rowY + 60, 184, rowY + 60, TEAL);
drawText(66, rowY + 120, "HORMUZ FEARS", 3, INK);
drawText(66, rowY + 148, "LIFT OIL PRICE", 3, INK);
drawText(66, rowY + 176, "BRENT 97.71", 2, MUTED);

// Cyber panel: shield with a keyhole.
panel(360, rowY, smallW, rowH, "CYBER", TEAL);
fillRect(392, rowY + 44, 64, 44, TEAL);
triangle(392, rowY + 88, 456, rowY + 88, 424, rowY + 110, TEAL);
disc(424, rowY + 66, 10, BG);
fillRect(419, rowY + 66, 10, 22, BG);
drawText(386, rowY + 120, "US AIR FORCE", 3, INK);
drawText(386, rowY + 148, "CLOUD BREACH", 3, INK);
drawText(386, rowY + 176, "UNDER PROBE", 2, MUTED);

// Hunger panel: wheat stalk.
panel(680, rowY, smallW, rowH, "FOOD", RED);
thickLine(724, rowY + 108, 724, rowY + 44, GOLD, 5);
for (let i = 0; i < 3; i++) {
  const gy = rowY + 48 + i * 20;
  thickLine(724, gy + 14, 702, gy, GOLD, 5);
  thickLine(724, gy + 14, 746, gy, GOLD, 5);
}
drawText(706, rowY + 120, "UN: 16 HUNGER", 3, INK);
drawText(706, rowY + 148, "HOTSPOTS", 3, INK);
drawText(706, rowY + 176, "WORSENING AHEAD", 2, MUTED);

// Bottom row: two wider panels.
const row2Y = 788;
const row2H = 150;
const wideW = 464;

// New Zealand panel: parliament columns.
panel(40, row2Y, wideW, row2H, "POLITICS", SKY);
fillRect(66, row2Y + 58, 120, 10, SKY);
for (let i = 0; i < 4; i++) fillRect(74 + i * 28, row2Y + 72, 12, 52, SKY);
fillRect(66, row2Y + 126, 120, 8, SKY);
drawText(208, row2Y + 56, "NZ PARLIAMENT", 3, INK);
drawText(208, row2Y + 86, "DEADLOCKED", 3, INK);
drawText(208, row2Y + 118, "65 OF 130 SEATS", 2, MUTED);

// Indonesia panel: mountain over flood water.
panel(520, row2Y, wideW, row2H, "DISASTER", RED);
triangle(556, row2Y + 118, 612, row2Y + 52, 668, row2Y + 118, [90, 70, 50]);
disc(612, row2Y + 66, 8, GOLD);
for (let wx = 548; wx < 680; wx += 22) {
  disc(wx, row2Y + 124, 7, SKY);
}
fillRect(548, row2Y + 124, 132, 10, SKY);
drawText(700, row2Y + 56, "MINE FLOOD", 3, INK);
drawText(700, row2Y + 86, "KILLS 13", 3, INK);
drawText(700, row2Y + 118, "INDONESIA GOLD MINE", 2, MUTED);

// ---- footer ----
drawTextCentered(512, 966, "THE WORLD ON 27 NOVEMBER 2026", 3, MUTED);

// ---- PNG encoding (deterministic) ----
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(pixels.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, W);
  view.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [signature, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    png.set(p, off);
    off += p.length;
  }
  return png;
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng());
