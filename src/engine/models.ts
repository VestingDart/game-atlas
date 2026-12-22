/**
 * Larger things that turn up in several worlds. Each function returns a Kit (or animated object) standing on
 * y = 0, front towards +z, roughly in map units. Tint and combine them, but build what makes a world unique
 * by hand in its scene file.
 */
import { Group, Mesh, type Object3D } from 'three';
import type { AirUniforms } from './air';
import { Kit, mulberry } from './kit';
import { solidMaterial } from './materials';

type P3 = readonly [number, number, number];
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ ships

/** Hull lofted from cross sections, bow towards +z. Shared by all ships. */
function hull(k: Kit, len: number, w: number, h: number, o: { c: string; trim: string; sheer?: number; bow?: number; stern?: number; deck?: string }): void {
  const n = 12;
  const m = 5;
  const sheer = o.sheer ?? 0.35;
  const P = (i: number, j: number, s: number): P3 => {
    const t = i / n; // 0 stern .. 1 bow
    const z = (t - 0.5) * len;
    const wide = Math.sin(Math.PI * Math.min(1, Math.max(0, 0.1 + t * 0.9))) ** 0.55 * (t > 0.96 ? 0.12 : 1) * (t < 0.04 ? (o.stern ?? 0.7) : 1);
    const up = sheer * h * ((2 * t - 1) ** 2) + (t > 0.9 ? (o.bow ?? 0.1) * h * (t - 0.9) * 10 : 0);
    const v = j / m; // 0 keel .. 1 rail
    return [s * wide * (w / 2) * Math.sin((v * Math.PI) / 2) ** 0.75, h * v + up * v - h * 0.25, z * (0.86 + 0.14 * v)];
  };
  const t: P3[] = [];
  const d: P3[] = [];
  const r: P3[] = [];
  for (const s of [1, -1])
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const a = P(i, j, s);
        const b = P(i + 1, j, s);
        const c = P(i + 1, j + 1, s);
        const e = P(i, j + 1, s);
        const q = j === m - 1 ? r : t;
        s > 0 ? q.push(a, c, b, a, e, c) : q.push(a, b, c, a, c, e);
      }
      const a = P(i, m, s);
      const b = P(i + 1, m, s);
      const f = (p: P3): P3 => [p[0] * 0.94, p[1] - h * 0.16, p[2]];
      const m0: P3 = [0, f(a)[1], a[2]];
      const m1: P3 = [0, f(b)[1], b[2]];
      s > 0 ? d.push(m0, f(b), f(a), m0, m1, f(b)) : d.push(m0, f(a), f(b), m0, f(b), m1);
      // inner side of the rail
      s > 0 ? r.push(a, f(b), b, a, f(a), f(b)) : r.push(a, b, f(b), a, f(b), f(a));
    }
  k.tris(t, { c: o.c, ao: 0.35 }).tris(r, { c: o.trim, ao: 0 }).tris(d, { c: o.deck ?? '#8a6a45', ao: 0 });
}

/** Billowing square sail, `w` wide and `h` high, hanging from y = h down to 0. */
function sail(k: Kit, w: number, h: number, belly: number, c: string, o: { x?: number; y?: number; z?: number; stripe?: string; taper?: number }): void {
  const nx = 6;
  const ny = 5;
  const P = (i: number, j: number): P3 => {
    const u = i / nx - 0.5;
    const v = j / ny;
    const wide = w * (1 - (o.taper ?? 0.12) * v);
    return [u * wide + (o.x ?? 0), v * h + (o.y ?? 0) + (v < 0.01 ? Math.abs(u) * h * -0.08 + 0.02 * h : 0), Math.cos(u * Math.PI) * Math.sin(Math.PI * (0.12 + v * 0.88)) * belly + (o.z ?? 0)];
  };
  for (let i = 0; i < nx; i++) {
    const t: P3[] = [];
    for (let j = 0; j < ny; j++) {
      const [a, b, d, e] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      t.push(a, b, d, a, d, e, b, a, d, d, a, e);
    }
    k.tris(t, { c: o.stripe && i % 2 ? o.stripe : c, ao: 0.12 });
  }
}

export interface ShipOptions {
  /** length */
  s?: number;
  hull?: string;
  trim?: string;
  sail?: string;
  stripe?: string;
  masts?: 1 | 2 | 3;
  flag?: string;
  /** rows of gun ports */
  guns?: boolean;
}

