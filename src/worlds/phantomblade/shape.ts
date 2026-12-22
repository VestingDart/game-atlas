/** The inhabited tables of rock that rise out of the mist. Shared by the bake (ground) and the scene. */
export interface Massif {
  x: number;
  z: number;
  rx: number;
  rz: number;
  top: number;
  rot?: number;
}

export const MASSIF = {
  tal: { x: -29, z: 26, rx: 11.5, rz: 8.5, top: 2.6, rot: 14 },
  anwesen: { x: -41, z: 12, rx: 5.2, rz: 4.6, top: 5.2 },
  wald: { x: -20, z: 7, rx: 8.6, rz: 7, top: 5.4, rot: -18 },
  lu: { x: -3, z: 19, rx: 9.5, rz: 7, top: 3, rot: 6 },
  pang: { x: 17, z: 10, rx: 8.6, rz: 6.4, top: 4.8, rot: -12 },
  lager: { x: 26, z: -8, rx: 6, rz: 5, top: 7.2, rot: 20 },
  see: { x: 33, z: 21, rx: 9, rz: 8, top: 3.4 },
} satisfies Record<string, Massif>;

/** Signed distance outside the flat top, in map units (negative inside). */
export function outside(m: Massif, x: number, z: number): number {
  const a = ((m.rot ?? 0) * Math.PI) / 180;
  const dx = x - m.x;
  const dz = z - m.z;
  const u = (dx * Math.cos(a) - dz * Math.sin(a)) / m.rx;
  const v = (dx * Math.sin(a) + dz * Math.cos(a)) / m.rz;
  const e = (Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3) ** (1 / 2.3);
  return (e - 1) * Math.min(m.rx, m.rz);
}

/** The creek of the first valley and the two lakes, for bake and scene. */
export const CREEK: [number, number][] = [[-33, 20], [-31, 24], [-28.5, 26.5], [-28, 30], [-25, 33]];
export const LUSEE: [number, number][] = [[-8.5, 19.5], [-3, 17.8], [3, 19], [3.5, 23], [-2, 24.6], [-7.5, 23.4]];
export const MEIGU: [number, number][] = [[28, 18], [34, 15.8], [39, 19], [38, 24.5], [32, 26], [28, 23]];
