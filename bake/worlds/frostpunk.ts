import { defineBake, smooth, clamp, lerp } from '../lib/index.ts';

/** A warm hollow in an endless snow plain, walled by ice and rock. */
export default defineBake({
  main: {
    seed: 1887,
    sculpt(t) {
      t.set((x, z) => 4.6 + 1.1 * t.blob(x, z, 19) + 0.35 * t.blob(x, z, 6, 3, 2));
      t.dunes({ h: 0.45, scale: 7, dir: 70, area: (x, z) => smooth(34, 40, Math.hypot(x, z)) });

      // bean-shaped: wide in the west, a bay to the north-east, a waist in between
      const rad = (x: number, z: number) => {
        const a = Math.hypot((x + 8) * 0.95, (z - 3) * 1.12) - 22;
        const b = Math.hypot((x - 15) * 1.1, (z + 9) * 1.05) - 16;
        const k = clamp(0.5 + (b - a) / 16);
        return lerp(b, a, k) - 8 * k * (1 - k) + 30 + t.blob(x, z, 9, 4, 5) * 2.4;
      };
      // jagged rim: high in the north, low towards the viewer
      t.add((x, z) => {
        const d = rad(x, z);
        const north = smooth(22, -30, z);
        return (1.6 + 5.6 * north) * Math.exp(-(((d - 31.5) / 3.6) ** 2)) * (0.75 + 0.5 * t.blob(x, z, 4.5, 3, 9));
      });
      // the floor of the hollow
      t.set((x, z, h) => lerp(h, 1.2 + 0.12 * t.blob(x, z, 5), smooth(30, 27.5, rad(x, z))));
      t.range([[-48, -46], [-22, -48], [4, -44], [26, -49], [48, -42]], { h: 6, w: 8, sharp: 1.4 });
      t.peak(-46, 6, { h: 7, r: 10, sharp: 1.3 });
      t.peak(45, 14, { h: 5, r: 9, sharp: 1.3 });

      t.terrace({ step: 1.5, sharp: 0.5, area: (x, z) => smooth(27, 29, rad(x, z)) * smooth(37, 34, rad(x, z)) });
      t.flatten(37, -35, 5, { h: 4.6, edge: 2 });
      t.flatten(-38, -35, 5, { h: 4.8, edge: 2 });
      t.erode({ amount: 160, strength: 0.4, area: (x, z) => smooth(27, 30, rad(x, z)) });
      // the way out of the hollow to the south
      t.valley([[0, 25], [2, 33], [0, 40], [3, 49]], { w: 6, depth: 2.6, flat: 0.5, floor: 1.2 });
      t.sheet(1.5);

      t.layer('snow');
      t.layer('rock', (p) => smooth(0.8, 1.35, p.slope), { colors: ['#1d2433', '#33405a', '#55637e', '#8593ab'] });
      t.layer('ice', (p) => smooth(0.55, 0.9, p.slope) * smooth(0.0, 0.35, t.blob(p.x, p.z, 4, 3, 7)), { colors: ['#2f5a7a', '#4f86a8', '#86bcd2', '#c4e6ee'] });
      // thawed ground around the heart, trodden paths further out
      t.layer('dirt', (p) => smooth(8.5, 4, Math.hypot(p.x, p.z) + t.blob(p.x, p.z, 3) * 1.6), { colors: ['#2a1d1a', '#46302a', '#624438', '#7c5a48'] });
      const spiral = Array.from({ length: 34 }, (_, i): [number, number] => {
        const w = i * 0.38;
        const r = 4.5 + i * 0.56;
        return [Math.sin(w) * r * 1.12 - 1, Math.cos(w) * r * 0.82 + 1];
      });
      t.road(spiral, { w: 0.75, color: '#4a4456', alpha: 0.8 });
      // the knoll the heart stands on
      t.plateau([[-4.5, -1], [-1, -4.5], [3.5, -3.5], [4.5, 1], [1, 4.5], [-3.5, 3.5]], { h: 2.6, edge: 1.2, rough: 0.8 });
      t.road([[1, 18], [2, 26], [2, 33], [0, 40], [3, 48]], { w: 0.8, color: '#565a6e', alpha: 0.7 });
      t.road([[2, 40], [20, 38], [38, 20], [40, -10], [37, -32]], { w: 0.4, color: '#7884a0', alpha: 0.6 });
      t.road([[2, 40], [-22, 38], [-40, 18], [-42, -12], [-38, -32]], { w: 0.4, color: '#7884a0', alpha: 0.6 });

      // the warm light of the heart, painted into the snow
      t.tint(({ x, z, i }, [r, g, b]) => {
        const d = Math.hypot(x, z);
        const k = clamp(1 - d / 24) ** 1.6;
        t.E[i] = Math.max(t.E[i]!, 0.16 * clamp(1 - d / 15) ** 2);
        return [lerp(r, r * 1.28 + 0.08, k), lerp(g, g * 0.6, k), lerp(b, b * 0.6, k)];
      });
      t.clear((x, z) => smooth(29, 33, Math.hypot(x, z)) * smooth(4, 7, Math.hypot(x - 37, z + 35)) * smooth(4, 7, Math.hypot(x + 38, z + 35)));
    },
  },
});
