import { mkdir, writeFile } from 'node:fs/promises';
import { deflateRawSync } from 'node:zlib';
import { join } from 'node:path';
import sharp from 'sharp';
import { blur, edt, resample, sample } from './grid.ts';
import { clamp, lerp, smooth } from './noise.ts';
import { SIZE, type Sculpt } from './sculpt.ts';

export interface PatchHeader {
  /** grid points per side */
  g: number;
  /** height range in map units */
  min: number;
  max: number;
  /** true when the outline is a cut (vertical walls) */
  cut: boolean;
  /** grid points per side of the density maps */
  mg: number;
  masks: string[];
}

/** Portion of the sky visible from each cell, 0..1, at resolution m. */
function skyView(H: Float32Array, n: number, m: number): Float32Array {
  const h = resample(H, n, m);
  const cell = SIZE / (m - 1);
  const out = new Float32Array(m * m);
  const dirs = 12;
  const steps = [1, 2, 3, 5, 8, 12, 18, 27, 40, 60];
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      const h0 = h[y * m + x]!;
      let s = 0;
      for (let d = 0; d < dirs; d++) {
        const a = (d / dirs) * Math.PI * 2;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        let t = 0;
        for (const k of steps) {
          const X = Math.round(x + cx * k);
          const Y = Math.round(y + cy * k);
          if (X < 0 || Y < 0 || X >= m || Y >= m) break;
          const v = (Math.max(h[Y * m + X]!, 0) - h0) / (k * cell);
          if (v > t) t = v;
        }
        s += 1 - t / Math.sqrt(1 + t * t);
      }
      out[y * m + x] = s / dirs;
    }
  return blur(out, m, 1, 1);
}

function encodeGrid(header: PatchHeader, h: Float32Array, sdf: Float32Array, masks: Float32Array[]): Buffer {
  const { g, min, max } = header;
  const u16 = new Uint16Array(g * g);
  for (let i = 0; i < h.length; i++) u16[i] = Math.round(clamp((h[i]! - min) / (max - min)) * 65535);
  // second-order prediction (left + up - upleft), split into low and high bytes: packs far better
  const lo = new Uint8Array(g * g);
  const hi = new Uint8Array(g * g);
  for (let y = 0; y < g; y++)
    for (let x = 0; x < g; x++) {
      const i = y * g + x;
      const a = x ? u16[i - 1]! : 0;
      const b = y ? u16[i - g]! : 0;
      const c = x && y ? u16[i - g - 1]! : 0;
      const pred = x && y ? a + b - c : a + b;
      let d = (u16[i]! - pred) & 0xffff;
      if (d > 32767) d -= 65536;
      const zz = (d < 0 ? -d * 2 - 1 : d * 2) & 0xffff;
      lo[i] = zz & 255;
      hi[i] = zz >> 8;
    }
  const s8 = new Uint8Array(g * g);
  for (let i = 0; i < sdf.length; i++) s8[i] = Math.round(clamp(sdf[i]! / 4, -1, 1) * 127) + 128;
  const parts: Buffer[] = [];
  const head = Buffer.from(JSON.stringify(header), 'utf8');
  const len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  parts.push(len, head, Buffer.from(lo), Buffer.from(hi), Buffer.from(s8));
  for (const m of masks) parts.push(Buffer.from(Uint8Array.from(m, (v) => Math.round(clamp(v) * 255))));
  return deflateRawSync(Buffer.concat(parts), { level: 9 });
}

/** Clip field: where the terrain mesh exists. */
function outline(t: Sculpt): Float32Array {
  const out = new Float32Array(t.n * t.n);
  if (t.S) out.set(t.S);
  else out.fill(9);
  // stay inside the sheet and do not mesh the deep sea
  t.each((x, z, i) => {
    const e = 50 - Math.max(Math.abs(x), Math.abs(z)) - 0.15;
    out[i] = Math.min(out[i]!, e);
    if (!t.S) out[i] = Math.min(out[i]!, t.H[i]! + 3.2);
  });
  return out;
}

