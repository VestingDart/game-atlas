import { defineBake, smooth, clamp, type Sculpt } from '../lib/index.ts';

const d = (x: number, z: number, a: number, b: number) => Math.hypot(x - a, z - b);

const rockC = { colors: ['#33312c', '#514c42', '#756d5d', '#9d927c'] };
const darkWood = { colors: ['#121a10', '#1f2b17', '#33421f', '#4d5a2a'] };

/** Velen with Novigrad; the other maps are small blocks around it. */
export default defineBake({
  main: {
    seed: 311,
    sculpt(t) {
      t.set((x, z) => 1.05 + 0.45 * t.blob(x, z, 14) + 0.25 * t.blob(x, z, 5, 3, 4));
      t.hills({ h: 0.9, scale: 8 });
      t.hills({ h: 2.6, scale: 9, area: (x, z) => smooth(2, 18, x) * smooth(-10, 4, z) });
      t.range([[16, -41], [24, -36], [27, -26]], { h: 5.5, w: 8 });
      t.range([[24, 8], [23, 18], [18, 27]], { h: 4.5, w: 7 });
      t.range([[-24, 12], [-21, 22], [-16, 29]], { h: 3, w: 6 });

      // coast in the north west, torn edges everywhere else
      t.island([[-23, -44], [30, -46], [32, 36], [-28, 36], [-24, 14], [-19, 2], [-22, -10], [-20, -19], [-25, -26], [-22, -36]], { rough: 2, shore: 2.4, base: 0.35, scale: 7 });
      t.cut([[-25, -42], [-8, -44], [10, -42], [26, -40], [28, -20], [25, -4], [28, 14], [22, 30], [8, 33], [-8, 31], [-22, 33], [-27, 16], [-25, -10], [-28, -28]], { rough: 1.6, scale: 6 });

      t.flatten(-10, -30, 8.5, { h: 1.25, edge: 3 });
      t.erode({ amount: 180, strength: 0.4, area: (x, z) => 1 - 0.9 * smooth(11, 7, d(x, z, -10, -30)) });

      // the Pontar with its island for Oxenfurt
      t.river([[29, -8], [20, -13], [13, -12], [7, -15], [0, -18], [-9, -20], [-17, -20.5], [-23, -23], [-30, -24]], { w: 3.6, start: 0.55, wiggle: 0.5, level: 0.12 });
      t.lake([[2.5, -17.5], [5, -20], [10, -19], [12, -15], [10.5, -10.5], [6, -10], [3, -12]], { level: 0.12, rough: 0.6 });
      t.level([[5.2, -16.8], [8, -17.2], [9.6, -15], [8.6, -13], [5.8, -12.8], [4.8, -14.8]], 0.9, 0.7);
      // Crow's Perch on its island
      t.lake([[6, 0], [11, -2], [17, 0], [18, 5], [15, 9], [9, 9.5], [6, 6]], { level: 0.45, rough: 0.8 });
      t.level([[9.2, 2.2], [12, 1.2], [14.6, 2.8], [14.4, 5.8], [11.6, 6.8], [9.2, 5.4]], 1.35, 0.8);
      t.river([[16, 5], [20, 2], [19, -5], [15, -11.5]], { w: 0.9, level: 0.12 });
      t.river([[7.5, 8], [3, 11], [-4, 10], [-11, 12], [-18, 9], [-24, 7]], { w: 0.8 });
      // pools of the Crookback Bog
      for (const [x, z, r] of [[-7, 19, 2.6], [1, 25, 2.2], [-12, 24, 2], [8, 17, 1.6], [-2, 17, 1.3], [-15, 17, 1.7], [11, 25, 1.8]] as const)
        t.lake([[x - r, z], [x, z - r * 0.6], [x + r, z], [x + 0.3, z + r * 0.7]], { rough: 1.3 });
      t.flatten(4.5, 23, 2.4, { edge: 1.5 });
      t.flatten(-3, 3, 1.6, { edge: 1 });
      t.slump(2.2, 3);

      const bog = (x: number, z: number) => smooth(17, 9, d(x * 0.75, z, -2, 21) + t.blob(x, z, 8) * 5);
      t.layer('grass', undefined, { colors: ['#3d3f1f', '#615d2a', '#877636', '#a99150'] });
      t.layer('grass', (p) => smooth(0.05, 0.45, t.blob(p.x, p.z, 9, 4, 11)), { colors: ['#4a3a1c', '#75542a', '#9c7034', '#bb8c44'] });
      t.layer('fields', (p) => smooth(19, 13, d(p.x, p.z, -5, -27) + t.blob(p.x, p.z, 5) * 4) * smooth(0.5, 0.3, p.slope), { colors: ['#6b5a24', '#8f7a2e', '#b59a42', '#59602c'] });
      t.layer('swamp', (p) => bog(p.x, p.z), { colors: ['#1c2118', '#2f3522', '#4a4a2c', '#6a6238'] });
      t.layer('dirt', (p) => smooth(8, 4, d(p.x, p.z, 17, 16) + t.blob(p.x, p.z, 4) * 4), { colors: ['#2b231c', '#473a2b', '#66543b', '#86704d'] });
      t.layer('forest', (p) => smooth(0.02, 0.3, t.blob(p.x, p.z, 7, 3, 3) + smooth(2, 16, p.x) * 0.25) * (1 - bog(p.x, p.z)) * smooth(0.3, 1, p.shore) * smooth(1, 0.6, p.slope) * smooth(9, 12, d(p.x, p.z, -10, -30)), { colors: darkWood.colors, plant: 'wood' });
      t.layer('forest', (p) => smooth(0.15, 0.4, t.blob(p.x, p.z, 6, 3, 8)) * smooth(-6, 4, p.z) * smooth(0.3, 1, p.shore) * (1 - bog(p.x, p.z) * 0.7), { colors: ['#3a2a12', '#6b4a1c', '#946726', '#b88934'], plant: 'autumn' });
      t.layer('swamp', (p) => bog(p.x, p.z) * smooth(1.5, 0.4, p.shore), { colors: ['#151a14', '#222a1d', '#343b24', '#4a4c2e'], plant: 'bog' });
      t.layer('rock', (p) => smooth(0.9, 1.4, p.slope), rockC);
      t.layer('sand', (p) => smooth(0.7, 0.2, p.shore) * smooth(0.6, 0.2, p.slope) * smooth(0.6, 0.15, p.h), { colors: ['#5d5340', '#7c6f52', '#9c8d68', '#b8a87e'] });
      t.layer('paving', (p) => smooth(8.3, 7.3, d(p.x, p.z, -10, -30)), { colors: ['#4a4238', '#685c4c', '#857660', '#a09176'] });
      const road = { w: 0.42, color: '#96815a', alpha: 0.85 };
      t.road([[-10, -23], [-5, -16], [-4, -8], [-3, 3], [-1, 12], [2, 19], [3, 27], [1, 32]], road);
      t.road([[-3, 3], [3, 4], [9.5, 4]], road);
      t.road([[-10, -30], [0, -32], [12, -28], [20, -30], [26, -26]], road);
      t.road([[-4, -8], [2, -12], [6, -14.5]], road);
      t.road([[-3, 3], [-12, 2], [-20, -4]], road);
      t.clear((x, z) => clamp(smooth(8.5, 10, d(x, z, -10, -30)) * smooth(2.6, 4, d(x, z, 7, -15)) * smooth(2.6, 4, d(x, z, 12, 4)) * smooth(2.4, 4, d(x, z, 4.5, 23)) * smooth(2, 3.2, d(x, z, -3, 3))));
    },
  },

  skellige: {
    n: 512,
    seed: 87,
    out: { g: 161, tex: 512 },
    sculpt(t: Sculpt) {
      t.set((x, z) => 2 + 1.5 * t.blob(x, z, 12));
      t.hills({ h: 5, scale: 12, ridged: true });
      t.peak(8, 16, { h: 17, r: 18, sharp: 1.3, rough: 0.7, spurs: 3 });
      t.range([[-22, 0], [-14, 12], [-18, 24]], { h: 12, w: 11 });
      t.range([[14, -14], [24, -2], [22, 14]], { h: 11, w: 10 });
      // main island with two fjords, then the small ones
      const path: [number, number][] = [[-28, -6], [-20, -18], [-10, -16], [-7, -3], [-2, -2], [-1, -17], [8, -24], [22, -18], [30, -4], [27, 12], [17, 14], [12, 8], [13, 20], [6, 30], [-10, 30], [-22, 22], [-30, 8]];
      t.set((x, z, h) => h);
      const base = t.H.slice();
      t.island(path, { rough: 3.2, shore: 2, base: 1, scale: 8 });
      for (const [x, z, r, h] of [[-36, -28, 9, 8], [-4, -40, 7, 6], [34, -32, 10, 9], [40, 22, 8, 7], [20, 40, 7, 5], [-34, 36, 10, 8], [-42, 6, 5, 9]] as const) {
        t.each((px, pz, i) => {
          const s = r - Math.hypot(px - x, pz - z) + t.blob(px, pz, 6, 4, 2) * 4;
          if (s > 0) t.H[i] = Math.max(t.H[i]!, 0.1 + 0.9 * smooth(0, 1.2, s) + h * Math.pow(clamp(s / r), 1.4) + base[i]! * 0.12 * smooth(0, 3, s));
        });
      }
      // rock needle for Kaer Trolde
      t.plateau([[-9, -11], [-4, -13], [-2, -9], [-5, -5], [-9, -7]], { h: 13, edge: 1, rough: 0.6 });
      t.plateau([[-17, -11], [-13, -13], [-12, -9], [-16, -8]], { h: 11, edge: 1.2, rough: 0.6 });
      t.erode({ amount: 150, strength: 0.4 });
      t.layer('grass', undefined, { colors: ['#2f3b26', '#4c5632', '#6c7044', '#8c8a5c'] });
      t.layer('forest', (p) => smooth(-0.1, 0.25, t.blob(p.x, p.z, 10, 3, 5)) * smooth(10, 7, p.h) * smooth(1.6, 1, p.slope) * smooth(0.6, 1.6, p.shore), { colors: ['#0f1c18', '#1c2e24', '#2e4332', '#46583f'], plant: 'pine' });
      t.layer('rock', (p) => smooth(1.1, 1.8, p.slope), { colors: ['#272c30', '#424a50', '#646d72', '#8d969a'] });
      t.layer('snow', (p) => smooth(10, 13.5, p.h + t.blob(p.x, p.z, 6) * 2) * smooth(2.4, 1.4, p.slope));
      t.layer('sand', (p) => smooth(1, 0.3, p.shore) * smooth(0.8, 0.3, p.slope) * smooth(1.2, 0.3, p.h), { colors: ['#4c4c46', '#6c6a60', '#8c887a', '#a8a394'] });
    },
  },

  toussaint: {
    n: 512,
    seed: 41,
    out: { g: 161, tex: 512 },
    sculpt(t: Sculpt) {
      t.set((x, z) => 4 + 1.2 * t.blob(x, z, 16));
      t.hills({ h: 3.5, scale: 13 });
      t.range([[-40, -24], [-20, -37], [6, -36]], { h: 18, w: 15 });
      t.range([[20, -36], [38, -20], [42, 4]], { h: 15, w: 13 });
      t.peak(0, -5, { h: 7, r: 17, sharp: 1.1, rough: 0.3 });
      t.cut([[-44, -18], [-24, -43], [20, -44], [45, -20], [44, 22], [22, 43], [-22, 42], [-45, 18]], { rough: 3, scale: 9 });
      t.flatten(0, -4, 10, { h: 10, edge: 6 });
      t.flatten(-21, 18, 7, { edge: 4 });
      t.erode({ amount: 160, strength: 0.35 });
      t.river([[30, -28], [20, -8], [16, 10], [2, 20], [-6, 32], [-8, 44]], { w: 2.4, start: 0.4 });
      t.layer('grass', undefined, { colors: ['#59662a', '#82873a', '#aaa04a', '#c8b862'] });
      t.layer('fields', (p) => smooth(-0.15, 0.1, t.blob(p.x, p.z, 11, 3, 4)) * smooth(0.6, 0.35, p.slope) * smooth(11, 13, Math.hypot(p.x, p.z + 4)), { colors: ['#5c6a22', '#8a8a2c', '#c4a63a', '#7d4a50'], plant: 'vine' });
      t.layer('forest', (p) => smooth(0.1, 0.35, t.blob(p.x, p.z, 8, 3, 9) + smooth(-14, -30, p.z) * 0.3) * smooth(1.3, 0.8, p.slope) * smooth(12, 14, Math.hypot(p.x, p.z + 4)) * smooth(16, 12, p.h), { colors: ['#27361a', '#40551f', '#66742a', '#8c8c36'], plant: 'grove' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), { colors: ['#5a5046', '#827464', '#a89880', '#c8b89c'] });
      t.layer('snow', (p) => smooth(15, 19, p.h + t.blob(p.x, p.z, 6) * 2) * smooth(2.2, 1.3, p.slope));
      const road = { w: 1, color: '#d0b882', alpha: 0.85 };
      t.road([[0, 7], [-6, 14], [-21, 18], [-44, 20]], road);
      t.road([[0, 7], [10, 16], [14, 30], [20, 44]], road);
    },
  },

  kaermorhen: {
    n: 512,
    seed: 63,
    out: { g: 161, tex: 512 },
    sculpt(t: Sculpt) {
      t.set((x, z) => 3 + 1.5 * t.blob(x, z, 12));
      t.range([[-38, 12], [-34, -18], [-12, -36], [16, -36], [36, -16], [38, 14]], { h: 24, w: 16 });
      t.range([[-36, 14], [-24, 32], [-10, 38]], { h: 10, w: 11 });
      t.range([[36, 16], [26, 32], [14, 38]], { h: 11, w: 11 });
      t.cut([[-44, -20], [-20, -43], [22, -44], [44, -18], [43, 24], [20, 43], [-22, 42], [-44, 20]], { rough: 3, scale: 8 });
      t.plateau([[-4, -18], [8, -20], [14, -12], [10, -4], [-2, -6]], { h: 9, edge: 2, rough: 1 });
      t.erode({ amount: 200, strength: 0.5, area: (x, z) => 1 - 0.9 * smooth(13, 8, Math.hypot(x - 5, z + 12)) });
      t.lake([[-20, 8], [-6, 6], [2, 14], [-4, 24], [-18, 22]], { rough: 2.5 });
      t.river([[20, -18], [18, 2], [6, 10], [-4, 14]], { w: 1.6 });
      t.layer('grass', undefined, { colors: ['#3a4228', '#5a5c34', '#7c7444', '#9a8e58'] });
      t.layer('forest', (p) => smooth(-0.2, 0.15, t.blob(p.x, p.z, 9, 3, 5)) * smooth(12, 8, p.h) * smooth(1.4, 0.9, p.slope) * smooth(0.6, 1.6, p.shore) * smooth(11, 14, Math.hypot(p.x - 5, p.z + 12)), { colors: ['#101b14', '#1d2b1e', '#32402a', '#4a5434'], plant: 'pine' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), rockC);
      t.layer('snow', (p) => smooth(12, 16, p.h + t.blob(p.x, p.z, 6) * 2.5) * smooth(2.4, 1.3, p.slope));
      t.road([[2, -6], [8, 6], [12, 22], [4, 42]], { w: 1, color: '#9a8660' });
    },
  },

  whiteorchard: {
    n: 512,
    seed: 19,
    out: { g: 161, tex: 512 },
    sculpt(t: Sculpt) {
      t.set((x, z) => 4 + 1.5 * t.blob(x, z, 14));
      t.hills({ h: 3.5, scale: 14 });
      t.range([[-40, -26], [-16, -36], [10, -32]], { h: 10, w: 13 });
      t.range([[34, -16], [38, 8], [30, 28]], { h: 8, w: 12 });
      t.cut([[-42, -18], [-18, -41], [24, -40], [43, -14], [40, 26], [14, 43], [-24, 40], [-43, 16]], { rough: 3.5, scale: 8 });
      t.flatten(0, 6, 11, { h: 4.6, edge: 5 });
      t.erode({ amount: 140, strength: 0.3 });
      t.river([[24, -30], [16, -10], [16, 8], [6, 22], [-12, 28], [-42, 24]], { w: 2.6, start: 0.4 });
      t.layer('grass', undefined, { colors: ['#4c5c28', '#6e7a32', '#94923e', '#b4aa54'] });
      t.layer('flowers', (p) => smooth(0.05, 0.3, t.blob(p.x, p.z, 7, 3, 2)) * smooth(0.5, 0.3, p.slope), { colors: ['#6c7a34', '#8e9446', '#d8d4b0', '#efe8d4'] });
      t.layer('forest', (p) => smooth(-0.05, 0.25, t.blob(p.x, p.z, 8, 3, 7) + smooth(20, 34, Math.hypot(p.x, p.z - 4)) * 0.35) * smooth(1.2, 0.8, p.slope) * smooth(12, 16, Math.hypot(p.x, p.z - 6)) * smooth(0.6, 1.6, p.shore), { colors: ['#1c2c16', '#2f4420', '#4c5e2a', '#6c7436'], plant: 'wood' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), rockC);
      t.road([[-42, 6], [-20, 10], [0, 5], [14, 2], [30, -4], [42, -10]], { w: 1.1, color: '#b49c6c' });
      t.clear((x, z) => clamp(smooth(10, 13, Math.hypot(x, z - 6))));
    },
  },
});
