import type { BufferGeometry } from 'three';
import { Kit } from './kit';

/** Tree shapes, about one unit tall. Kept to a few dozen triangles, they are planted by the thousand. */
type Make = (k: Kit) => void;

const trunk = (k: Kit, h: number, r = 0.035, c = '#4a3727') => k.cyl(r * 0.7, r, h, { c, n: 4, ao: 0 });

const SHAPES = {
  /** oak, beech */
  broad: (k) => {
    trunk(k, 0.4);
    k.crown(0.31, { c: '#2b3a1a', tip: '#66752f', y: 0.24, seed: 2 });
    k.crown(0.2, { c: '#37491d', tip: '#7a8638', x: 0.17, y: 0.46, z: 0.1, seed: 5, n: 0 });
    k.crown(0.17, { c: '#32441b', tip: '#6f7d34', x: -0.18, y: 0.38, z: 0.1, seed: 7, n: 0 });
  },
  /** ginkgo gold */
  golden: (k) => {
    trunk(k, 0.45, 0.04, '#3f3024');
    k.crown(0.3, { c: '#8a4a0c', tip: '#d99a22', y: 0.26, squash: 0.98, seed: 3 });
    k.crown(0.19, { c: '#a35f10', tip: '#e8b03a', x: -0.14, y: 0.56, z: 0.08, seed: 6, n: 0 });
  },
  maple: (k) => {
    trunk(k, 0.42, 0.035, '#33241d');
    k.crown(0.33, { c: '#5a100d', tip: '#b8331f', y: 0.28, squash: 0.72, seed: 4 });
    k.crown(0.19, { c: '#7a1a14', tip: '#cc4c28', x: 0.16, y: 0.48, z: -0.06, squash: 0.75, seed: 8, n: 0 });
  },
  sakura: (k) => {
    trunk(k, 0.44, 0.04, '#3a2a28');
    k.crown(0.35, { c: '#9a5a74', tip: '#e3b3c4', y: 0.3, squash: 0.66, seed: 9 });
    k.crown(0.2, { c: '#b56f8b', tip: '#eec9d6', x: -0.17, y: 0.46, z: 0.08, squash: 0.75, seed: 3, n: 0 });
  },
  pine: (k) => {
    trunk(k, 0.3, 0.03);
    k.cone(0.27, 0.46, { c: '#24401f', y: 0.18, n: 6, ao: 0.45 });
    k.cone(0.2, 0.42, { c: '#2f5127', y: 0.42, n: 6, ao: 0.35 });
    k.cone(0.12, 0.32, { c: '#3d6230', y: 0.7, n: 5, ao: 0.3 });
  },
  /** snow on the branches */
  snowpine: (k) => {
    trunk(k, 0.3, 0.03, '#3b2e26');
    k.cone(0.27, 0.44, { c: '#6f8a86', y: 0.18, n: 6, ao: 0.75 });
    k.cone(0.2, 0.4, { c: '#a9bcbf', y: 0.42, n: 6, ao: 0.6 });
    k.cone(0.12, 0.32, { c: '#e6eef0', y: 0.7, n: 5, ao: 0.4 });
  },
  /** tall and dark, Black Forest type */
  spruce: (k) => {
    trunk(k, 0.4, 0.03, '#2d221c');
    k.cone(0.2, 0.7, { c: '#182c1d', y: 0.26, n: 6, ao: 0.4 });
    k.cone(0.13, 0.6, { c: '#223a26', y: 0.62, n: 5, ao: 0.3 });
  },
  birch: (k) => {
    trunk(k, 0.6, 0.025, '#d8d2c4');
    k.crown(0.19, { c: '#6b7527', tip: '#bfc05a', y: 0.36, squash: 1.45, seed: 5 });
  },
  autumnbirch: (k) => {
    trunk(k, 0.6, 0.025, '#d8d2c4');
    k.crown(0.19, { c: '#a3651a', tip: '#eec04a', y: 0.36, squash: 1.45, seed: 5 });
  },
  /** Mediterranean */
  cypress: (k) => {
    k.lathe([[0.02, 0], [0.1, 0.12], [0.11, 0.4], [0.06, 0.8], [0.001, 1.1]], { c: '#2c4424', n: 6, smooth: true, ao: 0.4 });
  },
  olive: (k) => {
    trunk(k, 0.28, 0.05, '#6d5f4c');
    k.crown(0.25, { c: '#5a6641', tip: '#a5af80', y: 0.18, squash: 0.75, seed: 6 });
  },
  palm: (k) => {
    k.tube([[0, 0, 0], [0.03, 0.35, 0], [0.1, 0.8, 0]], (t) => 0.035 - 0.015 * t, { c: '#7a6243', n: 5 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const x = Math.sin(a);
      const z = Math.cos(a);
      const w = 0.075;
      k.tris(
        [
          [0.1, 0.82, 0], [0.1 + x * 0.22 - z * w, 0.92, z * 0.22 + x * w], [0.1 + x * 0.22 + z * w, 0.92, z * 0.22 - x * w],
          [0.1 + x * 0.22 - z * w, 0.92, z * 0.22 + x * w], [0.1 + x * 0.44, 0.74, z * 0.44], [0.1 + x * 0.22 + z * w, 0.92, z * 0.22 - x * w],
        ],
        { c: i % 2 ? '#5d7d30' : '#728f3a', ao: 0 },
      );
    }
  },
  bamboo: (k) => {
    for (const [x, z, h] of [[0, 0, 1.2], [0.07, 0.05, 1.0], [-0.06, 0.06, 1.08]] as const) {
      k.cyl(0.011, 0.015, h * 0.85, { c: '#8d9f4c', x, z, n: 4, ao: 0 });
      k.ball(0.075, { c: '#6f8f36', x, y: h * 0.62, z, n: 5, squash: 2.1, ao: 0.35 });
    }
  },
  /** bare, burnt or cursed */
  dead: (k) => {
    k.tube([[0, 0, 0], [0.02, 0.3, 0.01], [-0.03, 0.62, 0]], (t) => 0.045 * (1 - t * 0.75), { c: '#4a4038', n: 4 });
    k.tube([[0.01, 0.3, 0], [0.16, 0.52, 0.05], [0.2, 0.68, 0.05]], (t) => 0.02 * (1 - t * 0.7), { c: '#4a4038', n: 3 });
    k.tube([[0, 0.42, 0], [-0.17, 0.6, -0.08], [-0.2, 0.78, -0.1]], (t) => 0.018 * (1 - t * 0.7), { c: '#544a41', n: 3 });
  },
  jungle: (k) => {
    trunk(k, 0.75, 0.035, '#51412f');
    k.crown(0.35, { c: '#1c3d18', tip: '#57893a', y: 0.56, squash: 0.55, seed: 7 });
    k.crown(0.23, { c: '#27501f', tip: '#6d9a45', x: 0.2, y: 0.42, z: 0.12, squash: 0.62, seed: 2, n: 0 });
  },
  bush: (k) => {
    k.crown(0.21, { c: '#3d4f1f', tip: '#8a9a47', squash: 0.7, seed: 4, n: 0 });
  },
  reed: (k) => {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      k.tris([[Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05], [Math.sin(a) * 0.05 + 0.03, 0, Math.cos(a) * 0.05], [Math.sin(a) * 0.14, 0.5, Math.cos(a) * 0.14]], { c: i % 2 ? '#a8965a' : '#c1b073', ao: 0.4 });
    }
  },
  cactus: (k) => {
    k.cyl(0.05, 0.055, 0.6, { c: '#5f7a43', n: 6 });
    k.tube([[0, 0.25, 0], [0.13, 0.27, 0], [0.14, 0.45, 0]], 0.032, { c: '#5f7a43', n: 5 });
  },
  mushroom: (k) => {
    k.cyl(0.05, 0.08, 0.6, { c: '#d9cdb8', n: 6 });
    k.ball(0.32, { c: '#4f7fd0', y: 0.5, n: 9, half: true, squash: 0.6, ao: 0.3, glow: 0.25 });
  },
  crystal: (k) => {
    k.spire(0.1, 0.8, 5, { c: '#8fd0ff', glow: 0.5, rz: 8 });
    k.spire(0.07, 0.5, 5, { c: '#b6e4ff', glow: 0.5, x: 0.1, rz: -22 });
    k.spire(0.06, 0.42, 5, { c: '#7cbff5', glow: 0.5, x: -0.08, z: 0.05, rz: 28 });
  },
  kelp: (k) => {
    k.tube([[0, 0, 0], [0.05, 0.4, 0.02], [-0.04, 0.8, 0], [0.04, 1.3, 0.03]], (t) => 0.03 * (1 - t * 0.6), { c: '#6d7f2c', n: 3 });
    k.ball(0.05, { c: '#c9d85a', x: 0.05, y: 0.4, n: 5, glow: 0.35 });
    k.ball(0.045, { c: '#c9d85a', x: -0.04, y: 0.8, n: 5, glow: 0.35 });
  },
  coral: (k) => {
    k.tube([[0, 0, 0], [0.02, 0.25, 0], [0.12, 0.5, 0.03]], (t) => 0.05 * (1 - t * 0.5), { c: '#e0714f', n: 5 });
    k.tube([[0.01, 0.2, 0], [-0.12, 0.42, 0.05]], (t) => 0.04 * (1 - t * 0.4), { c: '#ef8f62', n: 5 });
    k.ball(0.12, { c: '#c2527a', x: 0.12, z: -0.1, n: 6, squash: 0.7 });
  },
  rock: (k) => {
    k.rock(0.3, { c: '#7d766c', seed: 3 });
  },
  boulder: (k) => {
    k.rock(0.42, { c: '#6b655c', seed: 8, squash: 1.1 });
  },
} satisfies Record<string, Make>;

