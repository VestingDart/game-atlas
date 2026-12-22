import type { Kit } from '../../engine/kit';
import { Group, type InstancedMesh, type Mesh, type ShaderMaterial } from 'three';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { BLUE, cloth, DARK, dome, flag, GOLD, LEAD, LIT, notreDame, PALE, pavilion, person, portico, RED, sainteChapelle, SLATE, SLATE2, STONE, STONE2, WHITE, wing, type P2, type P3 } from './build';
import { houseTypes } from './houses';
import { BOULEVARDS, onSite, pathDist, R, RIVERS, SITES, water } from './plan';

interface Spot { x: number; z: number; ry: number; s: number; c: string }
interface Block { x: number; z: number; ry: number; w: number; d: number; n: number; y: number }

const HS = 1.14; // size of the houses
const WALLS = ['#ffffff', '#f4ead6', '#fff4dc', '#e6dccb', '#f2e0c8', '#ffffff', '#e8e4da'];

/** Rows of houses around courtyards, every quarter with its own street direction. */
function cityPlan(): { spots: Spot[][]; blocks: Block[] } {
  const r = mulberry(1789);
  const types = houseTypes();
  const seeds: { x: number; z: number; a: number }[] = [];
  for (let gz = -2; gz <= 2; gz++)
    for (let gx = -2; gx <= 2; gx++) seeds.push({ x: gx * 19 + (r() - 0.5) * 10, z: gz * 19 + (r() - 0.5) * 10, a: (r() - 0.5) * 70 });
  const nearest = (x: number, z: number) => {
    let best = 0;
    let d = 1e9;
    seeds.forEach((s, i) => {
      const e = Math.hypot(x - s.x, z - s.z);
      if (e < d) { d = e; best = i; }
    });
    return best;
  };
  const N = 640;
  const occ = new Uint8Array(N * N);
  const cell = (v: number) => Math.round((v + 50) * (N / 100));
  const spots: Spot[][] = types.map(() => []);
  const blocks: Block[] = [];
  const clear = (x: number, z: number) => Math.hypot(x, z) < R - 1.6 && water(x, z) > 0.55 && !onSite(x, z, 0.1) && BOULEVARDS.every((b) => pathDist(x, z, b) > 0.8);

  seeds.forEach((q, qi) => {
    const a = (q.a * Math.PI) / 180;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    // local (u, v) to map, matching the kit's rotation about y
    const map = (u: number, v: number): P2 => [q.x + u * ca + v * sa, q.z - u * sa + v * ca];
    let v0 = -22;
    while (v0 < 22) {
      const bd = 2.9 + r() * 1.1;
      let u0 = -22 + r() * 2;
      while (u0 < 22) {
        const bw = 3.2 + r() * 2.2;
        const u1 = u0 + bw;
        const v1 = v0 + bd;
        let count = 0;
        const put = (u: number, v: number, turn: number, t: number) => {
          const h = types[t]!;
          const [x, z] = map(u, v);
          if (nearest(x, z) !== qi) return;
          const w = h.w * HS;
          const d = h.d * HS;
          const rad = ((q.a + turn) * Math.PI) / 180;
          const c = Math.cos(rad);
          const s = Math.sin(rad);
          const cells: number[] = [];
          for (let i = -2; i <= 2; i++)
            for (let j = -2; j <= 2; j++) {
              const lx = (i / 2) * (w / 2 - 0.1);
              const lz = (j / 2) * (d / 2 - 0.1);
              const px = x + lx * c + lz * s;
              const pz = z - lx * s + lz * c;
              const k = cell(pz) * N + cell(px);
              if (occ[k] || !clear(px, pz)) return;
              cells.push(k);
            }
          for (const k of cells) occ[k] = 1;
          spots[t]!.push({ x, z, ry: q.a + turn, s: HS * (0.94 + r() * 0.14), c: WALLS[Math.floor(r() * WALLS.length)]! });
          count++;
        };
        const depth = 0.84 * HS;
        for (const [v, turn] of [[v0 + depth / 2, 180], [v1 - depth / 2, 0]] as const) {
          let u = u0;
          for (;;) {
            const t = Math.floor(r() * types.length);
            const w = types[t]!.w * HS;
            if (u + w > u1 + 0.25) break;
            put(u + w / 2, v, turn, t);
            u += w + 0.015;
          }
        }
        for (const [u, turn] of [[u0 + depth / 2, -90], [u1 - depth / 2, 90]] as const) {
          let v = v0 + depth;
          for (;;) {
            const t = Math.floor(r() * types.length);
            const w = types[t]!.w * HS;
            if (v + w > v1 - depth + 0.3) break;
            put(u, v + w / 2, turn, t);
            v += w + 0.015;
          }
        }
        if (count > 3) {
          const [x, z] = map((u0 + u1) / 2, (v0 + v1) / 2);
          blocks.push({ x, z, ry: q.a, w: bw, d: bd, n: count, y: 0 });
        }
        u0 = u1 + 0.55 + r() * 0.2;
      }
      v0 += bd + 0.55 + r() * 0.2;
    }
  });
  return { spots, blocks };
}

const isNight = (c: WorldCtx) => () => c.air.uSunColor.value.b > c.air.uSunColor.value.r;

/** Shows an object only in the winter night (or only by day). */
function when(c: WorldCtx, o: Mesh | InstancedMesh | Group | null, night: boolean): void {
  if (!o) return;
  const n = isNight(c);
  o.visible = !night;
  c.tick(() => (o.visible = n() === night));
}

