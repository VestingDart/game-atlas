import { defineBake, smooth } from '../lib/index.ts';

const ring = (r: number, n: number, k = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + k;
    const w = 1 + 0.13 * Math.sin(i * 2.7 + k * 5) + 0.09 * Math.cos(i * 4.3 + k);
    return [Math.cos(a) * r * w, Math.sin(a) * r * w];
  });

const small = { n: 512, out: { g: 161, tex: 512 } };

/** Six torn-out pieces of different planets. `main` is the jungle world in the middle. */
export default defineBake({
  main: {
    seed: 5201,
    n: 768,
    out: { g: 257, tex: 768 },
    sculpt(t) {
      t.set((x, z) => 1.9 + 1.0 * t.blob(x, z, 9) + 0.5 * t.blob(x, z, 4, 3, 2));
      t.plateau(ring(6, 10, 0.4), { h: 3.4, edge: 1.6, rough: 2.2 });
      t.plateau([[-17, -9], [-10, -16], [-6, -12], [-11, -7]], { h: 4.6, edge: 0.8, rough: 2 });
      t.cut(ring(20, 18, 0.2), { rough: 2.2, scale: 4 });
      t.erode({ amount: 120, strength: 0.3 });
      t.lake([[-13, 4], [-9, 1], [-7, 7], [-11, 12]], { rough: 1.8, level: 1.5, shore: 2 });
      t.lake([[7, 6], [13, 3], [15, 9], [9, 12]], { rough: 1.8, level: 1.5, shore: 2 });
      t.lake([[5, -13], [11, -11], [12, -6], [7, -8]], { rough: 1.5, level: 1.6, shore: 2 });
      t.river([[9, 8], [6, 14], [2, 17], [1, 23]], { w: 1.3, start: 0.8 });
      t.layer('swamp', undefined, { colors: ['#1c2a1c', '#2e4128', '#4b5c34', '#6e7a46'] });
      t.layer('grass', (p) => smooth(-0.2, 0.2, t.blob(p.x, p.z, 6, 3, 4)), { colors: ['#1f3b20', '#31582a', '#4e7a34', '#7ca048'], plant: 'under' });
      t.layer('forest', (p) => smooth(5.5, 9, Math.hypot(p.x, p.z)) * smooth(1, 0.6, p.slope) * smooth(0.3, 1.2, p.shore), { colors: ['#0d2416', '#173a20', '#27542c', '#417236'], plant: 'jungle' });
      t.layer('dirt', (p) => smooth(5, 3.6, Math.hypot(p.x, p.z) + t.blob(p.x, p.z, 2)), { colors: ['#3a2a18', '#54391f', '#6f4d2a', '#8c653a'] });
      t.layer('rock', (p) => smooth(0.85, 1.3, p.slope), { colors: ['#22261c', '#38402c', '#56603e', '#7c8458'] });
      t.road([[0, 4], [-3, 9], [-5, 15], [-9, 16]], { w: 0.4, color: '#8a6a40' });
      t.clear((x, z) => smooth(4.5, 7, Math.hypot(x, z)) * smooth(2, 4, Math.hypot(x + 9, z - 16)));
    },
  },

  bogano: {
    seed: 5202,
    ...small,
    sculpt(t) {
      t.set((x, z) => 4.6 + 0.35 * t.blob(x, z, 6));
      t.canyon([[-14, -3], [-4, 1], [1, 7], [3, 15]], { w: 2.4, depth: 3.6, rough: 0.6 });
      t.canyon([[14, -6], [6, -3], [-1, 1], [-3, 1]], { w: 2, depth: 3.2, rough: 0.6 });
      t.canyon([[-9, -14], [-7, -5], [-12, 4]], { w: 1.8, depth: 3, rough: 0.6 });
      t.flatten(0.5, -4.5, 3.6, { h: 5, edge: 1.2 });
      t.cut(ring(12, 13, 1.1), { rough: 1.8, scale: 3 });
      t.layer('grass', undefined, { colors: ['#4d6a26', '#739233', '#9cb845', '#c4d266'] });
      t.layer('grass', (p) => smooth(-0.1, 0.25, t.blob(p.x, p.z, 4)), { colors: ['#3d5a2a', '#587a32', '#7d9c3e', '#a8bc55'], plant: 'tuft' });
      t.layer('rock', (p) => smooth(0.8, 1.3, p.slope), { colors: ['#4a3b2c', '#6e5a40', '#937a55', '#b89e73'] });
    },
  },

  zeffo: {
    seed: 5203,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2.4 + 0.5 * t.blob(x, z, 7));
      t.range([[-12, -2], [-6, -8], [2, -8], [11, -4]], { h: 7, w: 7 });
      t.peak(-6, -6, { h: 4.5, r: 6, sharp: 1.4 });
      t.canyon([[13, 4], [5, 3], [1, 7], [-2, 14]], { w: 2.4, depth: 1.8 });
      t.flatten(0, -1.5, 3, { h: 2.8, edge: 1.4 });
      t.flatten(6, -0.5, 2.4, { h: 2.6, edge: 1 });
      t.cut(ring(12.5, 13, 2.2), { rough: 1.8, scale: 3 });
      t.erode({ amount: 110, strength: 0.45 });
      t.layer('grass', undefined, { colors: ['#4a5446', '#66705a', '#86906f', '#a6ae8a'] });
      t.layer('rock', (p) => smooth(0.65, 1.1, p.slope), { colors: ['#343c40', '#525d61', '#77838a', '#9eaab0'] });
      t.layer('snow', (p) => smooth(7.4, 8.8, p.h) * smooth(1.6, 1, p.slope));
      t.layer('paving', (p) => smooth(3, 2.4, Math.hypot(p.x, p.z + 1.5)), { colors: ['#4e5250', '#686c68', '#848880', '#a0a298'] });
    },
  },

  dathomir: {
    seed: 5204,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2.6 + 0.6 * t.blob(x, z, 6));
      t.pillars({ area: (x, z) => smooth(5.5, 8, Math.hypot(x, z - 2)), spacing: 3.8, r: [0.6, 1.5], h: [2.5, 7], chance: 0.6 });
      t.canyon([[-14, 1], [-6, -4], [3, -5], [13, -2]], { w: 2.2, depth: 2, rough: 0.7 });
      t.flatten(0, 3, 4, { h: 2.6, edge: 1.4 });
      t.cut(ring(12, 13, 3.3), { rough: 2, scale: 3 });
      t.slump(3.2, 3);
      t.layer('dirt', undefined, { colors: ['#3d1210', '#641c16', '#8c2a1c', '#b04026'] });
      t.layer('rock', (p) => smooth(0.75, 1.25, p.slope), { colors: ['#24090c', '#471014', '#72191a', '#9c2c22'] });
      t.layer('sand', (p) => smooth(4.2, 3, Math.hypot(p.x, p.z - 3) + t.blob(p.x, p.z, 3)), { colors: ['#6a2c22', '#8c3e2c', '#a9523a', '#c46c4c'] });
    },
  },

  ilum: {
    seed: 5205,
    ...small,
    sculpt(t) {
      t.set((x, z) => 2.4 + 0.6 * t.blob(x, z, 7));
      t.peak(-4, -5, { h: 6.5, r: 7, sharp: 1.5 });
      t.peak(6, -3, { h: 4.5, r: 6, sharp: 1.5 });
      t.flatten(0, 3, 3.6, { h: 2.4, edge: 1.4 });
      t.cut(ring(11.5, 11, 0.7), { rough: 1.8, scale: 3 });
      t.erode({ amount: 90, strength: 0.4 });
      t.layer('snow', undefined);
      t.layer('ice', (p) => smooth(0.7, 1.1, p.slope));
      t.layer('ice', (p) => smooth(3.6, 2.6, Math.hypot(p.x, p.z - 3) + t.blob(p.x, p.z, 2)));
    },
  },

  bracca: {
    seed: 5206,
    ...small,
    sculpt(t) {
      t.set((x, z) => 1.8 + 0.5 * t.blob(x, z, 4));
      t.hills({ h: 1.6, scale: 3.5, ridged: true, area: (x, z) => smooth(4, 8, Math.hypot(x, z)) });
      t.cut(ring(12, 12, 5.1), { rough: 1.6, scale: 2 });
      t.layer('dirt', undefined, { colors: ['#1d2124', '#30363a', '#474e50', '#646a68'] });
      t.layer('metal', (p) => smooth(-0.15, 0.2, t.blob(p.x, p.z, 4)), { colors: ['#2c3236', '#475055', '#66706f', '#8a8f88'] });
      t.layer('dirt', (p) => smooth(0.05, 0.3, t.blob(p.x, p.z, 3, 3, 5)), { colors: ['#4a2a1c', '#6e3c24', '#8e5230', '#a86c42'] });
    },
  },
});
