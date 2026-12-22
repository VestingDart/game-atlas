import { Atlas, type Quality, type WorldEntry } from './engine/atlas';
import { WORLDS } from './worlds';

/** Bare engine without interface, used by tools/shot.mjs. */
const q = new URLSearchParams(location.search);
const only = q.get('only')?.split(',');
const canvas = document.getElementById('c') as HTMLCanvasElement;
const atlas = new Atlas(canvas, (q.get('q') as Quality | null) ?? 'high');
atlas.autoQuality = false;

let list: WorldEntry[] = only ? WORLDS.filter((e) => only.includes(e.meta.id)) : WORLDS;
if (only?.includes('_models')) list = [(await import('./lab-models')).entry];
await atlas.load(list);
Object.assign(window, { atlas, ready: true });
if (q.has('live')) {
  atlas.start();
  if (only?.length === 1) atlas.open(only[0]!);
}
