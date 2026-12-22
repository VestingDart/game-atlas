import { defineBake, smooth } from '../lib/index.ts';
import { OUTLINE, SITES, STREETS, THAMES, TW, VIADUCT, water } from '../../src/worlds/acsyndicate/plan.ts';

/** London 1868: a long sooty block, flat, the Thames bending through it. */
export default defineBake({
  main: {
    seed: 1868,
    sculpt(t) {
      t.set((x, z) => 1.15 + 0.14 * t.blob(x, z, 13));
      t.flatten(11.5, -11, 4, { h: 1.9, edge: 4 });
      t.cut(OUTLINE, { rough: 0.3 });
      t.river(THAMES, { w: TW, start: 1, level: 0.55, wiggle: 0, bank: 0.7 });

      t.layer('paving', undefined, { colors: ['#54463c', '#6a594b', '#7f6c5a', '#94806a'], scale: 1.1 });
      t.layer('dirt', (p) => smooth(0, 0.7, t.blob(p.x, p.z, 4)) * 0.6, { colors: ['#362b24', '#4a3b2f', '#5d4a39', '#705b45'] });
      for (const [x, z, a, b] of [SITES.park, [-42.5, -2.5, 4.6, 2.4]] as [number, number, number, number][])
        t.layer('grass', (p) => (Math.abs(p.x - x) < a && Math.abs(p.z - z) < b ? 1 : 0), { colors: ['#34401f', '#4a5630', '#606a38', '#76783f'], edge: 0 });
      t.layer('dirt', (p) => (Math.abs(p.x - SITES.works[0]) < SITES.works[2] && Math.abs(p.z - SITES.works[1]) < SITES.works[3] ? 1 : 0), { colors: ['#231d1b', '#332a26', '#453832', '#57463c'], edge: 0 });
      for (const [x, z, a, b] of [SITES.parliament, SITES.trafalgar, SITES.stpauls, SITES.tower, SITES.palace])
        t.layer('paving', (p) => (Math.abs(p.x - x) < a - 0.3 && Math.abs(p.z - z) < b - 0.3 ? 1 : 0), { colors: ['#695a49', '#80705b', '#97866c', '#ab9a7d'], scale: 0.7, edge: 0 });
      t.layer('paving', (p) => smooth(1.2, 0.6, water(p.x, p.z)), { colors: ['#5a4d40', '#71614f', '#87755e', '#9b886d'], scale: 0.6, edge: 0 });
      for (const s of STREETS) t.road(s, { w: 1.4, color: '#8a7560', alpha: 0.9, wiggle: 0 });
      t.road(VIADUCT, { w: 1.8, color: '#2e2622', alpha: 0.8, wiggle: 0 });
      t.road([[-45, 15], [-37, 14]], { w: 0.7, color: '#a3906e', wiggle: 0.6 });
    },
  },
});
