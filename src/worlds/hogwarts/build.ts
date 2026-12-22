/** Own building parts for the Highland diorama: masonry, towers, halls, houses, arched crossings. */
import type { Kit, Part } from '../../engine/kit';

export type P3 = [number, number, number];
type V2 = [number, number];

export const STONE = '#b9a27c';
export const STONE2 = '#a48d6c';
export const DARK = '#7d6c58';
export const TRIM = '#d6c29a';
export const SLATE = '#42485c';
export const SLATE2 = '#515b70';
export const COPPER = '#4f8272';
export const WOOD = '#4e3727';
export const WIN = '#ffab45';
export const WIN2 = '#ffd27a';
export const GOLD = '#d9a94a';

/** Pointed window facing +z, sill at y. */
export function lancet(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { ry?: number; frame?: boolean; c?: string; glow?: number } = {}): void {
  k.at({ x, y, z, ry: o.ry ?? 0 }, () => {
    if (o.frame) k.extrude([[-w / 2 - 0.05, -0.05], [w / 2 + 0.05, -0.05], [w / 2 + 0.05, h * 0.66], [0, h + 0.09], [-w / 2 - 0.05, h * 0.66]], 0.05, { c: TRIM, ao: 0 });
    k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.66], [0, h], [-w / 2, h * 0.66]], o.frame ? 0.09 : 0.05, { c: o.c ?? WIN, glow: o.glow ?? 1, ao: 0 });
    if (o.frame && w > 0.24) k.box(0.035, h * 0.9, 0.11, { c: DARK, ao: 0 }).box(w, 0.035, 0.11, { c: DARK, y: h * 0.55, ao: 0 });
  });
}

/** Little lit slit, the cheap window used by the hundred. */
export function slit(k: Kit, x: number, y: number, z: number, ry: number, w = 0.1, h = 0.22, c = WIN): void {
  const a = (ry * Math.PI) / 180;
  const ux = (Math.cos(a) * w) / 2;
  const uz = (-Math.sin(a) * w) / 2;
  const A: P3 = [x - ux, y, z - uz];
  const B: P3 = [x + ux, y, z + uz];
  const C: P3 = [x + ux, y + h, z + uz];
  const D: P3 = [x - ux, y + h, z - uz];
  k.tris([A, B, C, A, C, D], { c, glow: 1, ao: 0 });
}

export interface TowerO {
  x: number;
  z: number;
  y?: number;
  r: number;
  h: number;
  /** height of the roof; 0 = battlements */
  cone: number;
  c?: string;
  roof?: string;
  n?: number;
  rows?: number;
  near: boolean;
  /** corbelled walkway under the roof */
  gallery?: boolean;
}

/** Round tower with plinth, string courses, lit slits and a bell-shaped slate roof. */
export function tower(k: Kit, o: TowerO): void {
  const n = o.near ? (o.n ?? 12) : 6;
  const { r, h } = o;
  const c = o.c ?? STONE;
  const roof = o.roof ?? SLATE;
  k.at({ x: o.x, y: o.y ?? 0, z: o.z }, () => {
    k.lathe(o.near ? [[r * 1.18, -0.6], [r * 1.04, h * 0.12], [r, h * 0.5], [r, h * 0.9], [r * 1.18, h * 0.935], [r * 1.18, h]] : [[r * 1.15, -0.6], [r, h * 0.2], [r, h * 0.9], [r * 1.18, h]], { c, n, smooth: n > 8 });
    if (o.near) {
      for (const f of [0.36, 0.66]) k.cyl(r * 1.05, r * 1.05, 0.09, { c: TRIM, y: h * f, n, ao: 0, smooth: n > 8 });
      k.cyl(r * 1.22, r * 1.22, 0.09, { c: TRIM, y: h - 0.04, n, ao: 0, smooth: n > 8 });
      const rows = o.rows ?? Math.max(2, Math.round(h / 1.05));
      for (let j = 0; j < rows; j++) {
        const y = h * 0.16 + (j / rows) * h * 0.72;
        for (let i = -2; i <= 2; i++) {
          if ((i + j * 2 + Math.round(o.x * 3)) % 3 === 0) continue;
          const a = i * 36 + j * 13;
          const s = Math.sin((a * Math.PI) / 180);
          const q = Math.cos((a * Math.PI) / 180);
          slit(k, s * r * 1.045, y, q * r * 1.045, a, Math.min(0.14, r * 0.14), 0.26);
        }
      }
      if (o.gallery) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        k.box(0.09, 0.28, 0.16, { c: DARK, x: Math.sin(a) * r * 1.1, y: h - 0.34, z: Math.cos(a) * r * 1.1, ry: (i / 16) * 360 });
      }
    }
    if (o.cone > 0) {
      const R = r * 1.3;
      k.lathe(o.near ? [[R, 0], [R * 0.78, o.cone * 0.14], [R * 0.45, o.cone * 0.48], [0.02, o.cone]] : [[R, 0], [0.02, o.cone]], { c: roof, y: h, n, smooth: n > 8, ao: 0.15 });
      if (o.near) {
        k.cyl(0.02, 0.03, o.cone * 0.16 + 0.2, { c: GOLD, y: h + o.cone - 0.1, n: 4, ao: 0 }).ball(0.07, { c: GOLD, y: h + o.cone + o.cone * 0.1, n: 6, glow: 0.3 });
        // dormer lights in the roof
        for (const a of [-28, 34]) {
          const s = Math.sin((a * Math.PI) / 180);
          const q = Math.cos((a * Math.PI) / 180);
          k.at({ x: s * R * 0.66, y: h + o.cone * 0.2, z: q * R * 0.66, ry: a }, () => {
            k.box(0.22, 0.24, 0.3, { c }).spire(0.2, 0.28, 4, { c: roof, y: 0.24 });
            slit(k, 0, 0.03, 0.155, 0, 0.1, 0.16);
          });
        }
      }
    } else {
      const m = o.near ? Math.max(8, Math.round(r * 9)) : 4;
      k.ring(m, r * 1.05, (q) => q.box(((r * 6.28) / m) * 0.55, 0.28, 0.18, { c, y: h, ao: 0 }));
    }
  });
}

