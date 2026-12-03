// "The World in One Page" - news-image-20261203 (Node 22, standard library only).
// Draws a 1024x1024 newspaper front page summing up Thursday 3 December 2026
// and writes it to /output/entry.png. The PNG is encoded here from scratch
// (raw RGB scanlines + zlib + CRC32); no assets, no network, deterministic:
// two runs write byte-identical files.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER: RGB = [247, 241, 227];
const INK: RGB = [26, 26, 26];
const RED: RGB = [176, 42, 30];
const NAVY: RGB = [31, 58, 95];
const GOLD: RGB = [201, 162, 39];
const SAFFRON: RGB = [255, 153, 51];
const GREEN: RGB = [19, 136, 8];
const SKY: RGB = [135, 178, 210];
const SEA: RGB = [28, 96, 140];
const GREY: RGB = [120, 120, 116];
const WHITE: RGB = [255, 255, 255];
const MAGENTA: RGB = [150, 40, 110];

type RGB = [number, number, number];

// ---- canvas ----
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++) {
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) setPixel(xx, yy, c);
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -dx; x <= dx; x++) setPixel(cx + x, cy + y, c);
  }
}
function ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d <= r && d > r - t) setPixel(cx + x, cy + y, c);
    }
  }
}
// Scanline polygon fill (vertices as [x, y] pairs).
function fillPolygon(pts: [number, number][], c: RGB): void {
  let minY = H;
  let maxY = 0;
  for (const [, y] of pts) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.max(0, minY); y <= Math.min(H - 1, maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i]!;
      const [x2, y2] = pts[(i + 1) % pts.length]!;
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(Math.round(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = xs[k]!; x <= xs[k + 1]!; x++) setPixel(x, y, c);
    }
  }
}
function star(cx: number, cy: number, r: number, c: RGB): void {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([Math.round(cx + rr * Math.cos(ang)), Math.round(cy + rr * Math.sin(ang))]);
  }
  fillPolygon(pts, c);
}

