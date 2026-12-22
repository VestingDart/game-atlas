import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * The separate maps of the game set side by side on one cut block: the buried city in the middle, the dam with its
 * swamp in the east, the launch site in the north, snow mountains in the north-west, the gate in the western ridge,
 * the coast in the south-west. Below, at the southern cut face, lies the town underground.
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
      // the ridge with the Blue Gate
      t.range([[-48, -18], [-44, -6], [-48, 6]], { h: 9, w: 9 });
      // high ground in the north-east holds the reservoir; the dam stands in its gap
      t.plateau([[16, -52], [52, -52], [52, 1], [44, -1], [41.5, -7], [40, -10], [22, -10], [20.5, -7], [17, -2], [12, -9], [11, -28]], { h: G + 4.6, edge: 1.1, rough: 1.5 });
      // the swamp below it
      t.set((x, z, h) => h - 2.0 * smooth(15, 22, x) * smooth(-7, -3, z) * smooth(36, 27, z));
      // dunes swallow the west and the old town
      t.dunes({ h: 1.3, scale: 7, dir: -20, area: (x, z) => smooth(-12, -22, x) * smooth(-14, -4, z) * smooth(34, 24, z) });
      t.dunes({ h: 0.55, scale: 4.5, dir: 35, area: (x, z) => smooth(20, 12, Math.hypot(x, z - 4)) });
      // grounds for buildings
      t.flatten(0, 3, 9, { h: G, edge: 4 });
      t.flatten(-2, -29, 9.5, { h: G + 0.3, edge: 3 });
      t.flatten(5, -30, 7, { h: G + 0.3, edge: 2 });
      t.flatten(-35.5, -4, 4, { h: G + 0.4, edge: 2.5 });
      t.flatten(-31, -30, 2.4, { edge: 1.5 });
      t.flatten(17, 24, 6, { h: G - 1.4, edge: 3 });
      t.flatten(-16, 23.5, 5, { h: G + 0.4, edge: 3 });
      t.flatten(-3, 34, 6, { h: G, edge: 3 });

      t.cut([[-46, -44], [-14, -47], [14, -44], [44, -46], [47, -18], [44, 10], [47, 36], [30, 41], [-28, 41], [-46, 37], [-43, 8], [-47, -16]], { rough: 0.7, scale: 6 });
      t.erode({ amount: 150, strength: 0.35, area: (x, z) => 1 - smooth(14, 9, Math.hypot(x, z - 3)) });
      t.lake([[19, -40], [42, -40], [43.5, -16], [39.6, -10.4], [31, -10.6], [22.4, -10.4], [18, -16], [16, -30]], { level: G + 3.5, rough: 1.1, shore: 1.6 });
      // pools of the swamp
      for (const pool of [[[24, -1], [31, -3], [38, -1], [37, 4], [29, 5]], [[30, 9], [40, 8], [42, 15], [34, 18], [28, 14]], [[21, 9], [25, 8], [26, 13], [22, 15]], [[24, 23], [32, 22], [35, 29], [28, 33], [23, 29]]] as [number, number][][]) t.lake(pool, { rough: 1.5, shore: 1.5 });
      // the bay
      t.lake([[-42, 13], [-34, 12], [-27, 17], [-24, 25], [-28, 33], [-36, 36], [-43, 31]], { level: G - 1.1, rough: 1.6, shore: 4 });
      t.slump(2.6, 3);

      // --- paint
      const b = (x: number, z: number, s = 9) => t.blob(x, z, s) * 3.5;
      t.layer('sand', undefined, { colors: ['#9a7247', '#b98f5c', '#d0aa74', '#e2c290'] });
      t.layer('dirt', (p) => smooth(0.05, 0.3, t.blob(p.x, p.z, 8, 4, 4)) * 0.7, { colors: ['#6e5539', '#8b6f4b', '#a68a60', '#bba174'] });
      t.layer('grass', (p) => smooth(-20, -28, p.z + b(p.x, p.z)) * smooth(0.15, 0.35, t.blob(p.x, p.z, 6, 3, 8) + 0.15), { colors: ['#565a36', '#727044', '#8e8752', '#a89e66'] });
      const wet = (x: number, z: number) => smooth(13, 19, x + b(x, z, 6)) * smooth(-10, -7.5, z) * smooth(38, 32, z + b(x, z, 5));
      t.layer('grass', (p) => wet(p.x, p.z), { colors: ['#2c4028', '#465c31', '#66763c', '#8f9a52'] });
      t.layer('swamp', (p) => wet(p.x, p.z) * smooth(2.2, 0.6, p.shore), { colors: ['#232c20', '#384228', '#565a35', '#7c7a4c'] });
      t.layer('forest', (p) => wet(p.x, p.z) * smooth(0.4, 1.2, p.shore) * smooth(1.0, 0.6, p.slope) * smooth(-0.05, 0.22, t.blob(p.x, p.z, 5, 3, 3)), { colors: ['#1e2e1c', '#31472a', '#4a6236', '#6b8044'], plant: 'oasis' });
      t.layer('grass', (p) => smooth(5, 1.2, p.shore) * smooth(-8, -12, p.z) * smooth(10, 14, p.x), { colors: ['#47502f', '#68693c', '#878250', '#a89e66'] });
      t.layer('forest', (p) => smooth(-24, -32, p.z + b(p.x, p.z)) * smooth(1.0, 0.6, p.slope) * smooth(0.1, 0.34, t.blob(p.x, p.z, 7, 3, 5)), { colors: ['#27311f', '#3b472a', '#565f36', '#767a47'], plant: 'scrub' });
      t.layer('rock', (p) => smooth(0.85, 1.4, p.slope), { colors: ['#553a2e', '#7b533c', '#a06f4c', '#c29266'] });
      t.layer('rock', (p) => smooth(14, 17, p.h + b(p.x, p.z) * 0.3), { colors: ['#6b5a50', '#8d7a6c', '#b09e8c', '#d2c3ae'] });
      t.layer('snow', (p) => smooth(14.2, 16.4, p.h + b(p.x, p.z, 6) * 0.35) * smooth(1.9, 1.1, p.slope) * smooth(-2, -10, p.x), { colors: ['#9fb0bf', '#c6d2da', '#e4e9ea', '#f8f7f2'] });
      // old paving and cracked streets of the town
      t.layer('paving', (p) => smooth(13, 9, Math.hypot(p.x, p.z - 3) + b(p.x, p.z, 4)) * smooth(-0.1, 0.25, t.blob(p.x, p.z, 4, 3, 2) + 0.1) * 0.85, { colors: ['#5e564b', '#7b7162', '#968a77', '#ad9f88'] });
      const road = { w: 0.7, color: '#6a6056', alpha: 0.85, wiggle: 0.15 };
      t.road([[-36, -4], [-28, 0], [-14, 5], [0, 5], [11, 1], [18, 0], [21, -7]], road);
      t.road([[-14, 7], [-19, 18], [-18, 28]], road);
      t.road([[2, -28], [0, -14], [0, 5], [-3, 20], [-3, 34]], road);
      t.road([[0, 5], [10, 16], [19, 25]], road);
      t.clear((x, z) => clamp(smooth(8, 11, Math.hypot(x, z - 3))));
    },
  },
});
