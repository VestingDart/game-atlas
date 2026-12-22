import { defineBake, smooth, clamp, shoal, type Sculpt } from '../lib/index.ts';
import { loadDem } from '../lib/dem.ts';
import { blur, edt } from '../lib/grid.ts';
import { AKKON, ARSUF, BARADA, DAMASCUS, GEO, JERUSALEM, MASYAF, RIVER, TOWERS, VILLAGES } from '../../src/worlds/ac1/shape.ts';

/**
 * Real relief of the Levant. The Jordan rift lies below sea level, so land and sea are told apart by hand there
 * and the two lakes are laid in afterwards.
 */
async function levant(t: Sculpt): Promise<void> {
  t.geo = GEO;
  const { n, cell } = t;
  const raw = await loadDem(GEO, n);
  const inland = (i: number) => (i % n) * cell - 50 > -4;
  const land = Array.from(raw, (v, i) => (i % n) * cell - 50 > -30 && (v > 0.8 || inland(i)));
  const off = edt((i) => land[i]!, n);
  const dist = edt((i) => !land[i], n);
  const e = blur(Float32Array.from(raw, (v) => Math.max(0, v)), n, Math.max(1, 0.55 / cell), 2);
  for (let i = 0; i < raw.length; i++) {
    if (land[i]) {
      const d = dist[i]! * cell;
      t.H[i] = 0.08 + 0.5 * smooth(0, 0.8, d) + 6.2 * Math.pow(Math.min(1.1, e[i]! / 2800), 0.9) * smooth(-0.1, 1.4, d);
    } else t.H[i] = shoal(off[i]! * cell, 6);
  }
}