/** Brig, galleon or man-of-war. */
export function sailship(o: ShipOptions = {}): Kit {
  const k = new Kit();
  const L = o.s ?? 3;
  const masts = o.masts ?? 3;
  k.at({ s: L }, () => {
    hull(k, 1, 0.27, 0.17, { c: o.hull ?? '#3b2a1f', trim: o.trim ?? '#8c6a3c', sheer: 0.55, bow: 0.4 });
    k.box(0.2, 0.09, 0.17, { c: o.hull ?? '#4a3526', y: 0.17, z: -0.4 }).box(0.21, 0.012, 0.18, { c: o.trim ?? '#a37d47', y: 0.26, z: -0.4 });
    k.windows(0.15, 0.05, 4, 1, { y: 0.19, z: -0.49, ry: 180, size: 0.022, glow: 0.8 });
    k.beam([0, 0.2, 0.44], [0, 0.31, 0.72], 0.016, { c: '#5d432c' });
    const spots = masts === 1 ? [0.02] : masts === 2 ? [0.2, -0.16] : [0.27, 0.0, -0.27];
    spots.forEach((z, i) => {
      const h = masts === 1 ? 0.8 : i === 1 && masts === 3 ? 0.86 : i === 0 ? 0.78 : 0.64;
      k.cyl(0.007, 0.012, h, { c: '#5d432c', z, y: 0.06, n: 6 });
      const w = 0.42 * (h / 0.86);
      const c = o.sail ?? '#ddd3bd';
      sail(k, w, h * 0.36, 0.09, c, { z: z + 0.01, y: 0.06 + h * 0.2, stripe: o.stripe });
      sail(k, w * 0.8, h * 0.27, 0.07, c, { z: z + 0.01, y: 0.06 + h * 0.58, stripe: o.stripe });
      sail(k, w * 0.55, h * 0.12, 0.04, c, { z: z + 0.01, y: 0.06 + h * 0.86 });
      for (const [f, ww] of [[0.2, w], [0.57, w * 0.86], [0.86, w * 0.62]] as const) k.beam([-ww / 2, 0.06 + h * f, z], [ww / 2, 0.06 + h * f, z], 0.01, { c: '#5d432c' });
      if (o.flag) k.tris([[0, 0.06 + h, z], [0, 0.0 + h, z], [0.02, 0.03 + h, z - 0.12], [0, 0.06 + h, z], [0.02, 0.03 + h, z - 0.12], [0, h, z]], { c: o.flag, ao: 0 });
    });
    // jib between bowsprit and foremast
    const z0 = spots[0]!;
    k.tris([[0, 0.3, 0.7], [0.03, 0.3, z0 + 0.03], [0, 0.66, z0 + 0.02], [0, 0.3, 0.7], [0, 0.66, z0 + 0.02], [0.03, 0.3, z0 + 0.03]], { c: o.sail ?? '#ddd3bd', ao: 0.1 });
    if (o.guns) for (const s of [1, -1]) for (let i = 0; i < 6; i++) k.box(0.014, 0.022, 0.026, { c: '#120e0b', x: s * 0.129, y: 0.085, z: -0.26 + i * 0.095 });
  });
  return k;
}

/** East Asian war junk: high stern, fan shaped sails stiffened with battens. */
export function junk(o: ShipOptions = {}): Kit {
  const k = new Kit();
  const wood = o.hull ?? '#4a3020';
  const trim = o.trim ?? '#8a3a22';
  const cloth = o.sail ?? '#b8935c';
  const dark = o.stripe ?? '#8a5c34';
  k.at({ s: o.s ?? 3 }, () => {
    hull(k, 1, 0.31, 0.17, { c: wood, trim, sheer: 1.05, bow: 0.45, stern: 0.95 });
    k.box(0.25, 0.11, 0.2, { c: wood, y: 0.19, z: -0.39, top: 1.06 }).box(0.29, 0.014, 0.23, { c: trim, y: 0.3, z: -0.39 });
    k.box(0.15, 0.07, 0.16, { c: '#6b4a30', y: 0.14, z: -0.13 }).roof(0.18, 0.05, 0.19, { c: dark, y: 0.21, z: -0.13 });
    k.windows(0.17, 0.05, 3, 1, { y: 0.22, z: -0.49, ry: 180, size: 0.026, glow: 0.9 });
    const masts = o.masts ?? 2;
    const spots = masts === 1 ? [[0.02, 0.86, 0.52]] : masts === 2 ? [[0.26, 0.66, 0.36], [-0.04, 0.92, 0.54]] : [[0.32, 0.6, 0.32], [0.02, 0.94, 0.54], [-0.32, 0.6, 0.3]];
    for (const [z, h, w] of spots as [number, number, number][]) {
      k.cyl(0.008, 0.014, h, { c: '#3e2a1c', z, y: 0.05, n: 6 });
      k.at({ z, y: 0.17, ry: 28 }, () => {
        const n = 6;
        const hh = h * 0.82;
        const L = (v: number) => -w * (0.3 - 0.05 * v);
        const R = (v: number) => w * (0.66 + 0.16 * Math.sin(v * Math.PI) - 0.3 * v * v);
        const Y = (v: number, r: boolean) => v * hh * (r ? 0.94 + 0.12 * v : 0.96);
        const Z = (v: number) => 0.03 * Math.sin(v * Math.PI);
        for (let i = 0; i < n; i++) {
          const a = i / n;
          const b = (i + 1) / n;
          const p: P3[] = [[L(a), Y(a, false), 0], [R(a), Y(a, true), Z(a)], [R(b), Y(b, true), Z(b)], [L(b), Y(b, false), 0]];
          k.tris([p[0]!, p[1]!, p[2]!, p[0]!, p[2]!, p[3]!, p[0]!, p[2]!, p[1]!, p[0]!, p[3]!, p[2]!], { c: i % 2 ? cloth : dark, ao: 0.1 });
          k.beam([L(b), Y(b, false), 0.004], [R(b), Y(b, true), Z(b) + 0.004], 0.006, { c: '#3e2a1c' });
        }
      });
      if (o.flag) k.tris([[0, h + 0.05, z], [0, h - 0.03, z], [0.03, h + 0.01, z - 0.13], [0, h + 0.05, z], [0.03, h + 0.01, z - 0.13], [0, h - 0.03, z]], { c: o.flag, ao: 0 });
    }
  });
  return k;
}

