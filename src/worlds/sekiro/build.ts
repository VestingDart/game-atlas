/** Japanese building parts for Ashina: stone bases, plaster walls, towers, halls, bamboo bridges. */
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

export type P3 = [number, number, number];

export const PLASTER = '#e8dfca';
export const BLACK = '#2e2a28';
export const TILE = '#3c444e';
export const TILE2 = '#525c66';
export const WOOD = '#5b4130';
export const DARKWOOD = '#372a22';
export const VERMILION = '#93321f';
export const GOLD = '#c79a4a';
export const BAMBOO = '#9d9455';
export const WIN = '#ffab4a';
const STONES = ['#8d8577', '#9c9385', '#7f786d', '#a89e8c', '#918879', '#746e65'];

/**
 * Ishigaki: the battered stone base of a Japanese castle, concave like a fan, laid stone by stone.
 * w/d are the size of the upper face.
 */
export function ishigaki(k: Kit, o: { x: number; z: number; y0: number; y1: number; w: number; d: number; ry?: number; near: boolean; flare?: number; seed?: number }): void {
  const h = o.y1 - o.y0;
  const flare = o.flare ?? 0.36;
  const r = mulberry((o.seed ?? 1) * 97 + Math.round(o.w * 13));
  const rows = o.near ? Math.max(3, Math.round(h / 0.42)) : 2;
  const off = (t: number) => h * flare * (1 - t) ** 1.9;
  k.at({ x: o.x, y: o.y0, z: o.z, ry: o.ry ?? 0 }, () => {
    const corner = (t: number, i: number): P3 => {
      const a = o.w / 2 + off(t);
      const b = o.d / 2 + off(t);
      return [i === 0 || i === 3 ? -a : a, h * t, i < 2 ? b : -b];
    };
    for (let j = 0; j < rows; j++) {
      const t0 = j / rows;
      const t1 = (j + 1) / rows;
      for (let s = 0; s < 4; s++) {
        const A = corner(t0, s);
        const B = corner(t0, (s + 1) % 4);
        const C = corner(t1, (s + 1) % 4);
        const D = corner(t1, s);
        const len = Math.hypot(B[0] - A[0], B[2] - A[2]);
        const n = o.near ? Math.max(2, Math.round(len / 0.8)) : 1;
        const cuts = [0];
        for (let i = 1; i < n; i++) cuts.push((i + (r() - 0.5) * 0.6) / n);
        cuts.push(1);
        const mix = (P: P3, Q: P3, u: number): P3 => [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u, P[2] + (Q[2] - P[2]) * u];
        for (let i = 0; i < n; i++) {
          const c = STONES[Math.floor(r() * STONES.length)]!;
          k.face([mix(A, B, cuts[i]!), mix(A, B, cuts[i + 1]!), mix(D, C, cuts[i + 1]!), mix(D, C, cuts[i]!)], { c, ao: 0.16 });
        }
      }
    }
    k.face([corner(1, 0), corner(1, 1), corner(1, 2), corner(1, 3)], { c: '#8a8273', ao: 0 });
  });
}

