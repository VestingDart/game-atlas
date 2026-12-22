/** Ground plan of the London model, shared by the bake and the scene. */
export type P2 = [number, number];

/** The long block, clockwise from the north-west corner. */
export const OUTLINE: P2[] = [[-45, -28], [-20, -30], [10, -29], [45, -28], [48.5, -22], [48.5, 27], [44, 32], [10, 31], [-20, 33], [-45, 31], [-49, 25], [-49, -22]];

/** Thames: up from the south past Westminster, then round the bend and east. */
export const THAMES: P2[] = [[-31, 40], [-27, 30], [-23.5, 21], [-22.5, 13], [-19.5, 6.5], [-13, 3], [-3, 4], [9, 6.5], [20, 4.5], [30, 8.5], [40, 12.5], [55, 10]];
export const TW = 8.6;

export const VIADUCT: P2[] = [[-4, 17.5], [6, 17], [17, 15.5], [28, 18.5], [38, 22], [49, 22.5]];

/** Main streets: cobbled, lit, with carriages. */
export const STREETS: P2[][] = [
  [[-38, 4], [-31, -1], [-20, -6], [-8, -8], [3, -10]],
  [[20, -10], [29, -13], [40, -12], [47, -14]],
  [[-30.5, -6], [-30, -16], [-28, -27]],
  [[-8, -8], [-6, -18], [-7, -28]],
  [[22, -9], [22, -19], [24, -28]],
  [[-44, -7], [-36, -10], [-30.5, -6]],
  [[-18, 14], [-17, 22], [-8, 25], [2, 24]],
  [[24, 13], [26, 24], [24, 31]],
  [[-28.5, 4], [-31, -1]],
];

export function segDist(x: number, z: number, a: P2, b: P2): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
export function pathDist(x: number, z: number, path: P2[]): number {
  let d = 1e9;
  for (let i = 0; i < path.length - 1; i++) d = Math.min(d, segDist(x, z, path[i]!, path[i + 1]!));
  return d;
}
/** Distance to the water's edge, negative on the water. */
export const water = (x: number, z: number): number => pathDist(x, z, THAMES) - TW / 2;

/** How far a point lies inside the block. */
export function inside(x: number, z: number): number {
  let d = 1e9;
  let odd = false;
  for (let i = 0; i < OUTLINE.length; i++) {
    const a = OUTLINE[i]!;
    const b = OUTLINE[(i + 1) % OUTLINE.length]!;
    d = Math.min(d, segDist(x, z, a, b));
    if (a[1] > z !== b[1] > z && x < a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0])) odd = !odd;
  }
  return odd ? d : -d;
}

/** Open ground around the sights: [x, z, half width, half depth]. */
export const SITES = {
  parliament: [-31.5, 14.5, 4.2, 10],
  palace: [-42.5, 2, 5, 6.6],
  park: [-41, 15, 5, 5],
  trafalgar: [-31, -3, 3.6, 3.4],
  stpauls: [11.5, -11, 8.4, 5.4],
  tower: [37, -4, 6.4, 5.6],
  station: [-10.5, 17.5, 6.6, 4],
  works: [13, 24, 10, 5.4],
  asylum: [-12, 28.5, 4.6, 2.8],
} satisfies Record<string, [number, number, number, number]>;

export function onSite(x: number, z: number, m = 0): boolean {
  for (const [sx, sz, a, b] of Object.values(SITES)) if (Math.abs(x - sx) < a + m && Math.abs(z - sz) < b + m) return true;
  return false;
}
