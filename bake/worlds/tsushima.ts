import { defineBake, smooth } from '../lib/index.ts';

/** Real relief of Tsushima, Iki to the south-east is left out: it has its own sheet in the game. */
export default defineBake({
  main: {
    seed: 41,
    geo: { lat: 34.41, lon: 129.33, km: 82 },
    async sculpt(t) {
      await t.dem(t.geo!, { relief: 6.4, curve: 0.8, soft: 0.8, sea: 6, base: 0.3 });
      t.erode({ amount: 110, strength: 0.3 });
      t.layer('grass', undefined, { colors: ['#4d5a24', '#7d8333', '#b3a349', '#d6bd62'] });
      t.layer('forest', (p) => (t.blob(p.x, p.z, 9) * 0.6 + 0.62) * smooth(1.6, 0.9, p.slope) * smooth(0.2, 0.9, p.shore), { colors: ['#1d2a14', '#38481d', '#5b6626', '#8a8431'], plant: 'broad' });
      t.layer('forest', (p) => smooth(0.12, 0.34, t.blob(p.x, p.z, 11, 3, 2)) * smooth(1.4, 0.8, p.slope) * smooth(0.3, 1.0, p.shore), { colors: ['#6d3a10', '#b06a16', '#e0a024', '#f3cd55'], plant: 'golden' });
      t.layer('forest', (p) => smooth(0.2, 0.36, t.blob(p.x, p.z, 8, 3, 5)) * smooth(1.4, 0.8, p.slope) * smooth(0.3, 1.0, p.shore), { colors: ['#4a120c', '#8a2115', '#bf3a20', '#db6b3a'], plant: 'maple' });
      t.layer('rock', (p) => smooth(1.15, 1.75, p.slope), { colors: ['#34312e', '#5b564f', '#8b8374', '#b1a792'] });
      t.layer('sand', (p) => smooth(0.75, 0.2, p.shore) * smooth(0.7, 0.3, p.slope) * smooth(0.55, 0.2, p.h), { colors: ['#9b865e', '#c7b083', '#e2d1a8', '#efe5c6'] });
    },
  },
});