/** Small corbelled turret hanging on a wall: cone below, shaft, pointed roof. */
export function pepper(k: Kit, x: number, y: number, z: number, r: number, h: number, near: boolean, roof = SLATE): void {
  const n = near ? 8 : 5;
  k.at({ x, y, z }, () => {
    k.lathe([[0.02, -r * 2.2], [r, 0], [r, h], [r * 1.2, h]], { c: STONE, n, smooth: false });
    k.cone(r * 1.35, r * 3.4, { c: roof, y: h, n, smooth: false });
    if (near) {
      k.cyl(0.015, 0.02, 0.28, { c: GOLD, y: h + r * 3.3, n: 3, ao: 0 });
      slit(k, 0, h * 0.35, r * 1.02, 0, r * 0.45, h * 0.35);
    }
  });
}

/** Stone gable triangle plus steep slate roof with ridge along x; stands at y. */
export function gableRoof(k: Kit, w: number, d: number, h: number, y: number, roof: string, near: boolean): void {
  k.roof(w - 0.1, h, d + 0.36, { c: roof, y, ao: 0 });
  for (const s of [1, -1]) {
    k.at({ x: (s * w) / 2, y, ry: 90 }, () => {
      k.extrude([[-d / 2, 0], [d / 2, 0], [0, h + 0.14]], 0.18, { c: STONE, ao: 0 });
      if (near) k.beam([-d / 2 - 0.08, 0, 0], [0, h + 0.2, 0], 0.11, { c: TRIM }).beam([d / 2 + 0.08, 0, 0], [0, h + 0.2, 0], 0.11, { c: TRIM }).spire(0.07, 0.34, 4, { c: TRIM, y: h + 0.14 });
    });
  }
  if (near) k.box(w, 0.07, 0.09, { c: DARK, y: y + h - 0.03, ao: 0 });
}

export interface RangeO extends Part {
  w: number;
  d: number;
  h: number;
  roofH: number;
  roof?: string;
  /** window rows */
  rows?: number;
  near: boolean;
}

