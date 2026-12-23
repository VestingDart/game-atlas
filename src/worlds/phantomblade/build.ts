/** Wulin's own carpentry and clockwork: eaves, houses, gears, chains, bridges, plants. */
import { Kit } from '../../engine/kit';

export type P3 = [number, number, number];

export const RED = '#a9150f';
export const LAMP = '#d8200f';
export const PAPER = '#ddd5be';
export const TILE = '#272a2c';
export const RIDGE = '#52524c';
export const TIMBER = '#332b25';
export const STONE = '#77746a';
export const IRON = '#2b2b2a';
export const BRONZE = '#6e665a';
export const WIN = '#f2d39a';

const D = Math.PI / 180;

/** Octagonal tiled roof with upturned corners around the y axis. r0 = at the wall, r1 = eave. */
export function eave8(k: Kit, y: number, r0: number, r1: number, h: number, near: boolean): void {
  const seg = near ? 4 : 1;
  const P = (side: number, u: number, v: number): P3 => {
    // v 0 at the wall, 1 at the eave; u -1..1 along the side
    const a0 = (side * 45 - 22.5) * D;
    const a1 = a0 + 45 * D;
    const t = (u + 1) / 2;
    const r = r0 + (r1 - r0) * v + Math.abs(u) ** 4 * v ** 2 * r1 * 0.07;
    const x = (Math.sin(a0) * (1 - t) + Math.sin(a1) * t) * r;
    const z = (Math.cos(a0) * (1 - t) + Math.cos(a1) * t) * r;
    return [x, y + h * (1 - v) ** 1.8 + Math.abs(u) ** 4 * v ** 3 * h * 0.55, z];
  };
  for (let s = 0; s < 8; s++) {
    for (let i = 0; i < seg; i++) {
      const u0 = -1 + (2 * i) / seg;
      const u1 = -1 + (2 * (i + 1)) / seg;
      for (let j = 0; j < (near ? 3 : 1); j++) {
        const v0 = j / (near ? 3 : 1);
        const v1 = (j + 1) / (near ? 3 : 1);
        k.face([P(s, u0, v1), P(s, u1, v1), P(s, u1, v0), P(s, u0, v0)], { c: (s + i) % 2 && near ? '#303436' : TILE, ao: 0 });
      }
      const e0 = P(s, u0, 1);
      const e1 = P(s, u1, 1);
      // pale edge of the eave and the dark underside
      k.face([[e0[0], e0[1] - 0.12, e0[2]], [e1[0], e1[1] - 0.12, e1[2]], e1, e0], { c: '#8d877a', ao: 0 });
      const a0 = (s * 45 - 22.5 + (45 * i) / seg) * D;
      const a1 = (s * 45 - 22.5 + (45 * (i + 1)) / seg) * D;
      k.face([[Math.sin(a0) * r0, y, Math.cos(a0) * r0], [Math.sin(a1) * r0, y, Math.cos(a1) * r0], [e1[0], e1[1] - 0.12, e1[2]], [e0[0], e0[1] - 0.12, e0[2]]], { c: TIMBER, ao: 0 });
    }
    if (near) {
      const rib: P3[] = [0, 0.34, 0.67, 1].map((v) => P(s, -1, v));
      for (const p of rib) p[1] += 0.06;
      k.tube(rib, 0.07, { c: RIDGE, n: 4 });
      const tip = rib[3]!;
      k.tube([tip, [tip[0] * 1.05, tip[1] + 0.3, tip[2] * 1.05]], (t) => 0.07 * (1 - t * 0.8), { c: RIDGE, n: 4 });
    }
  }
}

export function lantern(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.at({ x, y, z, s }, () => {
    k.cyl(0.02, 0.02, 0.18, { c: IRON, y: 0.3, n: 4 });
    k.ball(0.17, { c: LAMP, glow: 0.85, squash: 0.9, n: 7, ao: 0 });
    k.cyl(0.07, 0.07, 0.06, { c: IRON, y: 0.28, n: 6 }).cyl(0.07, 0.07, 0.05, { c: IRON, y: -0.02, n: 6 });
  });
}

