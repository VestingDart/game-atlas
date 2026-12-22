import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * The hand of the map, not its outline: grass fields in the south-west where the works stand, rocky desert and red
 * jungle in the west, spires in the north-west, green hills with titan trees in the north, dunes in the north-east,
 * a lake in the middle, swamp in the south-east and the blue crater in the south.
 */
export default defineBake({
  main: {
    seed: 927,
    sculpt(t) {
      t.set((x, z) => 2.1 + 0.3 * t.blob(x, z, 18));
      t.hills({ h: 0.45, scale: 9 });
      // basalt steps in the north-west
      t.plateau([[-42, -34], [-24, -36], [-17, -26], [-23, -17], [-36, -15], [-44, -22]], { h: 4.6, edge: 0.6, rough: 2.6 });
      t.plateau([[-39, -31], [-28, -32], [-25, -25], [-31, -20], [-39, -23]], { h: 6.8, edge: 0.5, rough: 2 });
      t.plateau([[-37, -29], [-31, -29], [-30, -25], [-36, -24]], { h: 9, edge: 0.5, rough: 1.4 });
      // hills of the violet wood
      t.hills({ h: 3.2, scale: 7, area: (x, z) => smooth(-14, -22, z) * smooth(-20, -10, x) * smooth(22, 12, x) });
      t.range([[-44, -6], [-40, 4], [-42, 16]], { h: 4.6, w: 6 });
      t.range([[-14, -12], [-2, -15], [10, -12], [20, -14]], { h: 3.6, w: 5 });
      // dunes in the north-east, low swamp in the south-east
      t.dunes({ h: 2.4, scale: 7, dir: 25, area: (x, z) => smooth(18, 26, x) * smooth(-9, -16, z) });
      t.set((x, z, h) => h - 0.9 * smooth(17, 23, x) * smooth(15, 21, z));

      t.island(
        [[-44, -37], [-28, -44], [-12, -39], [6, -43], [20, -36], [34, -45], [46, -32], [43, -16], [47, -8], [36, -4], [22, -6], [11, 0], [8, 9], [13, 17], [24, 17], [34, 13], [46, 19], [44, 32], [47, 42], [33, 45], [20, 38], [6, 45], [-10, 40], [-24, 46], [-40, 39], [-44, 26], [-48, 12], [-42, -2], [-47, -18]],
        { rough: 2.6, shore: 0.9, base: 0.5, scale: 7, depth: 4.5 },
      );
      // skerries in the bay and off the northern coast
      t.pillars({ area: (x, z) => smooth(9, 3.5, Math.hypot(x - 33, z - 5)), spacing: 4.4, r: [0.7, 1.4], h: [5, 8.5], chance: 0.5, seed: 8 });

      // works plain
      t.level([[-36, 9], [-20, 3], [-2, 6], [4, 17], [2, 32], [-12, 36], [-30, 33], [-37, 22]], 2.3, 1.6);
      t.flatten(31, -28, 7, { h: 2.0, edge: 2 });
      t.flatten(-33, -5, 4, { edge: 1.5 });

      t.erode({ amount: 130, strength: 0.3, area: (x, z) => 1 - 0.95 * smooth(24, 18, Math.hypot(x + 17, z - 20)) });
      t.lake([[-10, -8], [-2, -9], [2, -4], [-5, -1], [-11, -3]], { rough: 1.4 });
      t.crater(10, 34, { r: 8.6, depth: 1.5, rim: 1.7, flat: 0.6 });
      for (const pool of [[[25, 23], [32, 20], [37, 25], [31, 29], [25, 28]], [[33, 32], [41, 28], [43, 36], [36, 39]], [[22, 32], [28, 32], [31, 38], [25, 40], [20, 37]]] as [number, number][][]) t.lake(pool, { rough: 1.3 });
      t.river([[-1, -4], [4, -1], [10, 4], [16, 6]], { w: 1.1, start: 0.7 });
      t.river([[-30, -22], [-24, -12], [-17, -8], [-10, -5]], { w: 0.7, start: 0.4 });
      t.slump(3, 2);

      // --- paint
      const b = (x: number, z: number, s = 9) => t.blob(x, z, s) * 3.5;
      const basalt = (x: number, z: number) => smooth(-15, -21, x + b(x, z)) * smooth(-10, -16, z + b(x, z, 7));
      const wood = (x: number, z: number) => smooth(-11, -18, z + b(x, z, 11)) * smooth(-21, -13, x + b(x, z)) * smooth(22, 16, x + b(x, z));
      const dune = (x: number, z: number) => smooth(17, 24, x + b(x, z, 8)) * smooth(-9, -16, z + b(x, z, 6));
      const swamp = (x: number, z: number) => smooth(15, 21, x + b(x, z, 6)) * smooth(13, 19, z + b(x, z, 5));
      const pit = (x: number, z: number) => smooth(11, 8, Math.hypot(x - 10, z - 34) + b(x, z, 6) * 0.6);
      const red = (x: number, z: number) => smooth(13, 8, Math.hypot((x + 41) * 1.2, (z - 5) * 0.8) + b(x, z, 6));

      t.layer('grass', undefined, { colors: ['#33503f', '#4e6e4c', '#74895a', '#a3a86c'] });
      t.layer('dirt', (p) => smooth(-6, -16, p.x + b(p.x, p.z)) * smooth(10, 2, p.z + b(p.x, p.z, 7)) * smooth(-20, -12, p.z), { colors: ['#5e3626', '#8a4f31', '#ac6c42', '#c9905f'] });
      t.layer('grass', (p) => wood(p.x, p.z), { colors: ['#2a4a38', '#3f6b48', '#628c56', '#93b06a'] });
      t.layer('forest', (p) => wood(p.x, p.z) * smooth(1.3, 0.8, p.slope) * smooth(0.4, 1.2, p.shore) * smooth(-0.3, 0.15, t.blob(p.x, p.z, 7, 3, 3)), { colors: ['#15302a', '#234c3a', '#3a6c48', '#6a9656'], plant: 'north' });
      t.layer('rock', (p) => basalt(p.x, p.z), { colors: ['#232830', '#363d48', '#4f5763', '#6e7681'] });
      t.layer('sand', (p) => dune(p.x, p.z), { colors: ['#9c6a3e', '#c0915a', '#dbb478', '#efd6a2'] });
      t.layer('swamp', (p) => swamp(p.x, p.z) * smooth(0.3, 1, p.shore), { colors: ['#1d2b22', '#33442c', '#556238', '#7f8150'], plant: 'swamp' });
      t.layer('forest', (p) => pit(p.x, p.z) * smooth(0.4, 1.2, p.shore), { colors: ['#13264a', '#1f3f6a', '#34628c', '#6a96b0'], plant: 'pit' });
      t.layer('forest', (p) => red(p.x, p.z) * smooth(1.2, 0.8, p.slope) * smooth(0.4, 1.2, p.shore), { colors: ['#431c1a', '#702e22', '#a04a30', '#c97a4a'], plant: 'red' });
      t.layer('forest', (p) => smooth(26, 34, p.z) * smooth(-28, -34, p.x) * smooth(0.6, 1.4, p.shore) * smooth(0.0, 0.3, t.blob(p.x, p.z, 5, 3, 11)), { colors: ['#1c3326', '#2e5036', '#47703f', '#6b8c4c'], plant: 'grove' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), { colors: ['#2b2a2e', '#484549', '#6c6766', '#928a83'] });
      t.layer('sand', (p) => smooth(0.5, 0.12, p.shore) * smooth(0.6, 0.2, p.slope) * smooth(0.7, 0.2, p.h), { colors: ['#6f7268', '#8b8d80', '#a9a999', '#c5c3b0'] });

      const yard = (x: number, z: number) => smooth(20, 16, Math.hypot((x + 17) * 0.9, (z - 19.5) * 1.2) + b(x, z, 6) * 0.7);
      t.layer('dirt', (p) => yard(p.x, p.z) * 0.85, { colors: ['#46423b', '#625c50', '#7e7665', '#98907b'] });
      const lane = { w: 0.5, color: '#8f8570', alpha: 0.85, wiggle: 0.15 };
      t.road([[-17, 22], [-28, 8], [-33, -5]], lane);
      t.road([[-17, 24], [-2, 27], [8, 26], [16, 30], [23, 31]], lane);
      t.road([[-20, 9], [-18, -6], [-6, -12], [8, -20], [22, -24], [31, -28]], lane);
      t.clear((x, z) => clamp(1 - yard(x, z) * 1.3) * smooth(5.5, 7.5, Math.hypot(x - 31, z + 28)) * smooth(3, 4.5, Math.hypot(x + 33, z + 5)) * smooth(5.4, 7, Math.hypot(x + 2, z - 13)));
    },
  },
});