/** A wing of the castle: walls, plinth, cornice, windows on the long sides, dormers and chimneys. */
export function wing(k: Kit, o: RangeO): void {
  const { w, d, h, near } = o;
  const roof = o.roof ?? SLATE;
  k.at(o, () => {
    k.box(w + 0.16, 0.9, d + 0.16, { c: STONE2, y: -0.6 }).box(w, h, d, { c: STONE });
    k.box(w + 0.14, 0.1, d + 0.14, { c: TRIM, y: h - 0.06, ao: 0 });
    gableRoof(k, w, d, o.roofH, h, roof, near);
    const rows = o.rows ?? 2;
    const cols = Math.max(2, Math.round(w / 0.7));
    for (const s of [1, -1]) {
      for (let i = 0; i < cols; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / cols;
        for (let j = 0; j < (near ? rows : 1); j++) {
          if ((i * 7 + j * 3 + (s > 0 ? 0 : 2)) % 5 === 1) continue;
          slit(k, x, 0.35 + (j * (h - 0.45)) / rows, s * (d / 2 + 0.012), s > 0 ? 0 : 180, 0.17, Math.min(0.42, (h / rows) * 0.5));
        }
      }
    }
    if (near) {
      const m = Math.max(1, Math.round(w / 1.6));
      for (let i = 0; i < m; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / m;
        k.at({ x, y: h + 0.04, z: d / 2 - 0.08 }, () => {
          k.box(0.38, 0.42, 0.3, { c: STONE }).roof(0.34, 0.34, 0.46, { c: roof, y: 0.42, ry: 90 }).extrude([[-0.19, 0.42], [0.19, 0.42], [0, 0.76]], 0.04, { c: STONE, z: 0.17 });
          slit(k, 0, 0.08, 0.165, 0, 0.17, 0.28, WIN2);
        });
        if (i % 2 === 0) k.box(0.24, 0.8, 0.24, { c: STONE2, x: x + w / m / 2.4, y: h + o.roofH * 0.55, z: -0.15 }).box(0.3, 0.08, 0.3, { c: DARK, x: x + w / m / 2.4, y: h + o.roofH * 0.55 + 0.8, z: -0.15 });
      }
    }
  });
}

/** Crenellated curtain wall between two ground points. */
export function curtain(k: Kit, a: V2, b: V2, y: number, h: number, near: boolean): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y, ry }, () => {
    k.box(len, h + 0.6, 0.34, { c: STONE2, y: -0.6 }).box(len, 0.09, 0.46, { c: TRIM, y: h, ao: 0 });
    if (!near) return;
    const m = Math.max(2, Math.round(len / 0.48));
    for (let i = 0; i < m; i++) {
      const x = -len / 2 + ((i + 0.5) * len) / m;
      k.box(0.24, 0.24, 0.16, { c: STONE, x, y: h + 0.09, z: 0.13, ao: 0 }).box(0.24, 0.24, 0.16, { c: STONE, x, y: h + 0.09, z: -0.13, ao: 0 });
      if (i % 4 === 2) slit(k, x, h * 0.45, 0.18, 0, 0.09, 0.24);
    }
  });
}

// ------------------------------------------------------------------ arched crossings

export interface ArchesO {
  w: number;
  span: number;
  c: string;
  c2: string;
  pointed?: boolean;
  near: boolean;
  /** ground height below a point */
  ground: (x: number, z: number) => number;
}

/** Deck along a polyline carried by piers and arches. `path` x/z, `deck` is the height of the walking surface. */
export function arches(k: Kit, path: V2[], deck: number, o: ArchesO): void {
  const pts: V2[] = [];
  const lens: number[] = [0];
  for (let i = 1; i < path.length; i++) lens.push(lens[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]));
  const total = lens[lens.length - 1]!;
  const n = Math.max(2, Math.round(total / o.span));
  for (let i = 0; i <= n; i++) pts.push(along(path, lens, (i / n) * total));
  const w = o.w;
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
    const r = L / 2 - 0.17;
    const rise = o.pointed ? r * 1.35 : r;
    const crown = deck - 0.42;
    const spring = crown - rise;
    k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
      const seg = o.near ? 10 : 4;
      const shape: V2[] = [];
      shape.push([-L / 2, spring], [-r, spring]);
      for (let j = 1; j < seg; j++) {
        const t = j / seg;
        const x = -r + 2 * r * t;
        const u = Math.abs(x) / r;
        const y = o.pointed ? Math.sqrt(Math.max(0, 4 - (u + 1) ** 2)) / Math.sqrt(3) : Math.sqrt(Math.max(0, 1 - u * u));
        shape.push([x, spring + rise * y]);
      }
      shape.push([r, spring], [L / 2, spring], [L / 2, deck], [-L / 2, deck]);
      k.extrude(shape, w, { c: o.c, ao: 0 });
      k.box(L + 0.06, 0.13, w + 0.16, { c: o.c2, y: deck, ao: 0 });
      for (const s of [1, -1]) {
        k.box(L, 0.24, 0.1, { c: o.c, y: deck + 0.1, z: (s * w) / 2, ao: 0 });
        if (o.near) for (let j = 0; j < 3; j++) k.box(0.13, 0.13, 0.14, { c: o.c2, x: -L / 3 + (j * L) / 3, y: deck + 0.34, z: (s * w) / 2, ao: 0 });
      }
    });
  }
  for (let i = 0; i <= n; i++) {
    const p = pts[i]!;
    const q = pts[Math.min(n, i + 1)]!;
    const q0 = pts[Math.max(0, i - 1)]!;
    const ry = (Math.atan2(-(q[1] - q0[1]), q[0] - q0[0]) * 180) / Math.PI;
    const g = Math.min(o.ground(p[0], p[1]), deck - 0.3) - 0.5;
    k.at({ x: p[0], z: p[1], y: g, ry }, () => {
      const h = deck - g;
      k.box(0.6, h, w * 1.25, { c: o.c, top: 0.82 });
      if (o.near) k.box(0.62, 0.14, w * 1.2, { c: o.c2, y: h - 1.5, ao: 0 }).box(0.8, 0.7, w * 1.45, { c: o.c2, top: 0.8 });
    });
  }
}

