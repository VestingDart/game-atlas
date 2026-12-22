import { ACESFilmicToneMapping, Color, Group, NoToneMapping, Scene, Texture, Vector2, Vector3, Vector4, WebGLRenderer, type Mesh } from 'three';
import { applyAir, cloneAir, createAir, mixAir, resolveMood, shared, type AirState, type AirUniforms } from './air';
import { CameraRig, type View } from './camera';
import { ChartInk, type ChartText, type Sheet } from './chart';
import { unproject } from './geo';
import { noiseTexture } from './noise';
import { Post } from './post';
import { Sea } from './sea';
import { SunShadow } from './shadow';
import { Sky } from './sky';
import { clipAt, heightAt, imageTexture, loadFar, loadTerrain, Terrain, type Grid } from './terrain';
import { disposeTree, WorldCtx, type Place, type SceneBuilder, type Tick, type WorldMeta } from './world';

export interface Spot {
  /** position on the overview map */
  x: number;
  z: number;
  /** size on the overview map, 1 = 100 units wide */
  s: number;
  ry?: number;
}

export interface WorldEntry {
  meta: WorldMeta;
  spot: Spot;
  scene: () => Promise<{ default: SceneBuilder }>;
}

export type Quality = 'low' | 'mid' | 'high';

export interface ScreenPoint {
  x: number;
  y: number;
  ok: boolean;
}

export interface IslandFrame {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** where the name of the world belongs */
  name: ScreenPoint;
  /** pixels per map unit */
  scale: number;
}

/** Compass bearing (0 = north, 90 = east) and distance between two points of the overview. */
export function course(x0: number, z0: number, x1: number, z1: number): { bearing: number; dist: number } {
  const b = (Math.atan2(x1 - x0, z0 - z1) * 180) / Math.PI;
  return { bearing: (b + 360) % 360, dist: Math.hypot(x1 - x0, z1 - z0) };
}

const TMP = new Vector3();
/** seconds the opening takes */
const INTRO = 5.6;
const TMP2 = new Vector3();
const TMP3 = new Vector3();

/** Night lighting of the overview map: cool light from the north-west, as in relief drawing. */
const MAP_AIR = resolveMood({
  name: 'Karte',
  sun: { from: 318, height: 42, color: '#fff0dc', power: 2.15 },
  sky: '#7f93a6',
  ground: '#2b2622',
  ambient: 0.62,
  haze: '#070b0d',
  hazeDensity: 0,
  dome: { top: '#05080a', bottom: '#05080a', sunSize: 0 },
  exposure: 1,
  bloom: 0.9,
});

interface Bake {
  far: Map<string, { grid: Grid; img: ImageBitmap }>;
  near: Map<string, { grid: Grid; color: ImageBitmap; relief: ImageBitmap }> | null;
}

/** One world on the map with its two levels of detail. */
export class World {
  readonly root = new Group();
  readonly air: AirUniforms = createAir();
  readonly mapAir: AirState;
  readonly moods: AirState[];
  private bake: Bake = { far: new Map(), near: null };
  far: Group | null = null;
  near: Group | null = null;
  /** land area in units of the world, all blocks together */
  bounds = { x0: -40, z0: -40, x1: 40, z1: 40 };
  farTicks: Tick[] = [];
  nearTicks: Tick[] = [];
  nearBlocks = new Map<string, { group: Group; grid: Grid | null }>();
  builder: SceneBuilder | null = null;
  /** 0 = only charted as a drawing, 1 = fully coloured */
  known = 1;
  knownNow = 1;
  /** how steeply the charted sea floor drops around it, grows with the hours played */
  steep = 1.75;
  rise = 1;
  /** current stretch of the models while they pop up */
  popped = 1;
  height = 10;
  loading: Promise<void> | null = null;

  constructor(readonly entry: WorldEntry) {
    const { spot, meta } = entry;
    this.root.position.set(spot.x, 0, spot.z);
    this.root.rotation.y = ((spot.ry ?? 0) * Math.PI) / 180;
    this.root.scale.setScalar(spot.s);
    this.root.name = meta.id;
    this.moods = meta.moods.map(resolveMood);
    // on the overview every world keeps a hint of its own light
    const own = this.moods[0]!;
    const m = cloneAir(MAP_AIR);
    const tint = own.sun.clone();
    const l = Math.max(tint.r, tint.g, tint.b, 1e-3);
    tint.multiplyScalar(1 / l);
    const base = Math.max(m.sun.r, m.sun.g, m.sun.b);
    m.sun.lerp(tint.multiplyScalar(base), 0.55);
    const sk = own.sky.clone();
    const l2 = Math.max(sk.r, sk.g, sk.b, 1e-3);
    m.sky.lerp(sk.multiplyScalar(Math.max(m.sky.r, m.sky.g, m.sky.b) / l2), 0.45);
    this.mapAir = m;
    applyAir(this.air, m);
  }

  get id(): string {
    return this.entry.meta.id;
  }

  private get blocks(): string[] {
    return this.entry.meta.blocks ?? ['main'];
  }

  private look() {
    return this.entry.meta.terrain ?? { strata: ['#3b322b', '#52453a', '#6a5a49', '#463c34'], rim: '#3a3324' };
  }

  async loadFar(): Promise<void> {
    const [mod] = await Promise.all([
      this.entry.scene(),
      ...this.blocks.map(async (b) => {
        const f = await loadFar(this.id, b);
        this.bake.far.set(b, { grid: f.grid, img: f.color });
      }),
    ]);
    this.builder = mod.default;
  }

  buildFar(quality: number): void {
    const blocks = new Map<string, { group: Group; grid: Grid | null }>();
    this.far = this.assemble(false, quality, this.farTicks, blocks);
    this.root.add(this.far);
    this.measure(blocks);
    const g = this.bake.far.get('main');
    if (g) this.height = g.grid.max;
  }

