/** Seeded 2D noise. All functions are pure and return roughly [-1, 1] unless noted. */

export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GX = new Float32Array(16);
const GY = new Float32Array(16);
for (let i = 0; i < 16; i++) {
  GX[i] = Math.cos((i / 16) * Math.PI * 2);
  GY[i] = Math.sin((i / 16) * Math.PI * 2);
}

export interface Cell {
  /** distance to the nearest feature point, in cells */
  f1: number;
  /** distance to the second nearest */
  f2: number;
  /** stable random value 0..1 of the nearest cell */
  id: number;
  /** vector from the feature point to the sample */
  dx: number;
  dy: number;
}

export class Noise {
  private p = new Uint8Array(512);
  private r = new Float32Array(512);
  private cell: Cell = { f1: 0, f2: 0, id: 0, dx: 0, dy: 0 };

  constructor(seed = 1) {
    const rnd = mulberry(seed * 7919 + 17);
    const a = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i]!;
      a[i] = a[j]!;
      a[j] = t;
    }
    for (let i = 0; i < 512; i++) {
      this.p[i] = a[i & 255]!;
      this.r[i] = i < 256 ? rnd() : this.r[i - 256]!;
    }
  }

  /** Gradient noise. */
  n(x: number, y: number): number {
    const p = this.p;
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const X = x0 & 255;
    const Y = y0 & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p[X]! + Y;
    const b = p[X + 1]! + Y;
    const g00 = p[a]! & 15;
    const g10 = p[b]! & 15;
    const g01 = p[a + 1]! & 15;
    const g11 = p[b + 1]! & 15;
    const n00 = GX[g00]! * fx + GY[g00]! * fy;
    const n10 = GX[g10]! * (fx - 1) + GY[g10]! * fy;
    const n01 = GX[g01]! * fx + GY[g01]! * (fy - 1);
    const n11 = GX[g11]! * (fx - 1) + GY[g11]! * (fy - 1);
    const a0 = n00 + u * (n10 - n00);
    const a1 = n01 + u * (n11 - n01);
    return (a0 + v * (a1 - a0)) * 1.5;
  }

  /** Fractal sum. */
  fbm(x: number, y: number, oct = 5, gain = 0.5, lac = 2.03): number {
    let s = 0;
    let a = 1;
    let w = 0;
    for (let i = 0; i < oct; i++) {
      s += a * this.n(x, y);
      w += a;
      a *= gain;
      const nx = x * lac * 0.8 - y * lac * 0.6 + 13.7;
      y = x * lac * 0.6 + y * lac * 0.8 + 7.3;
      x = nx;
    }
    return s / w;
  }

  /** Sharp-crested mountain noise, 0..1. Crests are at 1. */
  ridge(x: number, y: number, oct = 6, gain = 0.5, lac = 2.07, sharp = 2): number {
    let s = 0;
    let a = 1;
    let w = 0;
    let prev = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(this.n(x, y));
      v = Math.pow(v < 0 ? 0 : v, sharp);
      s += a * v * prev;
      w += a;
      prev = v < 0 ? 0 : v > 1 ? 1 : v;
      a *= gain;
      const nx = x * lac * 0.8 - y * lac * 0.6 + 5.1;
      y = x * lac * 0.6 + y * lac * 0.8 + 9.2;
      x = nx;
    }
    return s / w;
  }

  /** Puffy noise, 0..1. */
  billow(x: number, y: number, oct = 4, gain = 0.5): number {
    let s = 0;
    let a = 1;
    let w = 0;
    for (let i = 0; i < oct; i++) {
      s += a * Math.abs(this.n(x, y));
      w += a;
      a *= gain;
      x = x * 2.03 + 3.3;
      y = y * 2.03 + 1.7;
    }
    return s / w;
  }

  /** Cellular noise. The returned object is reused, read it immediately. */
  cells(x: number, y: number, jitter = 0.9): Cell {
    const p = this.p;
    const r = this.r;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let f1 = 9;
    let f2 = 9;
    let id = 0;
    let bx = 0;
    let by = 0;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = xi + i;
        const cy = yi + j;
        const h = p[(p[cx & 255]! + cy) & 255]!;
        const px = cx + 0.5 + (r[h]! - 0.5) * jitter;
        const py = cy + 0.5 + (r[(h * 7 + 31) & 255]! - 0.5) * jitter;
        const dx = x - px;
        const dy = y - py;
        const d = dx * dx + dy * dy;
        if (d < f1) {
          f2 = f1;
          f1 = d;
          id = r[(h * 13 + 7) & 255]!;
          bx = dx;
          by = dy;
        } else if (d < f2) f2 = d;
      }
    }
    const c = this.cell;
    c.f1 = Math.sqrt(f1);
    c.f2 = Math.sqrt(f2);
    c.id = id;
    c.dx = bx;
    c.dy = by;
    return c;
  }
}

export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
