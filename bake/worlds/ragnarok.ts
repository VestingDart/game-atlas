import { defineBake, smooth, clamp, lerp, polyDist, type Pt, type Sculpt } from '../lib/index.ts';
import { LEVEL, REALMS, outline } from '../../src/worlds/ragnarok/shape.ts';

const L = LEVEL;

/** Ground with a little life in it, cut to the realm's outline. */
function base(t: Sculpt, name: string, h: (x: number, z: number) => number = () => 0): void {
  t.set((x, z) => L + h(x, z) + 0.5 * t.blob(x, z, 12));
  t.cut(outline(REALMS[name]!), { rough: 0.6, scale: 4 });
}

const small = (seed: number, sculpt: (t: Sculpt) => void) => ({ n: 384, seed, sculpt, out: { g: 129, tex: 512, far: 33, farTex: 128 } });

export default defineBake({
  // Midgard under the Fimbulwinter: frozen lake, snow, black pines
  main: {
    seed: 911,
    out: { far: 65 },
    sculpt(t) {
      const P = REALMS.main!;
      const edge = outline(P);
      t.set((x, z) => L + 0.5 * t.blob(x, z, 8));
      t.cut(edge, { rough: 0.35, scale: 2.5 });
      t.range([[-15.5, 7], [-13, -0.5], [-6, -3.5]], { h: 4.6, w: 5 });
      t.range([[6, -3.5], [13, -0.5], [15.5, 7]], { h: 4.6, w: 5 });
      t.peak(-11, 1, { h: 3.5, r: 5, sharp: 1.3 });
      t.peak(12.5, 2, { h: 3, r: 4.5, sharp: 1.3 });
      t.hills({ h: 1.1, scale: 4, ridged: true, area: (x, z) => smooth(7, 12, Math.hypot(x, (z - 9) * 1.2)) });
      t.erode({ amount: 160, strength: 0.4 });
      const ice: Pt[] = [[-7, 4], [-2, 2], [5, 3], [8.5, 7], [7, 12], [2, 14.5], [-4, 14], [-8.5, 10]];
      t.lake(ice, { level: L - 0.15, rough: 0.8, shore: 1.5 });
      t.flatten(0, 8, 1.6, { h: L + 0.3, edge: 0.6 });
      t.flatten(-10.5, 14, 1.8, { h: L + 0.4, edge: 1.5 });
      t.layer('snow', undefined, { colors: ['#7f97ae', '#a8bfd0', '#ccdbe4', '#e8f0f2'] });
      t.layer('forest', (p) => smooth(-0.05, 0.3, t.blob(p.x, p.z, 4.5, 3, 4)) * smooth(1.2, 0.7, p.slope) * smooth(0.4, 1.2, p.shore) * smooth(L + 3.5, L + 2, p.h) * smooth(0.6, 1.6, p.edge), { colors: ['#1b2b36', '#2e4450', '#536a74', '#8fa3ab'], plant: 'pine' });
      t.layer('rock', (p) => smooth(0.8, 1.35, p.slope), { colors: ['#27333f', '#3d4c5a', '#5d6e7c', '#8c9ca6'] });
      // the frozen Lake of Nine: painted ice instead of water
      t.tint((p, rgb) => {
        const w = t.W[p.i]!;
        if (w <= 0.01) return rgb;
        const c = clamp(0.5 + t.blob(p.x, p.z, 3, 4, 7) * 0.9);
        const crack = smooth(0.06, 0.0, Math.abs(t.blob(p.x, p.z, 2.6, 2, 9)));
        return [lerp(rgb[0], lerp(0.22, 0.52, c) + crack * 0.35, w), lerp(rgb[1], lerp(0.45, 0.72, c) + crack * 0.25, w), lerp(rgb[2], lerp(0.6, 0.82, c) + crack * 0.15, w)];
      });
      t.W.fill(0);
      t.road([[-10.5, 14], [-7, 11], [-2, 9]], { w: 0.3, color: '#6d7f8c' });
      t.clear((x, z) => smooth(2, 3, Math.hypot(x + 10.5, z - 14)));
      // outside the realm there is no ground: places in the tree count their height from zero
      t.each((x, z, i) => {
        if (polyDist(x, z, edge) < -2) t.H[i] = 0;
      });
    },
  },
  // golden farmland behind the wall
  asgard: small(31, (t) => {
    base(t, 'asgard', (x, z) => 5 * smooth(0, -34, z));
    t.range([[-30, -18], [-8, -30], [20, -27], [34, -14]], { h: 13, w: 13 });
    t.erode({ amount: 130, strength: 0.4 });
    t.flatten(0, 0, 13, { h: L + 1.5, edge: 6 });
    t.layer('grass', undefined, { colors: ['#4e5a24', '#7c8030', '#a99c42', '#d2bc60'] });
    t.layer('fields', (p) => smooth(15, 18, Math.hypot(p.x, p.z)) * smooth(0.6, 0.3, p.slope) * smooth(-8, 4, p.z), { colors: ['#6f5a20', '#a4852c', '#cdaa40', '#e8cc6a'] });
    t.layer('forest', (p) => smooth(0.0, 0.3, t.blob(p.x, p.z, 13, 3, 4)) * smooth(1.3, 0.7, p.slope) * smooth(-2, -12, p.z), { colors: ['#27351a', '#3f5122', '#5d6e2c', '#84903c'], plant: 'broad' });
    t.layer('rock', (p) => smooth(0.9, 1.5, p.slope), { colors: ['#4a4438', '#6e6450', '#948670', '#bcae90'] });
    t.layer('snow', (p) => smooth(L + 14, L + 17, p.h));
    t.layer('paving', (p) => smooth(13, 11.5, Math.hypot(p.x, p.z)), { colors: ['#77684c', '#94825c', '#b29e70', '#cdb985'] });
    t.road([[0, 10], [2, 22], [-2, 38]], { w: 1.8, color: '#c0a670' });
  }),
  // desert of light
  alfheim: small(32, (t) => {
    base(t, 'alfheim');
    t.dunes({ h: 3.4, scale: 11, dir: 25 });
    t.range([[-34, -10], [-20, -27], [2, -31]], { h: 11, w: 10 });
    t.terrace({ step: 2.6, area: (x, z) => smooth(-10, -22, z) });
    t.flatten(0, -2, 10, { h: L + 1.2, edge: 7 });
    t.layer('sand', undefined, { colors: ['#9a6a58', '#c99470', '#e6bc8a', '#f6dcaa'] });
    t.layer('rock', (p) => smooth(0.8, 1.4, p.slope), { colors: ['#6a4658', '#8e6274', '#b4848a', '#d8aa9c'] });
    t.layer('paving', (p) => smooth(11, 9, Math.hypot(p.x, p.z + 2) + t.blob(p.x, p.z, 3) * 2), { colors: ['#8d8090', '#ada0a6', '#cabfbb', '#e6dccc'] });
    t.layer('crystal', (p) => smooth(0.45, 0.6, t.blob(p.x, p.z, 7, 3, 8)) * smooth(12, 16, Math.hypot(p.x, p.z)), { colors: ['#4a8a9a', '#6fc0c4', '#a4e6d8', '#e2fff0'] });
  }),
  // jungle, river and the Crater
  vanaheim: small(33, (t) => {
    base(t, 'vanaheim', () => 1);
    t.hills({ h: 7, scale: 13, ridged: true, area: (x, z) => smooth(10, -20, z - x * 0.3) });
    t.crater(18, -6, { r: 13, depth: 5.5, rim: 5 });
    t.erode({ amount: 120, strength: 0.4 });
    t.flatten(-8, 17, 7, { h: L + 1.4, edge: 4 });
    t.lake([[12, -10], [20, -13], [26, -7], [22, 1], [13, -1]], { level: L - 3.4, rough: 2 });
    t.river([[-34, -14], [-18, -6], [-10, 4], [6, 10], [10, 24], [4, 40]], { w: 3.4 });
    t.layer('grass', undefined, { colors: ['#1d3a1c', '#356028', '#578a30', '#8cb040'] });
    t.layer('forest', (p) => smooth(-0.35, 0.05, t.blob(p.x, p.z, 9, 3, 4)) * smooth(1.6, 0.9, p.slope) * smooth(0.6, 2, p.shore), { colors: ['#0a2216', '#14401f', '#28602a', '#4d8434'], plant: 'jungle' });
    t.layer('swamp', (p) => smooth(14, 10, Math.hypot(p.x - 18, p.z + 6)), { colors: ['#26331e', '#3e4c28', '#5c6a36', '#7e8a48'] });
    t.layer('rock', (p) => smooth(1.0, 1.6, p.slope), { colors: ['#2e332a', '#4a5040', '#6c7058', '#949474'] });
    t.layer('dirt', (p) => smooth(8, 6, Math.hypot(p.x + 8, p.z - 17) + t.blob(p.x, p.z, 4) * 2), { colors: ['#4e3c24', '#6e5632', '#907444', '#b09058'] });
    t.clear((x, z) => smooth(7, 10, Math.hypot(x + 8, z - 17)));
  }),
  // quiet land of the giants
  jotunheim: small(34, (t) => {
    base(t, 'jotunheim');
    t.peak(-16, -16, { h: 24, r: 20, sharp: 1.7 });
    t.peak(8, -24, { h: 17, r: 15, sharp: 1.6 });
    t.peak(26, -6, { h: 11, r: 12, sharp: 1.5 });
    t.hills({ h: 2.4, scale: 9 });
    t.erode({ amount: 190, strength: 0.5 });
    t.flatten(8, 12, 8, { h: L + 1.6, edge: 5 });
    t.layer('grass', undefined, { colors: ['#4a3a48', '#765864', '#a07a6c', '#c9a47a'] });
    t.layer('rock', (p) => smooth(0.65, 1.2, p.slope), { colors: ['#35303f', '#544c60', '#7a7084', '#a89cac'] });
    t.layer('snow', (p) => smooth(L + 13, L + 17, p.h + t.blob(p.x, p.z, 5) * 2));
    t.layer('flowers', (p) => smooth(0.15, 0.4, t.blob(p.x, p.z, 8, 3, 5)) * smooth(0.6, 0.3, p.slope), { colors: ['#6a4a6c', '#a06a90', '#d09ab0', '#f0d0d0'] });
  }),
  // red rock, waterways, the dwarves
  svartalfheim: small(35, (t) => {
    base(t, 'svartalfheim', () => 2);
    t.hills({ h: 13, scale: 13, ridged: true, area: (x, z) => smooth(4, -18, z) + smooth(24, 36, Math.abs(x)) * 0.6 });
    t.terrace({ step: 3.2, sharp: 0.85 });
    t.flatten(3, 4, 13, { h: L + 2.6, edge: 4 });
    t.river([[-30, -16], [-20, -2], [-18, 12], [-4, 22], [2, 40]], { w: 4, level: L + 0.6 });
    t.river([[30, -12], [20, 4], [21, 18], [8, 26], [-4, 22]], { w: 3, level: L + 0.6 });
    t.layer('dirt', undefined, { colors: ['#6a2c1c', '#96442a', '#bc6238', '#d9884c'] });
    t.layer('rock', (p) => smooth(0.7, 1.3, p.slope), { colors: ['#4a1c18', '#7a2e22', '#a8462c', '#d07444'] });
    t.layer('grass', (p) => smooth(0.2, 0.45, t.blob(p.x, p.z, 7, 3, 2)) * smooth(0.6, 0.3, p.slope), { colors: ['#5a5a24', '#7c7830', '#9c9440', '#bcae58'] });
    t.layer('paving', (p) => smooth(13, 11, Math.hypot(p.x - 3, p.z - 4) + t.blob(p.x, p.z, 4) * 2), { colors: ['#4e3a30', '#6c5244', '#8c6e58', '#ac8c70'] });
  }),
  // fog and ice
  niflheim: small(36, (t) => {
    base(t, 'niflheim');
    t.pillars({ area: (x, z) => smooth(17, 28, Math.hypot(x, z)) * smooth(18, 0, z), spacing: 9, r: [2, 4], h: [6, 17], chance: 0.6 });
    t.hills({ h: 3, scale: 8, ridged: true, area: (x, z) => smooth(13, 22, Math.hypot(x, z)) });
    t.layer('ice', undefined, { colors: ['#3a5a80', '#5c86a8', '#8cb4c8', '#c4e0e8'] });
    t.layer('rock', (p) => smooth(0.9, 1.6, p.slope), { colors: ['#1e3050', '#34507a', '#547aa0', '#88b0cc'] });
    t.layer('snow', (p) => smooth(0.1, 0.45, t.blob(p.x, p.z, 8, 3, 3)) * smooth(1.2, 0.7, p.slope));
    t.layer('paving', (p) => smooth(14, 12.5, Math.hypot(p.x, p.z)), { colors: ['#263a54', '#3c5674', '#5a7894', '#86a4b8'] });
    t.layer('crystal', (p) => smooth(1.2, 0.5, Math.abs(Math.hypot(p.x, p.z) - 9)), { colors: ['#3aa8c8', '#66d4e4', '#a8f4f4', '#e8ffff'] });
  }),
  // realm of the dead
  helheim: small(37, (t) => {
    base(t, 'helheim');
    t.range([[-34, -6], [-22, -24], [-6, -28]], { h: 14, w: 11, sharp: 1.6 });
    t.range([[8, -28], [24, -22], [34, -4]], { h: 14, w: 11, sharp: 1.6 });
    t.erode({ amount: 170, strength: 0.5 });
    t.canyon([[-32, 8], [-12, 13], [14, 9], [32, 13]], { w: 9, depth: 3.4 });
    t.layer('dirt', undefined, { colors: ['#1c2832', '#2e404c', '#465c68', '#6a828c'] });
    t.layer('snow', (p) => smooth(-0.1, 0.35, t.blob(p.x, p.z, 8, 3, 3)) * smooth(1.2, 0.7, p.slope), { colors: ['#4c6a7a', '#6c8c9a', '#92b0ba', '#bcd4d8'] });
    t.layer('rock', (p) => smooth(0.8, 1.4, p.slope), { colors: ['#10181f', '#1f2c36', '#354652', '#546874'] });
    t.layer('crystal', (p) => smooth(6, 3, Math.abs(p.z - 11)) * smooth(L - 2, L - 3.4, p.h), { colors: ['#1c6a5c', '#2ea888', '#66e0b4', '#c8ffe4'] });
    t.road([[0, 30], [0, 12], [0, -16]], { w: 2, color: '#5c6a70' });
  }),
  // lava
  muspelheim: small(38, (t) => {
    base(t, 'muspelheim');
    t.volcano(-8, -14, { h: 24, r: 24, crater: 6 });
    t.hills({ h: 4, scale: 8, ridged: true, area: (x, z) => smooth(12, 24, Math.hypot(x - 10, z - 12)) });
    t.erode({ amount: 130, strength: 0.4 });
    t.flatten(12, 13, 9, { h: L + 1.6, edge: 4 });
    t.layer('rock', undefined, { colors: ['#140e0e', '#241817', '#3a2622', '#54372c'] });
    t.layer('ash', (p) => smooth(0.1, 0.4, t.blob(p.x, p.z, 7, 3, 2)), { colors: ['#1c1614', '#2e2420', '#443630', '#5c4a40'] });
    const lava = { colors: ['#8a1c06', '#d8420a', '#ff8a14', '#ffd24a'] };
    t.layer('lava', (p) => {
      const d = Math.hypot(p.x + 8, p.z + 14);
      const flow = smooth(0.11, 0.02, Math.abs(t.blob(p.x, p.z, 14, 3, 6))) * smooth(10, 14, Math.hypot(p.x - 12, p.z - 13));
      return Math.max(smooth(6, 4, d), flow);
    }, lava);
    t.layer('lava', (p) => smooth(1.4, 0.6, Math.abs(Math.hypot(p.x - 12, p.z - 13) - 9.5)), lava);
  }),
});
