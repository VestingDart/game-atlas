import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Pywel: a long ragged continent. Snow in the north, green west, fields in the middle, crimson desert in the south. */
export default defineBake({
  main: {
    seed: 617,
    sculpt(t) {
      const desert = (x: number, z: number) => smooth(11, 19, z + t.blob(x, z, 14) * 4 + t.blob(x, z, 4, 3, 7) * 1.6);
      t.set((x, z) => 1.0 + 0.9 * smooth(0, -34, z) + 0.45 * t.blob(x, z, 15));
      t.hills({ h: 1.3, scale: 9, area: (x, z) => 1 - 0.6 * desert(x, z) });

      // Pailune: the snow mountains
      t.hills({ h: 3.2, scale: 11, ridged: true, area: (x, z) => smooth(-20, -30, z + t.blob(x, z, 9) * 3) });
      t.range([[-36, -35], [-24, -38], [-14, -33], [-4, -40], [9, -35], [20, -36], [30, -28]], { h: 9.5, w: 10 });
      t.peak(-19, -36, { h: 8, r: 9, sharp: 1.35, spurs: 3 });
      t.peak(5, -40, { h: 7, r: 8, sharp: 1.4, spurs: 2 });
      t.range([[-26, -28], [-18, -22], [-14, -14]], { h: 4.5, w: 6 });
      // Hernand's western mountains
      t.range([[-39, -24], [-40, -12], [-36, -4], [-39, 8], [-35, 18]], { h: 6, w: 7 });
      t.hills({ h: 2.2, scale: 7, ridged: true, area: (x, z) => smooth(-13, -24, x) * smooth(-24, -12, z) * smooth(20, 10, z) });
      // divide between Hernand and Demeniss
      t.range([[-15, -15], [-13, -5], [-15, 5], [-17, 13]], { h: 3.6, w: 5 });
      // divide between Demeniss and Delesyia
      t.range([[18, -26], [17, -16], [20, -9]], { h: 4.6, w: 6 });
      // the red wall before the desert
      t.range([[-32, 21], [-22, 15], [-12, 18], [-4, 16]], { h: 4.4, w: 6 });
      t.range([[8, 17], [17, 15], [25, 19], [31, 24]], { h: 4.6, w: 6 });

      t.island([[-31, -45], [-19, -48], [-7, -46], [3, -49], [15, -45], [24, -38], [36, -31], [41, -20], [33, -13], [38, -6], [45, 3], [41, 13], [33, 20], [38, 31], [28, 38], [22, 47], [9, 43], [-3, 48], [-17, 45], [-29, 39], [-30, 29], [-42, 22], [-39, 11], [-46, -2], [-41, -10], [-44, -21], [-36, -28], [-40, -38]], { rough: 3.2, shore: 2.4, base: 0.35, scale: 8 });

      // desert: dunes and table mountains
      t.dunes({ h: 2.1, scale: 6, dir: 62, area: (x, z) => desert(x, z) * smooth(19, 24, z) * clamp(0.55 + t.blob(x, z, 13, 3, 4)) });
      const mesa = (cx: number, cz: number, r: number, h: number, a = 0) =>
        t.plateau(Array.from({ length: 7 }, (_, i) => [cx + Math.cos(i * 0.8976 + a) * r * (0.75 + ((i * 3) % 5) * 0.12), cz + Math.sin(i * 0.8976 + a) * r * (0.75 + ((i * 2) % 3) * 0.16)] as [number, number]), { h: h + 1.6, edge: 0.6, rough: 1 });
      mesa(17, 30, 4.6, 5.2);
      mesa(25, 34, 2.4, 3.6, 1);
      mesa(10, 25, 1.9, 3.2, 2);
      mesa(-22, 30, 3.6, 4.4, 0.5);
      mesa(-18, 38, 1.7, 2.8, 3);
      mesa(1, 40, 2.2, 3.4, 1.7);

      // building grounds
      t.flatten(-1, -1, 5.6, { h: 1.9, edge: 2.4 });
      t.flatten(-22, 5, 3.4, { h: 4.6, edge: 2.6 });
      t.flatten(-24, 11, 2.6, { h: 1.9, edge: 1.6 });
      t.flatten(-30, 14, 1.8, { h: 4.2, edge: 2 });
      t.flatten(-31, -3, 2, { edge: 1.6 });
      t.flatten(30, -3, 4, { h: 1.3, edge: 2 });
      t.flatten(-8, 34, 3, { h: 1.6, edge: 2 });
      t.flatten(5, 31, 3.4, { h: 1.6, edge: 2 });
      t.flatten(-6, -33, 2.2, { h: 4.2, edge: 1.8 });

      t.erode({ amount: 200, strength: 0.45 });
      // flat table tops
      for (const [x, z, r, h] of [[17, 30, 3.4, 6.6], [25, 34, 1.7, 5], [10, 25, 1.3, 4.6], [-22, 30, 2.6, 5.8], [-18, 38, 1.2, 4.2], [1, 40, 1.6, 4.8]] as const) t.flatten(x, z, r, { h, edge: 0.7 });

      t.river([[-7, -34], [-9, -25], [-7, -17], [-10, -9], [-9, 0], [-7, 7], [1, 9], [10, 7], [19, 6], [27, 8], [36, 9], [46, 9]], { w: 1.05, start: 0.4, wiggle: 1.4 });
      t.river([[-31, -28], [-27, -17], [-29, -8], [-27, 1], [-29, 8], [-34, 13], [-45, 17]], { w: 0.8, start: 0.4, wiggle: 1.4 });
      t.river([[13, -31], [11, -21], [13, -10], [15, 0], [19, 6]], { w: 0.6, start: 0.4, wiggle: 1.4 });
      t.lake([[-21, -10], [-18, -8], [-20, -4], [-24, -6], [-24, -9]], { rough: 1 });
      t.slump(2.4, 3);

      // ---- paint
      const snowy = (x: number, z: number) => smooth(-20, -29, z + t.blob(x, z, 11) * 5);
      const west = (x: number, z: number) => smooth(-10, -16, x + t.blob(x, z, 10) * 3.5);
      const east = (x: number, z: number) => smooth(14, 21, x + t.blob(x, z, 10) * 4);

      // Demeniss: warm meadows
      t.layer('grass', undefined, { colors: ['#4c5127', '#6f7232', '#918a3e', '#ab9c4e'] });
      // golden fields around the city and along the river
      t.layer('fields', (p) => smooth(15, 6, Math.hypot(p.x + 1, (p.z + 1) * 1.15) + t.blob(p.x, p.z, 7) * 5) * smooth(0.5, 0.25, p.slope) * smooth(0.4, 1.2, p.shore), { colors: ['#5f5c2a', '#8a7a30', '#b2943c', '#cdae54'] });
      // Hernand: deep green
      t.layer('grass', (p) => west(p.x, p.z), { colors: ['#22341c', '#35502a', '#4f6c2e', '#758638'] });
      // Delesyia: pale coast
      t.layer('grass', (p) => east(p.x, p.z), { colors: ['#4a5438', '#6b7650', '#8f9168', '#aea67c'] });
      // tundra under the snow
      t.layer('grass', (p) => smooth(-12, -23, p.z + t.blob(p.x, p.z, 8) * 5), { colors: ['#3f4438', '#5d6150', '#7c7c66', '#97947c'] });
      // dry steppe as the bridge into the red
      t.layer('dirt', (p) => smooth(5, 15, p.z + t.blob(p.x, p.z, 9) * 6 + t.blob(p.x, p.z, 3, 3, 2) * 2) * 0.95, { colors: ['#5d4826', '#8a6430', '#ab7c3c', '#c4974e'] });
      t.layer('sand', (p) => desert(p.x, p.z), { colors: ['#4a1614', '#6c241e', '#8c3428', '#a84e38'] });
      t.layer('sand', (p) => desert(p.x, p.z) * smooth(0.05, 0.6, t.blob(p.x, p.z, 6, 3, 11)) * smooth(0.6, 0.3, p.slope) * 0.75, { colors: ['#6e3424', '#94502f', '#b06c40', '#c58a56'] });
      t.layer('sand', (p) => desert(p.x, p.z) * smooth(-0.1, -0.6, t.blob(p.x, p.z, 8, 3, 5)) * 0.8, { colors: ['#340f14', '#4c171b', '#662022', '#7c2c2a'] });

      // strata on the red cliffs and dark caps on the tables
      const band = (h: number) => smooth(0.55, 0.9, Math.sin(h * 4.6) * 0.5 + 0.5);
      t.layer('rock', (p) => desert(p.x, p.z) * band(p.h + t.blob(p.x, p.z, 5) * 0.3) * smooth(1.4, 2.6, p.h) * smooth(0.5, 1, p.slope), { colors: ['#6e3a28', '#94583a', '#b87c52', '#d29c6e'], edge: 0 });
      t.layer('dirt', (p) => desert(p.x, p.z) * smooth(3.8, 4.4, p.h) * smooth(0.6, 0.25, p.slope), { colors: ['#3e1a18', '#5a2a22', '#763c2c', '#925240'] });
      // forests
      t.layer('forest', (p) => west(p.x, p.z) * (1 - snowy(p.x, p.z)) * (1 - desert(p.x, p.z)) * smooth(6, 4, p.h) * smooth(1.1, 0.7, p.slope) * smooth(0.2, 0.8, p.shore) * smooth(-0.2, 0.2, t.blob(p.x, p.z, 7, 3, 3)) * smooth(9, 3, p.z), { colors: ['#101f12', '#1c3319', '#2f4a22', '#4a612a'], plant: 'broad' });
      t.layer('forest', (p) => (1 - west(p.x, p.z)) * smooth(-24, -12, p.z) * smooth(8, 2, p.z) * smooth(4.6, 3, p.h) * smooth(1.0, 0.6, p.slope) * smooth(0.3, 1, p.shore) * smooth(0.12, 0.4, t.blob(p.x, p.z, 6, 3, 8)) * smooth(7, 11, Math.hypot(p.x + 1, p.z + 1)), { colors: ['#1d2a14', '#31431c', '#4c5a24', '#6c7230'], plant: 'broad' });
      t.layer('forest', (p) => smooth(-15, -24, p.z + t.blob(p.x, p.z, 7) * 4) * smooth(6.5, 4.5, p.h) * smooth(1.1, 0.7, p.slope) * smooth(0.3, 1.2, p.shore) * smooth(-0.05, 0.3, t.blob(p.x, p.z, 7, 3, 6)), { colors: ['#1c2c2a', '#30453e', '#566b62', '#90a29a'], plant: 'snowpine' });

      // rock by steepness, coloured by land
      t.layer('rock', (p) => smooth(0.9, 1.45, p.slope) * (1 - desert(p.x, p.z)), { colors: ['#353940', '#555b62', '#7c8084', '#a3a39c'] });
      t.layer('rock', (p) => desert(p.x, p.z) * smooth(0.55, 1.1, p.slope), { colors: ['#3b1210', '#6b2418', '#944028', '#bd6c44'] });
      t.layer('rock', (p) => smooth(8, 13, p.z + t.blob(p.x, p.z, 6) * 3) * (1 - desert(p.x, p.z)) * smooth(0.7, 1.2, p.slope), { colors: ['#43271c', '#6e402a', '#945e3c', '#b88458'] });
      // snow by height and latitude
      t.layer('snow', (p) => snowy(p.x, p.z) * smooth(1.9, 1.0, p.slope) * smooth(0.1, 0.6, p.shore));
      t.layer('snow', (p) => smooth(5.6, 8, p.h + t.blob(p.x, p.z, 6) * 1.4 + p.curve * 0.8) * smooth(-2, -18, p.z) * smooth(1.8, 1.0, p.slope));
      // beaches: white in the east, red in the south
      t.layer('sand', (p) => smooth(0.8, 0.2, p.shore) * smooth(0.6, 0.2, p.slope) * smooth(0.7, 0.2, p.h) * (1 - desert(p.x, p.z)) * (1 - snowy(p.x, p.z)), { colors: ['#8c8468', '#aea385', '#cbc09e', '#ded4b4'] });

      t.layer('paving', (p) => smooth(4.6, 3.9, Math.hypot(p.x + 1, p.z + 1)) * 0.85, { colors: ['#575040', '#776c56', '#988a6e', '#b3a486'] });
      t.layer('paving', (p) => smooth(3.4, 2.8, Math.hypot(p.x - 30, p.z + 3)) * 0.7, { colors: ['#5f5c52', '#807b6c', '#a19a86', '#bcb49c'] });
      const road = { w: 0.34, color: '#b39a6e', alpha: 0.75 };
      t.road([[-1, -1], [-8, -4], [-15, -2], [-22, 0], [-22, 5]], road);
      t.road([[-22, 8], [-24, 11], [-30, 14]], road);
      t.road([[3, -2], [12, -3], [20, -4], [30, -3]], road);
      t.road([[-1, 3], [1, 12], [4, 18], [5, 27]], { ...road, color: '#d99566' });
      t.road([[5, 31], [-2, 34], [-8, 34]], { ...road, color: '#d99566' });
      t.road([[-1, -5], [-2, -16], [-5, -26], [-6, -33]], road);
      t.clear((x, z) => clamp(smooth(6, 8, Math.hypot(x + 1, z + 1)) * smooth(3.4, 4.6, Math.hypot(x + 22, z - 5)) * smooth(2.6, 3.6, Math.hypot(x + 24, z - 11)) * smooth(3.6, 4.8, Math.hypot(x - 30, z + 3)) * smooth(2, 3, Math.hypot(x + 31, z + 3)) * smooth(2, 3, Math.hypot(x + 6, z + 33))));
    },
  },
});
