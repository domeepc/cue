// Renders the app icons with no dependencies: every shape is a signed distance field, so edges are
// antialiased at any size. The design matches public/favicon.svg: a dark violet tile, an amber progress
// ring shaped like a C ("what you've seen"), and a play button pointing into its opening.
// Usage: node scripts/make-icons.mjs   → public/icons/*.png
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

// Geometry in units of the icon's width (0..1).
const C = 0.5; // ring centre
const R = 0.29; // ring radius
const W = 0.085; // ring thickness
const GAP = 40; // half-opening of the C on the right, degrees
const TILE_RADIUS = 0.225;
const TRI = [[0.627, 0.5], [0.437, 0.39], [0.437, 0.61]]; // pointing right, centroid on the ring centre
const TRI_ROUND = 0.025;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ramp = (stops, t) => {
  t = Math.min(1, Math.max(0, t));
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
};
const BG = [[0, hex("#2a1f4a")], [0.55, hex("#15121f")], [1, hex("#09090d")]];
const ARC = [[0, hex("#ffe7ad")], [0.45, hex("#f6bd4f")], [1, hex("#ea7a30")]];
const AMBER = hex("#f2b84b");
const PLAY_TOP = hex("#fff8ea");
const PLAY_BOTTOM = hex("#f5d8a4");

const len = (x, y) => Math.hypot(x, y);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function sdRoundBox(x, y, half, r) {
  const qx = Math.abs(x) - half + r;
  const qy = Math.abs(y) - half + r;
  return len(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Inigo Quilez's exact triangle distance.
function sdTriangle(px, py, [a, b, c]) {
  const e = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]], [a[0] - c[0], a[1] - c[1]]];
  const v = [[px - a[0], py - a[1]], [px - b[0], py - b[1]], [px - c[0], py - c[1]]];
  const s = Math.sign(e[0][0] * e[2][1] - e[0][1] * e[2][0]);
  let d = Infinity;
  let sg = Infinity;
  for (let i = 0; i < 3; i++) {
    const h = clamp01((v[i][0] * e[i][0] + v[i][1] * e[i][1]) / (e[i][0] ** 2 + e[i][1] ** 2));
    const qx = v[i][0] - e[i][0] * h;
    const qy = v[i][1] - e[i][1] * h;
    d = Math.min(d, qx * qx + qy * qy);
    sg = Math.min(sg, s * (v[i][0] * e[i][1] - v[i][1] * e[i][0]));
  }
  return -Math.sqrt(d) * Math.sign(sg);
}

const deg = (x, y) => ((Math.atan2(C - y, x - C) * 180) / Math.PI + 360) % 360; // 0° = right, counter-clockwise
const capAt = (a) => [C + R * Math.cos((a * Math.PI) / 180), C - R * Math.sin((a * Math.PI) / 180)];
const CAP_START = capAt(GAP);
const CAP_END = capAt(360 - GAP);

/** Distance to the C-shaped arc and its position along it (0 at the top-right end, 1 at the bottom-right end). */
function arc(x, y) {
  const a = deg(x, y);
  if (a >= GAP && a <= 360 - GAP) return { d: Math.abs(len(x - C, y - C) - R) - W / 2, t: (a - GAP) / (360 - 2 * GAP) };
  const d0 = len(x - CAP_START[0], y - CAP_START[1]);
  const d1 = len(x - CAP_END[0], y - CAP_END[1]);
  return d0 < d1 ? { d: d0 - W / 2, t: 0 } : { d: d1 - W / 2, t: 1 };
}

/** Source-over compositing onto an opaque base colour. */
const over = (base, color, alpha) => mix(base, color, clamp01(alpha));

function pixel(x, y, px) {
  const cover = (d) => clamp01(0.5 - d / px); // signed distance → antialiased coverage

  // Background: diagonal violet-to-black, amber light from the ring, soft sheen across the top.
  let c = ramp(BG, (x + y) / 2);
  c = over(c, AMBER, 0.22 * Math.exp(-((len(x - C, y - 0.53) / 0.34) ** 2)));
  c = over(c, [1, 1, 1], 0.07 * clamp01(1 - y / 0.45));

  // Track: the unwatched part of the ring.
  const ring = Math.abs(len(x - C, y - C) - R) - W / 2;
  c = over(c, [1, 1, 1], 0.075 * cover(ring));

  // Progress arc with its glow.
  const { d, t } = arc(x, y);
  c = over(c, AMBER, 0.45 * Math.exp(-((Math.max(d, 0) / 0.045) ** 2)));
  const arcColor = mix(ramp(ARC, t), [1, 1, 1], 0.18 * clamp01(1 - (d + W / 2) / (W / 2))); // brighter core
  c = over(c, arcColor, cover(d));

  // Play button with a soft shadow below it.
  const shadow = sdTriangle(x, y - 0.018, TRI) - TRI_ROUND;
  c = over(c, [0, 0, 0], 0.45 * Math.exp(-((Math.max(shadow, 0) / 0.03) ** 2)));
  const tri = sdTriangle(x, y, TRI) - TRI_ROUND;
  c = over(c, mix(PLAY_TOP, PLAY_BOTTOM, clamp01((y - 0.39) / 0.22)), cover(tri));
  return c;
}

/** RGBA pixels. `rounded` false = full-bleed square (maskable and Apple icons, which the OS shapes itself). */
function draw(size, rounded) {
  const px = 1 / size;
  const out = Buffer.alloc(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) * px;
      const y = (j + 0.5) * px;
      const c = pixel(x, y, px);
      const alpha = rounded ? clamp01(0.5 - sdRoundBox(x - 0.5, y - 0.5, 0.5, TILE_RADIUS) / px) : 1;
      const o = (j * size + i) * 4;
      out[o] = Math.round(c[0] * 255);
      out[o + 1] = Math.round(c[1] * 255);
      out[o + 2] = Math.round(c[2] * 255);
      out[o + 3] = Math.round(alpha * 255);
    }
  return out;
}

function png(size, rgba) {
  const chunk = (type, data) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
for (const [name, size, rounded] of [
  ["icon-192.png", 192, true],
  ["icon-512.png", 512, true],
  ["maskable-512.png", 512, false],
  ["apple-touch-icon.png", 180, false],
]) {
  writeFileSync(`public/icons/${name}`, png(size, draw(size, rounded)));
}
console.log("Icons written to public/icons/");
