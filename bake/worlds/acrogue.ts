import { defineBake, smooth, clamp, polyDist, spline, shoal, type Pt } from '../lib/index.ts';

/** Rogue: a freely drawn North Atlantic. Frozen fjords in the north, the autumn river valley in the south west. */

const NORTH: Pt[] = [[-47, -47], [-20, -49], [10, -47], [47, -48], [48, -33], [40, -31], [34, -39], [29, -29], [21, -32], [15, -41], [9, -30], [0, -33], [-7, -43], [-11, -30], [-22, -29], [-28, -39], [-33, -27], [-47, -24]];
const VALLEY: Pt[] = [[-47, -8], [-37, -12], [-26, -10], [-15, -5], [-9, 4], [-6, 13], [-9, 21], [-13, 26], [-14, 32], [-18, 37], [-23, 34], [-28, 36], [-37, 39], [-47, 34]];
const COLONY: Pt[] = [[22, 17], [29, 12], [39, 14], [47, 8], [48, 38], [38, 40], [29, 35], [23, 30], [26, 26], [22, 22]];
const ANTICOSTI: Pt[] = [[-11, -19], [-4, -23], [6, -21], [12, -16], [5, -14], [-5, -14]];
const ISLES: [number, number, number][] = [[17, -12, 2.0], [31, -18, 2.6], [40, -8, 1.6], [-38, -18, 2.2], [-27, -19, 1.2], [38, 2, 1.1], [-3, 40, 1.3], [17, 41, 1.7], [44, -22, 1.4], [-44, 44, 1.6]];
export const HUDSON: Pt[] = [[-27, -9], [-21, -3], [-24, 4], [-20, 11], [-23, 19], [-20.5, 26], [-23, 32], [-23.5, 38]];