function city(c: WorldCtx): void {
  const near = c.near;
  const { spots, blocks } = cityPlan();
  if (!near) {
    const k = c.kit('#cdb890');
    for (const b of blocks) {
      k.at({ x: b.x, y: c.h(b.x, b.z) - 0.1, z: b.z, ry: b.ry }, () => {
        k.box(b.w, 1.6, b.d, { c: '#d3bd92', ao: 0.3 });
        k.box(b.w - 0.1, 0.55, b.d - 0.1, { c: '#5b6a84', y: 1.6, top: 0.72, ao: 0 });
      });
    }
    c.mesh(k, {}, { paint: 0.5 });
    return;
  }
  const types = houseTypes();
  const windows: ShaderMaterial[] = [];
  types.forEach((t, i) => {
    const list = spots[i]!.map((s) => ({ ...s, y: -0.04 }));
    const m = c.instances(t.kit, list, { glow: 1, paint: 0.55 });
    windows.push(m.material as ShaderMaterial);
    when(c, c.instances(t.snow, list.map(({ c: _c, ...s }) => s), { paint: 0.25 }), true);
  });
  const n = isNight(c);
  c.tick(() => { for (const m of windows) m.uniforms.uGlow!.value = n() ? 2.4 : 0.55; });
  // courtyards: a lime tree or a shed
  const r = mulberry(5);
  const tree = c.kit();
  tree.cyl(0.05, 0.07, 0.5, { c: '#5a4634', n: 4 }).crown(0.42, { c: '#5f7034', y: 0.4, n: 0, seed: 3 });
  const shed = c.kit();
  shed.box(0.8, 0.55, 0.6, { c: '#a88f6c' }).roof(0.9, 0.3, 0.72, { c: '#6b5446', y: 0.55 });
  const trees: Spot[] = [];
  const sheds: Spot[] = [];
  for (const b of blocks) {
    if (b.n < 7 || !(water(b.x, b.z) > 1) || onSite(b.x, b.z, 0.5) || Math.hypot(b.x, b.z) > R - 3) continue;
    (r() < 0.6 ? trees : sheds).push({ x: b.x + (r() - 0.5), z: b.z + (r() - 0.5) * 0.4, ry: b.ry, s: 0.9 + r() * 0.4, c: '#ffffff' });
  }
  c.instances(tree, trees, { leaf: 0.7 });
  c.instances(shed, sheds);
  // chimney smoke
  for (let i = 0; i < 16; i++) {
    const b = blocks[Math.floor(r() * blocks.length)]!;
    c.plume({ x: b.x, z: b.z, y: c.h(b.x, b.z) + 2.2, color: '#c9bcae', n: 9, height: 2.6, size: [0.2, 0.9], drift: [2, 0.4], life: 7, alpha: 0.34 });
  }
}

// ======================================================================= river
/** A flat strip of water from a to b, a little longer than that to close the bends. */
function ribbon(k: Kit, a: P2, b: P2, w: number, y: number, keep: (x: number, z: number) => boolean): void {
  if (!keep(a[0], a[1]) || !keep(b[0], b[1])) return;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dx = (b[0] - a[0]) / len;
  const dz = (b[1] - a[1]) / len;
  const at = (p: P2, s: number, e: number): P3 => [p[0] - dz * s + dx * e, y, p[1] + dx * s + dz * e];
  const h = w / 2;
  k.face([at(a, h, -0.4), at(b, h, 0.4), at(b, -h, 0.4), at(a, -h, -0.4)], { c: '#3f6c7c', ao: 0 });
}