/** Viking ship with shields and dragon head. */
export function longship(o: ShipOptions = {}): Kit {
  const k = new Kit();
  k.at({ s: o.s ?? 2.4 }, () => {
    hull(k, 1, 0.2, 0.1, { c: o.hull ?? '#4a3322', trim: o.trim ?? '#7a5836', sheer: 1.7, bow: 0.6, stern: 0.15 });
    k.tube([[0, 0.2, 0.44], [0, 0.32, 0.5], [0, 0.4, 0.49], [0, 0.43, 0.54]], (t) => 0.018 - 0.006 * t, { c: o.trim ?? '#7a5836', n: 5 });
    k.tube([[0, 0.2, -0.44], [0, 0.33, -0.5], [0, 0.38, -0.46]], (t) => 0.016 - 0.01 * t, { c: o.trim ?? '#7a5836', n: 5 });
    k.cyl(0.007, 0.011, 0.56, { c: '#5d432c', y: 0.02, n: 6 });
    sail(k, 0.46, 0.34, 0.1, o.sail ?? '#d9ccae', { y: 0.22, z: 0.01, stripe: o.stripe ?? '#9b3224', taper: 0 });
    k.beam([-0.24, 0.56, 0], [0.24, 0.56, 0], 0.012, { c: '#5d432c' });
    const cs = ['#a23a2a', '#c8a24a', '#31505c', '#d9ccae'];
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) k.cyl(0.026, 0.026, 0.008, { c: cs[(i + (s > 0 ? 0 : 1)) % 4], x: s * 0.098, y: 0.075, z: -0.25 + i * 0.07, rz: s * -80, n: 8 });
  });
  return k;
}

/** Rowing or fishing boat. */
export function boat(o: { s?: number; c?: string; sail?: string } = {}): Kit {
  const k = new Kit();
  k.at({ s: o.s ?? 0.8 }, () => {
    hull(k, 1, 0.34, 0.16, { c: o.c ?? '#5b4430', trim: '#8b6b47', sheer: 0.8 });
    if (o.sail) {
      k.cyl(0.01, 0.016, 0.9, { c: '#5d432c', y: 0.02, n: 5 });
      k.tris([[0, 0.2, -0.42], [0, 0.86, 0], [0.07, 0.24, 0.02], [0, 0.2, -0.42], [0.07, 0.24, 0.02], [0, 0.86, 0]], { c: o.sail, ao: 0.1 });
    }
  });
  return k;
}

// ------------------------------------------------------------------ buildings

/** Fortress: curtain wall with towers around a keep. `r` radius of the wall. */
export function castle(o: { r?: number; h?: number; towers?: number; c?: string; roof?: string; keep?: number; lights?: string | null } = {}): Kit {
  const r = o.r ?? 1.6;
  const h = o.h ?? 0.7;
  const n = o.towers ?? 6;
  const c = o.c ?? '#8b8478';
  const roof = o.roof ?? '#4c4a50';
  const k = new Kit(c);
  const pts = Array.from({ length: n }, (_, i) => [Math.sin(((i + 0.5) / n) * TAU) * r, Math.cos(((i + 0.5) / n) * TAU) * r] as const);
  k.wall(pts, h, r * 0.09, { closed: true, c });
  pts.forEach(([x, z], i) => k.tower(r * 0.13, h * (i % 2 ? 1.5 : 1.75), { x, z, c, n: 10, roof: h * 0.75, roofC: roof }));
  const K = o.keep ?? 1;
  if (K) {
    k.at({ s: K * r * 0.6 }, () => {
      k.box(0.95, 1.3, 0.75, { c }).roof(1.02, 0.5, 0.84, { c: roof, y: 1.3 });
      k.box(0.5, 0.8, 0.5, { c, z: 0.5 }).roof(0.56, 0.35, 0.56, { c: roof, y: 0.8, z: 0.5 });
      k.tower(0.2, 2.1, { x: -0.45, z: -0.3, c, n: 10, roof: 0.7, roofC: roof });
      k.tower(0.15, 1.7, { x: 0.46, z: 0.3, c, n: 10, roof: 0.55, roofC: roof });
      if (o.lights !== null) {
        const g = o.lights ?? '#ffb35c';
        k.windows(0.8, 1.0, 4, 3, { y: 0.2, z: 0.379, c: g }).windows(0.8, 1.0, 4, 3, { y: 0.2, z: -0.379, ry: 180, c: g }).windows(0.6, 1.0, 3, 3, { y: 0.2, x: 0.479, ry: 90, c: g }).windows(0.6, 1.0, 3, 3, { y: 0.2, x: -0.479, ry: -90, c: g });
      }
    });
  }
  return k;
}

/** Stone bridge along x, `len` long, with round arches. Deck at height h. */
export function bridge(len: number, o: { h?: number; w?: number; arches?: number; c?: string; rail?: string; posts?: boolean } = {}): Kit {
  const h = o.h ?? 0.8;
  const w = o.w ?? 0.5;
  const n = o.arches ?? Math.max(1, Math.round(len / 1.4));
  const c = o.c ?? '#8d8576';
  const k = new Kit(c);
  const a = len / n;
  const pier = a * 0.2;
  for (let i = 0; i < n; i++) {
    const s = a - pier;
    const top = h - 0.1;
    const rad = Math.min(s / 2, top * 0.86);
    const shape: [number, number][] = [[-a / 2, 0], [-s / 2, 0], [-s / 2, top - rad]];
    for (let q = 1; q < 8; q++) shape.push([-Math.cos((q / 8) * Math.PI) * (s / 2), top - rad + Math.sin((q / 8) * Math.PI) * rad * 0.98]);
    shape.push([s / 2, top - rad], [s / 2, 0], [a / 2, 0], [a / 2, h], [-a / 2, h]);
    k.extrude(shape, w, { x: -len / 2 + (i + 0.5) * a, ao: 0.35 });
  }
  for (const s of [1, -1]) k.box(len, 0.09, 0.05, { c: o.rail ?? c, y: h, z: (s * w) / 2.15, ao: 0 });
  if (o.posts) for (let i = 0; i <= n; i++) for (const s of [1, -1]) k.box(0.1, 0.26, 0.1, { c: o.rail ?? c, x: -len / 2 + i * a, y: h, z: (s * w) / 2.15, ao: 0 });
  return k;
}

