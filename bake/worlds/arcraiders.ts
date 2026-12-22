import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * Ockersenke: eine eigene Ruinenlandschaft für den ARC-Raiders-Platz im Atlas, keine Nachbildung der Spielkarten.
 * Ein hoher, herausgeschnittener Block im Sand: unten an der Südwand liegt die Stadt unter Tage.
 */
export default defineBake({
  main: {
    seed: 377,
    sculpt(t) {
      const G = 9.5;
      t.set((x, z) => G + 0.35 * t.blob(x, z, 17));
      t.hills({ h: 0.5, scale: 8 });
      // mountains in the north-west
      t.range([[-44, -22], [-34, -34], [-20, -36], [-8, -42]], { h: 8, w: 11 });
      t.peak(-31, -30, { h: 7.5, r: 10, sharp: 1.4, rough: 0.6 });
      // wind gorge in the east
      t.canyon([[40, -44], [30, -28], [33, -12], [27, 2], [34, 14], [46, 20]], { w: 6, depth: 4.5 });
      t.plateau([[36, -30], [46, -28], [46, -4], [38, -6]], { h: G + 3, edge: 0.7, rough: 2 });
      // dunes swallow the west and the old town
      t.dunes({ h: 1.3, scale: 7, dir: -20, area: (x, z) => smooth(-12, -22, x) * smooth(-14, -4, z) * smooth(34, 24, z) });
      t.dunes({ h: 0.55, scale: 4.5, dir: 35, area: (x, z) => smooth(20, 12, Math.hypot(x, z - 4)) });
      // grounds for buildings
      t.flatten(0, 3, 9, { h: G, edge: 4 });
      t.flatten(2, -28, 8, { h: G + 0.3, edge: 3 });
      t.flatten(-31, -30, 2.4, { edge: 1.5 });
      t.flatten(19, 25, 7, { h: G - 0.2, edge: 3 });
      t.flatten(-30, 20, 6, { h: G - 0.4, edge: 3 });
      t.flatten(-3, 34, 6, { h: G, edge: 3 });

      t.cut([[-46, -44], [-14, -47], [14, -44], [44, -46], [47, -18], [44, 10], [47, 36], [30, 41], [-28, 41], [-46, 37], [-43, 8], [-47, -16]], { rough: 0.7, scale: 6 });
      t.erode({ amount: 150, strength: 0.35, area: (x, z) => 1 - smooth(14, 9, Math.hypot(x, z - 3)) });
      // oasis pond
      t.lake([[21, 29], [26, 28], [28, 33], [23, 35]], { rough: 1.2 });
      t.slump(2.6, 3);

      // --- paint
      const b = (x: number, z: number, s = 9) => t.blob(x, z, s) * 3.5;
      t.layer('sand', undefined, { colors: ['#9a7247', '#b98f5c', '#d0aa74', '#e2c290'] });
      t.layer('dirt', (p) => smooth(0.05, 0.3, t.blob(p.x, p.z, 8, 4, 4)) * 0.7, { colors: ['#6e5539', '#8b6f4b', '#a68a60', '#bba174'] });
      t.layer('grass', (p) => smooth(-20, -28, p.z + b(p.x, p.z)) * smooth(0.15, 0.35, t.blob(p.x, p.z, 6, 3, 8) + 0.15), { colors: ['#565a36', '#727044', '#8e8752', '#a89e66'] });
      t.layer('grass', (p) => smooth(13, 8, Math.hypot(p.x - 21, p.z - 27) + b(p.x, p.z, 5)), { colors: ['#31482a', '#4b6434', '#6b803e', '#93a052'] });
      t.layer('forest', (p) => smooth(11, 7, Math.hypot(p.x - 24, p.z - 31) + b(p.x, p.z, 4)) * smooth(0.5, 1.2, p.shore) * smooth(0.0, 0.3, t.blob(p.x, p.z, 4, 3, 3)), { colors: ['#1e2e1c', '#31472a', '#4a6236', '#6b8044'], plant: 'oasis' });
      t.layer('forest', (p) => smooth(-24, -32, p.z + b(p.x, p.z)) * smooth(1.0, 0.6, p.slope) * smooth(0.1, 0.34, t.blob(p.x, p.z, 7, 3, 5)), { colors: ['#27311f', '#3b472a', '#565f36', '#767a47'], plant: 'scrub' });
      t.layer('rock', (p) => smooth(0.85, 1.4, p.slope), { colors: ['#553a2e', '#7b533c', '#a06f4c', '#c29266'] });
      t.layer('rock', (p) => smooth(14, 17, p.h + b(p.x, p.z) * 0.3), { colors: ['#6b5a50', '#8d7a6c', '#b09e8c', '#d2c3ae'] });
      // old paving and cracked streets of the town
      t.layer('paving', (p) => smooth(13, 9, Math.hypot(p.x, p.z - 3) + b(p.x, p.z, 4)) * smooth(-0.1, 0.25, t.blob(p.x, p.z, 4, 3, 2) + 0.1) * 0.85, { colors: ['#5e564b', '#7b7162', '#968a77', '#ad9f88'] });
      const road = { w: 0.7, color: '#6a6056', alpha: 0.85, wiggle: 0.15 };
      t.road([[-30, 20], [-14, 8], [0, 5], [14, -6], [22, -18]], road);
      t.road([[2, -28], [0, -14], [0, 5], [-3, 20], [-3, 34]], road);
      t.road([[0, 5], [10, 16], [19, 25]], road);
      t.clear((x, z) => clamp(smooth(8, 11, Math.hypot(x, z - 3))));
    },
  },
});
