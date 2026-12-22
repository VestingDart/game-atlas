import { defineBake, smooth, clamp, polyDist, spline, lineDist, type Pt, type Sculpt } from '../lib/index.ts';
import { sample } from '../lib/grid.ts';
import { ALEXANDRIA, CANAL, DAMIETTA, KROKODILOPOLIS, KYRENE, MEMPHIS, MIDDLE, NILE, PHAROS, PYRAMIDS, ROSETTA, SIWA, SPHINX, from } from '../../src/worlds/acorigins/map.ts';

const DELTA: Pt[] = [[10, 3], [5, -4], [-1, -11], [-9, -19], [-11, -23], [-6, -29], [4, -28], [14, -30], [27, -27], [28, -22], [21, -12], [16, -5], [13, 2]];
const ARMS = [NILE, ROSETTA, DAMIETTA, MIDDLE];
const SITES: [Pt, number, number?][] = [
  [[-6.5, 4.5], 16, 1.1],
  [SPHINX, 3.4, 1.0],
  [[MEMPHIS[0] - 1, MEMPHIS[1] + 4], 4.2, 0.6],
  [ALEXANDRIA, 3.8, 0.45],
  [KROKODILOPOLIS, 2.3, 0.5],
  [SIWA, 3.6, 0.5],
  [KYRENE, 3.0],
];

const lines = ARMS.map((a) => spline(a, 0.6));
/** distance to the nearest arm of the Nile */
const nile = (x: number, z: number) => Math.min(...lines.map((l) => lineDist(x, z, l).d));

/** Stretches the surveyed sheet into the illustrated one, see map.ts. */
function redraw(t: Sculpt): void {
  const src = Float32Array.from(t.H);
  t.each((x, z, i) => {
    const [lat, lon] = from(x, z);
    const [sx, sz] = t.at(lat, lon);
    let h = sample(src, t.n, (sx + 50) / t.cell, (sz + 50) / t.cell);
    // the depressions of the western desert lie below sea level and the lakes are drawn by hand
    if (lat < 30.55 && h < 0.3) h = 0.3;
    t.H[i] = h;
  });
}

