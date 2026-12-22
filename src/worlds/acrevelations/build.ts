/** Byzantine and Ottoman building parts, ships and houses for Constantinople. All stand on y = 0. */
import { Kit } from '../../engine/kit';

export const LEAD = '#7b7688';
export const LEAD2 = '#85809a';
export const ROSE = '#b4705a';
export const ROSE2 = '#c9886a';
export const BRICK = '#96533f';
export const STONE = '#bfa58a';
export const STONE2 = '#a48d7a';
export const GOLD = '#d8a24e';
export const WIN = '#ffb257';
export const DARK = '#2b2026';
export const TILE = '#96503f';
export const WOOD = '#5d4033';

type P3 = [number, number, number];

/** The overview map gets coarser domes. */
let low = false;
export const coarse = (on: boolean): void => void (low = on);
const sides = (n: number) => (low ? Math.max(7, Math.round(n * 0.5)) : n);

/** Lead dome with ribs and a gilt finial. */
export function dome(k: Kit, x: number, y: number, z: number, r: number, o: { h?: number; c?: string; n?: number; ribs?: number; finial?: boolean } = {}): void {
  const h = o.h ?? r * 0.75;
  const n = sides(o.n ?? 16);
  k.lathe([[r, 0], [r * 0.965, h * 0.28], [r * 0.83, h * 0.58], [r * 0.56, h * 0.83], [r * 0.24, h * 0.97], [0.001, h]], { x, y, z, n, c: o.c ?? LEAD, smooth: true, ao: 0.12 });
  for (let i = 0; i < (o.ribs ?? 0); i++) {
    const a = (i / o.ribs!) * Math.PI * 2;
    const p = (rr: number, yy: number): P3 => [x + Math.sin(a) * rr * 1.012, y + yy, z + Math.cos(a) * rr * 1.012];
    k.tube([p(r, 0), p(r * 0.965, h * 0.28), p(r * 0.83, h * 0.58), p(r * 0.56, h * 0.83), p(r * 0.2, h * 0.98)], r * 0.018, { c: LEAD2, n: 3 });
  }
  if (o.finial !== false && !low) {
    k.cyl(r * 0.03, r * 0.05, r * 0.34, { x, y: y + h - 0.02, z, c: GOLD, n: 5, glow: 0.35, ao: 0 });
    k.ball(r * 0.07, { x, y: y + h + r * 0.08, z, c: GOLD, n: 6, glow: 0.4 });
  }
}

/** Half dome whose flat side faces -x. */
export function halfDome(k: Kit, x: number, y: number, z: number, r: number, h: number, ry = 0, seg = 14): void {
  const n = sides(seg);
  k.at({ x, y, z, ry }, () => {
    k.lathe([[r, 0], [r * 0.965, h * 0.28], [r * 0.83, h * 0.58], [r * 0.56, h * 0.83], [r * 0.24, h * 0.97], [0.001, h]], { n, sweep: 180, c: LEAD, smooth: true, ao: 0.1 });
    k.lathe([[r * 1.05, -0.12], [r * 1.05, 0.04]], { n, sweep: 180, c: STONE, open: true, ao: 0 });
  });
}

/** Ring of small lit arched windows around a drum. */
export function ringWindows(k: Kit, x: number, y: number, z: number, r: number, n: number, w: number, h: number, c = WIN): void {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 360;
    const s = Math.sin((a * Math.PI) / 180);
    const q = Math.cos((a * Math.PI) / 180);
    k.box(w, h, 0.05, { x: x + s * r, y, z: z + q * r, ry: a, c, glow: 0.9, ao: 0 });
    k.box(w * 0.5, h * 1.5, 0.12, { x: x + Math.sin(((a + 180 / n) * Math.PI) / 180) * r, y: y - h * 0.2, z: z + Math.cos(((a + 180 / n) * Math.PI) / 180) * r, ry: a + 180 / n, c: STONE, ao: 0 });
  }
}

export function minaret(k: Kit, x: number, z: number, h: number, r: number, o: { c?: string; balconies?: number; near: boolean } = { near: true }): void {
  const c = o.c ?? STONE;
  k.at({ x, z }, () => {
    k.box(r * 3, h * 0.14, r * 3, { c, top: 0.82 });
    k.lathe([[r * 1.18, h * 0.14], [r, h * 0.2], [r * 0.82, h * 0.76]], { c, n: 10, smooth: false, ao: 0.1 });
    for (let i = 0; i < (o.balconies ?? 1); i++) {
      const y = h * (0.66 - i * 0.2);
      k.lathe([[r * 0.85, y - r * 1.1], [r * 1.9, y], [r * 1.9, y + r * 0.9]], { c: STONE, n: 12, smooth: false, ao: 0 });
      if (o.near) k.lathe([[r * 1.94, y + r * 0.9], [r * 1.94, y + r * 1.1]], { c: DARK, n: 12, open: true, ao: 0 });
    }
    k.cyl(r * 0.66, r * 0.72, h * 0.1, { c, y: h * 0.72, n: 10 });
    k.cone(r * 1.05, h * 0.18, { c: LEAD, y: h * 0.82, n: 10, ao: 0 });
    k.spire(r * 0.14, h * 0.055, 4, { c: GOLD, y: h * 0.99, glow: 0.5 });
  });
}

