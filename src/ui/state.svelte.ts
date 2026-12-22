import { Atlas, type Quality } from '../engine/atlas';
import type { Place, WorldMeta } from '../engine/world';
import { analyse, logbook, type Analysis, type AtlasGame, type WorldPlay } from '../steam/analyse';
import { SteamClient, SteamProblem } from '../steam/client';
import { exampleHistory, exampleLibrary } from '../steam/example';
import { libraryFromVdf } from '../steam/file';
import type { GameDetail, Library, Snapshot, Status } from '../steam/types';
import { WORLDS, worldById } from '../worlds';
import { feld, INK, ROSE, SHEET, SPOTS } from '../worlds/layout';

/** map = overview, world = inside a world; the others lie on top of either */
export type View = 'map' | 'world' | 'index' | 'report' | 'compass' | 'steam';
export type SourceKind = 'none' | 'steam' | 'file' | 'example';

const HASH: Record<Exclude<View, 'world'>, string> = { map: '', index: 'register', report: 'auswertung', compass: 'kompass', steam: 'steam' };

/** northern edge of the letters of "Game" on the sheet */
const TITLE_TOP = -487;

export const slug = (s: string): string =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What the analysis needs to know about the worlds. */
export const GAMES: AtlasGame[] = WORLDS.map(({ meta: m }) => ({
  id: m.id,
  title: m.title,
  short: m.short,
  appIds: m.appIds,
  sea: SPOTS[m.id]?.sea ?? 'nord',
  released: m.released,
  hours: m.hours ?? {},
  worldKm2: m.worldKm2 ?? null,
  compass: m.compass,
  company: m.company,
}));

/** Overview position of a place, for the search grid. */
export function placeField(id: string, p?: Place): string {
  const s = SPOTS[id];
  if (!s) return '';
  return feld(s.x + (p?.x ?? 0) * s.s, s.z + (p?.z ?? 0) * s.s);
}

export interface Launch {
  label: string;
  /** link to follow; null = starts Steam through the local server */
  href: string | null;
}

/** where the browser keeps the library from a localconfig.vdf */
const KEPT = 'game-atlas.bibliothek';

/**
 * The one place that knows where the player is, what they own and what the 3D scene should do.
 * Components read its fields and call its methods; nothing else talks to the engine or to Steam.
 */
class AtlasState {
  /** the 3D side; only touch it for things that happen every frame (labels, compass) */
  engine!: Atlas;
  onProgress: (done: number, all: number) => void = () => {};

  view = $state<View>('map');
  /** id of the open world, stays set while a panel lies on top of it */
  world = $state<string | null>(null);
  /** index into meta.places */
  place = $state<number | null>(null);
  mood = $state(0);
  /** the name of the world stands large in the picture */
  arriving = $state(false);
  /** world under the pointer on the overview, or picked by touch or search */
  hovered = $state<string | null>(null);
  touring = $state(false);
  /** short message at the edge of the screen */
  notice = $state<string | null>(null);

  source = $state<SourceKind>('none');
  library = $state.raw<Library | null>(null);
  history = $state.raw<Snapshot[]>([]);
  /** the local server answers */
  server = $state(false);
  status = $state.raw<Status | null>(null);
  busy = $state(false);
  problem = $state<string | null>(null);
  detail = $state.raw<GameDetail | null>(null);

  meta: WorldMeta | null = $derived(this.world ? (worldById.get(this.world)?.meta ?? null) : null);
  analysis: Analysis | null = $derived(this.library ? analyse(GAMES, this.library) : null);
  /** play data of the open world */
  play: WorldPlay | null = $derived(this.world && this.analysis ? (this.analysis.worlds[this.world] ?? null) : null);
  log = $derived(this.library ? logbook(this.history, this.library) : []);

  /** no flights, no drifting */
  readonly calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  readonly client = new SteamClient();
  private timer = 0;
  private noticeTimer = 0;
  private routing = false;

  // --------------------------------------------------------------- start

