/** Six kinds of London terrace house: brick, shallow slate roof along the street, fat chimney stacks. Front is +z. */
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';

export interface HouseType {
  w: number;
  d: number;
  kit: Kit;
}

type P3 = [number, number, number];
const GLASS = '#22242c';
const LIT = '#ffb052';
const TRIM = '#b6a68a';
const POT = '#9a5436';

function pane(k: Kit, x: number, y: number, z: number, w: number, h: number, c: string, glow: number, dir: 1 | -1): void {
  const a = (dir * w) / 2;
  k.face([[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]], { c, glow, ao: 0 });
}

interface Spec {
  w: number;
  d: number;
  floors: number;
  brick: string;
  roof: string;
  bay?: boolean;
  shop?: string;
  parapet?: boolean;
  seed: number;
}

function house(s: Spec): HouseType {
  const r = mulberry(s.seed * 911);
  const k = new Kit(s.brick);
  const a = s.w / 2;
  const b = s.d / 2;
  const fh = 0.34;
  const H = s.floors * fh + 0.1;
  k.box(s.w, H + 0.05, s.d, { y: -0.05, ao: 0.42 });
  const cols = s.w > 0.8 ? 3 : 2;
  for (let f = 0; f < s.floors; f++) {
    for (let i = 0; i < cols; i++) {
      const x = -a + ((i + 0.5) * s.w) / cols;
      const y = f * fh + 0.12;
      for (const dir of [1, -1] as const) {
        if (f === 0 && s.shop && dir === 1) continue;
        const lit = r() < (dir === 1 ? 0.22 : 0.12);
        // pale sill above the sash
        if (dir === 1) pane(k, x, y - 0.025, b + 0.006, 0.17, 0.235, TRIM, 0, 1);
        pane(k, x, y, dir * (b + 0.012), 0.12, 0.18, lit ? LIT : GLASS, lit ? 1 : 0, dir);
      }
    }
  }
  if (s.shop) {
    pane(k, 0, 0, b + 0.008, s.w * 0.9, 0.27, s.shop, 0, 1);
    pane(k, a * 0.28, 0.03, b + 0.012, s.w * 0.42, 0.19, LIT, 0.8, 1);
    k.box(s.w * 0.96, 0.05, 0.08, { c: TRIM, y: 0.28, z: b + 0.02, ao: 0 });
  }
  if (s.bay) {
    k.box(s.w * 0.46, fh * 2, 0.16, { c: s.brick, x: -a * 0.42, z: b + 0.05, ao: 0.3 });
    k.roof(s.w * 0.52, 0.1, 0.24, { c: s.roof, x: -a * 0.42, y: fh * 2, z: b + 0.04 });
    for (let f = 0; f < 2; f++) pane(k, -a * 0.42, f * fh + 0.1, b + 0.135, s.w * 0.3, 0.2, f ? LIT : GLASS, f ? 0.8 : 0, 1);
  }
  const rh = s.parapet ? 0.2 : 0.34;
  if (s.parapet) k.box(s.w + 0.01, 0.1, s.d + 0.03, { c: TRIM, y: H - 0.02, ao: 0 });
  const y = H + (s.parapet ? 0.08 : 0);
  // gabled roof, ridge along the street
  const A: P3 = [-a, y, b + 0.03];
  const B: P3 = [a, y, b + 0.03];
  const C: P3 = [a, y, -b - 0.03];
  const D: P3 = [-a, y, -b - 0.03];
  const R: P3 = [-a, y + rh, 0];
  const S: P3 = [a, y + rh, 0];
  k.face([A, B, S, R], { c: s.roof, ao: 0 }).face([C, D, R, S], { c: s.roof, ao: 0 });
  k.face([B, C, S], { c: s.brick, ao: 0 }).face([D, A, R], { c: s.brick, ao: 0 });
  // the stacks sit on the party walls
  for (const e of [-1, 1]) {
    if (e === 1 && s.w < 0.7) continue;
    const x = e * (a - 0.06);
    const top = y + rh + 0.16 + r() * 0.06;
    k.box(0.11, top - y, 0.26, { c: s.brick, x, y, z: -0.04, ao: 0 });
    for (const z of [-0.11, 0.03]) k.box(0.055, 0.1, 0.055, { c: POT, x, y: top, z, ao: 0 });
  }
  return { w: s.w, d: s.d, kit: k };
}

export function houseTypes(): HouseType[] {
  return [
    house({ seed: 1, w: 0.7, d: 0.8, floors: 3, brick: '#a8563c', roof: '#4c4f5e' }),
    house({ seed: 2, w: 0.72, d: 0.8, floors: 3, brick: '#865a44', roof: '#585260', bay: true }),
    house({ seed: 3, w: 0.62, d: 0.76, floors: 2, brick: '#93704e', roof: '#454752' }),
    house({ seed: 4, w: 0.9, d: 0.84, floors: 4, brick: '#bc9a66', roof: '#535666', parapet: true, shop: '#2f4a3a' }),
    house({ seed: 5, w: 0.68, d: 0.78, floors: 3, brick: '#724e40', roof: '#5e545c', shop: '#5a2a24' }),
    house({ seed: 6, w: 0.92, d: 0.82, floors: 3, brick: '#b06844', roof: '#494d5c', parapet: true }),
  ];
}