export default defineBake({
  main: {
    seed: 49,
    geo: { lat: 30.4, lon: 27.2, km: 1200 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 3.6, curve: 0.9, soft: 1.0, sea: 6, base: 0.5, max: 1100 });
      redraw(t);
      const land = (x: number, z: number) => smooth(0, 0.25, t.h(x, z));

      // green hills of the Cyrenaica
      t.hills({ h: 2.4, scale: 5, ridged: true, area: (x, z) => land(x, z) * smooth(16, 7, Math.hypot((x + 41) * 0.8, z + 30)) });
      // mountains of the eastern desert and the cliffs that line the valley
      t.range([[30, 8], [37, 19], [40, 32], [46, 50]], { h: 5.2, w: 9 });
      t.range([[36, -6], [45, 3], [52, 8]], { h: 3.4, w: 7 });
      t.range([[17, 7], [18.5, 16], [19, 28], [22, 39], [23, 50]], { h: 1.9, w: 4, taper: false });
      t.range([[5, 33], [7, 40], [8, 50]], { h: 1.6, w: 4, taper: false });
      // western table mountains
      t.plateau([[-50, 26], [-40, 22], [-33, 29], [-37, 38], [-50, 36]], { h: 2.2, edge: 0.8, rough: 4 });
      t.plateau([[-31, -4], [-20, -7], [-15, -2], [-21, 4], [-30, 3]], { h: 1.6, edge: 0.7, rough: 3.5 });
      t.plateau([[-44, 0], [-39, -2], [-36, 3], [-42, 6]], { h: 1.8, edge: 0.6, rough: 2 });
      t.pillars({ area: (x, z) => smooth(9, 4, Math.hypot(x + 16, (z - 39) * 1.3)), spacing: 3.2, r: [0.35, 0.9], h: [0.6, 2.2], chance: 0.55 });

      // the great sand sea and the dune fields
      const dunes = (x: number, z: number) =>
        land(x, z) * smooth(3, 8, nile(x, z)) * clamp(smooth(19, 8, Math.hypot((x + 27) * 0.75, z - 24)) + smooth(14, 5, Math.hypot(x + 20, (z - 40) * 1.2)) + smooth(12, 4, Math.hypot(x + 4, z - 43)) + smooth(12, 5, Math.hypot(x + 24, z + 13)) + 0.12 * smooth(0, -6, x)) *
        clamp(Math.min(...SITES.map(([[sx, sz], r]) => smooth(r * 0.9, r * 1.6, Math.hypot(x - sx, z - sz))))) * smooth(-15, -8, z);
      t.dunes({ h: 1.25, scale: 4.2, dir: 25, area: dunes });
      t.dunes({ h: 0.22, scale: 1.5, dir: 45, area: dunes });

      // Nile valley and delta lie flat between the cliffs
      t.each((x, z, i) => {
        if (t.H[i]! <= 0) return;
        const d = nile(x, z);
        const k = Math.max(smooth(4.6, 2.4, d), smooth(-1.5, 1, polyDist(x, z, DELTA)));
        if (k > 0) t.H[i] = t.H[i]! + (0.28 - t.H[i]!) * k;
      });
      for (const [[x, z], r, h] of SITES) t.flatten(x, z, r, { h, edge: r * 0.55 });
      const sea = Float32Array.from(t.H);
      t.erode({ amount: 90, strength: 0.28 });
      for (let i = 0; i < sea.length; i++) if (sea[i]! < 0) t.H[i] = sea[i]!;
      for (const [[x, z], r, h] of SITES) t.flatten(x, z, r * 0.9, { h, edge: r * 0.4 });

      // Lake Moeris in the Faiyum, the salt lakes of Siwa
      t.lake([[-12, 22], [-8.5, 20], [-3.5, 21.5], [-2.5, 24], [-6, 25], [-10.5, 25]], { level: 0.2, rough: 0.8 });
      t.lake([[-40, 12], [-37.6, 11], [-36.6, 13.4], [-38.4, 15], [-40.4, 14.4]], { level: 0.25, rough: 0.7 });
      t.lake([[-32.5, 17], [-29, 16.4], [-28.4, 18.4], [-31, 19.6]], { level: 0.25, rough: 0.6 });
      t.lake([[-34.6, 10.2], [-32.6, 9.4], [-31.4, 10.8], [-33.4, 11.6]], { level: 0.25, rough: 0.4 });
      // the Nile
      t.river(NILE, { w: 2.3, start: 0.9, wiggle: 0.6, level: 0.16, bank: 1.2 });
      for (const arm of [ROSETTA, DAMIETTA]) t.river(arm, { w: 1.5, start: 1, wiggle: 0.9, level: 0.14, bank: 0.9 });
      t.river(MIDDLE, { w: 0.75, start: 1, wiggle: 1.2, level: 0.14, bank: 0.6 });
      t.river(CANAL, { w: 0.6, start: 1, wiggle: 0.7, level: 0.18, bank: 0.6 });
      // Pharos: the island and the causeway to the city
      t.each((x, z, i) => {
        const d = Math.hypot((x - PHAROS[0]) / 2.6, (z - PHAROS[1]) / 1.7) + t.noise.fbm(x, z, 4) * 0.35;
        if (d < 1) t.H[i] = Math.max(t.H[i]!, 0.15 + 0.45 * smooth(1, 0.6, d));
      }, [-19, -32, -10, -25]);
      t.each((x, z, i) => {
        if (Math.abs(x - (PHAROS[0] + 0.5)) < 0.32 && z > PHAROS[1] && z < -22) t.H[i] = Math.max(t.H[i]!, 0.22);
      }, [-16, -30, -12, -22]);
      t.cut([[-49, -49], [49, -49], [49, 49], [-49, 49]], { rough: 0 });

      // ---- colour
      t.layer('sand', undefined, { colors: ['#a26f36', '#bd8b4a', '#d3a862', '#e3c282'], scale: 1.1 });
      t.layer('sand', (p) => smooth(0.05, 0.3, t.blob(p.x, p.z, 9, 4, 1)), { colors: ['#8f5e32', '#aa7a45', '#c29458', '#d3ab70'] });
      t.layer('rock', (p) => smooth(0.1, 0.35, t.blob(p.x, p.z, 7, 4, 3)) * smooth(-0.5, -1, p.z / 10 - 4) * (1 - dunes(p.x, p.z)), { colors: ['#7d5a37', '#9d774b', '#bb9664', '#d0af7c'], alpha: 0.8 });
      t.layer('rock', (p) => smooth(0.8, 1.5, p.slope) * (1 - dunes(p.x, p.z) * 0.85), { colors: ['#6d4a2e', '#946a40', '#bb8d58', '#dcb57c'] });
      t.layer('rock', (p) => smooth(8, 4, Math.hypot(p.x + 16, (p.z - 39) * 1.3)) * smooth(0.35, 0.9, p.h), { colors: ['#a68e6a', '#c2ac86', '#d8c6a2', '#e8dabc'], alpha: 0.75 });
      // salt crust around the lakes of the desert
      t.layer('flat', (p) => Math.max(smooth(4.6, 2.6, Math.hypot(p.x + 38.6, p.z - 13)), smooth(3.6, 2, Math.hypot(p.x + 30.6, p.z - 18))) * smooth(1.6, 0.3, p.shore) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 2)), { colors: ['#d8ccb2', '#f4ecda'] });

      // the green ribbon
      const green = (x: number, z: number) => clamp(Math.max(smooth(3.9, 2.5, nile(x, z) + t.blob(x, z, 3) * 1.2), smooth(-0.6, 0.6, polyDist(x, z, DELTA) + t.blob(x, z, 2.6) * 1.4)));
      const town = (x: number, z: number) => clamp(Math.min(...SITES.map(([[sx, sz], r]) => smooth(r * 0.7, r * 1.05, Math.hypot(x - sx, z - sz)))));
      t.layer('grass', (p) => green(p.x, p.z) * town(p.x, p.z), { colors: ['#2e4a1e', '#456426', '#678030', '#8d9a3e'] });
      t.layer('fields', (p) => green(p.x, p.z) * smooth(-0.2, 0.1, t.blob(p.x, p.z, 4, 3, 7)) * town(p.x, p.z), { colors: ['#35561f', '#5f7f2c', '#93a23a', '#c6b24e'], scale: 0.7 });
      t.layer('forest', (p) => green(p.x, p.z) * Math.max(smooth(2.4, 1.2, nile(p.x, p.z)), smooth(0.12, 0.34, t.blob(p.x, p.z, 4, 3, 2))) * smooth(0.15, 0.5, p.shore) * town(p.x, p.z), { colors: ['#1c3416', '#2d4c1e', '#426528', '#608034'], plant: 'palm' });
      // oases
      const oasis = (x: number, z: number) =>
        Math.max(smooth(6.2, 4, Math.hypot(x - SIWA[0], (z - SIWA[1]) * 1.2) + t.blob(x, z, 2.4) * 2.4), smooth(2.6, 1.2, Math.min(Math.hypot((x + 7) * 0.55, z - 22.8), Math.hypot(x - 0, z - 27) * 0.8) + t.blob(x, z, 2) * 1.6));
      t.layer('grass', (p) => oasis(p.x, p.z), { colors: ['#38521f', '#587028', '#829036', '#a9a24c'] });
      t.layer('forest', (p) => oasis(p.x, p.z) * smooth(-0.15, 0.2, t.blob(p.x, p.z, 2.2, 3, 8)) * town(p.x, p.z), { colors: ['#1c3416', '#2d4c1e', '#426528', '#608034'], plant: 'palm' });
      // green rim around Lake Moeris
      const moeris = (x: number, z: number) => smooth(8, 5.5, Math.hypot((x + 7) * 0.85, z - 23));
      t.layer('grass', (p) => moeris(p.x, p.z) * smooth(2.4, 0.8, p.shore + t.blob(p.x, p.z, 1.8) * 1.2), { colors: ['#38521f', '#587028', '#829036', '#a9a24c'] });
      t.layer('forest', (p) => moeris(p.x, p.z) * smooth(1.8, 0.7, p.shore) * smooth(0.15, 0.5, p.shore) * smooth(-0.1, 0.25, t.blob(p.x, p.z, 1.8, 3, 8)) * town(p.x, p.z), { colors: ['#1c3416', '#2d4c1e', '#426528', '#608034'], plant: 'palm' });
      // Kyrenaica
      const cyr = (x: number, z: number) => smooth(14, 8, Math.hypot((x + 41) * 0.8, z + 31) + t.blob(x, z, 5) * 5);
      t.layer('grass', (p) => cyr(p.x, p.z), { colors: ['#4a5a26', '#6d7a32', '#97933f', '#bfaa58'] });
      t.layer('forest', (p) => cyr(p.x, p.z) * smooth(-0.05, 0.25, t.blob(p.x, p.z, 3.5, 3, 4)) * town(p.x, p.z), { colors: ['#20361c', '#34502a', '#4d6a34', '#6c8240'], plant: 'cyrene' });
      // beaches and city ground
      t.layer('sand', (p) => smooth(0.7, 0.25, p.shore) * smooth(-14, -18, p.z), { colors: ['#d9c08c', '#ead5a4', '#f4e4b8', '#fbefcc'] });
      t.layer('paving', (p) => Math.max(0, ...SITES.map(([[x, z], r], i) => (i === 5 || i === 0 ? 0 : smooth(r * 0.9, r * 0.6, Math.hypot(p.x - x, p.z - z))))), { colors: ['#a5875a', '#bfa070', '#d6b988', '#e8d0a0'], alpha: 0.75 });
      for (const [a, b] of [[MEMPHIS, SPHINX], [SPHINX, PYRAMIDS], [ALEXANDRIA, [-24, -16]], [[-24, -16], [-34, -24]], [[-34, -24], KYRENE], [[-24, -16], [-30, 2]], [[-30, 2], SIWA], [MEMPHIS, KROKODILOPOLIS]] as [Pt, Pt][])
        t.road([a, b], { color: '#f2dcac', w: 0.45, wiggle: 1.4 });
      t.clear((x, z) => town(x, z));
    },
  },
});
