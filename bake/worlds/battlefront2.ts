import { defineBake, smooth } from '../lib/index.ts';

/** Six-sided tile of a tactical table. */
const hex = (r: number): [number, number][] => Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r]);
const small = { n: 512, out: { g: 161, tex: 512, far: 33 } };
const R = 11.5;
const cut = { rough: 0.15, scale: 2 };

/** Eight hexagonal theatres of war. `main` is the ice field in the middle. */
export default defineBake({
  main: {
    seed: 6101,
    n: 768,
    out: { g: 257, tex: 768, far: 65 },
    sculpt(t) {
      t.set((x, z) => 1.6 + 0.35 * t.blob(x, z, 8) + 0.12 * t.blob(x, z, 2.5, 3, 2));
      t.range([[-17, -5], [-11, -12], [-4, -13.5]], { h: 6, w: 6 });
      t.range([[4, -14], [11, -11], [17, -4]], { h: 5, w: 5.5 });
      t.flatten(0, -12, 4.5, { h: 1.7, edge: 1.5 });
      t.cut(hex(19), cut);
      t.erode({ amount: 60, strength: 0.35 });
      t.layer('snow', undefined);
      t.layer('ice', (p) => smooth(0.35, 0.6, t.blob(p.x, p.z, 5, 3, 7)) * smooth(2.4, 1.8, p.h));
      t.layer('rock', (p) => smooth(0.9, 1.35, p.slope), { colors: ['#2e3a4a', '#4a586a', '#6c7c8e', '#94a4b4'] });
    },
  },

  naboo: {
    seed: 6102,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2 + 0.25 * t.blob(x, z, 5));
      t.plateau([[-9, -10], [8, -10], [7, -1], [1, 1], [-7, 0]], { h: 4.2, edge: 0.5, rough: 0.5 });
      t.cut(hex(R), cut);
      t.lake([[-9, 3], [-2, 2.6], [3, 4], [8, 3], [8, 6], [0, 7], [-8, 6]], { rough: 0.6, level: 1.8, shore: 1 });
      t.layer('grass', undefined, { colors: ['#2f5a2e', '#48773a', '#6c9848', '#98b860'], plant: 'under' });
      t.layer('rock', (p) => smooth(0.8, 1.2, p.slope), { colors: ['#5a5048', '#7a6e60', '#9a8c78', '#bcae96'] });
      t.layer('paving', (p) => smooth(3.6, 4, p.h) * smooth(0.8, 0.5, p.slope), { colors: ['#8a7a66', '#a4927a', '#baa88c', '#ccbc9e'] });
      t.clear((x, z) => smooth(1, 2.5, z) );
    },
  },

  endor: {
    seed: 6103,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2 + 0.7 * t.blob(x, z, 6));
      t.cut(hex(R), cut);
      t.layer('forest', undefined, { colors: ['#10281a', '#1d3c22', '#30562c', '#4a7436'], plant: 'wood' });
      t.layer('dirt', (p) => smooth(5, 3.5, Math.hypot(p.x, p.z) + t.blob(p.x, p.z, 2)), { colors: ['#3a2a18', '#56401f', '#72562c', '#8c6c3a'] });
      t.clear((x, z) => smooth(3.5, 5.5, Math.hypot(x, z - 1)));
    },
  },

  tatooine: {
    seed: 6104,
    ...small,
    sculpt(t) {
      t.set((x, z) => 1.8 + 0.3 * t.blob(x, z, 6));
      t.dunes({ h: 1.6, scale: 7, dir: 30, area: (x, z) => smooth(5, 8, Math.hypot(x, z)) });
      t.flatten(0, 0, 6, { h: 1.9, edge: 2 });
      t.cut(hex(R), cut);
      t.layer('sand', undefined, { colors: ['#96683a', '#b4844a', '#cca064', '#dcb882'] });
      t.layer('dirt', (p) => smooth(5.6, 4.6, Math.hypot(p.x, p.z) + t.blob(p.x, p.z, 2)), { colors: ['#7a5a3a', '#8e6c48', '#a28058', '#b4946a'] });
    },
  },

  kamino: {
    seed: 6105,
    ...small,
    sculpt(t) {
      t.set((x, z) => 1.4 + 0.1 * t.blob(x, z, 3));
      t.cut(hex(R), cut);
      t.layer('flat', undefined, { colors: ['#0e2a3c', '#14384c', '#1c4a60', '#2a6076'] });
      t.layer('flat', (p) => smooth(0.3, 0.55, t.blob(p.x * 0.6, p.z * 2, 2.4, 4, 9)), { colors: ['#3a6c80', '#4e8496', '#6ea0ae', '#9cc4cc'] });
    },
  },

  geonosis: {
    seed: 6106,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2 + 0.4 * t.blob(x, z, 5));
      t.pillars({ area: (x, z) => smooth(5.5, 7.5, Math.hypot(x, z - 2)) * smooth(2, -2, z), spacing: 3.2, r: [0.6, 1.3], h: [2.5, 6.5], chance: 0.8 });
      t.flatten(0, 2.5, 5, { h: 2, edge: 1.2 });
      t.cut(hex(R), cut);
      t.layer('sand', undefined, { colors: ['#6e3018', '#8e4422', '#aa5a2c', '#c4743c'] });
      t.layer('rock', (p) => smooth(0.7, 1.2, p.slope), { colors: ['#431a10', '#6a2a16', '#90401e', '#b4602e'] });
    },
  },

  yavin: {
    seed: 6107,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2 + 0.7 * t.blob(x, z, 6));
      t.flatten(0, -1, 4.5, { h: 2.1, edge: 1.4 });
      t.cut(hex(R), cut);
      t.river([[-10, -4], [-6, 3], [-1, 6], [6, 5], [11, 2]], { w: 1.2, start: 0.8 });
      t.layer('forest', undefined, { colors: ['#122a1a', '#204220', '#355e28', '#557c34'], plant: 'jungle' });
      t.layer('paving', (p) => smooth(4.6, 4, Math.max(Math.abs(p.x), Math.abs(p.z + 1) * 1.15)), { colors: ['#62604c', '#7a7660', '#928c74', '#a8a286'] });
      t.clear((x, z) => smooth(4.5, 6, Math.hypot(x, z + 1)));
    },
  },

  jakku: {
    seed: 6108,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2 + 0.3 * t.blob(x, z, 5));
      t.dunes({ h: 2.2, scale: 8, dir: 120 });
      t.cut(hex(R), cut);
      t.layer('sand', undefined, { colors: ['#8a7050', '#a68a62', '#c0a478', '#d4bc92'] });
    },
  },
});