/** A house with white walls and a dark sweeping roof; front is +z. */
export function house(k: Kit, o: { x: number; y: number; z: number; w: number; d: number; h: number; ry?: number; near: boolean; lamp?: boolean; stilts?: number; two?: boolean }): void {
  k.at({ x: o.x, y: o.y, z: o.z, ry: o.ry ?? 0 }, () => {
    if (o.stilts && o.near) {
      for (const a of [-1, 0, 1]) for (const b of [-1, 1]) k.cyl(0.05, 0.06, o.stilts + 0.1, { c: TIMBER, x: (a * o.w) / 2.2, z: (b * o.d) / 2.2, y: -o.stilts, n: 5 });
      k.box(o.w * 1.18, 0.1, o.d * 1.3, { c: '#4a4034', y: -0.05 });
    }
    k.box(o.w, o.h, o.d, { c: PAPER, ao: 0.35 });
    if (o.near) {
      for (const a of [-1, -0.34, 0.34, 1]) for (const b of [-1, 1]) k.box(0.07, o.h, 0.04, { c: TIMBER, x: (a * o.w) / 2.05, z: (b * o.d) / 2, ao: 0 });
      k.box(o.w * 1.02, 0.08, o.d * 1.02, { c: TIMBER, y: o.h * 0.68, ao: 0 });
      k.box(o.w * 0.22, o.h * 0.6, 0.03, { c: '#1a1512', z: o.d / 2 + 0.01, ao: 0 });
      for (const a of [-1, 1]) k.box(o.w * 0.18, o.h * 0.26, 0.03, { c: WIN, glow: 0.55, x: a * o.w * 0.32, y: o.h * 0.3, z: o.d / 2 + 0.01, ao: 0 });
    }
    let top = o.h;
    if (o.two) {
      if (o.near) k.eaves(o.w * 1.35, o.h * 0.3, o.d * 1.45, { c: TILE, y: top, ridge: 0.8 });
      else k.roof(o.w * 1.35, o.h * 0.3, o.d * 1.45, { c: TILE, y: top, hip: 0.3 });
      k.box(o.w * 0.72, o.h * 0.75, o.d * 0.72, { c: PAPER, y: top + 0.1 });
      if (o.near) k.box(o.w * 0.5, o.h * 0.25, 0.03, { c: WIN, glow: 0.5, y: top + o.h * 0.35, z: o.d * 0.37, ao: 0 });
      top += o.h * 0.85;
    }
    const w = o.two ? o.w * 0.72 : o.w;
    const d = o.two ? o.d * 0.72 : o.d;
    if (o.near) k.eaves(w * 1.42, o.h * 0.62, d * 1.6, { c: TILE, y: top, curl: o.h * 0.24, ridge: 0.62 });
    else k.roof(w * 1.42, o.h * 0.62, d * 1.6, { c: TILE, y: top, hip: 0.35 });
    k.box(w * 0.9, 0.09, 0.1, { c: RIDGE, y: top + o.h * 0.6, ao: 0 });
    if (o.near) for (const s of [-1, 1]) k.box(0.1, 0.22, 0.12, { c: RIDGE, x: s * w * 0.45, y: top + o.h * 0.6, ao: 0 });
    if (o.lamp && o.near) for (const s of [-1, 1]) lantern(k, s * o.w * 0.45, o.h * 0.55, o.d * 0.68, 0.75);
  });
}