export function along(path: V2[], lens: number[], s: number): V2 {
  let i = 1;
  while (i < path.length - 1 && lens[i]! < s) i++;
  const t = (s - lens[i - 1]!) / Math.max(1e-6, lens[i]! - lens[i - 1]!);
  return [path[i - 1]![0] + (path[i]![0] - path[i - 1]![0]) * t, path[i - 1]![1] + (path[i]![1] - path[i - 1]![1]) * t];
}

/** Catmull-Rom through the points, for smooth curves. */
export function curve(p: V2[], step = 8): V2[] {
  const out: V2[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!;
    const b = p[i]!;
    const c = p[i + 1]!;
    const d = p[Math.min(p.length - 1, i + 2)]!;
    for (let j = 0; j < step; j++) {
      const t = j / step;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}

// ------------------------------------------------------------------ village houses

/** A leaning Highland house: bulging upper floor, sagging steep roof, bent chimney. About 1 unit wide. */
export function crookedHouse(k: Kit, v: number, near: boolean): void {
  const wall = ['#cdb894', '#b9a58a', '#c4a47c', '#a8957c'][v % 4]!;
  const roof = ['#3f4660', '#5a3a30', '#44536a', '#4f3f4a'][v % 4]!;
  const lean = [6, -5, 4, -7][v % 4]!;
  const tall = [0.55, 0.75, 0.5, 0.9][v % 4]!;
  k.box(0.78, 0.45, 0.66, { c: '#857664', y: -0.06 });
  k.at({ y: 0.38, rz: lean * 0.45 }, () => {
    k.box(0.92, tall, 0.76, { c: wall, top: 1.04 });
    if (near) {
      for (const x of [-0.47, 0, 0.47]) k.box(0.055, tall, 0.04, { c: WOOD, x, z: 0.39, ao: 0 });
      k.box(0.98, 0.055, 0.82, { c: WOOD, y: 0, ao: 0 }).beam([-0.45, 0.02, 0.395], [0, tall, 0.395], 0.045, { c: WOOD });
    }
    slit(k, -0.22, tall * 0.32, 0.405, 0, 0.19, 0.22);
    slit(k, 0.24, tall * 0.32, 0.405, 0, 0.19, 0.22);
    slit(k, 0.48, tall * 0.32, 0, 90, 0.19, 0.22);
    slit(k, -0.48, tall * 0.32, 0, -90, 0.19, 0.22);
    k.at({ y: tall, rz: lean * 0.6, ry: v % 2 ? 90 : 0 }, () => {
      const w = v % 2 ? 0.86 : 1.06;
      const d = v % 2 ? 1.12 : 0.96;
      const h = 0.72 + (v % 3) * 0.1;
      // the ridge sags in the middle
      const L: P3 = [-w / 2, h + 0.08, 0];
      const M: P3 = [0, h - 0.1, 0.03];
      const R: P3 = [w / 2, h + 0.04, 0];
      const a: P3 = [-w / 2, -0.05, d / 2];
      const b: P3 = [0, -0.02, d / 2];
      const c: P3 = [w / 2, -0.05, d / 2];
      const e: P3 = [-w / 2, -0.05, -d / 2];
      const f: P3 = [0, -0.02, -d / 2];
      const g: P3 = [w / 2, -0.05, -d / 2];
      k.tris([a, b, M, a, M, L, b, c, R, b, R, M, g, f, M, g, M, R, f, e, L, f, L, M], { c: roof, ao: 0 });
      k.tris([e, a, L, c, g, R], { c: wall, ao: 0 });
    });
    k.at({ x: 0.26, y: tall + 0.35, z: -0.12, rz: -lean * 1.6 }, () => k.box(0.15, 0.68, 0.15, { c: '#6b554a' }).box(0.2, 0.07, 0.2, { c: '#3c302c', y: 0.68, ao: 0 }));
  });
  slit(k, 0.18, 0.02, 0.34, 0, 0.16, 0.28, '#d9843a');
}
