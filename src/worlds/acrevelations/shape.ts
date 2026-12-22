/** Ground plan of Constantinople on the sheet, shared by the bake and the scene. */
export type P2 = readonly [number, number];

/** the historic peninsula, running out east into the Bosporus */
export const PENINSULA: P2[] = [[-60, -22], [-34, -19], [-24, -15], [-13, -10], [-1, -7], [9, -6.5], [18, -5], [25, -1], [30, 6.5], [27, 13], [20, 18], [10, 23], [-2, 26.5], [-16, 29.5], [-30, 33], [-60, 36]];
/** Galata, north of the Golden Horn */
export const GALATA: P2[] = [[-60, -33], [-37, -30], [-26, -28], [-15, -23], [-4, -19], [8, -18], [17, -19.5], [21.5, -25], [22, -34], [26, -43], [29, -60], [-60, -60]];
/** the Asian shore */
export const ASIA: P2[] = [[41, -60], [40, -38], [36, -25], [40, -13], [37.5, -3], [39, 6], [41.5, 15], [39, 25], [42, 34], [50, 42], [60, 45], [60, -60]];
/** edge of the cut block */
export const EDGE: P2[] = [[-47, -35], [-35, -47], [35, -47], [47, -35], [47, 35], [35, 47], [-35, 47], [-47, 35]];

/** centre of the great church */
export const SOPHIA: P2 = [12, 8];
export const GALATATOWER: P2 = [5, -28];
export const BAZAAR: P2 = [-7, 10];
export const TOPKAPI: P2 = [24, 5.5];
export const FATIH: P2 = [-24, -3];
export const BEYAZIT: P2 = [-7, -0.5];
export const ARSENAL: P2 = [-21, -28.5];
export const AQUEDUCT: [P2, P2] = [[-28, 13], [-13, 2]];
export const WALL: P2[] = [[-36, -18.5], [-38.5, -8], [-37.5, 4], [-39.5, 16], [-38, 25], [-39.5, 33]];
export const KAPPA: P2 = [25, 32];
export const CHAIN: [P2, P2] = [[21, -3], [19.5, -21]];
/** open cisterns glowing in the ground */
export const CISTERNS: P2[] = [[4.5, 17], [-14, 17], [-1, 4]];

export const HILLS: [number, number, number, number][] = [
  // x, z, radius, height
  [13, 8, 11, 2.4], [24, 6, 7, 1.6], [-4, 9, 9, 2.0], [-17, 3, 8, 2.2], [-25, -4, 8, 2.6], [-27, 17, 10, 2.2], [-13, 20, 8, 1.4],
  [5, -28, 9, 3.4], [-12, -33, 11, 2.6], [-32, -38, 12, 3.0], [15, -38, 8, 2.4], [45, -30, 9, 3.6], [46, 4, 8, 3.2], [46, 24, 9, 2.6],
];