/** Cogwheel in the x/y plane, centred on the origin. */
export function gear(r: number, teeth: number, near: boolean): Kit {
  const k = new Kit(BRONZE);
  const t = r * 0.14;
  if (!near) teeth = Math.round(teeth / 2);
  for (let i = 0; i < teeth; i++) {
    k.at({ rz: (i * 360) / teeth }, () => {
      k.box(((2 * Math.PI * r) / teeth) * 1.08, r * 0.17, t, { c: i % 2 ? '#a3977d' : '#8b8069', y: r * 0.8, ao: 0 });
      if (near) k.box(((2 * Math.PI * r) / teeth) * 0.55, r * 0.17, t * 0.8, { c: '#b9ac8e', y: r * 0.96, top: 0.7, ao: 0 });
      if (near) k.box(r * 0.04, r * 0.04, t * 1.2, { c: '#b0a48c', y: r * 0.87, ao: 0 });
    });
  }
  for (let i = 0; i < 6; i++) k.at({ rz: i * 60 }, () => k.box(r * 0.11, r * 0.82, t * 0.6, { c: '#6c6452', ao: 0 }));
  k.cyl(r * 0.22, r * 0.22, t * 1.5, { c: '#6c6452', rx: 90, z: -t * 0.75 });
  k.cyl(r * 0.09, r * 0.09, t * 2.2, { c: '#a09478', rx: 90, z: -t * 1.1, n: 8 });
  return k;
}

/** Heavy chain hanging between two points. */
export function chain(k: Kit, a: P3, b: P3, o: { sag?: number; w?: number; link?: number } = {}): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const sag = o.sag ?? len * 0.1;
  const n = Math.max(2, Math.round(len / (o.link ?? 0.5)));
  const w = o.w ?? 0.16;
  const at = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) k.beam(at(i / n), at((i + 0.82) / n), i % 2 ? w : w * 1.7, { c: i % 2 ? '#47443e' : IRON });
}

/** Sagging plank bridge with rope rails. */
export function bridge(k: Kit, a: P3, b: P3, o: { w?: number; near: boolean }): void {
  const w = o.w ?? 0.9;
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const sag = len * 0.085;
  const n = o.near ? Math.round(len / 0.34) : 5;
  const nx = (-dz / len) * (w / 2);
  const nz = (dx / len) * (w / 2);
  const ry = Math.atan2(dx, dz) / D;
  const at = (t: number, s = 0, up = 0): P3 => [a[0] + dx * t + nx * s, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) + up, a[2] + dz * t + nz * s];
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n);
    k.box(w, 0.09, (len / n) * (o.near ? 0.78 : 1.05), { c: i % 3 ? '#5b4e3e' : '#463c31', x: p[0], y: p[1] - 0.05, z: p[2], ry, ao: 0 });
  }
  if (!o.near) return;
  for (const s of [-1, 1]) {
    const m = 14;
    k.tube(Array.from({ length: m + 1 }, (_, i) => at(i / m, s, 0.55)), 0.035, { c: '#2a241e', n: 4 });
    k.tube(Array.from({ length: m + 1 }, (_, i) => at(i / m, s, -0.06)), 0.05, { c: '#2a241e', n: 4 });
    for (let i = 1; i < n; i += 3) k.beam(at(i / n, s), at(i / n, s, 0.55), 0.03, { c: '#2a241e' });
    for (const t of [0, 1]) {
      const p = at(t, s * 1.15);
      k.cyl(0.08, 0.1, 1.3, { c: TIMBER, x: p[0], y: p[1] - 0.3, z: p[2], n: 6 });
    }
  }
}

/** Banner of red cloth on a pole. */
export function banner(k: Kit, x: number, y: number, z: number, h: number, ry = 0): void {
  k.at({ x, y, z, ry }, () => {
    k.cyl(0.04, 0.06, h, { c: TIMBER, n: 5 });
    k.box(h * 0.3, 0.05, 0.05, { c: TIMBER, x: h * 0.14, y: h * 0.96, ao: 0 });
    k.extrude([[0.05, h * 0.3], [h * 0.14, h * 0.4], [h * 0.27, h * 0.3], [h * 0.27, h * 0.95], [0.05, h * 0.95]], 0.04, { c: RED, glow: 0.14, ao: 0.1 });
  });
}