/** Plaster wall with a little tiled cap along a ground path at height y. */
export function dobei(k: Kit, path: readonly (readonly [number, number])[], y: number, o: { h?: number; near: boolean; closed?: boolean }): void {
  const h = o.h ?? 0.6;
  const n = path.length - (o.closed ? 0 : 1);
  for (let i = 0; i < n; i++) {
    const a = path[i]!;
    const b = path[(i + 1) % path.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    k.at({ x: (a[0] + b[0]) / 2, y, z: (a[1] + b[1]) / 2, ry }, () => {
      k.box(len, h, 0.2, { c: PLASTER, ao: 0.2 }).box(len, h * 0.36, 0.23, { c: BLACK, ao: 0 });
      k.roof(len + 0.2, 0.2, 0.52, { c: TILE, y: h });
      if (o.near) {
        const m = Math.round(len / 0.6);
        for (let j = 0; j < m; j++) for (const s of [1, -1]) k.box(0.09, 0.11, 0.02, { c: '#171412', x: -len / 2 + ((j + 0.5) * len) / m, y: h * 0.55, z: s * 0.11, ao: 0 });
      }
    });
  }
}

/** One storey of a keep or tower: walls, timber, windows and the sweeping roof above. */
function storey(k: Kit, w: number, d: number, h: number, o: { near: boolean; top?: boolean; lit?: boolean; gable?: boolean; wall?: string }): void {
  k.box(w, h, d, { c: o.wall ?? PLASTER, ao: 0.22 });
  k.box(w * 1.012, h * 0.38, d * 1.012, { c: BLACK, ao: 0 });
  if (o.near) {
    for (const s of [1, -1]) {
      const m = Math.max(3, Math.round(w / 0.55));
      for (let i = 0; i < m; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / m;
        const lit = o.lit !== false && (i * 7 + Math.round(w * 9) + (s > 0 ? 0 : 3)) % 3 === 0;
        k.box(0.2, h * 0.3, 0.03, { c: lit ? WIN : '#1b1714', x, y: h * 0.46, z: (s * d) / 2 + s * 0.01, glow: lit ? 1 : 0, ao: 0 });
        k.box(0.04, h * 0.6, 0.04, { c: DARKWOOD, x: x + w / m / 2, y: h * 0.38, z: (s * d) / 2, ao: 0 });
      }
      const mz = Math.max(2, Math.round(d / 0.7));
      for (let i = 0; i < mz; i++) {
        const z = -d / 2 + ((i + 0.5) * d) / mz;
        const lit = o.lit !== false && (i + Math.round(d * 5)) % 3 === 0;
        k.box(0.03, h * 0.3, 0.2, { c: lit ? WIN : '#1b1714', x: (s * w) / 2 + s * 0.01, y: h * 0.46, z, glow: lit ? 1 : 0, ao: 0 });
      }
    }
  }
  const rw = w * 1.34;
  const rd = d * 1.4;
  const rh = Math.min(w, d) * (o.top ? 0.42 : 0.24);
  // white eaves under the dark tiles
  k.box(w * 1.14, 0.1, d * 1.16, { c: PLASTER, y: h - 0.08, ao: 0 });
  k.eaves(rw, rh, rd, { c: TILE, y: h, curl: rh * 0.34, ridge: o.top ? 0.5 : 0.6 });
  if (o.gable && o.near) {
    for (const s of [1, -1]) {
      k.at({ y: h + rh * 0.12, z: s * d * 0.56, ry: s > 0 ? 0 : 180 }, () => {
        const gw = w * 0.42;
        k.extrude([[-gw / 2, 0], [gw / 2, 0], [0, gw * 0.42]], 0.14, { c: PLASTER, ao: 0 });
        for (const e of [1, -1]) k.beam([(e * gw) / 2 + e * 0.1, -0.02, 0.1], [0, gw * 0.45, 0.1], 0.13, { c: TILE2 });
        k.roof(gw * 0.9, gw * 0.42, gw * 1.1, { c: TILE, z: -gw * 0.34, ry: 90 });
        k.ball(0.07, { c: GOLD, y: gw * 0.14, z: 0.09, n: 6, glow: 0.2 });
      });
    }
  }
}

/** Stacked keep or corner tower. Returns the height of the ridge above y. */
export function keep(k: Kit, o: { x: number; y: number; z: number; w: number; d: number; tiers: number; h?: number; near: boolean; ry?: number; lit?: boolean; fish?: boolean }): number {
  let y = 0;
  k.at({ x: o.x, y: o.y, z: o.z, ry: o.ry ?? 0 }, () => {
    for (let i = 0; i < o.tiers; i++) {
      const f = 1 - i * (0.56 / Math.max(2, o.tiers - 0.5));
      const w = o.w * f;
      const d = o.d * f;
      const h = (o.h ?? 1.5) * (1 - i * 0.05);
      const top = i === o.tiers - 1;
      k.at({ y }, () => {
        storey(k, w, d, h, { near: o.near, top, lit: o.lit, gable: !top && i % 2 === 0 });
        if (top && o.near) {
          // the walkway with its red rail
          for (const s of [1, -1]) {
            k.box(w * 1.16, 0.06, 0.05, { c: VERMILION, y: h * 0.5, z: (s * d * 1.14) / 2, ao: 0 });
            k.box(0.05, 0.06, d * 1.14, { c: VERMILION, y: h * 0.5, x: (s * w * 1.16) / 2, ao: 0 });
            for (let j = 0; j <= 6; j++) k.box(0.05, h * 0.3, 0.05, { c: VERMILION, x: -w * 0.58 + (j * w * 1.16) / 6, y: h * 0.22, z: (s * d * 1.14) / 2, ao: 0 });
          }
        }
      });
      const rh = Math.min(w, d) * (top ? 0.42 : 0.24);
      if (top) {
        y += h + rh;
        const a = w * 0.34;
        k.box(a * 2, 0.14, 0.14, { c: TILE2, y: y - 0.06, ao: 0 });
        if (o.fish !== false) for (const s of [1, -1]) k.tube([[s * a, y, 0], [s * (a + 0.14), y + 0.22, 0], [s * (a - 0.02), y + 0.5, 0]], (t) => 0.11 * (1 - t * 0.75), { c: GOLD, n: 5, glow: 0.35 });
      } else y += h + rh * 0.72;
    }
  });
  return y;
}

/** Temple hall on stilts: red posts, deep roof. Front is +z. */
export function hall(k: Kit, o: { x: number; y: number; z: number; w: number; d: number; h: number; ry?: number; near: boolean; post?: string; roof?: string; lit?: boolean }): void {
  k.at({ x: o.x, y: o.y, z: o.z, ry: o.ry ?? 0 }, () => {
    k.box(o.w * 1.22, 0.28, o.d * 1.3, { c: '#8a8273' });
    k.box(o.w * 0.86, o.h, o.d * 0.82, { c: PLASTER, y: 0.28, ao: 0.3 });
    const m = Math.max(3, Math.round(o.w / 0.75));
    if (o.near) for (let i = 0; i <= m; i++) {
      for (const s of [1, -1]) k.cyl(0.07, 0.08, o.h, { c: o.post ?? VERMILION, x: -o.w / 2 + (i * o.w) / m, y: 0.28, z: (s * o.d) / 2, n: 6 });
    }
    k.box(o.w * 1.04, 0.12, o.d * 1.04, { c: o.post ?? VERMILION, y: 0.28 + o.h - 0.1, ao: 0 });
    k.box(o.w * 0.26, o.h * 0.72, 0.04, { c: o.lit === false ? '#140f0c' : WIN, y: 0.28, z: o.d * 0.415, glow: o.lit === false ? 0 : 0.9, ao: 0 });
    k.eaves(o.w * 1.5, o.h * 0.62, o.d * 1.7, { c: o.roof ?? TILE, y: 0.28 + o.h, curl: o.h * 0.24 });
    k.box(o.w * 0.62, 0.16, 0.18, { c: TILE2, y: 0.28 + o.h * 1.6, ao: 0 });
    if (o.near) for (const s of [1, -1]) k.ball(0.12, { c: GOLD, x: s * o.w * 0.3, y: 0.28 + o.h * 1.6, n: 7, glow: 0.3 });
    if (o.near) for (let i = 0; i < 3; i++) k.box(o.w * 0.34, 0.1, 0.22, { c: '#8a8273', y: 0.2 - i * 0.09, z: o.d * 0.65 + i * 0.2, ao: 0 });
  });
}

/** Stone lantern with a warm light. */
export function lantern(k: Kit, x: number, y: number, z: number, c = WIN): void {
  k.at({ x, y, z }, () => {
    k.cyl(0.07, 0.1, 0.36, { c: '#8b857a', n: 6 }).box(0.2, 0.17, 0.2, { c, y: 0.36, glow: 1.3, ao: 0 }).spire(0.22, 0.17, 4, { c: '#6f6a62', y: 0.53, ry: 45 });
  });
}

/** Flight of stone steps with posts. */
export function stairs(k: Kit, a: P3, b: P3, w: number, near: boolean, c = '#8d8576'): void {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
  const n = near ? Math.max(5, Math.round(Math.max(len / 0.3, Math.abs(b[1] - a[1]) / 0.22))) : 4;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    k.box(w, 0.4, len / n + 0.05, { c: i % 2 ? c : '#7d766a', x: a[0] + dx * t, y: a[1] + (b[1] - a[1]) * t - 0.34, z: a[2] + dz * t, ry, ao: 0 });
  }
  if (!near) return;
  const nx = (dz / len) * (w / 2);
  const nz = (-dx / len) * (w / 2);
  for (const s of [1, -1]) k.beam([a[0] + nx * s, a[1] + 0.12, a[2] + nz * s], [b[0] + nx * s, b[1] + 0.12, b[2] + nz * s], 0.14, { c: '#5f5a54' });
}

