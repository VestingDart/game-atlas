/** Building parts of the Holy Land in 1191: crags, crusader and Saracen walls, domes, flat-roofed houses. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

export const BONE = '#d8c9a8';
export const BONE2 = '#c2b08d';
export const OCHRE = '#b4935f';
export const SHADE = '#8b7a62';
export const DARK = '#2e2620';
export const WOOD = '#5e4632';
export const WIN = '#ffb04e';
export const GREY = '#8d8c88';
export const GREY2 = '#6f706f';
export const CRAG = '#a89a80';

type P2 = readonly [number, number];
type P3 = [number, number, number];

/**
 * A rock that rises in strata: rings of an irregular outline, deeply fluted. `plan` is the outline at the top,
 * the foot spreads out by `spread`.
 */
export function crag(k: Kit, plan: readonly P2[], h: number, o: { spread?: number; near: boolean; seed?: number; c?: string[] }): void {
  const r = mulberry(o.seed ?? 3);
  const step = o.near ? 0.75 : 2.6;
  // densify the outline
  const pts: P2[] = [];
  for (let i = 0; i < plan.length; i++) {
    const a = plan[i]!;
    const b = plan[(i + 1) % plan.length]!;
    const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let j = 0; j < m; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]);
  }
  const flute = pts.map(() => r());
  const rows = o.near ? 9 : 3;
  const spread = o.spread ?? 0.45;
  const ring = (j: number): P3[] => {
    const t = j / rows;
    return pts.map(([x, z], i) => {
      const jag = j === rows ? (flute[i]! - 0.5) * 0.08 : (flute[i]! - 0.5) * 0.26 + (r() - 0.5) * 0.1;
      const f = 1 + spread * (1 - t) ** 2.2 + jag * (j === 0 ? 1.4 : 1);
      return [x * f, h * t + (j > 0 && j < rows ? (r() - 0.5) * (h / rows) * 0.6 : 0), z * f];
    });
  };
  const cols = o.c ?? [CRAG, '#96876f', '#b5a78b', '#8c7d68', '#c0b194'];
  let a = ring(0);
  for (let j = 1; j <= rows; j++) {
    const b = ring(j);
    for (let i = 0; i < pts.length; i++) {
      const n = (i + 1) % pts.length;
      const c = cols[Math.floor(r() * cols.length)]!;
      k.tris([a[i]!, a[n]!, b[n]!, a[i]!, b[n]!, b[i]!], { c, ao: 0.12 });
    }
    a = b;
  }
  k.slab(pts.map(([x, z], i) => [x * (1 + (flute[i]! - 0.5) * 0.08), z * (1 + (flute[i]! - 0.5) * 0.08)] as P2), 0.06, { c: '#a39270', y: h - 0.04, ao: 0 });
}

/** Square tower with a crown of merlons and arrow slits. */
export function square(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { c?: string; ry?: number; near: boolean; lit?: boolean; d?: number; roof?: string } = { near: true }): void {
  const c = o.c ?? BONE;
  const d = o.d ?? w;
  k.at({ x, y, z, ry: o.ry ?? 0 }, () => {
    k.box(w * 1.12, h * 0.22, d * 1.12, { c, top: 0.9 });
    k.box(w, h, d, { c, top: 0.97 });
    k.box(w * 1.1, 0.12, d * 1.1, { c: SHADE, y: h - 0.1, ao: 0 });
    if (o.roof) k.spire(Math.max(w, d) * 0.78, Math.min(w, d) * 0.55, 4, { c: o.roof, y: h, ry: 0 });
    else {
      const m = Math.max(2, Math.round(w / 0.34));
      for (let i = 0; i < m; i++) for (const s of [1, -1]) k.box((w / m) * 0.55, 0.22, 0.14, { c, x: -w / 2 + ((i + 0.5) * w) / m, y: h, z: (s * d) / 2, ao: 0 });
      const n = Math.max(2, Math.round(d / 0.34));
      for (let i = 0; i < n; i++) for (const s of [1, -1]) k.box(0.14, 0.22, (d / n) * 0.55, { c, x: (s * w) / 2, y: h, z: -d / 2 + ((i + 0.5) * d) / n, ao: 0 });
    }
    if (!o.near) return;
    const lit = o.lit !== false;
    for (const s of [1, -1]) {
      k.box(0.09, 0.34, 0.04, { c: lit ? WIN : DARK, glow: lit ? 0.8 : 0, x: s * w * 0.18, y: h * 0.62, z: (d / 2) * 0.99, ao: 0 });
      k.box(0.07, 0.28, 0.04, { c: DARK, x: -s * w * 0.2, y: h * 0.34, z: (d / 2) * 0.99, ao: 0 });
      k.box(0.04, 0.3, 0.08, { c: DARK, x: (s * w) / 2, y: h * 0.55, ao: 0 });
    }
  });
}

