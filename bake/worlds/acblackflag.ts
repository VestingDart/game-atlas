import { defineBake, smooth, clamp, lerp, polyDist, spline, type Pt } from '../lib/index.ts';

/** Black Flag: a freely drawn Caribbean, islands much too large, the water is the star. */

/** [outline, ruggedness of the coast] */
const ISLANDS: [Pt[], number][] = [
  // Cuba
  [[[-35, -7], [-31, -11.5], [-28, -16], [-22, -18.5], [-14, -14.5], [-5, -12], [3, -9], [12, -5], [19, 0], [25, 4.5], [20, 8.5], [12, 7], [6, 8.5], [5, 4], [-2, 1], [-9, -2], [-14, -7], [-18, -6], [-23, -11], [-29, -8], [-33, -4.5]], 1.7],
  // Jamaica
  [[[-4, 21], [0, 17.5], [8, 17], [14, 19], [21, 23], [17, 27.5], [10, 28], [3, 26.5], [-3, 25]], 1.6],
  // Hispaniola, only a corner
  [[[33, 9], [39, 5.5], [47, 7], [47, 24], [42, 22], [36, 23.5], [31, 19.5], [38, 17], [32, 13.5]], 1.8],
  // Great Inagua
  [[[27, -6], [32, -7.5], [36, -5], [35, -0.5], [32, -1], [31.5, -3], [29.5, -1], [26.5, -2.5]], 0.9],
  // Yucatan
  [[[-47, -10], [-41, -9], [-37.5, -3], [-39, 2], [-36.5, 6], [-39.5, 11], [-38.5, 16], [-42, 20], [-47, 19]], 1.3],
  // Andros
  [[[-6, -29], [-2, -30], [-1, -25], [1.5, -21], [-1, -19], [-4, -22.5]], 1.1],
  // New Providence with Nassau
  [[[5, -27], [9, -29], [14, -27.5], [14.5, -24], [10, -22.5], [6, -23.5]], 0.9],
  // Andreas
  [[[20, -20], [24, -21], [25, -17], [22, -15.5], [19, -17]], 0.8],
  // Long Bay
  [[[25, 29], [29, 27], [33, 29], [33.5, 33], [31, 34], [30, 31], [28, 33], [24.5, 32]], 0.9],
  // Eleuthera, Grand Bahama, Abaco, Cat Island
  [[[17, -36], [20, -35], [21, -31], [23.5, -27], [22, -26.5], [19, -31]], 0.8],
  [[[-9, -39], [-3, -40.5], [3, -39.5], [2, -37.5], [-4, -37.8], [-9, -37]], 0.9],
  [[[7, -41], [10, -43], [14, -39], [13, -35], [11.5, -38]], 0.8],
  [[[28, -24], [30, -23.5], [33, -18], [31, -18]], 0.7],
  // Caymans
  [[[-17, 12], [-14.5, 11.3], [-13, 13], [-15.5, 13.8]], 0.5],
  [[[-5, 9.5], [-2.5, 9], [-2, 11], [-4.5, 11.3]], 0.5],
];

/** little cays: x, z, r */
const CAYS: [number, number, number][] = [
  [-16, -26, 1.3], [-12, -31, 0.9], [-20, -34, 1.6], [0, -33, 1.1], [3, -17, 1.0], [8, -17.5, 0.8], [16, -19, 1.2], [27, -33, 1.7], [33, -38, 1.0], [36, -28, 1.3], [40, -16, 1.0], [39, -10, 0.8],
  [18, -10, 1.0], [23, -8, 0.7], [-23, 3, 1.1], [-27, 6, 0.7], [-10, 6, 0.9], [13, 12, 0.8], [26, 15, 1.2], [-33, -20, 1.2], [-41, -22, 1.6], [-29, -28, 1.0], [-8, -16.5, 0.8],
  [38, 33, 1.2], [15, 38, 1.5], [-34, 14, 0.9], [4, 40, 0.8], [-40, 32, 1.4], [42, -40, 1.5], [-30, 40, 1.0], [24, 41, 0.9],
];

