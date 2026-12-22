/**
 * Egypt as an illustrated map: real coastline, but the Nile country is drawn larger than the empty
 * west, so that Siwa and Kyrene still fit on the sheet. Used by the bake and by the scene.
 */
export type P = [number, number];

const LON: P[] = [[20.0, -52], [21.86, -43], [25.52, -33], [29.9, -12], [31.2, 11], [32.6, 40], [34, 60]];
const LAT: P[] = [[34.5, -55], [32.83, -35], [31.55, -28], [31.2, -23.5], [30.0, 3], [29.3, 17], [27.9, 48], [27.4, 58]];

function lerpTable(t: P[], v: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  const up = t[t.length - 1]![from] > t[0]![from];
  let i = 0;
  while (i < t.length - 2 && (up ? v > t[i + 1]![from] : v < t[i + 1]![from])) i++;
  const a = t[i]!;
  const b = t[i + 1]!;
  return a[to] + ((v - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
}

/** real place -> map units */
export const at = (lat: number, lon: number): P => [lerpTable(LON, lon, 0), lerpTable(LAT, lat, 0)];
/** map units -> real place as [lat, lon] */
export const from = (x: number, z: number): P => [lerpTable(LAT, z, 1), lerpTable(LON, x, 1)];

/** the Nile, south to north, and its arms through the delta */
export const NILE: P[] = [[17, 50], [13.5, 41], [15.5, 33], [12, 25], [13, 17], [10.5, 10], [11, 3], [10.5, -1]];
export const ROSETTA: P[] = [[10.5, -1], [6, -6], [3, -11], [-2, -17], [-3.5, -23], [-5, -30]];
export const DAMIETTA: P[] = [[10.5, -1], [14, -7], [15, -12], [20, -18], [22, -23], [24, -32]];
export const MIDDLE: P[] = [[10.5, -1], [9.5, -8], [11, -14], [8, -21], [9, -30]];
export const CANAL: P[] = [[13, 17], [6, 17], [2, 21], [-3, 22]];

export const PYRAMIDS: P = [-3.5, 3];
export const SPHINX: P = [3.6, 9.6];
export const MEMPHIS: P = [5.2, 15];
export const ALEXANDRIA: P = [-13, -21];
export const PHAROS: P = [-14.5, -28.5];
export const FAIYUM: P = [-6, 24];
export const KROKODILOPOLIS: P = [0, 27];
export const SIWA: P = [-34, 14];
export const KYRENE: P = [-40, -29];
