import { defineBake, smooth } from '../lib/index.ts';

/** One torn-out piece of a burning bug planet, in front of the galaxy map. */
export default defineBake({
  main: {
    seed: 7301,
    n: 1024,
    out: { g: 385, tex: 1024, far: 65 },
    sculpt(t) {
      t.set((x, z) => 2 + 0.8 * t.blob(x, z, 6) + 0.3 * t.blob(x, z, 2, 3, 3));
      t.range([[-13, 25], [-9, 21], [-1, 19.5]], { h: 4.5, w: 3.5 });
      t.range([[16, 22], [21, 27], [22, 34]], { h: 5, w: 3.5 });
      t.flatten(4, 33, 7, { h: 2.1, edge: 2 });
      t.crater(-7, 35, { r: 3, depth: 1.2, rim: 0.7 });
      t.crater(15, 36, { r: 2.4, depth: 1, rim: 0.6 });
      t.crater(1, 25, { r: 2, depth: 0.8, rim: 0.5 });
      t.cut([[-22, 28], [-14, 18], [2, 15], [17, 17], [29, 26], [28, 40], [16, 49], [-4, 49], [-18, 42]], { rough: 2.2, scale: 3 });
      t.erode({ amount: 130, strength: 0.45 });
      t.layer('dirt', undefined, { colors: ['#4a2416', '#6e3820', '#8e4e2a', '#a86a3a'] });
      t.layer('rock', (p) => smooth(0.7, 1.2, p.slope), { colors: ['#241416', '#3e2220', '#62362a', '#8a5436'] });
      t.layer('ash', (p) => smooth(0.05, 0.4, t.blob(p.x, p.z, 4, 4, 6)), { colors: ['#1e1a1c', '#332c2c', '#4c423e', '#685a50'] });
      t.layer('lava', (p) => smooth(0.45, 0.6, t.blob(p.x, p.z, 3, 4, 11)) * smooth(7, 10, Math.hypot(p.x - 4, p.z - 33)));
    },
  },
});