/** Japanese or Chinese tower with stacked roofs. */
export function pagoda(o: { tiers?: number; w?: number; wall?: string; wood?: string; roof?: string; base?: string; lights?: string | null } = {}): Kit {
  const n = o.tiers ?? 5;
  const w = o.w ?? 1;
  const k = new Kit();
  k.box(w * 1.5, w * 0.16, w * 1.5, { c: o.base ?? '#8b857a', top: 0.94 });
  let y = w * 0.16;
  for (let i = 0; i < n; i++) {
    const s = w * (1 - (i / n) * 0.42);
    const h = s * 0.42;
    k.box(s * 0.82, h, s * 0.82, { c: o.wall ?? '#d9cfba', y });
    for (const a of [0, 90, 180, 270])
      k.at({ y, ry: a }, () => {
        for (const x of [-0.4, -0.14, 0.14, 0.4]) k.box(s * 0.05, h, s * 0.03, { c: o.wood ?? '#6b2f22', x: x * s, z: s * 0.412, ao: 0 });
        if (o.lights !== null) k.box(s * 0.2, h * 0.6, 0.01, { c: o.lights ?? '#ffb35c', z: s * 0.413, y: h * 0.12, glow: 0.7, ao: 0 });
      });
    k.eaves(s * 1.5, s * 0.34, s * 1.5, { c: o.roof ?? '#3d4247', y: y + h * 0.96, curl: s * 0.16, ridge: i === n - 1 ? 0.02 : 0.42 });
    y += h + s * 0.2;
  }
  k.cyl(0.012 * w, 0.03 * w, w * 0.55, { c: '#8d7340', y: y + w * 0.05, n: 6 });
  for (let i = 0; i < 4; i++) k.cyl(0.05 * w, 0.05 * w, 0.014 * w, { c: '#a58646', y: y + w * (0.2 + i * 0.07), n: 8 });
  return k;
}

/** Japanese castle keep on a sloped stone base. */
export function tenshu(o: { w?: number; tiers?: number; wall?: string; roof?: string; stone?: string; trim?: string; lights?: string | null } = {}): Kit {
  const w = o.w ?? 1.6;
  const n = o.tiers ?? 4;
  const k = new Kit();
  const roof = o.roof ?? '#3b4148';
  const wall = o.wall ?? '#e4ddcd';
  k.box(w * 1.25, w * 0.5, w * 1.1, { c: o.stone ?? '#7d776c', top: 0.82 });
  let y = w * 0.5;
  for (let i = 0; i < n; i++) {
    const s = w * (1 - i * (0.62 / n));
    const h = s * 0.3;
    k.box(s, h, s * 0.86, { c: wall, y }).box(s * 1.005, h * 0.3, s * 0.866, { c: o.trim ?? '#3c332c', y, ao: 0 });
    if (o.lights !== null) for (const a of [0, 180]) k.windows(s * 0.8, h * 0.6, 5, 1, { y: y + h * 0.36, ry: a, z: (a ? -1 : 1) * s * 0.434, c: o.lights ?? '#ffb35c', size: s * 0.05, glow: 0.8 });
    k.eaves(s * 1.32, s * 0.24, s * 1.16, { c: roof, y: y + h * 0.95, curl: s * 0.07, ridge: i === n - 1 ? 0.55 : 0.6 });
    if (i < n - 1) for (const a of [0, 180]) k.at({ y: y + h * 1.0, ry: a }, () => k.roof(s * 0.44, s * 0.18, s * 0.5, { c: roof, z: s * 0.36, ry: 90 }));
    y += h + s * 0.1;
  }
  return k;
}

/** Shrine gate. */
export function torii(w = 1, c = '#c23b22'): Kit {
  const k = new Kit(c);
  const h = w * 0.95;
  for (const s of [1, -1]) k.cyl(w * 0.045, w * 0.06, h, { x: s * w * 0.38, rz: s * 2.4, n: 8 }).cyl(w * 0.075, w * 0.085, w * 0.09, { x: s * w * 0.385, c: '#2b2523', n: 8 });
  k.box(w * 0.98, w * 0.06, w * 0.06, { y: h * 0.72 });
  k.extrude([[-0.62 * w, 0.09 * w], [-0.56 * w, 0], [0.56 * w, 0], [0.62 * w, 0.09 * w], [0.3 * w, 0.055 * w], [0, 0.05 * w], [-0.3 * w, 0.055 * w]], w * 0.1, { y: h * 0.96 });
  k.extrude([[-0.66 * w, 0.075 * w], [-0.62 * w, 0.0], [-0.3 * w, -0.03 * w], [0, -0.035 * w], [0.3 * w, -0.03 * w], [0.62 * w, 0.0], [0.66 * w, 0.075 * w], [0.3 * w, 0.03 * w], [0, 0.025 * w], [-0.3 * w, 0.03 * w]], w * 0.14, { y: h * 1.06, c: '#2b2523' });
  return k;
}

/** Greek or Roman temple, columns all around, front +z. */
export function temple(o: { w?: number; d?: number; h?: number; cols?: number; c?: string; roof?: string; steps?: number; inner?: string; ruined?: number } = {}): Kit {
  const w = o.w ?? 1.4;
  const d = o.d ?? 2.4;
  const h = o.h ?? 0.75;
  const c = o.c ?? '#e2d8c2';
  const k = new Kit(c);
  const st = o.steps ?? 3;
  for (let i = 0; i < st; i++) k.box(w * (1.24 - i * 0.05), 0.06, d + w * (0.24 - i * 0.05), { y: i * 0.06, ao: 0.1 });
  const y = st * 0.06;
  const nx = o.cols ?? 6;
  const nz = Math.round((nx * d) / w);
  const r = (w / nx) * 0.25;
  const rnd = mulberry(5);
  const col = (x: number, z: number) => {
    const cut = o.ruined && rnd() < o.ruined ? 0.25 + rnd() * 0.5 : 1;
    k.lathe([[r * 1.15, 0], [r, 0.04 * h], [r * 0.84, h * 0.92 * cut]], { x, z, y, n: 8, smooth: true, ao: 0.2 });
    if (cut === 1) k.box(r * 2.5, h * 0.08, r * 2.5, { x, z, y: y + h * 0.92, ao: 0 });
  };
  for (let i = 0; i < nx; i++) for (const s of [1, -1]) col(-w / 2 + r * 1.2 + (i * (w - r * 2.4)) / (nx - 1), s * (d / 2 - r * 1.2));
  for (let i = 1; i < nz - 1; i++) for (const s of [1, -1]) col(s * (w / 2 - r * 1.2), -d / 2 + r * 1.2 + (i * (d - r * 2.4)) / (nz - 1));
  k.box(w * 0.62, h, d * 0.68, { y, c: o.inner ?? '#b9a98c' });
  if (!o.ruined) {
    k.box(w * 1.04, h * 0.17, d * 1.02, { y: y + h, ao: 0 });
    k.roof(d * 1.07, h * 0.36, w * 1.12, { c: o.roof ?? '#b0603c', y: y + h * 1.17, ry: 90 });
  }
  return k;
}

