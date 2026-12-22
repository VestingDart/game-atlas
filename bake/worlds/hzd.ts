import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * The land of the first journey: real relief of Utah and Colorado, reshaped for the map.
 * Red mesa country in the west with the city on its tableland, green snowy mountains in the east,
 * jungle in the south-west.
 */
export default defineBake({
  main: {
    seed: 1077,
    geo: { lat: 39.0, lon: -109.0, km: 700 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 6, curve: 0.9, soft: 0.85, base: 0.5 });
      // lower the middle so that the city mesa stands alone
      t.set((x, z, h) => {
        const k = smooth(17, 8, Math.hypot((x + 13) * 0.9, z - 2));
        return h + (1.5 + 0.3 * t.blob(x, z, 8) - h) * k;
      });
      // table mountains and shelves of the west
      const west = (x: number, z: number) => smooth(4, -10, x + 5 * t.blob(x, z, 14)) * smooth(-30, -18, z) * smooth(36, 24, z - x * 0.2);
      for (const [x, z, r, h] of [[-36, -6, 4, 4.6], [-41, 6, 3, 5.2], [-30, -15, 3.4, 4], [-27, 17, 2.6, 3.6], [-44, -12, 3, 3.8], [-4, -10, 2.6, 3.6], [-34, 12, 2.2, 3.2]] as const)
        t.plateau([[x - r, z - r * 0.5], [x - r * 0.1, z - r], [x + r, z - r * 0.4], [x + r * 0.7, z + r * 0.8], [x - r * 0.6, z + r * 0.7]], { h, edge: 0.5, rough: 1.1, scale: 3 });
      t.terrace({ step: 1.15, sharp: 0.85, area: (x, z) => west(x, z) });

      // pass range with the fortress gap
      t.range([[10, -24], [13, -12], [12.5, -2]], { h: 5, w: 6 });
      t.range([[12, 9], [15, 18], [13, 30]], { h: 4.6, w: 6 });
      t.flatten(12, 3.5, 2.4, { h: 2.2, edge: 3 });
      // the sacred mountain of the east, the northern peaks
      t.peak(38, 16, { h: 8.5, r: 11, sharp: 1.5 });
      t.range([[2, -40], [16, -36], [28, -38], [42, -44]], { h: 4.5, w: 9 });
      t.peak(15, -36, { h: 5.5, r: 8 });

      t.erode({ amount: 190, strength: 0.38 });

      // canyons of the west, the river around the mesa
      t.canyon([[-48, -18], [-36, -14], [-25, -8], [-23, 0]], { w: 3, depth: 1.6 });
      t.canyon([[-48, 14], [-38, 9], [-28, 11], [-21, 13]], { w: 2.6, depth: 1.4 });

      // the city mesa: one great rock with a smaller spur carrying the spire
      const mesa: [number, number][] = [[-20.5, -1], [-17.5, -4.5], [-12, -4.8], [-8.3, -2], [-8.2, 3.2], [-11.5, 7], [-17, 7.4], [-20.8, 4]];
      t.plateau(mesa, { h: 6.6, edge: 0.35, rough: 0.55, scale: 2.2, straight: true });
      t.flatten(-14.4, 1.2, 5.2, { h: 6.7, edge: 0.6 });
      t.plateau([[-25.2, -8.4], [-22.6, -9.2], [-21.8, -6.8], [-24, -5.8]], { h: 6.2, edge: 0.3, rough: 0.4, straight: true });
      t.flatten(-23.5, -7.5, 1.2, { h: 6.2, edge: 0.5 });
      t.slump(3.4, 3);
      t.river([[-3, -30], [-6, -18], [-5, -6], [-5.5, 3], [-8, 10], [-15, 13], [-24, 15], [-33, 22], [-42, 25], [-50, 28]], { w: 1.7, start: 0.4, wiggle: 0.9 });
      t.lake([[-30, 3], [-25.5, 1], [-24, 5], [-27, 8], [-31, 6.5]]);

      // building ground
      t.flatten(2, 9, 6.5, { h: 1.7, edge: 3 });
      t.flatten(30, 13, 3, { h: 3.2, edge: 3 });
      t.flatten(37, 25.5, 2, { h: 2.8, edge: 1.2 });
      t.flatten(23, -20, 6.5, { edge: 3 });
      t.flatten(-4, -24, 2.4, { edge: 2 });
      t.flatten(-40, -23, 4, { edge: 2 });
      t.flatten(26, -43, 2.6, { edge: 2 });
      t.flatten(3, 25, 4, { edge: 3 });

      // a torn sheet: the outline follows ridges, the river mouth and the canyons instead of the map square
      t.cut([
        [-44, -31], [-37, -34], [-33, -42], [-21, -37], [-9, -47], [3, -43], [12, -48], [22, -46], [33, -49], [39, -42], [47, -39], [42, -28], [44, -20], [49, -12],
        [43, -3], [45, 6], [49, 14], [43, 23], [47, 33], [37, 41], [28, 36], [19, 46], [8, 41], [-3, 48], [-13, 42], [-26, 47], [-39, 42], [-39, 33],
        [-48, 28], [-43, 19], [-49, 8], [-43, 1], [-47, -9], [-41, -14], [-49, -21],
      ], { rough: 2.4, scale: 4.5 });

      // the zones bleed into each other: ragged at three sizes, and higher ground turns green and white first
      const frill = (x: number, z: number, o: number) => 8 * t.blob(x, z, 15, 4, o) + 4.5 * t.blob(x, z, 5.5, 3, o + 20) + 2 * t.blob(x, z, 1.8, 3, o + 40);
      const snowline = (x: number, z: number, h = t.h(x, z), slope = 0) => smooth(-15, -34, z + frill(x, z, 3) - x * 0.06 - 3.2 * (h - 2.4) + 4 * slope);
      const east = (x: number, z: number, h = t.h(x, z)) => smooth(-3, 20, x + frill(x, z, 1) + 3 * (h - 2.3));
      const jungle = (x: number, z: number) => smooth(-6, -27, x + frill(x, z, 2)) * smooth(13, 31, z + frill(x, z, 4));

      // west: red desert. east: meadows
      t.layer('dirt', undefined, { colors: ['#6a3320', '#94492a', '#b8683a', '#cf9058'] });
      t.layer('sand', (p) => smooth(0.1, 0.4, t.blob(p.x, p.z, 7, 4, 6)) * smooth(0.9, 0.4, p.slope) * (1 - east(p.x, p.z, p.h)), { colors: ['#a4683c', '#c08a50', '#d5a86a', '#e0bd85'], edge: 0.2, alpha: 0.75 });
      t.layer('grass', (p) => smooth(-0.15, 0.55, t.blob(p.x, p.z, 4, 4, 8) + 0.25 * (p.h - 2)) * smooth(1, 0.4, p.slope) * (1 - east(p.x, p.z, p.h)), { colors: ['#6f6a30', '#8d8338', '#ab9a48', '#c2ae60'], edge: 0, alpha: 0.7 });
      // dry ochre steppe between the red and the green
      t.layer('grass', (p) => smooth(0.03, 0.55, east(p.x, p.z, p.h)), { colors: ['#6b5328', '#8a7234', '#a88f45', '#bfa65c'], edge: 0, alpha: 0.85 });
      t.layer('grass', (p) => smooth(0.35, 0.95, east(p.x, p.z, p.h) + 0.22 * t.blob(p.x, p.z, 2.6, 3, 9) - 0.12 * p.slope), { colors: ['#39481f', '#566629', '#7c7e37', '#ac9a4c'], edge: 0 });
      t.layer('forest', (p) => smooth(0.45, 0.85, east(p.x, p.z, p.h)) * smooth(-0.2, 0.15, t.blob(p.x, p.z, 6, 4, 11)) * smooth(1.7, 1.0, p.slope) * smooth(6.4, 5, p.h), { colors: ['#16241a', '#263a25', '#3f5730', '#63743a'], plant: 'pine' });
      t.layer('forest', (p) => east(p.x, p.z, p.h) * smooth(0.18, 0.34, t.blob(p.x, p.z, 4, 3, 13)) * smooth(1.2, 0.7, p.slope) * smooth(4.5, 3, p.h), { colors: ['#6b3512', '#a35a18', '#d08a26', '#e8b64a'], plant: 'aspen' });
      t.layer('forest', (p) => smooth(0.1, 0.9, jungle(p.x, p.z) + 0.3 * t.blob(p.x, p.z, 2.4, 3, 31) - 0.12 * (p.h - 2)) * smooth(1.7, 1, p.slope), { colors: ['#10291c', '#1c4429', '#2f6433', '#63893a'], plant: 'jungle' });
      // cliffs in red layers, grey granite in the east
      t.layer('rock', (p) => smooth(1.0, 1.55, p.slope) * (1 - east(p.x, p.z, p.h)), { colors: ['#4a1f18', '#7d3322', '#b25532', '#d98a58'] });
      t.layer('rock', (p) => Math.max(smooth(1.25, 1.9, p.slope), smooth(5.2, 6.4, p.h)) * east(p.x, p.z, p.h), { colors: ['#34343a', '#55545a', '#7c7874', '#a8a095'] });
      t.layer('snow', (p) => Math.max(smooth(0.2, 0.8, snowline(p.x, p.z, p.h, p.slope) + 0.3 * t.blob(p.x, p.z, 2.2, 3, 33) + 0.25 * clamp(-p.curve)) * smooth(2.2, 1.2, p.slope), smooth(5.6, 6.8, p.h + 1.3 * t.blob(p.x, p.z, 3)) * east(p.x, p.z, p.h)), { edge: 0.2 });
      t.layer('forest', (p) => smooth(0.25, 0.8, snowline(p.x, p.z, p.h)) * smooth(0.14, 0.34, t.blob(p.x, p.z, 7, 4, 15)) * smooth(1.5, 0.9, p.slope) * smooth(5.5, 4, p.h), { colors: ['#1c2b2e', '#2e4244', '#576b6c', '#a9b9bd'], plant: 'snowpine' });
      // green ribbon along the river, sand at the water
      t.layer('grass', (p) => smooth(2.4, 0.7, p.shore) * smooth(1, 0.5, p.slope) * (1 - snowline(p.x, p.z, p.h)), { colors: ['#2f4a22', '#4d6b2a', '#758a34', '#9aa646'], plant: 'river' });
      t.layer('sand', (p) => smooth(0.5, 0.12, p.shore) * smooth(0.8, 0.4, p.slope) * (1 - snowline(p.x, p.z, p.h)), { colors: ['#8d6a48', '#b8905f', '#d6b681', '#e6cfa0'] });
      // paved top of the mesa and roads
      t.layer('paving', (p) => smooth(5.9, 5.2, Math.hypot(p.x + 14.4, p.z - 1.2)) * smooth(0.6, 0.3, p.slope), { colors: ['#8f7358', '#b39574', '#cbb08c', '#dcc6a2'] });
      t.road([[-8, 1], [-3, 2.5], [4, 4.5], [9, 3.8], [12.5, 3.5], [18, 6], [24, 10], [30, 13]], { w: 0.55 });
      t.road([[2, 4], [1, 14], [3, 24], [-4, 32]], { w: 0.4 });
      t.road([[12, 3.5], [16, -8], [23, -19]], { w: 0.4 });
      t.road([[-21, 2], [-28, -3], [-34, -12], [-40, -22]], { w: 0.4 });

      t.clear((x, z) => {
        let k = 1;
        for (const [a, b, r] of [[-14.4, 1.2, 7], [-23.5, -7.5, 2], [2, 9, 4.5], [30, 13, 3], [23, -20, 5], [-4, -24, 2.4], [-40, -23, 4], [26, -43, 2.6], [12, 3.5, 2.4], [3, 25, 3]] as const) k *= smooth(r * 0.75, r * 1.1, Math.hypot(x - a, z - b));
        return k;
      });
    },
  },
});
