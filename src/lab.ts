import { Atlas, type Quality, type WorldEntry } from './engine/atlas';
import type { SceneBuilder, WorldMeta } from './engine/world';
import { SPOTS } from './worlds/layout';

/**
 * Bare engine without interface, used by tools/shot.mjs. Runs only on the dev server and imports worlds
 * by path, so that a half-finished world next door cannot break the picture of this one.
 */
const q = new URLSearchParams(location.search);
const ids = (q.get('only') ?? '').split(',').filter(Boolean);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const atlas = new Atlas(canvas, (q.get('q') as Quality | null) ?? 'high');
atlas.autoQuality = false;

const list: WorldEntry[] = [];
for (const id of ids) {
  if (id === '_models') {
    list.push((await import('./lab-models')).entry);
    continue;
  }
  try {
    const meta = ((await import(/* @vite-ignore */ `/src/worlds/${id}/meta.ts`)) as { default: WorldMeta }).default;
    list.push({ meta, spot: SPOTS[id] ?? { x: 0, z: 0, s: 1 }, scene: () => import(/* @vite-ignore */ `/src/worlds/${id}/scene.ts`) as Promise<{ default: SceneBuilder }> });
  } catch (e) {
    console.error(`src/worlds/${id}/meta.ts: ${String(e)}`);
  }
}
await atlas.load(list);
Object.assign(window, { atlas, ready: true });
if (q.has('live')) {
  atlas.start();
  if (ids.length === 1) atlas.open(ids[0]!);
}
