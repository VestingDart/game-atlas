/** Faceted cliffs for the needle: columns and the rock roots under the shelves. */
import type { Kit } from '../../engine/kit';
import { tileNoise } from '../../engine/noise';
import { outline, type Shelf } from './shape';

type P3 = readonly [number, number, number];

const nz = tileNoise(97);
const TONES = ['#4b443e', '#5c5349', '#6e6255', '#7d705f', '#554b44', '#66594c'];

/** Rock colour by world height: bands of strata, warmer and darker near the embers. */
function tone(y: number, a: number, x: number): string {
  const band = Math.floor(y * 0.85 + nz(a * 2.2, y * 0.2, 64) * 1.8);
  if (y < 4.5) return ['#3f2a22', '#54352a', '#33261f'][((band % 3) + 3) % 3]!;
  const i = Math.floor(Math.abs(Math.sin(band * 12.9) * 43758) % TONES.length);
  return nz(x * 0.4, y * 0.7, 64) > 0.32 ? '#857660' : TONES[i]!;
}

function skin(k: Kit, rings: P3[][]): void {
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j]!;
    const b = rings[j + 1]!;
    for (let i = 0; i < a.length; i++) {
      const n = (i + 1) % a.length;
      // a = upper ring, b = lower ring, both counter-clockwise on the map
      const c = tone((a[i]![1] + b[i]![1]) / 2, (i / a.length) * 12, a[i]![0] + a[i]![2]);
      k.tris([a[i]!, a[n]!, b[n]!], { c, ao: 0 });
      k.tris([a[i]!, b[n]!, b[i]!], { c: nz(i * 0.7, j * 0.9, 64) > 0.15 ? tone((a[i]![1] + b[i]![1]) / 2 - 0.8, i, j) : c, ao: 0 });
    }
  }
}

/** Free-standing rock column from y0 up to y1 with ledges and vertical ribs. */
export function crag(k: Kit, o: { x: number; z: number; y0: number; y1: number; r0: number; r1: number; seed: number; near: boolean; lean?: [number, number] }): void {
  const n = o.near ? Math.max(14, Math.round(o.r0 * 3.4)) : 11;
  const rows = Math.max(3, Math.round((o.y1 - o.y0) / (o.near ? 1.25 : 4)));
  const rings: P3[][] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows; // 0 top .. 1 foot
    const y = o.y1 - (o.y1 - o.y0) * t;
    const r = o.r1 + (o.r0 - o.r1) * t ** 1.25;
    const ledge = j % 3 === 0 ? 1.1 : j % 3 === 1 ? 0.95 : 1;
    const ring: P3[] = [];
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const a = u * Math.PI * 2;
      const rib = 1 + 0.3 * nz(u * 7 + o.seed, t * 1.4 + o.seed, 7) + 0.17 * Math.abs(nz(u * 19, t * 5 + o.seed, 19)) - 0.08;
      const q = r * rib * ledge;
      const cx = o.x + (o.lean?.[0] ?? 0) * (1 - t);
      const cz = o.z + (o.lean?.[1] ?? 0) * (1 - t);
      ring.push([cx + Math.cos(a) * q, y + (j && j < rows ? nz(u * 9, t * 9 + o.seed, 9) * 0.7 : j === 0 ? nz(u * 11, o.seed, 11) * 0.9 : 0), cz - Math.sin(a) * q]);
    }
    rings.push(ring);
  }
  skin(k, rings);
  const top = rings[0]!;
  const mid: P3 = [o.x + (o.lean?.[0] ?? 0), o.y1 + 0.6, o.z + (o.lean?.[1] ?? 0)];
  for (let i = 0; i < top.length; i++) k.tris([mid, top[i]!, top[(i + 1) % top.length]!], { c: '#6a6052', ao: 0 });
}

/** The rock under a shelf: hangs from its ragged edge and narrows towards the core of the needle. */
export function root(k: Kit, s: Shelf, o: { depth: number; to: [number, number]; keep: number; near: boolean }): void {
  const edge = outline(s, o.near ? 56 : 20);
  const n = edge.length;
  const rows = o.near ? Math.round(o.depth / 1.1) : 3;
  const rings: P3[][] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const f = (1 - o.keep) * t ** 1.5;
    const ledge = j % 3 === 1 ? 1.05 : j % 3 === 2 ? 0.93 : 1;
    rings.push(
      edge.map(([ex, ez], i) => {
        const u = i / n;
        const grow = j === 0 ? 1.02 : ledge * (1 + 0.24 * nz(u * 9 + s.seed, t * 2.5, 9) + 0.12 * Math.abs(nz(u * 23, t * 7, 23)) - 0.04);
        const x = s.x + ex * grow;
        const z = s.z + ez * grow;
        const y = j === 0 ? s.y + 0.47 : s.y + 0.2 - o.depth * t * (1 + 0.35 * nz(u * 7 + s.seed * 3, t, 7));
        return [x + (o.to[0] - x) * f, y, z + (o.to[1] - z) * f] as P3;
      }),
    );
  }
  skin(k, rings);
  // ragged teeth hanging below
  if (o.near) {
    const last = rings[rows]!;
    for (let i = 0; i < n; i += 4) {
      const p = last[i]!;
      k.spire(0.9 + (i % 3) * 0.3, 2 + (i % 5) * 0.6, 5, { x: p[0], y: p[1] + 1, z: p[2], rx: 180, c: TONES[i % 4]! });
    }
  }
}
