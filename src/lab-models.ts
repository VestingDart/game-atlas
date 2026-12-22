import type { WorldEntry } from './engine/atlas';
import { FLORA_FEEL, floraGeometry } from './engine/flora';
import * as M from './engine/models';
import type { SceneBuilder } from './engine/world';

/** Showroom: all shared models side by side, `npm run shot -- _models`. */
const build: SceneBuilder = (ctx) => {
  const row = (z: number, list: (() => void)[]) => list.forEach((f) => f()) as unknown as number & typeof z;
  const p = (k: Parameters<typeof ctx.mesh>[0], x: number, z: number, ry = 25, o = {}) => ctx.mesh(k, { x, z, ry }, o);
  row(0, [
    () => p(M.sailship({ s: 5, guns: true, flag: '#1a1a1a' }), -34, -14, 60),
    () => p(M.longship({ s: 4 }), -27, -14, 60),
    () => p(M.boat({ s: 2, sail: '#d9cdb4' }), -22, -14, 60),
    () => p(M.castle({ r: 2.4, h: 1 }), -15, -14),
    () => p(M.bridge(7, { h: 1.2, posts: true }), -6, -14, 20),
    () => p(M.pagoda({ w: 1.7 }), 2, -14),
    () => p(M.tenshu({ w: 2.4 }), 9, -14),
    () => p(M.torii(2.6), 15, -14),
    () => p(M.temple({ w: 2.6, d: 4.2, h: 1.4 }), 22, -14, 35),
    () => p(M.cathedral({ s: 2 }), 30, -14, 35),
    () => p(M.mosque({ s: 1.6 }), -30, 4),
    () => p(M.pyramid(5, { tip: '#e6c270' }), -21, 4),
    () => p(M.lighthouse({ h: 4, band: '#a23a2a' }), -14, 4),
    () => p(M.statue({ h: 4, sword: true }), -9, 4),
    () => p(M.statue({ h: 4, sword: true, raise: true, wings: true }), -4, 4),
    () => p(M.rockArch(5, 3), 3, 4),
  ]);
  const t = M.giantTree({ h: 11 });
  p(t.wood, 14, 5);
  p(t.crown, 14, 5, 25, { leaf: 1, thin: 0.6 });
  const g = M.giantTree({ h: 9, leaf: '#b8791f', leafTip: '#ffd77a', glow: 0.14, bark: '#caa060', seed: 9 });
  p(g.wood, 27, 5);
  p(g.crown, 27, 5, 25, { leaf: 1, thin: 0.8 });
  const d = M.dragon(ctx.air, { s: 9, c: '#241f1e', glow: '#ff5a1a' });
  ctx.pose(d.object, { x: -20, y: 5, z: 18, ry: 50, s: 9 / 1.16 });
  ctx.put(d.object, true);
  ctx.tick(d.tick);
  const w = M.windmill(ctx.air, { h: 4 });
  ctx.pose(w.object, { x: -5, z: 16, ry: 25 });
  ctx.put(w.object, true);
  ctx.tick(w.tick);
  const kinds = ['broad', 'golden', 'maple', 'sakura', 'pine', 'snowpine', 'spruce', 'birch', 'cypress', 'olive', 'palm', 'bamboo', 'dead', 'jungle', 'bush', 'reed', 'cactus', 'mushroom', 'crystal', 'kelp', 'coral', 'rock', 'boulder'] as const;
  kinds.forEach((k, i) => {
    const f = FLORA_FEEL[k] ?? {};
    const x = 2 + (i % 12) * 3.2;
    const z = 15 + Math.floor(i / 12) * 5;
    ctx.instances(floraGeometry(k), [0, 1, 2].map((j) => ({ x: x + (j - 1) * 0.9, z: z + (j % 2) * 0.8, s: 2 + j * 0.3, ry: j * 80 })), { ...f, thin: f.thin ?? 0.55 });
  });
};

export const entry: WorldEntry = {
  meta: {
    id: '_models', title: 'Modelle', short: 'Modelle', appIds: [], studio: '', publisher: '', released: '2000-01-01', genre: '', setting: '', lettering: { font: 'x', text: 'x' }, tint: '#fff', intro: '', tonight: [], places: [], facts: [], compass: { tension: 0, story: 0 }, company: 'solo', surround: (new URLSearchParams(location.search).get('surround') as 'sand' | null) ?? 'sand', blocks: [],
    view: { dist: 88, yaw: 0, pitch: 28, z: 1 },
    moods: [{ name: 'Tag', sun: { from: 230, height: 38, color: '#ffe6c4', power: 2.4 }, sky: '#93a9c4', ground: '#6b5c48', haze: '#cbb796', hazeDensity: 0.2, dome: { top: '#5b7ea6', bottom: '#dcc9a6' }, water: new URLSearchParams(location.search).get('surround') === 'clouds' ? { shallow: '#eee9e2', deep: '#8e9db4' } : { shallow: '#a88b63', deep: '#8a6f4d' } }],
  },
  spot: { x: 0, z: 0, s: 1 },
  scene: async () => ({ default: build }),
};