/** Gothic cathedral with twin towers, rose window and spire, front +z. */
export function cathedral(o: { s?: number; c?: string; roof?: string; glass?: string; spire?: boolean } = {}): Kit {
  const c = o.c ?? '#cbbd9d';
  const roof = o.roof ?? '#4d5a66';
  const g = o.glass ?? '#ffb35c';
  const k = new Kit(c);
  k.at({ s: o.s ?? 1 }, () => {
    k.box(0.62, 0.95, 2.4, { z: -0.35 }).roof(2.4, 0.42, 0.66, { c: roof, y: 0.95, z: -0.35, ry: 90 });
    k.box(1.06, 0.5, 2.2, { z: -0.35 });
    k.box(1.7, 0.93, 0.6, { z: -0.5 }).roof(1.72, 0.4, 0.64, { c: roof, y: 0.93, z: -0.5 });
    k.cyl(0.31, 0.31, 0.9, { z: -1.55, n: 12 }).cone(0.34, 0.36, { c: roof, y: 0.9, z: -1.55, n: 12 });
    for (const s of [1, -1]) {
      k.box(0.42, 1.85, 0.42, { x: s * 0.33, z: 0.98 });
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.spire(0.045, 0.24, 4, { x: s * 0.33 + dx * 0.18, z: 0.98 + dz * 0.18, y: 1.85, ry: 45 });
      k.windows(0.24, 0.6, 2, 1, { x: s * 0.33, y: 1.18, z: 1.195, c: g, size: 0.07, glow: 0.8 });
      // flying buttresses
      for (let i = 0; i < 6; i++) k.beam([s * 0.31, 0.86, -1.2 + i * 0.33], [s * 0.62, 0.42, -1.2 + i * 0.33], 0.035).box(0.07, 0.56, 0.09, { x: s * 0.62, z: -1.2 + i * 0.33 }).spire(0.045, 0.14, 4, { x: s * 0.62, z: -1.2 + i * 0.33, y: 0.56 });
      k.windows(2.0, 0.3, 9, 1, { x: s * 0.312, y: 0.58, z: -0.35, ry: s * 90, c: g, size: 0.08, glow: 0.8 });
    }
    k.box(0.3, 1.3, 0.3, { z: 0.98 });
    k.cyl(0.13, 0.13, 0.02, { c: g, z: 1.14, y: 1.03, rx: 90, n: 16, glow: 1, ao: 0 });
    for (const x of [-0.33, 0, 0.33]) k.extrude([[-0.08, 0], [0.08, 0], [0.08, 0.2], [0, 0.34], [-0.08, 0.2]], 0.05, { c: '#2a211b', x, z: 1.18, ao: 0 });
    if (o.spire !== false) k.spire(0.1, 1.1, 8, { c: roof, y: 1.24, z: -0.5 });
  });
  return k;
}

/** Mosque or palace hall with dome and minarets. */
export function mosque(o: { s?: number; c?: string; dome?: string; minarets?: number; gold?: string } = {}): Kit {
  const c = o.c ?? '#dcc9a3';
  const dome = o.dome ?? '#3f8f93';
  const gold = o.gold ?? '#c99a3c';
  const k = new Kit(c);
  k.at({ s: o.s ?? 1 }, () => {
    k.box(1.5, 0.55, 1.5).box(1.56, 0.05, 1.56, { y: 0.55, ao: 0 });
    k.cyl(0.52, 0.55, 0.3, { y: 0.58, n: 20 });
    k.lathe([[0.54, 0], [0.6, 0.14], [0.56, 0.36], [0.36, 0.6], [0.1, 0.76], [0.001, 0.84]], { c: dome, y: 0.88, n: 22, smooth: true, ao: 0.15 });
    k.spire(0.02, 0.22, 6, { c: gold, y: 1.7 }).ball(0.04, { c: gold, y: 1.7, n: 8 });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.ball(0.18, { c: dome, x: x * 0.56, z: z * 0.56, y: 0.58, half: true, n: 12 });
    for (let i = 0; i < (o.minarets ?? 4); i++) {
      const [x, z] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]!;
      k.at({ x: x! * 0.92, z: z! * 0.92 }, () => {
        k.lathe([[0.1, 0], [0.085, 0.2], [0.07, 1.5], [0.12, 1.56], [0.12, 1.62], [0.055, 1.64], [0.05, 1.95]], { n: 10, smooth: true });
        k.lathe([[0.075, 0], [0.085, 0.06], [0.03, 0.18], [0.001, 0.26]], { c: dome, y: 1.95, n: 10, smooth: true });
      });
    }
    k.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.26], [0.1, 0.4], [0, 0.46], [-0.1, 0.4], [-0.2, 0.26]], 0.04, { c: '#3a2c22', z: 0.76, ao: 0 });
  });
  return k;
}