export type FloraKind = keyof typeof SHAPES;

/** How much each kind bends in the wind and lets light through. */
export const FLORA_FEEL: Partial<Record<FloraKind, { sway?: number; thin?: number; glow?: number; leaf?: number }>> = {
  broad: { leaf: 1 },
  golden: { leaf: 1, thin: 0.9 },
  maple: { leaf: 1, thin: 0.9 },
  sakura: { leaf: 1, thin: 0.9 },
  birch: { leaf: 1, thin: 0.9 },
  autumnbirch: { leaf: 1, thin: 0.9 },
  olive: { leaf: 1 },
  jungle: { leaf: 1 },
  bush: { leaf: 1 },
  pine: { leaf: 0.7 },
  spruce: { leaf: 0.7 },
  snowpine: { leaf: 0.5 },
  cypress: { leaf: 0.6 },
  rock: { sway: 0, thin: 0 },
  boulder: { sway: 0, thin: 0 },
  crystal: { sway: 0, thin: 0.4, glow: 1.6 },
  coral: { sway: 0.3 },
  kelp: { sway: 1.6, thin: 0.8 },
  bamboo: { sway: 1.2, thin: 0.9 },
  dead: { sway: 0.2 },
  cactus: { sway: 0 },
};

const cache = new Map<string, BufferGeometry>();

export function floraGeometry(kind: FloraKind): BufferGeometry {
  let g = cache.get(kind);
  if (!g) {
    const k = new Kit();
    SHAPES[kind](k);
    g = k.build();
    cache.set(kind, g);
  }
  return g;
}
