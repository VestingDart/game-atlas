/** Eigene Bausteine für Rom: Bögen, Kolosseum, Häuser, Pinien. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

type P2 = [number, number];
type P3 = [number, number, number];
const D = 180 / Math.PI;

export const TRAV = '#d6bf94';
export const TRAV2 = '#c2a87f';
export const BRICK = '#a65f45';
export const TERRA = '#b35434';
export const WIN = '#ffb24e';
export const DARK = '#4a372c';
const GREENS = ['#3d5122', '#4f6429', '#2f431d', '#687332'];

/** Ein Joch: zwei halbe Pfeiler und darüber der Zwickel mit Rundbogen. Entlang x, Fuß auf y = 0. */
export function archBay(k: Kit, w: number, h: number, d: number, o: { pier?: number; c?: string; c2?: string; spring?: number; seg?: number } = {}): void {
  const p = o.pier ?? w * 0.17;
  const r = w / 2 - p;
  const s = o.spring ?? Math.max(0.1, h - r - h * 0.14);
  const c = o.c ?? TRAV;
  for (const e of [-1, 1]) k.box(p, s, d, { c, x: e * (w / 2 - p / 2), ao: 0.25 });
  const n = o.seg ?? 6;
  const shape: P2[] = [[-w / 2, s]];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (Math.PI * i) / n;
    shape.push([Math.cos(a) * r, s + Math.sin(a) * Math.min(r, h - s - 0.08)]);
  }
  shape.push([w / 2, s], [w / 2, h], [-w / 2, h]);
  k.extrude(shape, d, { c: o.c2 ?? c, ao: 0 });
}

/** Wulst aus Laub. */
export function bush(k: Kit, x: number, y: number, z: number, r: number, i: number, squash = 0.7): void {
  k.crown(r, { c: GREENS[i % 4]!, tip: '#8a9444', x, y, z, squash, seed: i % 23, n: 0, lumps: 0.55 });
}

/** Punkte auf der Ellipse; 0 Grad liegt im Süden, 180 im Norden. */
const ell = (a: number, b: number, deg: number): P2 => [Math.sin(deg / D) * a, Math.cos(deg / D) * b];

function onRing(k: Kit, a: number, b: number, t0: number, t1: number, y: number, fn: (len: number) => void): void {
  const p = ell(a, b, t0);
  const q = ell(a, b, t1);
  const dx = q[0] - p[0];
  const dz = q[1] - p[1];
  k.at({ x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, y, ry: Math.atan2(-dz, dx) * D }, () => fn(Math.hypot(dx, dz)));
}

