import { defineBake, smooth, clamp } from '../lib/index.ts';
import { COAST, HOLD } from '../../src/worlds/nightreign/shape.ts';

/** Limveld: a round island on high cliffs, with a mountain, a crater, a mire, rotten woods and a drowned city. */
export default defineBake({
  main: {
    seed: 2622,
    sculpt(t) {
      t.set((x, z) => {
        const [wx, wz] = t.warp(x, z, 7, 2.6);
        const a = Math.atan2(wz, wx);
        const coast = COAST + 0.9 * Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 7 + 2) + t.blob(x, z, 4) * 1.4;
        const d = Math.hypot(wx, wz) - coast;
        const top = 3.4 + 0.8 * t.blob(x, z, 9) + 0.25 * t.blob(x, z, 2.5);
        const rib = t.noise.ridge(x / 2.4, z / 2.4, 4, 0.55);
        let h = d <= 0 ? top : top - d * (2 + 2.4 * rib);
        const q = Math.hypot(wx - HOLD.x, wz - HOLD.z) - HOLD.r;
        h = Math.max(h, q <= 0 ? HOLD.top : HOLD.top - q * (2 + 2 * rib), -7);
        return h;
      });
      // the mountaintop in the northwest
      t.peak(-14, -15, { h: 11.5, r: 10.5, sharp: 1.25, rough: 0.55, spurs: 2.2 });
      t.peak(-19.5, -11, { h: 4.5, r: 5.5, sharp: 1.3 });
      // the crater in the north
      t.peak(4, -18, { h: 6.5, r: 9.5, sharp: 0.9, rough: 0.35 });
      t.crater(4, -18, { r: 4.4, depth: 4.2, rim: 1.4, flat: 0.55 });
      // castle mound
      t.flatten(0, -1, 8, { h: 6.4, edge: 3.2 });
      t.flatten(3, 19, 2.8, { h: 4.3, edge: 2 });
      t.flatten(18.5, -3, 3.6, { h: 5, edge: 2.4 });
      t.flatten(-14, 12.5, 5.6, { h: 3, edge: 2 });
      t.flatten(14, 12, 6, { h: 2.8, edge: 2 });
      t.flatten(-19, 0, 5, { h: 2.1, edge: 2.4 });
      t.erode({ amount: 190, strength: 0.45, area: (x, z) => smooth(7, 10, Math.hypot(x, z + 1)) });
      // standing water in the mire and the rot
      for (const [x, z, r] of [[-21, -1, 2.6], [-17, 2.2, 1.8], [-19.5, -4.4, 1.5], [-22.5, 3, 1.3]] as const) t.lake([[x - r, z], [x - r * 0.2, z - r * 0.8], [x + r, z], [x + r * 0.1, z + r * 0.7]], { level: 1.9, rough: 0.7, shore: 1 });
      t.lake([[13, 9.6], [16, 10.4], [15.4, 12.2], [13.2, 11.6]], { level: 2.6, rough: 0.6, shore: 0.8 });
      t.river([[-9, -9], [-10, -3], [-13.5, 1.5], [-17, 2.2]], { w: 0.7, start: 0.5 });

      const at = (p: { x: number; z: number }, x: number, z: number, r: number, soft = 2) => smooth(r + soft, r - soft, Math.hypot(p.x - x, p.z - z) + t.blob(p.x, p.z, 4) * 2.4);
      const ROCK = ['#2f3442', '#4a5060', '#6a7080', '#8e93a0'];
      t.layer('grass', undefined, { colors: ['#2f3a33', '#48543f', '#667050', '#868a66'] });
      t.layer('grass', (p) => smooth(-0.15, 0.35, t.blob(p.x, p.z, 7, 4, 3)), { colors: ['#47412c', '#68603c', '#887a4c', '#a39460'] });
      t.layer('swamp', (p) => at(p, -19, 0, 5.8), { colors: ['#141d1c', '#24332e', '#3a4c3e', '#596a4e'] });
      t.layer('dirt', (p) => at(p, 14, 12, 6.6, 1.6), { colors: ['#3a1416', '#64201c', '#8e3426', '#b0583a'] });
      t.layer('paving', (p) => at(p, -14, 12.5, 5.4, 1.4), { colors: ['#4a5262', '#69728a', '#8a93a8', '#adb5c4'] });
      t.layer('ash', (p) => at(p, 4, -18, 8.6, 1.6), { colors: ['#17151a', '#2a262d', '#433c43', '#5f555a'] });
      t.layer('rock', (p) => smooth(0.8, 1.3, p.slope), { colors: ROCK });
      t.layer('rock', (p) => smooth(1.4, 0, p.h), { colors: ['#1c202c', '#2c3140', '#424859', '#5c6272'] });
      t.layer('snow', (p) => at(p, -15.5, -14, 9, 2.4) * smooth(5.6, 7.2, p.h + t.blob(p.x, p.z, 3) * 1.4) * smooth(2.4, 1.2, p.slope));
      t.layer('lava', (p) => smooth(3.5, 2.5, Math.hypot(p.x - 4, p.z + 18) + t.blob(p.x, p.z, 1.6) * 0.8) * smooth(1.4, 0.8, p.slope), { colors: ['#1c0b07', '#4a1505', '#b04508'], glow: 1, scale: 0.55 });
      t.layer('paving', (p) => at(p, 0, -1, 7.2, 0.7), { colors: ['#34363f', '#4d505b', '#676a75', '#848690'] });
      const road = { w: 0.4, color: '#8d866f', alpha: 0.8 };
      t.road([[3, 19], [1.5, 15], [0, 11], [0, 7]], road);
      t.road([[3, 19], [9, 17], [13, 13], [17, 6], [18, -1]], road);
      t.road([[0, 11], [-6, 12], [-12, 12]], road);
      t.road([[7, -2], [12, -3], [16, -3]], road);
      t.road([[-6, -6], [-9, -10], [-12, -13]], road);

      const off = (p: { x: number; z: number }) => clamp((1 - at(p, 0, -1, 8.2, 1)) * (1 - at(p, -14, 12.5, 5.6, 1)) * (1 - at(p, 3, 19, 3.4, 0.8)) * (1 - at(p, 18.5, -3, 4, 1)) * (1 - at(p, 4, -18, 6.5, 1)));
      const grow = (p: { slope: number; h: number; shore: number }) => smooth(1.9, 1.2, p.slope) * smooth(1.6, 2.4, p.h) * smooth(0.1, 0.5, p.shore);
      t.layer('forest', (p) => grow(p) * off(p) * (1 - at(p, 14, 12, 7)) * (1 - at(p, -19, 0, 5.5)) * smooth(0, 0.3, t.blob(p.x, p.z, 4.5, 3, 7)) * smooth(9, 7.5, p.h), { colors: ['#17221f', '#24322b', '#344436'], plant: 'wood', alpha: 0.75 });
      t.layer('flat', (p) => grow(p) * off(p) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 3, 3, 12)) * smooth(9, 7.5, p.h), { colors: ['#6a5830', '#83703e'], alpha: 0.2, plant: 'birch' });
      t.layer('flat', (p) => grow(p) * at(p, 14, 12, 6.4, 1.2), { colors: ['#501a18', '#6e241c'], alpha: 0.2, plant: 'rot' });
      t.layer('flat', (p) => at(p, -19, 0, 6, 1.4) * smooth(1.5, 0.8, p.slope), { colors: ['#202c26', '#2c3a2e'], alpha: 0.1, plant: 'mire' });
    },
  },
});