  async start(canvas: HTMLCanvasElement): Promise<void> {
    const q = new URLSearchParams(location.search);
    const small = Math.min(innerWidth, innerHeight) < 620 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const quality = (q.get('q') as Quality | null) ?? (small ? 'mid' : 'high');
    const engine = new Atlas(canvas, quality);
    this.engine = engine;
    engine.rig.calm = this.calm;
    engine.on((e) => {
      if (e.type === 'progress') this.onProgress(Math.round(e.value * WORLDS.length), WORLDS.length);
      if (e.type === 'hover') this.hovered = e.id;
      if (e.type === 'touch') this.stopTour();
      // leaving by zooming out
      if (e.type === 'close' && this.view === 'world') this.left();
      if (e.type === 'open' && this.world !== e.id) this.entered(e.id);
      if (e.type === 'arrive' && this.arriving) this.settle(1500);
    });
    engine.onTap = (id) => {
      if (!id) this.hovered = null;
      else if (this.touch && this.hovered !== id) this.hovered = id;
      else this.open(id);
    };
    const face = async (family: string, file: string, d: FontFaceDescriptors) => {
      document.fonts.add(await new FontFace(family, `url(${new URL(`fonts/ui/${file}`, document.baseURI).href})`, d).load());
    };
    // asked right away, so the chart rises with the player's own hours
    const server = this.client.available();
    const only = q.get('only')?.split(',');
    const list = only ? WORLDS.filter((w) => only.includes(w.meta.id)) : WORLDS;
    await Promise.all([
      engine.load(list),
      face('Grenze', 'grenze-latin-400-italic.woff2', { style: 'italic', weight: '400' }),
      face('Grenze', 'grenze-latin-600-normal.woff2', { weight: '600' }),
      face('Grenze Gotisch', 'grenze-gotisch-latin-500-normal.woff2', { weight: '500' }),
      face('Sofia Sans Condensed', 'sofia-sans-condensed-latin-600-normal.woff2', { weight: '600' }),
    ]);
    engine.resize();
    engine.print(SHEET, INK, ROSE, { letters: '600 $ "Sofia Sans Condensed"', numbers: '600 $ Grenze' });
    addEventListener('hashchange', () => this.route());
    addEventListener('popstate', () => this.route());
    engine.rig.jump(this.landing());
    // ?still: nothing moves by itself, tools/ui.mjs poses the scene and takes the picture
    if (q.has('still')) {
      Object.assign(window, { atlasState: this, ready: true });
      return;
    }
    const kept = this.kept();
    if (kept) this.use(kept, 'file');
    if (location.hash.length > 1) this.route(true);
    else if (!this.calm) {
      // the chart opens at its compass rose, then the whole atlas rises out of the sea
      engine.rig.jump({ x: ROSE.x, y: 0, z: ROSE.z + 4, dist: 205, yaw: -34, pitch: 46 });
      engine.playIntro();
      engine.rig.fly(this.landing(), { dur: 6.4 });
    }
    engine.start();
    void this.connect(server);
  }

  /**
   * The first look: the whole sheet, its title right below the search. Small screens see a part of it: an upright phone
   * the sea around the rose, everything else the corner with the title.
   */
  landing(): { x: number; y: number; z: number; dist: number; yaw: number; pitch: number } {
    const whole = this.engine.farthest();
    const wide = innerWidth / innerHeight;
    const pitch = 64;
    const T = Math.tan((this.engine.rig.cam.fov * Math.PI) / 360);
    const [sin, cos] = [Math.sin((pitch * Math.PI) / 180), Math.cos((pitch * Math.PI) / 180)];
    /** where to look so that a line of the map lies this many pixels below the edge */
    const under = (line: number, px: number, dist: number): number => {
      const k = (1 - (2 * px) / innerHeight) * T;
      return line + (k * dist) / (sin - k * cos);
    };
    if (wide > 1.2 && innerHeight > 500) {
      const dist = whole * 0.88;
      return { x: 10, y: 0, z: Math.min(8, under(TITLE_TOP, 108, dist)), dist, yaw: 0, pitch };
    }
    const dist = Math.min(whole, innerHeight > 500 ? 1300 : 900);
    // an upright phone, and a narrow window with the same frame around the chart
    const upright = innerWidth < 760 && wide <= 1.25;
    if (upright && innerWidth < 600) return { x: ROSE.x - 4, y: 0, z: under(-466, 196, dist), dist, yaw: 0, pitch };
    return { x: SHEET.x - 30 + dist * T * wide, y: 0, z: under(TITLE_TOP, upright ? 190 : innerHeight > 500 ? 118 : 80, dist), dist, yaw: 0, pitch };
  }

  // --------------------------------------------------------------- where we are

  /** Flies into a world, or to one of its places. */
  open(id: string, place: number | null = null): void {
    const m = worldById.get(id)?.meta;
    if (!m) return;
    this.stopTour();
    const again = this.world === id;
    this.world = id;
    this.place = place;
    this.view = 'world';
    if (!again) {
      this.mood = 0;
      this.detail = null;
      this.arriving = place === null;
      void this.loadDetail(id);
    }
    const p = place === null ? undefined : m.places[place];
    this.engine.open(id, { ...(p && { place: p }), instant: this.calm });
    this.push();
  }

