import { defineBake, smooth, clamp, lerp, spline, polyDist, type Pt } from '../lib/index.ts';

/** Midgard 2018: the Lake of Nine as a kettle of rock walls, low in the south, the Mountain high in the north. */
const LAKE: Pt[] = [[-6, -21], [6, -20], [13, -23], [19, -17], [18, -9], [24, -3], [23, 7], [17, 11], [18, 18], [9, 22], [1, 19], [-8, 23], [-17, 18], [-18, 10], [-25, 6], [-23, -4], [-18, -8], [-19, -17], [-12, -18]];
const LEVEL = 2;

export default defineBake({
  main: {
    seed: 418,
    sculpt(t) {
      const shore = spline(LAKE, 0.8, true);
      /** units outside the shore, negative in the lake */
      const out = (x: number, z: number) => -(polyDist(x, z, shore) + t.blob(x, z, 5, 4, 2) * 1.6);
      /** how high the wall stands: tall in the north, low towards the camera */
      const wall = (x: number, z: number) => {
        const south = smooth(2, 24, z - Math.abs(x) * 0.15);
        const north = smooth(2, -22, z);
        return lerp(lerp(7.2, 10.5, north), 1.5, south) * (1 + 0.28 * t.blob(x, z, 9, 3, 5));
      };
      t.set((x, z) => {
        const d = out(x, z);
        return LEVEL + 0.35 + wall(x, z) * smooth(0.8, 4.5, d) + 0.7 * t.blob(x, z, 11) * smooth(1, 6, d);
      });
      t.hills({ h: 3.4, scale: 8, ridged: true, area: (x, z) => smooth(3, 9, out(x, z)) * (1 - 0.75 * smooth(10, 26, z)) });

      // crags on the rim
      t.range([[-39, -26], [-34, -12], [-36, 2], [-33, 14]], { h: 6, w: 11 });
      t.range([[39, -26], [34, -10], [36, 4], [34, 14]], { h: 6, w: 11 });
      t.range([[-42, -34], [-28, -34], [-18, -30], [-12, -33]], { h: 8, w: 10 });
      t.range([[12, -33], [20, -30], [30, -35], [42, -33]], { h: 8, w: 10 });
      // the Mountain
      t.peak(0, -36, { h: 19, r: 17, sharp: 1.45, rough: 0.55, spurs: 2.2 });
      // two crags that the serpent wraps around
      t.peak(-26, -10, { h: 6, r: 8, sharp: 1.3, rough: 0.5 });
      t.peak(27, 1, { h: 6.5, r: 8, sharp: 1.3, rough: 0.5 });

      t.cut([[-40, -47], [40, -47], [47, -38], [46, 34], [38, 46], [-36, 47], [-47, 36], [-46, -38]], { rough: 2, scale: 6 });

      t.flatten(-10, 38, 3.4, { h: 3.6, edge: 3 });
      t.flatten(20, 28, 3.4, { h: 3.4, edge: 2.5 });
      t.flatten(-23, 18, 2.6, { h: 3, edge: 2.5 });

      t.erode({ amount: 220, strength: 0.45, area: (x, z) => smooth(0, 3, out(x, z)) });
      t.lake(LAKE, { level: LEVEL, rough: 1.3, shore: 1.6 });
      // temple island and small rocks in the lake
      t.flatten(0, 3, 4.2, { h: LEVEL + 0.55, edge: 1.2 });
      t.flatten(-13, 12, 1.2, { h: LEVEL + 0.4, edge: 1 });
      t.each((x, z, i) => {
        if (Math.hypot(x, z - 3) < 5.2 || (x + 13) ** 2 + (z - 12) ** 2 < 4) t.W[i] = t.W[i]! * smooth(LEVEL + 0.15, LEVEL - 0.1, t.H[i]!);
      });
      t.river([[0, -29], [2, -25], [3, -21], [4, -18]], { w: 1.2, level: LEVEL });
      t.river([[-26, 30], [-20, 26], [-14, 21], [-12, 18]], { w: 1, level: LEVEL });
      t.slump(2.6, 3);

      // --- paint
      const south = (x: number, z: number) => smooth(14, 26, z + t.blob(x, z, 9) * 5);
      t.layer('grass', undefined, { colors: ['#2d3326', '#4a4a30', '#6d6238', '#8d7a45'] });
      t.layer('dirt', (p) => smooth(0.1, 0.55, t.blob(p.x, p.z, 7, 3, 8)) * (1 - south(p.x, p.z)), { colors: ['#4a3f2a', '#77602f', '#9a7b36', '#bd9a48'] });
      t.layer('snow', (p) => south(p.x, p.z) * smooth(-0.45, 0.25, t.blob(p.x, p.z, 8, 3, 1)) * smooth(1.4, 0.8, p.slope));
      t.layer('forest', (p) => smooth(-0.25, 0.15, t.blob(p.x, p.z, 7, 3, 3)) * (1 - south(p.x, p.z)) * smooth(1.1, 0.7, p.slope) * smooth(0.3, 1, p.shore) * smooth(11, 8, p.h), { colors: ['#4d3510', '#86601a', '#b88a2a', '#d9ae46'], plant: 'birch' });
      t.layer('forest', (p) => south(p.x, p.z) * smooth(-0.4, 0.1, t.blob(p.x, p.z, 7, 3, 6)) * smooth(1.2, 0.7, p.slope) * smooth(0.3, 1, p.shore), { colors: ['#0d1a1b', '#18292a', '#2c4140', '#5b7372'], plant: 'pine' });
      t.layer('forest', (p) => (1 - south(p.x, p.z)) * smooth(0.05, 0.4, t.blob(p.x, p.z, 9, 3, 12)) * smooth(1.2, 0.7, p.slope) * smooth(0.4, 1.2, p.shore) * smooth(10, 7, p.h), { colors: ['#0e1c1c', '#1a2e2c', '#2b443d', '#46605a'], plant: 'spruce' });
      t.layer('forest', (p) => smooth(-8, -20, p.z) * smooth(-0.15, 0.25, t.blob(p.x, p.z, 6, 3, 15)) * smooth(1.3, 0.8, p.slope) * smooth(14, 10, p.h) * smooth(0.6, 1.4, p.shore), { colors: ['#121f22', '#203235', '#344a4a', '#5a706c'], plant: 'spruce' });
      t.layer('rock', (p) => smooth(0.75, 1.3, p.slope + t.blob(p.x, p.z, 3, 3, 4) * 0.2), { colors: ['#20282c', '#37424a', '#56646a', '#86918f'] });
      t.layer('snow', (p) => smooth(14, 18, p.h + t.blob(p.x, p.z, 6) * 2 + p.curve * 1.5) * smooth(1.8, 0.9, p.slope));
      t.layer('snow', (p) => smooth(-24, -38, p.z + t.blob(p.x, p.z, 7) * 4) * smooth(9, 13, p.h + t.blob(p.x, p.z, 4) * 2) * smooth(1.2, 0.6, p.slope));
      t.layer('sand', (p) => smooth(0.8, 0.2, p.shore) * smooth(0.6, 0.25, p.slope) * smooth(3.2, 2.4, p.h), { colors: ['#3a3f3c', '#55584f', '#747466', '#939080'] });
      t.layer('paving', (p) => smooth(4.4, 3.8, Math.hypot(p.x, p.z - 3)), { colors: ['#3f4442', '#5d635d', '#80857a', '#a0a392'] });
      t.road([[-10, 36], [-11, 29], [-8, 23]], { w: 0.5, color: '#8a7448' });
      t.road([[20, 27], [13, 24], [8, 22]], { w: 0.45, color: '#8a7448' });
      t.road([[-10, 36], [-18, 27], [-23, 19], [-20, 16]], { w: 0.4, color: '#7d6c48' });
      // the lake bed stays dark, the overview map has no water of its own
      t.tint((p, rgb) => {
        const w = t.W[p.i]!;
        return [lerp(rgb[0], 0.07, w), lerp(rgb[1], 0.22, w), lerp(rgb[2], 0.25, w)];
      });
      t.clear((x, z) => clamp(smooth(3.2, 5, Math.hypot(x + 10, z - 38)) * smooth(3.2, 5, Math.hypot(x - 20, z - 28)) * smooth(3.6, 5.5, Math.hypot(x + 22, z - 19)) * smooth(4.5, 6, Math.hypot(x, z - 3))));
    },
  },
});
