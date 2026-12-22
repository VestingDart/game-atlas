import type { Sculpt, Geo } from './sculpt.ts';

export interface PatchBake {
  /** grid the sculpting runs on; 1024 for a main map, 512 for a small extra patch */
  n?: number;
  seed?: number;
  /** real-world reference, makes t.at(lat, lon) available */
  geo?: Geo;
  sculpt: (t: Sculpt) => void | Promise<void>;
  /** output sizes, defaults are right for a main map */
  out?: { g?: number; tex?: number; far?: number; farTex?: number };
}

/** One entry per terrain block. Most worlds have exactly one, called `main`. */
export type WorldBake = Record<string, PatchBake>;

export const defineBake = (b: WorldBake): WorldBake => b;
export * from './sculpt.ts';
export { project, unproject } from './dem.ts';
export { Noise } from './noise.ts';