/** Curtain wall between two points standing on height y. */
export function curtain(k: Kit, a: P2, b: P2, y: number, h: number, o: { c?: string; t?: number; near: boolean }): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = o.t ?? 0.34;
  const c = o.c ?? BONE2;
  k.at({ x: (a[0] + b[0]) / 2, y, z: (a[1] + b[1]) / 2, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }, () => {
    k.box(len, h, t, { c });
    k.box(len, 0.08, t + 0.05, { c: SHADE, y: h - 0.14, ao: 0 });
    if (!o.near) return;
    const m = Math.max(1, Math.round(len / 0.42));
    for (let j = 0; j < m; j++) k.box((len / m) * 0.55, 0.2, t * 0.45, { c, x: -len / 2 + ((j + 0.5) * len) / m, y: h, z: t * 0.28, ao: 0 });
  });
}

/** Six kinds of flat-roofed stone house. */
export function houses(tone: readonly string[] = [BONE, BONE2, '#cdb58a', '#e2d6ba']): Kit[] {
  const win = (k: Kit, x: number, y: number, z: number, lit = false) => k.box(0.1, 0.15, 0.03, { c: lit ? WIN : DARK, glow: lit ? 0.8 : 0, x, y, z, ao: 0 });
  const parapet = (k: Kit, w: number, d: number, y: number, c: string, x = 0, z = 0) => {
    for (const s of [1, -1]) k.box(w, 0.09, 0.06, { c, x, y, z: z + (s * (d - 0.06)) / 2, ao: 0 }).box(0.06, 0.09, d - 0.12, { c, x: x + (s * (w - 0.06)) / 2, y, z, ao: 0 });
  };
  const [a, b, c, d] = tone as [string, string, string, string];
  const A = new Kit();
  A.box(0.7, 0.55, 0.66, { c: a });
  parapet(A, 0.7, 0.66, 0.55, a);
  win(A, -0.15, 0.3, 0.335, true);
  win(A, 0.18, 0.12, 0.335);
  const B = new Kit();
  B.box(0.95, 0.4, 0.6, { c: b });
  B.box(0.44, 0.36, 0.5, { c: a, x: -0.22, y: 0.4, z: -0.04 });
  parapet(B, 0.95, 0.6, 0.4, b);
  parapet(B, 0.44, 0.5, 0.76, a, -0.22, -0.04);
  win(B, -0.22, 0.52, 0.22);
  win(B, 0.2, 0.18, 0.31, true);
  const C = new Kit();
  C.box(0.6, 0.5, 0.6, { c }).cyl(0.2, 0.22, 0.08, { c, y: 0.5, n: 8 }).ball(0.22, { c: d, y: 0.56, half: true, n: 9, squash: 0.85 });
  win(C, 0, 0.22, 0.31);
  const D = new Kit();
  D.box(0.5, 0.86, 0.5, { c: d });
  parapet(D, 0.5, 0.5, 0.86, d);
  D.box(0.34, 0.2, 0.14, { c: WOOD, y: 0.48, z: 0.31 });
  win(D, 0, 0.66, 0.26, true);
  const E = new Kit();
  E.box(0.9, 0.46, 0.34, { c: a, z: -0.24 }).box(0.34, 0.46, 0.5, { c: b, x: -0.28, z: 0.18 });
  parapet(E, 0.9, 0.34, 0.46, a, 0, -0.24);
  E.box(0.5, 0.18, 0.05, { c: b, x: 0.2, z: 0.4 }).box(0.3, 0.03, 0.3, { c: '#9a4f3c', x: 0.2, y: 0.32, z: 0.1, rx: 12 });
  win(E, -0.28, 0.2, 0.44);
  const F = new Kit();
  F.box(0.76, 0.5, 0.52, { c: b }).roof(0.76, 0.22, 0.52, { c: b, y: 0.5 }).cyl(0.26, 0.26, 0.74, { c, rz: 90, x: 0.37, y: 0.5, n: 10 });
  win(F, -0.2, 0.2, 0.27, true);
  win(F, 0.2, 0.2, 0.27);
  return [A, B, C, D, E, F];
}

