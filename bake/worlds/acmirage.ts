import { defineBake, smooth, clamp } from '../lib/index.ts';
import { ABBASIYAH, ALAMUT, ANBAR, CANAL_N, CANAL_S, CITY, EUPHRAT, HARBIYAH, KARKH, PLAIN, SHEET, TIGRIS, WATER, WISDOM } from '../../src/worlds/acmirage/shape.ts';

const near = (x: number, z: number, path: readonly (readonly [number, number])[]) => {
  let d = 1e9;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i]!;
    const [bx, bz] = path[i + 1]!;
    const u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u));
  }
  return d;
};
const fromCity = (x: number, z: number) => Math.hypot(x - CITY.x, z - CITY.z);
const box = (x: number, z: number, cx: number, cz: number, w: number, d: number) => Math.max(Math.abs(x - cx) - w / 2, Math.abs(z - cz) - d / 2);

/** How green the ground is: along the water, watered fields fade into desert. */
const green = (x: number, z: number) => Math.max(
  smooth(7, 2, near(x, z, TIGRIS) - 2.5), smooth(4.5, 1.5, near(x, z, CANAL_N)), smooth(4.5, 1.5, near(x, z, CANAL_S)), smooth(4, 1.5, near(x, z, EUPHRAT)),
  smooth(7, 4, Math.hypot(x - ABBASIYAH.x, z - ABBASIYAH.z)),
);