export default defineBake({
  main: {
    seed: 1191,
    geo: GEO,
    async sculpt(t) {
      await levant(t);
      t.hills({ h: 0.6, scale: 5, ridged: true, area: (x, z) => smooth(-6, 2, x) });
      t.dunes({ h: 0.55, scale: 4.5, dir: 25, area: (x, z) => smooth(27, 37, x + t.blob(x, z, 9) * 6) });
      // the hill of the eagle: a shoulder of rock under the fortress
      t.peak(MASYAF[0], MASYAF[1] - 2, { h: 3.2, r: 13, sharp: 1.2, rough: 0.5, spurs: 2.6 });
      t.range([[-3, -44], [-6, -30], [-8, -20]], { h: 3.2, w: 6 });
      t.range([[10, -34], [15, -24], [18, -17]], { h: 2.6, w: 6 });
      t.erode({ amount: 170, strength: 0.42 });
      t.flatten(MASYAF[0], MASYAF[1], 8.5, { h: 2.1, edge: 3.5 });
      t.flatten(DAMASCUS[0], DAMASCUS[1], 7.5, { h: 1.3, edge: 3 });
      t.flatten(JERUSALEM[0], JERUSALEM[1], 7.2, { h: 2.2, edge: 3 });
      t.flatten(AKKON[0] + 1.6, AKKON[1], 4.2, { h: 0.7, edge: 1.5 });
      t.flatten(ARSUF[0] + 2, ARSUF[1], 4, { h: 0.65, edge: 2 });
      for (const [x, z] of VILLAGES) t.flatten(x, z, 1.8, { edge: 1.4 });
      for (const [x, z] of TOWERS) t.flatten(x, z, 0.8, { edge: 1 });
      t.cut([[-34, -46], [46, -46], [46, 47], [-34, 47]], { rough: 0.15 });
      t.river(RIVER, { w: 1.3, start: 0.35 });
      t.river(BARADA, { w: 0.9, start: 0.5 });
      t.lake([[2.0, 10.6], [3.9, 11.4], [3.7, 14.4], [2.4, 15.6], [1.2, 13.4]], { rough: 0.3, shore: 1.2 });
      t.lake([[11.6, 34.5], [13.4, 36], [12.8, 41], [11.8, 45], [10, 44], [10.6, 39], [10.4, 36]], { rough: 0.5, shore: 1.5 });
      t.lake([[-0.4, 4], [0.6, 4.4], [0.2, 5.8], [-0.7, 5.2]], { rough: 0.2, shore: 0.8 });
      t.slump(2.2, 4);

      // --- paint: bleached ochre and bone
      const east = (x: number, z: number) => smooth(24, 36, x + t.blob(x, z, 11) * 8);
      t.layer('dirt', undefined, { colors: ['#7a6544', '#9d855a', '#b9a074', '#d0bb90'] });
      t.layer('grass', (p) => smooth(4, -6, p.x + t.blob(p.x, p.z, 8) * 7) * 0.9, { colors: ['#4d5236', '#6d6c45', '#8d8257', '#a99a6c'] });
      t.layer('grass', (p) => smooth(0.02, 0.35, t.blob(p.x, p.z, 5, 3, 1)) * (1 - east(p.x, p.z)) * 0.75, { colors: ['#63603c', '#847a4e', '#a29062', '#bca877'] });
      t.layer('sand', (p) => east(p.x, p.z), { colors: ['#a5875a', '#c2a270', '#d8bc8a', '#e6d0a4'] });
      t.layer('rock', (p) => Math.max(smooth(0.55, 1.1, p.slope), smooth(2.2, 3.6, p.h + t.blob(p.x, p.z, 4) * 0.8)), { colors: ['#6c6258', '#948873', '#baad93', '#d9cfb8'] });
      t.layer('snow', (p) => smooth(5.0, 5.9, p.h + t.blob(p.x, p.z, 3) * 0.6) * smooth(1.8, 1.0, p.slope), { colors: ['#a9b2bd', '#c6ccd2', '#dfe0dc', '#efece2'] });
      t.layer('forest', (p) => smooth(6, -2, p.x + p.z * 0.1) * smooth(-10, -22, p.z + t.blob(p.x, p.z, 7) * 8) * smooth(0.0, 0.3, t.blob(p.x, p.z, 4, 4, 2)) * smooth(1.5, 0.8, p.slope) * smooth(0.3, 0.9, p.shore), { colors: ['#232e24', '#36422f', '#4f573a', '#6c6e48'], plant: 'cedar' });
      t.layer('forest', (p) => smooth(2, -8, p.x) * smooth(0.18, 0.4, t.blob(p.x, p.z, 3.5, 3, 5)) * smooth(1.3, 0.8, p.slope) * smooth(0.4, 1.2, p.shore), { colors: ['#35402a', '#505a37', '#6f7447', '#8f8c5c'], plant: 'olive' });
      // the Ghouta: the green that holds Damascus
      const oasis = (x: number, z: number) => smooth(12, 7.5, Math.hypot((x - DAMASCUS[0] - 1) / 1.15, z - DAMASCUS[1]) + t.blob(x, z, 4, 4, 3) * 4);
      t.layer('fields', (p) => oasis(p.x, p.z), { colors: ['#3d5228', '#5b7030', '#7e8a3a', '#a49c4c'] });
      t.layer('forest', (p) => oasis(p.x, p.z) * smooth(-0.15, 0.1, t.blob(p.x, p.z, 2.6, 3, 8)) * smooth(0.3, 0.8, p.shore), { colors: ['#1f3a1e', '#33542a', '#4d6c32', '#6d843c'], plant: 'oasis' });
      // green banks along the water
      t.layer('grass', (p) => smooth(1.6, 0.2, p.shore) * smooth(-5, 0, p.x) * smooth(0.5, 0.25, p.slope), { colors: ['#47572c', '#647234', '#878a40', '#a89f54'], plant: 'bank' });
      t.layer('fields', (p) => Math.max(...VILLAGES.map(([x, z]) => smooth(4, 2, Math.hypot(p.x - x, p.z - z) + t.blob(p.x, p.z, 2) * 1.5))) * smooth(0.6, 0.3, p.slope), { colors: ['#5d6032', '#8b8046', '#b39a57', '#cfb670'] });
      t.layer('sand', (p) => smooth(0.8, 0.2, p.shore) * smooth(0.7, 0.3, p.slope) * smooth(1.0, 0.5, p.h) * smooth(2, -4, p.x), { colors: ['#b7a27a', '#d2bf96', '#e4d4ad', '#efe4c4'] });
      for (const [x, z, r] of [[...DAMASCUS, 6], [...JERUSALEM, 6.6], [AKKON[0] + 1.5, AKKON[1], 3.8]] as const)
        t.layer('paving', (p) => smooth(r, r - 1.2, Math.hypot(p.x - x, p.z - z) + t.blob(p.x, p.z, 2) * 0.8), { colors: ['#857660', '#a39378', '#bcae92', '#d3c7ab'], alpha: 0.9 });

      const road = { w: 0.42, color: '#ead9b0', alpha: 0.8, wiggle: 0.7 };
      t.road([MASYAF, [1, -11], [3, 1], [6, 8], [9, 9], [8, 18], [5, 23], JERUSALEM], road);
      t.road([[3, 1], [-3, -2], [-7, 7], AKKON], road);
      t.road([[6, 8], [14, 6], [18, 2], DAMASCUS], road);
      t.road([AKKON, [-10, 24], ARSUF, [-5, 35], JERUSALEM], road);
      t.road([DAMASCUS, [32, -6], [46, -9]], road);
      t.road([MASYAF, [13, -12], [20, -5], DAMASCUS], road);
      t.clear((x, z) => clamp(Math.min(
        smooth(8.5, 10, Math.hypot(x - MASYAF[0], z - MASYAF[1])), smooth(5, 6.2, Math.hypot(x - DAMASCUS[0], z - DAMASCUS[1])), smooth(6.5, 7.5, Math.hypot(x - JERUSALEM[0], z - JERUSALEM[1])),
        smooth(3.6, 4.6, Math.hypot(x - AKKON[0] - 1.5, z - AKKON[1])), smooth(3, 4, Math.hypot(x - ARSUF[0] - 2, z - ARSUF[1])),
        ...VILLAGES.map(([vx, vz]) => smooth(1.6, 2.6, Math.hypot(x - vx, z - vz))), ...TOWERS.map(([vx, vz]) => smooth(0.8, 1.6, Math.hypot(x - vx, z - vz))))));
    },
  },
});
