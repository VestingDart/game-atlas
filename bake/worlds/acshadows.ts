import { defineBake, smooth, clamp } from '../lib/index.ts';

/**
 * Kansai with real relief. The four seasons share one sheet: cherry blossom in the west, summer green
 * in the middle, red maple in the east, snow in the north.
 */
export default defineBake({
  main: {
    seed: 1579,
    geo: { lat: 34.98, lon: 135.62, km: 180 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 6.4, curve: 0.95, soft: 0.9, sea: 6, base: 0.35 });
      // the sheet ends inside the land towards west, east and south
      t.sheet(1.2);
      const P = (lat: number, lon: number) => t.at(lat, lon);
      const ll = (list: number[][]) => list.map(([a, o]) => P(a!, o!));

      // Azuchi: a wooded hill above the lake
      const az: [number, number] = [26, -10.5];
      t.peak(az[0], az[1], { h: 1.6, r: 7, sharp: 1.1, rough: 0.2 });
      t.flatten(az[0], az[1], 4.4, { h: 2.1, edge: 2.2 });
      // Takeda: a lone ridge for the castle in the clouds
      t.peak(-38.5, -19.5, { h: 4.6, r: 6.5, sharp: 1.25, rough: 0.3 });
      // Himeji: low hill in the plain
      t.flatten(-41, 8, 4.4, { h: 0.55, edge: 2 });
      t.flatten(-41, 8, 2.6, { h: 1.1, edge: 1.2 });
      // Yoshino: the flower mountain
      t.peak(11.5, 35.5, { h: 2.2, r: 8, sharp: 1.2, rough: 0.4 });

      for (const [x, z, h] of [[30.5, 11, 2.0], [23.5, 16.5, 1.7], [31, 17.5, 1.6], [23, 9.5, 1.4]] as const) t.peak(x, z, { h, r: 4.2, sharp: 1.2, rough: 0.35 });

      t.erode({ amount: 130, strength: 0.34 });

      // grounds for towns
      t.flatten(7.4, -1.6, 5.8, { h: 0.55, edge: 2.6 });
      t.flatten(-4.5, 17.5, 4.6, { h: 0.34, edge: 2 });
      t.flatten(-7, 25.5, 2.6, { h: 0.3, edge: 1.5 });
      t.flatten(27, 13.5, 2.6, { edge: 1.8 });
      t.flatten(7, -30.5, 2.6, { h: 0.45, edge: 4 });
      t.flatten(az[0], az[1], 4.4, { h: 2.1, edge: 1.8 });
      t.flatten(-38.5, -19.5, 1.9, { h: 4.3, edge: 0.9 });
      t.flatten(11.5, 35.5, 2.0, { edge: 1.4 });

      // open the bay of Obama towards the sea
      t.valley([[7, -29], [6.6, -33], [6.5, -37]], { w: 4.5, depth: 0, floor: 0.3, flat: 0.55 });

      // Lake Biwa and the inner lake below Azuchi
      t.lake(ll([
        [34.975, 135.885], [35.035, 135.855], [35.11, 135.915], [35.17, 135.925], [35.235, 135.93], [35.3, 136.005], [35.37, 136.02], [35.43, 136.02],
        [35.475, 136.06], [35.515, 136.11], [35.52, 136.17], [35.48, 136.185], [35.5, 136.21], [35.43, 136.23], [35.38, 136.28], [35.32, 136.265],
        [35.27, 136.245], [35.225, 136.19], [35.215, 136.11], [35.175, 136.07], [35.14, 136.05], [35.1, 135.985], [35.04, 135.94], [34.975, 135.915],
      ]), { level: 0.3, rough: 0.7, shore: 1.6 });
      t.lake([[19, -13], [22, -17], [28, -16.5], [31.5, -13], [27, -15], [23, -13.5], [21, -9.5]], { level: 0.3, rough: 0.6, shore: 1.2 });
      // Uji and Yodo down to the bay, the Kamo through the capital
      t.river([[21.5, 2.5], [17, 5.5], [11, 6], [6, 8], [2, 12], [-2, 14.5], [-6.5, 19], [-9.5, 19.5]], { w: 1.15, start: 0.8 });
      t.river([[12, -11], [12.6, -6], [12.2, -1], [11, 3], [9, 7]], { w: 0.55 });

      // ---- the seasons
      const wob = (x: number, z: number, o: number) => t.blob(x, z, 9, 4, o) * 7;
      const north = (x: number, z: number) => smooth(-20, -27, z + wob(x, z, 1));
      const east = (x: number, z: number) => smooth(9, 19, x + wob(x, z, 2)) * (1 - north(x, z));
      const west = (x: number, z: number) => smooth(-9, -19, x + wob(x, z, 3)) * (1 - north(x, z));

      t.layer('grass', undefined, { colors: ['#33481f', '#4d6829', '#6b8434', '#8d9a48'] });
      t.layer('grass', (p) => west(p.x, p.z), { colors: ['#4f6630', '#758a42', '#97a455', '#bcb878'] });
      t.layer('grass', (p) => east(p.x, p.z), { colors: ['#503a1c', '#7a5424', '#9c722f', '#b89350'] });
      // fields in the flats
      const flat = (p: { slope: number; h: number; shore: number }) => smooth(0.45, 0.2, p.slope) * smooth(1.5, 0.7, p.h) * smooth(0.2, 0.8, p.shore);
      t.layer('fields', (p) => flat(p) * smooth(-0.15, 0.1, t.blob(p.x, p.z, 7, 3, 9)), { colors: ['#47632b', '#6c8434', '#94a04a', '#b2b266'], scale: 0.6 });
      t.layer('fields', (p) => flat(p) * east(p.x, p.z) * smooth(-0.15, 0.1, t.blob(p.x, p.z, 7, 3, 9)), { colors: ['#6e4a22', '#96692a', '#b88c3c', '#cfa85a'], scale: 0.6 });

      // forests, one mask per season
      const wood = (p: { x: number; z: number; slope: number; shore: number; h: number }, o: number) =>
        clamp(t.blob(p.x, p.z, 7, 4, o) * 0.9 + 0.3 + smooth(0.5, 1.8, p.h) * 0.6) * smooth(1.9, 1.0, p.slope) * smooth(0.15, 0.7, p.shore);
      t.layer('forest', (p) => wood(p, 4) * (1 - north(p.x, p.z)) * (1 - east(p.x, p.z)) * (1 - west(p.x, p.z)), { colors: ['#132416', '#23401f', '#3a5c27', '#5c7a31'], plant: 'summer' });
      t.layer('forest', (p) => wood(p, 4) * west(p.x, p.z), { colors: ['#20321c', '#35502a', '#54703a', '#7d8c50'], plant: 'westgreen' });
      t.layer('forest', (p) => smooth(-0.06, 0.2, t.blob(p.x, p.z, 4.5, 3, 11)) * west(p.x, p.z) * smooth(1.5, 0.8, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#8d566a', '#b77a90', '#d8a2b4', '#efc9d3'], plant: 'sakura' });
      t.layer('forest', (p) => wood(p, 4) * east(p.x, p.z), { colors: ['#3b0f0b', '#6f1d12', '#a4321a', '#c95a26'], plant: 'maple' });
      t.layer('forest', (p) => smooth(0.04, 0.24, t.blob(p.x, p.z, 4, 3, 13)) * east(p.x, p.z) * smooth(1.5, 0.8, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#6b2a0c', '#a84c12', '#d0741e', '#e89a3a'], plant: 'orange' });
      t.layer('forest', (p) => smooth(0.12, 0.3, t.blob(p.x, p.z, 5, 3, 17)) * east(p.x, p.z) * smooth(1.4, 0.8, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#14251a', '#23392a', '#35503a', '#4f6a48'], plant: 'cedar' });
      // dark cedars close in around Iga
      t.layer('forest', (p) => smooth(6, 4, Math.hypot(p.x - 27, p.z - 13.5)) * smooth(2.0, 3.0, Math.hypot(p.x - 27, p.z - 13.5)) * smooth(1.8, 1.0, p.slope), { colors: ['#14251a', '#23392a', '#35503a', '#4f6a48'], plant: 'cedar' });
      // the flower mountain
      const yoshino = (x: number, z: number) => smooth(9.5, 4.5, Math.hypot(x - 11.5, z - 35.5) + t.blob(x, z, 3, 3, 21) * 3);
      t.layer('forest', (p) => yoshino(p.x, p.z) * smooth(-0.3, 0.05, t.blob(p.x, p.z, 2.5, 3, 23)), { colors: ['#8d566a', '#b77a90', '#d8a2b4', '#efc9d3'], plant: 'sakura' });

      t.layer('rock', (p) => smooth(1.25, 1.9, p.slope), { colors: ['#35322e', '#5b564e', '#847b6c', '#aaa08c'] });
      // winter
      t.layer('snow', (p) => Math.max(north(p.x, p.z) * smooth(1.9, 1.2, p.slope), smooth(3.6, 4.6, p.h + t.blob(p.x, p.z, 3) * 0.6) * smooth(1.8, 1.0, p.slope) * smooth(6, -8, p.z)) * smooth(0.05, 0.3, p.shore), { colors: ['#6a81a2', '#98abc6', '#c6d2df', '#e4eaee'] });
      t.layer('forest', (p) => wood(p, 4) * north(p.x, p.z) * smooth(-0.2, 0.15, t.blob(p.x, p.z, 4, 3, 31)), { colors: ['#2c4044', '#4e676a', '#819a9e', '#bccbcf'], plant: 'snow', alpha: 0.85 });

      t.layer('sand', (p) => smooth(0.65, 0.2, p.shore) * smooth(0.7, 0.3, p.slope) * smooth(0.5, 0.2, p.h) * (1 - north(p.x, p.z) * 0.6), { colors: ['#8d7a58', '#b6a077', '#d2bd92', '#e3d3ac'] });

      // rice terraces on three slopes
      const terr: [number, number, number][] = [[3, 25, 5], [20, 14, 5], [-27, 3, 5.5], [-1, -10, 4]];
      const inT = (x: number, z: number) => Math.max(...terr.map(([a, b, r]) => smooth(r, r * 0.7, Math.hypot(x - a, z - b) + t.blob(x, z, 2.5, 3, 41) * 2)));
      t.terrace({ step: 0.3, area: inT, sharp: 0.9, wobble: 0.1 });
      t.tint((p, c) => {
        const a = inT(p.x, p.z) * (p.h > 0.2 ? 1 : 0);
        if (a <= 0) return c;
        const v = p.h / 0.3;
        const f = v - Math.floor(v);
        const id = Math.abs(Math.sin(Math.floor(v) * 37.7 + Math.floor((p.x + p.z * 0.4) / 1.3) * 91.3) * 437.5) % 1;
        const autumn = east(p.x, p.z);
        const water = id > 0.55 && autumn < 0.5;
        let col = water ? [0.42, 0.58, 0.6] : id > 0.28 ? [0.45, 0.57, 0.22] : [0.66, 0.62, 0.28];
        if (autumn > 0.5) col = id > 0.5 ? [0.72, 0.54, 0.2] : [0.56, 0.38, 0.17];
        const rim = f < 0.14 || f > 0.9;
        if (rim) col = autumn > 0.5 ? [0.4, 0.27, 0.12] : [0.3, 0.36, 0.15];
        return [c[0] + (col[0]! - c[0]) * a, c[1] + (col[1]! - c[1]) * a, c[2] + (col[2]! - c[2]) * a];
      });

      t.clear((x, z) => 1 - inT(x, z));

      // pale ground under the towns, so that the dark tile roofs read against it
      for (const [a, b, r] of [[7.4, -1.6, 5.2], [-4.5, 17.5, 3.8], [-7, 25.5, 2.4], [25.2, -3.3, 3], [-36.6, 10.8, 2.6], [7, -30.6, 2]] as const)
        t.layer('sand', (p) => smooth(r, r * 0.8, Math.hypot(p.x - a, p.z - b) + t.blob(p.x, p.z, 2, 3, 51) * 1.2) * smooth(0.05, 0.2, p.shore), { colors: ['#9c8661', '#b9a17a', '#cdb78d', '#dcc9a2'] });

      // streets of the capital and the great roads
      for (let i = -3; i <= 3; i++) {
        t.road([[7.4 + i * 1.3, -5.5], [7.4 + i * 1.3, 2.3]], { w: 0.28, color: '#efe2bd', wiggle: 0 });
        t.road([[3.5, -1.6 + i * 1.3], [11.3, -1.6 + i * 1.3]], { w: 0.28, color: '#efe2bd', wiggle: 0 });
      }
      t.road([[7.4, 3], [4, 10], [-1, 16], [-4, 17.5]], { w: 0.4 });
      t.road([[11.5, -2], [18, 3], [21, -3], [23, -8], [25, -9]], { w: 0.4 });
      t.road([[-4, 17], [-12, 9], [-24, 7], [-34, 8], [-40, 9]], { w: 0.4 });
      t.road([[-4, 19], [-6, 22], [-7, 25]], { w: 0.35 });
      t.road([[15, 1], [21, 7], [27, 13]], { w: 0.3 });
      t.road([[6, -7], [5, -14], [7, -23], [7, -29]], { w: 0.3, color: '#9b9488' });

      const free: [number, number, number][] = [[26, -10.5, 5.8], [7.4, -1.6, 6], [-4.5, 17.5, 4.8], [-7, 25.5, 2.8], [27, 13.5, 2.6], [7, -30.5, 2.6], [-41, 8, 4.6], [-37, -18, 2.2], [11.5, 35.5, 2]];
      t.clear((x, z) => Math.min(...free.map(([a, b, r]) => smooth(r * 0.8, r * 1.15, Math.hypot(x - a, z - b)))));

      for (const [n, lat, lon] of [['azuchi', 35.156, 136.141], ['kyoto', 35.01, 135.768], ['osaka', 34.687, 135.526], ['sakai', 34.573, 135.483], ['iga', 34.766, 136.13], ['yoshino', 34.368, 135.858], ['himeji', 34.839, 134.694], ['takeda', 35.3, 134.829], ['obama', 35.496, 135.746]] as const) console.log(n, P(lat, lon).map((v) => v.toFixed(1)).join(' '));
    },
  },
});
