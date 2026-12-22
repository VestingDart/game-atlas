import { defineBake, smooth } from '../lib/index.ts';

/** Only the plinth of the display case; the world itself is built from cubes in the scene. */
export default defineBake({
  main: {
    seed: 105,
    n: 512,
    out: { g: 161, tex: 512, far: 49 },
    sculpt(t) {
      t.set(() => 1);
      t.cut([[-48.5, -5.5], [48.5, -5.5], [48.5, 7], [-48.5, 7]], { rough: 0 });
      t.layer('rock', undefined, { colors: ['#1c1a20', '#27242c', '#322e36', '#3d3840'] });
      t.layer('flat', (p) => smooth(0.2, 0.5, p.z - 2.4) * smooth(6.2, 5.6, p.z), { colors: ['#2a2016', '#352818'] });
    },
  },
});