/** A great mosque of the new rulers: cube, cascade of domes, two minarets. */
export function ottomanMosque(k: Kit, s: number, near: boolean, minarets = 2): void {
  k.at({ s }, () => {
    k.box(4.2, 0.2, 4.2, { c: STONE2 });
    k.box(3.2, 1.5, 3.2, { c: STONE, y: 0.2 });
    k.box(3.36, 0.14, 3.36, { c: STONE2, y: 1.7, ao: 0 });
    k.cyl(1.25, 1.35, 0.55, { c: STONE, y: 1.8, n: 16 });
    if (near) ringWindows(k, 0, 2.0, 0, 1.31, 16, 0.16, 0.24);
    dome(k, 0, 2.35, 0, 1.32, { h: 1.1, ribs: near ? 12 : 0 });
    for (const [x, z, ry] of [[1.2, 0, 0], [-1.2, 0, 180], [0, 1.2, -90], [0, -1.2, 90]] as const) halfDome(k, x, 1.82, z, 0.75, 0.55, ry, 10);
    for (const x of [-1, 1]) for (const z of [-1, 1]) dome(k, x * 1.25, 1.82, z * 1.25, 0.34, { finial: false, n: 10 });
    if (near) {
      k.windows(2.9, 1.1, 7, 2, { y: 0.45, z: 1.61, size: 0.13 });
      k.windows(2.9, 1.1, 7, 2, { y: 0.45, x: 1.61, ry: 90, size: 0.13 });
      // forecourt arcade with little domes
      for (let i = 0; i < 6; i++) dome(k, -2.0 + i * 0.8, 0.95, 2.35, 0.3, { n: 9, finial: false });
      for (let i = 0; i <= 6; i++) k.box(0.13, 0.8, 0.13, { c: STONE, x: -2.4 + i * 0.8, z: 2.6, y: 0.15 });
      k.box(4.9, 0.14, 0.7, { c: STONE, y: 0.85, z: 2.35, ao: 0 });
    }
    for (let i = 0; i < minarets; i++) minaret(k, i % 2 ? -2.05 : 2.05, i < 2 ? 1.75 : -1.75, 6.2, 0.17, { near });
  });
}

/** Six kinds of town house: tiled hip roofs, jettied wooden upper floors, one stone house with a little dome. */
export function houses(): Kit[] {
  const win = (k: Kit, x: number, y: number, z: number, lit: boolean, ry = 0) => k.box(0.1, 0.13, 0.03, { x, y, z, ry, c: lit ? WIN : DARK, glow: lit ? 0.9 : 0, ao: 0 });
  const A = new Kit();
  A.box(0.72, 0.42, 0.62, { c: '#d6bc9e' }).box(0.84, 0.36, 0.72, { c: WOOD, y: 0.42, z: 0.04 }).roof(0.98, 0.3, 0.88, { c: TILE, y: 0.78, z: 0.04, hip: 0.55 });
  win(A, -0.2, 0.55, 0.41, true);
  win(A, 0.2, 0.55, 0.41, false);
  win(A, 0.43, 0.55, 0.04, false, 90);
  const B = new Kit();
  B.box(1.05, 0.48, 0.66, { c: '#e6d0b0' }).roof(1.2, 0.34, 0.84, { c: '#85473b', y: 0.48, hip: 0.4 }).box(0.34, 0.3, 0.2, { c: WOOD, y: 0.26, z: 0.4 }).roof(0.42, 0.14, 0.3, { c: TILE, y: 0.56, z: 0.4 });
  win(B, 0, 0.36, 0.51, true);
  win(B, -0.34, 0.22, 0.34, false);
  win(B, 0.34, 0.22, 0.34, false);
  const C = new Kit();
  C.box(0.56, 0.8, 0.56, { c: '#bd8472' }).box(0.66, 0.34, 0.62, { c: '#d8b496', y: 0.8, z: 0.03 }).roof(0.78, 0.32, 0.76, { c: '#a0624a', y: 1.14, z: 0.03, hip: 0.7 }).box(0.08, 0.22, 0.08, { c: STONE2, x: 0.18, y: 1.28, z: -0.1 });
  win(C, 0, 0.9, 0.35, true);
  win(C, 0.34, 0.9, 0, false, 90);
  win(C, -0.1, 0.45, 0.29, false);
  const D = new Kit();
  D.box(0.95, 0.42, 0.44, { c: '#ccb096', z: -0.22 }).roof(1.08, 0.26, 0.6, { c: TILE, y: 0.42, z: -0.22, hip: 0.3 });
  D.box(0.4, 0.56, 0.52, { c: '#8a5a48', x: -0.28, z: 0.24 }).roof(0.66, 0.26, 0.52, { c: '#8e4c3e', x: -0.28, y: 0.56, z: 0.24, ry: 90, hip: 0.3 });
  D.box(0.5, 0.16, 0.06, { c: STONE2, x: 0.22, z: 0.46 });
  win(D, -0.28, 0.36, 0.51, true);
  win(D, 0.2, 0.24, 0.01, false);
  const E = new Kit();
  E.box(0.68, 0.55, 0.68, { c: STONE }).box(0.74, 0.07, 0.74, { c: STONE2, y: 0.55, ao: 0 });
  E.cyl(0.24, 0.26, 0.12, { c: BRICK, y: 0.6, n: 8 }).ball(0.25, { c: LEAD, y: 0.72, half: true, n: 8, squash: 0.85 });
  win(E, -0.15, 0.25, 0.35, true);
  win(E, 0.15, 0.25, 0.35, false);
  const F = new Kit();
  F.box(0.8, 0.5, 0.56, { c: '#e0d0b8' }).box(0.86, 0.3, 0.3, { c: '#6b473a', y: 0.5, z: 0.2 }).roof(0.98, 0.3, 0.74, { c: '#9a5a45', y: 0.8, z: 0.05, hip: 0.2 }).box(0.8, 0.3, 0.3, { c: '#e0d0b8', y: 0.5, z: -0.12 });
  win(F, -0.22, 0.6, 0.36, false);
  win(F, 0.2, 0.6, 0.36, true);
  return [A, B, C, D, E, F];
}

