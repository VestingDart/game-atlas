import { Noise, clamp, lerp, smooth, mulberry } from './noise.ts';
import { blur, edt, polyDist, resample, sample, segDist, spline, type Pt } from './grid.ts';
import { erode, flow, thermal, type ErodeOptions } from './erosion.ts';
import { loadDem, project, type Geo } from './dem.ts';
import { MATERIALS, type MaterialName, type MaterialOptions, type Px, type Surface } from './materials.ts';

export const SIZE = 100;
export type { Pt, Geo };
export type Area = (x: number, z: number) => number;

/** Everything is in map units: x -50 (west) .. 50 (east), z -50 (north) .. 50 (south), sea level y = 0. */
export class Sculpt {
  readonly n: number;
  readonly cell: number;
  readonly noise: Noise;
  readonly seed: number;
  /** height */
  H: Float32Array;
  /** extra height that only shows up in the normal map (tree crowns, cracks) */
  bump: Float32Array;
  /** inland water coverage 0..1 */
  W: Float32Array;
  /** signed distance to the outline, positive inside. Only used after cut()/sheet() */
  S: Float32Array | null = null;
  /** colour, sRGB 0..1, 3 per cell */
  C: Float32Array;
  /** emissive 0..1 */
  E: Float32Array;
  geo: Geo | null = null;
  /** named density maps for planting at runtime */
  masks = new Map<string, Float32Array>();
  private tempo = { slope: null as Float32Array | null, shore: null as Float32Array | null, curv: null as Float32Array | null, flow: null as Float32Array | null };

  constructor(n: number, seed: number) {
    this.n = n;
    this.seed = seed;
    this.cell = SIZE / (n - 1);
    this.noise = new Noise(seed);
    this.H = new Float32Array(n * n);
    this.bump = new Float32Array(n * n);
    this.W = new Float32Array(n * n);
    this.C = new Float32Array(n * n * 3).fill(0.4);
    this.E = new Float32Array(n * n);
  }

  // ---------------------------------------------------------------- basics

