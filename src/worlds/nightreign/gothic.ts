/** Ruined gothic building parts for Limveld. */
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

type P3 = [number, number, number];

export const STONE = '#8f8d9a';
export const DARK = '#5f5e6c';
export const PALE = '#b3b1bc';
export const SLATE = '#3c4560';
export const WOOD = '#57463a';
export const COLD = '#7fb8ff';
export const WARM = '#ffa84a';

/** Lancet window: a slim pointed opening facing +z. */
export function lancet(k: Kit, x: number, y: number, z: number, w: number, h: number, c: string, glow = 1, ry = 0): void {
  k.at({ x, y, z, ry }, () => k.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.7], [0, h], [-w / 2, h * 0.7]], 0.05, { c, glow, ao: 0 }));
}

/** Round tower with string courses, windows and a slate cone, or a broken crown. */
export function tower(k: Kit, o: { x: number; y: number; z: number; r: number; h: number; roof?: number; near: boolean; lit?: string; broken?: boolean; seed?: number }): void {
  const n = o.near ? 10 : 7;
  k.at({ x: o.x, y: o.y, z: o.z }, () => {
    k.lathe([[o.r * 1.28, 0], [o.r * 1.04, o.h * 0.16], [o.r * 0.94, o.h]], { c: STONE, n, smooth: false });
    for (const f of [0.5, 0.9]) k.cyl(o.r * 1.08, o.r * 1.04, 0.16, { c: PALE, y: o.h * f, n, smooth: false });
    if (o.broken) {
      const r = mulberry(o.seed ?? 3);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const hh = r() * r() * o.r * 2.2 + 0.15;
        k.box(o.r * 0.55, hh, o.r * 0.24, { c: i % 2 ? STONE : DARK, x: Math.sin(a) * o.r * 0.84, y: o.h, z: Math.cos(a) * o.r * 0.84, ry: (a * 180) / Math.PI, top: 0.6 });
      }
    } else {
      k.cyl(o.r * 1.2, o.r * 0.98, o.r * 0.45, { c: DARK, y: o.h, n, smooth: false });
      k.cone(o.r * 1.28, o.roof ?? o.r * 2.6, { c: SLATE, y: o.h + o.r * 0.45, n, smooth: false });
      k.spire(o.r * 0.1, o.r * 0.9, 4, { c: '#c9b070', y: o.h + o.r * 0.45 + (o.roof ?? o.r * 2.6) * 0.92, glow: 0.3 });
    }
    if (o.near && o.lit) for (const [a, f] of [[0.1, 0.62], [-0.9, 0.34], [1.2, 0.72], [3.1, 0.6]] as const) lancet(k, Math.sin(a) * o.r * 0.99, o.h * f, Math.cos(a) * o.r * 0.99, o.r * 0.24, o.r * 0.75, o.lit, 1.2, (a * 180) / Math.PI);
  });
}

/** Curtain wall from a to b; `ruin` 0..1 breaks it down into jagged stumps. */
export function curtain(k: Kit, a: readonly [number, number], b: readonly [number, number], y: number, h: number, o: { ruin?: number; near: boolean; seed: number }): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const n = o.near ? Math.max(3, Math.round(len / 0.5)) : 3;
  const r = mulberry(o.seed * 53);
  k.at({ x: (a[0] + b[0]) / 2, y, z: (a[1] + b[1]) / 2, ry }, () => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const bite = (o.ruin ?? 0) * Math.max(0, Math.sin(Math.PI * u)) ** 0.7 * (0.55 + r() * 0.5);
      const hh = h * Math.max(0.18, 1 - bite);
      k.box(len / n + 0.02, hh, 0.5, { c: i % 3 ? STONE : '#85838f', x: -len / 2 + u * len });
      if (o.near && bite < 0.1 && i % 2 === 0) k.box(len / n * 0.8, 0.28, 0.2, { c: PALE, x: -len / 2 + u * len, y: hh, z: 0.15, ao: 0 });
    }
  });
}