function riverside(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#b7a88a');
  if (!near) {
    // the overview has no water on its ground, so the Seine is laid on top
    for (const rv of RIVERS)
      for (let i = 0; i < rv.path.length - 1; i++) ribbon(k, rv.path[i]!, rv.path[i + 1]!, rv.w, 0.75, (x, z) => Math.hypot(x, z) < R - 0.5);
  }
  if (near) {
    // quay walls along both banks
    for (const rv of RIVERS) {
      for (const side of [1, -1]) {
        for (let i = 0; i < rv.path.length - 1; i++) {
          const a = rv.path[i]!;
          const b = rv.path[i + 1]!;
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          const nx = (-(b[1] - a[1]) / len) * side * (rv.w / 2 + 0.06);
          const nz = ((b[0] - a[0]) / len) * side * (rv.w / 2 + 0.06);
          const m = Math.ceil(len / 0.9);
          for (let j = 0; j < m; j++) {
            const t = (j + 0.5) / m;
            const x = a[0] + (b[0] - a[0]) * t + nx;
            const z = a[1] + (b[1] - a[1]) * t + nz;
            if (water(x, z) < -0.12 || Math.hypot(x, z) > R - 0.6) continue;
            k.box(len / m + 0.14, 0.72, 0.24, { c: (j + i) % 3 ? '#bdae8d' : '#a99a7c', x, y: 0.42, z, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, ao: 0.4 });
          }
        }
      }
    }
  }
  const bridge = (a: P2, b: P2, houses = false) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ry = (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const arches = Math.max(2, Math.round(len / 1.8));
    k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, () => {
      for (let i = 0; i <= arches; i++) {
        const x = -len / 2 + (i * len) / arches;
        k.box(0.34, 0.85, 1.25, { c: STONE2, x, y: 0.4 });
      }
      const span = len / arches;
      for (let i = 0; i < arches; i++) {
        const x = -len / 2 + (i + 0.5) * span;
        const pts: P2[] = [[-span / 2, 0.75], [-span / 2, 0]];
        for (let j = 1; j < 6; j++) pts.push([-span / 2 + (j * span) / 6, Math.sin((j / 6) * Math.PI) * 0.5]);
        pts.push([span / 2, 0], [span / 2, 0.75]);
        k.extrude(pts, 1.05, { c: STONE, x, y: 0.6, ao: 0 });
      }
      k.box(len + 0.3, 0.16, 1.3, { c: PALE, y: 1.3, ao: 0 });
      if (near) for (const s of [1, -1]) k.box(len + 0.3, 0.18, 0.08, { c: STONE2, y: 1.46, z: s * 0.6, ao: 0 });
      if (near && houses) for (let i = 0; i < 5; i++) k.box(0.55, 0.6, 0.45, { c: '#d8c59c', x: -len / 2 + 0.7 + (i * (len - 1.4)) / 4, y: 1.45, z: -0.38 }).roof(0.62, 0.4, 0.55, { c: SLATE, x: -len / 2 + 0.7 + (i * (len - 1.4)) / 4, y: 2.05, z: -0.38 });
    });
  };
  bridge([-15.5, -5.5], [-14, 2.2]);
  bridge([-14, 4.6], [-17, 9.5]);
  bridge([-4, -5.8], [-4, -0.2], true);
  bridge([-4, 8.6], [-4.4, 14.2]);
  bridge([14.5, -1.6], [11, 2.8]);
  bridge([15.6, 8], [13.6, 15]);
  bridge([31, 9.6], [31, 18.4]);
  bridge([-24.5, -0.8], [-25.5, 7.6]);
  bridge([-36.5, 5.6], [-31, 11.2]);
  c.mesh(k, {}, { paint: 0.7 });
  if (!near) return;

  // laundry boats and barges
  const boat = (hull: string, load: string) => {
    const b = c.kit();
    b.box(0.6, 0.22, 1.9, { c: hull }).spire(0.34, 0.5, 4, { c: hull, z: 0.95, y: 0.11, rx: 90, ry: 0 });
    b.box(0.42, 0.24, 0.9, { c: load, y: 0.22, z: -0.2 }).roof(1, 0.18, 0.52, { c: '#7a6a52', y: 0.46, z: -0.2, ry: 90 });
    b.cyl(0.025, 0.03, 1.1, { c: DARK, y: 0.22, z: 0.45, n: 4 });
    return b;
  };
  const way: P3[] = [[40, 0.6, 14.4], [28, 0.6, 13], [18, 0.6, 9.6], [11, 0.6, 12.6], [2, 0.6, 12.4], [-8, 0.6, 10.2], [-18, 0.6, 3], [-27, 0.6, 4], [-34, 0.6, 8], [-27, 0.6, 2.6], [-18, 0.6, 1.4], [-9, 0.6, -2], [2, 0.6, -3], [10, 0.6, -0.4], [18, 0.6, 9], [30, 0.6, 15]];
  for (let i = 0; i < 6; i++) {
    const m = c.mesh(boat(['#4a3426', '#5b3b28', '#3b4250'][i % 3]!, ['#c9b48a', '#8a6a44', '#a3432f'][i % 3]!));
    c.travel(m, way, { speed: 0.9, offset: i / 6, bob: 0.02 });
  }
}

// ======================================================================= the sights
function cite(c: WorldCtx): void {
  const near = c.near;
  const nd = c.kit(STONE);
  notreDame(nd, near);
  const y = c.h(0, 4.6) - 0.05;
  c.mesh(nd, { x: 0.2, y, z: 4.6 }, { glow: 1.5, paint: 0.55 }).scale.set(1.12, 1.42, 1.18);
  if (near) c.glow({ x: -7.4, y: y + 6.4, z: 4.6, color: '#ffb45a', size: 2.4, power: 0.2 });

  const k = c.kit(PALE);
  // Sainte-Chapelle in the palace court
  k.at({ x: -11, y: c.h(-11, 3.8), z: 3.9 }, () => sainteChapelle(k, near));
  // Palais de Justice with the pointed towers of the Conciergerie on the water
  k.at({ x: -11.6, y: c.h(-11.6, 1.4), z: 1.5 }, () => {
    k.at({ z: 0 }, () => wing(k, 5.2, 1, 1.5, near));
    for (const [x, h, r] of [[-2.7, 2.9, 0.5], [-1.2, 2.5, 0.42], [0, 2.5, 0.42], [2.8, 3.4, 0.4]] as const) k.tower(r, h, { x, z: -0.45, c: STONE, roof: 1.5, roofC: SLATE, n: near ? 10 : 6 });
  });
  k.at({ x: -13.2, y: c.h(-13.2, 4.6), z: 4.2, ry: 90 }, () => wing(k, 3, 0.9, 1.4, near));
  k.at({ x: -10.4, y: c.h(-10.4, 6), z: 5.8 }, () => wing(k, 4.2, 0.9, 1.4, near));
  c.mesh(k, {}, { glow: 1.4, paint: 0.65 });

  // Arno's Café Théâtre on the Île Saint-Louis
  const t = c.kit('#c9a06c');
  t.at({ x: 13.3, y: c.h(13.3, 6.8), z: 6.6, ry: 8, s: 1.15 }, () => {
    t.box(2, 2, 1.4, { c: '#b96e4c' }).box(2.08, 0.12, 1.48, { c: PALE, y: 1.95, ao: 0 });
    t.box(2.02, 0.5, 1.38, { c: SLATE, y: 2.07, top: 0.74 });
    t.extrude([[-0.55, 0], [0.55, 0], [0, 0.45]], 0.2, { c: PALE, y: 2.07, z: 0.68 });
    for (let i = 0; i < 4; i++) {
      t.windows(0.3, 0.9, 1, 2, { x: -0.72 + i * 0.48, y: 0.85, z: 0.71, size: 0.2, c: LIT });
    }
    for (let i = 0; i < 8; i++) t.box(0.24, 0.05, 0.42, { c: i % 2 ? WHITE : RED, x: -0.84 + i * 0.24, y: 0.66, z: 0.86, rx: 22, ao: 0 });
    t.box(0.42, 0.55, 0.04, { c: LIT, glow: 1, z: 0.71, ao: 0 });
    for (const x of [-0.55, 0.55]) t.cyl(0.17, 0.17, 0.03, { c: '#7a5a3a', x, y: 0.28, z: 1.15, n: 8 }).cyl(0.02, 0.02, 0.28, { c: DARK, x, z: 1.15, n: 4 });
    flag(t, 0.9, 2.3, 0.2, 0.8);
  });
  c.mesh(t, {}, { glow: 1.6 });
  if (near) c.glow({ x: 13.3, y: c.h(13.3, 7.6) + 0.8, z: 7.6, color: '#ffa84a', size: 1.6, power: 0.3 });
}

