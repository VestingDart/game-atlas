/** Plan of the model, shared by the relief and the scene. Map units. */
export type P2 = [number, number];

/** The Round City: centre, outer wall, main wall, ring street around the palace ground, moat. */
export const CITY = { x: -2, z: -1, outer: 17.2, inner: 15, core: 6.4, moat: 19.2 };
export const PLAIN = 1.6;
export const WATER = 1.05;

export const TIGRIS: P2[] = [[9, -52], [15, -36], [22, -22], [27, -6], [28, 8], [24, 22], [25, 36], [31, 52]];
export const CANAL_N: P2[] = [[-50, -18], [-37, -22], [-24, -21], [-13, -24], [0, -23.5], [12, -24.5], [20, -27]];
export const CANAL_S: P2[] = [[-50, 17], [-36, 16], [-25, 19.5], [-14, 19.5], [-2, 21.3], [11, 20], [19, 22], [26, 26]];
export const EUPHRAT: P2[] = [[-44, -52], [-42.5, -30], [-46, -12], [-48, 12], [-44, 30], [-46, 52]];

export const KARKH = { x: -1, z: 31, w: 34, d: 16 };
export const WISDOM = { x: -30, z: 7 };
export const ABBASIYAH = { x: -31, z: -9 };
export const HARBIYAH = { x: -2, z: -34 };
export const ANBAR = { x: -38, z: 3 };
export const BOATBRIDGE_Z = 9;
/** Where the separate rock of Alamut stands, and how far its plateau is above its foot. */
export const ALAMUT = { x: 36, z: -35, top: 12.8 };

/** Outline of the city sheet: the north east corner is left out for Alamut. */
export const SHEET: P2[] = [[-48, -46], [22.5, -46], [22.5, -21.5], [46, -21.5], [46, 46], [-48, 46]];
