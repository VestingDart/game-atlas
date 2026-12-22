import { defineBake, smooth, clamp, polyDist, type Pt } from '../lib/index.ts';
import { AVON, CANTERBURY, GEO, JORVIK, LUNDEN, NENE, OUSE, RAVENSTHORPE, SEVERN, STONEHENGE, THAMES, TRENT, WALL, WINCESTRE } from '../../src/worlds/acvalhalla/map.ts';

/** level building ground: [place, radius, height] */
const SITES: [Pt, number, number][] = [
  [RAVENSTHORPE, 6.2, 0.95],
  [STONEHENGE, 6.4, 1.15],
  [LUNDEN, 3.8, 0.55],
  [JORVIK, 3.6, 0.6],
  [WINCESTRE, 2.8, 0.75],
  [CANTERBURY, 2.6, 0.6],
];

/** height of the wall line at x */
const wallZ = (x: number) => {
  let i = 0;
  while (i < WALL.length - 2 && x > WALL[i + 1]![0]) i++;
  const [ax, az] = WALL[i]!;
  const [bx, bz] = WALL[i + 1]!;
  return az + ((bz - az) * (x - ax)) / (bx - ax);
};

export default defineBake({
  main: {
    seed: 873,
    geo: GEO,
    async sculpt(t) {
      await t.dem(GEO, { relief: 6.4, curve: 0.72, soft: 0.9, sea: 6, base: 0.5, max: 900 });
      // France and Ireland are not part of the tale
      t.each((x, z, i) => {
        const france = x > 33 && z > 30.5 - (x - 33) * 0.5;
        const ireland = x < -40 && z < 24;
        if ((france || ireland) && t.H[i]! > -0.2) t.H[i] = -6;
      });
      const land = (x: number, z: number) => smooth(0.05, 0.4, t.h(x, z));
      // rolling ground everywhere, the survey alone is far too flat for a diorama
      t.hills({ h: 1.5, scale: 5.5, area: (x, z) => land(x, z) * (1 - 0.6 * smooth(12, 4, Math.hypot(x - 20, z + 2))) });
      t.hills({ h: 0.5, scale: 2.2, area: land });
      // the Pennines, the fells of the north west and the Welsh border
      t.range([[-6, -39], [-4, -30], [-3, -20], [-2, -12], [-3.5, -5]], { h: 2.6, w: 5 });
      t.range([[-16, -33], [-19, -30], [-18, -26]], { h: 2.8, w: 5 });
      t.range([[-20, -3], [-18, 6], [-19, 14], [-22, 19]], { h: 2.0, w: 6 });
      for (const [[x, z], r, h] of SITES) t.flatten(x, z, r, { h, edge: r * 0.55 });
      const sea = Float32Array.from(t.H);
      t.erode({ amount: 130, strength: 0.34 });
      for (let i = 0; i < sea.length; i++) if (sea[i]! < 0) t.H[i] = sea[i]!;
      for (const [[x, z], r, h] of SITES) t.flatten(x, z, r * 0.92, { h, edge: r * 0.4 });

      // the land rises to the wall and ends there
      t.each((x, z, i) => {
        if (t.H[i]! <= 0) return;
        const d = z - wallZ(x);
        if (d < 4.5) t.H[i] = t.H[i]! + Math.max(0, 2.3 - t.H[i]!) * smooth(4.5, 0.6, d);
      });

      for (const [path, w] of [[THAMES, 1.7], [OUSE, 1.4], [TRENT, 1.1], [NENE, 1.35], [SEVERN, 1.4], [AVON, 0.85]] as const) t.river(path, { w, start: 0.55, wiggle: 0.8, bank: 1.1 });
      // meres of the fens and of the north west
      t.lake([[16.5, -1.5], [18.6, -2.4], [19.4, -0.6], [17.6, 0.2]], { rough: 0.6 });
      t.lake([[19.5, 4.6], [21.3, 4.2], [21.6, 6], [20.2, 6.6]], { rough: 0.6 });
      t.lake([[-16.6, -29], [-15.6, -29.4], [-14.4, -26.4], [-15.4, -26]], { rough: 0.3 });

      t.cut([...WALL.map(([x, z]) => [x, z - 0.9] as Pt), [50, 50], [-50, 50]], { rough: 0.35, scale: 1.6 });

      // ---- colour: a wet, deep green
      const town = (x: number, z: number) => clamp(Math.min(...SITES.map(([[sx, sz], r]) => smooth(r * 0.62, r * 0.95, Math.hypot(x - sx, z - sz)))));
      t.layer('grass', undefined, { colors: ['#2a4a1c', '#3d621f', '#567a27', '#7e9436'] });
      t.layer('grass', (p) => smooth(0.0, 0.3, t.blob(p.x, p.z, 7, 4, 1)), { colors: ['#3b5a1e', '#557326', '#748c31', '#9ea446'] });
      // hedged fields of the south and midlands
      const farmland = (x: number, z: number) => smooth(-0.08, 0.14, t.blob(x, z, 6, 3, 7)) * smooth(-18, -6, z);
      t.layer('fields', (p) => farmland(p.x, p.z) * smooth(0.7, 0.35, p.slope) * smooth(0.5, 1.0, p.shore) * smooth(2.6, 1.8, p.h) * town(p.x, p.z), { colors: ['#3f5f20', '#6d8a2c', '#b4a044', '#8a6a36'], scale: 0.75 });
      // Salisbury plain: short pale grass around the stones
      t.layer('grass', (p) => smooth(9, 5, Math.hypot(p.x - STONEHENGE[0], p.z - STONEHENGE[1]) + t.blob(p.x, p.z, 3) * 2), { colors: ['#4f6a22', '#6c8430', '#8d9c40', '#a9ad54'] });
      // forests: green ones and autumn ones
      const woods = (p: { x: number; z: number; slope: number; shore: number }) => smooth(1.6, 0.9, p.slope) * smooth(0.35, 1.0, p.shore) * town(p.x, p.z);
      t.layer('forest', (p) => smooth(0.02, 0.24, t.blob(p.x, p.z, 4.5, 4, 2)) * woods(p), { colors: ['#172c14', '#27441b', '#3d6024', '#567a2e'], plant: 'oak' });
      const autumn = (x: number, z: number) => clamp(smooth(9, 4, Math.hypot(x - 1, z - 1) + t.blob(x, z, 4) * 5) + smooth(8, 3, Math.hypot(x + 8, z - 12) + t.blob(x, z, 4) * 5) + smooth(7, 3, Math.hypot(x - 1, z + 14) + t.blob(x, z, 3) * 4) + smooth(7, 3, Math.hypot(x - 14, z - 14) + t.blob(x, z, 3) * 4));
      t.layer('forest', (p) => autumn(p.x, p.z) * smooth(-0.1, 0.15, t.blob(p.x, p.z, 2.4, 3, 5)) * woods(p), { colors: ['#4a2a10', '#8a4a14', '#bb7a1c', '#d8a638'], plant: 'autumn' });
      // moorland and rock on the heights
      t.layer('grass', (p) => smooth(2.9, 4.1, p.h + t.blob(p.x, p.z, 3) * 0.7), { colors: ['#4a3f26', '#6a5a30', '#84703c', '#7e7a46'] });
      t.layer('flowers', (p) => smooth(2.8, 3.6, p.h) * smooth(0.18, 0.34, t.blob(p.x, p.z, 2.6, 3, 9)), { colors: ['#59364e', '#7c4a6c', '#a0688a'], alpha: 0.8 });
      t.layer('rock', (p) => smooth(1.05, 1.7, p.slope), { colors: ['#3c3f38', '#5d6056', '#848576', '#aaa998'] });
      t.layer('rock', (p) => smooth(5.8, 7.2, p.h + t.blob(p.x, p.z, 2) * 0.6), { colors: ['#6a6c66', '#8f918a', '#b4b5ae', '#d4d5cf'] });
      // fens
      t.layer('swamp', (p) => smooth(8.5, 4.5, Math.hypot(p.x - 19, p.z - 2) + t.blob(p.x, p.z, 4) * 3) * smooth(2.0, 1.4, p.h), { colors: ['#2a3a22', '#425230', '#5f6a38', '#7a7c46'], plant: 'fen' });
      // shores, chalk cliffs in the south
      t.layer('sand', (p) => smooth(0.55, 0.2, p.shore) * smooth(0.6, 0.3, p.slope) * smooth(0.5, 0.25, p.h), { colors: ['#8a7c58', '#ab9b70', '#c3b386', '#d6c89c'] });
      t.layer('rock', (p) => smooth(33, 38, p.z) * smooth(0.95, 0.35, p.shore) * smooth(0.0, 0.1, p.h) * smooth(-18, -8, p.x), { colors: ['#b9b8a8', '#d2d1c2', '#e6e4d6', '#f2f0e4'] });
      t.layer('paving', (p) => Math.max(0, ...SITES.map(([[x, z], r], i) => (i < 2 ? 0 : smooth(r * 0.75, r * 0.45, Math.hypot(p.x - x, p.z - z))))), { colors: ['#6f6248', '#86765a', '#9d8c6c', '#b0a07e'], alpha: 0.75 });
      t.layer('dirt', (p) => smooth(5, 3, Math.hypot(p.x - RAVENSTHORPE[0], (p.z - RAVENSTHORPE[1] + 0.6) * 1.35) + t.blob(p.x, p.z, 1.6) * 1.6), { colors: ['#59482c', '#75603a', '#8e764a', '#a48c5c'], alpha: 0.8 });

      // Roman roads, worn but still straight
      const road = { color: '#b8a878', w: 0.42, wiggle: 0.35, alpha: 0.75 };
      for (const path of [[LUNDEN, [23, 27], CANTERBURY], [LUNDEN, [11, 19], [8, 10], RAVENSTHORPE], [RAVENSTHORPE, [6.5, -6], [7, -16], JORVIK], [JORVIK, [2, -31], [-4, -40.5]], [LUNDEN, [11, 29], WINCESTRE, [-1, 31], STONEHENGE]] as Pt[][]) t.road(path, road);
      // trodden turf around the stones
      t.layer('dirt', (p) => smooth(0.55, 0.2, Math.abs(Math.hypot(p.x - STONEHENGE[0], p.z - STONEHENGE[1]) - 5.6)), { colors: ['#8a7c4e', '#a39460', '#b9aa74'], alpha: 0.6 });
      t.clear((x, z) => Math.min(town(x, z), smooth(0.8, 2.2, Math.abs(polyDist(x, z, [...WALL, [50, 50], [-50, 50]])))));
    },
  },

  // Norway: a small block of its own, cut by fjords
  norway: {
    n: 512,
    seed: 59,
    out: { g: 161, tex: 512 },
    sculpt(t) {
      t.set((x, z) => 0.7 + 0.5 * t.blob(x, z, 5));
      t.hills({ h: 1.4, scale: 4, ridged: true });
      t.peak(2, -7, { h: 8.5, r: 7, sharp: 1.5 });
      t.peak(9, -2, { h: 6.5, r: 5.5, sharp: 1.5 });
      t.peak(-8, -5, { h: 6, r: 5, sharp: 1.5 });
      t.range([[-12, 1], [-6, -9], [4, -11], [11, -7], [13, 4]], { h: 3.6, w: 4.5 });
      t.peak(8, 9, { h: 3.5, r: 4, sharp: 1.4 });
      t.erode({ amount: 160, strength: 0.4 });
      // fjords reach deep into the block from south and west
      t.valley([[-4, 17], [-3, 9], [0, 5], [1, 0], [3, -3]], { w: 3, depth: 0, floor: -2.5, flat: 0.45 });
      t.valley([[-17, 5], [-10, 4], [-6, 1], [-4, -2]], { w: 2.3, depth: 0, floor: -2, flat: 0.45 });
      t.valley([[14, 12], [8, 5], [6, 2]], { w: 1.8, depth: 0, floor: -1.6, flat: 0.4 });
      t.flatten(3.6, 7, 2.6, { h: 0.5, edge: 0.9 });
      t.cut([[-12, -12], [1, -15], [12, -11], [15, 0], [11, 12], [1, 14.5], [-10, 12], [-15, 2]], { rough: 1.2, scale: 2.4, smoothPath: true });
      t.layer('grass', undefined, { colors: ['#35461f', '#4b5c2a', '#677338', '#888c4c'] });
      t.layer('forest', (p) => smooth(-0.15, 0.15, t.blob(p.x, p.z, 2.6, 3, 1)) * smooth(2.2, 1.2, p.slope) * smooth(3.2, 2.2, p.h) * smooth(0.2, 0.6, p.shore) * smooth(2.4, 3.6, Math.hypot(p.x - 3.6, p.z - 7)), { colors: ['#132318', '#203626', '#2e4a32', '#42603e'], plant: 'taiga' });
      t.layer('rock', (p) => smooth(0.9, 1.5, p.slope), { colors: ['#30353a', '#4d545a', '#737b80', '#9aa2a6'] });
      t.layer('snow', (p) => smooth(2.6, 3.8, p.h + t.blob(p.x, p.z, 1.6) * 1.1) * smooth(2.6, 1.5, p.slope), { colors: ['#93a3b4', '#bccad4', '#dfe6e8', '#f8f7f2'] });
      t.layer('sand', (p) => smooth(0.3, 0.1, p.shore) * smooth(0.8, 0.4, p.slope), { colors: ['#6f6a58', '#8a846e', '#a39c84'] });
    },
  },
});
