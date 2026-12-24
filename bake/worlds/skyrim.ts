import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Skyrim: ring of mountains, open sea only in the north, one giant peak in the middle. */
export default defineBake({
  main: {
    seed: 201,
    sculpt(t) {
      // gentle ground first, higher towards the southern border
      t.set((x, z) => 1.1 + 0.9 * smooth(-30, 40, z) + 0.5 * t.blob(x, z, 16));
      t.hills({ h: 1.5, scale: 9 });

      // border ranges
      t.range([[-47, -30], [-46, -12], [-47, 8], [-42, 26], [-30, 38]], { h: 8.5, w: 11 });
      t.range([[-34, 44], [-16, 41], [2, 45], [20, 40], [40, 45]], { h: 7.2, w: 11 });
      t.range([[47, -26], [45, -8], [48, 10], [46, 30], [44, 44]], { h: 8, w: 9 });
      t.range([[-46, -44], [-36, -42], [-28, -36]], { h: 6.5, w: 7 });
      // inner ranges
      t.range([[-8, -19], [2, -16], [13, -20], [22, -18]], { h: 7, w: 8 });
      t.range([[-30, 12], [-24, 6], [-20, 12]], { h: 4.5, w: 7 });
      t.range([[14, 18], [22, 20], [26, 14]], { h: 5, w: 8 });
      // the Reach: crags and gorges
      t.hills({ h: 5.2, scale: 9, ridged: true, area: (x, z) => smooth(-20, -31, x) * smooth(-22, -12, z) * smooth(24, 12, z) });
      // Throat of the World
      t.peak(13, 10, { h: 17.5, r: 13, sharp: 1.4, rough: 0.6, spurs: 2 });

      // coast in the north with fjords and ice floes, torn edges elsewhere
      t.island([[-56, -39], [-44, -45], [-30, -43], [-23, -39], [-19, -32], [-9, -34], [-2, -37], [8, -35], [18, -40], [28, -37], [35, -30], [41, -31], [47, -24], [60, -22], [60, 60], [-60, 60]], { rough: 3.4, shore: 2.6, base: 0.4, scale: 8 });
      t.cut([[-46.5, -49], [46.5, -49], [47.5, 47], [-47, 47.5]], { rough: 1.6, scale: 7 });

      // building grounds
      t.flatten(0, 0, 3.3, { h: 3.1, edge: 2.2 });
      t.flatten(0.7, -1, 1.5, { h: 4.3, edge: 1 });
      t.flatten(28, -14, 2.6, { h: 1.3, edge: 1.6 });
      t.flatten(37, 25.4, 3.7, { h: 1.2, edge: 1.6 });
      t.flatten(-16, 21, 3, { edge: 1.6 });
      t.flatten(0.6, 14, 2.5, { edge: 1.4 });
      t.flatten(3, 20, 1.4, { edge: 1 });
      t.flatten(4, -31, 2.6, { h: 0.8, edge: 1.5 });
      t.flatten(26, -32, 2, { h: 1.6, edge: 1.4 });
      t.flatten(-39.5, -2, 2.4, { h: 4.4, edge: 1.4 });

      t.flatten(8.4, 8.4, 1.5, { edge: 1 });
      t.erode({ amount: 230, strength: 0.5, area: (x, z) => 1 - 0.9 * smooth(5, 2.5, Math.hypot(x, z)) });

      // water
      t.lake([[-19, 14], [-13, 12.4], [-6, 14.4], [-7, 17.2], [-14, 17.4]], { rough: 1.2 });
      t.river([[-6.5, 14.8], [-2, 12.4], [2.6, 9.6], [6.4, 4.4], [7.2, -2], [11, -6.5], [18, -8], [23.5, -10.5], [30.5, -11.5], [35, -17], [38, -25], [40, -32]], { w: 1.05, start: 0.5 });
      t.river([[-31, 18], [-34, 8], [-36.6, 0], [-33, -8], [-28.5, -17], [-24, -26], [-20.5, -31], [-17.6, -36]], { w: 0.95, start: 0.4 });
      t.lake([[31, 27], [35, 29.2], [40, 29.6], [42, 32.6], [36, 34], [31, 31.6]], { rough: 0.9 });
      t.slump(2.4, 4);

      // --- paint
      const north = (x: number, z: number) => smooth(-6, -17, z + t.blob(x, z, 13) * 5 - smooth(10, 34, x) * 9);
      const autumn = (x: number, z: number) => smooth(17, 27, x + t.blob(x, z, 9) * 4) * smooth(9, 17, z);
      const spring = (x: number, z: number) => smooth(13, 5, Math.hypot(x - 31, z - 2.5) + t.blob(x, z, 5) * 2.5);
      const reach = (x: number, z: number) => smooth(-21, -30, x + t.blob(x, z, 8) * 4) * smooth(-24, -14, z);
      t.layer('grass', undefined, { colors: ['#4b4a2a', '#77693a', '#9c8450', '#b89c66'] });
      t.layer('grass', (p) => smooth(6, 14, p.z + t.blob(p.x, p.z, 8) * 4), { colors: ['#2c3a22', '#475130', '#66683d', '#857d4e'] });
      t.layer('grass', (p) => autumn(p.x, p.z), { colors: ['#5a4320', '#8d6526', '#b5852f', '#cfa54b'] });
      t.layer('dirt', (p) => spring(p.x, p.z), { colors: ['#6d5a3e', '#9a8157', '#bda475', '#d9c69c'] });
      t.layer('swamp', (p) => smooth(8, 3, Math.hypot(p.x + 15, p.z + 27) + t.blob(p.x, p.z, 6) * 3), { colors: ['#2a2f28', '#434a3b', '#666a55', '#8c8f7a'] });
      t.layer('rock', (p) => reach(p.x, p.z) * 0.6 * smooth(0.25, 0.7, p.slope), { colors: ['#4a4238', '#6f6350', '#95866b', '#b5a585'] });
      t.layer('snow', (p) => north(p.x, p.z) * smooth(1.5, 0.8, p.slope));
      t.layer('snow', (p) => smooth(5.2, 7.4, p.h + t.blob(p.x, p.z, 6) * 1.3 + p.curve * 0.8) * smooth(1.8, 1.0, p.slope));
      t.layer('forest', (p) => smooth(4, 14, p.z + t.blob(p.x, p.z, 7) * 5) * (1 - autumn(p.x, p.z)) * smooth(6.4, 4.6, p.h) * smooth(1.1, 0.7, p.slope) * smooth(0.2, 0.8, p.shore) * smooth(-0.35, 0.15, t.blob(p.x, p.z, 7, 3, 3)), { colors: ['#121d14', '#20301d', '#344527', '#4c5a33'], plant: 'pine' });
      t.layer('forest', (p) => north(p.x, p.z) * smooth(5, 3.4, p.h) * smooth(1.0, 0.6, p.slope) * smooth(0.3, 1.2, p.shore) * smooth(0.0, 0.32, t.blob(p.x, p.z, 8, 3, 6)), { colors: ['#3a4a4a', '#6d7f82', '#a3b2b6', '#d8e2e5'], plant: 'snowpine' });
      t.layer('forest', (p) => autumn(p.x, p.z) * smooth(6, 4.4, p.h) * smooth(1.1, 0.7, p.slope) * smooth(0.2, 0.9, p.shore) * smooth(-0.3, 0.12, t.blob(p.x, p.z, 6, 3, 9)), { colors: ['#5d3a12', '#9a6017', '#c98a26', '#e6b64a'], plant: 'birch' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), { colors: ['#2f3032', '#4d4e4f', '#74736f', '#a09c93'] });
      t.layer('sand', (p) => smooth(0.6, 0.15, p.shore) * smooth(0.6, 0.2, p.slope) * smooth(0.7, 0.2, p.h), { colors: ['#6d6a62', '#8d8a80', '#b1ada0', '#cfcabd'] });
      // paved ground and tracks between the holds
      t.layer('paving', (p) => smooth(3.4, 2.8, Math.hypot(p.x, p.z)) * 0.8, { colors: ['#4a453c', '#6b6353', '#8b826d', '#a79d86'] });
      const road = { w: 0.34, color: '#8b7a5c', alpha: 0.75 };
      t.road([[3, 20], [0.8, 14.4], [1.2, 9], [2.2, 3]], road);
      t.road([[-2, 1], [-12, -3], [-22, -8], [-28, -14], [-23, -30], [-21, -36]], road);
      t.road([[-22, -8], [-31, -4], [-38, -2]], road);
      t.road([[3, -2], [9, -8], [18, -10], [26, -13]], road);
      t.road([[28, -11], [30, 0], [33, 12], [36, 23]], road);
      t.road([[3, 20], [-8, 21], [-15, 21]], road);
      t.road([[-10, -4], [-6, -16], [-2, -26], [3, -31]], road);
      t.road([[28, -16], [30, -25], [27, -31]], road);
      t.clear((x, z) => clamp(smooth(3.4, 5, Math.hypot(x, z)) * smooth(2.4, 3.6, Math.hypot(x - 28, z + 14)) * smooth(2.8, 4, Math.hypot(x - 37, z - 25.4)) * smooth(2, 3, Math.hypot(x + 16, z - 21)) * smooth(2.4, 3.4, Math.hypot(x - 0.6, z - 14))));
    },
  },
});
