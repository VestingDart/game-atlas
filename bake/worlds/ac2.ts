import { defineBake, smooth, clamp, type Pt } from '../lib/index.ts';

/** Northern Italy from the Alps down to Tuscany. The towns sit a little further apart than in life,
 *  and the lagoon of Venice is several times its real size so that the city has room. */
const VEN: Pt = [13, -26];
const FLO: Pt = [-9, 15];
const GIM: Pt = [-23, 24];
const MON: Pt = [-9, 31];
const FOR: Pt = [10, 4];

const ARNO: Pt[] = [[1, 12.5], [-2.5, 15], [-6.5, 17.2], [-11, 17.4], [-15.5, 19.5], [-20, 19], [-27, 18]];
const PO: Pt[] = [[-49, -21], [-36, -18], [-24, -19], [-12, -16], [0, -13.5], [11, -12], [24, -11]];

const APENNINE: Pt[] = [[-46, -8], [-33, -3], [-20, 2], [-9, 6], [0, 9], [6, 18], [13, 27], [23, 36], [30, 46]];

const lagoon = (x: number, z: number) => Math.hypot((x - VEN[0]) / 15.5, (z - VEN[1]) / 11.5);

export default defineBake({
  main: {
    seed: 17,
    geo: { lat: 44.4, lon: 11.7, km: 400 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 6.6, curve: 0.85, soft: 0.8, sea: 5, base: 0.35 });
      // soft Tuscan hills south of the Apennines
      const tuscany = (x: number, z: number) => smooth(1.1, 0.6, Math.hypot((x + 14) / 22, (z - 25) / 15));
      t.add((x, z, h) => (h > 0.15 ? tuscany(x, z) * (t.blob(x, z, 4.5, 3, 4) * 0.5 + 0.5) * 1.1 : 0));
      t.range(APENNINE, { h: 3.0, w: 6.5, rough: 0.75 });
      // the lagoon: shallow water, open towards the Adriatic behind a thin bar of islands
      t.set((x, z, h) => {
        const d = lagoon(x, z) + t.blob(x, z, 5, 4, 2) * 0.24;
        const w = smooth(1.12, 0.96, d);
        return w > 0 ? h * (1 - w) + -0.42 * w : h;
      });
      t.set((x, z, h) => {
        // Lido and Pellestrina
        const u = 27.4 - (z + 24) * (z + 24) * 0.012 + t.blob(x, z, 3, 3, 8) * 0.5;
        const gap = Math.abs(z + 30) < 0.8 || Math.abs(z + 19.5) < 0.7;
        const d = Math.abs(x - u);
        if (z > -37 && z < -15.5 && !gap && d < 0.9) return Math.max(h, 0.22 * smooth(0.9, 0.3, d));
        // everything east of the bar is open sea
        if (x > u + 0.9 && z < -15) return Math.min(h, -0.6 - smooth(0, 9, x - u) * 4);
        return h;
      });
      for (const [p, r, h] of [[GIM, 2.7, 1.9], [MON, 3.6, 1.5]] as const) {
        t.peak(p[0], p[1], { h: h * 0.7, r: r * 2.2, sharp: 1.3, rough: 0.2 });
        t.flatten(p[0], p[1], r, { h: Math.max(1.4, t.h(p[0], p[1])), edge: 2.6 });
      }
      t.flatten(FLO[0], FLO[1], 6.2, { h: 0.9, edge: 3 });
      t.flatten(FOR[0], FOR[1], 3.8, { h: 0.55, edge: 3 });
      t.erode({ amount: 130, strength: 0.32, area: (x, z) => smooth(0.95, 1.25, lagoon(x, z)) });
      t.flatten(FLO[0], FLO[1], 5.6, { h: 0.9, edge: 2 });
      t.flatten(FOR[0], FOR[1], 3.2, { h: 0.55, edge: 2 });
      t.river(ARNO, { w: 1.25, start: 0.4, wiggle: 0.35, bank: 1.2 });
      t.river(PO, { w: 1.3, start: 0.45, wiggle: 0.8 });
      t.sheet(1.4);

      t.layer('grass', undefined, { colors: ['#59622a', '#80873c', '#aa9d4c', '#c9b066'] });
      // farmland of the Po plain and the Tuscan valleys
      t.layer('fields', (p) => smooth(0.75, 0.4, p.slope) * smooth(2.0, 1.1, p.h) * clamp(0.75 + t.blob(p.x, p.z, 8, 3, 1)) * smooth(0.3, 1.2, p.shore) * smooth(9, -4, p.z + t.blob(p.x, p.z, 6) * 6), { colors: ['#63702e', '#87893d', '#a39346', '#ae8a4a'], scale: 0.8, alpha: 0.82 });
      // marshes around the lagoon
      t.layer('swamp', (p) => (p.h > 0 ? smooth(1.45, 1.1, lagoon(p.x, p.z)) : 0), { colors: ['#39492a', '#55653a', '#79814a', '#98975a'] });
      t.layer('grass', (p) => smooth(-0.1, 0.25, t.blob(p.x, p.z, 5.5, 3, 3)) * tuscany(p.x, p.z), { colors: ['#747032', '#a08a3c', '#c2a04e', '#d8b866'] });
      t.layer('dirt', (p) => tuscany(p.x, p.z) * smooth(0.28, 0.45, t.blob(p.x, p.z, 3.2, 3, 6)), { colors: ['#7a4a2a', '#a8673a', '#c4854c', '#d39a5c'] });
      // woods: oak and chestnut on the slopes of the Apennines
      t.layer('forest', (p) => clamp(smooth(1.0, 2.1, p.h) + smooth(0.5, 0.9, p.slope) * 0.6) * smooth(3.9, 3.0, p.h) * smooth(1.9, 1.3, p.slope) * (0.75 + t.blob(p.x, p.z, 6, 3, 7) * 0.6), { colors: ['#232f17', '#3a4a22', '#566230', '#7c7b39'], plant: 'broad' });
      t.layer('forest', (p) => smooth(0.3, 0.45, t.blob(p.x, p.z, 4.5, 3, 9)) * smooth(1.3, 0.8, p.slope) * smooth(0.35, 0.9, p.shore) * (p.h < 3 ? 1 : 0), { colors: ['#2c3819', '#465328', '#667038', '#8a8440'], plant: 'olive' });
      t.layer('rock', (p) => smooth(1.35, 2.0, p.slope) + smooth(3.8, 4.8, p.h) * 0.8, { colors: ['#4a433c', '#726757', '#9b8d77', '#bdb098'] });
      t.layer('snow', (p) => smooth(4.3, 5.1, p.h + t.blob(p.x, p.z, 2, 3) * 0.5 - smooth(-14, -4, p.z) * 1.4));
      t.layer('sand', (p) => smooth(0.8, 0.2, p.shore) * smooth(0.6, 0.3, p.slope) * smooth(0.6, 0.2, p.h), { colors: ['#9a855e', '#c2ab7c', '#ddc99c', '#ecdcb6'] });
      t.layer('swamp', (p) => smooth(5.5, 3.5, Math.hypot(p.x - FOR[0] - 1, p.z - FOR[1])) * smooth(0.0, 0.25, t.blob(p.x, p.z, 2.2, 3, 11)), { colors: ['#25331f', '#3c4a2a', '#5d6436', '#7e7a42'] });
      t.layer('sand', (p) => smooth(1.18, 1.02, lagoon(p.x, p.z)) * (p.h > 0 ? 1 : 0), { colors: ['#7a7650', '#9a9060', '#b6a878', '#cabc8e'] });
      t.layer('sand', (p) => (p.h <= 0 ? smooth(1.15, 0.9, lagoon(p.x, p.z)) : 0), { colors: ['#4e6a52', '#5d7a5a', '#6d8660', '#7c9268'] });
      // vineyards in stripes
      t.tint((p, c) => {
        for (const [vx, vz, a, rx, rz] of VINES) {
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const u = (p.x - vx) * ca + (p.z - vz) * sa;
          const v = -(p.x - vx) * sa + (p.z - vz) * ca;
          if (Math.abs(u) > rx || Math.abs(v) > rz) continue;
          const row = (((v / 0.55) % 1) + 1) % 1;
          return row < 0.5 ? [0.24, 0.28, 0.12] : [0.68, 0.5, 0.3];
        }
        return c;
      });
      // roads between the towns
      const road = (a: Pt[]) => t.road(a, { w: 0.42, color: '#d8c49a', alpha: 0.85 });
      road([[FLO[0], FLO[1] + 5], [-12, 23], [-10.5, 27], MON]);
      road([[FLO[0] - 4, FLO[1] + 3.5], [-17, 22], GIM]);
      road([GIM, [-18, 29], MON]);
      road([[FLO[0] + 5, FLO[1] - 2], [0, 9], [4, 6], FOR]);
      road([FOR, [8, -4], [3, -11], [1, -16]]);
      road([MON, [-6, 37], [2, 43], [8, 49]]);
      t.clear((x, z) => {
        let f = smooth(0.95, 1.2, lagoon(x, z));
        for (const [p, r] of [[FLO, 6], [GIM, 3], [MON, 3.8], [FOR, 3.2]] as const) f *= smooth(r - 0.4, r + 0.6, Math.hypot(x - p[0], z - p[1]));
        return f;
      });
    },
  },
  rom: {
    seed: 5,
    n: 512,
    async sculpt(t) {
      t.set(() => 0.8);
      t.hills({ h: 0.7, scale: 6 });
      t.flatten(0, 0, 6, { h: 1.0, edge: 2 });
      t.river([[-3, -12], [-5, -5], [-2.5, -1.5], [-5, 3], [-3, 12]], { w: 1.2, wiggle: 0.2, start: 0.9 });
      t.cut([[-10, -8], [-3, -10.5], [7, -9], [10.5, -2], [9, 7], [1, 9.5], [-8, 8], [-11, 1]], { rough: 0.8, smoothPath: true });
      t.layer('grass', undefined, { colors: ['#59622a', '#80873c', '#aa9d4c', '#c9b066'] });
      t.layer('city', (p) => smooth(6.6, 5.2, Math.hypot(p.x * 0.85, p.z)), { colors: ['#6b4c34', '#976b48', '#b8895c', '#d2ab76'] });
      t.layer('rock', (p) => smooth(1.4, 2.0, p.slope), { colors: ['#4a433c', '#726757', '#9b8d77', '#bdb098'] });
    },
    out: { g: 161, tex: 512 },
  },
});

/** centre x, z, direction, half length, half width. Also used for the vine rows in the scene. */
const VINES = [
  [-17, 19, 0.4, 2.4, 1.7],
  [-27, 29, -0.5, 2.6, 1.9],
  [-16, 32.5, 0.15, 2.4, 1.8],
  [-2.5, 27, -0.35, 2.6, 1.9],
  [-19, 36.5, 0.6, 2.2, 1.5],
  [-2, 36, 0.3, 2.2, 1.6],
] as const;
