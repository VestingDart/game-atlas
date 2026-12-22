import { defineBake, smooth, clamp } from '../lib/index.ts';
import { BRIDGE, FELDCROFT, GREENHOUSES, HOGSMEADE, LAKE, LAKE_Y, ROCK_W, VIADUCT } from '../../src/worlds/hogwarts/shape.ts';

/** Scottish Highlands around the castle: heather hills, a black lake, a glen for the railway and a rough coast. */
export default defineBake({
  main: {
    seed: 1890,
    out: { far: 65 },
    sculpt(t) {
      t.set((x, z) => 2.1 + 0.6 * t.blob(x, z, 17) - 0.5 * smooth(18, 40, z));
      t.hills({ h: 1.3, scale: 8 });
      // the mountains that frame the north, east and west
      t.range([[-47, -26], [-40, -37], [-28, -44], [-14, -46]], { h: 11, w: 12 });
      t.range([[-18, -48], [-2, -46], [12, -47], [28, -42]], { h: 7.5, w: 9 });
      t.range([[20, -46], [36, -37], [45, -24], [47, -8]], { h: 10, w: 11 });
      t.range([[-48, -18], [-42, -6], [-45, 10], [-42, 18]], { h: 7.5, w: 10 });
      t.range([[47, 12], [42, 22], [45, 32]], { h: 5.5, w: 9 });
      t.peak(-33, -33, { h: 8, r: 11, sharp: 1.5, rough: 0.6 });
      t.peak(33, -34, { h: 7, r: 10, sharp: 1.5, rough: 0.6 });
      // moorland knolls in the south
      t.hills({ h: 2.4, scale: 7, ridged: true, area: (x, z) => smooth(12, 22, z) * smooth(46, 36, z) * smooth(-18, -28, x) });

      t.island([[-60, -60], [60, -60], [60, 26], [45, 34], [37, 43], [27, 40], [18, 45], [12, 46], [6, 40], [0, 42], [-7, 47], [-15, 46], [-22, 40], [-29, 37], [-32, 32], [-38, 33], [-42, 26], [-60, 20]], { rough: 2.4, shore: 1.6, base: 0.9, scale: 6 });
      t.cut([[-47, -47], [47, -47], [47.5, 48], [-47, 48.5]], { rough: 1.4, scale: 7 });

      t.flatten(HOGSMEADE.x, HOGSMEADE.z, 6.6, { h: HOGSMEADE.y, edge: 3 });
      t.flatten(GREENHOUSES.x, GREENHOUSES.z, 3.6, { h: GREENHOUSES.y, edge: 2 });
      t.flatten(FELDCROFT.x, FELDCROFT.z, 4, { h: FELDCROFT.y, edge: 2 });
      t.flatten(10, 41, 2.6, { h: 2, edge: 1.5 });

      t.erode({ amount: 220, strength: 0.45 });

      // the fishers' cove in the southwest
      // only ever digs, so the sea stays sea
      t.add((x, z, h) => (h > 0.6 ? (0.6 - h) * smooth(9, 5.5, Math.hypot(x + 35, z - 30) + t.blob(x, z, 4) * 1.5) : 0));

      // the glen under the viaduct and the two hills with the tunnels
      t.valley([[12, 9], [19, 14], [24, 22], [27, 31], [26, 44]], { w: 8, depth: 2, flat: 0.3, floor: 0.8 });
      t.plateau([[5.5, 14], [11, 14.5], [12, 18.5], [8, 21], [4.5, 18]], { h: 5.8, edge: 2.2, rough: 1.2 });
      t.plateau([[41, 3], [46, 2], [47, 9], [43, 10], [40.5, 7]], { h: 5.8, edge: 2.2, rough: 1.2 });
      // knoll at the far end of the stone bridge
      t.plateau([[-29, 5.5], [-25.5, 5], [-23.5, 7.6], [-25, 10.5], [-29.5, 9.5]], { h: 6.3, edge: 1.6, rough: 0.8 });

      t.lake(LAKE, { level: LAKE_Y, rough: 0.7, shore: 2.6 });
      t.lake([[-10, 29], [-4, 27.6], [4, 29.5], [5, 33], [0, 36], [-7, 35], [-11, 32]], { rough: 0.9 });
      t.river([[12, 7], [18, 13.5], [22, 18], [24.5, 23], [27, 31], [25.5, 38], [26, 44]], { w: 1.4, start: 0.8, level: LAKE_Y - 0.1 });
      t.river([[36, -30], [28, -16], [24, -8], [15, 2]], { w: 0.8, start: 0.4 });
      t.river([[-32, -28], [-29, -16], [-27, -8], [-19, -1]], { w: 0.9, start: 0.4 });
      t.lake([[-7, -40], [-3, -41], [-2, -38.5], [-6, -37.6]], { rough: 1.6 });
      t.lake([[2, -38], [5, -39.4], [7, -37], [3, -35.6]], { rough: 1.4 });

      // the castle rock: sheer above the water
      t.plateau(ROCK_W, { h: 6.5, edge: 0.55, rough: 0.35, straight: true });
      t.soften(0.3, (x, z) => (Math.hypot((x) / 1.2, z + 5) < 12 ? 0.4 : 0));
      t.slump(3.6, 3);

      // --- paint
      const forest = (x: number, z: number) => clamp(smooth(17, 9, Math.hypot(x - 23, (z + 22) * 1.15) + t.blob(x, z, 6) * 5)) * smooth(2.6, 4.2, Math.hypot(x - 21.5, (z + 21.5) * 1.2));
      t.layer('grass', undefined, { colors: ['#3f4022', '#69602a', '#927a34', '#b89850'] });
      t.layer('grass', (p) => smooth(0.05, 0.4, t.blob(p.x, p.z, 9, 4, 2)), { colors: ['#3a2a30', '#5c3b48', '#7d5262', '#9b6c70'] });
      t.layer('grass', (p) => smooth(0.12, 0.45, t.blob(p.x, p.z, 6, 4, 5)) * smooth(1.6, 2.6, p.h), { colors: ['#4a2814', '#7c421c', '#a86028', '#c88c3c'] });
      t.layer('grass', (p) => smooth(1.9, 0.8, p.h) * 0.8, { colors: ['#2c3a20', '#46522a', '#66682f', '#86803c'] });
      t.layer('swamp', (p) => smooth(11, 6, Math.hypot((p.x + 1) * 0.75, p.z + 38) + t.blob(p.x, p.z, 5) * 3), { colors: ['#232b22', '#3b4430', '#5a6044', '#7d7e5c'] });
      // birches, larches and oaks turning gold
      t.layer('forest', (p) => smooth(0.0, 0.3, t.blob(p.x, p.z, 7, 3, 8)) * smooth(0.95, 0.55, p.slope) * smooth(5.4, 4, p.h) * smooth(0.4, 1, p.shore) * (1 - forest(p.x, p.z)), { colors: ['#4a3010', '#7c4e14', '#a8721c', '#cc9830'], plant: 'gold' });
      t.layer('forest', (p) => smooth(0.12, 0.4, t.blob(p.x, p.z, 6, 3, 11)) * smooth(1.0, 0.6, p.slope) * smooth(6.4, 4.8, p.h) * smooth(0.3, 0.8, p.shore), { colors: ['#101c16', '#1c2e20', '#2e422a', '#465634'], plant: 'pine' });
      t.layer('forest', (p) => forest(p.x, p.z) * smooth(1.3, 0.8, p.slope) * smooth(0.2, 0.7, p.shore), { colors: ['#070d0d', '#0e1a16', '#182820', '#243628'], plant: 'deep' });
      t.layer('rock', (p) => smooth(0.85, 1.4, p.slope), { colors: ['#2c2a2a', '#4a4440', '#6e655a', '#958a78'] });
      t.layer('snow', (p) => smooth(8.6, 10.4, p.h + t.blob(p.x, p.z, 5) * 1.5) * smooth(2, 1.1, p.slope));
      t.layer('sand', (p) => smooth(0.7, 0.2, p.shore) * smooth(0.7, 0.2, p.slope) * smooth(1.4, 0.6, p.h), { colors: ['#4c4638', '#6a604c', '#8a7e64', '#a89c7e'] });
      // fields around the southern villages
      t.layer('fields', (p) => smooth(8, 6, Math.hypot(p.x - FELDCROFT.x, p.z - FELDCROFT.z) + t.blob(p.x, p.z, 4) * 2), { colors: ['#5a4a20', '#8a7230', '#b09440', '#6a6a30'] });
      t.layer('paving', (p) => smooth(5.8, 4.8, Math.hypot(p.x - HOGSMEADE.x, (p.z - HOGSMEADE.z) * 1.4)) * 0.6, { colors: ['#463c30', '#65584a', '#83735e', '#9c8c72'] });
      t.layer('paving', (p) => (p.h > 6.2 && Math.hypot(p.x / 1.2, p.z + 5) < 11.5 && p.slope < 0.5 ? 1 : 0), { colors: ['#4c4438', '#6a5e4c', '#857660', '#9a8b70'] });
      const road = { w: 0.42, color: '#a88d62', alpha: 0.8 };
      t.road([[HOGSMEADE.x - 6, HOGSMEADE.z + 1], [HOGSMEADE.x, HOGSMEADE.z], [-13, -18], [-12, -13], [-9, -11]], road);
      t.road([[HOGSMEADE.x, HOGSMEADE.z], [-28, -14], [-32, -2], [-28, 7]], road);
      t.road([[-27, 9], [-22, 16], [FELDCROFT.x, FELDCROFT.z], [-6, 25], [-11, 30], [-9, 38], [-12, 43]], road);
      t.road([[FELDCROFT.x, FELDCROFT.z], [0, 17], [7, 24], [6, 33], [10, 40]], road);
      t.road([[11, -8], [GREENHOUSES.x - 2, GREENHOUSES.z], [26, -12], [23, -20], [14, -28], [2, -34], [-3, -38]], { w: 0.3, color: '#8a7250', alpha: 0.6 });
      t.road([[-22, 16], [-30, 23], [-34, 28]], road);

      const bridgeClear = (x: number, z: number, path: readonly (readonly [number, number])[]) => {
        let d = 1e9;
        for (let i = 0; i < path.length - 1; i++) {
          const [ax, az] = path[i]!;
          const [bx, bz] = path[i + 1]!;
          const u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
          d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u));
        }
        return smooth(1, 2, d);
      };
      t.clear((x, z) => clamp(smooth(12.5, 14, Math.hypot(x / 1.15, z + 5)) * smooth(5.6, 7, Math.hypot(x - HOGSMEADE.x, (z - HOGSMEADE.z) * 1.2)) * smooth(3.8, 5, Math.hypot(x - GREENHOUSES.x, z - GREENHOUSES.z)) * smooth(3.5, 5, Math.hypot(x - FELDCROFT.x, z - FELDCROFT.z)) * smooth(2.4, 3.6, Math.hypot(x - 10, z - 41)) * smooth(2, 3, Math.hypot(x + 34, z - 28)) * bridgeClear(x, z, BRIDGE) * bridgeClear(x, z, VIADUCT)));
    },
  },
});
