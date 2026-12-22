import { defineBake, smooth, clamp, lineDist, spline } from '../lib/index.ts';

/** An original mountain valley of our own design (not a copy of any game map): a block above the clouds. */
const RIVER = [[-31, -10], [-23, -4], [-14, -1], [-9, 8], [2, 12], [12, 11], [18, 19], [21, 30], [26, 44]] as const;

export default defineBake({
  main: {
    seed: 921,
    sculpt(t) {
      t.set((x, z) => 3 + 2.2 * smooth(0, -30, z) + 0.6 * t.blob(x, z, 15));
      t.hills({ h: 1.6, scale: 8 });
      // the ring of mountains, open towards the south
      t.range([[-44, 22], [-43, 2], [-40, -18], [-33, -34], [-18, -40]], { h: 10, w: 13 });
      t.range([[18, -40], [34, -32], [42, -16], [43, 6], [40, 26]], { h: 9, w: 12 });
      t.peak(2, -33, { h: 16, r: 19, sharp: 1.35, rough: 0.55, spurs: 2 });
      t.range([[-20, -36], [-8, -36], [14, -36], [26, -34]], { h: 7, w: 9 });
      t.range([[-38, 36], [-30, 40]], { h: 5, w: 8 });
      t.range([[34, 38], [40, 32]], { h: 5, w: 8 });
      // a shelf for the waterfall
      t.plateau([[-43, -18], [-30, -17], [-29, -5], [-42, -2]], { h: 11, edge: 1, rough: 1.5 });
      // cut block with a ragged outline
      t.cut([[-40, -44], [-10, -47], [20, -45], [42, -38], [47, -10], [45, 24], [34, 42], [8, 46], [-22, 44], [-43, 30], [-47, 2], [-46, -26]], { rough: 2.2, scale: 8 });
      // building grounds
      t.flatten(-1, 3, 7.5, { h: 3.4, edge: 3 });
      t.flatten(0, -9, 5, { h: 4.4, edge: 2.5 });
      t.flatten(26, 3, 7, { h: 3.6, edge: 3 });
      t.flatten(27, -15, 3, { h: 6, edge: 2 });
      t.flatten(20, 27, 3, { h: 3.2, edge: 2 });
      t.flatten(2, -31, 2.8, { h: 19, edge: 2 });
      t.erode({ amount: 200, strength: 0.42, area: (x, z) => 1 - 0.92 * clamp(smooth(9, 6, Math.hypot(x + 1, z - 3)) + smooth(4.5, 3, Math.hypot(x - 2, z + 31))) });
      t.lake([[-30.5, -12], [-26, -11], [-25, -6], [-29, -4.5], [-32, -7]], { rough: 0.6 });
      t.river(RIVER, { w: 1.7, start: 0.7 });
      t.lake([[10, 24], [16, 25], [15, 31], [9, 30]], { rough: 0.9 });
      t.slump(2.4, 4);

      // --- paint
      const river = spline(RIVER, 0.6);
      const zone = (x: number, z: number, cx: number, cz: number, r: number) => smooth(r + 2, r - 2, Math.hypot(x - cx, z - cz) + t.blob(x, z, 6) * 3.5);
      const thorn = (x: number, z: number) => zone(x, z, -23, -22, 9);
      t.layer('grass', undefined, { colors: ['#1f3a22', '#35582a', '#567534', '#849446'] });
      t.layer('grass', (p) => zone(p.x, p.z, -1, 2, 11), { colors: ['#4a5a2a', '#6e7c36', '#97994a', '#bab464'] });
      t.layer('flowers', (p) => zone(p.x, p.z, 26, 4, 13), { colors: ['#506a2c', '#8a9a3c', '#e8d8a0'], plant: 'meadow' });
      t.layer('forest', (p) => (1 - zone(p.x, p.z, -1, 1, 12)) * (1 - zone(p.x, p.z, 26, 3, 11)) * smooth(10.5, 8, p.h) * smooth(1.2, 0.8, p.slope) * smooth(0.4, 1.4, p.shore) * smooth(-0.35, 0.05, t.blob(p.x, p.z, 7, 3, 3)), { colors: ['#0c211a', '#163626', '#285032', '#44703c'], plant: 'wood' });
      t.layer('forest', (p) => zone(p.x, p.z, -20, 24, 13) * smooth(0.4, 1.4, p.shore), { colors: ['#0a2024', '#123438', '#1f504c', '#3a7260'], plant: 'deep' });
      t.layer('dirt', (p) => thorn(p.x, p.z), { colors: ['#1c1422', '#322238', '#4c3450', '#6e4e68'], plant: 'thorn' });
      t.layer('rock', (p) => smooth(0.95, 1.45, p.slope), { colors: ['#2b3434', '#48554f', '#6e766a', '#9a9c88'] });
      t.layer('forest', (p) => smooth(9, 11, p.h) * smooth(15, 12.5, p.h) * smooth(1.3, 0.9, p.slope) * smooth(-0.15, 0.2, t.blob(p.x, p.z, 6, 3, 8)), { colors: ['#14261f', '#24403a', '#4a6a62', '#90aaa0'], plant: 'pine' });
      t.layer('snow', (p) => smooth(12.5, 15, p.h + t.blob(p.x, p.z, 6) * 1.4 + p.curve * 0.9) * smooth(1.9, 1.1, p.slope));
      t.layer('sand', (p) => smooth(0.9, 0.25, lineDist(p.x, p.z, river).d - 0.8) * smooth(0.7, 0.3, p.slope), { colors: ['#5c6450', '#7c8468', '#a2a888', '#c6c8a8'] });
      t.layer('paving', (p) => smooth(2.8, 2.2, Math.hypot(p.x, p.z - 4)) * 0.85, { colors: ['#4c4a3e', '#6c6856', '#8c866e', '#aca48a'] });
      t.layer('paving', (p) => smooth(3, 2.4, Math.hypot(p.x - 2, p.z + 31)), { colors: ['#5c6468', '#7c868a', '#a0aaae', '#c8d0d0'] });
      const road = { w: 0.5, color: '#b09c70', alpha: 0.8 };
      t.road([[-1, 4], [-3, 14], [-10, 20], [-20, 24]], road);
      t.road([[1, 4], [10, 5], [18, 1], [27, -2], [27, -14]], road);
      t.road([[10, 5], [13, 16], [20, 27]], road);
      t.road([[-2, 0], [-12, -7], [-22, -9]], road);
      t.road([[2, -10], [8, -18], [2, -23], [7, -28], [2, -30]], road);
      t.clear((x, z) => clamp(smooth(7, 10, Math.hypot(x + 1, z - 3)) * smooth(6, 9, Math.hypot(x, z + 9)) * smooth(3, 4.5, Math.hypot(x - 27, z + 15)) * smooth(3, 4.5, Math.hypot(x - 20, z - 27)) * smooth(3, 4.5, Math.hypot(x - 2, z + 31))));
    },
  },
});