export async function writePatch(t: Sculpt, dir: string, name: string, o: { g?: number; tex?: number; far?: number; farTex?: number } = {}): Promise<{ bytes: number; min: number; max: number }> {
  await mkdir(dir, { recursive: true });
  const n = t.n;
  const g = o.g ?? 321;
  const tex = o.tex ?? 1024;

  // --- geometry
  const clip = outline(t);
  let min = 1e9;
  let max = -1e9;
  for (let i = 0; i < t.H.length; i++) {
    if (clip[i]! < -1.5) continue;
    if (t.H[i]! < min) min = t.H[i]!;
    if (t.H[i]! > max) max = t.H[i]!;
  }
  min = Math.max(min, -8);
  max = Math.max(max, min + 0.01);
  if (t.W.some((w) => w > 0.2)) t.masks.set('water', t.W);
  const names = [...t.masks.keys()];
  const mg = names.length ? 160 : 0;
  const header: PatchHeader = { g, min, max, cut: !!t.S, mg, masks: names };
  const masks = names.map((k) => resample(t.masks.get(k)!, n, mg));
  const grid = encodeGrid(header, resample(t.H, n, g), resample(clip, n, g), masks);
  await writeFile(join(dir, `${name}.bin`), grid);

  const fg = o.far ?? 97;
  const far = encodeGrid({ ...header, g: fg, mg: 0, masks: [] }, resample(blur(t.H, n, n / fg / 2.5, 1), n, fg), resample(clip, n, fg), []);
  await writeFile(join(dir, `${name}.far.bin`), far);

  // --- surface: normal x/z, sky view, inland water as four grey tiles in one image
  const full = new Float32Array(n * n);
  for (let i = 0; i < full.length; i++) full[i] = t.H[i]! + t.bump[i]! * (1 - t.W[i]!);
  const cell = SIZE / (n - 1);
  const nx = new Float32Array(n * n);
  const nz = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const x0 = Math.max(0, x - 1);
      const x1 = Math.min(n - 1, x + 1);
      const y0 = Math.max(0, y - 1);
      const y1 = Math.min(n - 1, y + 1);
      const gx = (full[y * n + x1]! - full[y * n + x0]!) / ((x1 - x0) * cell);
      const gz = (full[y1 * n + x]! - full[y0 * n + x]!) / ((y1 - y0) * cell);
      const l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
      nx[i] = -gx * l;
      nz[i] = -gz * l;
    }
  const ao = resample(skyView(t.H, n, 512), 512, n);
  const T = tex;
  const sheet = Buffer.alloc(T * 2 * T * 2);
  const put = (src: Float32Array, ox: number, oy: number, map: (v: number) => number) => {
    const r = n === T ? src : resample(src, n, T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) sheet[(y + oy * T) * T * 2 + x + ox * T] = Math.round(clamp(map(r[y * T + x]!)) * 255);
  };
  put(nx, 0, 0, (v) => v * 0.5 + 0.5);
  put(nz, 1, 0, (v) => v * 0.5 + 0.5);
  put(ao, 0, 1, (v) => v);
  put(t.W, 1, 1, (v) => v);
  await sharp(sheet, { raw: { width: T * 2, height: T * 2, channels: 1 } }).webp({ quality: 82, effort: 5 }).toFile(join(dir, `${name}.relief.webp`));

  // --- colour
  const col = colorBuffer(t, clip);
  const img = sharp(col, { raw: { width: n, height: n, channels: 4 } });
  await img.clone().resize(T, T, { kernel: 'lanczos3' }).webp({ quality: 84, alphaQuality: 90, effort: 5, smartSubsample: true }).toFile(join(dir, `${name}.color.webp`));
  // the far version gets its shading baked in, it has no normal map
  const farCol = farColor(t, col, nx, nz, ao);
  await sharp(farCol, { raw: { width: n, height: n, channels: 4 } }).resize(o.farTex ?? 256, o.farTex ?? 256, { kernel: 'lanczos3' }).webp({ quality: 82, alphaQuality: 80, effort: 5, smartSubsample: true }).toFile(join(dir, `${name}.far.webp`));
  return { bytes: grid.length, min, max };
}

function colorBuffer(t: Sculpt, clip: Float32Array): Buffer {
  const n = t.n;
  const out = Buffer.alloc(n * n * 4);
  // bleed land colours into the clipped area so that borders do not pick up grey
  const near = edt((i) => clip[i]! > 0, n);
  for (let i = 0; i < n * n; i++) {
    const c = i * 3;
    const k = near[i]! > 0 ? 1 : 1;
    out[i * 4] = Math.round(clamp(t.C[c]! * k) * 255);
    out[i * 4 + 1] = Math.round(clamp(t.C[c + 1]! * k) * 255);
    out[i * 4 + 2] = Math.round(clamp(t.C[c + 2]! * k) * 255);
    // alpha carries emission, inverted so that it never reaches zero
    out[i * 4 + 3] = 255 - Math.round(clamp(t.E[i]!) * 250);
  }
  return out;
}

