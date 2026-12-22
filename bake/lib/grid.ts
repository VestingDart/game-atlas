import { clamp } from './noise.ts';

/** Separable box blur, repeated three times: close to a gaussian. Radius in cells. */
export function blur(src: Float32Array, n: number, radius: number, passes = 3): Float32Array {
  let a = Float32Array.from(src);
  let b = new Float32Array(n * n);
  const r = Math.max(1, Math.round(radius));
  const w = 1 / (2 * r + 1);
  for (let k = 0; k < passes; k++) {
    for (let y = 0; y < n; y++) {
      const o = y * n;
      let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + clamp(x, 0, n - 1)]!;
      for (let x = 0; x < n; x++) {
        b[o + x] = s * w;
        s += a[o + Math.min(n - 1, x + r + 1)]! - a[o + Math.max(0, x - r)]!;
      }
    }
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[clamp(y, 0, n - 1) * n + x]!;
      for (let y = 0; y < n; y++) {
        a[y * n + x] = s * w;
        s += b[Math.min(n - 1, y + r + 1) * n + x]! - b[Math.max(0, y - r) * n + x]!;
      }
    }
  }
  return a;
}

export function sample(src: Float32Array, n: number, fx: number, fy: number): number {
  const x = clamp(fx, 0, n - 1.001);
  const y = clamp(fy, 0, n - 1.001);
  const x0 = x | 0;
  const y0 = y | 0;
  const u = x - x0;
  const v = y - y0;
  const o = y0 * n + x0;
  const a = src[o]! + (src[o + 1]! - src[o]!) * u;
  const b = src[o + n]! + (src[o + n + 1]! - src[o + n]!) * u;
  return a + (b - a) * v;
}

/** Catmull-Rom resample, keeps ridges crisp when scaling up. */
export function resample(src: Float32Array, n: number, m: number): Float32Array {
  const out = new Float32Array(m * m);
  const k = (n - 1) / (m - 1);
  if (m <= n) {
    // area average when shrinking
    const pre = k > 1.5 ? blur(src, n, k / 2, 1) : src;
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) out[y * m + x] = sample(pre, n, x * k, y * k);
    return out;
  }
  const w = (t: number): [number, number, number, number] => {
    const t2 = t * t;
    const t3 = t2 * t;
    return [
      -0.5 * t3 + t2 - 0.5 * t,
      1.5 * t3 - 2.5 * t2 + 1,
      -1.5 * t3 + 2 * t2 + 0.5 * t,
      0.5 * t3 - 0.5 * t2,
    ];
  };
  const at = (x: number, y: number) => src[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)]!;
  for (let y = 0; y < m; y++) {
    const fy = y * k;
    const y0 = Math.min(n - 2, Math.floor(fy));
    const wy = w(fy - y0);
    for (let x = 0; x < m; x++) {
      const fx = x * k;
      const x0 = Math.min(n - 2, Math.floor(fx));
      const wx = w(fx - x0);
      let s = 0;
      for (let j = 0; j < 4; j++) {
        let r = 0;
        for (let i = 0; i < 4; i++) r += wx[i]! * at(x0 - 1 + i, y0 - 1 + j);
        s += wy[j]! * r;
      }
      out[y * m + x] = s;
    }
  }
  return out;
}

/** Exact euclidean distance (in cells) to the nearest cell where mask is true. */
export function edt(mask: (i: number) => boolean, n: number): Float32Array {
  const INF = 1e12;
  const f = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) f[i] = mask(i) ? 0 : INF;
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  const g = new Float64Array(n);
  const pass = (get: (q: number) => number, set: (q: number, val: number) => void) => {
    for (let q = 0; q < n; q++) g[q] = get(q);
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (g[q]! + q * q - (g[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
      while (s <= z[k]!) {
        k--;
        s = (g[q]! + q * q - (g[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1]! < q) k++;
      d[q] = (q - v[k]!) * (q - v[k]!) + g[v[k]!]!;
    }
    for (let q = 0; q < n; q++) set(q, d[q]!);
  };
  for (let x = 0; x < n; x++) pass((q) => f[q * n + x]!, (q, val) => (f[q * n + x] = val));
  for (let y = 0; y < n; y++) pass((q) => f[y * n + q]!, (q, val) => (f[y * n + q] = val));
  const out = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) out[i] = Math.sqrt(Math.min(f[i]!, INF));
  return out;
}

export type Pt = readonly [number, number];

export function segDist(px: number, pz: number, a: Pt, b: Pt): { d: number; t: number } {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const l = dx * dx + dz * dz || 1e-9;
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / l);
  const ex = px - a[0] - dx * t;
  const ez = pz - a[1] - dz * t;
  return { d: Math.sqrt(ex * ex + ez * ez), t };
}

/** Signed distance to a polygon: positive inside. */
export function polyDist(px: number, pz: number, poly: readonly Pt[]): number {
  let d = 1e18;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    const s = segDist(px, pz, a, b).d;
    if (s < d) d = s;
    if (a[1] > pz !== b[1] > pz && px < ((b[0] - a[0]) * (pz - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? d : -d;
}

/** Catmull-Rom through the given points, resampled evenly. */
export function spline(pts: readonly Pt[], step = 0.4, closed = false): Pt[] {
  if (pts.length < 3) return densify(pts, step);
  const out: Pt[] = [];
  const n = pts.length;
  const g = (i: number): Pt => (closed ? pts[(i + n) % n]! : pts[clamp(i, 0, n - 1)]!);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = g(i - 1);
    const b = g(i);
    const c = g(i + 1);
    const d = g(i + 2);
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const k = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (q: 0 | 1) =>
        0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]!);
  return out;
}

export function densify(pts: readonly Pt[], step = 0.4): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}
