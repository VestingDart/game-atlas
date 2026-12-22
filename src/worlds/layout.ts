import type { Spot } from '../engine/atlas';

/** Where each world lies on the overview map. x east, z south, s = size (1 = 100 units wide). */
export const SPOTS: Record<string, Spot> = {
  tsushima: { x: 0, z: 0, s: 1 },
};