function louvre(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(PALE);
  const g = c.h(-15.5, -9.5);
  k.at({ x: -15.2, y: g, z: -9.6 }, () => {
    k.at({ z: -3.7 }, () => wing(k, 6.4, 1.3, 2, near));
    k.at({ z: 3.7 }, () => wing(k, 6.4, 1.3, 2, near));
    k.at({ x: -3.9, ry: 90 }, () => wing(k, 6, 1.3, 2, near));
    k.at({ x: 3.9, ry: 90 }, () => wing(k, 6, 1.3, 2, near));
    for (const x of [-3.9, 3.9]) for (const z of [-3.7, 3.7]) pavilion(k, x, z, 1.8, 2.7, near);
    pavilion(k, -3.9, 0, 2, 3.3, near);
    pavilion(k, 0, 3.7, 1.5, 2.8, near);
    k.cyl(0.55, 0.6, 0.18, { c: STONE2, n: 10 }).cyl(0.4, 0.4, 0.04, { c: '#5f8e92', y: 0.18, n: 10 });
  });
  // the long gallery down to the Tuileries palace
  k.at({ x: -24, y: c.h(-24, -5.6), z: -5.6 }, () => wing(k, 9.2, 1, 1.6, near));
  k.at({ x: -29.2, y: c.h(-29.2, -10), z: -10.2, ry: 90 }, () => wing(k, 7.4, 1.1, 1.7, near));
  pavilion(k, -29.2, -10.2, 1.7, 2.6, near);
  pavilion(k, -29.2, -6, 1.4, 2.2, near);
  pavilion(k, -29.2, -14, 1.4, 2.2, near);
  c.mesh(k, {}, { glow: 1.3, paint: 0.65 });
}

function palaisRoyal(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(PALE);
  const g = c.h(-13.5, -20.5);
  k.at({ x: -13.5, y: g, z: -20.5 }, () => {
    for (const x of [-3.1, 3.1]) k.at({ x, ry: 90 }, () => wing(k, 8.4, 0.9, 1.7, near, { dormers: false }));
    k.at({ z: -4.6 }, () => wing(k, 7.1, 1, 1.7, near));
    k.at({ z: 4.5 }, () => wing(k, 7.1, 1.2, 1.9, near));
    pavilion(k, 0, 4.5, 1.7, 2.4, near);
    if (near) {
      for (let i = 0; i < 17; i++) for (const x of [-2.5, 2.5]) k.cyl(0.055, 0.065, 0.62, { c: PALE, x, z: -3.8 + i * 0.46, n: 6 });
      for (const x of [-2.5, 2.5]) k.box(0.2, 0.13, 7.6, { c: STONE2, x, y: 0.62, ao: 0 });
      // clipped limes in rows and the basin
      for (const x of [-1.55, 1.55]) for (let i = 0; i < 9; i++) k.cyl(0.04, 0.05, 0.3, { c: '#5a4634', x, z: -3.3 + i * 0.8, n: 4 }).box(0.55, 0.46, 0.55, { c: '#56702f', x, y: 0.3, z: -3.3 + i * 0.8, top: 0.8 });
      k.cyl(0.85, 0.9, 0.16, { c: STONE2, n: 16 }).cyl(0.72, 0.72, 0.03, { c: '#6a9aa0', y: 0.15, n: 16 }).cyl(0.04, 0.07, 0.7, { c: '#d5e6e8', y: 0.18, n: 6, glow: 0.3 });
    }
  });
  c.mesh(k, {}, { glow: 1.3, paint: 0.65 });
}

