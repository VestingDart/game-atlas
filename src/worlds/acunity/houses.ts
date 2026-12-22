/** Six Parisian house types of the old city: tall, narrow, grey-blue mansards, chimneys, dormers. Front is +z. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

export interface HouseType {
  w: number;
  d: number;
  kit: Kit;
  /** what the winter night lays on the roof */
  snow: Kit;
}

type P3 = [number, number, number];
const GLASS = '#3b404c';
const LIT = '#ffc166';
const CHIM = '#a58a6c';
const POT = '#8a5a40';
const SNOW = '#dde4ee';

/** Sloped ring from a rectangle of half sizes a0/b0 at y0 to a1/b1 at y1. */
function band(k: Kit, y0: number, a0: number, b0: number, y1: number, a1: number, b1: number, c: string): void {
  const lo: P3[] = [[-a0, y0, b0], [a0, y0, b0], [a0, y0, -b0], [-a0, y0, -b0]];
  const hi: P3[] = [[-a1, y1, b1], [a1, y1, b1], [a1, y1, -b1], [-a1, y1, -b1]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    k.face([lo[i]!, lo[j]!, hi[j]!, hi[i]!], { c, ao: 0 });
  }
}

/** Flat quad facing +z (dir 1) or -z (dir -1). */
function pane(k: Kit, x: number, y: number, z: number, w: number, h: number, c: string, glow: number, dir: 1 | -1): void {
  const a = (dir * w) / 2;
  k.face([[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]], { c, glow, ao: 0 });
}

interface Spec {
  w: number;
  d: number;
  floors: number;
  cols: number;
  wall: string;
  roof: string;
  top: string;
  kind: 'mansard' | 'gable' | 'hip';
  chim: number;
  dormers: number;
  balcony?: boolean;
  shop?: string;
  seed: number;
}

