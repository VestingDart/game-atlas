import { Kit } from './kit';

/** House kits, roughly 1 unit wide. Each style has a few variants, picked at random. */
type Variant = (k: Kit) => void;

const chimney = (k: Kit, x: number, y: number, c = '#5d4c42') => k.box(0.12, 0.4, 0.12, { c, x, y, ao: 0 });

export const STYLES = {
  /** timber and thatch */
  japan: [
    (k) => k.box(0.95, 0.4, 0.66, { c: '#d6cbb4' }).box(0.98, 0.08, 0.69, { c: '#4b3324', y: 0.02 }).eaves(1.3, 0.46, 0.98, { c: '#3d4247', y: 0.4 }),
    (k) => k.box(0.8, 0.36, 0.6, { c: '#c9b894' }).roof(1.12, 0.5, 0.9, { c: '#8d7442', y: 0.34, hip: 0.25 }),
    (k) => k.box(0.7, 0.42, 0.62, { c: '#cfc3aa' }).eaves(1.0, 0.34, 0.9, { c: '#4a4f52', y: 0.42 }).box(0.46, 0.28, 0.4, { c: '#d6cbb4', y: 0.6 }).eaves(0.74, 0.32, 0.64, { c: '#3d4247', y: 0.86 }),
  ],
  /** Skyrim, Valhalla */
  norse: [
    (k) => k.box(1.2, 0.36, 0.62, { c: '#6b5138' }).roof(1.4, 0.72, 0.9, { c: '#6d6338', y: 0.28 }).box(0.06, 0.3, 0.06, { c: '#4a3727', x: -0.68, y: 0.9, rz: 18 }).box(0.06, 0.3, 0.06, { c: '#4a3727', x: 0.68, y: 0.9, rz: -18 }),
    (k) => k.box(0.8, 0.3, 0.6, { c: '#857a6a' }).roof(1.0, 0.62, 0.86, { c: '#584a30', y: 0.26 }),
  ],
  /** half-timbered, red tiles */
  medieval: [
    (k) => k.box(0.8, 0.55, 0.62, { c: '#cbb896' }).roof(0.94, 0.55, 0.8, { c: '#8a4630', y: 0.55 }) && chimney(k, 0.22, 0.78),
    (k) => k.box(0.62, 0.8, 0.6, { c: '#b9a37e' }).roof(0.76, 0.5, 0.78, { c: '#74402f', y: 0.8 }),
    (k) => k.box(1.0, 0.45, 0.55, { c: '#d5c6a5' }).roof(1.14, 0.42, 0.72, { c: '#9a5237', y: 0.45 }) && chimney(k, -0.3, 0.6),
  ],
  /** whitewashed cubes, terracotta and blue */
  greek: [
    (k) => k.box(0.8, 0.45, 0.66, { c: '#ece4d2' }).roof(0.92, 0.2, 0.78, { c: '#c0673f', y: 0.45 }),
    (k) => k.box(0.6, 0.6, 0.6, { c: '#f3ecdc' }).box(0.4, 0.3, 0.4, { c: '#e6dcc6', x: 0.42, z: 0.1 }),
    (k) => k.box(0.9, 0.4, 0.55, { c: '#e4d8bf' }).roof(1.02, 0.18, 0.67, { c: '#a8563a', y: 0.4 }),
  ],
  /** flat roofs, sun-dried brick */
  arab: [
    (k) => k.box(0.8, 0.5, 0.7, { c: '#c9a877' }).box(0.34, 0.24, 0.34, { c: '#d6b888', x: -0.15, y: 0.5 }),
    (k) => k.box(0.6, 0.7, 0.62, { c: '#bd9966' }).box(0.7, 0.05, 0.72, { c: '#9b7748', y: 0.7 }),
    (k) => k.box(0.9, 0.42, 0.6, { c: '#d8bd90' }).box(0.3, 0.02, 0.4, { c: '#8f3b2c', x: 0.2, y: 0.46 }),
    (k) => k.box(0.6, 0.45, 0.6, { c: '#cdb083' }).ball(0.26, { c: '#d9c49b', y: 0.45, half: true, n: 10 }),
  ],
  egypt: [
    (k) => k.box(0.8, 0.45, 0.7, { c: '#c7a372', top: 0.94 }),
    (k) => k.box(0.6, 0.62, 0.6, { c: '#d3b483', top: 0.93 }).box(0.3, 0.2, 0.3, { c: '#c09a66', x: 0.1, y: 0.62 }),
    (k) => k.box(1, 0.36, 0.6, { c: '#b98f5d', top: 0.95 }),
  ],
  /** tall, grey zinc mansards */
  paris: [
    (k) => k.box(0.8, 0.95, 0.7, { c: '#cfc2a4' }).box(0.78, 0.26, 0.68, { c: '#4d5a66', y: 0.95, top: 0.74 }) && chimney(k, 0.24, 1.12, '#a9694b'),
    (k) => k.box(0.6, 0.85, 0.75, { c: '#bfb08e' }).box(0.58, 0.3, 0.73, { c: '#56616b', y: 0.85, top: 0.7 }) && chimney(k, -0.18, 1.05, '#a9694b'),
    (k) => k.box(0.9, 1.05, 0.6, { c: '#d8ccb0' }).roof(0.94, 0.34, 0.64, { c: '#6b4a3b', y: 1.05 }) && chimney(k, 0.3, 1.2, '#a9694b'),
  ],
  /** soot-black brick terraces */
  victorian: [
    (k) => k.box(0.9, 0.7, 0.6, { c: '#70493a' }).roof(0.94, 0.34, 0.64, { c: '#34363b', y: 0.7 }) && chimney(k, 0.3, 0.86) && chimney(k, -0.3, 0.86),
    (k) => k.box(0.7, 0.85, 0.6, { c: '#5f4136' }).roof(0.74, 0.3, 0.64, { c: '#2e3035', y: 0.85 }) && chimney(k, 0.2, 1),
    (k) => k.box(1.1, 0.55, 0.7, { c: '#7a5444' }).roof(1.14, 0.3, 0.74, { c: '#3b3d42', y: 0.55 }) && chimney(k, 0.4, 0.7),
  ],
  /** clapboard, New England */
  colonial: [
    (k) => k.box(0.8, 0.55, 0.6, { c: '#b9ae98' }).roof(0.9, 0.4, 0.7, { c: '#5b4a3c', y: 0.55 }) && chimney(k, 0, 0.78, '#8c5140'),
    (k) => k.box(0.7, 0.6, 0.6, { c: '#8f3f32' }).roof(0.8, 0.36, 0.7, { c: '#4b4038', y: 0.6 }) && chimney(k, 0.2, 0.75, '#8c5140'),
    (k) => k.box(0.95, 0.48, 0.55, { c: '#cdbf9f' }).roof(1.05, 0.36, 0.66, { c: '#6a5744', y: 0.48 }) && chimney(k, -0.25, 0.65, '#8c5140'),
  ],
  /** stucco, tiles, balconies: Italy, Havana */
  italian: [
    (k) => k.box(0.8, 0.75, 0.66, { c: '#d9b98a' }).roof(0.92, 0.24, 0.78, { c: '#b25a38', y: 0.75, hip: 0.3 }),
    (k) => k.box(0.6, 0.95, 0.6, { c: '#c79a6c' }).roof(0.72, 0.22, 0.72, { c: '#a34f33', y: 0.95, hip: 0.4 }),
    (k) => k.box(0.95, 0.6, 0.6, { c: '#e6cfa5' }).roof(1.07, 0.22, 0.72, { c: '#bd6741', y: 0.6 }),
  ],
  /** scrap, containers */
  shanty: [
    (k) => k.box(0.8, 0.36, 0.5, { c: '#7d5b43' }).box(0.86, 0.04, 0.56, { c: '#565b5c', y: 0.36, rz: 4 }),
    (k) => k.box(1.1, 0.42, 0.44, { c: '#4f6a6f' }),
    (k) => k.box(0.6, 0.5, 0.55, { c: '#8f7a55' }).box(0.7, 0.04, 0.65, { c: '#6b4c3a', y: 0.52, rz: -6 }),
  ],
  /** concrete blocks, ruined or not */
  modern: [
    (k) => k.box(0.7, 1.5, 0.7, { c: '#8b8f8e' }).box(0.2, 0.2, 0.2, { c: '#5e6464', y: 1.5 }),
    (k) => k.box(1.0, 0.8, 0.7, { c: '#a19c90' }),
    (k) => k.box(0.6, 2.2, 0.6, { c: '#767c7f' }),
    (k) => k.box(0.9, 0.5, 0.9, { c: '#b0a898' }).box(0.3, 0.16, 0.5, { c: '#6b6f70', x: 0.1, y: 0.5 }),
  ],
} satisfies Record<string, Variant[]>;

export type TownStyle = keyof typeof STYLES;

const cache = new Map<string, Kit[]>();

export function townKits(style: TownStyle): Kit[] {
  let v = cache.get(style);
  if (!v) {
    v = (STYLES[style] as Variant[]).map((f) => {
      const k = new Kit();
      f(k);
      return k;
    });
    cache.set(style, v);
  }
  return v;
}