function bastille(c: WorldCtx): void {
  const near = c.near;
  const g = c.h(27.5, -1.5);
  const k = c.kit('#9a8a70');
  const X = 27.5;
  const Z = -1.5;
  const n = near ? 16 : 8;
  k.at({ x: X, y: g, z: Z }, () => {
    k.box(11, 0.08, 8.2, { c: '#57503f' });
    k.box(9, 0.14, 6, { c: '#6f6654' });
    const towers: P2[] = [[-4, -2.5], [-1.35, -2.65], [1.35, -2.65], [4, -2.5], [-4, 2.5], [-1.35, 2.65], [1.35, 2.65], [4, 2.5]];
    for (const [x, z] of towers) {
      k.lathe([[1.12, 0], [0.92, 0.7], [0.9, 4.5], [1.08, 4.75], [1.08, 5.1]], { c: '#a8967a', x, z, n });
      if (near) {
        k.ring(10, 0.96, (q) => q.box(0.34, 0.34, 0.22, { c: '#b9a98a', x: 0, y: 5.1, ao: 0 }), 0);
        k.at({ x, z }, () => {
          k.ring(10, 0.96, (q) => q.box(0.36, 0.34, 0.22, { c: '#b9a98a', y: 5.1, ao: 0 }));
          k.ring(6, 0.93, (q, i) => q.box(0.12, 0.34, 0.06, { c: i % 3 ? DARK : LIT, glow: i % 3 ? 0 : 1, y: 1.5 + (i % 3) * 1.1, ao: 0 }), 20);
          k.cyl(1.0, 1.0, 0.1, { c: '#8b7c63', y: 2.9, n, ao: 0 });
        });
      }
    }
    const wall = (a: P2, b: P2) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }, () => {
        k.box(len, 4.6, 0.6, { c: '#988669' });
        k.box(len, 0.3, 0.82, { c: '#b09f80', y: 4.5, ao: 0 });
        if (near) for (let i = 0; i < Math.floor(len / 0.5); i++) for (const s of [1, -1]) k.box(0.24, 0.26, 0.18, { c: '#b9a98a', x: -len / 2 + 0.25 + i * 0.5, y: 4.8, z: s * 0.32, ao: 0 });
      });
    };
    for (let i = 0; i < 3; i++) {
      wall(towers[i]!, towers[i + 1]!);
      wall(towers[i + 4]!, towers[i + 5]!);
    }
    wall(towers[0]!, towers[4]!);
    wall(towers[3]!, towers[7]!);
    // gate and drawbridge towards the city
    k.box(0.5, 1.5, 1.1, { c: DARK, x: -4.3 });
    k.box(1.7, 0.14, 1.1, { c: '#5b4130', x: -5.3, y: 0.12 });
    if (near) for (const z of [-0.45, 0.45]) k.beam([-4.3, 2.4, z], [-6, 0.2, z], 0.05, { c: DARK });
    for (const [x, z] of [[-4, 2.5], [1.35, -2.65], [4, 2.5]] as const) flag(k, x, 5.1, z, 1.5, 1.5);
  });
  c.mesh(k, {}, { glow: 1.6 });
  if (!near) return;
  c.plume({ x: X + 1, z: Z, y: g + 4.4, color: '#584c4a', hot: '#5a2c1c', n: 90, height: 16, size: [1.1, 4.6], drift: [8, -2], life: 13, alpha: 0.82 });
  c.plume({ x: X - 3.6, z: Z + 1.8, y: g + 4, color: '#8f817a', hot: '#7a3a1c', n: 50, height: 10, size: [0.8, 3], drift: [6, -1], life: 10, alpha: 0.7 });
  for (const [x, z, y] of [[X - 5.2, Z + 0.9, 0.3], [X - 5.6, Z - 1.4, 0.2], [X + 1, Z, 4.4]] as const) c.fire({ x, z, y, size: 0.5 });
  c.weather({ kind: 'embers', x: X - 2, z: Z + 1, y: g, reach: 9, height: 12, amount: 0.3, size: 0.8 });
}

function leftBank(c: WorldCtx): void {
  const near = c.near;
  // ---- Les Invalides
  const k = c.kit(PALE);
  const g = c.h(-30.5, 18);
  k.at({ x: -30.5, y: g, z: 20.2 }, () => {
    k.box(6, 2.5, 4.6, { c: PALE });
    k.box(6.2, 0.2, 4.8, { c: STONE2, y: 2.45 });
    k.box(4.4, 1, 3.8, { c: PALE, y: 2.6 });
    k.at({ z: 2.35 }, () => portico(k, 2.6, 2, 6, near));
    for (const x of [-2.4, 2.4]) for (const z of [-1.7, 1.7]) k.cyl(0.5, 0.55, 0.5, { c: STONE, x, y: 2.6, z, n: 8 }).ball(0.52, { c: LEAD, x, y: 3.1, z, half: true, n: 8 });
    if (near) for (const x of [-2.4, -1.75, 1.75, 2.4]) for (let f = 0; f < 2; f++) k.box(0.22, 0.6, 0.04, { c: DARK, x, y: 0.35 + f * 1.05, z: 2.32, ao: 0 });
    dome(k, 3.5, 1.9, { near, shell: '#d9a43e', rib: '#f0c866', tall: 1.2, gold: true });
  });
  // the long hospital wings around their courts
  for (const x of [-35, -32, -29, -26]) k.at({ x, y: g, z: 14, ry: 90 }, () => wing(k, 5, 0.85, 1.3, near));
  k.at({ x: -30.5, y: g, z: 11.8 }, () => wing(k, 10, 1, 1.5, near));
  k.at({ x: -30.5, y: g, z: 16.4 }, () => wing(k, 10, 0.8, 1.3, near));
  pavilion(k, -30.5, 11.8, 1.6, 2.2, near);
  c.mesh(k, {}, { glow: 1.3, gloss: 0.25, paint: 0.65 });
  if (near) c.glow({ x: -30.5, y: g + 8, z: 20.2, color: '#ffd27a', size: 2.6, power: 0.18 });

  // ---- Panthéon on its little hill
  const p = c.kit(PALE);
  const h = c.h(4, 24.5);
  p.at({ x: 4.3, y: h - 0.05, z: 24.5, ry: -90 }, () => {
    p.box(3, 2.8, 6.4, { c: '#e2d4b2', ry: 90 });
    p.box(3, 2.8, 5.8, { c: '#e2d4b2' });
    for (const [w, ry] of [[6.6, 0], [6, 90]] as const) {
      p.box(3.2, 0.24, w, { c: STONE2, y: 2.76, ry: ry ? 0 : 90 });
      p.roof(w, 0.75, 3.1, { c: LEAD, y: 3, ry });
    }
    p.at({ z: 3.3 }, () => portico(p, 3, 2.5, 6, near));
    if (near) for (let i = -2; i <= 2; i++) for (const s of [1, -1]) p.box(0.04, 0.7, 0.36, { c: DARK, x: s * 1.52, y: 0.6, z: i * 1.05, ao: 0 });
    dome(p, 3.3, 1.45, { near, shell: '#7a8890', rib: '#c9bd9c', drum: 2, tall: 1.2 });
  });
  c.mesh(p, {}, { glow: 1.2, paint: 0.65 });

  // ---- Luxembourg: palace above the gardens
  const l = c.kit(PALE);
  const y = c.h(-12, 22);
  l.at({ x: -12, y, z: 20.4 }, () => {
    l.at({ z: -0.4 }, () => wing(l, 6.4, 1.3, 2, near));
    for (const x of [-3.4, 3.4]) l.at({ x, z: 1.2, ry: 90 }, () => wing(l, 3.2, 1.1, 1.7, near));
    for (const x of [-3.4, 3.4]) for (const z of [-0.4, 2.8]) pavilion(l, x, z, 1.5, 2.3, near);
    pavilion(l, 0, -0.4, 1.7, 2.6, near);
    if (near) {
      l.cyl(1.1, 1.15, 0.14, { c: STONE2, z: 6, n: 16 }).cyl(0.98, 0.98, 0.03, { c: '#6a9aa0', z: 6, y: 0.13, n: 16 });
      for (const x of [-4.6, -3, -1.8, 1.8, 3, 4.6])
        for (let i = 0; i < 6; i++) l.cyl(0.04, 0.05, 0.3, { c: '#5a4634', x, z: 4 + i * 0.85, n: 4 }).crown(0.36, { c: i % 2 ? '#5d7233' : '#6b7d38', x, y: 0.22, z: 4 + i * 0.85, n: 0, seed: i + 2 });
    }
  });
  c.mesh(l, {}, { glow: 1.3, paint: 0.65 });
}

