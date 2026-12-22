/**
 * Real elevation data from the "Terrain Tiles" open dataset on AWS (Mapzen/Tilezen, terrarium encoding).
 * Sources and licences: https://github.com/tilezen/joerd/blob/master/docs/attribution.md
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { sample } from './grid.ts';

const HOST = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium';
const CACHE = join(import.meta.dirname, '../../.cache/dem');

export interface Geo {
  /** centre of the map sheet */
  lat: number;
  lon: number;
  /** real-world width of the sheet in km (it is square) */
  km: number;
  /** clockwise rotation of the sheet in degrees, default 0 */
  rotate?: number;
}

const R = 6378.137;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** lat/lon to map units (-50..50, x east, z south). Same formula as in src/engine/geo.ts. */
export function project(g: Geo, lat: number, lon: number): [number, number] {
  const k = (100 / g.km) * R * Math.cos((g.lat * Math.PI) / 180);
  const x = ((lon - g.lon) * Math.PI) / 180 * k;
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

async function tile(z: number, x: number, y: number): Promise<Buffer> {
  const file = join(CACHE, `${z}-${x}-${y}.png`);
  if (existsSync(file)) return readFile(file);
  for (let k = 0; ; k++) {
    try {
      const res = await fetch(`${HOST}/${z}/${x}/${y}.png`);
      if (!res.ok) throw new Error(`HTTP ${res.status} for tile ${z}/${x}/${y}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await mkdir(CACHE, { recursive: true });
      await writeFile(file, buf);
      return buf;
    } catch (e) {
      if (k >= 4) throw e;
      await new Promise((r) => setTimeout(r, 500 * 2 ** k));
    }
  }
}

/** Elevation in metres on an n x n grid covering the sheet. */
export async function loadDem(g: Geo, n: number): Promise<Float32Array> {
  // corners, to know which tiles are needed even when rotated
  const pts: [number, number][] = [];
  for (const x of [-50, 0, 50]) for (const z of [-50, 0, 50]) pts.push(unproject(g, x, z));
  const lats = pts.map((p) => p[0]);
  const lons = pts.map((p) => p[1]);
  const latMin = Math.min(...lats);
  const latMax = Math.max(...lats);
  const lonMin = Math.min(...lons);
  const lonMax = Math.max(...lons);
  const ty = (lat: number) => (1 - mercY(lat) / Math.PI) / 2;
  const tx = (lon: number) => (lon + 180) / 360;
  let z = 2;
  while (z < 13 && (tx(lonMax) - tx(lonMin)) * 2 ** z * 256 < n * 1.15) z++;
  const k = 2 ** z;
  const x0 = Math.floor(tx(lonMin) * k);
  const x1 = Math.floor(tx(lonMax) * k);
  const y0 = Math.floor(ty(latMax) * k);
  const y1 = Math.floor(ty(latMin) * k);
  const w = Math.max(x1 - x0 + 1, y1 - y0 + 1) * 256;
  const big = new Float32Array(w * w);
  const jobs: Promise<void>[] = [];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      jobs.push(
        (async () => {
          const { data, info } = await sharp(await tile(z, x, y)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
          const ox = (x - x0) * 256;
          const oy = (y - y0) * 256;
          for (let j = 0; j < 256; j++)
            for (let i = 0; i < 256; i++) {
              const o = (j * 256 + i) * info.channels;
              big[(oy + j) * w + ox + i] = data[o]! * 256 + data[o + 1]! + data[o + 2]! / 256 - 32768;
            }
        })(),
      );
  await Promise.all(jobs);
  const out = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [lat, lon] = unproject(g, (i / (n - 1)) * 100 - 50, (j / (n - 1)) * 100 - 50);
      out[j * n + i] = sample(big, w, (tx(lon) * k - x0) * 256 - 0.5, (ty(lat) * k - y0) * 256 - 0.5);
    }
  return out;
}
