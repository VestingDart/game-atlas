/**
 * The shelves of the rock needle, shared by the bake (ground) and the scene (rock underneath), so that
 * both cut along exactly the same edge. Outlines are local to their block.
 */
export type P2 = [number, number];

export interface Shelf {
  /** centre on the map and height of the ground block above the clouds */
  x: number;
  z: number;
  y: number;
  rx: number;
  rz: number;
  seed: number;
}

export const SHELVES = {
  schrein: { x: 4, z: 9, y: 12.5, rx: 10.5, rz: 7.6, seed: 3 },
  wald: { x: -19, z: -1, y: 17, rx: 8, rz: 7.5, seed: 8 },
  burg: { x: -3, z: -1.5, y: 22.5, rx: 12, rz: 7.6, seed: 5 },
  sen: { x: 17, z: -4, y: 27, rx: 7, rz: 6.2, seed: 11 },
  anor: { x: 0, z: -11, y: 35.5, rx: 14, rz: 9.2, seed: 2 },
} satisfies Record<string, Shelf>;

/** The socle all of it stands on (block `main`). */
export const SOCLE: Shelf = { x: -1, z: 1, y: 0, rx: 32, rz: 28, seed: 7 };

/** Ragged closed outline around (0, 0), counter-clockwise on the map. */
export function outline(s: Shelf, n = 56): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + 0.11 * Math.sin(a * 3 + s.seed) + 0.08 * Math.sin(a * 5 + s.seed * 2.7) + 0.055 * Math.sin(a * 11 + s.seed * 5.1) + 0.035 * Math.sin(a * 17 + s.seed);
    // a little squarish, like broken rock rather than a disc
    const c = Math.cos(a);
    const d = Math.sin(a);
    out.push([Math.sign(c) * Math.abs(c) ** 0.82 * s.rx * k, Math.sign(d) * Math.abs(d) ** 0.82 * s.rz * k]);
  }
  return out;
}