  /** Calls fn for every cell, optionally only inside a box in map units. */
  each(fn: (x: number, z: number, i: number) => void, box?: [number, number, number, number]): void {
    const { n, cell } = this;
    const lo = (v: number) => clamp(Math.floor((v + 50) / cell), 0, n - 1);
    const hi = (v: number) => clamp(Math.ceil((v + 50) / cell), 0, n - 1);
    const x0 = box ? lo(box[0]) : 0;
    const z0 = box ? lo(box[1]) : 0;
    const x1 = box ? hi(box[2]) : n - 1;
    const z1 = box ? hi(box[3]) : n - 1;
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) fn(i * cell - 50, j * cell - 50, j * n + i);
  }

  /** Set the height everywhere. */
  set(fn: (x: number, z: number, h: number) => number): this {
    this.each((x, z, i) => (this.H[i] = fn(x, z, this.H[i]!)));
    return this;
  }

  /** Add to the height everywhere. */
  add(fn: (x: number, z: number, h: number) => number): this {
    this.each((x, z, i) => (this.H[i]! += fn(x, z, this.H[i]!)));
    return this;
  }

  /** Height at a point. */
  h(x: number, z: number): number {
    return sample(this.H, this.n, (x + 50) / this.cell, (z + 50) / this.cell);
  }

  /** Low frequency noise, handy for masks: about -1..1 with features `scale` units wide. */
  blob(x: number, z: number, scale = 20, oct = 4, off = 0): number {
    return this.noise.fbm(x / scale + off * 17.3, z / scale - off * 9.1, oct);
  }

  /** Bends coordinates so that shapes lose their ruler-drawn look. */
  warp(x: number, z: number, scale = 12, amount = 3): Pt {
    return [x + this.noise.fbm(x / scale + 31.7, z / scale, 3) * amount, z + this.noise.fbm(x / scale, z / scale + 47.1, 3) * amount];
  }

  // ---------------------------------------------------------------- real world

  /**
   * Fills the height with real elevation data. `relief` is the height in map units of the highest point,
   * `soft` smooths the ground by that many units first (the vertical scale is exaggerated a lot, raw data
   * turns into needles). `curve` < 1 lifts low hills, > 1 emphasises peaks. `sea` is the depth in units far
   * from the coast. Islets smaller than `specks` square units are dropped.
   */
  async dem(geo: Geo, o: { relief?: number; curve?: number; soft?: number; sea?: number; base?: number; max?: number; seaLevel?: number; specks?: number } = {}): Promise<this> {
    this.geo = geo;
    const { n, cell } = this;
    const raw = await loadDem(geo, n);
    const lvl = o.seaLevel ?? 0;
    // coast: threshold on a slightly smoothed land mask, survey noise along beaches disappears
    const m = new Float32Array(n * n);
    for (let i = 0; i < m.length; i++) m[i] = raw[i]! > lvl + 0.8 ? 1 : 0;
    const cover = blur(m, n, Math.max(1, 0.16 / cell), 2);
    const land = new Uint8Array(n * n);
    for (let i = 0; i < m.length; i++) land[i] = cover[i]! > 0.5 ? 1 : 0;
    dropSpecks(land, n, Math.round((o.specks ?? 0.35) / (cell * cell)));
    const inland = edt((i) => !land[i], n);
    const off = edt((i) => !!land[i], n);
    const e = new Float32Array(n * n);
    for (let i = 0; i < e.length; i++) e[i] = land[i] ? Math.max(0, raw[i]! - lvl) : 0;
    const smoothE = o.soft === 0 ? e : blur(e, n, Math.max(1, (o.soft ?? 0.5) / cell / 1.6), 2);
    let top = 1;
    for (const v of smoothE) if (v > top) top = v;
    top = o.max ?? top;
    const relief = o.relief ?? 6;
    const c = o.curve ?? 0.85;
    const base = o.base ?? 0.25;
    for (let i = 0; i < raw.length; i++) {
      if (land[i]) {
        const d = inland[i]! * cell;
        this.H[i] = 0.05 + base * smooth(0, 0.7, d) + relief * Math.pow(Math.min(1.2, smoothE[i]! / top), c) * smooth(-0.1, 0.9, d);
      } else this.H[i] = shoal(off[i]! * cell, o.sea ?? 6);
    }
    return this;
  }

  /** Lets land sink below the sea towards the border of the sheet, for clippings of a continent. */
  sink(o: { inset?: number; width?: number; rough?: number; depth?: number } = {}): this {
    const inset = o.inset ?? 3;
    const w = o.width ?? 9;
    this.each((x, z, i) => {
      const s = 50 - inset - Math.max(Math.abs(x), Math.abs(z)) + this.noise.fbm(x / 9 + 5, z / 9 + 77, 5) * (o.rough ?? 5);
      const h = this.H[i]!;
      if (s <= 0) this.H[i] = Math.min(h, shoal(-s, o.depth ?? 6));
      else if (h > 0 && s < w) this.H[i] = 0.05 + (h - 0.05) * smooth(0, w, s);
    });
    return this;
  }

  /** Map position of a real place. Requires dem() or setting `geo`. */
  at(lat: number, lon: number): Pt {
    if (!this.geo) throw new Error('at() needs a geo reference, call dem() first');
    return project(this.geo, lat, lon);
  }

  // ---------------------------------------------------------------- outlines

  /**
   * Natural island: land inside the closed path, sea outside. Existing heights are kept inland
   * and pulled down to the shore over `shore` units.
   */
  island(path: readonly Pt[], o: { rough?: number; shore?: number; base?: number; depth?: number; scale?: number; straight?: boolean } = {}): this {
    const poly = o.straight ? path : spline(path, 0.8, true);
    const rough = o.rough ?? 2.2;
    const shore = o.shore ?? 4;
    const sc = o.scale ?? 9;
    this.each((x, z, i) => {
      const s = polyDist(x, z, poly) + this.noise.fbm(x / sc + 3.1, z / sc + 8.7, 5) * rough;
      if (s > 0) this.H[i] = (o.base ?? 0.35) * smooth(0, shore * 0.3, s) + 0.05 + this.H[i]! * smooth(0, shore, s);
      else this.H[i] = shoal(-s, o.depth ?? 6);
    });
    return this;
  }

  /** Cuts the block out of its surroundings: vertical walls along the path. */
  cut(path: readonly Pt[], o: { rough?: number; scale?: number; smoothPath?: boolean } = {}): this {
    const poly = o.smoothPath ? spline(path, 0.8, true) : path;
    const S = this.S ?? new Float32Array(this.n * this.n).fill(1e3);
    const rough = o.rough ?? 0.25;
    const sc = o.scale ?? 3;
    this.each((x, z, i) => {
      const s = polyDist(x, z, poly) + (rough ? this.noise.fbm(x / sc + 91, z / sc + 17, 4) * rough : 0);
      if (s < S[i]!) S[i] = s;
    });
    this.S = S;
    return this;
  }

  /** The whole square sheet with cut edges, `inset` units from the border. */
  sheet(inset = 2, w = 100, d = 100): this {
    const a = w / 2 - inset;
    const b = d / 2 - inset;
    return this.cut([[-a, -b], [a, -b], [a, b], [-a, b]], { rough: 0 });
  }

  // ---------------------------------------------------------------- landforms

  /** Mountain range along a path. */
  range(path: readonly Pt[], o: { h: number; w: number; rough?: number; scale?: number; sharp?: number; taper?: boolean }): this {
    const line = spline(path, 1.2);
    const { w, h } = o;
    const rough = o.rough ?? 0.6;
    const sc = o.scale ?? w * 0.9;
    const box = bounds(path, w * 1.5);
    this.each((x, z, i) => {
      const [wx, wz] = this.warp(x, z, w * 0.9, w * 0.55);
      let d = 1e9;
      let t = 0;
      for (let k = 0; k < line.length - 1; k++) {
        const s = segDist(wx, wz, line[k]!, line[k + 1]!);
        if (s.d < d) {
          d = s.d;
          t = (k + s.t) / (line.length - 1);
        }
      }
      if (d > w) return;
      let p = 1 - d / w;
      p = Math.pow(p, o.sharp ?? 1.35);
      const end = o.taper === false ? 1 : smooth(0, 0.14, t) * smooth(1, 0.86, t) * 0.75 + 0.25;
      const r = this.noise.ridge(x / sc + 2.2, z / sc + 5.5, 6, 0.52);
      this.H[i]! += h * p * end * (1 - rough + rough * 1.55 * r);
    }, box);
    return this;
  }

  /** Single mountain with radiating spurs. */
  peak(x0: number, z0: number, o: { h: number; r: number; sharp?: number; rough?: number; spurs?: number }): this {
    const { h, r } = o;
    const rough = o.rough ?? 0.45;
    const sharp = o.sharp ?? 1.7;
    const off = x0 * 1.7 + z0 * 0.9;
    this.each((x, z, i) => {
      const [wx, wz] = this.warp(x, z, r * 0.55, r * 0.16);
      const dx = wx - x0;
      const dz = wz - z0;
      const d = Math.hypot(dx, dz) / r;
      if (d > 1.25) return;
      const a = Math.atan2(dz, dx);
      const sp = this.noise.ridge(Math.cos(a) * (o.spurs ?? 1.6) + off, Math.sin(a) * (o.spurs ?? 1.6) + d * 0.9, 4, 0.55);
      const e = clamp(1 - d * (1.18 - 0.42 * sp * rough * 1.6));
      const fine = this.noise.ridge(x / (r * 0.42) + off, z / (r * 0.42), 5, 0.5);
      this.H[i]! += h * Math.pow(e, sharp) * (1 - rough * 0.45 + rough * 0.75 * fine * smooth(1.1, 0.25, d));
    }, [x0 - r * 1.4, z0 - r * 1.4, x0 + r * 1.4, z0 + r * 1.4]);
    return this;
  }

  /** Volcano cone with a crater. Returns the crater floor height via h(). */
  volcano(x0: number, z0: number, o: { h: number; r: number; crater?: number }): this {
    this.peak(x0, z0, { h: o.h, r: o.r, sharp: 1.5, rough: 0.35, spurs: 2.4 });
    const c = o.crater ?? o.r * 0.16;
    const top = this.h(x0, z0);
    this.each((x, z, i) => {
      const d = Math.hypot(x - x0, z - z0) / c;
      if (d > 1.4) return;
      const bowl = top * 0.72 + d * d * top * 0.2;
      this.H[i] = Math.min(this.H[i]!, bowl);
    }, [x0 - c * 2, z0 - c * 2, x0 + c * 2, z0 + c * 2]);
    return this;
  }

  /** Rolling ground. `area` limits it (0..1). */
  hills(o: { h: number; scale?: number; oct?: number; area?: Area; ridged?: boolean }): this {
    const sc = o.scale ?? 14;
    this.each((x, z, i) => {
      const a = o.area ? clamp(o.area(x, z)) : 1;
      if (a <= 0) return;
      const v = o.ridged ? this.noise.ridge(x / sc + 7, z / sc + 3, o.oct ?? 6) : this.noise.fbm(x / sc + 7, z / sc + 3, o.oct ?? 5) * 0.5 + 0.5;
      this.H[i]! += o.h * v * a;
    });
    return this;
  }

  /** Raised tableland with cliffs. */
  plateau(path: readonly Pt[], o: { h: number; edge?: number; rough?: number; scale?: number; relative?: boolean; straight?: boolean }): this {
    const poly = o.straight ? path : spline(path, 0.8, true);
    const e = o.edge ?? 1;
    const rough = o.rough ?? 1.6;
    const sc = o.scale ?? 6;
    this.each((x, z, i) => {
      const s = polyDist(x, z, poly) + this.noise.fbm(x / sc + 19, z / sc + 2, 5) * rough;
      const t = smooth(-e, e, s);
      if (t <= 0) return;
      const target = (o.relative ? this.H[i]! : 0) + o.h + this.noise.fbm(x / 7, z / 7, 4) * 0.35;
      this.H[i] = lerp(this.H[i]!, Math.max(this.H[i]!, target), t);
    }, bounds(path, rough * 2 + e + 3));
    return this;
  }

  /** Steps the relief into flat shelves with steep faces: mesas, badlands. `area` 0..1. */
  terrace(o: { step: number; sharp?: number; area?: Area; wobble?: number }): this {
    const k = o.sharp ?? 0.8;
    this.each((x, z, i) => {
      const a = o.area ? clamp(o.area(x, z)) : 1;
      if (a <= 0 || this.H[i]! <= 0) return;
      const v = this.H[i]! / o.step + this.noise.fbm(x / 9, z / 9, 3) * (o.wobble ?? 0.25);
      const f = v - Math.floor(v);
      const half = 0.5 * (1 - k);
      const t = (Math.floor(v) + lerp(f, smooth(0.5 - half, 0.5 + half, f), k)) * o.step;
      this.H[i] = lerp(this.H[i]!, t, a);
    });
    return this;
  }

  /** Free-standing rock towers. */
  pillars(o: { area?: Area; spacing?: number; r?: [number, number]; h?: [number, number]; chance?: number; seed?: number }): this {
    const sp = o.spacing ?? 6;
    const [r0, r1] = o.r ?? [0.8, 1.8];
    const [h0, h1] = o.h ?? [3, 7];
    const nz = new Noise(this.seed + (o.seed ?? 5));
    this.each((x, z, i) => {
      const a = o.area ? clamp(o.area(x, z)) : 1;
      if (a <= 0.02) return;
      const c = nz.cells(x / sp, z / sp, 0.85);
      const id = c.id;
      if (id > (o.chance ?? 0.6) * a) return;
      const u = id / (o.chance ?? 0.6);
      const r = lerp(r0, r1, (u * 7.13) % 1);
      const h = lerp(h0, h1, (u * 3.71) % 1);
      const d = c.f1 * sp + this.noise.fbm(x / 1.1, z / 1.1, 4) * r * 0.45;
      const t = smooth(r * 1.12, r * 0.72, d);
      const top = h * (0.92 + 0.08 * this.noise.fbm(x / 0.8, z / 0.8, 3));
      this.H[i]! += top * t + smooth(r * 2.4, r, d) * h * 0.07;
    });
    return this;
  }

  /** Bowl, optionally with a raised rim. */
  crater(x0: number, z0: number, o: { r: number; depth: number; rim?: number; flat?: number }): this {
    const { r } = o;
    this.each((x, z, i) => {
      const d = (Math.hypot(x - x0, z - z0) + this.noise.fbm(x / 6, z / 6, 4) * r * 0.08) / r;
      if (d > 1.9) return;
      const bowl = -o.depth * smooth(1, o.flat ?? 0.35, d);
      const rim = (o.rim ?? 0) * Math.exp(-(((d - 1.02) / 0.17) ** 2)) * (0.7 + 0.5 * this.noise.ridge(x / 5, z / 5, 5));
      this.H[i]! += bowl + rim;
    }, [x0 - r * 2, z0 - r * 2, x0 + r * 2, z0 + r * 2]);
    return this;
  }

  /** Lowers the ground along a path. */
  valley(path: readonly Pt[], o: { w: number; depth: number; flat?: number; floor?: number }): this {
    const line = spline(path, 0.8);
    this.each((x, z, i) => {
      const [wx, wz] = this.warp(x, z, o.w * 1.4, o.w * 0.4);
      const d = lineDist(wx, wz, line).d / o.w;
      if (d > 1) return;
      const t = smooth(1, o.flat ?? 0.15, d);
      const target = o.floor !== undefined ? o.floor : this.H[i]! - o.depth;
      this.H[i] = o.floor !== undefined ? Math.min(this.H[i]!, lerp(this.H[i]!, target, t)) : lerp(this.H[i]!, target, t);
    }, bounds(path, o.w * 1.6));
    return this;
  }

  /** Steep-walled canyon. */
  canyon(path: readonly Pt[], o: { w: number; depth: number; rough?: number }): this {
    const line = spline(path, 0.6);
    this.each((x, z, i) => {
      const d = lineDist(x, z, line).d + this.noise.fbm(x / 3, z / 3, 5) * (o.rough ?? o.w * 0.35);
      const t = smooth(o.w * 0.62, o.w * 0.38, d);
      if (t > 0) this.H[i]! -= o.depth * t;
    }, bounds(path, o.w * 1.6 + 2));
    return this;
  }

  /** Sand dunes with a gentle windward and a steep lee side. `dir` in degrees. */
  dunes(o: { h: number; scale?: number; dir?: number; area?: Area }): this {
    const sc = o.scale ?? 6;
    const a = ((o.dir ?? 20) * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    this.each((x, z, i) => {
      const ar = o.area ? clamp(o.area(x, z)) : 1;
      if (ar <= 0) return;
      const u = x * ca + z * sa;
      const v = -x * sa + z * ca;
      const w = this.noise.fbm(u / (sc * 2.2), v / (sc * 3.6), 3) * 1.5;
      const one = (k: number, off: number) => {
        const p = u / (sc * k) + w * (1 / k) * 1.1 + off;
        const f = p - Math.floor(p);
        return f < 0.74 ? smooth(0, 0.74, f) : smooth(1, 0.74, f);
      };
      const amp = 0.45 + 0.55 * (this.noise.fbm(u / (sc * 1.7) + 9, v / (sc * 2.3), 2) * 0.5 + 0.5);
      this.H[i]! += o.h * ar * (one(1, 0) * amp + one(0.37, 0.3) * 0.22);
    });
    return this;
  }

  /** Levels a building ground. Without `h` the average height is used. */
  flatten(x0: number, z0: number, r: number, o: { h?: number; edge?: number } = {}): this {
    let h = o.h;
    if (h === undefined) {
      let s = 0;
      let c = 0;
      this.each((x, z, i) => {
        if (Math.hypot(x - x0, z - z0) < r) {
          s += this.H[i]!;
          c++;
        }
      }, [x0 - r, z0 - r, x0 + r, z0 + r]);
      h = c ? s / c : 0;
    }
    const e = o.edge ?? r * 0.5;
    this.each((x, z, i) => {
      const t = smooth(r + e, r, Math.hypot(x - x0, z - z0));
      if (t > 0) this.H[i] = lerp(this.H[i]!, h, t);
    }, [x0 - r - e, z0 - r - e, x0 + r + e, z0 + r + e]);
    return this;
  }

  /** Lower or raise everything inside the polygon to `h` (soft edge). */
  level(path: readonly Pt[], h: number, edge = 1.5): this {
    const poly = spline(path, 0.8, true);
    this.each((x, z, i) => {
      const t = smooth(-edge, edge, polyDist(x, z, poly));
      if (t > 0) this.H[i] = lerp(this.H[i]!, h, t);
    }, bounds(path, edge * 2));
    return this;
  }

  // ---------------------------------------------------------------- water

  /**
   * River from source to mouth. The surface never runs uphill. `w` is the width at the mouth;
   * at the source it is `w * start` (default 0.45).
   */
  river(path: readonly Pt[], o: { w: number; start?: number; bank?: number; wiggle?: number; level?: number }): this {
    const raw = spline(path, 0.5);
    const wig = o.wiggle ?? 0.8;
    const line: Pt[] = raw.map((p, k) => {
      const e = Math.min(1, k / 6, (raw.length - 1 - k) / 6);
      return [p[0] + this.noise.fbm(p[0] / 5 + 60, p[1] / 5, 3) * wig * e, p[1] + this.noise.fbm(p[0] / 5, p[1] / 5 + 60, 3) * wig * e];
    });
    const soft = blur(this.H, this.n, Math.max(2, (o.w * 0.8) / this.cell), 2);
    let level = 1e9;
    const lv = line.map((p) => {
      const h = o.level ?? sample(soft, this.n, (p[0] + 50) / this.cell, (p[1] + 50) / this.cell) - o.w * 0.12;
      level = Math.min(level, h);
      return Math.max(level, 0.02);
    });
    const bank = o.bank ?? Math.max(1.2, o.w * 1.6);
    this.each((x, z, i) => {
      const near = lineDist(x, z, line);
      const q = near.k + near.t;
      const half = (o.w * lerp(o.start ?? 0.45, 1, q / (line.length - 1))) / 2;
      if (near.d > half + bank) return;
      const l = lerp(lv[near.k]!, lv[Math.min(lv.length - 1, near.k + 1)]!, near.t);
      const t = smooth(half + bank, half, near.d);
      const cur = this.H[i]!;
      if (cur < 0 && near.d > half) return;
      if (cur > 0 || near.d < half) this.H[i] = lerp(cur, Math.min(cur, l + smooth(half, half + bank, near.d) * bank * 0.35), t);
      const w = smooth(half + this.cell * 0.8, half - this.cell * 0.8, near.d);
      if (w > 0 && cur > -0.05) {
        this.H[i] = lerp(this.H[i]!, l, w);
        if (w > this.W[i]!) this.W[i] = w;
      }
    }, bounds(path, o.w + bank + wig * 2 + 2));
    return this;
  }

  /** Lake inside a closed path. Without `level` it settles at the lowest point of its shore. */
  lake(path: readonly Pt[], o: { level?: number; rough?: number; shore?: number; scale?: number; straight?: boolean } = {}): this {
    const poly = o.straight ? path : spline(path, 0.6, true);
    const rough = o.rough ?? 1.2;
    const sc = o.scale ?? 5;
    const box = bounds(path, rough * 2 + 6);
    const dist = (x: number, z: number) => polyDist(x, z, poly) + this.noise.fbm(x / sc + 71, z / sc + 13, 5) * rough;
    let level = o.level ?? 1e9;
    if (o.level === undefined) {
      const vals: number[] = [];
      this.each((x, z, i) => {
        const s = dist(x, z);
        if (s > -0.6 && s < 0.6) vals.push(this.H[i]!);
      }, box);
      vals.sort((a, b) => a - b);
      level = vals.length ? Math.max(0.1, vals[Math.floor(vals.length * 0.08)]!) : 0.5;
    }
    const shore = o.shore ?? 3;
    this.each((x, z, i) => {
      const s = dist(x, z);
      if (s < -shore) return;
      const t = smooth(-shore, 0, s);
      this.H[i] = lerp(this.H[i]!, s > 0 ? level : Math.max(level + 0.06, Math.min(this.H[i]!, level - s * 0.7)), t);
      const w = smooth(-this.cell, this.cell, s);
      if (w > this.W[i]!) this.W[i] = w;
    }, box);
    return this;
  }

  // ---------------------------------------------------------------- weathering

  /** Rain and gullies. The single most important call for mountains to look real. */
  erode(o: ErodeOptions & { area?: Area } = {}): this {
    let mask: Float32Array | undefined;
    if (o.area) {
      mask = new Float32Array(this.n * this.n);
      this.each((x, z, i) => (mask![i] = clamp(o.area!(x, z))));
    }
    const wet = this.W.some((w) => w > 0) ? Float32Array.from(this.H) : null;
    erode(this.H, this.n, SIZE, { seed: this.seed, ...o, mask });
    if (wet) for (let i = 0; i < wet.length; i++) this.H[i] = lerp(this.H[i]!, wet[i]!, this.W[i]!);
    return this;
  }

  /** Scree: nothing stays steeper than `angle` (rise per unit). */
  slump(angle = 1.1, passes = 12): this {
    thermal(this.H, this.n, SIZE, angle, passes);
    return this;
  }

  /** Smooth by `r` units, optionally only in `area`. */
  soften(r: number, area?: Area): this {
    const b = blur(this.H, this.n, r / this.cell / 2);
    this.each((x, z, i) => (this.H[i] = lerp(this.H[i]!, b[i]!, area ? clamp(area(x, z)) : 1)));
    return this;
  }

  // ---------------------------------------------------------------- paint

  /** Call once after sculpting; paint functions call it on demand. */
  analyse(): void {
    const { n, cell, H } = this;
    const sl = new Float32Array(n * n);
    const cu = new Float32Array(n * n);
    const b1 = blur(H, n, Math.max(1, 0.35 / cell), 2);
    const b2 = blur(H, n, Math.max(2, 1.8 / cell), 2);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const gx = (b1[y * n + Math.min(n - 1, x + 1)]! - b1[y * n + Math.max(0, x - 1)]!) / (2 * cell);
        const gz = (b1[Math.min(n - 1, y + 1) * n + x]! - b1[Math.max(0, y - 1) * n + x]!) / (2 * cell);
        sl[i] = Math.hypot(gx, gz);
        cu[i] = b1[i]! - b2[i]!;
      }
    this.tempo.slope = sl;
    this.tempo.curv = cu;
    const d = edt((i) => H[i]! <= 0 || this.W[i]! > 0.5, n);
    for (let i = 0; i < d.length; i++) d[i] = Math.min(99, d[i]! * cell);
    this.tempo.shore = d;
    this.tempo.flow = flow(H, n);
  }

  /**
   * Paints a material over what is there. `where` returns coverage 0..1 (default: everywhere).
   * Edges are roughened with noise unless `edge: 0`. `plant` stores the coverage as a density map
   * for trees at runtime (ctx.mask(name)).
   */
  layer(material: MaterialName, where?: (p: Px) => number, o: MaterialOptions & { plant?: string; edge?: number; alpha?: number } = {}): this {
    if (!this.tempo.slope) this.analyse();
    const { n, H, C } = this;
    const T = this.tempo as { slope: Float32Array; curv: Float32Array; shore: Float32Array; flow: Float32Array };
    const paint = MATERIALS[material](this.noise, o);
    const p: Px = { x: 0, z: 0, h: 0, slope: 0, curve: 0, shore: 0, flow: 0, edge: 99, wet: 0, gx: 0, gz: 0, i: 0 };
    const s: Surface = { r: 0, g: 0, b: 0, bump: 0, glow: 0 };
    const mask = o.plant ? (this.masks.get(o.plant) ?? new Float32Array(n * n)) : null;
    const rough = o.edge ?? 0.35;
    this.each((x, z, i) => {
      p.x = x;
      p.z = z;
      p.i = i;
      p.h = H[i]!;
      p.slope = T.slope[i]!;
      p.curve = T.curv[i]!;
      p.shore = T.shore[i]!;
      p.flow = T.flow[i]!;
      p.edge = this.S ? this.S[i]! : 99;
      p.wet = this.W[i]!;
      let w = where ? where(p) : 1;
      if (w <= 0) return;
      if (w < 1 && rough) {
        const q = this.noise.fbm(x / 1.7 + 11, z / 1.7 + 29, 4) * rough;
        w = smooth(0.32, 0.68, w + q);
      }
      if (w <= 0) return;
      if (mask) mask[i] = Math.max(mask[i]!, Math.min(1, w));
      const xi = i % n;
      const zi = (i / n) | 0;
      p.gx = H[zi * n + Math.min(n - 1, xi + 1)]! - H[zi * n + Math.max(0, xi - 1)]!;
      p.gz = H[Math.min(n - 1, zi + 1) * n + xi]! - H[Math.max(0, zi - 1) * n + xi]!;
      s.bump = 0;
      s.glow = 0;
      paint(p, s);
      const a = Math.min(1, w) * (o.alpha ?? 1);
      const c = i * 3;
      C[c] = lerp(C[c]!, s.r, a);
      C[c + 1] = lerp(C[c + 1]!, s.g, a);
      C[c + 2] = lerp(C[c + 2]!, s.b, a);
      this.bump[i] = lerp(this.bump[i]!, s.bump, a);
      this.E[i] = lerp(this.E[i]!, s.glow, a);
    });
    if (mask) this.masks.set(o.plant!, mask);
    return this;
  }

  /** Thins out later planting, e.g. around a town: multiplies all masks with fn. */
  clear(fn: Area): this {
    for (const m of this.masks.values()) this.each((x, z, i) => (m[i]! *= clamp(fn(x, z))));
    return this;
  }

  /** Path or road, drawn as a thin worn line. */
  road(path: readonly Pt[], o: { w?: number; color?: string; alpha?: number; wiggle?: number } = {}): this {
    const w = o.w ?? 0.35;
    const wig = o.wiggle ?? 0.5;
    const line = spline(path, 0.5).map((p) => [p[0] + this.noise.fbm(p[0] / 3, p[1] / 3 + 5, 2) * wig, p[1] + this.noise.fbm(p[0] / 3 + 5, p[1] / 3, 2) * wig] as Pt);
    const [r, g, b] = hex(o.color ?? '#a8946c');
    this.each((x, z, i) => {
      if (this.H[i]! <= 0.02 || this.W[i]! > 0.3) return;
      const d = lineDist(x, z, line).d;
      const a = smooth(w * 0.75, w * 0.3, d + this.noise.n(x * 2.2, z * 2.2) * w * 0.18) * (o.alpha ?? 0.8);
      if (a <= 0) return;
      const c = i * 3;
      this.C[c] = lerp(this.C[c]!, r, a);
      this.C[c + 1] = lerp(this.C[c + 1]!, g, a);
      this.C[c + 2] = lerp(this.C[c + 2]!, b, a);
      for (const m of this.masks.values()) m[i]! *= 1 - smooth(w * 2.2, w, d);
    }, bounds(path, w * 2 + wig * 2));
    return this;
  }

  /** Free access to the colour: return the new [r,g,b] (sRGB 0..1). */
  tint(fn: (p: { x: number; z: number; h: number; i: number }, rgb: [number, number, number]) => [number, number, number]): this {
    this.each((x, z, i) => {
      const c = i * 3;
      const v = fn({ x, z, h: this.H[i]!, i }, [this.C[c]!, this.C[c + 1]!, this.C[c + 2]!]);
      this.C[c] = v[0];
      this.C[c + 1] = v[1];
      this.C[c + 2] = v[2];
    });
    return this;
  }

  rnd(seed = 1): () => number {
    return mulberry(this.seed * 131 + seed);
  }
}