/** Sagging bridge of bamboo and rope over an abyss, on tall poles at both heads. */
export function bambooBridge(k: Kit, a: P3, b: P3, o: { w?: number; sag?: number; near: boolean }): void {
  const w = o.w ?? 1.05;
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const sag = o.sag ?? len * 0.07;
  const nx = (dz / len) * (w / 2);
  const nz = (-dx / len) * (w / 2);
  const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
  const at = (t: number, s = 0, up = 0): P3 => [a[0] + dx * t + nx * s, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag + up, a[2] + dz * t + nz * s];
  const planks = o.near ? Math.round(len / 0.28) : Math.round(len / 1.6);
  for (let i = 0; i < planks; i++) {
    const p = at((i + 0.5) / planks);
    k.box(w * 1.08, 0.09, (len / planks) * 0.82, { c: i % 3 === 0 ? '#8a7443' : i % 3 === 1 ? BAMBOO : '#776036', x: p[0], y: p[1], z: p[2], ry, ao: 0 });
  }
  const seg = o.near ? 12 : 4;
  for (const s of [1, -1]) {
    const rail: P3[] = [];
    const deck: P3[] = [];
    for (let i = 0; i <= seg; i++) {
      rail.push(at(i / seg, s, 0.55));
      deck.push(at(i / seg, s, 0.02));
    }
    k.tube(rail, 0.045, { c: '#b7a762', n: 4 });
    k.tube(deck, 0.07, { c: '#6d5b33', n: 4 });
    if (o.near) for (let i = 1; i < seg * 2; i++) k.beam(at(i / (seg * 2), s, 0), at(i / (seg * 2), s, 0.58), 0.05, { c: BAMBOO });
    for (const t of [0, 1]) {
      const p = at(t, s * 1.15);
      k.cyl(0.09, 0.11, 1.5, { c: '#8d8650', x: p[0], y: p[1] - 0.35, z: p[2], n: o.near ? 6 : 3 });
      // bundled braces reaching down to the rock
      k.beam([p[0], p[1], p[2]], [p[0] + (t ? -1 : 1) * (dx / len) * 2.2, p[1] - 2.6, p[2] + (t ? -1 : 1) * (dz / len) * 2.2], 0.11, { c: '#776f42' });
    }
  }
}

