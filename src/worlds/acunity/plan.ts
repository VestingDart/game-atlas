/** Ground plan of the Paris model, shared by the bake and the scene. */
export type P2 = [number, number];

export const R = 45.5;

/** Seine: in from the south-east, two arms around the islands, out to the south-west. */
export const EAST: P2[] = [[52, 17], [40, 14], [30, 14], [23, 11], [17.5, 8.5]];
export const NORTH: P2[] = [[17.5, 8.5], [13, 1.5], [8, -1.8], [1, -3], [-7, -2.4], [-13, -1], [-18.5, 2.5]];
export const SOUTH: P2[] = [[17.5, 8.5], [14, 12.5], [7, 13], [0, 12.4], [-7, 10.6], [-13, 7], [-18.5, 2.5]];
export const CROSS: P2[] = [[8.4, -2], [9.6, 4], [8.4, 13]];
export const WEST: P2[] = [[-18.5, 2.5], [-26, 3.5], [-33, 7], [-39, 14], [-44, 23], [-47, 32]];
export const RIVERS: { path: P2[]; w: number }[] = [
  { path: EAST, w: 6 },
  { path: NORTH, w: 3.4 },
  { path: SOUTH, w: 3.4 },
  { path: CROSS, w: 1.7 },
  { path: WEST, w: 6 },
];

/** Broad streets that stay free of houses. */
export const BOULEVARDS: P2[][] = [
  [[1, -44], [2, -30], [-1, -16], [0, -3]],
  [[0, 12], [2, 18], [4, 22]],
  [[4, 28], [2, 36], [3, 46]],
  [[25, -3], [14, -9], [2, -12], [-8, -14]],
  [[30, -3], [38, -8], [46, -10]],
  [[-24, -10], [-32, -10], [-45, -12]],
  [[-31, 22], [-24, 30], [-22, 42]],
  [[8, -24], [20, -30], [30, -36]],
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
/** Distance to the nearest water edge, negative on the water. */
export function water(x: number, z: number): number {
  let d = 1e9;
  for (const r of RIVERS) d = Math.min(d, pathDist(x, z, r.path) - r.w / 2);
  return d;
}

/** Open ground around the sights: [x, z, half width, half depth]. */
export const SITES = {
  notredame: [-0.8, 4.6, 8.6, 4.6],
  justice: [-11.6, 3.6, 3.6, 3],
  cafe: [13.2, 6.6, 1.6, 1.6],
  louvre: [-15.5, -9.5, 5.6, 4.8],
  galerie: [-24, -6, 5, 1.6],
  tuileries: [-25.5, -11.5, 4.4, 3.4],
  royal: [-13.5, -20.5, 3.8, 5.2],
  revolution: [-34.5, -9.5, 3.8, 3.8],
  bastille: [27.5, -1.5, 6, 5.2],
  invalides: [-30.5, 17, 6, 7.4],
  pantheon: [4, 24.5, 4.6, 4.4],
  luxembourg: [-12, 24, 6, 5.2],
  montmartre: [4, -36, 6.5, 5.5],
} satisfies Record<string, [number, number, number, number]>;

export function onSite(x: number, z: number, m = 0): boolean {
  for (const [sx, sz, a, b] of Object.values(SITES)) if (Math.abs(x - sx) < a + m && Math.abs(z - sz) < b + m) return true;
  return false;
}
