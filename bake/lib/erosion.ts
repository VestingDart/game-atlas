import { mulberry, clamp } from './noise.ts';
import { resample, blur } from './grid.ts';

export interface ErodeOptions {
  /** droplets per 1000 cells, typical 60..400 */
  amount?: number;
  /** 0..1, how deep the droplets cut */
  strength?: number;
  /** steps a droplet lives */
  life?: number;
  /** grid resolution the simulation runs at */
  at?: number;
  seed?: number;
  /** 0..1 per cell of the full grid, where erosion acts */
  mask?: Float32Array;
}

/**
 * Droplet erosion after Hans Theobald Beyer. Works on a copy at `at` resolution and
 * adds only the difference back, so fine detail of the input survives.
 */
export function erode(H: Float32Array, n: number, size: number, o: ErodeOptions = {}): void {
  const m = Math.min(n, o.at ?? 512);
  const low = m === n ? Float32Array.from(H) : resample(H, n, m);
  const before = Float32Array.from(low);
  const cell = size / (m - 1);
  const scale = 1 / (cell * 90); // normalise slopes to what the constants below expect
  for (let i = 0; i < low.length; i++) low[i]! *= scale;

  const rnd = mulberry(o.seed ?? 11);
  const drops = Math.round(((o.amount ?? 160) * m * m) / 1000);
  const life = o.life ?? 48;
  const k = o.strength ?? 0.5;
  const inertia = 0.06;
  const capF = 4.5;
  const minCap = 0.0008;
  const dep = 0.25;
  const ero = 0.32 * k;
  const evap = 0.018;
  const grav = 4;

  const R = 3;
  const bo: number[] = [];
  const bw: number[] = [];
  let sum = 0;
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) {
      const w = Math.max(0, R - Math.hypot(x, y));
      if (w > 0) {
        bo.push(y * m + x);
        bw.push(w);
        sum += w;
      }
    }
  for (let i = 0; i < bw.length; i++) bw[i]! /= sum;

  for (let d = 0; d < drops; d++) {
    let px = R + 1 + rnd() * (m - 2 * R - 3);
    let py = R + 1 + rnd() * (m - 2 * R - 3);
    let dx = 0;
    let dy = 0;
    let sp = 1;
    let wat = 1;
    let sed = 0;
    for (let s = 0; s < life; s++) {
      const x0 = px | 0;
      const y0 = py | 0;
      const u = px - x0;
      const v = py - y0;
      const i = y0 * m + x0;
      const a = low[i]!;
      const b = low[i + 1]!;
      const c = low[i + m]!;
      const e = low[i + m + 1]!;
      const gx = (b - a) * (1 - v) + (e - c) * v;
      const gy = (c - a) * (1 - u) + (e - b) * u;
      const h = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
      dx = dx * inertia - gx * (1 - inertia);
      dy = dy * inertia - gy * (1 - inertia);
      const len = Math.hypot(dx, dy);
      if (len < 1e-9) break;
      dx /= len;
      dy /= len;
      px += dx;
      py += dy;
      if (px < R + 1 || py < R + 1 || px > m - R - 2 || py > m - R - 2) break;
      const X = px | 0;
      const Y = py | 0;
      const U = px - X;
      const V = py - Y;
      const j = Y * m + X;
      const nh = low[j]! * (1 - U) * (1 - V) + low[j + 1]! * U * (1 - V) + low[j + m]! * (1 - U) * V + low[j + m + 1]! * U * V;
      const dh = nh - h;
      const cap = Math.max(-dh * sp * wat * capF, minCap);
      if (sed > cap || dh > 0) {
        const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * dep;
        sed -= q;
        low[i]! += q * (1 - u) * (1 - v);
        low[i + 1]! += q * u * (1 - v);
        low[i + m]! += q * (1 - u) * v;
        low[i + m + 1]! += q * u * v;
      } else {
        const q = Math.min((cap - sed) * ero, -dh);
        for (let b2 = 0; b2 < bo.length; b2++) low[i + bo[b2]!]! -= q * bw[b2]!;
        sed += q;
      }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * grav));
      wat *= 1 - evap;
    }
  }
  for (let i = 0; i < low.length; i++) low[i] = low[i]! / scale - before[i]!;
  const diff = m === n ? low : resample(low, m, n);
  for (let i = 0; i < H.length; i++) H[i]! += diff[i]! * (o.mask ? o.mask[i]! : 1);
}

/** Lets material slide until no slope is steeper than `angle` (rise per unit). */
export function thermal(H: Float32Array, n: number, size: number, angle = 1.1, passes = 12, mask?: Float32Array): void {
  const cell = size / (n - 1);
  const T = angle * cell;
  const N = [1, -1, n, -n];
  for (let p = 0; p < passes; p++) {
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const i = y * n + x;
        if (mask && mask[i]! < 0.01) continue;
        const h = H[i]!;
        let best = 0;
        let bj = -1;
        for (const o of N) {
          const d = h - H[i + o]!;
          if (d > best) {
            best = d;
            bj = i + o;
          }
        }
        if (best > T) {
          const q = (best - T) * 0.35 * (mask ? mask[i]! : 1);
          H[i]! -= q;
          H[bj]! += q;
        }
      }
  }
}

/** Upstream catchment per cell (log scaled 0..1): where water would collect. */
export function flow(H: Float32Array, n: number, at = 512): Float32Array {
  const m = Math.min(at, n);
  const h = blur(resample(H, n, m), m, 1, 1);
  const order = Uint32Array.from({ length: m * m }, (_, i) => i);
  const sorted = Array.from(order).sort((a, b) => h[b]! - h[a]!);
  const acc = new Float32Array(m * m).fill(1);
  const nb = [1, -1, m, -m, m + 1, m - 1, -m + 1, -m - 1];
  for (const i of sorted) {
    const x = i % m;
    const y = (i / m) | 0;
    if (x < 1 || y < 1 || x > m - 2 || y > m - 2) continue;
    let best = 0;
    let bj = -1;
    for (let k = 0; k < 8; k++) {
      const j = i + nb[k]!;
      const d = (h[i]! - h[j]!) * (k < 4 ? 1 : 0.7071);
      if (d > best) {
        best = d;
        bj = j;
      }
    }
    if (bj >= 0) acc[bj]! += acc[i]!;
  }
  let max = 1;
  for (const a of acc) if (a > max) max = a;
  const l = Math.log(max);
  for (let i = 0; i < acc.length; i++) acc[i] = clamp(Math.log(acc[i]!) / l);
  return m === n ? acc : resample(acc, m, n);
}