function house(s: Spec): HouseType {
  const r = mulberry(s.seed * 313);
  const k = new Kit(s.wall);
  const n = new Kit(SNOW);
  const a = s.w / 2;
  const b = s.d / 2;
  const fh = 0.33;
  const H = s.floors * fh + 0.08;
  k.box(s.w, H + 0.05, s.d, { y: -0.05, ao: 0.34 });
  // cornice
  band(k, H - 0.04, a, b, H, a + 0.035, b + 0.035, '#e0d4b8');
  band(k, H, a + 0.035, b + 0.035, H + 0.035, a, b, '#d8cbaf');
  for (let f = 0; f < s.floors; f++) {
    for (let i = 0; i < s.cols; i++) {
      const x = -a + ((i + 0.5) * s.w) / s.cols;
      const y = f * fh + 0.11;
      if (f === 0 && s.shop) continue;
      const lit = r() < 0.2;
      pane(k, x, y, b + 0.008, 0.11, 0.19, lit ? LIT : GLASS, lit ? 1 : 0, 1);
      const lit2 = r() < 0.14;
      pane(k, x, y, -b - 0.008, 0.1, 0.18, lit2 ? LIT : GLASS, lit2 ? 1 : 0, -1);
    }
  }
  if (s.shop) {
    pane(k, 0, 0.0, b + 0.009, s.w * 0.82, 0.24, '#4a3326', 0, 1);
    pane(k, -a * 0.35, 0.03, b + 0.012, s.w * 0.28, 0.17, LIT, 0.7, 1);
    k.face([[-a * 0.95, 0.27, b + 0.13], [a * 0.95, 0.27, b + 0.13], [a * 0.95, 0.34, b], [-a * 0.95, 0.34, b]], { c: s.shop, ao: 0 });
  }
  if (s.balcony) k.box(s.w * 1.04, 0.035, 0.09, { c: '#3d3a3a', y: fh + 0.07, z: b + 0.02, ao: 0 });

  const y = H + 0.035;
  let ridge: number;
  if (s.kind === 'mansard') {
    const h1 = 0.34;
    const h2 = 0.13;
    band(k, y, a, b, y + h1, a - 0.07, b - 0.13, s.roof);
    band(k, y + h1, a - 0.07, b - 0.13, y + h1 + h2, a - 0.19, 0.001, s.top);
    band(n, y + h1 + 0.008, a - 0.055, b - 0.11, y + h1 + h2 + 0.014, a - 0.19, 0.001, SNOW);
    band(n, y + h1 - 0.07, a - 0.035, b - 0.08, y + h1 + 0.008, a - 0.055, b - 0.11, '#c3ccda');
    ridge = y + h1 + h2;
  } else if (s.kind === 'gable') {
    // steep roof, ridge running back from the street, pointed gable to the front
    const h = s.w * 0.72;
    const A: P3 = [-a - 0.03, y, b];
    const B: P3 = [a + 0.03, y, b];
    const T: P3 = [0, y + h, b];
    const C: P3 = [a + 0.03, y, -b];
    const D: P3 = [-a - 0.03, y, -b];
    const U: P3 = [0, y + h, -b];
    k.face([A, B, T], { c: s.wall, ao: 0 }).face([C, D, U], { c: s.wall, ao: 0 });
    k.face([B, C, U, T], { c: s.roof, ao: 0 }).face([D, A, T, U], { c: s.top, ao: 0 });
    const up = (p: P3): P3 => [p[0], p[1] + 0.014, p[2]];
    n.face([up(B), up(C), up(U), up(T)], { ao: 0 }).face([up(D), up(A), up(T), up(U)], { ao: 0 });
    pane(k, 0, y + h * 0.18, b + 0.008, 0.11, 0.16, GLASS, 0, 1);
    ridge = y + h;
  } else {
    const h = 0.4;
    band(k, y, a + 0.02, b + 0.02, y + h, a * 0.45, 0.001, s.roof);
    band(n, y + h * 0.3 + 0.016, a * 0.84, b * 0.72, y + h + 0.016, a * 0.45, 0.001, SNOW);
    ridge = y + h;
  }
  for (let i = 0; i < s.dormers; i++) {
    const x = -a + ((i + 0.5) * s.w) / s.dormers;
    const z = b - 0.07;
    k.box(0.15, 0.2, 0.14, { c: '#d2c6aa', x, y: y + 0.04, z, ao: 0 });
    pane(k, x, y + 0.07, z + 0.075, 0.08, 0.13, r() < 0.35 ? LIT : GLASS, r() < 0.35 ? 1 : 0, 1);
    k.roof(0.18, 0.08, 0.19, { c: s.top, x, y: y + 0.24, z, ry: 90 });
    n.roof(0.2, 0.085, 0.2, { x, y: y + 0.255, z, ry: 90 });
  }
  for (let i = 0; i < s.chim; i++) {
    const x = (i % 2 ? -1 : 1) * (a - 0.06);
    const z = (i > 1 ? 0.18 : -0.12) * s.d;
    const top = ridge + 0.12 + r() * 0.08;
    k.box(0.09, top - y, 0.24, { c: CHIM, x, y, z, ao: 0 });
    for (const e of [-0.06, 0.06]) k.box(0.05, 0.09, 0.05, { c: POT, x, y: top, z: z + e, ao: 0 });
    n.box(0.11, 0.028, 0.26, { x, y: top - 0.004, z, ao: 0 });
  }
  return { w: s.w, d: s.d, kit: k, snow: n };
}

export function houseTypes(): HouseType[] {
  return [
    house({ seed: 1, w: 0.86, d: 0.82, floors: 4, cols: 3, wall: '#d6c196', roof: '#56657e', top: '#6e7b92', kind: 'mansard', chim: 2, dormers: 2, shop: '#4f6a5a' }),
    house({ seed: 2, w: 0.64, d: 0.86, floors: 5, cols: 2, wall: '#e0d2b0', roof: '#4c5a74', top: '#68758c', kind: 'mansard', chim: 2, dormers: 1 }),
    house({ seed: 3, w: 0.6, d: 0.8, floors: 4, cols: 2, wall: '#c9a678', roof: '#5a6478', top: '#4a5468', kind: 'gable', chim: 1, dormers: 0, shop: '#8a6a3a' }),
    house({ seed: 4, w: 1.14, d: 0.84, floors: 4, cols: 4, wall: '#ded0ac', roof: '#5d6d86', top: '#74819a', kind: 'mansard', chim: 3, dormers: 3, balcony: true }),
    house({ seed: 5, w: 0.74, d: 0.8, floors: 3, cols: 2, wall: '#c59f82', roof: '#7a6a64', top: '#8a7a70', kind: 'hip', chim: 2, dormers: 1, shop: '#57606a' }),
    house({ seed: 6, w: 0.96, d: 0.86, floors: 5, cols: 3, wall: '#c4bba6', roof: '#475670', top: '#62708a', kind: 'mansard', chim: 4, dormers: 2, balcony: true }),
  ];
}
