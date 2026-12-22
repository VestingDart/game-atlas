/** The crags of Ashina that rise out of the cloud sea. Shared by the bake (ground) and the scene (buildings). */
export interface Massif {
  x: number;
  z: number;
  /** half widths of the flat top */
  rx: number;
  rz: number;
  top: number;
  /** drop per unit outside the top */
  slope: number;
  /** turned on the map, degrees */
  rot?: number;
}

export const MASSIF = {
  burg: { x: 0, z: -5, rx: 10.5, rz: 8, top: 10, slope: 2.5 },
  vorwerk: { x: 0.5, z: 8, rx: 6.5, rz: 4.2, top: 7.4, slope: 2.3 },
  umland: { x: 1, z: 25, rx: 13, rz: 5.4, top: 3.6, slope: 1.9, rot: -4 },
  tempel: { x: -15.5, z: 15, rx: 5.6, rz: 4.6, top: 6.4, slope: 2.2, rot: 15 },
  sperre: { x: 15.5, z: 8.5, rx: 7.4, rz: 5.6, top: 7.2, slope: 2.2, rot: -20 },
  senpo: { x: 29.5, z: -5, rx: 7.6, rz: 6.6, top: 11.5, slope: 2.4 },
  senpoOben: { x: 33, z: -13.5, rx: 5, rz: 4, top: 16.5, slope: 2.6 },
  west: { x: -28.5, z: -6, rx: 5.6, rz: 9.5, top: 9, slope: 2.7, rot: 12 },
  tiefen: { x: -34, z: -26, rx: 7.5, rz: 6, top: 1.5, slope: 1.1 },
  mibu: { x: -20, z: -33, rx: 7.4, rz: 5.4, top: 2.8, slope: 1.3, rot: 10 },
  hirata: { x: -30, z: 29, rx: 6, rz: 5, top: 4.4, slope: 2.1, rot: -15 },
} satisfies Record<string, Massif>;

/** Bare rock teeth behind and beside the castle, only there for the silhouette. */
export const PEAKS: Massif[] = [
  { x: -13, z: -23, rx: 1.4, rz: 1, top: 17, slope: 2 },
  { x: 24, z: -27, rx: 1.6, rz: 1.2, top: 19, slope: 2.1 },
  { x: 40, z: -22, rx: 1, rz: 1, top: 13, slope: 1.9 },
  { x: -41, z: 6, rx: 1.2, rz: 1.6, top: 13.5, slope: 2.3 },
  { x: 38, z: 14, rx: 0.8, rz: 0.8, top: 8, slope: 2 },
  { x: -3, z: -24, rx: 3, rz: 1.5, top: 9, slope: 1.7 },
  { x: -37, z: -15, rx: 1, rz: 1, top: 9, slope: 1.9 },
  { x: 22, z: 25, rx: 0.8, rz: 0.8, top: 5.5, slope: 2.2 },
  { x: -19, z: 3, rx: 0.5, rz: 0.5, top: 5, slope: 3.2 },
];

/** Signed distance outside the flat top, in map units (negative inside). */
export function outside(m: Massif, x: number, z: number): number {
  const a = ((m.rot ?? 0) * Math.PI) / 180;
  const dx = x - m.x;
  const dz = z - m.z;
  const u = (dx * Math.cos(a) - dz * Math.sin(a)) / m.rx;
  const v = (dx * Math.sin(a) + dz * Math.cos(a)) / m.rz;
  // squarish outline, rock breaks in blocks
  const e = (Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6) ** (1 / 2.6);
  return (e - 1) * Math.min(m.rx, m.rz);
}
