import { defineBake, smooth, clamp } from '../lib/index.ts';

/** Where the worm breaks through; kept as open sand. */
const PIT: [number, number] = [13, -2];

/** A desert basin walled in by a mountain ring; open sand with sharp dunes between rock islands. */
export default defineBake({
  main: {
    seed: 1172,
    sculpt(t) {
      t.set((x, z) => 1.3 + 0.25 * t.blob(x, z, 18));

      // the shield wall: stepped mesas, highest in the north, open to the south so the view goes in
      const wall = { edge: 0.8, scale: 4.2 };
      t.plateau([[-52, -52], [52, -52], [47, -37], [36, -34], [27, -38], [13, -36], [3, -40], [-9, -35], [-22, -38], [-33, -33], [-52, -30]], { h: 7, rough: 3.4, ...wall });
      t.plateau([[-52, -52], [52, -52], [46, -41], [33, -39], [24, -43], [12, -40], [-8, -40], [-24, -43], [-36, -38], [-52, -36]], { h: 10.5, rough: 3, ...wall });
      t.plateau([[-40, -52], [-34, -43], [-22, -46], [-6, -43], [6, -46], [18, -44], [30, -46], [40, -44], [44, -52]], { h: 13, rough: 2.4, ...wall });
      t.plateau([[52, -40], [40, -36], [39, -22], [42, -6], [39, 8], [42, 22], [52, 28]], { h: 6, rough: 3, ...wall });
      t.plateau([[52, -40], [43, -36], [42.5, -20], [46, -4], [43, 10], [52, 20]], { h: 9, rough: 2.4, ...wall });
      t.plateau([[-52, -34], [-41, -30], [-39, -14], [-42, 2], [-39, 16], [-43, 28], [-52, 30]], { h: 6, rough: 3, ...wall });
      t.plateau([[-52, -34], [-44, -28], [-42.5, -12], [-46, 4], [-43, 14], [-52, 22]], { h: 9, rough: 2.4, ...wall });
      t.range([[-46, 38], [-34, 45], [-20, 42], [-12, 46]], { h: 2.4, w: 7 });
      t.range([[18, 46], [28, 43], [38, 45], [46, 38]], { h: 2.2, w: 7 });

      const calm = (x: number, z: number) => smooth(9, 15, Math.hypot(x - PIT[0], z - PIT[1]));

      // rock islands
      const rock = (p: [number, number][], h: number) => t.plateau(p, { h, edge: 0.7, rough: 2, scale: 3.4 });
      rock([[-30, -3], [-23, -6], [-18, 0], [-21, 6], [-29, 7]], 4.4); // Jabal Eifrit
      rock([[-27, 0], [-23, -1], [-23, 3], [-27, 3]], 6.4);
      rock([[-33, 26], [-27, 25], [-24, 31], [-29, 35], [-35, 32]], 2.8); // Mysa Tarill
      rock([[24, 9], [31, 10], [32, 18], [25, 20], [22, 15]], 3.4); // Vermillius
      rock([[-5, -13], [3, -14], [5, -7], [-1, -3], [-6, -7]], 2.6); // Sheol
      rock([[13, -31], [23, -32], [25, -24], [19, -20], [12, -24]], 2.9); // O'odham
      rock([[-6, 27], [5, 26], [7, 33], [0, 36], [-7, 33]], 2.2); // starter
      rock([[27, -10], [32, -11], [33, -6], [29, -4]], 4.5);
      rock([[-16, -24], [-12, -25], [-11, -21], [-15, -19]], 4);
      t.pillars({ area: (x, z) => smooth(9, 3, Math.hypot(x - 27, z - 14)), spacing: 3.2, r: [0.5, 1.1], h: [1.5, 4], chance: 0.6 });
      t.pillars({ area: (x, z) => smooth(10, 4, Math.hypot(x + 25, z - 1)), spacing: 3.4, r: [0.5, 1.2], h: [2, 4.5], chance: 0.5, seed: 9 });
      t.terrace({ step: 1.25, sharp: 0.55, area: (x, z) => smooth(2.4, 4, t.h(x, z)) * 0.7 });

      // the rift in the north-west
      t.canyon([[-44, -26], [-36, -31], [-33, -37], [-25, -39]], { w: 4.6, depth: 6, rough: 1.6 });
      t.add((x, z, h) => (h < 0.3 ? 0.3 - h + 0.15 * t.blob(x, z, 4) : 0));

      // building grounds
      t.flatten(0, 31, 2.8, { h: 2.9, edge: 1.2 });
      t.flatten(27.5, 14.5, 2.4, { h: 3.7, edge: 1 });
      t.flatten(-29, 30, 2.2, { h: 3.1, edge: 1 });
      t.flatten(18.5, -26, 3, { h: 3.2, edge: 1 });
      t.flatten(-1, -8.5, 2.6, { h: 2.9, edge: 1 });
      t.flatten(-23.5, 1.5, 2, { h: 6.6, edge: 0.8 });
      t.flatten(22, 34, 5.5, { h: 1.7, edge: 2 }); // Arrakeen
      t.flatten(-18, 33, 4.5, { h: 1.7, edge: 2 }); // Harko

      t.erode({ amount: 90, strength: 0.3, area: (x, z) => smooth(1.9, 3.4, t.h(x, z)) });
      t.slump(3.4, 2);

      // remember where the rock was before the wind brings the dunes
      const bare = Float32Array.from(t.H);
      const rocky = (x: number, z: number) => smooth(1.9, 2.7, bare[Math.round((z + 50) / t.cell) * t.n + Math.round((x + 50) / t.cell)] ?? 0);

      // sand: everywhere that is low, crests run across the light
      const sandy = (x: number, z: number) =>
        smooth(2.5, 1.7, t.h(x, z)) *
        smooth(3, 4.6, Math.hypot(x, z - 31) - 3) *
        smooth(4, 6.5, Math.hypot(x - 22, z - 34) - 2) *
        smooth(3, 5, Math.hypot(x + 18, z - 33));
      t.dunes({ h: 2.3, scale: 17, dir: 20, area: (x, z) => sandy(x, z) * (0.25 + 0.75 * calm(x, z)) });
      t.dunes({ h: 0.5, scale: 6, dir: 34, area: (x, z) => sandy(x, z) * calm(x, z) });
      // the funnel around it
      t.crater(PIT[0], PIT[1], { r: 7.5, depth: 1.0, rim: 1.1, flat: 0.3 });

      t.sheet(1.5);

      // ---- paint
      t.layer('sand', undefined, { colors: ['#8a4f2a', '#b06a34', '#c98a48', '#dcaa66'] });
      t.layer('sand', (p) => smooth(0.1, 0.55, t.blob(p.x, p.z, 17, 3, 4)) * 0.8, { colors: ['#9b5a2c', '#c07b38', '#d99c50', '#e9bd74'] });
      // spice beds: rusty orange blotches with bright flecks
      const spice = (x: number, z: number) =>
        Math.max(
          smooth(9, 3, Math.hypot(x + 9, z - 13) + t.blob(x, z, 5) * 5),
          smooth(8, 2, Math.hypot(x - 22, z + 5) + t.blob(x, z, 4, 3, 2) * 4),
          smooth(7, 2, Math.hypot(x - PIT[0] - 8, z - PIT[1] - 8) + t.blob(x, z, 4, 3, 5) * 5),
        );
      t.layer('sand', (p) => spice(p.x, p.z) * smooth(0.9, 0.5, p.slope) * smooth(-0.25, 0.2, t.blob(p.x, p.z, 2.2, 3, 8)), { colors: ['#8c2f12', '#bc4a14', '#e06a1a', '#f59a2c'], plant: 'spice' });
      t.layer('rock', (p) => rocky(p.x, p.z) * 0.95, { colors: ['#4a2b22', '#6e3d2a', '#8f5538', '#ad7048'] });
      t.layer('rock', (p) => smooth(0.95, 1.5, p.slope) * rocky(p.x, p.z), { colors: ['#38221f', '#573029', '#7a4532', '#9c6444'] });
      // red rock of the Vermillius side
      t.layer('rock', (p) => smooth(13, 7, Math.hypot(p.x - 28, p.z - 14)) * rocky(p.x, p.z), { colors: ['#4c1d17', '#7a2c1f', '#a34128', '#bd5c36'] });
      // irradiated Sheol
      t.layer('dirt', (p) => smooth(9, 4, Math.hypot(p.x + 1, p.z + 8) + t.blob(p.x, p.z, 5) * 3) * 0.85, { colors: ['#3d3a2a', '#5c5836', '#7e7a44', '#a29c58'] });
      // greener O'odham
      t.layer('grass', (p) => smooth(9, 4, Math.hypot(p.x - 18, p.z + 26) + t.blob(p.x, p.z, 4) * 4) * smooth(0.8, 0.4, p.slope), { colors: ['#4a4a24', '#6b6a2c', '#8c8838', '#a89c4c'], plant: 'scrub' });
      // sand drifted against the wall
      t.layer('sand', (p) => smooth(0.6, 0.25, p.slope) * smooth(5.5, 3.5, p.h) * smooth(2.4, 3.2, p.h) * smooth(-0.1, 0.3, t.blob(p.x, p.z, 5, 3, 11)), { colors: ['#9b5a2c', '#bb7a3c', '#d49a55', '#e4b56e'] });
      const road = { w: 0.3, color: '#7a5034', alpha: 0.5 };
      t.road([[17, 35], [10, 34], [3, 32]], road);
      t.road([[-18, 33], [-9, 33], [-3, 31]], road);
      t.clear((x, z) => clamp(smooth(2.5, 4, Math.hypot(x - 18.5, z + 26))));
    },
  },
});
