import { defineBake, smooth, clamp, polyDist } from '../lib/index.ts';
import { ASIA, BAZAAR, BEYAZIT, EDGE, FATIH, GALATA, GALATATOWER, HILLS, PENINSULA, SOPHIA, TOPKAPI, WALL } from '../../src/worlds/acrevelations/shape.ts';

/** Constantinople, modelled by hand: three tongues of land, the Golden Horn and the Bosporus between them. */
export default defineBake({
  main: {
    seed: 1511,
    sculpt(t) {
      const lands = [PENINSULA, GALATA, ASIA];
      const coast = (x: number, z: number) => Math.max(...lands.map((p) => polyDist(x, z, p))) + t.noise.fbm(x / 5 + 3, z / 5 + 8, 4) * 0.9;
      t.set((x, z) => {
        const s = coast(x, z);
        if (s <= 0) return -0.12 - 5 * (1 - Math.exp(s / 3));
        let h = 0;
        for (const [cx, cz, r, up] of HILLS) h = Math.max(h, up * smooth(r, r * 0.15, Math.hypot(x - cx, z - cz)));
        const far = smooth(2, -30, x) * 0.6 + 0.3 * t.blob(x, z, 8);
        return 0.08 + 0.55 * smooth(0, 0.5, s) + (h + far + 0.3) * smooth(0.2, 5.5, s);
      });
      t.cut(EDGE, { rough: 0.9, scale: 6 });
      t.flatten(SOPHIA[0], SOPHIA[1], 8.6, { h: 3.1, edge: 2.6 });
      t.flatten(TOPKAPI[0], TOPKAPI[1], 3.6, { h: 2.5, edge: 2 });
      t.flatten(BAZAAR[0], BAZAAR[1], 6, { h: 2.4, edge: 3 });
      t.flatten(FATIH[0], FATIH[1], 3.4, { h: 3.6, edge: 2 });
      t.flatten(BEYAZIT[0], BEYAZIT[1], 2.4, { h: 2.6, edge: 1.6 });
      t.flatten(GALATATOWER[0], GALATATOWER[1], 2.6, { h: 4.0, edge: 2.6 });
      t.erode({ amount: 60, strength: 0.22, area: (x, z) => smooth(9, 14, Math.hypot(x - SOPHIA[0], z - SOPHIA[1])) });

      const outside = (x: number, z: number) => smooth(0.5, -0.8, x - wallX(z)) * smooth(-24, -18, z);
      t.layer('dirt', undefined, { colors: ['#4a3b40', '#6a5450', '#86695a', '#9e8068'] });
      t.layer('grass', (p) => smooth(-0.05, 0.3, t.blob(p.x, p.z, 7, 3, 1)), { colors: ['#333a2a', '#4b4d30', '#676039', '#857648'] });
      t.layer('paving', (p) => {
        const inCity = p.x > wallX(p.z) && p.z > -20 ? polyDist(p.x, p.z, PENINSULA) : 0;
        const gal = smooth(11, 7, Math.hypot(p.x - 4, p.z + 24) + t.blob(p.x, p.z, 5) * 3);
        return Math.max(smooth(0.2, 1.4, inCity) * 0.9, gal);
      }, { colors: ['#4b3d44', '#665259', '#80675f', '#998070'], scale: 0.7 });
      // open country: fields outside the land walls, woods on the far shores
      t.layer('fields', (p) => outside(p.x, p.z) * smooth(0.0, 0.3, t.blob(p.x, p.z, 4, 3, 7)) * smooth(0.6, 0.3, p.slope), { colors: ['#4e4a30', '#7d6a3c', '#a1814a', '#b99a62'] });
      t.layer('grass', (p) => outside(p.x, p.z) * 0.8 * smooth(0.1, -0.2, t.blob(p.x, p.z, 4, 3, 7)), { colors: ['#353b28', '#515230', '#6f663c', '#8c7b4a'] });
      const rural = (x: number, z: number) => Math.max(smooth(-31, -37, z), smooth(40, 44, x), outside(x, z));
      t.layer('forest', (p) => rural(p.x, p.z) * smooth(0.0, 0.28, t.blob(p.x, p.z, 5, 4, 4)) * smooth(0.6, 1.6, p.shore), { colors: ['#1d2420', '#2d3628', '#414a30', '#5b5e3a'], plant: 'wood' });
      t.layer('forest', (p) => smooth(0.22, 0.42, t.blob(p.x, p.z, 3.5, 3, 11)) * smooth(0.6, 1.4, p.shore) * smooth(10, 12, Math.hypot(p.x - SOPHIA[0], p.z - SOPHIA[1])), { colors: ['#252b22', '#353d2a', '#4b5232', '#666340'], plant: 'garden' });
      t.layer('rock', (p) => smooth(0.45, 0.15, p.shore) * smooth(-0.05, 0.03, p.h), { colors: ['#4e4246', '#6e5c5a', '#8d766a', '#a98f7c'] });
      // the moat before the land walls
      t.road(WALL.map(([x, z]) => [x - 2.3, z] as [number, number]), { w: 0.9, color: '#2e2b3c', alpha: 0.9, wiggle: 0.05 });
      t.layer('paving', (p) => smooth(8.4, 7.4, Math.max(Math.abs(p.x - SOPHIA[0]), Math.abs(p.z - SOPHIA[1]) * 1.1)) * 0.95, { colors: ['#72605a', '#8d766a', '#a68c78', '#bba088'] });
      const road = { w: 0.5, color: '#b49377', alpha: 0.75, wiggle: 0.3 };
      t.road([[-38, 4], [-28, 7], [-17, 9], [-7, 6], [2, 5], [6, 8]], road);
      t.road([[-38, 25], [-24, 23], [-10, 20], [-2, 12], [2, 5]], road);
      t.road([[18, 9], [21, 7], [24, 5]], road);
      t.road([[-38, -8], [-28, -6], [-16, -3], [-7, 3]], road);
      t.road([[-47, 3], [-38, 4]], road);
      t.road([[5, -28], [1, -21], [-8, -25], [-21, -31], [-36, -36]], road);
      t.clear((x, z) => clamp(Math.min(smooth(8, 9.5, Math.hypot(x - SOPHIA[0], z - SOPHIA[1])), smooth(5.5, 7, Math.hypot(x - BAZAAR[0], z - BAZAAR[1])), smooth(1.4, 2.4, Math.abs(x - wallX(z))))));
    },
  },
});

/** x of the land walls at a given z */
function wallX(z: number): number {
  for (let i = 1; i < WALL.length; i++) {
    const a = WALL[i - 1]!;
    const b = WALL[i]!;
    if (z <= b[1]) return a[0] + (b[0] - a[0]) * clamp((z - a[1]) / (b[1] - a[1]));
  }
  return WALL[WALL.length - 1]![0];
}