/** Egyptian pyramid with stepped courses and a bright tip. */
export function pyramid(w = 4, o: { c?: string; tip?: string; steps?: number; smooth?: boolean } = {}): Kit {
  const k = new Kit(o.c ?? '#c9a56e');
  const h = w * 0.63;
  if (o.smooth) return k.spire((w / 2) * Math.SQRT2, h, 4, { ao: 0.2 });
  const n = o.steps ?? 16;
  for (let i = 0; i < n; i++) {
    const s = w * (1 - i / n);
    k.box(s, h / n + 0.002, s, { y: (i * h) / n, ao: 0.28 });
  }
  if (o.tip) k.spire(w * 0.1, w * 0.13, 4, { c: o.tip, y: h * 0.9 });
  return k;
}

export function lighthouse(o: { h?: number; c?: string; band?: string; light?: string } = {}): Kit {
  const h = o.h ?? 2;
  const k = new Kit(o.c ?? '#d8cfbd');
  const r = h * 0.13;
  k.lathe([[r * 1.3, 0], [r, h * 0.12], [r * 0.7, h * 0.78], [r * 0.95, h * 0.8], [r * 0.95, h * 0.83]], { n: 14, smooth: true });
  if (o.band) k.lathe([[r * 0.915, h * 0.34], [r * 0.84, h * 0.5]], { c: o.band, n: 14, smooth: true, open: true, s: 1.012 });
  k.cyl(r * 0.5, r * 0.5, h * 0.09, { c: o.light ?? '#ffd58a', y: h * 0.83, n: 10, glow: 1.6 });
  k.cone(r * 0.72, h * 0.1, { c: '#3c3a3a', y: h * 0.92, n: 12 });
  return k;
}

/** Robed colossus with raised or lowered arm, for statues. */
export function statue(o: { h?: number; c?: string; sword?: boolean; raise?: boolean; base?: string; wings?: boolean } = {}): Kit {
  const k = new Kit(o.c ?? '#8f8b80');
  k.at({ s: (o.h ?? 2) / 2 }, () => {
    k.box(0.72, 0.2, 0.72, { c: o.base ?? o.c ?? '#79756c' });
    k.at({ y: 0.2 }, () => {
      k.lathe([[0.27, 0], [0.24, 0.3], [0.19, 0.72], [0.17, 0.92], [0.24, 1.18], [0.25, 1.3], [0.14, 1.4], [0.07, 1.45]], { n: 12, smooth: true, ao: 0.35 });
      k.ball(0.105, { y: 1.44, n: 10, squash: 1.2 });
      k.lathe([[0.125, 0], [0.15, 0.12], [0.11, 0.26], [0.001, 0.32]], { y: 1.42, z: -0.03, n: 10, smooth: true });
      if (o.raise) k.tube([[0.22, 1.28, 0], [0.4, 1.42, 0.05], [0.43, 1.78, 0.08]], (t) => 0.07 - 0.025 * t, { n: 6 });
      else k.tube([[0.22, 1.28, 0], [0.32, 1.0, 0.06], [0.1, 0.84, 0.22]], (t) => 0.07 - 0.025 * t, { n: 6 });
      k.tube([[-0.22, 1.28, 0], [-0.32, 1.0, 0.06], [-0.1, 0.84, 0.22]], (t) => 0.07 - 0.025 * t, { n: 6 });
      if (o.sword) {
        const [x, y, z] = o.raise ? [0.43, 1.82, 0.08] : [0, 0.86, 0.26];
        const d = o.raise ? 1 : -1;
        k.box(0.05, 0.86, 0.02, { x, y: d > 0 ? y : y - 0.86, z, ao: 0 }).box(0.24, 0.035, 0.05, { x, y, z, ao: 0 });
      }
      if (o.wings) for (const s of [1, -1]) k.tris([[0, 1.3, -0.12], [s * 0.75, 1.85, -0.3], [s * 0.62, 1.1, -0.3], [0, 1.3, -0.12], [s * 0.62, 1.1, -0.3], [s * 0.3, 0.6, -0.2], [s * 0.75, 1.85, -0.3], [0, 1.3, -0.12], [s * 0.62, 1.1, -0.3], [s * 0.62, 1.1, -0.3], [0, 1.3, -0.12], [s * 0.3, 0.6, -0.2]], { ao: 0.2 });
    });
  });
  return k;
}

/** Natural rock arch along x. */
export function rockArch(w = 3, h = 2, o: { c?: string; thick?: number; seed?: number } = {}): Kit {
  const k = new Kit(o.c ?? '#7b746a');
  const r = mulberry(o.seed ?? 3);
  const n = 12;
  const th = o.thick ?? h * 0.2;
  const p: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    p.push([-Math.cos(a) * w * 0.5 * (1 + (r() - 0.5) * 0.08), Math.sin(a) ** 0.8 * h * (1 + (r() - 0.5) * 0.08) - th * 0.6, (r() - 0.5) * th * 0.5]);
  }
  const jag = Array.from({ length: n + 2 }, () => 0.8 + r() * 0.5);
  const at = (t: number) => th * jag[Math.round(t * n)]! * (1.25 - Math.sin(t * Math.PI) * 0.45);
  k.tube(p, (t) => at(t) * 0.86, { n: 7, ao: 0.25 });
  // broken blocks along the span, otherwise it looks like a bent pipe
  p.forEach(([x, y, z], i) => {
    const q = at(i / n);
    for (let j = 0; j < 3; j++) k.rock(q * (0.5 + r() * 0.42), { x: x + (r() - 0.5) * q * 1.1, y: y - q * 0.45 + (r() - 0.5) * q * 0.9, z: z + (r() - 0.5) * q * 1.5, ry: r() * 360, seed: Math.floor(r() * 60), ao: 0.15 });
  });
  return k;
}

