import { defineBake, smooth } from '../lib/index.ts';
import { BOULEVARDS, R, RIVERS, SITES, water } from '../../src/worlds/acunity/plan.ts';

/** Paris 1789 as a round city model: flat, the Seine through it, Montmartre in the north. */
export default defineBake({
  main: {
    seed: 1789,
    sculpt(t) {
      t.set((x, z) => 1.15 + 0.12 * t.blob(x, z, 14));
      t.peak(4, -36.5, { h: 4.6, r: 11, sharp: 1.1, rough: 0.25, spurs: 0 });
      t.flatten(4, -36.5, 3.4, { h: 5, edge: 3 });
      t.peak(4, 25, { h: 1.5, r: 12, sharp: 1, rough: 0.2, spurs: 0 });
      t.flatten(4, 24.5, 4.6, { h: 2.4, edge: 4 });
      const ring = Array.from({ length: 72 }, (_, i) => [Math.cos((i / 72) * Math.PI * 2) * R, Math.sin((i / 72) * Math.PI * 2) * R] as [number, number]);
      t.cut(ring, { rough: 0.25 });
      for (const r of RIVERS) t.river(r.path, { w: r.w, start: 1, level: 0.55, wiggle: 0, bank: 0.7 });

      t.layer('paving', undefined, { colors: ['#6e6252', '#887a64', '#9d8d73', '#b0a084'], scale: 1.2 });
      t.layer('dirt', (p) => smooth(0.1, 0.8, t.blob(p.x, p.z, 4)) * 0.6, { colors: ['#6a5a44', '#82704f', '#97835c', '#a8946a'] });
      // fields at the rim of the city and on the hill
      t.layer('fields', (p) => smooth(40.5, 43, Math.hypot(p.x, p.z) + t.blob(p.x, p.z, 7) * 3), { colors: ['#5c5a30', '#7d7440', '#9b8a4c', '#b7a15c'] });
      const green: [number, number, number, number][] = [SITES.montmartre, SITES.luxembourg, SITES.tuileries, SITES.royal, [-30.5, 21, 5, 3]];
      for (const [x, z, a, b] of green) t.layer('grass', (p) => (Math.abs(p.x - x) < a && Math.abs(p.z - z) < b ? 1 : 0), { colors: ['#3c4a26', '#566232', '#6f7a3e', '#858e4a'], edge: 0 });
      t.layer('paving', (p) => (Math.abs(p.x - 4) < 1.6 && Math.abs(p.z + 36) < 1.6 ? 1 : 0), { colors: ['#6e6252', '#887a64', '#9d8d73', '#b0a084'] });
      for (const [x, z, a, b] of [SITES.notredame, SITES.louvre, SITES.bastille, SITES.pantheon, SITES.revolution])
        t.layer('paving', (p) => (Math.abs(p.x - x) < a - 0.3 && Math.abs(p.z - z) < b - 0.3 ? 1 : 0), { colors: ['#8a7d66', '#a5967b', '#bcad8f', '#cfc0a0'], scale: 0.7, edge: 0 });
      // quays
      t.layer('paving', (p) => smooth(1.3, 0.7, water(p.x, p.z)), { colors: ['#968a72', '#ab9e84', '#c0b397', '#d0c4a8'], scale: 0.6, edge: 0 });
      for (const b of BOULEVARDS) t.road(b, { w: 1.5, color: '#c2b08a', alpha: 0.85, wiggle: 0 });
      // garden paths
      for (const [x, z, a, b] of [SITES.luxembourg, SITES.tuileries]) {
        t.road([[x - a, z], [x + a, z]], { w: 0.6, color: '#cbb98f', wiggle: 0 });
        t.road([[x, z - b], [x, z + b]], { w: 0.6, color: '#cbb98f', wiggle: 0 });
      }
    },
  },
});