export default defineBake({
  main: {
    seed: 1756,
    out: { far: 81 },
    sculpt(t) {
      t.hills({ h: 0.9, scale: 7 });
      // northern ranges, split by the fjords
      t.range([[-45, -36], [-36, -35], [-30, -44]], { h: 9, w: 9 });
      t.range([[-24, -35], [-16, -38], [-11, -45]], { h: 11, w: 9 });
      t.range([[-3, -40], [5, -38], [10, -45]], { h: 9.5, w: 8 });
      t.range([[18, -43], [25, -37], [30, -44]], { h: 10, w: 9 });
      t.range([[37, -42], [45, -38]], { h: 8, w: 8 });
      t.range([[-6, -19], [3, -18]], { h: 3.6, w: 4 });
      // highlands on both banks of the Hudson
      t.range([[-33, -4], [-29, 4], [-30, 14], [-28, 22]], { h: 6, w: 6.5 });
      t.range([[-14, 0], [-13, 7], [-14, 13]], { h: 4.4, w: 5 });
      t.range([[-42, 2], [-39, 14], [-42, 26]], { h: 5, w: 7 });
      t.range([[33, 20], [40, 24], [44, 32]], { h: 4.5, w: 6.5 });
      t.peak(31, -18.5, { h: 2.6, r: 3 });

      const polys = ([[NORTH, 2.6], [VALLEY, 1.8], [COLONY, 2], [ANTICOSTI, 1.5]] as const).map(([p, rough]) => ({ p: spline(p, 0.8, true), rough }));
      t.set((x, z, h) => {
        let s = -99;
        const n = t.noise.fbm(x / 4.5 + 3.1, z / 4.5 + 8.7, 5);
        for (const o of polys) s = Math.max(s, polyDist(x, z, o.p) + n * o.rough);
        for (const [cx, cz, r] of ISLES) s = Math.max(s, r - Math.hypot(x - cx, z - cz) + n * 1.2);
        if (s > 0) return 0.06 + 0.35 * smooth(0, 0.6, s) + h * smooth(0.1, 2.6, s) + 0.45 * smooth(0.3, 2.5, s);
        return shoal(-s, 6);
      });

      t.flatten(-16.5, 29.5, 3.2, { h: 0.6, edge: 1.4 });
      t.flatten(-17.8, 34, 1.8, { h: 0.55, edge: 1 });
      t.flatten(-19, -1, 2.4, { h: 0.9, edge: 1.4 });
      t.flatten(-18, 18, 2.2, { h: 0.9, edge: 1.4 });
      t.flatten(27, 21, 2.4, { h: 0.9, edge: 1.4 });
      t.flatten(0, -34.5, 2.4, { h: 1.6, edge: 0.9 });
      t.flatten(5, -16, 1.7, { h: 0.8, edge: 1.2 });
      t.erode({ amount: 220, strength: 0.45, area: (x, z) => smooth(0.8, 2.2, t.h(x, z)) });
      t.river(HUDSON, { w: 2.8, start: 0.5, wiggle: 0.5 });
      t.slump(2.4, 4);

      // ---- paint
      const winter = (x: number, z: number) => smooth(-1, -13, z + t.blob(x, z, 8) * 5);
      const autumn = (x: number, z: number) => (1 - winter(x, z)) * smooth(2, -8, x);
      // dry autumn grass, then the dark coast of the colonies, then snow
      t.layer('grass', undefined, { colors: ['#4a3d22', '#6e5a2c', '#94783a', '#b29656'] });
      t.layer('grass', (p) => smooth(10, 20, p.x), { colors: ['#273022', '#3e4a30', '#5d6440', '#86825a'] });
      t.layer('forest', (p) => autumn(p.x, p.z) * smooth(0.35, 0.9, p.h) * smooth(0.3, 0.9, p.shore) * smooth(1.4, 0.9, p.slope), { colors: ['#4a1d10', '#7e2f14', '#b0561a', '#d0862a'], plant: 'autumn' });
      t.layer('forest', (p) => smooth(10, 20, p.x) * (1 - winter(p.x, p.z)) * smooth(0.35, 0.9, p.h) * smooth(0.3, 0.9, p.shore) * smooth(-0.3, 0.15, t.blob(p.x, p.z, 5, 3, 3)), { colors: ['#0f1c18', '#1b2e26', '#2c4232', '#46583c'], plant: 'dark' });
      t.layer('snow', (p) => winter(p.x, p.z) * smooth(1.7, 1.1, p.slope));
      t.layer('forest', (p) => winter(p.x, p.z) * smooth(0.3, 0.8, p.h) * smooth(4.5, 3, p.h) * smooth(1.1, 0.7, p.slope) * smooth(0.5, 1.2, p.shore) * smooth(-0.05, 0.3, t.blob(p.x, p.z, 6, 3, 6)), { colors: ['#31454a', '#5c7276', '#90a4a8', '#c6d4d8'], plant: 'snow' });
      t.layer('snow', (p) => smooth(4.6, 6.4, p.h + t.blob(p.x, p.z, 5)) * smooth(1.9, 1.1, p.slope));
      t.layer('rock', (p) => smooth(1.0, 1.6, p.slope), { colors: ['#23282e', '#3d454c', '#5f6970', '#8c959a'] });
      t.layer('ice', (p) => winter(p.x, p.z) * smooth(0.55, 0.15, p.shore) * smooth(1.2, 0.5, p.h));
      t.layer('rock', (p) => (1 - winter(p.x, p.z)) * smooth(0.55, 0.15, p.shore) * smooth(1.3, 0.6, p.h), { colors: ['#38342e', '#575044', '#7a705e', '#a29678'] });
      for (const [x, z, r] of [[-30, 17, 2], [-11.5, 17, 2.2], [-31, 30, 2.6], [31, 31, 1.8]] as const)
        t.layer('fields', (p) => smooth(r, r - 0.3, Math.max(Math.abs(p.x - x), Math.abs(p.z - z))) * smooth(0.5, 0.9, p.shore) * smooth(1.0, 0.6, p.slope), { colors: ['#5c4a26', '#8a6a2c', '#b08a3a', '#6e4a2a'], scale: 0.7, edge: 0 });
      t.layer('paving', (p) => smooth(3.4, 2.6, Math.hypot(p.x + 16.5, p.z - 30)) * smooth(0.2, 0.5, p.shore) * 0.9, { colors: ['#4c453c', '#6e6354', '#8c806c', '#a89c84'] });
      const road = { w: 0.34, color: '#a98e62' };
      t.road([[-16, 27], [-17, 22], [-18, 18]], road);
      t.road([[-18, 18], [-17, 10], [-18, 3], [-19, -1]], road);
      t.road([[27, 21], [34, 27], [40, 33]], road);
      for (const [x, z] of [[-18.5, -1], [-18, 18]] as const)
        t.layer('dirt', (p) => smooth(3, 2, Math.hypot(p.x - x, p.z - z) + t.blob(p.x, p.z, 2)) * smooth(0.3, 0.6, p.shore), { colors: ['#5e4c32', '#7c6642', '#9a8256', '#b49c6c'] });
      t.clear((x, z) => clamp(smooth(3.4, 4.4, Math.hypot(x + 16.5, z - 29.5)) * smooth(2, 3, Math.hypot(x + 17.8, z - 34)) * smooth(2.8, 4, Math.hypot(x + 19, z + 1)) * smooth(2.8, 4, Math.hypot(x + 18, z - 18)) * smooth(2.4, 3.4, Math.hypot(x - 27, z - 21)) * smooth(2.4, 3.2, Math.hypot(x, z + 34.5)) * smooth(1.6, 2.4, Math.hypot(x - 5, z + 16))));
    },
  },
});
