/** Own building parts for ninth century Baghdad: pointed arches, domes, courtyard houses, stalls, boats. */
import type { Kit, Part } from '../../engine/kit';

export type P3 = [number, number, number];
type V2 = [number, number];

export const BRICK = '#bd8556';
export const BRICK2 = '#a66d44';
export const PALE = '#d9bc8c';
export const PLASTER = '#e0ca9f';
export const TEAL = '#2b9a98';
export const TEAL2 = '#1f7482';
export const GREEN = '#2f9468';
export const GOLD = '#dcab45';
export const WOOD = '#6a472c';
export const LAMP = '#ffb04c';

/** Outline of a pointed arch opening, sill at 0. */
export function pointed(w: number, h: number): V2[] {
  const s = h - w * 0.62;
  return [[-w / 2, 0], [w / 2, 0], [w / 2, s], [w * 0.36, s + w * 0.33], [0, h], [-w * 0.36, s + w * 0.33], [-w / 2, s]];
}

/** Dark or lit opening on a wall that faces +z. */
export function opening(k: Kit, x: number, y: number, z: number, w: number, h: number, o: { c?: string; glow?: number; rim?: string; ry?: number } = {}): void {
  k.at({ x, y, z, ry: o.ry ?? 0 }, () => {
    if (o.rim) k.extrude(pointed(w * 1.3, h * 1.14), 0.05, { c: o.rim, ao: 0 });
    k.extrude(pointed(w, h), o.rim ? 0.09 : 0.05, { c: o.c ?? '#3a2618', glow: o.glow ?? 0, ao: 0 });
  });
}

