import type { WorldEntry, Spot } from '../engine/atlas';
import type { SceneBuilder, WorldMeta } from '../engine/world';
import { SPOTS } from './layout';

const metas = import.meta.glob<{ default: WorldMeta }>('./*/meta.ts', { eager: true });
const scenes = import.meta.glob<{ default: SceneBuilder }>('./*/scene.ts');

export const WORLDS: WorldEntry[] = Object.entries(metas)
  .map(([path, m]) => {
    const id = path.split('/')[1]!;
    const spot: Spot = SPOTS[id] ?? { x: 0, z: 0, s: 1 };
    return { meta: m.default, spot, scene: scenes[`./${id}/scene.ts`]! };
  })
  .filter((w) => w.scene);

export const worldById = new Map(WORLDS.map((w) => [w.meta.id, w]));