/** Quaderring zwischen zwei Ellipsen, für Stufen und Simse. */
function ringSeg(k: Kit, a0: number, b0: number, a1: number, b1: number, t0: number, t1: number, y0: number, y1: number, c: string, riser: string): void {
  const p = ell(a0, b0, t0);
  const q = ell(a0, b0, t1);
  const r = ell(a1, b1, t1);
  const s = ell(a1, b1, t0);
  k.face([[p[0], y1, p[1]], [s[0], y1, s[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]], { c, ao: 0 });
  // Stirn nach innen und außen
  k.face([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], { c: riser, ao: 0.1 });
  k.face([[s[0], y0, s[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], { c: riser, ao: 0.1 });
}

export const TIERS = [2.55, 2.3, 2.3, 2.0];

/**
 * Das Kolosseum: Nordseite steht in voller Höhe, nach Süden bricht der äußere Ring ab und gibt den Blick
 * auf Ränge, Arena und die Gänge darunter frei.
 */
export function colosseum(k: Kit, near: boolean): void {
  const r = mulberry(80);
  const A = 11.4;
  const B = 9.4;
  const N = near ? 52 : 18;
  const step = 360 / N;
  const off = (t: number) => Math.abs(((t - 192 + 540) % 360) - 180);
  const outer = (t: number) => {
    const d = off(t);
    return d < 72 ? 4 : d < 86 ? 3 : d < 100 ? 2 : d < 112 ? 1 : 0;
  };
  const middle = (t: number) => {
    const d = off(t);
    return d < 112 ? 3 : d < 138 ? 2 : 1;
  };
  // Stufensockel
  for (let i = 0; i < N; i++) {
    ringSeg(k, A + 0.75, B + 0.75, A - 0.8, B - 0.8, i * step, (i + 1) * step, -0.3, 0.14, '#b39d78', '#8f7b5c');
    ringSeg(k, A + 0.45, B + 0.45, A - 0.8, B - 0.8, i * step, (i + 1) * step, 0.14, 0.3, TRAV2, '#9c8765');
  }

  const rings = [
    { a: A, b: B, tiers: outer, d: 0.95, c: TRAV, c2: '#dfc99e' },
    { a: A - 1.75, b: B - 1.6, tiers: middle, d: 0.75, c: TRAV2, c2: '#cbb088' },
  ];
  rings.forEach((g, gi) => {
    for (let i = 0; i < N; i++) {
      const t0 = i * step;
      const t1 = t0 + step;
      const n = near || gi === 0 ? g.tiers(t0 + step / 2) : Math.min(2, g.tiers(t0 + step / 2));
      let y = 0.3;
      for (let j = 0; j < n; j++) {
        const h = TIERS[j]!;
        onRing(k, g.a, g.b, t0, t1, y, (len) => {
          const w = len + 0.05;
          if (j < 3) {
            archBay(k, w, h - 0.28, g.d, { pier: w * 0.19, c: g.c, c2: g.c2, seg: near ? 6 : 2 });
            if (near && gi === 0) {
              k.cyl(0.09, 0.11, h - 0.28, { c: '#ead7ae', x: -w / 2, z: g.d / 2, n: 6, ao: 0.15 });
              k.box(0.3, 0.1, 0.24, { c: '#efe0bc', x: -w / 2, y: h - 0.38, z: g.d / 2, ao: 0 });
              if (r() < (j === 0 ? 0.08 : 0.16)) bush(k, 0, 0, 0, w * 0.27, i + j * 7, 0.9);
              if (r() < 0.12) k.box(w * 0.36, 0.5 + r() * 0.3, 0.05, { c: WIN, y: 0.02, z: -g.d * 0.4, glow: 0.75, ao: 0.5 });
            }
          } else {
            k.box(w, h - 0.28, g.d * 0.8, { c: g.c, ao: 0.1 });
            if (i % 2 === 0) k.box(w * 0.26, 0.5, g.d * 0.85, { c: DARK, y: h * 0.3, ao: 0 });
            if (near) for (const e of [-0.27, 0.27]) k.box(0.12, 0.14, 0.18, { c: '#efe0bc', x: e * w, y: h - 0.62, z: g.d * 0.46, ao: 0 });
          }
          k.box(w + 0.08, 0.28, g.d + (gi ? 0.1 : 0.34), { c: '#e8d5ac', y: h - 0.28, ao: 0 });
        });
        y += h;
      }
      // Bruchkante: Ziegelkern und Grün
      const next = g.tiers(t1 + step / 2);
      const prev = g.tiers(t0 - step / 2);
      if (near && n > 0 && (next < n || prev < n)) {
        for (let j = 0; j < 7; j++) {
          const q = ell(g.a, g.b, t0 + r() * step);
          k.rock(0.22 + r() * 0.34, { c: j % 3 ? BRICK : TRAV2, x: q[0], y: y - 0.3 - r() * 1.1, z: q[1], seed: j + i, squash: 1 });
        }
      }
      if (near && n > 0 && r() < 0.4) {
        const q = ell(g.a, g.b, t0 + r() * step);
        bush(k, q[0], y - 0.12, q[1], 0.25 + r() * 0.36, i);
      }
      if (n === 0 || (gi === 0 && n === 1)) {
        // abgebrochene Pfeilerstümpfe und Trümmer
        const q = ell(g.a, g.b, t0);
        if (n === 0) k.box(0.55, 0.3 + r() * 1.1, 0.8, { c: TRAV2, x: q[0], y: 0.25, z: q[1], ry: t0, top: 0.8 });
        if (near && r() < 0.6) {
          const z = ell(g.a + 0.6 + r(), g.b + 0.6 + r(), t0 + r() * step);
          k.rock(0.2 + r() * 0.45, { c: r() < 0.3 ? BRICK : TRAV2, x: z[0], y: -0.05, z: z[1], seed: i });
          if (r() < 0.6) bush(k, z[0] + 0.35, -0.05, z[1], 0.32, i);
        }
      }
    }
  });

  // Ränge
  const steps = near ? 8 : 3;
  const M = near ? 56 : 18;
  const ia = 4.9;
  const ib = 3.5;
  const oa = A - 2.3;
  const ob = B - 2.1;
  for (let i = 0; i < M; i++) {
    const t0 = (i * 360) / M;
    const t1 = ((i + 1) * 360) / M;
    const d = off(t0);
    const lost = r() < 0.16;
    const top = d < 115 ? steps : Math.round(steps * 0.62);
    for (let j = 0; j < top - (lost ? 2 + Math.floor(r() * 3) : 0); j++) {
      const f0 = j / steps;
      const f1 = (j + 1) / steps;
      const aisle = i % 7 === 0;
      ringSeg(k, ia + (oa - ia) * f0, ib + (ob - ib) * f0, ia + (oa - ia) * f1 + 0.02, ib + (ob - ib) * f1 + 0.02, t0, t1, j ? 0.4 + j * 0.46 - 0.5 : 0.2, 0.9 + j * 0.46, aisle ? '#e2cfa6' : j % 2 ? '#c9ae82' : '#b59a72', j % 2 ? '#977a58' : '#8a6d4e');
    }
    if (near && lost) {
      const q = ell(ia + (oa - ia) * 0.6, ib + (ob - ib) * 0.6, t0);
      bush(k, q[0], 1.4, q[1], 0.45, i);
    }
    // Arenamauer
    onRing(k, ia, ib, t0, t1, 0.2, (len) => k.box(len + 0.03, 0.85, 0.22, { c: '#e0cba0' }));
  }
  // Arena: halb Sandboden, halb offene Gänge darunter
  k.face([[-4.9, 0.34, 0], [-4.3, 0.34, -1.9], [-2.6, 0.34, -3.0], [0, 0.34, -3.5], [2.6, 0.34, -3.0], [4.3, 0.34, -1.9], [4.9, 0.34, 0]].reverse() as P3[], { c: '#d2ad70', ao: 0 });
  k.face([[-4.9, 0.12, 0], [-4.3, 0.12, 1.9], [-2.6, 0.12, 3.0], [0, 0.12, 3.5], [2.6, 0.12, 3.0], [4.3, 0.12, 1.9], [4.9, 0.12, 0]] as P3[], { c: '#4e3a2b', ao: 0 });
  for (let z = 0.35; z < 3.2; z += 0.62) {
    const w = 9.6 * Math.sqrt(1 - (z / 3.5) ** 2);
    k.box(w, 0.42, 0.16, { c: '#b89a74', y: 0.1, z });
  }
  for (const x of [-2.4, 0, 2.4]) k.box(0.16, 0.44, 3, { c: '#a88a66', x, y: 0.1, z: 1.6 });
}

export interface HouseKit {
  kit: Kit;
  w: number;
}

/** Römische Häuser: Ocker, Ziegelrot, Mönch-und-Nonne-Dächer, ab und zu ein Geschlechterturm. */
export function romanHouses(near: boolean): HouseKit[] {
  const make = (w: number, d: number, h: number, wall: string, roof: string, kind: 'gable' | 'hip' | 'flat' | 'tower', seed: number): HouseKit => {
    const r = mulberry(seed * 71);
    const k = new Kit(wall);
    k.box(w, h + 0.1, d, { y: -0.1, ao: 0.36 });
    const cols = Math.max(1, Math.round(w / 0.3));
    const floors = Math.max(1, Math.round(h / 0.36));
    if (near)
      for (let f = 0; f < floors; f++)
        for (let i = 0; i < cols; i++) {
          const x = -w / 2 + ((i + 0.5) * w) / cols;
          const lit = r() < 0.16;
          k.box(0.09, 0.15, d + 0.02, { c: lit ? WIN : '#3c2c28', x, y: f * 0.36 + 0.12, glow: lit ? 0.9 : 0, ao: 0 });
        }
    if (kind === 'gable') k.roof(w + 0.1, d * 0.34, d + 0.14, { c: roof, y: h });
    else if (kind === 'hip') k.roof(w + 0.12, d * 0.36, d + 0.14, { c: roof, y: h, hip: 0.55 });
    else if (kind === 'flat') {
      k.box(w + 0.06, 0.07, d + 0.06, { c: '#c9a67c', y: h, ao: 0 });
      k.box(w * 0.45, 0.22, d * 0.5, { c: wall, x: w * 0.2, y: h + 0.06, ao: 0 });
      k.roof(w * 0.52, 0.12, d * 0.58, { c: roof, x: w * 0.2, y: h + 0.28 });
    } else {
      k.box(w + 0.08, 0.08, d + 0.08, { c: '#d3b489', y: h - 0.02, ao: 0 });
      k.spire(w * 0.8, 0.34, 4, { c: roof, y: h + 0.05 });
    }
    if (near && kind !== 'tower') k.box(0.08, 0.24, 0.08, { c: '#8a5138', x: -w * 0.3, y: h + 0.05, ao: 0 });
    return { kit: k, w };
  };
  return [
    make(0.9, 0.7, 0.8, '#d9a25e', TERRA, 'gable', 1),
    make(0.75, 0.72, 1.1, '#c97a4a', '#9c4430', 'hip', 2),
    make(1.1, 0.68, 0.66, '#e3c38c', '#c2633c', 'gable', 3),
    make(0.8, 0.75, 0.95, '#b96a44', '#a84c32', 'flat', 4),
    make(0.95, 0.66, 0.74, '#e8d2a8', '#b85a36', 'hip', 5),
    make(0.7, 0.66, 0.6, '#cf8f58', '#8f3f2c', 'gable', 6),
    make(0.46, 0.46, 1.9, '#b5825c', '#94452f', 'tower', 7),
  ];
}

/** Schirmpinie, etwa 2 Einheiten hoch. */
export function stonePine(seed: number): Kit {
  const k = new Kit();
  const r = mulberry(seed * 19);
  const lean = (r() - 0.5) * 0.35;
  k.tube([[0, 0, 0], [lean * 0.3, 0.6, 0], [lean * 0.8, 1.15, 0.05], [lean, 1.5, 0.05]], (t) => 0.085 - t * 0.04, { c: '#6e4632', n: 5 });
  for (const [dx, dz] of [[-0.4, 0.05], [0.4, -0.1]] as const) k.beam([lean * 0.8, 1.15, 0.05], [lean + dx, 1.6, dz], 0.05, { c: '#6e4632' });
  k.crown(0.72, { c: '#23391c', tip: '#5d7030', x: lean, y: 1.48, squash: 0.36, seed, n: 1, lumps: 0.3 });
  k.crown(0.42, { c: '#2b4220', tip: '#697a34', x: lean + 0.3, y: 1.74, z: 0.14, squash: 0.4, seed: seed + 4, n: 0 });
  k.crown(0.38, { c: '#2b4220', tip: '#697a34', x: lean - 0.36, y: 1.66, z: -0.16, squash: 0.42, seed: seed + 9, n: 0 });
  return k;
}

export function sheep(): Kit {
  const k = new Kit('#e4ddcd');
  for (const [x, z] of [[-0.09, 0.12], [0.09, 0.12], [-0.09, -0.12], [0.09, -0.12]] as const) k.box(0.05, 0.15, 0.05, { c: '#3a2f28', x, z });
  k.crown(0.19, { y: 0.1, squash: 0.75, seed: 3, n: 0, lumps: 0.3, ao: 0.3 });
  k.ball(0.085, { c: '#3a2f28', y: 0.22, z: 0.2, n: 6 });
  return k;
}

export function horse(c = '#5a3522', rider = '#e8e0d0'): Kit {
  const k = new Kit(c);
  for (const [x, z] of [[-0.09, 0.22], [0.09, 0.22], [-0.09, -0.22], [0.09, -0.22]] as const) k.beam([x, 0, z + (z > 0 ? 0.08 : -0.08)], [x, 0.35, z], 0.07);
  k.tube([[0, 0.42, -0.3], [0, 0.44, 0], [0, 0.46, 0.28]], (t) => 0.11 + Math.sin(t * Math.PI) * 0.05, { n: 7 });
  k.tube([[0, 0.46, 0.24], [0, 0.72, 0.4], [0, 0.66, 0.56]], (t) => 0.09 - t * 0.04, { n: 6 });
  k.tube([[0, 0.5, -0.32], [0, 0.3, -0.48]], 0.035, { c: '#221812', n: 4 });
  k.box(0.17, 0.26, 0.13, { c: rider, y: 0.53, top: 0.7 });
  k.ball(0.07, { c: rider, y: 0.77, n: 6 });
  k.box(0.14, 0.03, 0.18, { c: '#8a2030', y: 0.54, ao: 0 });
  return k;
}
