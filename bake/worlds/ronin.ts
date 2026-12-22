import { defineBake, smooth, clamp } from '../lib/index.ts';
import type { Sculpt, Pt } from '../lib/sculpt.ts';

/**
 * Three city sheets set one behind the other like a model in three parts, each a step higher than the one in
 * front: Yokohama with its harbour, Edo with the moats, Kyoto in its ring of hills. Fuji is a block of its own.
 */
const YOKOHAMA: Pt[] = [[-31, 19.5], [33, 19.5], [33, 40], [28, 45], [15, 45], [13, 36], [-9, 36], [-11, 45], [-26, 45], [-31, 40]];
const EDO: Pt[] = [[-37, -10], [-33, -13.5], [34, -13.5], [39, -8], [39, 12], [34, 16], [-32, 16], [-37, 11]];
const KYOTO: Pt[] = [[-32, -37], [-27, -41], [26, -41], [32, -37], [32, -20], [28, -17], [-28, -17], [-32, -21]];
const H0 = { yokohama: 1.1, edo: 2.3, kyoto: 3.6 };

/** Union of several cut-outs: cut() alone would only keep what they share. */
function sheets(t: Sculpt, polys: Pt[][]): void {
  let all: Float32Array | null = null;
  for (const p of polys) {
    t.S = null;
    t.cut(p, { rough: 0 });
    const s = t.S as unknown as Float32Array;
    if (!all) all = s;
    else for (let i = 0; i < s.length; i++) all[i] = Math.max(all[i]!, s[i]!);
  }
  t.S = all;
}

const circle = (x: number, z: number, rx: number, rz: number, n = 20): Pt[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, z + Math.sin((i / n) * Math.PI * 2) * rz]);
const rect = (x: number, z: number, w: number, d: number): Pt[] => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];

