import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * The overgrown West a thousand years on: real relief of California and Nevada. Pacific in the
 * south-west, a widened strait at San Francisco, granite in the Sierra, sand over Las Vegas,
 * red canyons at the eastern border and a torn coast with a young volcano where Los Angeles was.
 */
export default defineBake({
  main: {
    seed: 2077,
    geo: { lat: 36.9, lon: -118.6, km: 900 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 7, curve: 0.95, soft: 0.95, base: 0.45, sea: 5 });

      // the Great Basin dries out: the valleys there stay low and wide
      t.erode({ amount: 180, strength: 0.36 });

      // red canyon country at the eastern border
      const daunt = (x: number, z: number) => smooth(31, 40, x + 4 * t.blob(x, z, 7)) * smooth(20, 6, Math.abs(z + 4) + 5 * t.blob(x, z, 9, 3, 3));
      for (const [x, z, r, h] of [[40, -12, 3.4, 4.2], [47, -5, 3.2, 5], [39, 2, 2.6, 3.6], [46, 6, 3, 4], [35, -8, 2, 3.2]] as const)
        t.plateau([[x - r, z - r * 0.4], [x - r * 0.2, z - r], [x + r, z - r * 0.5], [x + r * 0.8, z + r * 0.8], [x - r * 0.5, z + r * 0.7]], { h, edge: 0.5, rough: 1.1, scale: 3 });
      t.terrace({ step: 1.0, sharp: 0.85, area: daunt });
      t.canyon([[50, -1], [44, -2], [41, -6], [34, -4], [31, 1]], { w: 2.4, depth: 2 });

      // Sierra granite: a few bold domes and the valley between them
      t.valley([[-19, -12], [-13, -12.5], [-7, -10]], { w: 3.2, depth: 2.6, flat: 0.35 });
      t.peak(-12, -16, { h: 3.6, r: 4.5, sharp: 0.9, rough: 0.2 });
      t.peak(-10, -7.5, { h: 3, r: 3.6, sharp: 0.8, rough: 0.2 });
      t.range([[-13, -24], [-6, -11], [0, -1], [6, 8]], { h: 3.2, w: 7, sharp: 1.3 });

      // Central Valley: the stage of the great walker, green and nearly flat
      t.level([[-31, -20], [-24, -22], [-17, -10], [-9, 0], [-4, 10], [-10, 14], [-17, 7], [-23, -1], [-28, -9]], 0.9, 3);
      t.hills({ h: 0.45, scale: 4, area: (x, z) => smooth(12, 4, Math.hypot(x + 17, z - 1)) });

      // the bay: wide water behind a narrow gate, the city on its peninsula
      const sea = (path: [number, number][]) => t.level(path, -1.3, 0.7);
      sea([[-41.5, -16.5], [-35, -17.5], [-31, -13], [-32.5, -7], [-28, -1], [-29.5, 1.5], [-33.5, -3], [-35.5, -8.5], [-39, -10.5]]);
      // the gate itself
      sea([[-52, -14.6], [-44, -13.6], [-38, -14.2], [-34, -15], [-34, -9.6], [-39, -9.2], [-44, -9.6], [-52, -8]]);
      // headland north of the gate and the city south of it
      t.level([[-47, -20], [-41, -19], [-37.5, -16.5], [-38.5, -14.6], [-44, -14.4], [-47, -16]], 1.5, 1);
      t.peak(-42.5, -17.5, { h: 2.2, r: 4, sharp: 1.2 });
      t.level([[-44.5, -9], [-38, -8.6], [-35.5, -6.5], [-33, -2], [-34.5, 1.5], [-39, 0], [-43.5, -4]], 0.8, 1);

      // Los Angeles: torn into islands, a young volcano in the middle
      sea([[-10, 27], [-4, 30], [0, 28], [5, 33], [11, 31], [15, 36], [12, 41], [20, 46], [14, 52], [-20, 52], [-18, 36]]);
      const isle = (x: number, z: number, r: number, h: number) =>
        t.level(Array.from({ length: 9 }, (_, i) => [x + Math.cos(i * 0.698) * r * (0.75 + 0.5 * ((i * 0.618) % 1)), z + Math.sin(i * 0.698) * r * (0.75 + 0.5 * ((i * 0.37) % 1))] as [number, number]), h, 0.8);
      isle(2.5, 35, 4.6, 0.8);
      isle(-6, 34, 2.4, 0.7);
      isle(10, 38.5, 2.6, 0.9);
      isle(-2, 43, 3, 0.6);
      isle(-9, 40.5, 1.7, 0.6);
      isle(8, 45, 2.2, 0.6);
      t.volcano(10, 39, { h: 4.6, r: 4, crater: 0.9 });

      // Lake Tahoe and the rivers of the green valley
      t.lake([[-13.5, -30], [-10.5, -31], [-9.5, -26.5], [-12, -24.5], [-14, -26.5]]);
      t.river([[-10, -13], [-15, -11.5], [-21, -12], [-27, -10], [-33, -9]], { w: 1.3, start: 0.5 });
      t.river([[-4, -4], [-11, -3], [-18, -7], [-24, -10], [-30, -11]], { w: 1.1, start: 0.3 });
      t.lake([[27, 12.5], [30, 11], [32.5, 13.5], [30, 16], [27.5, 15]]);

      // building ground
      t.flatten(14, -4, 4.5, { edge: 2.5 });
      t.flatten(20, -18, 2.6, { edge: 2 });
      t.flatten(33, 9, 4, { edge: 2.5 });
      t.flatten(43.5, -1, 2.4, { edge: 1.5 });
      t.flatten(-14, -29, 3.2, { edge: 2 });
      t.flatten(2.5, 35, 2.8, { edge: 1 });
      t.flatten(-40, -5.5, 3, { h: 0.85, edge: 1 });

      // a clipping of the continent: ragged cut edges east and north
      t.cut([
        [-52, -46], [-44, -44], [-33, -48], [-22, -45], [-10, -49], [2, -45], [14, -48], [27, -43], [39, -47], [47, -41], [44, -31], [49, -23], [46, -13],
        [50, -5], [47, 5], [50, 15], [43, 22], [46, 31], [37, 38], [31, 47], [20, 50], [-52, 52],
      ], { rough: 2, scale: 4 });

      // ---- paint
      const frill = (x: number, z: number, o: number) => 7 * t.blob(x, z, 14, 4, o) + 4 * t.blob(x, z, 5, 3, o + 20) + 1.8 * t.blob(x, z, 1.7, 3, o + 40);
      const desert = (x: number, z: number) => smooth(2, 24, (x + frill(x, z, 1)) * 0.9 + z * 0.55);
      const north = (x: number, z: number) => smooth(-16, -30, z + frill(x, z, 2));
      // the warm green coast: everything near the Pacific
      const coast = (x: number, z: number) => smooth(2, -14, (x - z * 0.75) + 26 + frill(x, z, 3));

      t.layer('grass', undefined, { colors: ['#2f5a2a', '#4a7a2e', '#719536', '#a5ab48'] });
      // violet grass seas and flower drifts
      t.layer('grass', (p) => smooth(0.0, 0.34, t.blob(p.x, p.z, 4.5, 4, 5)) * smooth(0.9, 0.4, p.slope) * (1 - desert(p.x, p.z)) * smooth(3.5, 2, p.h), { colors: ['#4c3560', '#72488a', '#9a67a6', '#c295bc'], edge: 0.2, alpha: 0.9 });
      t.layer('flowers', (p) => smooth(0.1, 0.4, t.blob(p.x, p.z, 3.2, 3, 7)) * smooth(0.8, 0.4, p.slope) * clamp(coast(p.x, p.z) + 0.35) * (1 - desert(p.x, p.z)), { colors: ['#38632c', '#5d8a34', '#d9459a'], plant: 'bloom' });
      t.layer('forest', (p) => smooth(-0.12, 0.22, t.blob(p.x, p.z, 5, 4, 9)) * smooth(1.9, 1.1, p.slope) * smooth(0.7, 1.4, p.h) * (1 - desert(p.x, p.z)) * smooth(5.4, 4.2, p.h), { colors: ['#0f2c20', '#1d4a30', '#2f6a38', '#5a8c42'], plant: 'wald' });
      t.layer('forest', (p) => smooth(0.25, 0.7, coast(p.x, p.z) + 0.35 * t.blob(p.x, p.z, 2.6, 3, 31)) * smooth(1.6, 0.9, p.slope) * smooth(0.0, 0.25, t.blob(p.x, p.z, 4, 3, 17)) * smooth(0.2, 0.7, p.shore), { colors: ['#10382a', '#1d5a38', '#35804a', '#72a850'], plant: 'jungle' });
      t.layer('forest', (p) => smooth(0.35, 0.8, coast(p.x, p.z) + 0.4 * t.blob(p.x, p.z, 3, 3, 35)) * smooth(0.14, 0.3, t.blob(p.x, p.z, 3.4, 3, 19)) * smooth(1.4, 0.8, p.slope), { colors: ['#5a1440', '#8e2462', '#c23f86', '#e678ae'], plant: 'magenta' });
      t.layer('forest', (p) => smooth(0.3, 0.8, north(p.x, p.z)) * smooth(-34, -24, -p.x) * smooth(1.6, 1, p.slope) * smooth(4, 3, p.h), { colors: ['#122414', '#23391c', '#3a5224', '#607036'], plant: 'redwood' });

      // the desert: pale gold, red at the eastern border
      t.layer('dirt', (p) => smooth(0.25, 0.75, desert(p.x, p.z)), { colors: ['#8d5c38', '#b07a46', '#c99a5c', '#ddb878'], edge: 0.2 });
      t.layer('sand', (p) => smooth(0.45, 0.9, desert(p.x, p.z)) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 8, 4, 6)) * smooth(0.9, 0.4, p.slope), { colors: ['#b98a52', '#d4aa68', '#e5c384', '#f0d9a2'], edge: 0.15 });
      t.layer('grass', (p) => smooth(0.2, 0.8, desert(p.x, p.z)) * smooth(0.18, 0.38, t.blob(p.x, p.z, 2.6, 3, 12)) * smooth(0.8, 0.4, p.slope), { colors: ['#6a6a34', '#8a8a40', '#a8a04c', '#c0b060'], alpha: 0.6 });
      t.layer('dirt', (p) => daunt(p.x, p.z), { colors: ['#6a2a1c', '#9a4228', '#c06a3c', '#dc9a62'] });

      // rock: granite in the Sierra, red layers in the east
      t.layer('rock', (p) => Math.max(smooth(1.15, 1.8, p.slope), smooth(4.8, 6, p.h)) * (1 - desert(p.x, p.z)), { colors: ['#4a5058', '#72777a', '#a3a29c', '#d2cdc0'] });
      t.layer('rock', (p) => smooth(1.0, 1.5, p.slope) * desert(p.x, p.z), { colors: ['#4e2318', '#86391f', '#b9602f', '#dc9458'] });
      t.layer('rock', (p) => smooth(0.9, 1.4, p.slope) * daunt(p.x, p.z), { colors: ['#43160f', '#7a2b1c', '#ad4a2a', '#d98350'] });
      t.layer('snow', (p) => smooth(5.3, 6.4, p.h + 1.4 * t.blob(p.x, p.z, 2.6, 3, 33) + 1.6 * north(p.x, p.z) - 1.5 * desert(p.x, p.z) + 0.5 * clamp(-p.curve)) * smooth(2.4, 1.2, p.slope), { edge: 0.15 });
      // beaches and fresh green along the water
      t.layer('grass', (p) => smooth(1.8, 0.5, p.shore) * smooth(1, 0.5, p.slope) * smooth(3, 1.5, p.h), { colors: ['#1f5030', '#367a38', '#5aa044', '#8cbc52'], plant: 'river' });
      t.layer('sand', (p) => smooth(0.55, 0.15, p.shore) * smooth(1, 0.4, p.slope) * smooth(0.9, 0.4, p.h) * (1 - smooth(-0.1, 0.1, p.wet - 0.3)), { colors: ['#b79a70', '#d9c094', '#ecd9b0', '#f7ebcb'] });
      // the young volcano
      t.layer('ash', (p) => smooth(5.5, 3, Math.hypot(p.x - 10, p.z - 39)) * smooth(0.9, 1.7, p.h), { colors: ['#17131a', '#2a242c', '#443b40', '#655a5a'] });
      t.layer('lava', (p) => smooth(4, 1.5, Math.hypot(p.x - 10, p.z - 39)) * smooth(0.12, 0.34, t.blob(p.x, p.z, 0.9, 2, 40)) * smooth(1.8, 2.6, p.h), { colors: ['#1a0d0c', '#8a2008', '#ff7a18'], glow: 0.8 });

      // old highways and trails
      t.road([[-37, -5], [-30, -4], [-22, -4], [-13, -1], [-6, 5], [1, 10], [12, 12], [24, 11], [33, 9]], { w: 0.5, color: '#c4b08c' });
      t.road([[14, -4], [20, -10], [20, -18]], { w: 0.35 });
      t.road([[14, -4], [28, -3], [38, -2], [44, -1]], { w: 0.4 });
      t.road([[14, -4], [2, -16], [-8, -27], [-14, -29]], { w: 0.35 });

      t.clear((x, z) => {
        let k = 1;
        for (const [a, b, r] of [[14, -4, 5.2], [20, -18, 2.6], [33, 9, 4.6], [43.5, -1, 2.6], [-14, -29, 3], [2.5, 35, 3], [-39.5, -5, 4], [-37, -1, 2]] as const) k *= smooth(r * 0.75, r * 1.1, Math.hypot(x - a, z - b));
        return k;
      });
    },
  },
});