  /** null = the whole world again */
  goPlace(i: number | null): void {
    const m = this.meta;
    if (!m || this.view !== 'world') return;
    this.arriving = false;
    this.place = i;
    if (i === null) this.engine.reset();
    else this.engine.goPlace(m.places[i]!);
    this.push(true);
  }

  stepPlace(by: 1 | -1): void {
    const n = this.meta?.places.length ?? 0;
    if (n) this.goPlace(this.place === null ? (by > 0 ? 0 : n - 1) : (this.place + by + n) % n);
  }

  /** Opens an area. Panels keep the world underneath, map and compass leave it. */
  go(view: Exclude<View, 'world'>): void {
    this.stopTour();
    this.arriving = false;
    if ((view === 'map' || view === 'compass') && this.world) {
      this.view = view;
      this.engine.close();
      this.world = null;
      this.place = null;
    }
    this.view = view;
    this.push();
    if (view === 'steam' && !this.server) void this.connect();
  }

  /** One step up: place, world, map. Panels close. */
  back(): void {
    if (this.view === 'world') {
      if (this.arriving) this.settle(0);
      else if (this.touring) this.stopTour();
      else if (this.place !== null) this.goPlace(null);
      else this.go('map');
    } else if (this.view !== 'map') {
      if (this.world) {
        this.view = 'world';
        this.push();
      } else this.go('map');
    } else this.hovered = null;
  }

  /** Points at a world on the overview without entering it. */
  point(id: string | null, fly = true): void {
    this.hovered = id;
    if (id && fly) this.engine.show(id, Math.min(520, this.engine.rig.goal.dist));
  }

  /** A panel hides the whole picture: the scene rests until the panel leaves. */
  cover(on: boolean): void {
    if (on) this.engine.stop();
    else this.engine.start();
  }

  setMood(i: number): void {
    this.mood = i;
    this.engine.setMood(i);
  }

  /** Ends the moment in which the name fills the picture. */
  settle(ms = 0): void {
    clearTimeout(this.timer);
    if (!ms) this.arriving = false;
    else this.timer = window.setTimeout(() => (this.arriving = false), ms);
  }

  /** Flies from place to place until somebody touches the picture. */
  tour(): void {
    if (this.touring) return this.stopTour();
    if (!this.meta) return;
    this.touring = true;
    this.arriving = false;
    let i = this.place ?? -1;
    const next = () => {
      if (!this.touring || !this.meta) return;
      i++;
      if (i >= this.meta.places.length) {
        this.touring = false;
        return this.goPlace(null);
      }
      this.goPlace(i);
      this.timer = window.setTimeout(next, 7600);
    };
    next();
  }

  stopTour(): void {
    if (!this.touring) return;
    this.touring = false;
    clearTimeout(this.timer);
  }

  say(text: string): void {
    this.notice = text;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = window.setTimeout(() => (this.notice = null), 6000);
  }

  private entered(id: string): void {
    this.world = id;
    this.place = null;
    this.mood = 0;
    this.detail = null;
    this.view = 'world';
    this.arriving = true;
    void this.loadDetail(id);
    this.push();
  }

  private left(): void {
    this.stopTour();
    this.view = 'map';
    this.world = null;
    this.place = null;
    this.arriving = false;
    this.push();
  }

  private address(): string {
    if (this.view === 'world' && this.meta) {
      const p = this.place === null ? null : this.meta.places[this.place];
      return `#${this.meta.id}${p ? `-${slug(p.name)}` : ''}`;
    }
    const h = HASH[this.view as Exclude<View, 'world'>];
    return h ? `#${h}` : '';
  }

  private push(replace = false): void {
    if (this.routing) return;
    const to = this.address();
    if (to === location.hash || (!to && !location.hash)) return;
    const url = to || location.pathname + location.search;
    try {
      if (replace) history.replaceState(null, '', url);
      else history.pushState(null, '', url);
    } catch {
      // some frames do not allow it; the atlas works without addresses
    }
  }

  private route(first = false): void {
    const h = decodeURIComponent(location.hash.slice(1));
    if (`#${h}` === this.address() || (!h && !this.address())) return;
    this.routing = true;
    try {
      const area = (Object.entries(HASH) as [Exclude<View, 'world'>, string][]).find(([, v]) => v === h)?.[0];
      if (area) return this.go(area);
      const id = h.split('-')[0]!;
      const m = worldById.get(id)?.meta;
      if (!m) return this.go('map');
      const p = m.places.findIndex((q) => `${id}-${slug(q.name)}` === h);
      if (first) this.engine.rig.jump({ x: SPOTS[id]!.x, z: SPOTS[id]!.z, dist: 520, pitch: 55 });
      this.open(id, p < 0 ? null : p);
    } finally {
      this.routing = false;
    }
  }

  // --------------------------------------------------------------- Steam

