import { defineBake, smooth, clamp } from '../lib/index.ts';
import { MASSIF, PEAKS, outside, type Massif } from '../../src/worlds/sekiro/shape.ts';

/** Ashina: narrow crags with sheer flanks that stand in a sea of clouds. */
export default defineBake({
  main: {
    seed: 814,
    sculpt(t) {
      const all: Massif[] = [...Object.values(MASSIF), ...PEAKS];
      t.set((x, z) => {
        const [wx, wz] = t.warp(x, z, 5, 1.5);
        let h = -7;
        for (const m of all) {
          const d = outside(m, wx, wz);
          let v: number;
          if (d <= 0) v = m.top + 0.08 * t.blob(x, z, 2);
          else {
            // vertical ribs and gullies down the flanks
            const rib = t.noise.ridge(x / 2.6 + m.x, z / 2.6 + m.z, 4, 0.55);
            v = m.top - d * m.slope * (0.75 + 0.55 * rib) - 0.3 * smooth(0, 0.4, d);
            // ledges
            const s = v / 2.3 + 0.2 * t.blob(x, z, 3);
            const f = s - Math.floor(s);
            v = v * 0.55 + (Math.floor(s) + smooth(0.2, 0.8, f)) * 2.3 * 0.45;
          }
          if (v > h) h = v;
        }
        return h;
      });
      // the teeth get ragged crests
      t.hills({ h: 2.2, scale: 2.6, ridged: true, area: (x, z) => Math.max(...PEAKS.map((p) => smooth(4.5, 0.5, outside(p, x, z)))) });

      // the reservoir behind the castle wall
      t.lake([[12.2, 6.2], [17, 5], [20.6, 7.6], [19, 11.4], [14.4, 12], [11.8, 9.4]], { level: 7.0, rough: 0.5, shore: 0.8 });
      // poison pools at the bottom
      for (const [x, z, r] of [[-36, -25, 2.2], [-31.5, -28.5, 1.6], [-33, -22.5, 1.2]] as const) t.lake([[x - r, z], [x, z - r * 0.7], [x + r, z], [x, z + r * 0.7]], { level: 1.45, rough: 0.6, shore: 0.6 });
      t.river([[-12.5, -34.5], [-17, -33], [-21, -31], [-25, -30], [-29, -28], [-32, -27]], { w: 0.9, level: 1.5, bank: 1 });

      const near = (m: Massif, p: { x: number; z: number }, pad = 0) => smooth(1.2 + pad, -0.2 + pad, outside(m, p.x, p.z) + t.blob(p.x, p.z, 2.5) * 0.6);
      const ROCK = ['#343438', '#525156', '#76726f', '#a29a8d'];
      // dry autumn ground
      t.layer('grass', undefined, { colors: ['#4e3f27', '#705a31', '#8e7540', '#a89058'] });
      t.layer('grass', (p) => smooth(-0.1, 0.35, t.blob(p.x, p.z, 6, 4, 2)), { colors: ['#38401f', '#545a2b', '#6f7036', '#8b8648'] });
      // fallen maple leaves
      t.layer('grass', (p) => Math.max(near(MASSIF.senpo, p), near(MASSIF.senpoOben, p)), { colors: ['#4a2114', '#76301a', '#9a4522', '#b96a30'], edge: 0.6 });
      // sick ground in the depths
      t.layer('swamp', (p) => Math.max(near(MASSIF.tiefen, p, 2), smooth(7, 4, Math.hypot(p.x + 34, p.z + 26))), { colors: ['#171d18', '#2b3626', '#435131', '#66703f'] });
      t.layer('rock', (p) => smooth(0.75, 1.25, p.slope), { colors: ROCK });
      t.layer('rock', (p) => smooth(1.2, -0.5, p.h), { colors: ['#22232a', '#34353d', '#4b4b52', '#66646a'] });
      // snow only along the crests
      t.layer('snow', (p) => smooth(11, 14, p.h + t.blob(p.x, p.z, 3) * 1.6) * smooth(0.04, 0.3, p.curve) * smooth(2.6, 1.5, p.slope) * (1 - near(MASSIF.senpoOben, p, 0.6)));
      t.layer('snow', (p) => smooth(14.6, 16.4, p.h + t.blob(p.x, p.z, 2) * 1.5) * smooth(2.3, 1.2, p.slope) * (1 - near(MASSIF.senpoOben, p, 0.5)));

      // courtyards and grounds
      const pave = ['#46423d', '#635d54', '#80786b', '#9a9182'];
      t.layer('paving', (p) => near(MASSIF.burg, p, -0.9), { colors: pave });
      t.layer('paving', (p) => near(MASSIF.vorwerk, p, -0.7), { colors: pave });
      t.layer('dirt', (p) => near(MASSIF.umland, p, -0.8) * smooth(-0.2, 0.2, t.blob(p.x, p.z, 4, 3, 5) + 0.1), { colors: ['#3b2f22', '#57452f', '#75603f', '#8f7a52'] });
      t.layer('dirt', (p) => smooth(5, 3.4, Math.hypot(p.x + 30, p.z - 29)), { colors: ['#1d1712', '#31261c', '#4a3a29', '#665038'] });
      const road = { w: 0.4, color: '#a08b66', alpha: 0.85 };
      t.road([[1, 29], [0, 24], [0.5, 20.5]], road);
      t.road([[-10, 24], [-2, 24.5], [8, 26], [12, 25]], road);
      t.road([[24, -3], [28, -3], [31, -6], [32, -9]], road);
      t.road([[-27, 2], [-28, -5], [-29, -12]], road);
      t.road([[-15, -32], [-20, -33.5], [-25, -34]], road);

      // planting
      const open = (p: { x: number; z: number }) => clamp(1 - near(MASSIF.burg, p, -1.2)) * (1 - near(MASSIF.vorwerk, p, -0.9));
      const green = (p: { slope: number; h: number; shore: number }) => smooth(2.6, 1.6, p.slope) * smooth(1.0, 2.2, p.h) * smooth(0.1, 0.5, p.shore);
      t.layer('flat', (p) => green(p) * open(p) * smooth(-0.3, 0.1, t.blob(p.x, p.z, 4, 3, 8)) * smooth(13, 11, p.h), { colors: ['#3c2a18', '#5a3820'], alpha: 0.35, plant: 'maple' });
      t.layer('flat', (p) => green(p) * open(p) * smooth(0.0, 0.3, t.blob(p.x, p.z, 4, 3, 11)), { colors: ['#1c2619', '#2c3823'], alpha: 0.5, plant: 'pine' });
      t.layer('flat', (p) => green(p) * open(p) * smooth(0.15, 0.4, t.blob(p.x, p.z, 3, 3, 14)) * smooth(10, 8, p.h), { colors: ['#5c4719', '#7d6122'], alpha: 0.3, plant: 'gold' });
      t.layer('flat', (p) => Math.max(near(MASSIF.senpo, p), near(MASSIF.senpoOben, p), near(MASSIF.tempel, p, 0.6)) * smooth(2.4, 1.4, p.slope), { colors: ['#6e2414', '#8d341c'], alpha: 0.25, plant: 'red' });
      t.layer('flat', (p) => Math.max(near(MASSIF.tiefen, p, 2), near(MASSIF.mibu, p, 0.8)) * smooth(2, 1.2, p.slope) * smooth(0.2, 0.6, p.shore), { colors: ['#222a22', '#313a2c'], alpha: 0.3, plant: 'deep' });
      const free: [number, number, number][] = [[-15.5, 15, 3.2], [1, 25, 3], [-7, 25, 3], [9, 25, 3], [29, -4, 4.2], [33, -13.5, 3.4], [-28, -5, 3], [-20, -33, 4], [-30, 29, 4], [0, 8, 4], [16, 8.5, 2.5], [-33, -25, 2]];
      t.clear((x, z) => Math.min(...free.map(([fx, fz, r]) => smooth(r * 0.75, r, Math.hypot(x - fx, z - fz)))));
    },
  },
});