/** War banner on a pole, narrow cloth. */
export function nobori(k: Kit, x: number, y: number, z: number, c: string, o: { s?: number; ry?: number; mark?: string } = {}): void {
  const s = o.s ?? 1;
  k.at({ x, y, z, s, ry: o.ry ?? 0 }, () => {
    k.cyl(0.02, 0.028, 1.9, { c: DARKWOOD, n: 4 });
    k.box(0.42, 1.25, 0.03, { c, x: 0.23, y: 0.62, ao: 0.1 });
    k.cyl(0.11, 0.11, 0.045, { c: o.mark ?? PLASTER, x: 0.23, y: 1.55, rx: 90, n: 8, ao: 0 });
  });
}

/** Tiny armoured foot soldier with a spear. */
export function soldier(k: Kit, x: number, y: number, z: number, c: string, ry = 0): void {
  k.at({ x, y, z, ry }, () => {
    k.box(0.14, 0.2, 0.1, { c: BLACK });
    k.box(0.22, 0.22, 0.14, { c, y: 0.18, top: 0.85 });
    k.ball(0.07, { c: '#b99a7c', y: 0.39, n: 6 });
    k.cone(0.14, 0.09, { c: '#2b2a2c', y: 0.49, n: 7 });
    k.beam([0.14, 0.05, 0.02], [0.14, 0.95, 0.1], 0.025, { c: WOOD });
    k.spire(0.03, 0.14, 4, { c: '#c9ced2', x: 0.14, y: 0.94, z: 0.1 });
  });
}