  /** Looks for the local server and reads the library if there is one. */
  async connect(found = this.client.available()): Promise<void> {
    this.server = await found;
    if (!this.server) return;
    this.status = await this.client.status().catch(() => null);
    await this.read(() => this.client.library(), true);
    if (this.world) void this.loadDetail(this.world);
  }

  private async read(get: () => Promise<Library>, quiet = false): Promise<boolean> {
    this.busy = true;
    this.problem = null;
    try {
      const lib = await get();
      this.use(lib, 'steam');
      this.history = await this.client.history().catch(() => []);
      return true;
    } catch (e) {
      // 409: nothing connected yet, that is no error at the start
      if (!(quiet && e instanceof SteamProblem && e.status === 409)) this.problem = e instanceof Error ? e.message : String(e);
      return false;
    } finally {
      this.busy = false;
      this.status = await this.client.status().catch(() => this.status);
    }
  }

  refresh(): Promise<boolean> {
    return this.read(() => this.client.refresh());
  }

  async configure(c: { account?: string; profile?: string; key?: string }): Promise<boolean> {
    this.busy = true;
    this.problem = null;
    try {
      this.status = await this.client.configure(c);
    } catch (e) {
      this.problem = e instanceof Error ? e.message : String(e);
      this.busy = false;
      return false;
    }
    return this.read(() => this.client.library());
  }

  async removeKey(): Promise<void> {
    this.status = await this.client.removeKey().catch(() => this.status);
  }

  /** A localconfig.vdf that was dropped or picked; it never leaves the browser. */
  async readFile(file: File): Promise<boolean> {
    this.problem = null;
    try {
      if (file.size > 40e6) throw new Error('Diese Datei ist zu groß für eine localconfig.vdf.');
      const names = new Map(GAMES.flatMap((g) => g.appIds.map((a) => [a, g.title] as const)));
      const lib = libraryFromVdf(await file.text(), names);
      this.use(lib, 'file');
      this.history = [];
      this.keep(lib);
      return true;
    } catch (e) {
      this.problem = e instanceof Error ? e.message : String(e);
      return false;
    }
  }

  /** Made up numbers, always labelled as such. */
  example(): void {
    this.use(exampleLibrary(), 'example');
    this.history = exampleHistory();
  }

  forget(): void {
    if (this.source === 'file') this.keep(null);
    this.source = 'none';
    this.library = null;
    this.history = [];
    this.paint();
  }

  /** What a file brought along stays in this browser, so nobody has to dig for it twice. */
  private keep(lib: Library | null): void {
    try {
      if (lib) localStorage.setItem(KEPT, JSON.stringify(lib));
      else localStorage.removeItem(KEPT);
    } catch {
      // private windows and some frames store nothing
    }
  }

  private kept(): Library | null {
    try {
      const lib = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as Library | null;
      return lib?.games.every((g) => Number.isFinite(g.appId) && Number.isFinite(g.minutes) && typeof g.name === 'string') ? lib : null;
    } catch {
      return null;
    }
  }

  private use(lib: Library, source: SourceKind): void {
    this.library = lib;
    this.source = source;
    this.paint();
  }

  /** Hours become depth lines, unplayed worlds stay a drawing. */
  private paint(): void {
    const a = this.analysis;
    this.engine.setKnown(a ? Object.fromEntries(Object.values(a.worlds).map((w) => [w.id, w.known])) : null);
    this.engine.setHours(a ? Object.fromEntries(Object.values(a.worlds).map((w) => [w.id, w.minutes / 60])) : null);
  }

  private async loadDetail(id: string): Promise<void> {
    if (!this.server) return;
    const app = this.analysis?.worlds[id]?.appId ?? worldById.get(id)?.meta.appIds[0];
    if (!app) return;
    const d = await this.client.game(app).catch(() => null);
    if (this.world === id) this.detail = d;
  }

  /** What the big button does for a world. */
  launch(id: string): Launch {
    const p = this.analysis?.worlds[id];
    const app = p?.appId ?? worldById.get(id)?.meta.appIds[0] ?? 0;
    if (this.server && this.source === 'steam' && p?.owned) return { label: p.minutes > 0 ? 'Weiterspielen' : 'Zum ersten Mal spielen', href: null };
    return { label: 'Im Steam-Shop ansehen', href: `https://store.steampowered.com/app/${app}/` };
  }

  async startGame(id: string): Promise<void> {
    const app = this.analysis?.worlds[id]?.appId;
    if (!app) return;
    try {
      await this.client.play(app);
      this.say('Steam startet das Spiel. Viel Spaß.');
    } catch (e) {
      this.say(e instanceof Error ? e.message : String(e));
    }
  }
}

export const atlas = new AtlasState();