/** Wall slab with a real pointed passage through it, spanning x, thickness d. */
export function portal(k: Kit, w: number, h: number, d: number, aw: number, ah: number, o: Part = {}): void {
  const p = pointed(aw, ah);
  const shape: V2[] = [[-w / 2, 0], [-aw / 2, 0], p[6]!, p[5]!, p[4]!, p[3]!, p[2]!, [aw / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
  k.extrude(shape, d, { ao: 0, ...o });
}

/** Swelling Persian dome on a drum. y is the foot of the drum. */
export function dome(k: Kit, x: number, y: number, z: number, r: number, o: { c?: string; drum?: string; n?: number; drumH?: number; tall?: number; finial?: boolean; windows?: boolean } = {}): number {
  const n = o.n ?? 14;
  const dh = o.drumH ?? r * 0.6;
  const t = o.tall ?? 1;
  k.at({ x, y, z }, () => {
    k.cyl(r * 0.96, r, dh, { c: o.drum ?? PALE, n, smooth: false });
    k.cyl(r * 1.08, r * 1.08, r * 0.1, { c: TEAL2, y: dh - r * 0.05, n, ao: 0 });
    k.lathe([[r * 0.98, 0], [r * 1.07, r * 0.32 * t], [r * 0.96, r * 0.72 * t], [r * 0.66, r * 1.08 * t], [r * 0.28, r * 1.32 * t], [0.01, r * 1.52 * t]], { c: o.c ?? TEAL, y: dh, n, smooth: true, ao: 0.1 });
    if (o.windows) for (let i = 0; i < 12; i++) k.at({ ry: i * 30 + 15 }, () => opening(k, 0, dh * 0.2, r * 0.985, r * 0.17, dh * 0.62, { c: LAMP, glow: 1, rim: TEAL2 }));
    if (o.finial !== false) k.cyl(r * 0.025, r * 0.04, r * 0.5, { c: GOLD, y: dh + r * 1.48 * t, n: 4, ao: 0 }).ball(r * 0.09, { c: GOLD, y: dh + r * 1.62 * t, n: 6, glow: 0.35 });
  });
  return y + dh + r * 1.52 * t;
}

/** Round brick minaret with a balcony. */
export function minaret(k: Kit, x: number, y: number, z: number, r: number, h: number, n = 10): void {
  k.at({ x, y, z }, () => {
    k.box(r * 2.6, h * 0.14, r * 2.6, { c: PALE });
    k.cyl(r * 0.76, r, h * 0.8, { c: BRICK, y: h * 0.12, n });
    for (const f of [0.34, 0.56]) k.cyl(r * 1.0, r * 1.0, 0.09, { c: TEAL, y: h * f, n, ao: 0 });
    k.lathe([[r * 0.8, 0], [r * 1.35, h * 0.05], [r * 1.35, h * 0.09]], { c: PALE, y: h * 0.86, n });
    k.cyl(r * 0.62, r * 0.66, h * 0.13, { c: BRICK2, y: h * 0.95, n });
    dome(k, 0, h * 1.07, 0, r * 0.72, { n, drumH: 0.05 });
    for (let i = 0; i < 4; i++) k.at({ ry: i * 90 }, () => opening(k, 0, h * 0.965, r * 0.63, r * 0.4, h * 0.08, { c: LAMP, glow: 1 }));
  });
}

/** Row of pointed arches carrying a flat roof, along x, open front facing +z. */
export function arcade(k: Kit, x: number, z: number, len: number, ry: number, o: { h?: number; d?: number; c?: string; roof?: string; y?: number } = {}): void {
  const h = o.h ?? 0.8;
  const d = o.d ?? 0.55;
  const n = Math.max(1, Math.round(len / 0.62));
  const w = len / n;
  k.at({ x, y: o.y ?? 0, z, ry }, () => {
    for (let i = 0; i < n; i++) k.at({ x: -len / 2 + (i + 0.5) * w, z: d / 2 - 0.06 }, () => portal(k, w + 0.01, h, 0.12, w * 0.68, h * 0.84, { c: o.c ?? PALE }));
    k.box(len, h * 0.96, 0.1, { c: BRICK2, z: -d / 2 }).box(len + 0.08, 0.11, d + 0.12, { c: o.roof ?? BRICK, y: h, ao: 0 });
  });
}

/** Mudbrick courtyard house, about one unit across. */
export function house(k: Kit, v: number, near: boolean): void {
  const wall = ['#c99a68', '#d9b98a', '#b98055', '#e0c89c', '#c48d5c', '#d3ac7a'][v % 6]!;
  const roof = ['#a8784e', '#b48a5c', '#9a6a46'][v % 3]!;
  const H = [0.46, 0.58, 0.4, 0.66, 0.5, 0.44][v % 6]!;
  const part = (x: number, z: number, w: number, d: number, h: number) => {
    k.box(w, h, d, { c: wall, x, z });
    if (near) k.box(w - 0.1, 0.02, d - 0.1, { c: roof, x, y: h, z, ao: 0 }).box(w, 0.09, 0.05, { c: wall, x, y: h, z: z + d / 2 - 0.025, ao: 0 }).box(w, 0.09, 0.05, { c: wall, x, y: h, z: z - d / 2 + 0.025, ao: 0 }).box(0.05, 0.09, d, { c: wall, x: x - w / 2 + 0.025, y: h, z, ao: 0 }).box(0.05, 0.09, d, { c: wall, x: x + w / 2 - 0.025, y: h, z, ao: 0 });
  };
  // three wings round a little yard
  part(0, -0.26, 0.96, 0.42, H);
  part(-0.3, 0.19, 0.36, 0.5, H * 0.78);
  if (v % 2) part(0.3, 0.19, 0.36, 0.5, H * 0.62);
  else k.box(0.06, H * 0.55, 0.5, { c: wall, x: 0.45, z: 0.19 });
  if (!near) return;
  k.box(0.6, H * 0.5, 0.05, { c: wall, x: 0.14, z: 0.42 });
  opening(k, 0.08, 0, 0.45, 0.17, 0.3);
  opening(k, -0.3, H * 0.28, 0.445, 0.1, 0.19, { c: LAMP, glow: 0.9 });
  opening(k, -0.18, H * 0.36, -0.475, 0.11, 0.19, { c: LAMP, glow: 0.9, ry: 180 });
  opening(k, 0.485, H * 0.36, -0.26, 0.11, 0.19, { c: LAMP, glow: 0.9, ry: 90 });
  opening(k, -0.485, H * 0.3, -0.1, 0.11, 0.19, { c: LAMP, glow: 0.9, ry: -90 });
  if (v === 1 || v === 4) dome(k, 0.18, H, -0.26, 0.19, { c: v === 1 ? TEAL : PALE, n: 8, drumH: 0.06, finial: false });
  if (v === 2) k.box(0.42, 0.025, 0.3, { c: '#a9402f', x: 0.14, y: H + 0.24, z: -0.24, rz: 6, ao: 0 }).box(0.03, 0.24, 0.03, { c: WOOD, x: -0.04, y: H, z: -0.12 }).box(0.03, 0.26, 0.03, { c: WOOD, x: 0.33, y: H, z: -0.12 });
  if (v === 3) k.box(0.2, 0.34, 0.2, { c: wall, x: 0.26, y: H, z: -0.3 }).box(0.24, 0.05, 0.24, { c: roof, x: 0.26, y: H + 0.34, z: -0.3 });
  if (v === 5) for (let i = 0; i < 3; i++) k.ball(0.06, { c: '#8a5434', x: 0.02 + i * 0.13, y: H, z: -0.3, n: 6 });
}

const CLOTH = ['#b8432f', '#2b8c8c', '#d89a2e', '#7a3f68', '#3f6a3a', '#dcc9a0', '#c4632c', '#2f5a86'];

/** Market stall: awning on poles with striped edge and goods below. */
export function stall(k: Kit, v: number): void {
  const c = CLOTH[v % CLOTH.length]!;
  const c2 = CLOTH[(v + 5) % CLOTH.length]!;
  for (const x of [-0.38, 0.38]) k.box(0.04, 0.55, 0.04, { c: WOOD, x, z: 0.28 }).box(0.04, 0.68, 0.04, { c: WOOD, x, z: -0.28 });
  for (let i = 0; i < 5; i++) {
    const x = -0.36 + i * 0.18;
    k.tris([[x - 0.09, 0.7, -0.34], [x - 0.09, 0.54, 0.38], [x + 0.09, 0.54, 0.38], [x - 0.09, 0.7, -0.34], [x + 0.09, 0.54, 0.38], [x + 0.09, 0.7, -0.34]], { c: i % 2 ? c2 : c, ao: 0 });
  }
  k.box(0.7, 0.2, 0.3, { c: '#7d5636', z: 0.05 });
  for (let i = 0; i < 4; i++) k.ball(0.07, { c: CLOTH[(v + i * 3) % CLOTH.length]!, x: -0.24 + i * 0.16, y: 0.18, z: 0.06, n: 6, squash: 0.7 });
}

export function soldier(k: Kit, x: number, y: number, z: number, c = '#6a3a32'): void {
  k.box(0.11, 0.22, 0.08, { c, x, y, z }).ball(0.045, { c: '#c9a07a', x, y: y + 0.21, z, n: 6 }).spire(0.05, 0.08, 6, { c: '#9aa0a4', x, y: y + 0.29, z });
  k.box(0.015, 0.48, 0.015, { c: WOOD, x: x + 0.09, y, z }).spire(0.025, 0.09, 4, { c: '#cfd4d8', x: x + 0.09, y: y + 0.48, z });
}
