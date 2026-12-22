/** Shared by the bake and the scene: places and rivers of the English sheet, as [lat, lon] and in map units. */
export type P = [number, number];
export const GEO = { lat: 52.75, lon: -1.6, km: 600 };

export const RAVENSTHORPE: P = [6.2, 7];
export const STONEHENGE: P = [-7.5, 28.5];
export const LUNDEN: P = [17, 23.5];
export const JORVIK: P = [6, -22.5];
export const WINCESTRE: P = [5.5, 33.5];
export const CANTERBURY: P = [29.5, 28];
/** Hadrian's Wall, west to east. North of it the land stops. */
export const WALL: P[] = [[-50, -37], [-22, -40], [-17, -41.5], [-12, -42.8], [-7, -42], [-2, -43], [3, -42], [50, -40]];
/** centre of the Norway block */
export const NORWAY: P = [34, -31];

/** rivers as [x, z], source first */
export const THAMES: P[] = [[-4, 21], [2, 20], [7, 23.5], [12, 25], [17, 25.6], [22, 24], [27, 23.6], [33, 22]];
export const OUSE: P[] = [[2, -34], [4, -27], [7.6, -21.5], [9, -17], [12.5, -15.5], [17, -13.5], [22, -11]];
export const TRENT: P[] = [[-6, 3], [0, -1], [5, -4], [9, -8], [10.5, -13], [12.5, -15.5]];
export const NENE: P[] = [[-1, 14], [3.5, 11.5], [8, 11], [12.5, 8], [15, 3], [20, 1], [25, -4]];
export const SEVERN: P[] = [[-17, -1], [-13, 4], [-10, 9], [-10, 15], [-13, 19], [-17, 22], [-22, 24]];
export const AVON: P[] = [[-2, 25], [-2.4, 31], [-1, 37], [-0.5, 44], [-1, 50]];