/** Pine as the old painters drew it: a bent trunk and flat tiers of needles. Height 1. */
export function inkPine(): Kit {
  const k = new Kit('#2b251f');
  k.tube([[0, 0, 0], [0.07, 0.35, 0], [-0.03, 0.66, 0.02], [0.04, 0.9, 0]], (t) => 0.05 * (1 - t * 0.7), { n: 4 });
  const pads: [number, number, number, number][] = [[0.24, 0.46, 0.04, 0.3], [-0.2, 0.62, -0.05, 0.27], [0.06, 0.84, 0, 0.25]];
  pads.forEach(([x, y, z, r], i) => k.crown(r, { c: '#1a211c', tip: '#4a5446', x, y, z, squash: 0.3, seed: i + 2, n: 0, lumps: 0.45 }));
  return k;
}

/** Red maple in open tiers, like dabs of the brush. */
export function inkMaple(): Kit {
  const k = new Kit('#201613');
  k.tube([[0, 0, 0], [0.06, 0.28, 0.01], [-0.04, 0.55, 0], [0.02, 0.78, 0]], (t) => 0.045 * (1 - t * 0.65), { n: 4 });
  k.tube([[0.04, 0.3, 0], [0.22, 0.45, 0.06]], 0.018, { n: 3 }).tube([[-0.01, 0.45, 0], [-0.24, 0.6, -0.04]], 0.016, { n: 3 });
  const pads: [number, number, number, number][] = [[0.24, 0.45, 0.07, 0.2], [-0.25, 0.6, -0.05, 0.18], [0.1, 0.68, -0.14, 0.17], [-0.04, 0.8, 0.05, 0.23], [0.14, 0.64, 0.17, 0.14]];
  pads.forEach(([x, y, z, r], i) => k.crown(r, { c: '#4e0906', tip: i % 2 ? '#c42014' : '#a8150e', x, y, z, squash: 0.36, seed: i + 3, n: 0, lumps: 0.55 }));
  return k;
}

/** A clump of bamboo: bare jointed stalks that bow under loose plumes of leaves. */
export function inkBamboo(): Kit {
  const k = new Kit('#8a9078');
  for (const [x, z, h, lean, s] of [[0, 0, 1.75, 0.16, 0], [0.15, 0.09, 1.35, 0.3, 2], [-0.13, 0.1, 1.55, -0.26, 4], [0.03, -0.15, 1.2, -0.14, 1]] as const) {
    const at = (t: number): P3 => [x + lean * t * t, h * t - Math.abs(lean) * 0.25 * t * t, z + lean * 0.4 * t * t * (s > 1 ? 1 : -1)];
    k.tube([at(0), at(0.35), at(0.7), at(1)], (t) => 0.026 * (1 - t * 0.6), { n: 4 });
    for (const t of [0.18, 0.36, 0.54]) k.cyl(0.031, 0.031, 0.018, { c: '#4b5244', x: at(t)[0], y: at(t)[1], z: at(t)[2], n: 4 });
    for (let i = 0; i < 9; i++) {
      const t = 0.46 + i * 0.067;
      const [bx, by, bz] = at(t);
      const a = i * 2.4 + s;
      const long = 0.54 * (1.15 - Math.abs(t - 0.68) * 1.2);
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      const c = ['#3f4a3d', '#5a6655', '#74806a'][i % 3]!;
      // each plume: a leaf that rises, breaks and hangs, twice as wide in the middle
      const mid: P3 = [bx + dx * long * 0.55, by + 0.06, bz + dz * long * 0.55];
      const tip: P3 = [bx + dx * long, by - 0.16, bz + dz * long];
      const w = long * 0.3;
      const l: P3 = [mid[0] + dz * w, mid[1] - 0.045, mid[2] - dx * w];
      const r: P3 = [mid[0] - dz * w, mid[1] - 0.045, mid[2] + dx * w];
      k.tris([[bx, by, bz], l, mid, [bx, by, bz], mid, r, l, tip, mid, mid, tip, r], { c, ao: 0 });
    }
  }
  return k;
}
