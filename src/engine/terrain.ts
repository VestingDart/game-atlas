import { BufferAttribute, BufferGeometry, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, RedFormat, RGBAFormat, SRGBColorSpace, NoColorSpace, Texture, type ShaderMaterial } from 'three';
import type { AirUniforms } from './air';
import { terrainMaterial, wallMaterial } from './materials';

export const SIZE = 100;

export interface Grid {
  g: number;
  h: Float32Array;
  /** clip distance, > 0 = land exists */
  s: Float32Array;
  cut: boolean;
  min: number;
  max: number;
  mg: number;
  masks: Record<string, Uint8Array>;
}

export async function inflate(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const st = new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(st).arrayBuffer();
}

export function decodeGrid(raw: ArrayBuffer): Grid {
  const view = new DataView(raw);
  const len = view.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as { g: number; min: number; max: number; cut: boolean; mg: number; masks: string[] };
  const { g, min, max, mg } = head;
  let o = 4 + len;
  const lo = new Uint8Array(raw, o, g * g);
  const hi = new Uint8Array(raw, (o += g * g), g * g);
  const cl = new Uint8Array(raw, (o += g * g), g * g);
  o += g * g;
  const u = new Uint16Array(g * g);
  const h = new Float32Array(g * g);
  const s = new Float32Array(g * g);
  const k = (max - min) / 65535;
  for (let y = 0; y < g; y++)
    for (let x = 0; x < g; x++) {
      const i = y * g + x;
      const zz = lo[i]! | (hi[i]! << 8);
      const d = zz & 1 ? -((zz + 1) >> 1) : zz >> 1;
      const a = x ? u[i - 1]! : 0;
      const b = y ? u[i - g]! : 0;
      const pred = x && y ? a + b - u[i - g - 1]! : a + b;
      u[i] = (pred + d) & 0xffff;
      h[i] = min + u[i]! * k;
      s[i] = ((cl[i]! - 128) / 127) * 4;
    }
  const masks: Record<string, Uint8Array> = {};
  for (const m of head.masks) {
    masks[m] = new Uint8Array(raw, o, mg * mg);
    o += mg * mg;
  }
  return { g, h, s, cut: head.cut, min, max, mg, masks };
}

const bi = (a: ArrayLike<number>, g: number, x: number, z: number): number => {
  const fx = Math.min(g - 1.001, Math.max(0, ((x + 50) / SIZE) * (g - 1)));
  const fz = Math.min(g - 1.001, Math.max(0, ((z + 50) / SIZE) * (g - 1)));
  const X = fx | 0;
  const Z = fz | 0;
  const u = fx - X;
  const v = fz - Z;
  const i = Z * g + X;
  const p = a[i]! + (a[i + 1]! - a[i]!) * u;
  const q = a[i + g]! + (a[i + g + 1]! - a[i + g]!) * u;
  return p + (q - p) * v;
};

export const heightAt = (t: Grid, x: number, z: number): number => bi(t.h, t.g, x, z);
export const clipAt = (t: Grid, x: number, z: number): number => bi(t.s, t.g, x, z);
export const maskAt = (t: Grid, name: string, x: number, z: number): number => {
  const m = t.masks[name];
  return m ? bi(m, t.mg, x, z) / 255 : 0;
};

/**
 * Turns the grid into a mesh. Cells crossing the outline are clipped exactly (marching squares), so
 * cut blocks get a crisp edge, and their sides are closed with walls down to `bottom`.
 */
