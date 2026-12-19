/**
 * Writes the iOS splash screens in `public/splash/` (#197): the app icon,
 * rounded, centred on the theme background, one PNG per screen in
 * `src/lib/startup-images.ts` and per theme.
 *
 *   node scripts/generate-startup-images.ts
 *
 * No dependencies: it reads `public/icons/icon-512.png` and writes PNG itself
 * with `node:zlib`, so it needs neither an image library nor a browser. The
 * output is deterministic; rerun it after changing the screen list or the icon
 * and commit what changed.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {
  IPHONE_SCREENS,
  splashPath,
  type SplashTheme,
} from "../src/lib/startup-images.ts";
import { THEME_BACKGROUND } from "../src/lib/theme.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");
/** The icon's size on the splash, in CSS pixels. */
const ICON_CSS_SIZE = 128;
/** Corner radius as a share of the icon's side, close to iOS's own mask. */
const CORNER = 0.225;
/** Samples per axis per output pixel when scaling the icon down. */
const SUPERSAMPLE = 4;

type Rgb = [number, number, number];
type Image = { width: number; height: number; pixels: Uint8Array };

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** 8-bit truecolour, non-interlaced: exactly what `icon-512.png` is. */
function decodeRgbPng(file: string): Image {
  const png = fs.readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (png[24] !== 8 || png[25] !== 2 || png[28] !== 0) {
    throw new Error(`${file}: expected 8-bit RGB, non-interlaced`);
  }
  const idat: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    const type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") idat.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * 3;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const left = x >= 3 ? pixels[y * stride + x - 3] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = x >= 3 && y > 0 ? pixels[(y - 1) * stride + x - 3] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      }
      pixels[y * stride + x] = (line[x] + predictor) & 0xff;
    }
  }
  return { width, height, pixels };
}

function encodeRgbPng(image: Image): Buffer {
  const stride = image.width * 3;
  const raw = Buffer.alloc((stride + 1) * image.height);
  for (let y = 0; y < image.height; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(
      image.pixels.subarray(y * stride, (y + 1) * stride),
      y * (stride + 1) + 1
    );
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(image.width, 0);
  ihdr.writeUInt32BE(image.height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array()),
  ]);
}

function hex(colour: string): Rgb {
  const n = Number.parseInt(colour.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Whether (x, y) falls inside a rounded square of side `size`. */
function insideRoundedSquare(x: number, y: number, size: number): boolean {
  const r = size * CORNER;
  const dx = Math.max(r - x, 0, x - (size - r));
  const dy = Math.max(r - y, 0, y - (size - r));
  return dx * dx + dy * dy <= r * r;
}

function splash(
  icon: Image,
  width: number,
  height: number,
  iconSize: number,
  background: Rgb
): Image {
  const pixels = new Uint8Array(width * height * 3);
  for (let i = 0; i < pixels.length; i += 3) pixels.set(background, i);

  const left = Math.round((width - iconSize) / 2);
  const top = Math.round((height - iconSize) / 2);
  const scale = icon.width / iconSize;
  const samples = SUPERSAMPLE * SUPERSAMPLE;

  for (let y = 0; y < iconSize; y++) {
    for (let x = 0; x < iconSize; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let covered = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const px = x + (sx + 0.5) / SUPERSAMPLE;
          const py = y + (sy + 0.5) / SUPERSAMPLE;
          if (!insideRoundedSquare(px, py, iconSize)) continue;
          const ix = Math.min(icon.width - 1, Math.floor(px * scale));
          const iy = Math.min(icon.height - 1, Math.floor(py * scale));
          const at = (iy * icon.width + ix) * 3;
          r += icon.pixels[at];
          g += icon.pixels[at + 1];
          b += icon.pixels[at + 2];
          covered++;
        }
      }
      const out = ((top + y) * width + left + x) * 3;
      const alpha = covered / samples;
      const mix = (sum: number, channel: number) =>
        Math.round(
          (covered ? sum / covered : 0) * alpha +
            background[channel] * (1 - alpha)
        );
      pixels[out] = mix(r, 0);
      pixels[out + 1] = mix(g, 1);
      pixels[out + 2] = mix(b, 2);
    }
  }
  return { width, height, pixels };
}

const icon = decodeRgbPng(path.join(PUBLIC, "icons/icon-512.png"));
const themes: SplashTheme[] = ["light", "dark"];
fs.mkdirSync(path.join(PUBLIC, "splash"), { recursive: true });

for (const screen of IPHONE_SCREENS) {
  for (const theme of themes) {
    const image = splash(
      icon,
      screen.width * screen.ratio,
      screen.height * screen.ratio,
      ICON_CSS_SIZE * screen.ratio,
      hex(THEME_BACKGROUND[theme])
    );
    const target = path.join(PUBLIC, `.${splashPath(screen, theme)}`);
    fs.writeFileSync(target, encodeRgbPng(image));
    console.log(path.relative(ROOT, target));
  }
}