  private measure(blocks: Map<string, { group: Group; grid: Grid | null }>): void {
    const b = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
    this.root.updateMatrixWorld(true);
    const v = new Vector3();
    for (const { group, grid } of blocks.values()) {
      if (!grid) continue;
      let x0 = 1e9;
      let z0 = 1e9;
      let x1 = -1e9;
      let z1 = -1e9;
      for (let j = 0; j < grid.g; j++)
        for (let i = 0; i < grid.g; i++) {
          const k = j * grid.g + i;
          if (grid.s[k]! <= 0 || (!grid.cut && grid.h[k]! <= 0)) continue;
          x0 = Math.min(x0, i);
          x1 = Math.max(x1, i);
          z0 = Math.min(z0, j);
          z1 = Math.max(z1, j);
        }
      if (x1 < x0) continue;
      const u = (n: number) => (n / (grid.g - 1)) * 100 - 50;
      for (const x of [u(x0), u(x1)])
        for (const z of [u(z0), u(z1)]) {
          this.root.worldToLocal(group.localToWorld(v.set(x, 0, z)));
          b.x0 = Math.min(b.x0, v.x);
          b.x1 = Math.max(b.x1, v.x);
          b.z0 = Math.min(b.z0, v.z);
          b.z1 = Math.max(b.z1, v.z);
        }
    }
    const f = this.entry.meta.frame;
    if (f) this.bounds = { x0: f[0], z0: f[1], x1: f[2], z1: f[3] };
    else if (b.x1 > b.x0) this.bounds = b;
  }

  private assemble(near: boolean, quality: number, ticks: Tick[], groups: Map<string, { group: Group; grid: Grid | null }>): Group {
    const g = new Group();
    const look = this.look();
    const map = new Map<string, { grid: Grid; make: (air: AirUniforms) => Terrain }>();
    for (const b of this.blocks) {
      if (near) {
        const n = this.bake.near!.get(b)!;
        map.set(b, { grid: n.grid, make: (air) => new Terrain(n.grid, air, imageTexture(n.color, 'color'), imageTexture(n.relief, 'relief'), look) });
      } else {
        const f = this.bake.far.get(b)!;
        map.set(b, { grid: f.grid, make: (air) => new Terrain(f.grid, air, imageTexture(f.img, 'color', 4), null, look) });
      }
    }
    const main = map.get('main');
    if (main) {
      const t = main.make(this.air);
      t.group.traverse((c) => c.layers.enable(1));
      g.add(t.group);
      groups.set('main', { group: g, grid: main.grid });
    }
    const ctx = new WorldCtx(this.id, near, g, this.air, main?.grid ?? null, quality, this.entry.meta, ticks, map, groups);
    this.builder?.(ctx);
    return g;
  }

  /** Loads and builds the detailed version. Safe to call repeatedly. */
  ensureNear(quality: number): Promise<void> {
    if (this.near) return Promise.resolve();
    this.loading ??= (async () => {
      const near = new Map<string, { grid: Grid; color: ImageBitmap; relief: ImageBitmap }>();
      await Promise.all(this.blocks.map(async (b) => near.set(b, await loadTerrain(this.id, b))));
      this.bake.near = near;
      this.nearTicks = [];
      this.nearBlocks = new Map();
      const g = this.assemble(true, quality, this.nearTicks, this.nearBlocks);
      g.visible = false;
      this.root.add(g);
      this.near = g;
      this.popped = 1;
      this.loading = null;
    })();
    return this.loading;
  }

  dropNear(): void {
    if (!this.near) return;
    this.root.remove(this.near);
    disposeTree(this.near);
    this.near.traverse((c) => {
      const u = ((c as Mesh).material as { uniforms?: Record<string, { value: unknown }> } | undefined)?.uniforms;
      for (const k of ['uColor', 'uRelief']) (u?.[k]?.value as Texture | undefined)?.dispose?.();
    });
    this.near = null;
    this.nearTicks = [];
    this.bake.near = null;
  }

  grid(name = 'main'): Grid | null {
    return this.bake.near?.get(name)?.grid ?? this.bake.far.get(name)?.grid ?? null;
  }

  /** Overview position of a place, including lift above the ground. */
  locate(p: Place, out: Vector3): Vector3 {
    const name = p.patch ?? 'main';
    const blk = this.nearBlocks.get(name);
    const grid = this.grid(name);
    let y = p.y ?? 0;
    if (grid) {
      const g = grid;
      const f = (v: number) => Math.min(g.g - 1.001, Math.max(0, ((v + 50) / 100) * (g.g - 1)));
      const i = (f(p.z) | 0) * g.g + (f(p.x) | 0);
      y += Math.max(0, g.h[i] ?? 0);
    }
    out.set(p.x, y, p.z);
    (blk?.group ?? this.root).localToWorld(out);
    return out;
  }
}

export type AtlasEvent = { type: 'open'; id: string } | { type: 'close' } | { type: 'arrive'; id: string } | { type: 'hover'; id: string | null } | { type: 'progress'; value: number } | { type: 'ready' } | { type: 'touch' };

/** The whole 3D side of the atlas. The interface talks to it through a handful of methods. */
export class Atlas {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly rig: CameraRig;
  readonly worlds = new Map<string, World>();
  readonly sea: Sea;
  readonly sky: Sky;
  private seaAir = createAir();
  private shadow: SunShadow;
  private post: Post;
  private raf = 0;
  private last = 0;
  time = 0;
  private listeners = new Set<(e: AtlasEvent) => void>();

