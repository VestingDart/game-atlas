import { defineBake, smooth, clamp, shoal, type Pt } from '../lib/index.ts';
import { polyDist, spline } from '../lib/grid.ts';

/** The Lands Between: a broken ring of regions around an inner sea, stepped with cliffs. */
export default defineBake({
  main: {
    seed: 1245,
    sculpt(t) {
      const n = t.noise;
      const inside = (path: Pt[]) => {
        const p = spline(path, 0.7, true);
        return (x: number, z: number, rough = 2, sc = 5) => polyDist(x, z, p) + n.fbm(x / sc + 4.3, z / sc + 9.1, 5) * rough;
      };

      t.set((x, z) => 1.3 + 0.55 * t.blob(x, z, 14));
      t.hills({ h: 1.3, scale: 8 });
      // the hills between Limgrave and the lake
      t.range([[-30, 19], [-22, 15.5], [-16, 15], [-11, 12]], { h: 2.6, w: 6 });
      // rim of Liurnia in the west, the Caria side
      t.range([[-45, -4], [-44, 8], [-37, 18], [-28, 24]], { h: 4.5, w: 7 });
      // Caelid: broken ground
      t.hills({ h: 3.2, scale: 7, ridged: true, area: (x, z) => smooth(12, 24, x) * smooth(4, 14, z) });

      t.island([[-43, -31], [-31, -37], [-18, -34], [-8, -36], [5, -34], [13, -43], [28, -46], [40, -40], [45, -29], [38, -20], [44, -13], [50, -2], [43, 5], [47, 14], [43, 24], [46, 32], [37, 41], [25, 37], [15, 41], [7, 34], [-2, 36], [-7, 34], [-8, 38], [-3, 43], [-8, 48], [-17, 47], [-21, 42], [-16, 37], [-13, 33], [-21, 35], [-27, 29], [-32, 25], [-42, 16], [-47, 3], [-43, -6], [-48, -17], [-46, -25]], { rough: 2.6, shore: 1.6, base: 0.5, scale: 7 });

      // Altus: the great step up
      t.plateau([[-37, -32], [-22, -31], [-8, -31], [8, -29], [15, -22], [14, -9], [8, -4.5], [-4, -5], [-14, -6.5], [-20, -10], [-30, -9], [-38, -12], [-43, -19], [-42, -27]], { h: 6.4, edge: 0.55, rough: 1.7, scale: 4 });
      // Mountaintops of the Giants
      t.plateau([[16, -39], [28, -44], [40, -38], [42, -28], [35, -20], [25, -19], [17, -23], [13, -31]], { h: 8.2, edge: 0.7, rough: 2.2 });
      // Dragon barrow above Caelid, Stormhill, Redmane rock
      t.plateau([[24, 6], [33, 3], [42, 8], [41, 15], [31, 15], [24, 12]], { h: 4.6, edge: 0.6, rough: 1.8 });
      t.plateau([[-21, 12.5], [-15, 11.5], [-11.5, 15], [-13.5, 19], [-20, 18.5]], { h: 4.3, edge: 0.5, rough: 1 });

      // the giants' range
      t.peak(21, -35, { h: 7.5, r: 9, sharp: 1.5, rough: 0.55 });
      t.peak(35, -33, { h: 6, r: 8, sharp: 1.4, rough: 0.55 });
      t.range([[14, -40], [24, -41], [33, -40], [41, -31]], { h: 4.5, w: 6 });
      t.range([[38, -30], [34, -22], [27, -20]], { h: 3, w: 5 });
      // Mount Gelmir
      t.volcano(-35, -21, { h: 8.5, r: 11, crater: 2.2 });
      t.range([[-43, -30], [-34, -30], [-26, -31]], { h: 3, w: 5 });

      t.flatten(1.5, -13.5, 7.6, { h: 7.0, edge: 2.2 });
      t.flatten(-16, 15.2, 2.6, { h: 4.6, edge: 0.8 });
      t.flatten(33, 30, 3.2, { h: 2.3, edge: 1.2 });
      t.flatten(-6, 25, 2.2, { edge: 2 });
      t.flatten(23, -30, 2.4, { h: 9.2, edge: 1.2 });
      t.flatten(8, -28, 1.6, { edge: 1.2 });
      t.flatten(-34.6, -14.6, 2.1, { edge: 1 });

      t.erode({ amount: 200, strength: 0.34, area: (x, z) => 1 - 0.95 * smooth(10, 7, Math.hypot(x - 1.5, z + 13.5)) });

      // ---- Liurnia: a drowned basin
      const liur = inside([[-41, -8], [-30, -6.5], [-20, -6.5], [-12, -2], [-13, 6], [-18, 10.5], [-28, 14], [-37, 11], [-42, 3]]);
      t.set((x, z, h) => {
        const s = liur(x, z, 2.6);
        if (s < -0.8) return h;
        const flat = 0.02 + n.fbm(x / 2.6 + 30, z / 2.6, 4) * 0.55;
        return h + (flat - h) * smooth(-0.8, 0.9, s);
      });
      // the academy rock and the broken causeway isles
      t.plateau([[-27, -5.5], [-22.5, -6], [-20.5, -3], [-22.5, -0.8], [-26.5, -1.2], [-28, -3.5]], { h: 2.7, edge: 0.5, rough: 0.7 });
      t.flatten(-31, 6, 1.6, { h: 0.8, edge: 0.8 });

      // ---- the inner sea, open to the east
      const sea = inside([[-10, 1.5], [-6, -2.5], [2, -3.5], [9, -3], [14, -8], [18, -16], [22, -16], [24, -10], [32, -11], [42, -12], [54, -10], [54, -1], [40, 1], [30, 0], [22, 4], [18, 11], [9, 13.5], [0, 12], [-7, 8]]);
      t.set((x, z, h) => {
        const s = sea(x, z, 2.6, 4);
        if (s < -0.7) return h;
        return h + (Math.min(h, -4.8) - h) * smooth(-0.7, 0.8, s);
      });
      // sea stacks in the depth
      for (const [x, z, r, hh] of [[1, 3, 1.3, 3.4], [6, 7, 0.9, 2.2], [13, 1, 1.1, 2.8], [-4, 5, 0.8, 1.6], [34, -5, 1.2, 2.4]] as const)
        t.each((px, pz, i) => {
          const d = Math.hypot(px - x, pz - z) + n.fbm(px, pz, 3) * 0.6;
          const k = smooth(r, r * 0.55, d);
          if (k > 0) t.H[i] = Math.max(t.H[i]!, -4.8 + (hh + 4.8) * k);
        }, [x - 3, z - 3, x + 3, z + 3]);
      // Haligtree island beyond the northern sea
      t.each((x, z, i) => {
        const s = 1 - Math.hypot((x + 3) / 6.5, (z + 45.5) / 3.4) + n.fbm(x / 3, z / 3, 4) * 0.35;
        const k = smooth(0, 0.3, s);
        if (k > 0) t.H[i] = Math.max(t.H[i]!, shoal(0, 6) + 2.4 * k);
      }, [-14, -50, 8, -38]);

      t.lake([[30.5, 21], [35, 20], [37, 23], [33, 25], [30, 24]], { rough: 0.8 });
      t.river([[-6, -30], [-14, -23], [-19, -17], [-21, -12], [-22, -8]], { w: 0.8 });
      t.river([[-9, 30], [-5, 22], [-7, 16], [-5, 11]], { w: 0.7 });

      // ---- paint
      const caelid = (x: number, z: number) => smooth(11, 19, x + t.blob(x, z, 8) * 5) * smooth(-2, 6, z + t.blob(x, z, 9, 4, 2) * 4);
      const altus = (x: number, z: number) => smooth(-4, -8, z + t.blob(x, z, 7) * 2) * smooth(19, 13, x) * smooth(-37, -33, z);
      const snow = (x: number, z: number) => smooth(10, 17, x + t.blob(x, z, 7) * 4) * smooth(-13, -20, z);
      const liurnia = (x: number, z: number) => smooth(-8, -15, x + t.blob(x, z, 6) * 3) * smooth(-12, -7, z) * smooth(18, 11, z);
      const gelmir = (x: number, z: number) => smooth(12, 8, Math.hypot(x + 35, z + 21) + t.blob(x, z, 5) * 3);
      const weeping = (z: number) => smooth(33, 38, z);

      t.layer('grass', undefined, { colors: ['#2f3a1c', '#4c5a24', '#6e7a2e', '#97943f'] });
      t.layer('grass', (p) => weeping(p.z) * smooth(12, 4, p.x), { colors: ['#27332a', '#3d4c39', '#56654a', '#75805c'] });
      t.layer('grass', (p) => liurnia(p.x, p.z), { colors: ['#1d3238', '#31505a', '#4d7074', '#7f9a94'] });
      t.layer('grass', (p) => altus(p.x, p.z), { colors: ['#4a3810', '#7a5a14', '#a67d1e', '#c8a038'] });
      t.layer('grass', (p) => smooth(-20, -30, p.z) * smooth(2, -8, p.x) * smooth(-40, -34, p.z) * 0.6, { colors: ['#4c3a14', '#6f5520', '#8d7430', '#ac9448'] });
      t.layer('dirt', (p) => caelid(p.x, p.z), { colors: ['#231210', '#46201a', '#713022', '#9c5a3c'] });
      t.layer('swamp', (p) => caelid(p.x, p.z) * smooth(0.02, 0.3, t.blob(p.x, p.z, 5, 3, 7)), { colors: ['#1c0a0c', '#3e1216', '#6e1e1c', '#9c4636'] });
      t.layer('ash', (p) => gelmir(p.x, p.z), { colors: ['#171312', '#2b2421', '#443833', '#5e4d42'] });
      t.layer('lava', (p) => gelmir(p.x, p.z) * clamp(smooth(3.4, 1.8, Math.hypot(p.x + 35, p.z + 21)) + smooth(0.14, 0.45, p.flow) * 0.9), { glow: 0.9 });
      t.layer('snow', (p) => snow(p.x, p.z) * smooth(2.4, 1.4, p.slope));
      t.layer('snow', (p) => smooth(-38, -42, p.z) * smooth(12, 5, Math.abs(p.x + 3)) * 0.7);

      t.layer('forest', (p) => smooth(10, 16, p.z) * (1 - caelid(p.x, p.z)) * smooth(-24, -16, p.x + p.z * 0.1) * smooth(1.0, 0.6, p.slope) * smooth(0.5, 1.3, p.shore) * smooth(-0.04, 0.3, t.blob(p.x, p.z, 6, 3, 3)), { colors: ['#131f0e', '#223414', '#3a4c1c', '#5a6a28'], plant: 'green' });
      t.layer('forest', (p) => altus(p.x, p.z) * (1 - gelmir(p.x, p.z)) * smooth(1.0, 0.6, p.slope) * smooth(0.3, 1, p.shore) * smooth(0.0, 0.3, t.blob(p.x, p.z, 6, 3, 5)), { colors: ['#4a2e06', '#7d500a', '#ac7a12', '#d2a628'], plant: 'gold' });
      t.layer('forest', (p) => liurnia(p.x, p.z) * smooth(0.05, 0.3, p.h) * smooth(0.0, 0.3, t.blob(p.x, p.z, 5, 3, 8)) * 0.7, { colors: ['#10262a', '#1d3c40', '#33585a', '#52767a'], plant: 'marsh' });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope), { colors: ['#2b2723', '#4a433a', '#6e6455', '#948874'] });
      t.layer('rock', (p) => caelid(p.x, p.z) * smooth(0.8, 1.3, p.slope), { colors: ['#200b0a', '#3d1712', '#63291c', '#8a4630'] });
      t.layer('rock', (p) => snow(p.x, p.z) * smooth(1.6, 2.6, p.slope), { colors: ['#2e333c', '#4b535e', '#6d7681', '#959da6'] });
      t.layer('sand', (p) => smooth(0.6, 0.15, p.shore) * smooth(0.7, 0.2, p.slope) * smooth(0.6, 0.2, p.h) * (1 - liurnia(p.x, p.z)), { colors: ['#5c5440', '#7d7256', '#9e9274', '#bcb092'] });
      t.layer('paving', (p) => smooth(7.8, 7.0, Math.hypot(p.x - 1.5, p.z + 13.5)), { colors: ['#5a4524', '#86693a', '#ab8c50', '#c9ac6c'] });

      const road = { w: 0.34, color: '#a38b58', alpha: 0.7 };
      t.road([[-6, 25], [-10, 20], [-14, 17], [-16, 15]], road);
      t.road([[-6, 25], [4, 20], [13, 18], [22, 22], [31, 29]], road);
      t.road([[-19, 14], [-22, 8], [-21, 2], [-23, -2]], road);
      t.road([[-21, -5], [-17, -10], [-10, -11], [-6, -13]], road);
      t.road([[7, -17], [8, -28], [14, -30], [22, -30]], road);
      t.road([[-6, 25], [-11, 34], [-11, 42]], road);
      t.clear((x, z) => clamp(smooth(8, 9.5, Math.hypot(x - 1.5, z + 13.5)) * smooth(2.6, 3.6, Math.hypot(x + 16, z - 15.2)) * smooth(2, 3.2, Math.hypot(x + 6, z - 25)) * smooth(3.2, 4.2, Math.hypot(x - 33, z - 30))));
    },
  },
});
