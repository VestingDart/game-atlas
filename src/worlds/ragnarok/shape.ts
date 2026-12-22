/** Shared by bake and scene: outlines of the nine realms and where they hang in the tree. */

/** Height of every realm's ground in its own block. */
export const LEVEL = 8;
/** Lower edge of the cut walls, in block units. */
export const CRUST = 6;

export interface Realm {
  /** place of the block in the world, y = height of its ground */
  x: number;
  y: number;
  z: number;
  /** block units to world units */
  s: number;
  /** radius of the outline in block units */
  r: number;
  /** centre of the outline in block units */
  cx: number;
  cz: number;
  /** squeeze of the outline in z */
  flat: number;
  seed: number;
  /** depth of the rock underside in block units */
  deep: number;
  rock: string;
}

const sub = (x: number, y: number, z: number, seed: number, rock: string, s = 0.17): Realm => ({ x, y, z, s, r: 43, cx: 0, cz: 0, flat: 0.86, seed, deep: 34, rock });

export const REALMS: Record<string, Realm> = {
  main: { x: 0, y: LEVEL, z: 0, s: 1, r: 17.5, cx: 0, cz: 9, flat: 0.82, seed: 2, deep: 11, rock: '#4a5664' },
  asgard: sub(0, 41, -12, 5, '#6a5a48', 0.18),
  alfheim: sub(-29, 31, -6, 8, '#8a6a58'),
  vanaheim: sub(29, 30, -6, 11, '#3f4a38'),
  jotunheim: sub(-37, 17, 3, 14, '#5a5262'),
  svartalfheim: sub(36, 17, 4, 17, '#7a3a2c'),
  niflheim: sub(-30, 4.5, 16, 20, '#48607a', 0.16),
  helheim: sub(29, 4.5, 17, 23, '#2e3a46', 0.165),
  muspelheim: sub(-47, 4, -12, 26, '#2a1c1a', 0.165),
};

/** Ragged radius of a realm's outline in the direction a. */
export const radius = (p: Realm, a: number): number => p.r * (1 + 0.09 * Math.sin(a * 3 + p.seed) + 0.06 * Math.sin(a * 5 + p.seed * 2.3) + 0.035 * Math.sin(a * 11 + p.seed * 0.7));

export const outline = (p: Realm, n = 72): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = radius(p, a);
    return [p.cx + Math.sin(a) * r, p.cz + Math.cos(a) * r * p.flat];
  });
