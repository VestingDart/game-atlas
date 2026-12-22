import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Three pieces of rock in space: the big rust-and-straw frontier world, a desert shard and a slab of endless city. */
export default defineBake({
  main: {
    seed: 4101,
    sculpt(t) {
      t.set((x, z) => 2.4 + 0.8 * t.blob(x, z, 15) + 1.1 * smooth(14, -22, z));
      t.hills({ h: 1.1, scale: 8 });

      // red tablelands framing the meadows
      t.plateau([[-33, -10], [-28, -5], [-22, -6], [-23, 1], [-31, 4], [-36, -1]], { h: 6.6, edge: 0.8, rough: 2.4 });
      t.plateau([[22, -22], [31, -18], [36, -8], [30, -3], [26, -13], [19, -16]], { h: 8.2, edge: 0.8, rough: 2.4 });
      t.plateau([[-14, -26], [2, -27], [13, -23], [8, -20], [-3, -23], [-12, -20]], { h: 7.4, edge: 0.9, rough: 2 });
      t.plateau([[29, 8], [36, 10], [35, 22], [28, 20]], { h: 6, edge: 0.8, rough: 2 });
      t.plateau([[-35, 16], [-28, 14], [-25, 21], [-30, 27], [-36, 25]], { h: 5.4, edge: 0.8, rough: 2 });
      t.pillars({ area: (x, z) => smooth(10, 15, x) * smooth(12, 18, z) * smooth(34, 28, x), spacing: 4.6, r: [0.7, 1.4], h: [2, 5.5], chance: 0.55 });
      t.pillars({ area: (x, z) => smooth(-18, -24, x) * smooth(4, 8, z) * smooth(16, 12, z), spacing: 4, r: [0.6, 1.2], h: [2, 4.5], chance: 0.6 });

      // canyons
      t.canyon([[-37, 9], [-27, 9], [-19, 14], [-14, 23], [-16, 36]], { w: 4.2, depth: 2.4 });
      t.canyon([[9, 36], [8, 27], [13, 19], [23, 12], [25, 2], [38, 1]], { w: 3.8, depth: 2.2 });
      t.canyon([[-19, 14], [-13, 4], [-16, -7], [-9, -14]], { w: 2.6, depth: 1.6 });
      t.terrace({ step: 1.5, sharp: 0.75, area: (x, z) => smooth(3.6, 4.6, t.h(x, z)) });

      t.flatten(0, 10, 5.4, { h: 3.1, edge: 2.5 });
      t.flatten(-1, -15, 7, { h: 3.4, edge: 3 });
      t.flatten(-23, -18, 4.2, { h: 4, edge: 2 });
      t.flatten(8, -5, 2.5, { h: 3, edge: 2 });

      t.cut([[-38, -6], [-33, -20], [-20, -28], [-4, -30], [12, -27], [28, -26], [37, -13], [39, 4], [36, 20], [27, 31], [12, 36], [-5, 33], [-20, 36], [-33, 29], [-39, 14]], { rough: 2.6, scale: 5, smoothPath: false });

      t.erode({ amount: 190, strength: 0.34, area: (x, z) => smooth(5, 8, Math.hypot(x, z - 10)) });

      // the dam: reservoir behind, river below
      t.flatten(21, -11, 4.6, { h: 2.2, edge: 2 });
      t.lake([[18, -15], [23.5, -17], [26, -13], [23, -10.6], [18.5, -11]], { level: 3.2, rough: 0.8, shore: 2 });
      t.river([[20.5, -9.5], [17, -5], [13, -1], [11, 5], [13, 11], [12, 18], [9, 25], [8.5, 36]], { w: 1.4, start: 0.8 });
      t.lake([[-28, -13], [-23, -10], [-18, -12], [-22, -14.5]], { rough: 0.8, shore: 2 });
      t.slump(2.6, 4);

      // --- paint
      const forest = (x: number, z: number) => smooth(17, 11, Math.hypot(x + 24, (z + 17) * 1.15) + t.blob(x, z, 6) * 4);
      const tar = (x: number, z: number) => smooth(8.5, 6, Math.hypot(x - 21, z - 23) + t.blob(x, z, 4) * 3);
      t.layer('dirt', undefined, { colors: ['#6e3524', '#96492c', '#b86438', '#cf8450'] });
      t.layer('grass', (p) => smooth(0.75, 0.35, p.slope) * smooth(-0.35, 0.05, t.blob(p.x, p.z, 9, 4, 2)) * smooth(5.4, 4.4, p.h), { colors: ['#76581f', '#a9822f', '#cfa944', '#e6c96a'] });
      t.layer('grass', (p) => forest(p.x, p.z) * smooth(1, 0.6, p.slope), { colors: ['#1f4038', '#2f5c4b', '#4c7d5c', '#78a06c'] });
      t.layer('forest', (p) => forest(p.x, p.z) * smooth(0.95, 0.6, p.slope) * smooth(0.3, 1.2, p.shore) * smooth(-0.3, 0.1, t.blob(p.x, p.z, 5, 3, 3)), { colors: ['#12332f', '#1f4c40', '#316650', '#4f8462'], plant: 'wood' });
      t.layer('grass', (p) => smooth(0.8, 0.4, p.slope) * smooth(1.6, 0.5, p.shore), { colors: ['#4a5a2a', '#6d7d35', '#93a047', '#b9bd60'], plant: 'green' });
      t.layer('rock', (p) => smooth(0.8, 1.25, p.slope), { colors: ['#4c1f18', '#7c3522', '#a84e2d', '#c97446'] });
      t.layer('sand', (p) => smooth(5.6, 6.4, p.h) * smooth(0.8, 0.4, p.slope), { colors: ['#8f4a2c', '#b56a3d', '#d08c55', '#e3ab74'] });
      t.layer('flat', (p) => tar(p.x, p.z) * smooth(0.9, 0.5, p.slope), { colors: ['#14100f', '#1d1716', '#2a211d', '#3a2d26'] });
      t.layer('paving', (p) => smooth(4.6, 3.8, Math.hypot(p.x, p.z - 10) + t.blob(p.x, p.z, 3)), { colors: ['#7a5a3c', '#97714b', '#b28b5e', '#c8a477'] });
      const road = { w: 0.45, color: '#d8ab74', alpha: 0.85 };
      t.road([[0, 10], [-7, 4], [-12, -6], [-18, -14], [-23, -18]], road);
      t.road([[0, 10], [4, 2], [8, -5], [17, -9]], road);
      t.road([[0, 10], [-9, 15], [-17, 22], [-27, 22]], road);
      t.road([[0, 10], [4, 17], [8, 23], [19, 24]], road);
      t.road([[0, 7], [-2, -2], [-1, -10]], road);
      t.clear((x, z) => clamp(smooth(5, 7, Math.hypot(x, z - 10)) * smooth(6, 9, Math.hypot(x + 1, z + 15)) * smooth(3, 5, Math.hypot(x + 23, z + 18))));
    },
  },

  jedha: {
    seed: 4102,
    n: 512,
    out: { g: 161, tex: 512 },
    sculpt(t) {
      t.set((x, z) => 2 + 0.5 * t.blob(x, z, 12));
      t.dunes({ h: 0.9, scale: 4.5, dir: 30 });
      t.pillars({ area: (x, z) => smooth(4.5, 7, Math.hypot(x, z)), spacing: 4.4, r: [0.7, 1.7], h: [3, 9], chance: 0.62 });
      t.flatten(0, 0, 4, { h: 3, edge: 2 });
      t.cut([[-13, -4], [-8, -12], [3, -13], [12, -7], [13, 4], [6, 12], [-4, 13], [-12, 7]], { rough: 2, scale: 4 });
      t.slump(3.4, 3);
      t.layer('sand', undefined, { colors: ['#8a6a58', '#b08a70', '#cfac8b', '#e6cba6'] });
      t.layer('rock', (p) => smooth(0.8, 1.3, p.slope), { colors: ['#4d3a3c', '#735656', '#9b776a', '#bd9a84'] });
      t.layer('paving', (p) => smooth(3.8, 3, Math.hypot(p.x, p.z)), { colors: ['#6e5a50', '#8d766a', '#a99282', '#c2ad9a'] });
    },
  },

  coruscant: {
    seed: 4103,
    n: 512,
    out: { g: 161, tex: 512 },
    sculpt(t) {
      t.set(() => 1);
      t.cut([[-6, -14], [7, -14], [14, -6], [14, 7], [6, 14], [-7, 13], [-14, 5], [-13, -7]], { rough: 0.2, scale: 3 });
      t.layer('city', undefined, { colors: ['#10131c', '#1c2130', '#2b3244', '#48506a'], glow: 0.55, scale: 0.8 });
      const road = { w: 0.55, color: '#e8a35a', alpha: 0.9, wiggle: 0 };
      t.road([[-14, -2], [14, 1]], road);
      t.road([[-3, -14], [1, 14]], road);
      t.road([[-10, -10], [10, 10]], { w: 0.35, color: '#5fc9c0', alpha: 0.8, wiggle: 0 });
    },
  },
});
