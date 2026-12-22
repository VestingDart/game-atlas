import { defineBake, smooth, clamp, lerp, lineDist, spline } from '../lib/index.ts';

/**
 * The crater as an aquarium: the biomes lie where they lie in the game, everything else is our own miniature.
 * The whole floor lies above y = 0 so that the engine treats it as ground; the water surface is a mesh of its
 * own at y = 24 (water.ts).
 */
const WAKE = [[1, 6], [12, 0], [39, -17]] as [number, number][];
const BRINE = [[-24, 43], [-15, 33], [-4, 31], [3, 23], [12, 24], [15, 34], [13, 43]] as const;

export default defineBake({
  main: {
    seed: 4546,
    sculpt(t) {
      // terraces falling diagonally from a bright shelf in the south-west to the dark north-east
      const reef = (x: number, z: number) => Math.hypot(x + 14, (z - 9) * 1.15) + t.blob(x, z, 13) * 4.5;
      t.set((x, z) => {
        const d = reef(x, z);
        return 19.3 - 3.4 * smooth(9, 15, d) - 3.2 * smooth(22, 29, d) - 4 * smooth(36, 44, d) - 3 * smooth(48, 56, d) + t.blob(x, z, 7) * 0.9;
      });
      t.hills({ h: 1.3, scale: 5 });
      t.pillars({ area: (x, z) => smooth(12, 6, reef(x, z)) * smooth(2.5, 4.5, Math.hypot(x + 12, z - 8)), spacing: 3.4, r: [0.5, 1.1], h: [0.8, 2.3], chance: 0.45 });
      // broken rim at the back only, the front stays open
      t.range([[-43, -6], [-40, -30], [-26, -42], [-10, -43]], { h: 8, w: 9 });
      t.range([[24, -43], [40, -34], [43, -14]], { h: 7, w: 8 });
      t.range([[43, -4], [42, 16], [43, 34]], { h: 4, w: 7 });
      // the Aurora ploughed a long bed into the slope in the east
      t.valley([[1, 6], [12, 0], [39, -17]], { w: 13, depth: 0, floor: 15, flat: 0.6 });
      // mushroom shelf in the west, the cave behind it, black trench in the far corner
      t.plateau([[-42, -15], [-29, -17], [-23, -8], [-27, 1], [-42, 3]], { h: 11.5, edge: 3, rough: 2.2 });
      t.level([[-39, -13], [-30, -14], [-26, -8], [-29, -1], [-39, 0]], 11.5, 2.5);
      t.crater(-14, -15, { r: 6, depth: 7, rim: 0.9, flat: 0.45 });
      t.canyon([[-43, -25], [-34, -27], [-27, -32], [-24, -43]], { w: 7, depth: 9, rough: 1.3 });
      // brine river and ember cauldron close to the front glass
      t.valley(BRINE, { w: 6.5, depth: 0, floor: 3, flat: 0.35 });
      t.crater(29, 29, { r: 10, depth: 11, rim: 1.4, flat: 0.45 });
      // one steep island at the back breaks the surface
      t.peak(-8, -31, { h: 23, r: 15, sharp: 1.25, rough: 0.5, spurs: 2.2 });
      t.peak(1, -35, { h: 13, r: 10, sharp: 1.5, rough: 0.55 });
      t.flatten(-5, -28, 3, { h: 27.4, edge: 2.4 });
      t.sheet(6);
      t.erode({ amount: 120, strength: 0.32, area: (x, z) => smooth(2.6, 4.4, Math.hypot(x + 5, z + 28)) });
      t.set((_x, _z, h) => Math.max(1.2, h));
      t.slump(2.6, 3);

      // --- paint: every zone has its own colour, the deeper the bluer
      const zone = (x: number, z: number, cx: number, cz: number, rad: number) => smooth(rad + 2, rad - 2, Math.hypot(x - cx, z - cz) + t.blob(x, z, 6) * 3.5);
      t.layer('sand', undefined, { colors: ['#204650', '#38646a', '#587c74', '#8a9c80'] });
      t.layer('sand', (p) => smooth(16, 9, reef(p.x, p.z)), { colors: ['#b0926a', '#cdb184', '#e2cc9c', '#f0e2bc'] });
      t.layer('rock', (p) => smooth(15, 8, reef(p.x, p.z)) * smooth(0.5, 1.1, p.slope), { colors: ['#4c3f5a', '#7a5a7a', '#b07a8a', '#d8a890'] });
      // thread-weed ring
      t.layer('swamp', (p) => smooth(11, 14, reef(p.x, p.z)) * smooth(25, 21, reef(p.x, p.z)), { colors: ['#1d3a2c', '#33573c', '#587446', '#849458'], plant: 'kelp' });
      // rust meadows
      t.layer('flowers', (p) => zone(p.x, p.z, 20, 11, 14), { colors: ['#4a3b36', '#70503a', '#b0562c'], plant: 'grass' });
      t.layer('dirt', (p) => smooth(40, 47, reef(p.x, p.z)), { colors: ['#142638', '#1f3a4e', '#345564', '#4f7078'] });
      t.layer('rock', (p) => smooth(1.0, 1.7, p.slope), { colors: ['#1c2730', '#33434a', '#566360', '#848a76'] });
      t.layer('alien', (p) => zone(p.x, p.z, -33, -7, 10), { colors: ['#132f3c', '#1d5058', '#2f7672', '#58a68c'], plant: 'shroom', glow: 0 });
      t.layer('crystal', (p) => zone(p.x, p.z, -14, -15, 6), { colors: ['#241238', '#48206a', '#7b3aa0', '#b06ad0'], plant: 'jelly', glow: 0.14 });
      t.layer('dirt', (p) => smooth(9, 5, lineDist(p.x, p.z, WAKE).d + t.blob(p.x, p.z, 4) * 2), { colors: ['#1c2a30', '#34444a', '#54605e', '#7c7c70'] });
      t.layer('ash', (p) => clamp(zone(p.x, p.z, -35, -28, 9) + zone(p.x, p.z, -26, -36, 7)) * smooth(15, 10, p.h), { colors: ['#05090f', '#0d141d', '#1a222c', '#2b323a'], plant: 'thorn' });
      const line = spline(BRINE, 0.6);
      const brine = (x: number, z: number) => lineDist(x, z, line).d + t.blob(x, z, 3) * 1.1;
      t.layer('swamp', (p) => smooth(5, 3, brine(p.x, p.z)), { colors: ['#0d211c', '#16392a', '#285436', '#47703e'], plant: 'river' });
      t.layer('flat', (p) => smooth(1.8, 0.9, brine(p.x, p.z)), { colors: ['#2f7a45', '#4fae55', '#8fdc74'], glow: 0.5 });
      t.layer('ash', (p) => zone(p.x, p.z, 29, 29, 9), { colors: ['#0d0807', '#1d1210', '#33201a', '#4d3228'] });
      t.layer('lava', (p) => smooth(7.5, 4, Math.hypot(p.x - 29, p.z - 29) + t.blob(p.x, p.z, 4) * 2.5), { glow: 0.95 });
      // the island above the water
      t.layer('sand', (p) => smooth(22.4, 23.6, p.h) * smooth(26.2, 25, p.h), { colors: ['#8a7460', '#a99078', '#c6ae92', '#dcc8ac'] });
      t.layer('grass', (p) => smooth(25.2, 26.4, p.h) * smooth(1.5, 0.9, p.slope), { colors: ['#1e3a2c', '#2f5a3c', '#4a7a44', '#7a9a50'], plant: 'isle' });
      t.layer('rock', (p) => smooth(24.6, 26, p.h) * smooth(0.9, 1.5, p.slope), { colors: ['#2c2a34', '#48424e', '#6c6068', '#948688'] });
      t.layer('paving', (p) => smooth(3.2, 2.5, Math.hypot(p.x + 5, p.z + 28)), { colors: ['#1c2426', '#2e3a3c', '#465452', '#62716a'] });

      // water swallows red and light the further down you go
      t.tint((p, c) => {
        if (p.h > 23.5) return c;
        const d = smooth(21, 3, p.h) * 0.8;
        const glowing = t.E[p.i]! > 0.05 ? 0.25 : 1;
        return [lerp(c[0], 0.02, d * glowing), lerp(c[1], 0.13, d * 0.82 * glowing), lerp(c[2], 0.23, d * 0.6 * glowing)];
      });
      t.clear((x, z) => smooth(2.4, 4, Math.hypot(x + 12, z - 8)) * smooth(2.6, 4, Math.hypot(x + 5, z + 28)) * smooth(5, 8, lineDist(x, z, WAKE).d));
    },
  },
});