/** Sea floor `d` units off the coast: a narrow shallow, then it drops away. */
export const shoal = (d: number, deep: number): number => -0.08 - deep * (1 - Math.exp(-d / 7));

/** Removes land patches and puddles smaller than `min` cells. */
function dropSpecks(land: Uint8Array, n: number, min: number): void {
  const seen = new Uint8Array(n * n);
  const stack: number[] = [];
  for (let s = 0; s < land.length; s++) {
    if (seen[s]) continue;
    const v = land[s]!;
    const group = [s];
    seen[s] = 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % n;
      for (const j of [x > 0 ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) {
        if (j < 0 || j >= land.length || seen[j] || land[j] !== v) continue;
        seen[j] = 1;
        stack.push(j);
        if (group.length <= min) group.push(j);
      }
    }
    if (group.length <= min) for (const i of group) land[i] = v ? 0 : 1;
  }
}

export function bounds(pts: readonly Pt[], pad: number): [number, number, number, number] {
  let a = 1e9;
  let b = 1e9;
  let c = -1e9;
  let d = -1e9;
  for (const [x, z] of pts) {
    a = Math.min(a, x);
    b = Math.min(b, z);
    c = Math.max(c, x);
    d = Math.max(d, z);
  }
  return [a - pad, b - pad, c + pad, d + pad];
}

export function lineDist(x: number, z: number, line: readonly Pt[]): { d: number; k: number; t: number } {
  let d = 1e18;
  let k = 0;
  let t = 0;
  // coarse pass first, the lines are densely sampled
  const step = Math.max(1, Math.floor(line.length / 40));
  let ck = 0;
  let cd = 1e18;
  for (let i = 0; i < line.length; i += step) {
    const e = (line[i]![0] - x) ** 2 + (line[i]![1] - z) ** 2;
    if (e < cd) {
      cd = e;
      ck = i;
    }
  }
  const a = Math.max(0, ck - step * 2);
  const b = Math.min(line.length - 1, ck + step * 2);
  for (let i = a; i < b; i++) {
    const s = segDist(x, z, line[i]!, line[i + 1]!);
    if (s.d < d) {
      d = s.d;
      k = i;
      t = s.t;
    }
  }
  return { d, k, t };
}

export function hex(c: string): [number, number, number] {
  const v = parseInt(c.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

export { clamp, lerp, smooth, resample, polyDist, spline };