/** Hall with steep roof along z, buttresses and lancets; the gable faces +z. */
export function nave(k: Kit, o: { x: number; y: number; z: number; w: number; h: number; d: number; ry?: number; near: boolean; lit?: string; open?: boolean }): void {
  const { w, h, d } = o;
  k.at({ x: o.x, y: o.y, z: o.z, ry: o.ry ?? 0 }, () => {
    k.box(w, h, d, { c: STONE });
    k.extrude([[-w / 2, 0], [w / 2, 0], [0, w * 0.78]], 0.22, { c: STONE, y: h, z: d / 2 - 0.1, ao: 0 });
    k.extrude([[-w / 2, 0], [w / 2, 0], [0, w * 0.78]], 0.22, { c: STONE, y: h, z: -d / 2 + 0.1, ao: 0 });
    if (o.open) {
      // only the bare rafters are left
      const m = Math.round(d / 0.7);
      for (let i = 1; i < m; i++) for (const s of [1, -1]) k.beam([(s * w) / 2, h, -d / 2 + (i * d) / m], [0, h + w * 0.74, -d / 2 + (i * d) / m], 0.09, { c: WOOD });
      k.beam([0, h + w * 0.76, -d / 2], [0, h + w * 0.76, d / 2], 0.13, { c: WOOD });
    } else k.roof(d * 0.98, w * 0.76, w * 1.06, { c: SLATE, y: h, ry: 90 });
    const m = Math.max(2, Math.round(d / 0.95));
    for (const s of [1, -1]) {
      for (let i = 0; i <= m; i++) {
        const z = -d / 2 + (i * d) / m;
        k.box(0.22, h * 0.72, 0.28, { c: DARK, x: s * (w / 2 + 0.5), z, top: 0.8 });
        k.spire(0.15, 0.55, 4, { c: PALE, x: s * (w / 2 + 0.5), y: h * 0.72, z });
        if (o.near) k.beam([s * (w / 2 + 0.46), h * 0.66, z], [s * (w / 2), h * 0.94, z], 0.11, { c: DARK });
        if (o.near && i < m) lancet(k, s * (w / 2 + 0.02), h * 0.28, z + d / m / 2, 0.26, h * 0.52, o.lit ?? COLD, 1, s * 90);
      }
    }
    // the rose window and the door
    k.cyl(w * 0.24, w * 0.24, 0.06, { c: DARK, y: h * 0.86, z: d / 2 + 0.03, rx: 90, n: o.near ? 16 : 8 });
    k.cyl(w * 0.18, w * 0.18, 0.04, { c: o.lit ?? COLD, y: h * 0.86, z: d / 2 + 0.08, rx: 90, n: o.near ? 16 : 8, glow: 1, ao: 0 });
    if (o.near) for (let i = 0; i < 4; i++) k.beam([-Math.cos(i * 0.785) * w * 0.19, h * 0.86 - Math.sin(i * 0.785) * w * 0.19, d / 2 + 0.12], [Math.cos(i * 0.785) * w * 0.19, h * 0.86 + Math.sin(i * 0.785) * w * 0.19, d / 2 + 0.12], 0.05, { c: DARK });
    lancet(k, 0, 0, d / 2 + 0.03, w * 0.26, h * 0.52, '#14121a', 0);
  });
}

/** A lonely broken arch or a row of column stumps. */
export function ruin(k: Kit, x: number, y: number, z: number, ry: number, seed: number): void {
  const r = mulberry(seed);
  k.at({ x, y: y - 0.1, z, ry }, () => {
    if (seed % 3 === 0) {
      for (const s of [1, -1]) k.box(0.28, 1.5, 0.34, { c: STONE, x: s * 0.62 });
      const pts: P3[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 10;
        pts.push([-0.62 + 1.24 * t, 1.45 + Math.sin(t * Math.PI) * 0.75, 0]);
      }
      k.tube(pts, 0.13, { c: PALE, n: 4 });
    } else {
      for (let i = 0; i < 4; i++) k.cyl(0.14, 0.17, 0.25 + r() * 1.3, { c: i % 2 ? STONE : PALE, x: i * 0.55 - 0.8, z: r() * 0.2, n: 7 });
      k.cyl(0.14, 0.14, 1.1, { c: STONE, x: 0.3, y: 0.14, z: 0.7, rz: 90, ry: 30, n: 7 });
    }
    for (let i = 0; i < 4; i++) k.rock(0.12 + r() * 0.16, { c: DARK, x: r() * 1.8 - 0.9, z: r() * 1.4 - 0.7, seed: i + seed });
  });
}

/** Small hooded wanderer. */
export function wanderer(k: Kit, x: number, y: number, z: number, c: string, ry = 0): void {
  k.at({ x, y, z, ry, s: 1.15 }, () => {
    k.lathe([[0.14, 0], [0.09, 0.26], [0.05, 0.4]], { c, n: 7 });
    k.ball(0.075, { c, y: 0.34, n: 7 });
    k.beam([0.13, 0.05, 0.05], [0.2, 0.5, 0.12], 0.025, { c: '#c9ced8' });
  });
}