function farColor(t: Sculpt, col: Buffer, nx: Float32Array, nz: Float32Array, ao: Float32Array): Buffer {
  const n = t.n;
  const out = Buffer.from(col);
  for (let i = 0; i < n * n; i++) {
    const fine = (nx[i]! * -0.6 + nz[i]! * -0.55) * 0.34; // fine relief only, large forms are lit live
    const k = lerp(0.62, 1.04, ao[i]!) * (1 + fine);
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(clamp((col[i * 4 + c]! / 255) * k) * 255);
  }
  return out;
}

/** Shaded top view with labels, for checking a layout without starting the app. */
export async function writePreview(t: Sculpt, file: string, marks: { x: number; z: number; label: string }[] = []): Promise<void> {
  const n = t.n;
  const clip = outline(t);
  const ao = resample(skyView(t.H, n, 512), 512, n);
  const cell = SIZE / (n - 1);
  const buf = Buffer.alloc(n * n * 3);
  const L = [-0.55, 0.62, -0.56];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const f = (a: number, b: number) => t.H[b * n + a]! + t.bump[b * n + a]!;
      const gx = (f(Math.min(n - 1, x + 1), y) - f(Math.max(0, x - 1), y)) / (2 * cell);
      const gz = (f(x, Math.min(n - 1, y + 1)) - f(x, Math.max(0, y - 1))) / (2 * cell);
      const l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
      const d = Math.max(0, (-gx * L[0]! + L[1]! - gz * L[2]!) * l);
      let r = t.C[i * 3]!;
      let g = t.C[i * 3 + 1]!;
      let b = t.C[i * 3 + 2]!;
      const lit = (0.35 + 0.95 * d) * lerp(0.45, 1.05, ao[i]!);
      r *= lit * 1.06;
      g *= lit;
      b *= lit * 0.95;
      const w = t.W[i]!;
      r = lerp(r, 0.13, w * 0.85);
      g = lerp(g, 0.3, w * 0.85);
      b = lerp(b, 0.38, w * 0.85);
      if (t.H[i]! <= 0) {
        const k = smooth(0, -4, t.H[i]!);
        r = lerp(lerp(r, 0.16, 0.6), 0.03, k);
        g = lerp(lerp(g, 0.34, 0.6), 0.07, k);
        b = lerp(lerp(b, 0.4, 0.6), 0.1, k);
      }
      if (clip[i]! < 0) r = g = b = 0.03;
      const e = t.E[i]!;
      buf[i * 3] = Math.round(clamp(r + e * 0.6) * 255);
      buf[i * 3 + 1] = Math.round(clamp(g + e * 0.25) * 255);
      buf[i * 3 + 2] = Math.round(clamp(b) * 255);
    }
  const S = 1024;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
  const p = (v: number) => (((v + 50) / 100) * S).toFixed(1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" font-family="DejaVu Sans" font-size="15">
${[-40, -30, -20, -10, 0, 10, 20, 30, 40].map((v) => `<path d="M${p(v)} 0V${S}M0 ${p(v)}H${S}" stroke="#fff" stroke-opacity="${v ? 0.1 : 0.28}"/><text x="${p(v)}" y="13" font-size="11" fill="#fff" fill-opacity=".6">${v}</text><text x="2" y="${p(v)}" font-size="11" fill="#fff" fill-opacity=".6">${v}</text>`).join('')}
${marks.map((m) => `<circle cx="${p(m.x)}" cy="${p(m.z)}" r="4" fill="#ff5a14" stroke="#000"/><text x="${+p(m.x) + 7}" y="${+p(m.z) + 5}" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${esc(m.label)}</text>`).join('')}
</svg>`;
  await mkdir(join(file, '..'), { recursive: true });
  const base = await sharp(buf, { raw: { width: n, height: n, channels: 3 } }).resize(S, S).png().toBuffer();
  await sharp(base).composite([{ input: Buffer.from(svg) }]).png().toFile(file);
}

export { sample };