export default defineBake({
  main: {
    seed: 1715,
    out: { far: 89 },
    sculpt(t) {
      // ---- relief first, the coast keeps what lies inland
      t.hills({ h: 0.7, scale: 7 });
      t.range([[13, 4], [17, 5.5], [22, 5]], { h: 6, w: 5 });
      t.range([[-3, -4], [3, -2], [8, 0]], { h: 3.6, w: 4.5 });
      t.range([[-30, -12], [-24, -13.5]], { h: 3, w: 3.6 });
      t.range([[2, 21], [8, 22], [14, 22.5]], { h: 4.2, w: 5 });
      t.peak(16, 22.5, { h: 4.5, r: 5, sharp: 1.5 });
      t.range([[35, 11], [41, 13], [46, 16]], { h: 8, w: 7 });
      t.peak(29.5, 30, { h: 2.4, r: 3.4 });

      const polys = ISLANDS.map(([p, rough]) => ({ p: spline(p, 0.8, true), rough }));
      t.set((x, z, h) => {
        let s = -99;
        const n = t.noise.fbm(x / 4.5 + 3.1, z / 4.5 + 8.7, 5);
        for (const o of polys) s = Math.max(s, polyDist(x, z, o.p) + n * o.rough);
        for (const [cx, cz, r] of CAYS) s = Math.max(s, r - Math.hypot(x - cx, z - cz) + n * 0.9);
        if (s > 0) return 0.06 + 0.3 * smooth(0, 0.7, s) + h * smooth(0.2, 3.2, s) + 0.35 * smooth(0.5, 3, s);
        const d = -s;
        // wide turquoise shelf, then the drop
        let depth = 0.12 + Math.min(d, 2.6) * 0.34 + 5.5 * smooth(2.6, 9.5, d);
        // Bahama banks and patch reefs
        const bank = smooth(-9, -20, z + t.blob(x, z, 9) * 6) * smooth(-28, -14, x) * smooth(47, 36, x) * smooth(0.05, 0.4, t.blob(x, z, 8, 3, 2) + 0.28);
        depth = lerp(depth, 0.95 + t.blob(x, z, 3.5, 3, 5) * 0.6, bank);
        const reef = smooth(0.34, 0.55, t.blob(x, z, 2.6, 4, 9)) * smooth(7, 3, d) * smooth(0.6, 1.6, d);
        depth = lerp(depth, 0.22, reef);
        return -Math.max(0.09, depth);
      });

      t.flatten(-24, -15.5, 3.6, { h: 0.6, edge: 1.6 });
      t.flatten(11.5, 25, 2.8, { h: 0.6, edge: 1.5 });
      t.flatten(7, 23.5, 1.6, { h: 1.0, edge: 1.2 });
      t.flatten(10, -25, 2.6, { h: 0.5, edge: 1.2 });
      t.flatten(-39, 6, 2.6, { h: 2.6, edge: 0.7 });
      t.flatten(30, -4.5, 1.8, { h: 0.7, edge: 1.2 });
      t.flatten(22, -18, 2, { h: 0.6, edge: 0.8 });
      t.flatten(2, 21.5, 1.6, { h: 2.4, edge: 1.2 });
      t.erode({ amount: 160, strength: 0.4, area: (x, z) => smooth(0.8, 2, t.h(x, z)) });

      // ---- paint
      t.layer('grass', undefined, { colors: ['#35602a', '#4f7c2e', '#739a3a', '#9cb452'] });
      t.layer('forest', (p) => smooth(0.45, 0.9, p.h) * smooth(0.5, 1.4, p.shore) * smooth(-0.35, 0.1, t.blob(p.x, p.z, 5, 3, 3)), { colors: ['#123a1f', '#1f5128', '#346a2c', '#558a36'], plant: 'jungle' });
      t.layer('rock', (p) => smooth(1.0, 1.7, p.slope), { colors: ['#5a4e3c', '#80704f', '#a5946d', '#c9ba93'] });
      t.layer('sand', (p) => smooth(1.0, 0.35, p.shore + t.blob(p.x, p.z, 3) * 0.3) * smooth(1.4, 0.7, p.h), { colors: ['#c2a368', '#dcc187', '#eed9a4', '#f6e7bd'] });
      // palm belt just behind the beach
      t.layer('grass', (p) => smooth(0.5, 0.8, p.shore) * smooth(1.8, 1.1, p.shore) * smooth(1.2, 0.8, p.h) * smooth(-0.1, 0.25, t.blob(p.x, p.z, 4, 3, 7)), { colors: ['#4d7a2c', '#6f9436', '#96ae46', '#b9c266'], plant: 'palm' });
      // cane fields around Kingston
      for (const [x, z, r] of [[5.5, 24.5, 1.9], [15, 24.5, 1.8], [10, 21, 1.7], [1, 24, 1.3]] as const)
        t.layer('fields', (p) => smooth(r, r - 0.4, Math.max(Math.abs(p.x - x), Math.abs(p.z - z) * 1.25)) * smooth(0.6, 0.9, p.shore) * smooth(1.2, 0.8, p.slope), { colors: ['#6d7a2a', '#93a03a', '#bdbb52', '#8a6a38'], plant: 'cane', scale: 0.6, edge: 0 });
      for (const [x, z, r] of [[-24, -15.5, 3.4], [11.5, 25.4, 2.4], [-39, 6, 2.2]] as const)
        t.layer('paving', (p) => smooth(r, r - 0.8, Math.hypot(p.x - x, p.z - z)) * smooth(0.2, 0.6, p.shore) * 0.85, { colors: ['#9a8763', '#b9a67c', '#d0bd90', '#e2d2a8'] });
      t.layer('dirt', (p) => smooth(2.8, 1.8, Math.hypot(p.x - 10, p.z + 25)) * smooth(0.5, 0.9, p.shore), { colors: ['#9c8056', '#b89a6a', '#d0b482', '#e2c896'] });
      t.road([[-23, -14], [-14, -10], [-4, -7], [6, -2], [15, 2]], { w: 0.3, color: '#c4a56c' });
      t.road([[11.5, 24], [7, 23.5], [2, 21.5]], { w: 0.3, color: '#c4a56c' });
      t.clear((x, z) => clamp(smooth(2.8, 4, Math.hypot(x + 24, z + 15.5)) * smooth(2, 3, Math.hypot(x - 11.5, z - 25)) * smooth(1.4, 2.2, Math.hypot(x - 7, z - 23.5)) * smooth(2, 2.8, Math.hypot(x - 10, z + 25)) * smooth(2.2, 3, Math.hypot(x + 39, z - 6)) * smooth(1.6, 2.4, Math.hypot(x - 30, z + 4.5)) * smooth(1.8, 2.6, Math.hypot(x - 22, z + 18)) * smooth(1.5, 2.3, Math.hypot(x - 2, z - 21.5)) * smooth(1.5, 2.2, Math.hypot(x - 28.5, z - 30)) * smooth(1.2, 2, Math.hypot(x - 29.2, z - 31.8)) * smooth(1, 1.8, Math.hypot(x + 32.5, z + 7.3))));
    },
  },
});