export default defineBake({
  main: {
    seed: 1860,
    sculpt(t) {
      t.set((_x, z) => (z > 17.5 ? H0.yokohama : z > -15.2 ? H0.edo : H0.kyoto));
      t.add((x, z) => t.blob(x, z, 8, 3) * 0.08);
      sheets(t, [YOKOHAMA, EDO, KYOTO]);

      // Yamate, the bluff with the foreigners' houses
      t.peak(22, 31, { h: 3.4, r: 9.5, sharp: 0.9, rough: 0.2 });
      t.flatten(22, 31, 4.6, { h: 3.4, edge: 4.5 });
      // hills around the basin of Kyoto
      t.range([[-31, -20], [-30, -30], [-28, -39], [-14, -40], [0, -40], [14, -39.5], [27, -39], [30, -30], [29.5, -19]], { h: 3.6, w: 6, taper: false, sharp: 1.1 });
      t.erode({ amount: 90, strength: 0.28, area: (x, z) => (z < -16 ? 1 : Math.hypot(x - 22, z - 31) < 11 ? 0.6 : 0) });

      // building grounds
      t.flatten(-4, 1, 8.6, { h: H0.edo + 0.1, edge: 2 });
      t.flatten(-14, -28, 4.6, { h: H0.kyoto, edge: 2 });
      t.flatten(-1, -31.5, 4.6, { h: H0.kyoto, edge: 2 });

      // ---- water
      const edo = H0.edo - 0.3;
      t.river(circle(-4, 1, 4.6, 3.9), { w: 1.0, start: 1, level: edo, wiggle: 0, bank: 0.8 });
      t.river(circle(-4, 1, 8.4, 6.8), { w: 1.25, start: 1, level: edo, wiggle: 0, bank: 0.9 });
      // the Sumida comes down the east side, a canal leaves it past Nihonbashi
      t.river([[25, -15], [24, -8], [22.6, -1], [23.6, 6], [26, 11], [27, 17.5]], { w: 2.9, start: 0.9, level: edo, wiggle: 0.2, bank: 1.2 });
      t.river([[24, 9.5], [16, 8.6], [10, 7.4], [5, 4.5], [3.6, 2.5]], { w: 1.1, start: 1, level: edo, wiggle: 0.15, bank: 0.8 });
      // Kyoto: the Kamo and the moat of Nijo
      t.river([[9.5, -42], [8.6, -34], [9.4, -26], [8, -20], [8.6, -16]], { w: 1.5, start: 0.8, level: H0.kyoto - 0.3, wiggle: 0.25, bank: 1 });
      t.river([...rect(-14, -26, 6.4, 5), [-17.2, -28.5]], { w: 0.7, start: 1, level: H0.kyoto - 0.3, wiggle: 0, bank: 0.5 });
      // Yokohama: the canal that separates the foreigners' quarter
      t.river([[4, 36.6], [5.5, 31], [11, 28], [16, 22], [18, 19]], { w: 1.0, start: 1, level: H0.yokohama - 0.3, wiggle: 0.1, bank: 0.7 });

      // ---- paint
      t.layer('grass', undefined, { colors: ['#3c5434', '#577044', '#748a50', '#98a264'] });
      t.layer('fields', (p) => smooth(0.3, 0.1, p.slope) * smooth(0.0, 0.25, t.blob(p.x, p.z, 9, 3, 4)), { colors: ['#4a6a3e', '#6d8a48', '#9aa45c', '#b9b374'], scale: 0.55 });
      t.layer('forest', (p) => smooth(0.25, 0.7, p.slope) * (p.z > 20 ? 0.45 : 1) + smooth(0.2, 0.4, t.blob(p.x, p.z, 6, 3, 7)) * 0.6, { colors: ['#132630', '#1f3b3c', '#345446', '#557050'], plant: 'wood' });
      t.layer('forest', (p) => (p.z < -16 ? smooth(H0.kyoto + 0.5, H0.kyoto + 1.4, p.h) : 0), { colors: ['#132630', '#1f3b3c', '#345446', '#557050'], plant: 'wood' });
      t.layer('forest', (p) => smooth(0.16, 0.34, t.blob(p.x, p.z, 3.4, 3, 9)) * (p.z < -16 ? smooth(H0.kyoto + 0.4, H0.kyoto + 1.2, p.h) : smooth(2.5, 1.0, p.shore) * 0.9), { colors: ['#9a5c74', '#c4849a', '#dfa9bb', '#f1ced8'], plant: 'sakura' });
      t.layer('rock', (p) => smooth(1.9, 2.6, p.slope), { colors: ['#35353c', '#55555c', '#7c7a7c', '#a29c94'] });

      // town grounds: packed earth, paler than the roofs that stand on it
      const earth = ['#6e6250', '#847560', '#978771', '#a89983'];
      const ground = (x: number, z: number, w: number, d: number) => (p: { x: number; z: number; shore: number }) =>
        smooth(1.2, -0.6, Math.max(Math.abs(p.x - x) - w / 2, Math.abs(p.z - z) - d / 2) + t.blob(p.x, p.z, 2.4, 3, 33) * 1.2) * smooth(0.0, 0.3, p.shore);
      for (const [x, z, w, d] of [[-9, 26.5, 34, 13], [-20, 36, 18, 12], [12, 8, 16, 8], [-22, 3, 18, 18], [14, -6, 14, 10], [-4, 12, 22, 4]] as const) t.layer('sand', ground(x, z, w, d), { colors: earth });
      t.layer('sand', ground(-7, -26, 34, 17), { colors: earth });
      t.layer('sand', ground(33, -5.2, 6.6, 8), { colors: ['#8a7658', '#a48e6c', '#b9a37e', '#cbb690'] });
      // Yokohama's paved waterfront
      t.layer('paving', (p) => (p.z > 31 && p.z < 36.2 && p.x > -10 && p.x < 12 ? 1 : 0), { colors: ['#6a625a', '#8a8276', '#a69d8e', '#bbb2a0'] });
      // the castle grounds
      t.layer('grass', (p) => smooth(1.02, 0.96, Math.hypot((p.x + 4) / 8, (p.z - 1) / 6.3)) * smooth(0, 0.2, p.shore), { colors: ['#4a6038', '#5f7644', '#788a50', '#96a060'] });
      t.layer('sand', (p) => smooth(1.02, 0.96, Math.hypot((p.x + 4) / 3.9, (p.z - 1) / 3.2)) * smooth(0, 0.2, p.shore), { colors: ['#b0a48c', '#c4b89e', '#d6cab0', '#e2d8c0'] });

      // streets: Kyoto as a grid, Edo's great roads, the avenues of the port
      const st = { w: 0.34, color: '#e0d2b0', wiggle: 0 };
      for (let i = 0; i < 10; i++) t.road([[-23 + i * 3.4, -35.5], [-23 + i * 3.4, -18]], st);
      for (let i = 0; i < 6; i++) t.road([[-24, -34.5 + i * 3.2], [21, -34.5 + i * 3.2]], st);
      t.road([[-36, 9], [-22, 10], [-4, 10.4], [9, 9.6], [21, 6], [29, 4], [38, 4]], { w: 0.6, color: '#d8c8a4' });
      t.road([[-4, 10], [-3, 5.5], [-3.6, 2]], { w: 0.5, color: '#d8c8a4' });
      t.road([[9, 9.6], [14, 0], [18.5, -5], [19, -10]], { w: 0.5, color: '#d8c8a4' });
      for (const z of [23.5, 28, 32]) t.road([[-30, z], [2, z]], { w: 0.5, color: '#d8c8a4', wiggle: 0 });
      t.road([[-4, 36], [-4, 20]], { w: 0.7, color: '#dccdaa', wiggle: 0 });

      const free: [number, number, number][] = [[-4, 1, 9], [-14, -26, 4], [-1, -31.5, 4], [14, -21, 3], [-23, -17.5, 2.4], [20, -3, 4], [30, -6, 3.6], [-4, 31, 8], [-18, 28, 9], [9, 34, 4], [22, 31, 2.6], [12, 7, 5], [-23, 3, 7]];
      t.clear((x, z) => Math.min(...free.map(([a, b, r]) => clamp(smooth(r * 0.75, r * 1.05, Math.hypot(x - a, z - b))))));
    },
  },
  fuji: {
    seed: 8,
    n: 640,
    out: { g: 241, tex: 768 },
    sculpt(t) {
      const R = 30;
      t.set((x, z) => {
        const [wx, wz] = t.warp(x, z, 12, 1.6);
        const d = Math.hypot(wx, wz);
        const u = clamp(1 - d / R);
        const gully = t.noise.ridge((Math.atan2(wz, wx) * 9) / 1.4, d * 0.1, 4, 0.5);
        // the long concave flank, a small notched crater on top
        let h = 25 * Math.pow(u, 1.75) * (1 + (gully - 0.5) * 0.14 * smooth(2, 9, d));
        const lip = 21.3 + t.blob(x, z, 1.6, 3, 3) * 0.7;
        if (h > lip) h = lip - (h - lip) * 0.55;
        return h + 0.6;
      });
      t.cut(Array.from({ length: 8 }, (_, i) => [Math.cos(((i + 0.5) / 8) * Math.PI * 2) * 29, Math.sin(((i + 0.5) / 8) * Math.PI * 2) * 25] as Pt), { rough: 0 });
      t.erode({ amount: 70, strength: 0.22 });
      t.layer('grass', undefined, { colors: ['#2e4a3c', '#466048', '#6a7c54', '#8d9664'] });
      t.layer('forest', (p) => smooth(9, 6, p.h + t.blob(p.x, p.z, 5) * 2), { colors: ['#14283a', '#1f3a48', '#335452', '#4f6c5c'], plant: 'wood' });
      t.layer('forest', (p) => smooth(0.2, 0.34, t.blob(p.x, p.z, 4, 3, 9)) * smooth(5, 2.5, p.h), { colors: ['#9a5c74', '#c4849a', '#dfa9bb', '#f1ced8'], plant: 'sakura' });
      t.layer('rock', (p) => smooth(6.5, 10, p.h + t.blob(p.x, p.z, 4, 3, 2) * 1.6), { colors: ['#27324e', '#3a486a', '#546288', '#76819f'] });
      // snow cap with long tongues running down the gullies
      const tongue = (x: number, z: number) => t.noise.ridge((Math.atan2(z, x) * 16) / 3, Math.hypot(x, z) * 0.06, 3, 0.55);
      t.layer('snow', (p) => smooth(-0.3, 0.3, p.h - 15.5 + (tongue(p.x, p.z) - 0.55) * 8.5), { colors: ['#9fb0d0', '#c9d4e6', '#e6ebf2', '#fbfaf6'], edge: 0.1 });
    },
  },
});