/** Pale stone minaret with one gallery. */
export function minaret(k: Kit, x: number, z: number, h: number, r: number, o: { c?: string; square?: boolean; cap?: string } = {}): void {
  const c = o.c ?? '#e4d8bc';
  k.at({ x, z }, () => {
    if (o.square) k.box(r * 2, h * 0.66, r * 2, { c, top: 0.94 });
    else k.cyl(r * 0.85, r, h * 0.66, { c, n: 8, smooth: false });
    k.lathe([[r * 0.9, h * 0.62], [r * 1.6, h * 0.67], [r * 1.6, h * 0.71]], { c: SHADE, n: 8, smooth: false, ao: 0 });
    k.cyl(r * 0.7, r * 0.75, h * 0.18, { c, y: h * 0.71, n: 8 });
    k.ball(r * 0.85, { c: o.cap ?? '#7d8a86', y: h * 0.89, half: true, n: 8, squash: 1.5 });
    k.spire(r * 0.14, h * 0.07, 4, { c: '#d8aa50', y: h * 0.89 + r * 1.2, glow: 0.4 });
    k.box(0.07, 0.22, 0.04, { c: WIN, glow: 0.8, y: h * 0.75, z: r * 0.73, ao: 0 });
  });
}

/** Banner on a pole with a swallow tail. `mark` paints a cross or a bar on it. */
export function banner(k: Kit, x: number, y: number, z: number, h: number, c: string, mark?: { c: string; cross?: boolean }): void {
  k.at({ x, y, z }, () => {
    k.cyl(0.035, 0.05, h, { c: WOOD, n: 4 });
    const w = h * 0.42;
    k.extrude([[0, h], [w, h - 0.05], [w * 0.72, h - w * 0.45], [w, h - w * 0.9], [0, h - w * 0.82]], 0.04, { c, x: 0.04, ao: 0 });
    if (mark?.cross) k.box(w * 0.16, w * 0.6, 0.06, { c: mark.c, x: w * 0.4, y: h - w * 0.74, ao: 0 }).box(w * 0.5, w * 0.14, 0.06, { c: mark.c, x: w * 0.4, y: h - w * 0.45, ao: 0 });
    else if (mark) k.box(w * 0.62, w * 0.18, 0.06, { c: mark.c, x: w * 0.42, y: h - w * 0.5, ao: 0 });
  });
}

/** Pointed tent. */
export function tent(k: Kit, x: number, y: number, z: number, r: number, c: string, trim: string): void {
  k.at({ x, y, z }, () => {
    k.cyl(r * 0.92, r, r * 0.6, { c, n: 8, smooth: false });
    k.spire(r * 1.12, r * 0.9, 8, { c, y: r * 0.6 });
    k.lathe([[r * 1.04, r * 0.56], [r * 0.96, r * 0.68]], { c: trim, n: 8, smooth: false, open: true });
    k.box(r * 0.36, r * 0.46, 0.04, { c: DARK, z: r * 0.95, ao: 0 });
  });
}