export function buildTerrain(t: Grid, bottom: number): { top: BufferGeometry; wall: BufferGeometry | null } {
  const { g, h, s } = t;
  const cell = SIZE / (g - 1);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const at = new Int32Array(g * g).fill(-1);
  const edge = new Map<number, number>();
  const H = (x: number, y: number) => h[Math.min(g - 1, Math.max(0, y)) * g + Math.min(g - 1, Math.max(0, x))]!;
  const push = (x: number, y: number) => {
    // x, y in grid units, possibly fractional along one axis
    const X = Math.floor(x);
    const Y = Math.floor(y);
    const fx = x - X;
    const fy = y - Y;
    const f = (dx: number, dy: number) => {
      const a = H(X + dx, Y + dy);
      if (fx > 0) return a + (H(X + 1 + dx, Y + dy) - a) * fx;
      if (fy > 0) return a + (H(X + dx, Y + 1 + dy) - a) * fy;
      return a;
    };
    const nx = -(f(1, 0) - f(-1, 0)) / (2 * cell);
    const nz = -(f(0, 1) - f(0, -1)) / (2 * cell);
    const l = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
    pos.push(x * cell - 50, f(0, 0), y * cell - 50);
    nor.push(nx * l, l, nz * l);
    return pos.length / 3 - 1;
  };
  const corner = (x: number, y: number) => {
    const i = y * g + x;
    if (at[i]! < 0) at[i] = push(x, y);
    return at[i]!;
  };
  const cross = (x0: number, y0: number, x1: number, y1: number) => {
    // key: lower corner + axis
    const horiz = y0 === y1;
    const kx = Math.min(x0, x1);
    const ky = Math.min(y0, y1);
    const key = (ky * g + kx) * 2 + (horiz ? 0 : 1);
    let v = edge.get(key);
    if (v === undefined) {
      const a = s[ky * g + kx]!;
      const b = horiz ? s[ky * g + kx + 1]! : s[(ky + 1) * g + kx]!;
      const f = Math.min(0.999, Math.max(0.001, a / (a - b)));
      v = horiz ? push(kx + f, ky) : push(kx, ky + f);
      edge.set(key, v);
    }
    return v;
  };
  const wallSeg: [number, number][] = [];
  const poly: number[] = [];
  const isCross: boolean[] = [];
  for (let y = 0; y < g - 1; y++)
    for (let x = 0; x < g - 1; x++) {
      const i = y * g + x;
      const a = s[i]! > 0;
      const b = s[i + 1]! > 0;
      const c = s[i + g + 1]! > 0;
      const d = s[i + g]! > 0;
      const n = +a + +b + +c + +d;
      if (n === 0) continue;
      if (n === 4) {
        const va = corner(x, y);
        const vb = corner(x + 1, y);
        const vc = corner(x + 1, y + 1);
        const vd = corner(x, y + 1);
        // split along the diagonal that follows the ridge
        if (Math.abs(h[i]! - h[i + g + 1]!) < Math.abs(h[i + 1]! - h[i + g]!)) idx.push(va, vc, vb, va, vd, vc);
        else idx.push(va, vd, vb, vb, vd, vc);
        continue;
      }
      poly.length = 0;
      isCross.length = 0;
      const P = [
        [x, y, a],
        [x + 1, y, b],
        [x + 1, y + 1, c],
        [x, y + 1, d],
      ] as const;
      for (let k = 0; k < 4; k++) {
        const p = P[k]!;
        const q = P[(k + 1) % 4]!;
        if (p[2]) {
          poly.push(corner(p[0], p[1]));
          isCross.push(false);
        }
        if (p[2] !== q[2]) {
          poly.push(cross(p[0], p[1], q[0], q[1]));
          isCross.push(true);
        }
      }
      for (let k = 1; k < poly.length - 1; k++) idx.push(poly[0]!, poly[k + 1]!, poly[k]!);
      if (t.cut)
        for (let k = 0; k < poly.length; k++) {
          const m = (k + 1) % poly.length;
          if (isCross[k] && isCross[m]) wallSeg.push([poly[k]!, poly[m]!]);
        }
    }
  const top = new BufferGeometry();
  top.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  top.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  top.setIndex(new BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  top.computeBoundingSphere();
  if (!t.cut || !wallSeg.length) return { top, wall: null };

  const wp: number[] = [];
  const wn: number[] = [];
  const wd: number[] = [];
  const wi: number[] = [];
  for (const [p, q] of wallSeg) {
    const ax = pos[p * 3]!;
    const ay = pos[p * 3 + 1]!;
    const az = pos[p * 3 + 2]!;
    const bx = pos[q * 3]!;
    const by = pos[q * 3 + 1]!;
    const bz = pos[q * 3 + 2]!;
    let nx = bz - az;
    let nz = -(bx - ax);
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    // point outwards
    if (clipAt(t, (ax + bx) / 2 + nx * 0.4, (az + bz) / 2 + nz * 0.4) > clipAt(t, (ax + bx) / 2 - nx * 0.4, (az + bz) / 2 - nz * 0.4)) {
      nx = -nx;
      nz = -nz;
    }
    const o = wp.length / 3;
    wp.push(ax, ay, az, bx, by, bz, ax, bottom, az, bx, bottom, bz);
    wd.push(0, 0, ay - bottom, by - bottom);
    for (let k = 0; k < 4; k++) wn.push(nx, 0, nz);
    wi.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  const wall = new BufferGeometry();
  wall.setAttribute('position', new BufferAttribute(new Float32Array(wp), 3));
  wall.setAttribute('normal', new BufferAttribute(new Float32Array(wn), 3));
  wall.setAttribute('aDepth', new BufferAttribute(new Float32Array(wd), 1));
  wall.setIndex(new BufferAttribute(new Uint32Array(wi), 1));
  return { top, wall };
}

export function imageTexture(img: ImageBitmap, kind: 'color' | 'relief', anisotropy = 8): Texture {
  const t = new Texture(img as unknown as HTMLImageElement);
  t.flipY = false;
  t.format = kind === 'relief' ? RedFormat : RGBAFormat;
  t.colorSpace = kind === 'relief' ? NoColorSpace : SRGBColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  t.premultiplyAlpha = false;
  t.needsUpdate = true;
  return t;
}

export interface TerrainLook {
  strata: string[];
  rim: string;
  /** how far cut walls reach down below sea level */
  bottom?: number;
}

export class Terrain {
  readonly group = new Group();
  readonly grid: Grid;
  readonly surface: ShaderMaterial;
  private disposables: { dispose(): void }[] = [];

  constructor(grid: Grid, air: AirUniforms, color: Texture, relief: Texture | null, look: TerrainLook) {
    this.grid = grid;
    this.group.name = 'ground';
    const { top, wall } = buildTerrain(grid, -(look.bottom ?? 9));
    this.surface = terrainMaterial(air, color, relief);
    const mesh = new Mesh(top, this.surface);
    mesh.name = 'terrain';
    this.group.add(mesh);
    this.disposables.push(top, this.surface, color);
    if (relief) this.disposables.push(relief);
    if (wall) {
      const wm = wallMaterial(air, look.strata, look.rim);
      const w = new Mesh(wall, wm);
      w.name = 'wall';
      this.group.add(w);
      this.disposables.push(wall, wm);
    }
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}

const base = import.meta.env.BASE_URL;

type Pack = Map<string, ArrayBuffer>;
const packs = new Map<string, Promise<Pack>>();

async function get(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r;
}

function bytes(base64: string): ArrayBuffer {
  const s = atob(base64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out.buffer;
}

/** See tools/packs.ts for the layout. */
async function unpack(name: string): Promise<Pack> {
  const files = (await (await get(`${base}worlds/${name}.json`)).json()) as Record<string, string>;
  return new Map(Object.entries(files).map(([k, v]) => [k, bytes(v)]));
}

/** One baked file. The finished build carries them in packs, while developing they lie there one by one. */
async function file(id: string, name: string): Promise<ArrayBuffer> {
  if (!import.meta.env.PROD) return (await get(`${base}worlds/${id}/${name}`)).arrayBuffer();
  const far = name.includes('.far.');
  const key = far ? 'far' : id;
  let p = packs.get(key);
  if (!p) {
    // the last world visited is kept, coming back to it needs no new download
    for (const old of [...packs.keys()].filter((k) => k !== 'far').slice(0, -1)) packs.delete(old);
    p = unpack(key);
    packs.set(key, p);
    p.catch(() => packs.delete(key));
  }
  const data = (await p).get(far ? `${id}/${name}` : name);
  if (!data) throw new Error(`${id}/${name} fehlt im Paket`);
  return data;
}

async function bitmap(id: string, name: string): Promise<ImageBitmap> {
  return createImageBitmap(new Blob([await file(id, name)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

/** Full-resolution block. */
export async function loadTerrain(id: string, patch: string): Promise<{ grid: Grid; color: ImageBitmap; relief: ImageBitmap }> {
  const [bin, color, relief] = await Promise.all([file(id, `${patch}.bin`), bitmap(id, `${patch}.color.webp`), bitmap(id, `${patch}.relief.webp`)]);
  return { grid: decodeGrid(await inflate(bin)), color, relief };
}

/** Small version for the overview map. */
export async function loadFar(id: string, patch: string): Promise<{ grid: Grid; color: ImageBitmap }> {
  const [bin, color] = await Promise.all([file(id, `${patch}.far.bin`), bitmap(id, `${patch}.far.webp`)]);
  return { grid: decodeGrid(await inflate(bin)), color };
}