/** Lateen rigged trader, bow towards +z, about 2.4 long at s = 1. */
export function lateen(sail: string, o: { hull?: string; masts?: number } = {}): Kit {
  const k = new Kit();
  const hull = o.hull ?? '#4f342b';
  const deck: P3[] = [[0, 0.36, 1.3], [0.34, 0.3, 0.55], [0.38, 0.3, -0.5], [0.26, 0.46, -1.1], [-0.26, 0.46, -1.1], [-0.38, 0.3, -0.5], [-0.34, 0.3, 0.55]];
  const keel = (p: P3): P3 => [p[0] * 0.45, 0, p[2] * 0.82];
  for (let i = 0; i < deck.length; i++) {
    const a = deck[i]!;
    const b = deck[(i + 1) % deck.length]!;
    k.tris([keel(a), a, b, keel(a), b, keel(b), keel(a), b, a, keel(a), keel(b), b], { c: hull, ao: 0.3 });
    k.beam([a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.03, b[2]], 0.07, { c: '#b9855a' });
  }
  k.face([...deck].map((p) => [p[0], p[1] - 0.05, p[2]] as P3), { c: '#8c6a4c', ao: 0 });
  k.face([...deck].reverse().map((p) => [p[0], p[1] - 0.05, p[2]] as P3), { c: '#8c6a4c', ao: 0 });
  k.box(0.46, 0.22, 0.4, { c: '#6a4536', y: 0.34, z: -0.85 });
  for (let m = 0; m < (o.masts ?? 1); m++) {
    const z = m ? -0.55 : 0.25;
    const s = m ? 0.72 : 1;
    const top = 0.3 + 1.6 * s;
    k.cyl(0.025, 0.035, 1.6 * s, { c: WOOD, z, y: 0.3, n: 4 });
    const lo: P3 = [0.08, 0.62, z + 0.95 * s];
    const hi: P3 = [0.02, top + 0.45 * s, z - 0.6 * s];
    const clew: P3 = [0.2, 0.55, z - 0.62 * s];
    const belly: P3 = [0.34 * s, (lo[1] + hi[1] + clew[1]) / 3, z - 0.05];
    k.beam(lo, hi, 0.04, { c: WOOD });
    for (const [a, b] of [[lo, hi], [hi, clew], [clew, lo]] as const) k.tris([a, b, belly, b, a, belly], { c: sail, ao: 0.1 });
  }
  return k;
}

/** Ezio's parachute-like kite: two copper wings and a small dark figure. */
export function glider(): Kit {
  const k = new Kit();
  for (const s of [1, -1]) {
    const a: P3 = [0, 0.5, 0.35];
    const b: P3 = [s * 1.3, 0.34, -0.2];
    const c: P3 = [0, 0.44, -0.3];
    k.tris([a, b, c, a, c, b], { c: s > 0 ? '#c9774a' : '#b4653f', ao: 0 });
    k.beam(a, b, 0.04, { c: WOOD });
  }
  k.box(0.1, 0.34, 0.1, { c: '#e6ded2', y: 0.05 }).ball(0.07, { c: '#8c2f2a', y: 0.36, n: 6 });
  k.beam([0.4, 0.42, 0], [0, 0.3, 0], 0.02, { c: DARK }).beam([-0.4, 0.42, 0], [0, 0.3, 0], 0.02, { c: DARK });
  return k;
}