export default defineBake({
  main: {
    seed: 861,
    out: { far: 65 },
    sculpt(t) {
      t.set(() => PLAIN);
      // dunes out in the desert, west and south
      const desert = (x: number, z: number) => smooth(-27, -34, x + t.blob(x, z, 10) * 5) * (1 - green(x, z)) * smooth(5, 8, Math.hypot(x - ANBAR.x, z - ANBAR.z)) + smooth(37, 42, z) * (1 - green(x, z)) * smooth(22, 12, x) + smooth(33, 39, x) * smooth(-4, 6, z);
      t.dunes({ h: 1.9, scale: 4.2, dir: 25, area: (x, z) => clamp(desert(x, z)) });
      t.hills({ h: 0.18, scale: 6 });
      t.flatten(CITY.x, CITY.z, CITY.moat + 1.8, { h: PLAIN, edge: 1.5 });

      t.cut(SHEET, { rough: 0 });

      t.river(TIGRIS, { w: 7.2, start: 0.85, level: WATER, bank: 1.3, wiggle: 0.5 });
      t.river(CANAL_N, { w: 1.3, start: 1, level: WATER, bank: 0.9, wiggle: 0.25 });
      t.river(CANAL_S, { w: 1.3, start: 1, level: WATER, bank: 0.9, wiggle: 0.25 });
      t.river(EUPHRAT, { w: 3, start: 1, level: WATER, bank: 1.3 });
      const ring = Array.from({ length: 73 }, (_, i) => [CITY.x + Math.cos((i / 72) * Math.PI * 2) * CITY.moat, CITY.z + Math.sin((i / 72) * Math.PI * 2) * CITY.moat] as [number, number]);
      t.river(ring, { w: 1.35, start: 1, level: WATER, bank: 0.5, wiggle: 0 });

      // --- paint
      t.layer('sand', undefined, { colors: ['#9c7248', '#bb915c', '#d0a972', '#e0bd86'] });
      t.layer('dirt', (p) => smooth(0.1, 0.5, t.blob(p.x, p.z, 9)) * 0.7, { colors: ['#7a5436', '#97704a', '#b08a5c', '#c4a070'] });
      t.layer('fields', (p) => smooth(0.3, 0.7, green(p.x, p.z) + t.blob(p.x, p.z, 4) * 0.25) * smooth(CITY.moat + 1, CITY.moat + 2, fromCity(p.x, p.z)), { colors: ['#4a5a26', '#6d7a30', '#95903e', '#b49a4c'], plant: 'field' });
      t.layer('grass', (p) => smooth(0.55, 0.95, green(p.x, p.z)) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 5, 3, 4)), { colors: ['#2c4020', '#43582a', '#5e6e30', '#7c843a'], plant: 'grove' });
      // ground of the city: brick dust and paving
      t.layer('paving', (p) => smooth(CITY.outer + 0.9, CITY.outer + 0.5, fromCity(p.x, p.z)), { colors: ['#8a6444', '#a47c54', '#b99266', '#caa678'] });
      t.layer('grass', (p) => smooth(CITY.core - 0.6, CITY.core - 1, fromCity(p.x, p.z)), { colors: ['#33481f', '#4c622a', '#687a32', '#83903e'] });
      t.layer('paving', (p) => smooth(3.9, 3.6, Math.max(Math.abs(p.x - CITY.x), Math.abs(p.z - CITY.z))), { colors: ['#9c8466', '#b59c7a', '#c8b08c', '#d8c29c'] });
      t.layer('paving', (p) => smooth(1, 0, Math.min(box(p.x, p.z, KARKH.x, KARKH.z, KARKH.w, KARKH.d), box(p.x, p.z, HARBIYAH.x, HARBIYAH.z, 18, 9))), { colors: ['#7c5a3e', '#97724e', '#ac8860', '#c09c72'] });
      t.layer('sand', (p) => smooth(0.7, 0.2, p.shore) * 0.8, { colors: ['#6a5a3c', '#857250', '#9c8a62', '#b4a076'] });

      const road = { w: 0.6, color: '#dcbc8a', alpha: 0.75 };
      const g = (CITY.outer + 1) * Math.SQRT1_2;
      t.road([[CITY.x - g, CITY.z + g], [-22, 12], [-30, 3], [ANBAR.x + 2, ANBAR.z], [-50, 2]], road);
      t.road([[CITY.x + g, CITY.z + g], [14, 18], [14, 24], [12, 31], [15, 46]], road);
      t.road([[CITY.x + g, CITY.z + g], [16, 9], [23, 9]], road);
      t.road([[33, 9], [38, 12], [46, 13]], road);
      t.road([[CITY.x - g, CITY.z - g], [-22, -18], [-31, -14], [ABBASIYAH.x, ABBASIYAH.z], [WISDOM.x, WISDOM.z]], road);
      t.road([[CITY.x + g, CITY.z - g], [13, -20], [6, -28], [HARBIYAH.x, HARBIYAH.z], [-16, -36], [-30, -34], [-46, -38]], road);
      t.road([[CITY.x + g, CITY.z - g], [18, -16], [23, -26]], { ...road, w: 0.4 });

      t.clear((x, z) => clamp(
        smooth(CITY.moat + 1, CITY.moat + 2.5, fromCity(x, z)) * smooth(0, 1.2, box(x, z, KARKH.x, KARKH.z, KARKH.w, KARKH.d)) * smooth(0, 1.2, box(x, z, HARBIYAH.x, HARBIYAH.z, 18, 9))
        * smooth(4, 5.4, Math.hypot(x - WISDOM.x, z - WISDOM.z)) * smooth(3, 4.2, Math.hypot(x - ANBAR.x, z - ANBAR.z)) * smooth(3.4, 4.4, Math.hypot(x - ABBASIYAH.x, z - ABBASIYAH.z)),
      ));
    },
  },
  alamut: {
    seed: 1090,
    n: 512,
    out: { g: 193, tex: 768, far: 33 },
    sculpt(t) {
      t.set((x, z) => PLAIN + 0.5 * t.blob(x, z, 7));
      t.cut([[-13.5, -11], [10, -11], [10, 13.5], [-13.5, 13.5]], { rough: 0 });
      // foothills, then the sheer block with its narrow summit
      t.peak(0, 0, { h: 6.5, r: 13, sharp: 1.4, rough: 0.7, spurs: 2.2 });
      t.range([[-9, -8], [-3, -5], [3, -4]], { h: 5, w: 5 });
      t.plateau([[-6.4, -0.5], [-3, -4.4], [2.5, -4.6], [6.6, -2], [5.6, 2.6], [0.4, 3.6], [-4.4, 3]], { h: ALAMUT.top, edge: 1.4, rough: 1.3, scale: 3 });
      t.erode({ amount: 170, strength: 0.45 });
      t.plateau([[-4.8, -0.4], [-2.4, -3], [2.4, -3.2], [5, -1.4], [4, 1.8], [0, 2.4], [-3.4, 2]], { h: ALAMUT.top, edge: 0.6, rough: 0.4 });
      t.layer('rock', undefined, { colors: ['#4a352a', '#6e5040', '#936e52', '#b59070'] });
      t.layer('sand', (p) => smooth(3.6, 2.2, p.h) * smooth(0.8, 0.4, p.slope), { colors: ['#9c7248', '#bb915c', '#d0a972', '#e0bd86'] });
      t.layer('grass', (p) => smooth(0.7, 0.35, p.slope) * smooth(2.4, 3.5, p.h) * smooth(12, 9, p.h) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 4)), { colors: ['#4c4a26', '#6a6230', '#8a7a3c', '#a8904c'], plant: 'scrub' });
      t.layer('snow', (p) => smooth(10.2, 11.6, p.h + t.blob(p.x, p.z, 2) * 2) * smooth(ALAMUT.top - 0.5, ALAMUT.top - 1, p.h) * smooth(1.6, 0.8, p.slope) * smooth(0, -5, p.z));
      t.road([[-11, 11], [-4, 9], [2, 10], [6, 6], [1, 5.4], [-4, 6], [-6, 4], [-4, 2.6], [-1.5, 2]], { w: 0.45, color: '#d8b888', alpha: 0.9, wiggle: 0.2 });
    },
  },
});
