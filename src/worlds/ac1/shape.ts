/** Where things stand on the sheet, shared by the bake and the scene. */
export type P2 = readonly [number, number];
/** the sheet is turned so that the Levantine coast runs straight up the left side */
export const GEO = { lat: 33.35, lon: 35.75, km: 440, rotate: -18 };

export const MASYAF: P2 = [0, -20];
export const DAMASCUS: P2 = [23, 0];
export const AKKON: P2 = [-10, 13];
export const JERUSALEM: P2 = [5, 30];
export const ARSUF: P2 = [-13, 33];
export const KINGDOM: P2 = [3, 6];

/** the stream below Masyaf, to the sea */
export const RIVER: P2[] = [[15, -36], [12, -27], [10.5, -18], [6, -10], [-2, -9], [-8, -12], [-16, -11], [-24, -12]];
/** the Barada feeding the gardens of Damascus */
export const BARADA: P2[] = [[9, -6], [15, -3], [19, 3.5], [24, 5.5], [30, 4], [35, 6]];
export const VILLAGES: P2[] = [[9, 9], [13, -12], [-1, 19], [15, 19], [-3, -2], [17, 34], [20, -29], [-4, -38]];
export const TOWERS: P2[] = [[4, 2], [12, 12], [-5, 23], [16, -18], [-6, -30]];
