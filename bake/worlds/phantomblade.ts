import { defineBake, smooth } from '../lib/index.ts';
import { MASSIF, CREEK, LUSEE, MEIGU, outside, type Massif } from '../../src/worlds/phantomblade/shape.ts';

/** Wulin as an ink painting: tables of rock in a sea of mist. The karst needles are built in the scene. */
export default defineBake({
  main: {
    seed: 415,
    out: { far: 49 },
    sculpt(t) {
      const all: Massif[] = Object.values(MASSIF);
      t.set((x, z) => {
        const [wx, wz] = t.warp(x, z, 4, 1.6);
        let h = -7;
        for (const m of all) {
          const d = outside(m, wx, wz);
          let v: number;
          if (d <= 0) v = m.top + 0.12 * t.blob(x, z, 2.5);
          else {
            const rib = t.noise.ridge(x / 1.7 + m.x, z / 1.7 + m.z, 4, 0.55);
            v = m.top - d * 3.4 * (0.6 + 0.8 * rib) - 0.2 * smooth(0, 0.3, d);
          }
          if (v > h) h = v;
        }
        return h;
      });
      t.river(CREEK, { w: 1.3, level: 2.3, bank: 1 });
      t.lake(LUSEE, { level: 2.7, rough: 0.5, shore: 0.9 });
      t.lake(MEIGU, { level: 3.1, rough: 0.6, shore: 0.9 });

      const near = (m: Massif, p: { x: number; z: number }, pad = 0) => smooth(1 + pad, -0.2 + pad, outside(m, p.x, p.z) + t.blob(p.x, p.z, 2.5) * 0.5);
      // ink washes: from paper to soot
      t.layer('grass', undefined, { colors: ['#4a4c46', '#62645a', '#7c7c70', '#98958a'] });
      t.layer('grass', (p) => smooth(-0.1, 0.35, t.blob(p.x, p.z, 4, 4, 2)), { colors: ['#32372f', '#474d42', '#5c6253', '#757866'] });
      t.layer('dirt', (p) => smooth(0.05, 0.4, t.blob(p.x, p.z, 3, 3, 7)), { colors: ['#6e6a5e', '#88836f', '#a19c8a', '#b7b19f'], alpha: 0.6 });
      t.layer('grass', (p) => near(MASSIF.wald, p), { colors: ['#3c201c', '#582a22', '#723428', '#8a4a38'], edge: 0.6, alpha: 0.75 });
      t.layer('rock', (p) => smooth(0.8, 1.4, p.slope), { colors: ['#2c2e30', '#55565a', '#85837c', '#bbb6a8'] });
      const pave = ['#55534c', '#726f66', '#8f8b7e', '#aba696'];
      t.layer('paving', (p) => near(MASSIF.pang, p, -2.4), { colors: pave });
      t.layer('paving', (p) => near(MASSIF.anwesen, p, -1.3), { colors: pave });
      t.layer('dirt', (p) => near(MASSIF.lager, p, -1), { colors: ['#4a443a', '#635c4e', '#7c7462', '#948b76'] });
      const road = { w: 0.45, color: '#c4bca6', alpha: 0.75 };
      t.road([[-34, 29], [-28, 28], [-22, 27], [-18, 25]], road);
      t.road([[-40, 14], [-36, 17], [-31, 20]], road);
      t.road([[-11, 17], [-6, 15], [1, 15.5], [5, 17]], road);
      t.road([[11, 11], [16, 10], [21, 8]], road);
      t.road([[-25, 10], [-20, 7], [-14, 6]], road);

      // planting
      const green = (p: { slope: number; h: number; shore: number }) => smooth(2.6, 1.5, p.slope) * smooth(0.6, 1.8, p.h) * smooth(0.1, 0.45, p.shore);
      t.layer('flat', (p) => green(p) * near(MASSIF.tal, p, 0.4), { colors: ['#30362e', '#454c3f'], alpha: 0.3, plant: 'bambus' });
      t.layer('flat', (p) => green(p) * near(MASSIF.wald, p, 0.3), { colors: ['#4a1f18', '#6a281c'], alpha: 0.3, plant: 'ahorn' });
      t.layer('flat', (p) => green(p) * (1 - near(MASSIF.wald, p, 0.5)) * (1 - near(MASSIF.tal, p, -1)) * smooth(-0.2, 0.2, t.blob(p.x, p.z, 3, 3, 11)), { colors: ['#20241f', '#30352c'], alpha: 0.4, plant: 'kiefer' });
      const free: [number, number, number][] = [[-41, 12, 3.4], [-3, 15, 5.2], [-2, 21, 4], [17, 10, 6], [26, -8, 4.5], [33, 21, 2], [-33.5, 27.5, 2.6], [-20.5, 6.4, 2.6], [-20.5, 10.5, 2], [-29.6, 27, 2]];
      t.clear((x, z) => Math.min(...free.map(([fx, fz, r]) => smooth(r * 0.75, r, Math.hypot(x - fx, z - fz)))));
    },
  },
});
