import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three';

/** Small seeded generator, stable across browsers. */
export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Tiling gradient noise with the given period. */
export function tileNoise(seed: number): (x: number, y: number, period: number) => number {
  const r = mulberry(seed);
  const p = new Uint8Array(512);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = p[i]!;
    p[i] = p[j]!;
    p[j] = t;
  }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i]!;
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (h: number, x: number, y: number) => {
    const a = (h & 15) * 0.392699;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  return (x, y, per) => {
    const X = Math.floor(x);
    const Y = Math.floor(y);
    const fx = x - X;
    const fy = y - Y;
    const w = (v: number) => ((v % per) + per) % per;
    const a = p[w(X)]!;
    const b = p[w(X + 1)]!;
    const y0 = w(Y);
    const y1 = w(Y + 1);
    const u = f(fx);
    const v = f(fy);
    const n0 = g(p[a + y0]!, fx, fy) + u * (g(p[b + y0]!, fx - 1, fy) - g(p[a + y0]!, fx, fy));
    const n1 = g(p[a + y1]!, fx, fy - 1) + u * (g(p[b + y1]!, fx - 1, fy - 1) - g(p[a + y1]!, fx, fy - 1));
    return (n0 + v * (n1 - n0)) * 1.5;
  };
}

/** r: soft fbm, g/b: its slope, a: fine grain. Used for surface detail, water, clouds and haze. */
export function noiseTexture(n = 256): DataTexture {
  const nz = tileNoise(7);
  const h = new Float32Array(n * n);
  const grain = mulberry(3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      let a = 1;
      let w = 0;
      for (let o = 0; o < 6; o++) {
        const per = 4 << o;
        s += a * nz((x / n) * per + 0.37 * o, (y / n) * per, per);
        w += a;
        a *= 0.55;
      }
      h[y * n + x] = s / w;
    }
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const gx = h[y * n + ((x + 1) % n)]! - h[y * n + ((x + n - 1) % n)]!;
      const gy = h[((y + 1) % n) * n + x]! - h[((y + n - 1) % n) * n + x]!;
      d[i * 4] = Math.max(0, Math.min(255, (h[i]! * 0.9 + 0.5) * 255));
      d[i * 4 + 1] = Math.max(0, Math.min(255, (gx * 3.4 + 0.5) * 255));
      d[i * 4 + 2] = Math.max(0, Math.min(255, (gy * 3.4 + 0.5) * 255));
      d[i * 4 + 3] = grain() * 255;
    }
  const t = new DataTexture(d, n, n, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