// ------------------------------------------------------------------ giant trees

export interface GiantTreeOptions {
  h?: number;
  /** spread of the crown */
  r?: number;
  bark?: string;
  leaf?: string;
  leafTip?: string;
  /** glow of leaves and bark, 0..1 */
  glow?: number;
  /** number of main branches */
  limbs?: number;
  roots?: number;
  seed?: number;
  /** leaves off */
  bare?: boolean;
  /** density of the crown, 1 = default */
  leaves?: number;
}

/** World tree: twisted trunk, roots, branches, crown of many clumps. Two kits: use bark matte, leaves with `leaf: 1`. */
export function giantTree(o: GiantTreeOptions = {}): { wood: Kit; crown: Kit } {
  const h = o.h ?? 12;
  const R = o.r ?? h * 0.55;
  const rnd = mulberry(o.seed ?? 4);
  const wood = new Kit(o.bark ?? '#6b5844');
  const crown = new Kit(o.leaf ?? '#49602c');
  const g = o.glow ?? 0;
  const base = h * 0.055;
  // trunk: a few strands wound around each other
  for (let s = 0; s < 4; s++) {
    const p: P3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const a = s * (TAU / 4) + t * 2.2;
      const q = base * 0.62 * (1 - t * 0.55);
      p.push([Math.sin(a) * q, t * h * 0.62, Math.cos(a) * q]);
    }
    wood.tube(p, (t) => base * (0.95 - t * 0.55), { n: 7, glow: g * 0.5 });
  }
  const roots = o.roots ?? 7;
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * TAU + rnd() * 0.5;
    const l = h * (0.16 + rnd() * 0.13);
    wood.tube([[Math.sin(a) * base * 0.5, h * 0.09, Math.cos(a) * base * 0.5], [Math.sin(a) * l * 0.45, h * 0.035, Math.cos(a) * l * 0.45], [Math.sin(a + 0.2) * l, -h * 0.02, Math.cos(a + 0.2) * l]], (t) => base * (0.55 - t * 0.42), { n: 6, glow: g * 0.5 });
  }
  const limbs = o.limbs ?? 9;
  for (let i = 0; i < limbs; i++) {
    const a = i * 2.4 + rnd() * 0.5;
    const y0 = h * (0.4 + 0.24 * (i / limbs));
    const l = R * (0.62 + rnd() * 0.38) * (1 - (i / limbs) * 0.25);
    const up = h * (0.16 + rnd() * 0.16 + (i / limbs) * 0.12);
    const bend = a + (rnd() - 0.5) * 0.9;
    const tip: P3 = [Math.sin(bend) * l, y0 + up, Math.cos(bend) * l];
    const mid: P3 = [Math.sin(a) * l * 0.5, y0 + up * 0.62, Math.cos(a) * l * 0.5];
    wood.tube([[0, y0 - h * 0.05, 0], mid, tip], (t) => base * (0.5 - t * 0.4), { n: 6, glow: g * 0.5 });
    const twigs = 3;
    for (let q = 0; q < twigs; q++) {
      const b = bend + (q - 1) * 0.7 + rnd() * 0.3;
      const e: P3 = [mid[0] + Math.sin(b) * l * 0.42, mid[1] + h * (0.07 + rnd() * 0.1), mid[2] + Math.cos(b) * l * 0.42];
      wood.tube([mid, [(mid[0] + e[0]) / 2, (mid[1] + e[1]) / 2 + h * 0.015, (mid[2] + e[2]) / 2], e], (t) => base * (0.24 - t * 0.19), { n: 4, glow: g * 0.5 });
      if (!o.bare) clump(e, R * (0.2 + rnd() * 0.08));
    }
    if (!o.bare) clump(tip, R * (0.26 + rnd() * 0.1));
  }
  function clump(p: P3, r: number): void {
    const n = Math.max(1, Math.round(9 * (o.leaves ?? 1)));
    for (let i = 0; i < n; i++) {
      const k = r * (0.26 + rnd() * 0.3);
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * r * 1.15;
      crown.crown(k, { x: p[0] + Math.sin(a) * d, y: p[1] - k * 0.5 + (rnd() - 0.35) * r * 0.62 - (d / r) * r * 0.18, z: p[2] + Math.cos(a) * d, squash: 0.55 + rnd() * 0.2, lumps: 0.6, seed: Math.floor(rnd() * 40), c: o.leaf ?? '#33451f', tip: o.leafTip ?? '#7d8c3c', glow: g });
    }
  }
  if (!o.bare) for (let i = 0; i < 6; i++) clump([(rnd() - 0.5) * R * 0.8, h * (0.76 + rnd() * 0.14), (rnd() - 0.5) * R * 0.8], R * 0.3);
  return { wood, crown };
}

// ------------------------------------------------------------------ creatures

export interface DragonOptions {
  /** wing span */
  s?: number;
  c?: string;
  belly?: string;
  wing?: string;
  /** wing beats per second */
  beat?: number;
  /** glowing eyes and throat */
  glow?: string;
}