function montmartre(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#d8c49c');
  const mills: [number, number, number][] = [[0.6, -34.4, 20], [6.6, -37.6, -10], [4.6, -33, 8]];
  for (const [x, z, ry] of mills) {
    const y = c.h(x, z) - 0.15;
    k.at({ x, y, z, ry, s: 1.35 }, () => {
      k.cyl(0.6, 0.85, 0.6, { c: STONE2, n: 8, smooth: false });
      k.cyl(0.42, 0.62, 1.9, { c: '#e3d5b4', y: 0.6, n: 8, smooth: false });
      k.cone(0.56, 0.75, { c: '#5a4636', y: 2.5, n: 8, smooth: false });
      k.box(0.24, 0.4, 0.04, { c: DARK, y: 0.6, z: 0.6, ao: 0 });
    });
    const s = c.kit('#6a4c34');
    for (let i = 0; i < 4; i++)
      s.at({ rz: i * 90 }, () => {
        s.box(0.07, 1.9, 0.05, { c: '#5a4030', ao: 0 });
        s.box(0.42, 1.4, 0.02, { c: '#f0e6cc', x: 0.23, y: 0.45, ao: 0 });
        if (near) for (let j = 0; j < 5; j++) s.box(0.44, 0.03, 0.04, { c: '#8a6a48', x: 0.23, y: 0.5 + j * 0.32, ao: 0 });
      });
    s.cyl(0.11, 0.11, 0.18, { c: DARK, rx: 90, z: -0.08, n: 8 });
    const g = new Group();
    c.pose(g, { x, y: y + 3.25, z, ry, s: 1.35 });
    const m = c.mesh(s, { z: 0.68 }, { side: 2 });
    g.add(m);
    c.put(g, true);
    c.tick((t) => (m.rotation.z = t * 0.7 + x));
  }
  // the old parish church and a handful of cottages on the slope
  k.at({ x: 3, y: c.h(3, -38.5) - 0.1, z: -38.6 }, () => {
    k.box(2.2, 1.1, 1, { c: '#d9c8a2' }).roof(2.3, 0.7, 1.15, { c: SLATE, y: 1.1 });
    k.box(0.7, 2.2, 0.7, { c: '#d9c8a2', x: -1.3 }).spire(0.55, 1.1, 4, { c: SLATE, x: -1.3, y: 2.2, ry: 0 });
  });
  const r = mulberry(18);
  for (let i = 0; i < (near ? 34 : 10); i++) {
    const a = r() * Math.PI * 2;
    const d = 4.4 + r() * 4;
    const x = 4 + Math.cos(a) * d;
    const z = -36.5 + Math.sin(a) * d * 0.8;
    if (Math.hypot(x, z) > R - 1.4 || Math.abs(x - 1.4) < 1) continue;
    k.at({ x, y: c.h(x, z) - 0.1, z, ry: r() * 360 }, () => k.box(0.7, 0.6, 0.55, { c: r() > 0.5 ? '#dccaa2' : '#c9ab84' }).roof(0.8, 0.42, 0.68, { c: r() > 0.5 ? SLATE2 : '#8a6450', y: 0.6 }));
  }
  if (near) {
    // vines in rows
    for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) {
      const x = 6 + j * 0.34;
      const z = -34 + i * 0.38;
      k.box(0.14, 0.18, 0.14, { c: j % 2 ? '#6b7a30' : '#7d8a38', x, y: c.h(x, z) - 0.02, z, ao: 0.2 });
    }
  }
  c.mesh(k, {}, { paint: 0.7 });
}

