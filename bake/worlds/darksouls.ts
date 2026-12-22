import { defineBake, smooth, type PatchBake, type Sculpt } from '../lib/index.ts';
import { SHELVES, SOCLE, outline, type Shelf } from '../../src/worlds/darksouls/shape.ts';

/** Lordran: a socle in the clouds and five shelves that the scene stacks on a rock needle. */
const ROCK = ['#2e2a27', '#4a433c', '#6b6055', '#8e806d'];

function shelf(s: Shelf, paint: (t: Sculpt) => void): PatchBake {
  return {
    n: 512,
    seed: 40 + s.seed,
    out: { g: 129, tex: 512 },
    sculpt(t) {
      // the rim stays at 0.45, so that the rock skirt of the scene meets it
      t.set((x, z) => 0.45 + 0.18 * t.blob(x, z, 4) * smooth(1, 0.6, Math.hypot(x / s.rx, z / s.rz)));
      t.cut(outline(s).map(([x, z]) => [x, z] as const), { rough: 0 });
      t.layer('dirt', undefined, { colors: ['#37302a', '#554a3e', '#75664f', '#93826a'] });
      paint(t);
      t.layer('rock', (p) => smooth(1.9, 0.6, p.edge + t.blob(p.x, p.z, 3)), { colors: ROCK });
    },
  };
}

export default defineBake({
  main: {
    seed: 613,
    out: { g: 193, tex: 1024 },
    sculpt(t) {
      t.set((x, z) => 1.3 + 0.7 * t.blob(x, z, 9) + 0.3 * t.blob(x, z, 3));
      t.hills({ h: 2.4, scale: 7, ridged: true, area: (x, z) => smooth(2, -14, z) });
      // hollows: ash lake in the front left, lava of Izalith in front, flooded New Londo on the right
      t.lake([[-31, 12], [-24, 9], [-17, 13], [-14, 20], [-19, 25], [-27, 22]], { level: 0.55, rough: 1.4 });
      t.lake([[19, -3], [27, -4], [30, 4], [26, 13], [19, 12], [16, 4]], { level: 0.55, rough: 1.2 });
      t.valley([[-11, 22], [-4, 20], [3, 24], [7, 22]], { w: 7.5, depth: 1.4, floor: 0.45, flat: 0.6 });
      t.cut(outline(SOCLE, 80).map(([x, z]) => [x + SOCLE.x, z + SOCLE.z] as const), { rough: 1.4, scale: 3 });
      t.layer('ash', undefined, { colors: ['#211e1c', '#38332e', '#544c43', '#716657'] });
      // pale sand around the ash lake
      t.layer('ash', (p) => smooth(12, 8, Math.hypot(p.x + 23, p.z - 17) + t.blob(p.x, p.z, 4) * 2), { colors: ['#59554e', '#7c776d', '#9c968a', '#b9b2a3'] });
      t.layer('swamp', (p) => smooth(10, 6, Math.hypot(p.x + 21, p.z + 0) + t.blob(p.x, p.z, 4) * 3), { colors: ['#15180d', '#2b3216', '#46511f', '#6d7a2c'] });
      t.layer('paving', (p) => smooth(8, 5.5, Math.hypot(p.x - 22, p.z - 4) + t.blob(p.x, p.z, 3) * 2), { colors: ['#262b2e', '#3b4447', '#566164', '#727c7c'] });
      // ember field and lava
      t.layer('dirt', (p) => smooth(13, 7, Math.hypot(p.x + 2, (p.z - 22) * 1.4) + t.blob(p.x, p.z, 3) * 3), { colors: ['#160d0a', '#2b160e', '#472216', '#62301c'] });
      t.layer('lava', (p) => smooth(1.15, 0.7, p.h + t.blob(p.x, p.z, 2.5) * 0.35) * smooth(13, 10, Math.hypot(p.x + 2, (p.z - 22) * 1.3)) * smooth(0.05, 0.4, p.edge), { colors: ['#140b08', '#321509', '#6a2a0c'], glow: 1, scale: 0.8 });
      t.layer('rock', (p) => smooth(0.8, 1.5, p.slope), { colors: ROCK });
      t.layer('rock', (p) => smooth(1.8, 0.5, p.edge + t.blob(p.x, p.z, 3)), { colors: ROCK });
    },
  },
  schrein: shelf(SHELVES.schrein, (t) => {
    t.layer('grass', (p) => smooth(-0.35, 0.15, t.blob(p.x, p.z, 4)), { colors: ['#2e3320', '#4a5028', '#6c6b34', '#8e8544'] });
    t.layer('paving', (p) => smooth(3.2, 2.2, Math.hypot(p.x + 0.3, p.z - 2.4) + t.blob(p.x, p.z, 2)), { colors: ['#4a443c', '#6c6457', '#8d8370', '#a99d85'] });
    t.road([[0, 2.5], [-4, 0.5], [-7, -2]], { w: 0.5, color: '#8d8370' });
    t.road([[0, 2.5], [4, -1], [6, -4]], { w: 0.5, color: '#8d8370' });
  }),
  wald: shelf(SHELVES.wald, (t) => {
    t.layer('grass', undefined, { colors: ['#0f1d22', '#193038', '#244650', '#33606a'] });
  }),
  burg: shelf(SHELVES.burg, (t) => {
    t.layer('paving', undefined, { colors: ['#3a342e', '#57504a', '#736a5c', '#918673'] });
  }),
  sen: shelf(SHELVES.sen, (t) => {
    t.layer('paving', undefined, { colors: ['#302d29', '#48443d', '#645e52', '#807766'] });
  }),
  anor: shelf(SHELVES.anor, (t) => {
    t.layer('paving', undefined, { colors: ['#6b5836', '#94794a', '#b89a61', '#d4b97e'] });
  }),
});
