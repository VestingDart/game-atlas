import { Color, Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import type { AirUniforms, Mood } from './air';
import { beam, cloudBank, fall, flock, glow, planet, plume, weather, type CloudOptions, type PlanetOptions, type PuffOptions, type WeatherOptions } from './fx';
import { FLORA_FEEL, floraGeometry, type FloraKind } from './flora';
import { project, type Geo } from './geo';
import { Kit, type Part } from './kit';
import { solidMaterial, type SolidOptions } from './materials';
import { hash, mulberry } from './noise';
import type { Surround } from './sea';
import { CAST } from './shadow';
import { clipAt, heightAt, maskAt, type Grid, type Terrain, type TerrainLook } from './terrain';
import { townKits, type TownStyle } from './town';

/** Which sign stands for a place on the map. */
export type PlaceKind = 'stadt' | 'dorf' | 'feste' | 'berg' | 'tempel' | 'ruine' | 'hafen' | 'hoehle' | 'natur' | 'werk' | 'kampf' | 'wrack';

export interface Place {
  /** official German name */
  name: string;
  /** original name when it differs */
  orig?: string;
  kind?: PlaceKind;
  x: number;
  z: number;
  /** units above the ground; for places in the air or under water */
  y?: number;
  /** name of the terrain block the coordinates belong to, default main */
  patch?: string;
  text: string;
  /** closer look: distance, compass direction one looks towards, tilt */
  view?: { dist?: number; yaw?: number; pitch?: number };
}

export interface WorldMeta {
  id: string;
  title: string;
  /** short form for labels and lists */
  short: string;
  appIds: number[];
  studio: string;
  publisher: string;
  /** ISO date of the first release */
  released: string;
  genre: string;
  setting: string;
  /** title lettering: font family key from src/lettering, the text as it should be set */
  lettering: { font: string; text: string; scale?: number; spacing?: number; upper?: boolean };
  /** signature colour of the world, must read well on black */
  tint: string;
  /** why one wants to go back, two or three sentences */
  intro: string;
  /** three concrete things to do tonight */
  tonight: string[];
  places: Place[];
  facts: string[];
  hours?: { main?: number | null; all?: number | null };
  worldKm2?: { value: number; note: string } | null;
  /** -1..1 calm..brutal, -1..1 free..story driven */
  compass: { tension: number; story: number };
  company: 'solo' | 'koop' | 'online' | 'solo+koop';
  moods: Mood[];
  surround: Surround;
  /** opening view */
  view: { dist: number; yaw: number; pitch: number; x?: number; y?: number; z?: number };
  terrain?: TerrainLook;
  /** terrain blocks to load. `main` is placed automatically, others via ctx.block() */
  blocks?: string[];
  geo?: Geo;
  /** half width the shadows must cover, default 60 */
  reach?: number;
  /** what counts as the world on the overview, when that is more than its terrain: x0, z0, x1, z1 */
  frame?: [number, number, number, number];
  /** layers of the ambient sound, see engine/sound.ts */
  sound?: string[];
}

export type Tick = (t: number, dt: number) => void;

export interface PlantOptions {
  /** density map painted during the bake */
  mask?: string;
  /** further restriction 0..1 */
  area?: (x: number, z: number) => number;
  /** wanted number at full quality */
  n: number;
  /** height range in units */
  size?: [number, number];
  /** multiplies the plant's own colours, mixed at random */
  tint?: string[];
  maxSlope?: number;
  minH?: number;
  maxH?: number;
  seed?: number;
  /** how far the wind bends it, default 1; tall plants bend more anyway */
  sway?: number;
  /** also show on the overview map (few, large ones only) */
  far?: boolean;
}

export interface TownOptions {
  x: number;
  z: number;
  /** radius, or half width/depth for pattern 'grid' */
  r: number;
  n: number;
  style: TownStyle | TownStyle[];
  /** size of a house in units, default 0.8 */
  size?: number;
  pattern?: 'organic' | 'rings' | 'grid';
  /** street direction for 'grid', degrees */
  ry?: number;
  tint?: string[];
  /** 0..1 keep-out map: return 0 where no house may stand */
  area?: (x: number, z: number) => number;
  maxSlope?: number;
  /** warm windows and street light */
  lights?: string;
  seed?: number;
}

const V = new Vector3();
const Q = new Quaternion();
const M = new Matrix4();
const S = new Vector3();
const UP = new Vector3(0, 1, 0);

/**
 * Everything a world's scene file works with. Coordinates are map units (-50..50, y up).
 * `near` is false while the overview map is built: then only the few big landmarks belong in.
 */
export class WorldCtx {
  readonly rnd: () => number;
  private ticks: Tick[];

  constructor(
    readonly id: string,
    readonly near: boolean,
    readonly group: Group,
    readonly air: AirUniforms,
    readonly grid: Grid | null,
    /** 0.35..1, already applied inside plant/weather/clouds */
    readonly quality: number,
    readonly meta: WorldMeta,
    ticks: Tick[],
    private blocks: Map<string, { grid: Grid; make: (air: AirUniforms) => Terrain }>,
    readonly blockGroups: Map<string, { group: Group; grid: Grid | null }>,
  ) {
    this.rnd = mulberry(hash(id));
    this.ticks = ticks;
  }

  // ---- looking things up

  /** Ground height. */
  h(x: number, z: number): number {
    return this.grid ? heightAt(this.grid, x, z) : 0;
  }

  slope(x: number, z: number): number {
    const e = 0.35;
    return Math.hypot(this.h(x + e, z) - this.h(x - e, z), this.h(x, z + e) - this.h(x, z - e)) / (2 * e);
  }

  mask(name: string, x: number, z: number): number {
    return this.grid ? maskAt(this.grid, name, x, z) : 0;
  }

  /** True on dry land inside the outline. */
  dry(x: number, z: number): boolean {
    if (!this.grid) return true;
    return clipAt(this.grid, x, z) > 0.4 && this.h(x, z) > 0.06 && this.mask('water', x, z) < 0.25;
  }

  /** Map position of a real place (worlds with a geo reference). */
  geo(lat: number, lon: number): [number, number] {
    if (!this.meta.geo) throw new Error(`${this.id}: geo fehlt`);
    return project(this.meta.geo, lat, lon);
  }

  // ---- building

  kit(color?: string): Kit {
    return new Kit(color);
  }

  /** Adds a finished kit as one mesh. With `ground` its y is measured from the terrain. */
  mesh(kit: Kit | BufferGeometry, at: Part & { ground?: boolean } = {}, mat: SolidOptions = {}): Mesh {
    const g = kit instanceof Kit ? kit.build() : kit;
    const m = new Mesh(g, solidMaterial(this.air, mat));
    this.pose(m, at);
    return this.put(m, (mat.opacity ?? 1) >= 1);
  }

  /** Positions any object like a kit part. */
  pose(o: Object3D, at: Part & { ground?: boolean }): void {
    const x = at.x ?? 0;
    const z = at.z ?? 0;
    o.position.set(x, (at.y ?? 0) + (at.ground ? this.h(x, z) : 0), z);
    o.rotation.set(((at.rx ?? 0) * Math.PI) / 180, ((at.ry ?? 0) * Math.PI) / 180, ((at.rz ?? 0) * Math.PI) / 180, 'YXZ');
    o.scale.setScalar(at.s ?? 1);
  }

  /** Adds any three.js object. */
  put<T extends Object3D>(o: T, cast = false): T {
    if (cast) o.traverse((c) => c.layers.enable(CAST));
    this.group.add(o);
    return o;
  }

  /** Many copies of one kit. y is measured from the ground unless `abs`. */
  instances(kit: Kit | BufferGeometry, items: { x: number; z: number; y?: number; ry?: number; s?: number; c?: string }[], mat: SolidOptions = {}, abs = false): InstancedMesh {
    const g = kit instanceof Kit ? kit.build() : kit;
    const m = new InstancedMesh(g, solidMaterial(this.air, mat), items.length);
    const tinted = items.some((i) => i.c);
    const c = new Color();
    items.forEach((it, i) => {
      V.set(it.x, (it.y ?? 0) + (abs ? 0 : this.h(it.x, it.z)), it.z);
      Q.setFromAxisAngle(UP, ((it.ry ?? 0) * Math.PI) / 180);
      S.setScalar(it.s ?? 1);
      m.setMatrixAt(i, M.compose(V, Q, S));
      if (tinted) m.setColorAt(i, c.set(it.c ?? '#ffffff'));
    });
    return this.put(m, (mat.opacity ?? 1) >= 1);
  }

  /** Plants trees, bushes, rocks. Only up close unless `far`. */
  plant(kind: FloraKind | Kit, o: PlantOptions): InstancedMesh | null {
    if (!this.near && !o.far) return null;
    const r = mulberry(hash(`${this.id}-${typeof kind === 'string' ? kind : 'kit'}-${o.seed ?? 1}`));
    const want = Math.round(o.n * (this.near ? this.quality : 0.25));
    const [s0, s1] = o.size ?? [0.5, 1];
    const big = this.near ? 1 : 2.2;
    const items: { p: [number, number, number]; s: number; a: number; c: Color }[] = [];
    const tint = (o.tint ?? ['#ffffff']).map((t) => new Color(t));
    for (let i = 0, guard = want * 40; items.length < want && i < guard; i++) {
      const x = (r() - 0.5) * 99;
      const z = (r() - 0.5) * 99;
      const p = (o.mask ? this.mask(o.mask, x, z) : 1) * (o.area ? o.area(x, z) : 1);
      if (r() > p || !this.dry(x, z)) continue;
      const h = this.h(x, z);
      if (h < (o.minH ?? 0.05) || h > (o.maxH ?? 1e9) || this.slope(x, z) > (o.maxSlope ?? 1.5)) continue;
      const k = r();
      const c = tint[Math.floor(r() * tint.length)]!.clone().multiplyScalar(0.8 + r() * 0.4);
      items.push({ p: [x, h - 0.03, z], s: (s0 + (s1 - s0) * k * k) * big, a: r() * 6.283, c });
    }
    if (!items.length) return null;
    const feel = typeof kind === 'string' ? (FLORA_FEEL[kind] ?? {}) : {};
    const geo = typeof kind === 'string' ? floraGeometry(kind) : kind.build();
    const m = new InstancedMesh(geo, solidMaterial(this.air, { sway: o.sway ?? feel.sway ?? 1, thin: feel.thin ?? 0.55, glow: feel.glow ?? 1, leaf: feel.leaf ?? 0 }), items.length);
    items.forEach((it, i) => {
      V.set(...it.p);
      Q.setFromAxisAngle(UP, it.a);
      S.set(it.s, it.s * (0.85 + ((it.a * 7) % 1) * 0.35), it.s);
      m.setMatrixAt(i, M.compose(V, Q, S));
      m.setColorAt(i, it.c);
    });
    m.userData.shared = typeof kind === 'string';
    return this.put(m, true);
  }

  /** Settlement made of small houses. */
  town(o: TownOptions): void {
    const r = mulberry(hash(`${this.id}-town-${o.x}-${o.z}-${o.seed ?? 1}`));
    const styles = Array.isArray(o.style) ? o.style : [o.style];
    const kits = styles.flatMap((s) => townKits(s));
    const n = Math.round(o.n * (this.near ? Math.max(0.6, this.quality) : 0.3));
    const size = (o.size ?? 0.8) * (this.near ? 1 : 1.5);
    const spots: { x: number; z: number; ry: number; s: number }[] = [];
    const gap = size * 1.05;
    const cells = new Set<string>();
    const free = (x: number, z: number) => {
      const cx = Math.round(x / gap);
      const cz = Math.round(z / gap);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          if (!cells.has(`${cx + i},${cz + j}`)) continue;
          if (i === 0 && j === 0) return false;
        }
      cells.add(`${cx},${cz}`);
      return true;
    };
    const a0 = ((o.ry ?? 0) * Math.PI) / 180;
    for (let i = 0, guard = n * 14; spots.length < n && i < guard; i++) {
      let x: number;
      let z: number;
      let ry: number;
      if (o.pattern === 'grid') {
        const u = (r() - 0.5) * 2 * o.r;
        const v = Math.round(((r() - 0.5) * 2 * o.r) / (size * 1.5)) * size * 1.5;
        x = o.x + u * Math.cos(a0) + v * Math.sin(a0);
        z = o.z - u * Math.sin(a0) + v * Math.cos(a0);
        ry = (o.ry ?? 0) + (r() > 0.5 ? 180 : 0);
      } else {
        const rings = o.pattern === 'rings';
        let d = Math.sqrt(r()) * o.r;
        if (rings) d = Math.round(d / (size * 1.45)) * size * 1.45;
        const a = r() * Math.PI * 2;
        x = o.x + Math.cos(a) * d;
        z = o.z + Math.sin(a) * d;
        ry = (-a * 180) / Math.PI + 90 + (rings ? 0 : (r() - 0.5) * 50 + (r() > 0.6 ? 90 : 0));
      }
      if (o.area && r() > o.area(x, z)) continue;
      if (!this.dry(x, z) || this.slope(x, z) > (o.maxSlope ?? 0.9)) continue;
      if (!free(x, z)) continue;
      spots.push({ x, z, ry, s: size * (0.8 + r() * 0.45) });
    }
    const per: (typeof spots)[] = kits.map(() => []);
    for (const s of spots) per[Math.floor(r() * kits.length)]!.push(s);
    const tint = o.tint;
    per.forEach((list, i) => {
      if (!list.length) return;
      this.instances(kits[i]!, list.map((s) => ({ ...s, y: -0.05, c: tint ? tint[Math.floor(r() * tint.length)] : undefined })), {});
    });
    if (o.lights && this.near && spots.length) {
      const k = new Kit();
      k.box(0.09, 0.12, 0.09, { c: o.lights, glow: 1, ao: 0 });
      this.instances(k, spots.filter((_, i) => i % 2 === 0).map((s) => ({ x: s.x + 0.35 * size, z: s.z + 0.3 * size, y: 0.22 * size })), { glow: 4, flicker: 0.25 });
    }
  }

  // ---- atmosphere

  /** Snow, rain, petals ... Only up close. */
  weather(o: WeatherOptions): Mesh | null {
    return this.near ? this.put(weather(this.air, o, this.quality)) : null;
  }
  clouds(o: CloudOptions = {}): Mesh | null {
    return this.near ? this.put(cloudBank(this.air, o, this.quality)) : null;
  }
  /** Smoke, steam, fire, magic. y is absolute unless `ground`. */
  plume(o: PuffOptions & { ground?: boolean }): Mesh {
    return this.put(plume(this.air, { ...o, y: (o.y ?? 0) + (o.ground ? this.h(o.x ?? 0, o.z ?? 0) : 0) }));
  }
  /** Campfire or brazier with light. */
  fire(o: { x: number; z: number; y?: number; size?: number; color?: string }): void {
    const s = o.size ?? 0.5;
    const y = this.h(o.x, o.z) + (o.y ?? 0);
    const c = o.color ?? '#ff8a2b';
    this.put(plume(this.air, { x: o.x, y, z: o.z, color: c, hot: '#ffd98a', n: 9, size: [s * 0.9, s * 0.25], height: s * 2.4, spread: s * 0.25, life: 0.9, alpha: 0.9, add: true, glow: 2.4, drift: [0.1, 0] }));
    this.glow({ x: o.x, y: y + s * 0.8, z: o.z, color: c, size: s * 5, power: 0.55, pulse: 0.2 });
  }
  glow(o: { x?: number; y?: number; z?: number; color?: string; size?: number; power?: number; pulse?: number; ground?: boolean }): Mesh {
    return this.put(glow(this.air, { ...o, y: (o.y ?? 0) + (o.ground ? this.h(o.x ?? 0, o.z ?? 0) : 0) }));
  }
  beam(o: { x: number; z: number; y?: number; color?: string; height?: number; r?: number; power?: number }): Mesh {
    return this.put(beam(this.air, { ...o, y: this.h(o.x, o.z) + (o.y ?? 0) }));
  }
  birds(o: { x?: number; y?: number; z?: number; n?: number; r?: number; size?: number; speed?: number; color?: string } = {}): Mesh | null {
    return this.near ? this.put(flock(this.air, o)) : null;
  }
  /** Waterfall or lava flow along absolute points, top first. */
  fall(path: [number, number, number][], o: { w?: number; color?: string; speed?: number; glow?: number; alpha?: number } = {}): Mesh {
    return this.put(fall(this.air, path, o));
  }
  planet(o: PlanetOptions & Part): Mesh {
    const m = planet(this.air, o);
    this.pose(m, o);
    if (o.spin !== 0) this.tick((t) => (m.rotation.y = ((o.ry ?? 0) * Math.PI) / 180 + t * (o.spin ?? 0.03)));
    return this.put(m);
  }

  // ---- movement

  /** Called every frame with seconds since start. */
  tick(fn: Tick): void {
    this.ticks.push(fn);
  }

  /**
   * Moves an object along points at `speed` units per second and turns it into the direction of travel
   * (its front is +z). y of the points is absolute, or relative to the ground with `ground`.
   */
  travel(o: Object3D, path: [number, number, number][], opt: { speed?: number; ground?: boolean; loop?: boolean; bob?: number; bank?: number; offset?: number } = {}): void {
    const loop = opt.loop ?? true;
    const n = path.length;
    const pt = (i: number) => path[loop ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))]!;
    const segs = loop ? n : n - 1;
    const at = (u: number, out: Vector3) => {
      const i = Math.floor(u);
      const t = u - i;
      const [a, b, c, d] = [pt(i - 1), pt(i), pt(i + 1), pt(i + 2)];
      const f = (q: 0 | 1 | 2) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.set(f(0), f(1), f(2));
      if (opt.ground) out.y += Math.max(0, this.h(out.x, out.z));
      return out;
    };
    // arc length table keeps the speed constant
    const N = segs * 24;
    const len = new Float32Array(N + 1);
    const p = new Vector3();
    const q = new Vector3();
    at(0, p);
    for (let i = 1; i <= N; i++) {
      at((i / N) * segs, q);
      len[i] = len[i - 1]! + q.distanceTo(p);
      p.copy(q);
    }
    const total = len[N]!;
    const speed = opt.speed ?? 1;
    const a = new Vector3();
    const b = new Vector3();
    let last = 0;
    this.tick((t) => {
      let s = t * speed + (opt.offset ?? 0) * total;
      s = loop ? ((s % total) + total) % total : Math.min(total, s);
      let i = last;
      if (len[i]! > s) i = 0;
      while (i < N - 1 && len[i + 1]! < s) i++;
      last = i;
      const u = ((i + (s - len[i]!) / Math.max(1e-6, len[i + 1]! - len[i]!)) / N) * segs;
      at(u, a);
      at(u + 0.06, b);
      const turn = Math.atan2(b.x - a.x, b.z - a.z);
      const before = o.rotation.y;
      o.position.copy(a);
      if (opt.bob) o.position.y += Math.sin(t * 1.4 + (opt.offset ?? 0) * 9) * opt.bob;
      o.rotation.order = 'YXZ';
      o.rotation.y = turn;
      o.rotation.x = -Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * 0.8;
      if (opt.bank) {
        let d = turn - before;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        o.rotation.z += (-d * 40 * opt.bank - o.rotation.z) * 0.05;
      }
    });
  }

  // ---- further terrain blocks

  /** Places another baked block and returns a context whose coordinates are local to it. */
  block(name: string, at: Part & { ground?: boolean } = {}, air = this.air): WorldCtx {
    const b = this.blocks.get(name);
    const g = new Group();
    this.pose(g, at);
    this.group.add(g);
    if (b) {
      const t = b.make(air);
      t.group.traverse((c) => c.layers.enable(CAST));
      g.add(t.group);
    }
    this.blockGroups.set(name, { group: g, grid: b?.grid ?? null });
    return new WorldCtx(this.id, this.near, g, air, b?.grid ?? null, this.quality, this.meta, this.ticks, this.blocks, this.blockGroups);
  }
}

export type SceneBuilder = (ctx: WorldCtx) => void;

export function disposeTree(o: Object3D): void {
  o.traverse((c) => {
    const m = c as Mesh;
    if (m.geometry && !m.userData.shared) m.geometry.dispose();
    const mat = m.material as Material | Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
    if ((c as InstancedMesh).isInstancedMesh) (c as InstancedMesh).dispose();
  });
}