function revolution(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#8a6a48');
  const y = c.h(-34.5, -9.5);
  k.at({ x: -34.5, y, z: -9.6, ry: 20, s: 1.2 }, () => {
    // the scaffold and the blade
    k.box(3, 0.8, 2.2, { c: '#6f4e34' }).box(3.1, 0.08, 2.3, { c: '#8a6a48', y: 0.8 });
    for (const x of [-0.32, 0.32]) k.box(0.14, 2.6, 0.14, { c: '#7d3226', x, y: 0.88, z: -0.3 });
    k.box(0.86, 0.16, 0.18, { c: '#7d3226', y: 3.45, z: -0.3 });
    k.face([[-0.25, 2.55, -0.28], [0.25, 2.85, -0.28], [0.25, 3.05, -0.28], [-0.25, 3.05, -0.28]], { c: '#d5dade', ao: 0, glow: 0.2 });
    for (let i = 0; i < 4; i++) k.box(0.9, 0.2, 0.22, { c: '#6f4e34', x: 0, y: 0.6 - i * 0.2, z: 1.2 + i * 0.2 });
    flag(k, -1.35, 0.85, 0.9, 1.1, 1.4);
    flag(k, 1.35, 0.85, 0.9, 1.1, 1.4);
  });
  k.at({ x: -34, y, z: -13 }, () => k.box(1.2, 1, 1.2, { c: STONE }).box(0.7, 1.4, 0.7, { c: STONE2, y: 1, top: 0.8 }).ball(0.3, { c: GOLD, y: 2.4, n: 8 }));
  c.mesh(k, {}, { glow: 1.5 });
  if (near) c.plume({ x: -36.5, z: -7, y: y + 0.4, color: '#9a8a80', hot: '#a4501c', n: 30, height: 8, size: [0.6, 2.4], drift: [4, 1], life: 9, alpha: 0.6 });
}

// ======================================================================= the people and their revolt
function revolt(c: WorldCtx): void {
  if (!c.near) return;
  const r = mulberry(1407);
  const kinds = [['#3d5a94', 'pike'], ['#8a3a2c', 'none'], ['#c2b08a', 'flag'], ['#4a5a44', 'pike'], ['#5a4a3c', 'none']] as const;
  const day: Spot[][] = kinds.map(() => []);
  const night: Spot[] = [];
  const crowd = (x: number, z: number, a: number, b: number, n: number, face: number) => {
    for (let i = 0; i < n; i++) {
      const px = x + (r() - 0.5) * 2 * a;
      const pz = z + (r() - 0.5) * 2 * b;
      const spot = { x: px, z: pz, ry: face + (r() - 0.5) * 60, s: 1.05 + r() * 0.3, c: '#ffffff' };
      if (water(px, pz) < 0.4) continue;
      day[Math.floor(r() * kinds.length)]!.push(spot);
      if (i % 2 === 0) night.push(spot);
    }
  };
  crowd(20.6, -1.6, 1.6, 2.6, 150, 90);
  crowd(27.5, 4, 3.6, 0.7, 50, 180);
  crowd(-34.5, -7, 2.8, 1.6, 110, 180);
  crowd(-7.6, 4.6, 0.7, 2.2, 36, 90);
  crowd(-15.5, -9.5, 2.2, 2, 30, 0);
  crowd(-30.5, 24, 3.5, 0.6, 30, 0);
  crowd(4, 29.4, 2.4, 0.7, 24, 180);
  for (const b of BOULEVARDS) {
    for (let i = 0; i < b.length - 1; i++) {
      const [ax, az] = b[i]!;
      const [bx, bz] = b[i + 1]!;
      for (let j = 0; j < 14; j++) {
        const t = r();
        crowd(ax + (bx - ax) * t, az + (bz - az) * t, 0.35, 0.35, 2, (Math.atan2(bx - ax, bz - az) * 180) / Math.PI);
      }
    }
  }
  kinds.forEach(([coat, carry], i) => {
    const k = c.kit();
    person(k, coat, carry);
    when(c, c.instances(k, day[i]!, { glow: 1, side: 0 }), false);
  });
  const torch = c.kit();
  person(torch, '#4a3c50', 'torch');
  when(c, c.instances(torch, night, { glow: 3, flicker: 0.4 }), true);
  for (const [x, z] of [[20.6, -1.6], [-34.5, -7], [-7.6, 4.6], [0, -16], [2, 16], [14, -9]] as const) when(c, c.glow({ x, y: c.h(x, z) + 0.7, z, color: '#ff8a30', size: 3, power: 0.4, pulse: 0.25 }), true);

  // barricades of carts, barrels and furniture
  const k = c.kit('#6f4e34');
  const bar = (x: number, z: number, ry: number) => {
    k.at({ x, y: c.h(x, z), z, ry }, () => {
      for (let i = 0; i < 16; i++) {
        const px = -0.8 + r() * 1.6;
        const py = r() * 0.34 * (1 - Math.abs(px));
        if (i % 3 === 0) k.cyl(0.16, 0.16, 0.34, { c: '#7a5232', x: px, y: py, z: r() * 0.3 - 0.15, rz: r() * 90, n: 7 });
        else k.box(0.2 + r() * 0.4, 0.1 + r() * 0.25, 0.18 + r() * 0.2, { c: ['#8a6440', '#5b4130', '#a98a5c', '#4a3a2c'][i % 4], x: px, y: py, z: r() * 0.3 - 0.15, rz: r() * 40 - 20, ry: r() * 60 - 30 });
      }
      k.hoop(0.26, 0.04, { c: '#4a3426', x: -0.45, y: 0, z: 0.3, n: 10 });
      flag(k, 0.1, 0.2, 0, 0.85, 1.4);
    });
  };
  bar(17, -7.6, 60);
  bar(21.5, -6.2, 25);
  bar(1.4, -13, 2);
  bar(-24.6, -10, 90);
  bar(2.5, 17.2, 10);
  bar(38, -8.2, 90);
  c.mesh(k);
  for (const [x, z] of [[17, -7.6], [1.4, -13], [38, -8.2]] as const) {
    c.fire({ x: x + 0.3, z, y: 0.3, size: 0.32 });
    c.plume({ x, z, y: c.h(x, z) + 0.6, color: '#6e625e', hot: '#5a3020', n: 40, height: 9, size: [0.6, 2.8], drift: [5, -1], life: 10, alpha: 0.72 });
  }
}

