/** Real-world reference of a map sheet. Must stay in step with bake/lib/dem.ts. */
export interface Geo {
  lat: number;
  lon: number;
  /** width of the square sheet in km */
  km: number;
  rotate?: number;
}

const R = 6378.137;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** lat/lon to map units: x east, z south, -50..50 */
export function project(g: Geo, lat: number, lon: number): [number, number] {
  const k = (100 / g.km) * R * Math.cos((g.lat * Math.PI) / 180);
  const x = (((lon - g.lon) * Math.PI) / 180) * k;
  const z = -(mercY(lat) - mercY(g.lat)) * k;
  const a = ((g.rotate ?? 0) * Math.PI) / 180;
  return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
}

export function unproject(g: Geo, px: number, pz: number): [number, number] {
  const a = -((g.rotate ?? 0) * Math.PI) / 180;
  const x = px * Math.cos(a) - pz * Math.sin(a);
  const z = px * Math.sin(a) + pz * Math.cos(a);
  const k = (100 / g.km) * R * Math.cos((g.lat * Math.PI) / 180);
  return [invY(mercY(g.lat) - z / k), g.lon + ((x / k) * 180) / Math.PI];
}

/** 34.41, 129.33 -> 34°24′36″N 129°19′48″E */
export function dms(lat: number, lon: number): string {
  const f = (v: number, p: string, n: string) => {
    const a = Math.abs(v);
    const d = Math.floor(a);
    const m = Math.floor((a - d) * 60);
    return `${d}°${String(m).padStart(2, '0')}′${v >= 0 ? p : n}`;
  };
  return `${f(lat, 'N', 'S')} ${f(lon, 'O', 'W')}`;
}