// ---- 5x7 bitmap font (rows as 5-bit numbers, MSB = left column) ----
const FONT: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b10101, 0b01010],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  '0': [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  '1': [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  '2': [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  '3': [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
  '4': [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  '5': [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  '6': [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  '7': [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  '8': [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  '9': [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ',': [0, 0, 0, 0, 0b01100, 0b00100, 0b01000],
  ':': [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ';': [0, 0b01100, 0b01100, 0, 0b01100, 0b00100, 0b01000],
  '!': [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  '?': [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  '-': [0, 0, 0, 0b01110, 0, 0, 0],
  "'": [0b00100, 0b00100, 0b01000, 0, 0, 0, 0],
  '"': [0b01010, 0b01010, 0, 0, 0, 0, 0],
  '(': [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ')': [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  '/': [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  '&': [0b01100, 0b10010, 0b10100, 0b01000, 0b10101, 0b10010, 0b01101],
  '%': [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  '+': [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  '=': [0, 0, 0b11111, 0, 0b11111, 0, 0],
  $: [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
};

function textWidth(s: string, scale: number): number {
  return s.length === 0 ? 0 : s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase().replace(/’/g, "'");
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]!] ?? FONT['?']!;
    for (let r = 0; r < 7; r++) {
      const row = g[r]!;
      for (let col = 0; col < 5; col++) {
        if (row & (1 << (4 - col))) {
          fillRect(x + ci * 6 * scale + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
  }
}
function centerText(s: string, y: number, scale: number, c: RGB): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function drawBlock(lines: string[], x: number, y: number, scale: number, c: RGB, lh: number): void {
  lines.forEach((ln, i) => drawText(ln, x, y + i * lh, scale, c));
}

// ---- PNG encoding (truecolour, 8-bit) ----
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- the front page ----
function drawPage(): void {
  fill(PAPER);

  // Masthead
  fillRect(24, 14, 976, 6, RED);
  centerText('THE WORLD IN ONE PAGE', 30, 5, INK);
  centerText('THURSDAY 3 DECEMBER 2026', 76, 3, RED);
  fillRect(24, 106, 976, 4, INK);

  // ---- Lead story: Kim in Beijing (full width, pictogram right) ----
  drawText('CHINA - BEIJING', 24, 128, 2, RED);
  drawBlock(['KIM ARRIVES IN', 'BEIJING'], 24, 158, 4, INK, 32);
  drawBlock(
    wrap('FIRST STATE VISIT IN 15 YEARS. XI WELCOMES KIM; LEADERS PLEDGE CLOSER ECONOMIC AND DIPLOMATIC TIES.', 46),
    24,
    236,
    2,
    INK,
    18,
  );
  // Pictogram: Chinese flag + Beijing skyline
  fillRect(700, 128, 300, 200, RED);
  star(748, 168, 26, GOLD);
  star(800, 148, 10, GOLD);
  star(812, 172, 10, GOLD);
  star(800, 196, 10, GOLD);
  star(776, 202, 10, GOLD);
  fillRect(700, 300, 300, 28, NAVY);
  fillRect(716, 252, 40, 48, INK);
  fillRect(772, 232, 34, 68, INK);
  fillRect(822, 262, 44, 38, INK);
  fillRect(884, 216, 30, 84, INK);
  fillPolygon(
    [
      [884, 216],
      [914, 216],
      [899, 192],
    ],
    INK,
  );
  fillRect(936, 268, 40, 32, INK);
  fillRect(700, 328, 300, 4, GOLD);

  fillRect(24, 348, 976, 3, INK);

  // ---- Row 2: India | Trump budget ----
  // India
  drawText('INDIA - NEW DELHI', 24, 372, 2, RED);
  drawBlock(['LOK SABHA PASSES', 'DELIMITATION BILL'], 24, 400, 3, INK, 24);
  drawBlock(
    wrap("363 VOTES; SEATS RISE 790 TO 850, WITH A 33% WOMEN'S QUOTA.", 34),
    24,
    458,
    2,
    INK,
    18,
  );
  fillRect(24, 520, 200, 16, SAFFRON);
  fillRect(24, 536, 200, 16, WHITE);
  fillRect(24, 552, 200, 16, GREEN);
  ring(124, 544, 13, 3, NAVY);
  fillCircle(124, 544, 3, NAVY);
  // Trump
  drawText('USA - WASHINGTON', 528, 372, 2, RED);
  drawBlock(['TRUMP SEEKS $1.5T', 'DEFENCE BUDGET'], 528, 400, 3, INK, 24);
  drawBlock(
    wrap("URGES CONGRESS TO PASS IT, CITING CHINA'S RECORD MILITARY SPENDING.", 34),
    528,
    458,
    2,
    INK,
    18,
  );
  fillRect(528, 520, 220, 64, NAVY);
  drawText('$1.5T', 548, 538, 3, WHITE);
  star(716, 552, 22, GOLD);

  fillRect(24, 604, 976, 3, INK);

  // ---- Row 3: Mauritania | Epstein files ----
  drawText('AFRICA - MAURITANIA', 24, 628, 2, RED);
  drawBlock(['HUNDREDS FEARED', 'DEAD AT SEA'], 24, 656, 3, INK, 24);
  drawBlock(
    wrap('BOAT CAPSIZES; AT LEAST 50 DEAD, DOZENS MISSING.', 34),
    24,
    714,
    2,
    INK,
    18,
  );
  // waves + boat
  fillRect(24, 772, 200, 56, SEA);
  for (let x = 0; x < 200; x++) {
    const yy = 786 + Math.round(4 * Math.sin(x / 18));
    fillRect(24 + x, yy, 1, 3, WHITE);
    const yy2 = 806 + Math.round(4 * Math.sin(x / 14 + 2));
    fillRect(24 + x, yy2, 1, 3, WHITE);
  }
  // hull: trapezoid, wide at the waterline; sail: red triangle
  fillPolygon(
    [
      [100, 762],
      [148, 762],
      [138, 786],
      [110, 786],
    ],
    [139, 90, 43],
  );
  fillPolygon(
    [
      [124, 760],
      [124, 728],
      [150, 760],
    ],
    RED,
  );
  // Epstein
  drawText('USA - CAPITOL HILL', 528, 628, 2, RED);
  drawBlock(['EPSTEIN FILES BILL', 'HEADS TO TRUMP'], 528, 656, 3, INK, 24);
  drawBlock(
    wrap('SENATE PASSES BILL TO FORCE RELEASE OF MORE FILES.', 34),
    528,
    714,
    2,
    INK,
    18,
  );
  fillRect(528, 772, 220, 56, GREY);
  for (let i = 0; i < 4; i++) fillRect(548 + i * 52, 784, 14, 44, WHITE);
  fillPolygon(
    [
      [528, 772],
      [748, 772],
      [638, 748],
    ],
    INK,
  );

  fillRect(24, 848, 976, 3, INK);

  // ---- Row 4: Chess | Slopaganda ----
  drawText('SPORT - WORLD CHESS', 24, 872, 2, RED);
  drawBlock(['GUKESH DRAWS GAME 7', 'SINDAROV LEADS BY 2'], 24, 900, 3, INK, 24);
  drawText('WORLD CHESS CHAMPIONSHIP', 24, 956, 2, INK);
  // mini board (4x4, ink frame with 2px gaps between squares)
  fillRect(398, 890, 92, 92, INK);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      fillRect(400 + c * 22, 892 + r * 22, 20, 20, (r + c) % 2 === 0 ? INK : WHITE);
    }
  }
  // Slopaganda
  drawText('CULTURE - LANGUAGE', 528, 872, 2, RED);
  drawBlock(["OXFORD WORD OF 2026:", "'SLOPAGANDA'"], 528, 900, 3, MAGENTA, 24);
  drawText('AI-GENERATED PROPAGANDA ONLINE', 528, 956, 2, INK);

  // Footer date line
  fillRect(24, 992, 976, 3, INK);
  centerText('3 DECEMBER 2026', 1000, 2, RED);
}

function main(): void {
  drawPage();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), png);
  console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
}

main();