/** Flying dragon, nose towards +z. Returns the object and its animation, pass that to ctx.tick(). */
export function dragon(air: AirUniforms, o: DragonOptions = {}): { object: Object3D; tick: (t: number) => void } {
  const c = o.c ?? '#2a2725';
  const wing = o.wing ?? '#4a3a33';
  const root = new Group();
  const body = new Kit(c);
  body.tube([[0, 0.02, -0.62], [0, 0, -0.42], [0, 0.02, -0.18], [0, 0.03, 0.05], [0, 0.05, 0.2], [0, 0.12, 0.34], [0, 0.13, 0.44]], (t) => [0.004, 0.02, 0.055, 0.075, 0.05, 0.032, 0.03][Math.round(t * 6)]!, { n: 7, c });
  body.tube([[0, 0.02, -0.62], [0.01, 0.02, -0.78]], (t) => 0.004 + 0.028 * (1 - Math.abs(t - 0.4)), { n: 3, c });
  body.at({ y: 0.125, z: 0.43, rx: 14 }, (k) => {
    k.box(0.062, 0.045, 0.085, { c, top: 0.8, ao: 0 }).box(0.04, 0.024, 0.1, { c, z: 0.08, ao: 0 }).box(0.032, 0.012, 0.09, { c: o.belly ?? c, z: 0.075, y: -0.022, ao: 0, rx: 10 });
    for (const s of [1, -1]) k.tube([[s * 0.022, 0.04, -0.02], [s * 0.045, 0.075, -0.09], [s * 0.04, 0.1, -0.15]], (t) => 0.01 * (1 - t * 0.9), { n: 4, c: '#6b5c4a' });
    if (o.glow) for (const s of [1, -1]) k.box(0.008, 0.01, 0.014, { c: o.glow, x: s * 0.03, y: 0.028, z: 0.035, glow: 2, ao: 0 });
  });
  for (let i = 0; i < 9; i++) body.spire(0.012, 0.045, 3, { c: '#6b5c4a', y: 0.075 - Math.abs(i - 5) * 0.008, z: -0.36 + i * 0.08, rx: -20 });
  for (const s of [1, -1]) body.tube([[s * 0.04, -0.02, -0.12], [s * 0.07, -0.07, -0.2], [s * 0.06, -0.09, -0.3]], (t) => 0.024 * (1 - t * 0.7), { n: 5, c });
  root.add(new Mesh(body.build(), solidMaterial(air, { glow: 2.4 })));
  const wings: Group[] = [];
  const tips: Group[] = [];
  for (const s of [1, -1]) {
    const a = new Group();
    const inner = new Kit(wing);
    // arm with two membrane panels, outer half hangs on its own joint
    inner.tube([[0, 0, 0], [s * 0.2, 0.03, 0.05]], (t) => 0.02 - 0.008 * t, { n: 5, c });
    const M = (p: P3[]) => [...p, ...[...p].reverse()];
    inner.tris(M([[0, 0, 0.02], [s * 0.2, 0.03, 0.05], [s * 0.2, -0.005, -0.24]]), { ao: 0 }).tris(M([[0, 0, 0.02], [s * 0.2, -0.005, -0.24], [s * 0.02, 0, -0.22]]), { ao: 0 });
    a.add(new Mesh(inner.build(), solidMaterial(air, { thin: 1.2 })));
    const b = new Group();
    b.position.set(s * 0.2, 0.03, 0.05);
    const outer = new Kit(wing);
    const f: P3[] = [[s * 0.34, 0.0, -0.16], [s * 0.24, -0.01, -0.27], [s * 0.12, -0.02, -0.31], [0, -0.035, -0.29]];
    outer.tube([[0, 0, 0], [s * 0.16, 0.01, 0.0], [s * 0.34, 0.0, -0.16]], (t) => 0.012 * (1 - t * 0.8), { n: 4, c });
    for (let i = 0; i < 3; i++) {
      const p = f[i]!;
      const q = f[i + 1]!;
      const m: P3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + 0.05];
      const w: P3 = [s * 0.05, 0.004, 0];
      outer.tris(M([w, p, m]), { ao: 0 }).tris(M([w, m, q]), { ao: 0 });
      outer.tube([w, q], 0.005, { n: 3, c });
    }
    b.add(new Mesh(outer.build(), solidMaterial(air, { thin: 1.2 })));
    a.add(b);
    a.position.set(s * 0.045, 0.06, 0.08);
    root.add(a);
    wings.push(a);
    tips.push(b);
  }
  root.scale.setScalar((o.s ?? 4) / 1.16);
  const beat = (o.beat ?? 0.42) * TAU;
  return {
    object: root,
    tick: (t) => {
      const glide = 0.55 + 0.45 * Math.sin(t * 0.31);
      const f = Math.sin(t * beat) * 0.52 * glide + 0.12;
      const g = Math.sin(t * beat - 0.95) * 0.62 * glide - 0.12;
      wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * f));
      tips.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * g));
      root.children[0]!.position.y = -Math.sin(t * beat - 0.6) * 0.018 * glide;
    },
  };
}

/** Windmill or water wheel hub: a tower with turning sails. */
export function windmill(air: AirUniforms, o: { h?: number; c?: string; roof?: string; sail?: string; blades?: number; speed?: number } = {}): { object: Object3D; tick: (t: number) => void } {
  const h = o.h ?? 1.6;
  const g = new Group();
  const k = new Kit(o.c ?? '#d8ccb2');
  k.lathe([[h * 0.21, 0], [h * 0.14, h * 0.7]], { n: 12, smooth: true }).cone(h * 0.17, h * 0.2, { c: o.roof ?? '#5b4433', y: h * 0.7, n: 12 });
  g.add(new Mesh(k.build(), solidMaterial(air)));
  const r = new Kit('#5d432c');
  const n = o.blades ?? 4;
  r.ring(n, 0, (q) => q.beam([0, 0, 0], [0, 0, h * 0.62], h * 0.018).box(h * 0.11, 0.008, h * 0.42, { c: o.sail ?? '#e8dfca', x: h * 0.05, z: h * 0.38, ao: 0 }));
  const rotor = new Mesh(r.build(), solidMaterial(air, { thin: 0.6 }));
  const pivot = new Group();
  pivot.position.set(0, h * 0.72, h * 0.19);
  pivot.rotation.x = Math.PI / 2;
  pivot.add(rotor);
  g.add(pivot);
  return { object: g, tick: (t) => (rotor.rotation.y = t * (o.speed ?? 0.7)) };
}
