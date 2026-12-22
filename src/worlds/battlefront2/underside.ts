import type { WorldCtx } from '../../engine/world';
import { clipAt } from '../../engine/terrain';
import { tileNoise } from '../../engine/noise';

type P3 = [number, number, number];

export interface UnderOptions {
  /** must match terrain.bottom of the meta */
  rim: number;
  depth: number;
  /** rock colours, top to tip */
  colors: string[];
  seed?: number;
}

/** Jagged, downward tapering rock below a cut block, so that it reads as a torn-out piece of a planet. */
export function underside(ctx: WorldCtx, o: UnderOptions): void {
  const grid = ctx.grid;
  if (!grid) return;
  const step = ctx.near ? 1.1 : 4.9;
  const n = Math.round(98 / step) + 1;
  const at = (i: number) => -49 + i * step;
  const inside = new Uint8Array(n * n);
  const d = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      inside[j * n + i] = clipAt(grid, at(i), at(j)) > 0 ? 1 : 0;
      d[j * n + i] = inside[j * n + i] ? 1e3 : 0;
    }
  const relax = (i: number, j: number, di: number, dj: number) => {
    const a = i + di;
    const b = j + dj;
    if (a < 0 || b < 0 || a >= n || b >= n) return;
    d[j * n + i] = Math.min(d[j * n + i]!, d[b * n + a]! + Math.hypot(di, dj) * step);
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const [a, b] of [[-1, 0], [0, -1], [-1, -1], [1, -1]] as const) relax(i, j, a, b);
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]] as const) relax(i, j, a, b);
  let far = 1;
  for (const v of d) if (v > far && v < 1e3) far = v;

  const nz = tileNoise((o.seed ?? 1) * 11 + 2);
  const fine = tileNoise((o.seed ?? 1) * 17 + 9);
  const pt = (i: number, j: number, ni: number, nj: number): P3 => {
    let x = at(i);
    let z = at(j);
    if (!inside[j * n + i]) {
      // pull the vertex onto the outline
      let lo = 0;
      let hi = 1;
      const x1 = at(ni);
      const z1 = at(nj);
      for (let k = 0; k < 8; k++) {
        const m = (lo + hi) / 2;
        if (clipAt(grid, x + (x1 - x) * m, z + (z1 - z) * m) > 0) hi = m;
        else lo = m;
      }
      x += (x1 - x) * hi;
      z += (z1 - z) * hi;
      return [x, -o.rim, z];
    }
    const t = Math.min(1, d[j * n + i]! / far);
    const big = nz(x * 0.16 + 3, z * 0.16 + 5, 64);
    const spike = Math.max(0, fine(x * 0.42 + 11, z * 0.42 + 7, 64));
    const y = -o.rim - o.depth * Math.pow(t, 0.85) * Math.max(0.15, 0.75 + big * 0.9) - spike * spike * o.depth * 1.5 * Math.min(1, t * 3);
    const wob = fine(x * 0.8, z * 0.8 + 30, 64) * step * 0.45 * Math.min(1, t * 4);
    return [x + wob, y, z - wob];
  };
  const bands: P3[][] = o.colors.map(() => []);
  const tri = (a: P3, b: P3, c: P3) => {
    const y = -(a[1] + b[1] + c[1]) / 3 - o.rim;
    const k = Math.min(o.colors.length - 1, Math.max(0, Math.floor((y / (o.depth * 1.15) + nz(a[0] * 0.3, a[2] * 0.3 + 40, 64) * 0.25) * o.colors.length)));
    bands[k]!.push(a, b, c);
  };
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
      const near = c.find(([a, b]) => inside[b * n + a]);
      if (!near) continue;
      const p = c.map(([a, b]) => pt(a, b, near[0], near[1]));
      tri(p[0]!, p[1]!, p[2]!);
      tri(p[0]!, p[2]!, p[3]!);
    }
  const k = ctx.kit();
  bands.forEach((pts, i) => {
    if (pts.length) k.tris(pts, { c: o.colors[i]!, ao: 0 });
  });
  ctx.mesh(k);
}
