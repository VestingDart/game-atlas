import { Atlas, type Quality, type WorldEntry } from './engine/atlas';
import type { SceneBuilder, WorldMeta } from './engine/world';
import { INK, ROSE, SHEET, SPOTS } from './worlds/layout';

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
if (ids.length > 1) {
  const face = async (family: string, file: string, d: FontFaceDescriptors) => document.fonts.add(await new FontFace(family, `url(/fonts/ui/${file})`, d).load());
  await Promise.all([
    face('Grenze', 'grenze-latin-400-italic.woff2', { style: 'italic', weight: '400' }),
    face('Grenze', 'grenze-latin-600-normal.woff2', { weight: '600' }),
    face('Grenze Gotisch', 'grenze-gotisch-latin-500-normal.woff2', { weight: '500' }),
    face('Sofia Sans Condensed', 'sofia-sans-condensed-latin-600-normal.woff2', { weight: '600' }),
  ]);
  atlas.print(SHEET, INK, ROSE, { letters: '600 $ "Sofia Sans Condensed"', numbers: '600 $ Grenze' });
}
Object.assign(window, { atlas, ready: true });
if (q.has('live')) {
  atlas.start();
  if (ids.length === 1) atlas.open(ids[0]!);
}