/** Big tricolours that stir in the wind. */
function flags(c: WorldCtx): void {
  const list: [number, number, number, number][] = [
    [-5.4, 9.5, 4.6, 1.4], [-15.2, 3.7, -9.6, 1.6], [-29.2, 4.4, -10.2, 1.4], [13.3, 3.4, 6.6, 1], [-12, 4.4, 20, 1.3], [-13.5, 3.9, -16, 1.3], [-30.5, 3, 11.8, 1.6], [4.4, 0.3, 29.6, 2], [21, 0.1, -4.6, 2.4], [-8.4, 0.1, 8, 1.8], [-36.8, 0.1, -6, 2.2], [1.6, 0.2, -9, 1.8], [-2, 0.2, 16.2, 1.6],
  ];
  list.forEach(([x, y, z, s], i) => {
    const base = (y < 0.5 || i === 0 ? c.h(x, z) : c.h(x, z)) + y;
    const pole = c.kit(DARK);
    pole.cyl(0.03, 0.04, 1.5, { n: 4 }).ball(0.07, { c: GOLD, y: 1.48, n: 6, glow: 0.3 });
    c.mesh(pole, { x, y: base, z, s });
    const f = c.kit();
    cloth(f, 1.5);
    const m = c.mesh(f, { x, y: base, z, s }, { thin: 0.4, glow: 1, paint: 0.3 });
    c.tick((t) => (m.rotation.y = 0.25 + Math.sin(t * 2.1 + i) * 0.22 + Math.sin(t * 0.7 + i * 2) * 0.18));
  });
}

function balloon(c: WorldCtx): void {
  const k = c.kit(BLUE);
  const n = c.near ? 20 : 10;
  const prof: [number, number][] = [[0.42, 0], [1.3, 0.8], [2.05, 1.9], [2.2, 2.8], [1.95, 3.7], [1.25, 4.4], [0.4, 4.75], [0.02, 4.8]];
  k.lathe(prof, { c: '#2d4f96', y: 1, n, ao: 0 });
  // golden gores and bands
  k.ring(8, 0, (q) => q.tube(prof.map(([r, y]) => [0, y + 1, r * 1.012] as P3), 0.05, { c: GOLD, n: 3, glow: 0.2 }));
  k.lathe([[2.17, 0], [2.23, 0.22], [2.23, 0.34], [2.17, 0.55]], { c: GOLD, y: 3.55, n, open: true, ao: 0 });
  k.lathe([[1.33, 0], [1.6, 0.28]], { c: RED, y: 1.8, n, open: true, ao: 0 });
  k.cyl(0.42, 0.34, 0.4, { c: '#8a6436', n: 8 });
  k.ring(6, 0.38, (q) => q.beam([0, 0.4, 0], [0, 1.05, 0.02], 0.025, { c: DARK }));
  k.box(0.2, 0.26, 0.2, { c: '#ffb347', y: 0.62, glow: 1.6, ao: 0 });
  const m = c.mesh(k, { x: -24, y: 11, z: -28 }, { glow: 2, gloss: 0.15 });
  c.tick((t) => {
    m.position.set(-23 + Math.sin(t * 0.05) * 5, 11 + Math.sin(t * 0.13) * 2.4, -27 + Math.cos(t * 0.05) * 4);
    m.rotation.y = t * 0.08;
  });
}

const build: SceneBuilder = (ctx) => {
  city(ctx);
  riverside(ctx);
  cite(ctx);
  louvre(ctx);
  palaisRoyal(ctx);
  bastille(ctx);
  leftBank(ctx);
  montmartre(ctx);
  revolution(ctx);
  revolt(ctx);
  if (ctx.near) flags(ctx);
  balloon(ctx);
  if (!ctx.near) return;

  // avenue trees and the belt of gardens at the rim
  const r = mulberry(33);
  const tree = ctx.kit();
  tree.cyl(0.06, 0.09, 0.45, { c: '#5a4634', n: 4 }).crown(0.45, { c: '#66762f', y: 0.35, n: 0, seed: 5 });
  const trees: Spot[] = [];
  for (let i = 0; i < 2600 && trees.length < 560; i++) {
    const a = r() * Math.PI * 2;
    const d = i < 1800 ? 41.6 + r() * 3.2 : r() * 41;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (water(x, z) < 0.7 || onSite(x, z) || (i >= 1800 && BOULEVARDS.every((b) => Math.abs(pathDist(x, z, b) - 0.75) > 0.12))) continue;
    trees.push({ x, z, ry: r() * 360, s: 0.7 + r() * 0.6, c: ['#ffffff', '#e8e0b0', '#d8f0c8'][Math.floor(r() * 3)]! });
  }
  const [mx, mz] = SITES.montmartre;
  for (let i = 0; i < 90; i++) {
    const x = mx + (r() - 0.5) * 13;
    const z = mz + (r() - 0.5) * 11;
    if (Math.hypot(x - mx, z - mz) > 2.8 && Math.hypot(x, z) < R - 0.8 && x < mx + 1.5) trees.push({ x, z, ry: r() * 360, s: 0.7 + r() * 0.5, c: '#d8e8b0' });
  }
  ctx.instances(tree, trees, { leaf: 0.8 });

  ctx.birds({ x: -2, y: 13, z: 2, n: 22, r: 9, size: 0.4, speed: 1, color: '#3a3a44' });
  ctx.clouds({ y: 24, n: 6, reach: 64, size: 0.8, color: '#fff0d8', alpha: 0.35, hole: 0.85 });
  when(ctx, ctx.weather({ kind: 'embers', amount: 0.5, height: 16, reach: 42, size: 0.8 }), false);
  when(ctx, ctx.weather({ kind: 'snow', amount: 0.85, height: 30, reach: 52 }), true);
};

export default build;