  /** the world the player is in or on the way to */
  active: World | null = null;
  /** the world whose light and surroundings are in force; lags behind while travelling */
  private host: World | null = null;
  /** decides what a tap on the overview does; without it the world opens */
  onTap: ((id: string | null) => void) | null = null;
  /** 0 = overview, 1 = inside a world */
  mix = 0;
  private mixGoal = 0;
  private moodFrom: AirState;
  private moodTo: AirState;
  private moodT = 1;
  private moodNow: AirState;
  private airNow: AirState = cloneAir(MAP_AIR);
  moodIndex = 0;
  hovered: World | null = null;
  private hoverK = 0;
  private frames: ((dt: number) => void)[] = [];
  private frameNo = 0;
  private sized = { w: 0, h: 0, dpr: 0 };
  private times: number[] = [];
  private good = 0;
  /** quiet seconds before the resolution may rise again, longer after every attempt that failed */
  private patience = 5;
  private raised = false;
  autoQuality = true;
  private intro = 1;
  private introOrder = new Map<string, number>();
  /** where the drawing of the chart begins: its compass rose */
  private readonly origin = new Vector2();
  paused = false;
  private lastView: View | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    public quality: Quality = 'high',
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.toneMapping = NoToneMapping;
    void ACESFilmicToneMapping;
    this.renderer.autoClear = false;
    this.renderer.setClearColor(new Color('#04070a'), 1);
    this.renderer.info.autoReset = true;
    shared.uNoise.value = noiseTexture();
    this.shadow = new SunShadow(quality === 'high' ? 3072 : 2048);
    this.post = new Post(this.renderer, quality === 'low' ? 0 : 4);
    this.post.rich = quality !== 'low';
    this.sea = new Sea(this.seaAir, quality === 'high' ? 14 : 8);
    this.sky = new Sky(this.seaAir);
    this.scene.add(this.sky.mesh, this.sea.mesh);
    this.rig = new CameraRig(canvas);
    this.rig.autoPitch = pitchFor;
    this.moodFrom = this.moodTo = this.moodNow = cloneAir(MAP_AIR);
    this.rig.onTap = (x, y) => this.tap(x, y);
    this.rig.onHover = (x, y) => this.hover(x, y);
    this.rig.onTouch = () => this.emit({ type: 'touch' });
    this.rig.onZoomPastLimit = (d) => {
      if (d === 'out' && this.active) this.close();
      if (d === 'in' && !this.active) {
        const w = this.nearest(this.rig.view.x, this.rig.view.z, 80);
        if (w) this.open(w.id);
      }
    };
    applyAir(this.seaAir, MAP_AIR);
  }

  on(fn: (e: AtlasEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  private emit(e: AtlasEvent): void {
    for (const f of this.listeners) f(e);
  }

  /** Runs once per frame after the camera moved; used to place labels. */
  onFrame(fn: (dt: number) => void): () => void {
    this.frames.push(fn);
    return () => {
      this.frames = this.frames.filter((f) => f !== fn);
    };
  }

  get density(): number {
    return this.quality === 'high' ? 1 : this.quality === 'mid' ? 0.6 : 0.35;
  }

  async load(entries: WorldEntry[]): Promise<void> {
    let done = 0;
    const jobs = entries.map(async (e) => {
      const w = new World(e);
      try {
        await w.loadFar();
        this.worlds.set(e.meta.id, w);
      } catch (err) {
        console.error(`Welt ${e.meta.id} konnte nicht geladen werden`, err);
      }
      done++;
      this.emit({ type: 'progress', value: done / entries.length });
    });
    await Promise.all(jobs);
    for (const w of this.worlds.values()) {
      try {
        w.buildFar(this.density);
      } catch (err) {
        console.error(`Welt ${w.id}: Szene fehlerhaft`, err);
      }
      this.scene.add(w.root);
      w.root.updateMatrixWorld(true);
    }
    this.charted();
    this.emit({ type: 'ready' });
  }

  /** Bathymetry of the overview: distance to the nearest coast. */
  private charted(): void {
    if (!this.worlds.size) return;
    let a = 1e9;
    let b = 1e9;
    let c = -1e9;
    let d = -1e9;
    for (const w of this.worlds.values()) {
      const r = 50 * w.entry.spot.s + 110;
      a = Math.min(a, w.entry.spot.x - r);
      b = Math.min(b, w.entry.spot.z - r);
      c = Math.max(c, w.entry.spot.x + r);
      d = Math.max(d, w.entry.spot.z + r);
    }
    const sheet = this.sea.mesh.material.uniforms.uSheet!.value as Vector4;
    if (sheet.x > -9000) {
      a = Math.min(a, sheet.x);
      b = Math.min(b, sheet.y);
      c = Math.max(c, sheet.z);
      d = Math.max(d, sheet.w);
    }
    const W = 1024;
    const H = Math.max(64, Math.round((W * (d - b)) / (c - a)));
    const cell = (c - a) / W;
    const land = new Uint8Array(W * H);
    for (const w of this.worlds.values()) {
      const g = w.grid();
      const wet = w.entry.meta.surround === 'sea' || w.entry.meta.surround === 'chart';
      const s = w.entry.spot;
      const cos = Math.cos(((s.ry ?? 0) * Math.PI) / 180);
      const sin = Math.sin(((s.ry ?? 0) * Math.PI) / 180);
      const r = 71 * s.s;
      for (let y = Math.max(0, Math.floor((s.z - r - b) / cell)); y < Math.min(H, (s.z + r - b) / cell); y++)
        for (let x = Math.max(0, Math.floor((s.x - r - a) / cell)); x < Math.min(W, (s.x + r - a) / cell); x++) {
          const dx = (a + (x + 0.5) * cell - s.x) / s.s;
          const dz = (b + (y + 0.5) * cell - s.z) / s.s;
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;
          if (g) {
            if (Math.abs(lx) > 50 || Math.abs(lz) > 50) continue;
            const i = Math.round(((lz + 50) / 100) * (g.g - 1)) * g.g + Math.round(((lx + 50) / 100) * (g.g - 1));
            if (g.s[i]! > 0 && (g.h[i]! > 0 || (g.cut && !wet))) land[y * W + x] = 1;
          } else if (lx * lx + lz * lz < 32 * 32) land[y * W + x] = 1;
        }
    }
    const dist = distanceField(land, W, H);
    this.chart = { dist, W, H, cell, a, b, rect: new Vector4((a + c) / 2, (b + d) / 2, c - a, d - b) };
    this.sound();
    this.rig.limits.box = this.box();
  }

  /** Distance from which the whole sheet with its border fits into the window. */
  farthest(): number {
    const s = this.sea.mesh.material.uniforms.uSheet!.value as Vector4;
    if (s.x < -9000) return 1300;
    const t = Math.tan((this.rig.cam.fov * Math.PI) / 360) * 2;
    const h = (s.w - s.y + 130) * Math.sin((pitchFor(1700) * Math.PI) / 180);
    return Math.min(2100, Math.max(h * 1.06, (s.z - s.x + 130) / this.rig.cam.aspect) / t + 60);
  }

  private box(): [number, number, number, number] {
    const r = this.chart!.rect;
    return [r.x - r.z / 2 + 90, r.y - r.w / 2 + 90, r.x + r.z / 2 - 90, r.y + r.w / 2 - 90];
  }

  private ink: ChartInk | null = null;

  /** Prints names, frame and compass rose onto the water. The fonts have to be loaded by then. */
  print(sheet: Sheet, texts: ChartText[], rose: { x: number; z: number; r: number }, fonts: { letters: string; numbers: string }): void {
    this.ink = new ChartInk(sheet, texts, rose, { aniso: Math.min(8, this.renderer.capabilities.getMaxAnisotropy()), ...fonts });
    this.scene.add(this.ink.mesh);
    this.origin.set(rose.x, rose.z);
    (this.sea.mesh.material.uniforms.uFrom!.value as Vector2).copy(this.origin);
    (this.ink.mesh.material.uniforms.uFrom!.value as Vector2).copy(this.origin);
    (this.sea.mesh.material.uniforms.uSheet!.value as Vector4).set(sheet.x, sheet.z, sheet.x + sheet.w, sheet.z + sheet.h);
    this.charted();
    if (!this.active) this.rig.limits.max = this.farthest();
  }

  private chart: { dist: Float32Array; W: number; H: number; cell: number; a: number; b: number; rect: Vector4 } | null = null;

  /**
   * Takes soundings: the sea floor drops faster around worlds with more hours, so their depth lines crowd together.
   * Between two worlds the steepness blends over by distance.
   */
  private sound(): void {
    const c = this.chart;
    if (!c) return;
    const step = 8;
    const w = Math.ceil(c.W / step) + 1;
    const h = Math.ceil(c.H / step) + 1;
    const k = new Float32Array(w * h);
    const list = [...this.worlds.values()];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const px = c.a + x * step * c.cell;
        const pz = c.b + y * step * c.cell;
        let sum = 0;
        let weight = 0;
        for (const l of list) {
          const s = l.entry.spot;
          const d = Math.max(4, Math.max(Math.abs(px - s.x), Math.abs(pz - s.z)) - 42 * s.s);
          const q = 1 / (d * d * d);
          sum += l.steep * q;
          weight += q;
        }
        k[y * w + x] = weight ? sum / weight : 1;
      }
    const out = new Float32Array(c.W * c.H * 2);
    for (let y = 0; y < c.H; y++) {
      const v = y / step;
      const y0 = v | 0;
      const fy = v - y0;
      for (let x = 0; x < c.W; x++) {
        const u = x / step;
        const x0 = u | 0;
        const fx = u - x0;
        const i = y0 * w + x0;
        const q = (k[i]! * (1 - fx) + k[i + 1]! * fx) * (1 - fy) + (k[i + w]! * (1 - fx) + k[i + w + 1]! * fx) * fy;
        const o = (y * c.W + x) * 2;
        out[o] = Math.min(400, c.dist[y * c.W + x]! * c.cell);
        out[o + 1] = q;
      }
    }
    this.sea.setBathymetry(out, c.W, c.H, c.rect);
  }

  /** Hours per world; without data every sea floor drops alike. */
  setHours(hours: Record<string, number> | null): void {
    for (const w of this.worlds.values()) {
      const h = hours ? (hours[w.id] ?? 0) : null;
      w.steep = h === null ? 1.75 : h <= 0 ? 0.5 : 0.75 + 1.65 * Math.min(1, Math.log(1 + h) / Math.log(1 + 400));
    }
    this.sound();
  }

  // ------------------------------------------------------------- navigation

  nearest(x: number, z: number, within = 70): World | null {
    let best: World | null = null;
    let bd = 1e9;
    for (const w of this.worlds.values()) {
      const d = Math.hypot(w.entry.spot.x - x, w.entry.spot.z - z) / w.entry.spot.s;
      if (d < bd && d < within) {
        bd = d;
        best = w;
      }
    }
    return best;
  }

  private pick(x: number, y: number): World | null {
    const lo = this.rig.ground(x, y, 0);
    if (!lo) return null;
    const hi = this.rig.ground(x, y, 9) ?? lo;
    return this.nearest(hi.x, hi.z, 46) ?? this.nearest(lo.x, lo.z, 46);
  }

  private tap(x: number, y: number): void {
    if (this.active) return;
    const w = this.pick(x, y);
    if (this.onTap) this.onTap(w?.id ?? null);
    else if (w) this.open(w.id);
  }

  private hover(x: number, y: number): void {
    if (this.active) return this.setHover(null);
    this.setHover(this.pick(x, y));
  }

  setHover(w: World | null): void {
    if (w === this.hovered) return;
    this.hovered = w;
    this.canvas.style.cursor = w ? 'pointer' : '';
    this.emit({ type: 'hover', id: w?.id ?? null });
  }

  worldView(w: World): View {
    const v = w.entry.meta.view;
    const s = w.entry.spot.s;
    const p = w.root.localToWorld(new Vector3(v.x ?? 0, v.y ?? 3, v.z ?? 0));
    return { x: p.x, y: p.y, z: p.z, dist: v.dist * s, yaw: v.yaw + -(w.entry.spot.ry ?? 0), pitch: v.pitch };
  }

  /** Flies into a world. */
  open(id: string, o: { place?: Place; instant?: boolean } = {}): void {
    const w = this.worlds.get(id);
    if (!w) return;
    const same = this.active === w;
    if (!this.active) this.lastView = { ...this.rig.goal };
    this.setHover(null);
    this.active = w;
    if (!same) {
      void w.ensureNear(this.density).then(() => {
        if (this.active !== w || !w.near) return;
        if (this.host === w) this.surround(w);
        w.rise = o.instant ? 1 : 0;
      });
      if (!this.host || o.instant || this.mix < 0.06) this.takeOver(w);
      this.emit({ type: 'open', id });
    }
    // from one world straight into another: the first one fades back into the chart before the next takes over
    this.mixGoal = this.host === w ? 1 : 0;
    this.rig.mode = 'orbit';
    this.rig.floor = this.ground;
    this.rig.autoPitch = null;
    this.rig.drift = 1.1;
    const s = w.entry.spot;
    this.rig.limits = { min: 13 * s.s, max: 235 * s.s, pitchMin: 7, pitchMax: 86, box: [s.x - 52 * s.s, s.z - 52 * s.s, s.x + 52 * s.s, s.z + 52 * s.s] };
    const to = o.place ? this.placeView(w, o.place) : this.worldView(w);
    if (o.instant) {
      this.rig.jump(to);
      this.mix = 1;
      this.emit({ type: 'arrive', id });
    } else this.rig.fly(to, { done: () => this.emit({ type: 'arrive', id }) });
  }

  private surround(w: World): void {
    const s = w.entry.spot;
    this.sea.setWorld(w.entry.meta.surround, s.x, s.z, w.grid(), s.s);
  }

  private takeOver(w: World | null): void {
    const old = this.host;
    this.host = w;
    if (old && old !== w && old !== this.active) {
      if (old.near) old.near.visible = false;
      if (old.far) old.far.visible = true;
      setTimeout(() => {
        if (this.active !== old && this.host !== old) old.dropNear();
      }, 400);
    }
    if (!w) return;
    this.moodIndex = 0;
    this.moodFrom = this.moodTo = w.moods[0]!;
    this.moodNow = cloneAir(this.moodTo);
    this.moodT = 1;
    this.surround(w);
  }

  placeView(w: World, p: Place): View {
    const v = w.locate(p, new Vector3());
    const base = w.entry.meta.view;
    const at = {
      x: v.x,
      y: v.y + 0.6,
      z: v.z,
      dist: (p.view?.dist ?? 20) * w.entry.spot.s,
      yaw: (p.view?.yaw ?? base.yaw + 18) - (w.entry.spot.ry ?? 0),
      pitch: p.view?.pitch ?? 27,
    };
    return this.active === w ? this.unblock(at) : at;
  }

  goPlace(p: Place): void {
    if (this.active) this.rig.fly(this.placeView(this.active, p));
  }

  /** Ground of the open world at an overview position, sea level outside of it. */
  private ground = (x: number, z: number): number => {
    const w = this.active;
    const g = w?.grid();
    if (!w || !g) return -1e3;
    const p = w.root.worldToLocal(TMP.set(x, 0, z));
    if (Math.abs(p.x) > 50 || Math.abs(p.z) > 50 || clipAt(g, p.x, p.z) < 0) return 0;
    return Math.max(0, heightAt(g, p.x, p.z)) * w.entry.spot.s;
  };

  /** Turns and tilts a view until no mountain stands in between. */
  private unblock(v: View): View {
    const hidden = (yaw: number, pitch: number) => {
      const a = (yaw * Math.PI) / 180;
      const p = (pitch * Math.PI) / 180;
      let n = 0;
      // the direct line, and one to either side so that no slope fills half the picture
      for (const [side, weight] of [[0, 1], [0.2, 0.3], [-0.2, 0.3]] as const)
        for (let i = 3; i <= 30; i++) {
          const d = (v.dist * i) / 30;
          const o = side * v.dist * (1 - i / 34);
          const y = v.y + Math.sin(p) * d;
          const x = v.x - Math.sin(a) * Math.cos(p) * d + Math.cos(a) * o;
          const z = v.z + Math.cos(a) * Math.cos(p) * d + Math.sin(a) * o;
          if (this.ground(x, z) + 0.25 > y) n += weight;
        }
      return n;
    };
    let best = v;
    let cost = 1e9;
    for (const dp of [0, 5, 10, 16, 23, 31])
      for (const dy of [0, 14, -14, 28, -28, 45, -45, 70, -70, 100, -100]) {
        const pitch = Math.min(80, v.pitch + dp);
        const c = hidden(v.yaw + dy, pitch) * 60 + dp * 1.5 + Math.abs(dy) * 0.55;
        if (c < cost) {
          cost = c;
          best = { ...v, yaw: v.yaw + dy, pitch };
        }
      }
    return best;
  }

  /** Back to the opening view of the current world. */
  reset(): void {
    if (this.active) this.rig.fly(this.worldView(this.active));
  }

  close(): void {
    const w = this.active;
    if (!w) return;
    this.active = null;
    this.mixGoal = 0;
    this.rig.floor = null;
    this.rig.mode = 'map';
    this.rig.drift = 0;
    this.rig.limits = { ...this.rig.limits, min: 95, max: this.farthest(), pitchMin: 24, pitchMax: 84 };
    if (this.chart) this.rig.limits.box = this.box();
    const s = w.entry.spot;
    const d = Math.min(620, Math.max(300, this.lastView?.dist ?? 380));
    this.rig.fly({ x: s.x, y: 0, z: s.z + 20, dist: d, yaw: 0, pitch: pitchFor(d) }, { done: () => (this.rig.autoPitch = pitchFor) });
    this.emit({ type: 'close' });
  }

  /** Moves the overview to a world without opening it. */
  show(id: string, dist = 260): void {
    const w = this.worlds.get(id);
    if (!w || this.active) return;
    this.rig.fly({ x: w.entry.spot.x, y: 0, z: w.entry.spot.z + 12, dist, yaw: 0, pitch: pitchFor(dist) }, { done: () => (this.rig.autoPitch = pitchFor) });
    this.setHover(w);
  }

  setMood(i: number): void {
    if (!this.active || this.host !== this.active) return;
    this.moodFrom = cloneAir(this.moodNow);
    this.moodTo = this.active.moods[i] ?? this.active.moods[0]!;
    this.moodT = 0;
    this.moodIndex = i;
  }

  /** Compass direction the camera looks in, 0 to 360. */
  get heading(): number {
    return ((this.rig.view.yaw % 360) + 360) % 360;
  }

  /** Overview position on the screen in CSS pixels; `ok` is false behind the camera. */
  toScreen(v: Vector3, out: ScreenPoint = { x: 0, y: 0, ok: false }): ScreenPoint {
    const p = TMP2.copy(v).project(this.rig.cam);
    out.ok = p.z < 1 && p.z > -1;
    out.x = (p.x * 0.5 + 0.5) * this.sized.w;
    out.y = (0.5 - p.y * 0.5) * this.sized.h;
    return out;
  }

  /** Point of the overview under a spot of the window, null above the horizon. */
  mapAt(px: number, py: number): { x: number; z: number } | null {
    const cam = this.rig.cam;
    const d = TMP2.set((px / this.sized.w) * 2 - 1, 1 - (py / this.sized.h) * 2, 0.5).unproject(cam).sub(cam.position);
    if (d.y >= -1e-5) return null;
    const t = -cam.position.y / d.y;
    return { x: cam.position.x + d.x * t, z: cam.position.z + d.z * t };
  }

  /**
   * Where the lines of the search grid meet the edges of the window: x of the column lines on the row of pixels `top`,
   * y of the row lines. Line i is the left (upper) edge of column (row) i, one more line closes the sheet.
   */
  gridOnEdge(sheet: Sheet, top = 0): { columns: number[]; rows: number[] } {
    const at = this.mapAt(this.sized.w / 2, top) ?? { x: 0, z: sheet.z };
    const q: ScreenPoint = { x: 0, y: 0, ok: false };
    const columns: number[] = [];
    const rows: number[] = [];
    for (let x = sheet.x; x <= sheet.x + sheet.w + 1; x += sheet.cell) columns.push(this.toScreen(TMP3.set(x, 0, at.z), q).x);
    for (let z = sheet.z; z <= sheet.z + sheet.h + 1; z += sheet.cell) rows.push(this.toScreen(TMP3.set(this.rig.view.x, 0, z), q).y);
    return { columns, rows };
  }

  /** Box of an island on the screen, and the point on the water south of it where its name belongs. */
  frameOf(id: string, out: IslandFrame = { x0: 0, y0: 0, x1: 0, y1: 0, name: { x: 0, y: 0, ok: false }, scale: 1 }): IslandFrame | null {
    const w = this.worlds.get(id);
    if (!w) return null;
    const b = w.bounds;
    out.x0 = out.y0 = 1e9;
    out.x1 = out.y1 = -1e9;
    const q: ScreenPoint = { x: 0, y: 0, ok: false };
    for (const x of [b.x0, b.x1])
      for (const z of [b.z0, b.z1]) {
        this.toScreen(w.root.localToWorld(TMP3.set(x, z === b.z0 ? w.height * 0.5 : 0, z)), q);
        if (!q.ok) return null;
        out.x0 = Math.min(out.x0, q.x);
        out.x1 = Math.max(out.x1, q.x);
        out.y0 = Math.min(out.y0, q.y);
        out.y1 = Math.max(out.y1, q.y);
      }
    this.toScreen(w.root.localToWorld(TMP3.set((b.x0 + b.x1) / 2, 0, b.z1 + 4)), out.name);
    // how many pixels one unit of the map takes up there
    out.scale = (out.x1 - out.x0) / Math.max(1, (b.x1 - b.x0) * w.entry.spot.s);
    return out;
  }

  /** The nearest other worlds with the direction one has to sail. */
  neighbours(id: string, n = 4): { id: string; bearing: number; dist: number }[] {
    const a = this.worlds.get(id)?.entry.spot;
    if (!a) return [];
    return [...this.worlds.values()]
      .filter((w) => w.id !== id)
      .map((w) => ({ id: w.id, ...course(a.x, a.z, w.entry.spot.x, w.entry.spot.z) }))
      .sort((p, q) => p.dist - q.dist)
      .slice(0, n);
  }

  /** Direction and distance from the middle of the view to every world on the overview. */
  bearings(): { id: string; bearing: number; dist: number }[] {
    const v = this.rig.view;
    return [...this.worlds.values()].map((w) => ({ id: w.id, ...course(v.x, v.z, w.entry.spot.x, w.entry.spot.z) }));
  }

  /** Real coordinates under the centre of the view, where the world has any. */
  centreGeo(): [number, number] | null {
    const g = this.active?.entry.meta.geo;
    if (!g || !this.active) return null;
    const p = this.active.root.worldToLocal(new Vector3(this.rig.view.x, 0, this.rig.view.z));
    return unproject(g, p.x, p.z);
  }

  /** Share of each world that is coloured in; everything else stays a drawing. */
  setKnown(known: Record<string, number> | null): void {
    for (const w of this.worlds.values()) w.known = known ? (known[w.id] ?? 0) : 1;
  }

  // ------------------------------------------------------------- opening

  /** Draws the chart, then lifts the worlds out of it one after the other. */
  playIntro(): void {
    this.intro = 0;
    const away = (w: { entry: WorldEntry }) => Math.hypot(w.entry.spot.x - this.origin.x, w.entry.spot.z - this.origin.y);
    const list = [...this.worlds.values()].sort((a, b) => away(a) - away(b));
    list.forEach((w, i) => {
      this.introOrder.set(w.id, i / Math.max(1, list.length));
      w.rise = 0;
      w.knownNow = 0;
    });
  }

  // ------------------------------------------------------------- loop

  start(): void {
    cancelAnimationFrame(this.raf);
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (this.paused || document.hidden) return;
      this.adapt(dt);
      this.step(dt);
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
  }

  /** Lowers the resolution if the machine cannot keep up, and carefully tries more again once it can. */
  private scale = 1;
  private adapt(dt: number): void {
    if (!this.autoQuality) return;
    this.times.push(dt);
    const span = this.times.reduce((a, b) => a + b, 0);
    if (this.times.length < 12 || span < 1) return;
    const med = this.times.sort((a, b) => a - b)[this.times.length >> 1]!;
    this.times = [];
    // the opening is the most expensive moment, there only real trouble counts
    if (med > (this.intro < 1 ? 0.045 : 0.03)) {
      if (this.raised) this.patience = Math.min(80, this.patience * 2);
      this.raised = false;
      this.good = 0;
      if (this.scale > 0.55) {
        this.scale = Math.max(0.55, this.scale * Math.min(0.85, Math.max(0.6, Math.sqrt(0.02 / med))));
        this.resize();
      } else if (med > 0.045) this.post.plain();
    } else if (this.scale < 1 && med < 0.02 && ++this.good >= this.patience) {
      this.good = 0;
      this.raised = true;
      this.scale = Math.min(1, this.scale * 1.15);
      this.resize();
    }
  }

  resize(): void {
    const r = this.canvas.getBoundingClientRect();
    const cap = this.quality === 'high' ? 2 : this.quality === 'mid' ? 1.5 : 1;
    const dpr = Math.min(cap, devicePixelRatio || 1) * this.scale;
    const w = Math.max(2, Math.round(r.width));
    const h = Math.max(2, Math.round(r.height));
    if (this.sized.w === w && this.sized.h === h && this.sized.dpr === dpr) return;
    this.sized = { w, h, dpr };
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.post.setSize(Math.round(w * dpr), Math.round(h * dpr));
    this.rig.resize(w, h);
  }

  step(dt: number): void {
    this.resize();
    this.time += dt;
    shared.uTime.value = this.time;
    this.rig.update(dt);

    const ease = 1 - Math.exp(-dt * (this.mixGoal > this.mix ? 1.9 : 2.6));
    this.mix += (this.mixGoal - this.mix) * ease;
    if (Math.abs(this.mixGoal - this.mix) < 0.002) this.mix = this.mixGoal;
    if (this.host && this.host !== this.active && this.mix < 0.06) {
      this.takeOver(this.active);
      if (this.active) this.mixGoal = 1;
    }
    this.moodT = Math.min(1, this.moodT + dt / 1.8);
    const mt = this.moodT * this.moodT * (3 - 2 * this.moodT);
    this.moodNow = mixAir(this.moodFrom, this.moodTo, mt, cloneAir(this.moodTo));

    const m = this.mix * this.mix * (3 - 2 * this.mix);
    mixAir(MAP_AIR, this.moodNow, m, this.airNow);
    applyAir(this.seaAir, this.airNow);
    this.seaAir.uShadowOn.value = this.shadowOn ? m : 0;

    // whoever already flies into a world does not want to wait until it has risen
    if (this.intro < 1) this.intro = Math.min(1, this.intro + (dt * (this.active ? 5 : 1)) / INTRO);

    for (const w of this.worlds.values()) {
      const on = w === this.host;
      const vis = on || w === this.active || m < 0.985;
      const detail = on && !!w.near && (w === this.active || this.mix > 0.3);
      if (w.near) w.near.visible = detail;
      if (w.far) w.far.visible = !detail;
      w.root.visible = vis;
      if (!vis) continue;
      const st = mixAir(w.mapAir, on ? this.moodNow : this.airNow, on ? m : m * 0.999, this.scratch);
      applyAir(w.air, st);
      if (!on && m > 0) {
        // neighbours sink into the haze while one world is open
        w.air.uHaze.value.copy(this.airNow.haze);
        w.air.uHazeP.value.x = Math.max(w.air.uHazeP.value.x, m * 0.05);
      }
      w.air.uShadowOn.value = on && this.shadowOn ? m : 0;
      let goal = w.known;
      if (on) goal = 1;
      if (this.intro < 1) {
        const o = this.introOrder.get(w.id) ?? 0;
        const q = (this.intro * INTRO - 1.5 - o * 2.7) / 1.25;
        const k = Math.min(1, Math.max(0, q));
        w.rise = k <= 0 ? 0 : 1 - (1 - k) ** 3 * Math.cos(k * 5.2);
        w.knownNow = Math.min(goal, Math.max(0, (q - 0.35) * 1.4));
      } else {
        w.knownNow += (goal - w.knownNow) * (1 - Math.exp(-dt * 2.4));
        if (w.rise < 1) w.rise = Math.min(1, w.rise + dt / 1.1);
      }
      w.air.uInk.value = 1 - w.knownNow;
      const e = this.intro < 1 ? Math.max(0.002, w.rise) : 1;
      w.root.scale.set(w.entry.spot.s, w.entry.spot.s * e, w.entry.spot.s);
      if (w.near?.visible) {
        const g = w.rise >= 1 ? 1 : 0.35 + 0.65 * (1 - (1 - w.rise) ** 3 * Math.cos(w.rise * 4.4));
        if (g !== w.popped) {
          w.popped = g;
          for (const c of w.near.children) {
            if (c.name !== '') continue;
            c.userData.sy ??= c.scale.y;
            c.scale.y = c.userData.sy * g;
          }
        }
      }
      const ticks = w.near?.visible ? w.nearTicks : w.farTicks;
      for (const t of ticks) t(this.time, dt);
    }

    this.hoverK += ((this.hovered ? 1 : 0) - this.hoverK) * (1 - Math.exp(-dt * 8));
    const su = this.sea.mesh.material.uniforms;
    const l = su.uLight0!.value as Vector4;
    if (this.hovered) l.set(this.hovered.entry.spot.x, this.hovered.entry.spot.z, 105 * this.hovered.entry.spot.s, this.hoverK);
    else l.w = this.hoverK;
    su.uWorldMix!.value = this.mix;
    su.uReach!.value = Math.pow(this.mix, 1.7) * 3400;
    const s = this.intro * INTRO;
    su.uDraw!.value = this.intro < 1 ? 130 * s + 95 * s * s : 1e5;
    this.ink?.update(this.rig.view.dist, 1 - Math.min(1, m * 2.2), su.uDraw!.value as number);
    (su.uFoam!.value as Color).copy(this.airNow.foam);
    (su.uDomeTop!.value as Color).copy(this.airNow.domeTop);
    (su.uDomeBottom!.value as Color).copy(this.airNow.domeBottom);
    this.sky.apply(this.airNow);
    this.sky.mesh.material.uniforms.uWorldMix!.value = m;
    this.sky.mesh.material.uniforms.uVoid!.value = this.sea.isVoid ? 1 : 0;

    const f = this.post.final.uniforms;
    f.uExposure!.value = this.airNow.exposure;
    f.uBloomK!.value = this.airNow.bloom;
    f.uSat!.value = this.airNow.saturation;
    f.uCon!.value = this.airNow.contrast;
    f.uTime!.value = this.time;
    // the whole sheet stays sharp up to its border, close up the lens plays along
    const wide = Math.min(1, Math.max(0, (this.rig.view.dist - 420) / 700));
    this.post.tilt = (0.85 - 0.72 * wide) * (1 - m) + 0.6 * m;
    for (const fn of this.frames) fn(dt);
  }

  private scratch: AirState = cloneAir(MAP_AIR);
  private get shadowOn(): boolean {
    return this.quality !== 'low' && !!this.host?.near?.visible;
  }

  draw(output: Parameters<Post['render']>[2] = null): void {
    if (this.shadowOn && this.host && (this.frameNo++ % 2 === 0 || this.still)) {
      const e = this.host.entry;
      const c = new Vector3(e.spot.x, 2, e.spot.z);
      this.sea.mesh.visible = this.sky.mesh.visible = false;
      this.shadow.render(this.renderer, this.scene, c, this.moodNow.sunDir, (e.meta.reach ?? 60) * e.spot.s);
      this.sea.mesh.visible = this.sky.mesh.visible = true;
    }
    this.post.render(this.scene, this.rig.cam, output);
  }
  still = false;

  /** Renders one finished picture without waiting for animations. For tests and postcards. */
  async pose(o: { world?: string; place?: number; mood?: number; view?: Partial<View>; time?: number; known?: Record<string, number>; hours?: Record<string, number> }): Promise<void> {
    this.still = true;
    this.intro = 1;
    if (o.known) this.setKnown(o.known);
    if (o.hours) this.setHours(o.hours);
    if (o.world) {
      const w = this.worlds.get(o.world);
      if (!w) throw new Error(`Welt ${o.world} fehlt`);
      const p = o.place !== undefined ? w.entry.meta.places[o.place] : undefined;
      await w.ensureNear(this.density);
      this.open(o.world, { instant: true });
      // the flight there may already have begun, with the world before it still in charge of the light
      if (this.host !== w) this.takeOver(w);
      await Promise.resolve();
      w.rise = 1;
      this.surround(w);
      this.mix = this.mixGoal = 1;
      this.step(0);
      w.root.updateMatrixWorld(true);
      if (p) this.rig.jump(this.placeView(w, p));
      this.moodFrom = this.moodTo = w.moods[o.mood ?? 0] ?? w.moods[0]!;
      this.moodIndex = o.mood ?? 0;
      this.moodT = 1;
      this.mix = this.mixGoal = 1;
    }
    if (o.view) {
      const v = { ...o.view };
      if (this.active && !('abs' in v)) {
        const s = this.active.entry.spot;
        if (v.x !== undefined) v.x = s.x + v.x * s.s;
        if (v.z !== undefined) v.z = s.z + v.z * s.s;
      }
      this.rig.autoPitch = null;
      this.rig.jump(v);
    }
    for (const w of this.worlds.values()) w.knownNow = w === this.active ? 1 : w.known;
    this.time = o.time ?? 20;
    this.rig.drift = 0;
    this.step(0.016);
    this.rig.settle();
    this.step(0);
    this.draw();
  }
}

/** Steeper from afar, flatter up close. */
export function pitchFor(d: number): number {
  const t = Math.min(1, Math.max(0, (Math.log(d) - Math.log(110)) / (Math.log(850) - Math.log(110))));
  return 34 + 30 * t;
}

/** Chamfer distance transform, good enough for soft depth lines. */
function distanceField(land: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = land[i] ? 0 : 1e6;
  const A = 1;
  const B = 1.4142;
  const C = 2.2361;
  const fwd: [number, number, number][] = [[-1, 0, A], [0, -1, A], [-1, -1, B], [1, -1, B], [-2, -1, C], [2, -1, C], [-1, -2, C], [1, -2, C]];
  for (const s of [1, -1]) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = s > 0 ? i : w - 1 - i;
        const y = s > 0 ? j : h - 1 - j;
        const k = y * w + x;
        let v = d[k]!;
        if (v === 0) continue;
        for (const [dx, dy, c] of fwd) {
          const X = x + dx * s;
          const Y = y + dy * s;
          if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
          const q = d[Y * w + X]! + c;
          if (q < v) v = q;
        }
        d[k] = v;
      }
  }
  return d;
}
