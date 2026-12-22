import { DoubleSide, Vector3 } from 'three';
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { dunecoil, leafhorn, mossback, sailwing, shellback } from './machines';

const RUST = '#c24a30';
const RUST2 = '#a23a2a';
const DARK = '#353842';
const CONCRETE = '#9a9a92';
const WHITE = '#e4e0d4';
const WOOD = '#6a4634';
const MOSS = '#3d7034';
const VINE = '#2f5c2a';
const TURQ = '#46e0d0';
const LAMP = '#ffc064';

type P3 = [number, number, number];

/** false while the overview map is built: no greenery or lattice there */
let fine = true;

/** Green pads and hanging vines on a ruin, placed in the kit's own coordinates. */
function overgrow(k: Kit, r: () => number, spots: readonly P3[], size = 0.3, hang = 1) {
  if (!fine) return;
  spots.forEach((p, i) => {
    k.crown(size * (0.7 + r() * 0.7), { c: '#27501f', tip: i % 5 === 4 ? '#d86aa8' : '#7fae44', x: p[0], y: p[1], z: p[2], squash: 0.55, n: 0, seed: i + 3 });
    if (r() < 0.6) k.tube([[p[0], p[1] + 0.1, p[2]], [p[0] + (r() - 0.5) * 0.2, p[1] - hang * 0.5 * r(), p[2] + 0.06], [p[0] + (r() - 0.5) * 0.3, p[1] - hang * (0.6 + r()), p[2] + 0.08]], size * 0.12, { c: VINE, n: 3 });
  });
}

/** The red bridge across the gate: two stepped towers, one main cable torn, the deck broken. */
function bridge(ctx: WorldCtx) {
  const X = 0;
  const r = mulberry(11);
  const k = ctx.kit(RUST);
  const deckY = 2.35;
  const z0 = -7.2;
  const z1 = 7;
  const t1 = -3.5;
  const t2 = 3.3;
  const TOP = 10.4;
  for (const tz of [t1, t2]) {
    k.box(2.3, 1.5, 1.2, { c: CONCRETE, x: X, y: -0.9, z: tz, top: 0.85 });
    for (const sx of [-0.72, 0.72]) {
      // stepped legs, slimmer towards the top
      let y = 0.5;
      for (const [w, h] of [[0.5, 2.6], [0.42, 2.4], [0.34, 2.4], [0.27, 2.5]] as const) {
        k.box(w, h, w * 1.25, { c: RUST, x: X + sx, y, z: tz, ao: 0.1 });
        k.box(w * 0.3, h * 0.96, w * 1.32, { c: RUST2, x: X + sx, y, z: tz, ao: 0 });
        y += h;
      }
      k.box(0.34, 0.3, 0.42, { c: RUST2, x: X + sx, y, z: tz, top: 0.6 });
      k.ball(0.07, { c: '#ff5a40', x: X + sx, y: y + 0.3, z: tz, glow: 2, n: 6 });
    }
    for (const y of [4.0, 6.0, 8.1, 9.8]) k.box(1.5, y > 9 ? 0.42 : 0.28, 0.3, { c: RUST, x: X, y, z: tz, ao: 0 });
    k.beam([X - 0.7, 0.6, tz], [X + 0.7, 2.2, tz], 0.12, { c: RUST2 }).beam([X + 0.7, 0.6, tz], [X - 0.7, 2.2, tz], 0.12, { c: RUST2 });
    overgrow(k, r, [[X - 0.72, 3.4, tz + 0.35], [X + 0.6, 5.9, tz + 0.2], [X - 0.2, 7.8, tz + 0.2], [X + 0.72, 1.7, tz + 0.4], [X - 0.5, 10.3, tz]], 0.34, 1.5);
  }
  // deck with a truss underneath, one piece in the main span has fallen
  const deck = (a: number, b: number, tilt = 0, drop = 0) => {
    const len = b - a;
    k.at({ x: X, y: deckY - drop, z: (a + b) / 2, rx: tilt }, (q) => {
      q.box(1.5, 0.2, len, { c: '#6b6660', ao: 0 }).box(1.3, 0.04, len, { c: '#4f7a3a', y: 0.2, ao: 0 });
      for (const sx of [-0.74, 0.74]) {
        q.box(0.08, 0.1, len, { c: RUST, x: sx, y: -0.38, ao: 0 }).box(0.09, 0.16, len, { c: RUST, x: sx, y: 0.18, ao: 0 });
        if (fine) for (let z = -len / 2; z < len / 2 - 0.3; z += 0.55) q.beam([sx, -0.34, z], [sx, 0, z + 0.55], 0.05, { c: RUST2 }).beam([sx, -0.34, z], [sx, 0, z], 0.05, { c: RUST2 });
      }
    });
    for (let z = a + 0.3; z < b; z += 0.8) overgrow(k, r, [[X + (r() - 0.5) * 1.6, deckY - drop + 0.15, z]], 0.22, 1.1);
  };
  deck(z0, t1);
  deck(t1, -0.9);
  deck(-0.8, 0.4, 24, 0.75);
  deck(1.4, t2);
  deck(t2, z1);
  // main cables: the western one is whole, the eastern one has snapped in the middle
  const cable = (sx: number, pts: [number, number][], w = 0.075) => k.tube(pts.map(([z, y]) => [X + sx, y, z] as P3), w, { c: RUST, n: 5 });
  const sag = (a: number, b: number, ya: number, yb: number, low: number, n = 10): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      return [a + (b - a) * u, ya + (yb - ya) * u - 4 * u * (1 - u) * low];
    });
  for (const sx of [-0.72, 0.72]) {
    cable(sx, sag(z0, t1, deckY, TOP, 1.3));
    cable(sx, sag(t2, z1, TOP, deckY, 1.3));
  }
  cable(-0.72, sag(t1, t2, TOP, TOP, 6.6, 16));
  cable(0.72, [[t1, TOP], [-2.6, 7.4], [-1.8, 4.9], [-1.4, 2.4], [-1.2, 0.4]]);
  cable(0.72, [[t2, TOP], [2.3, 6.8], [1.6, 4.4], [0.9, 2.0], [0.5, 0.3]]);
  if (ctx.near)
    for (let z = t1 + 0.5; z < t2; z += 0.45) {
      const u = (z - t1) / (t2 - t1);
      const y = TOP - 4 * u * (1 - u) * 6.6;
      if (y > deckY + 0.25) k.beam([X - 0.72, deckY + 0.1, z], [X - 0.72, y, z], 0.03, { c: RUST2 });
    }
  // set across the strait at an angle so that both towers show from the south
  const RY = 58;
  ctx.mesh(k, { x: -41, z: -11.8, ry: RY }, { gloss: 0.12, glow: 3 });
  const s = Math.sin((RY * Math.PI) / 180);
  const c = Math.cos((RY * Math.PI) / 180);
  const world = (x: number, y: number, z: number): P3 => [-41 + x * c + z * s, y, -11.8 - x * s + z * c];
  ctx.fall([world(-0.8, deckY, -0.9), world(-0.95, 1.0, -0.7), world(-1.0, 0, -0.6)], { w: 0.5, alpha: 0.75 });
}

/** Drowned high-rises in the bay and the leaning ones on the peninsula. */
function drowned(ctx: WorldCtx) {
  const r = mulberry(23);
  const k = ctx.kit('#6f8290');
  const tower = (x: number, z: number, w: number, h: number, lean: number, pointed = false) => {
    const base = Math.min(ctx.h(x, z), 0.8) - 0.5;
    k.at({ x, y: base, z, ry: r() * 50 - 25, rz: lean }, (q) => {
      const c = ['#6f8290', '#8d8b84', '#5e7884', '#a29a8c'][Math.floor(r() * 4)]!;
      const H = h - base;
      if (pointed) {
        q.box(w, H, w, { c: '#cfc9b8', top: 0.12 });
        if (ctx.near) for (let y = 0.8; y < H - 0.6; y += 0.45) q.box(w * (1 - (0.88 * y) / H) * 1.04, 0.07, w * (1 - (0.88 * y) / H) * 1.04, { c: '#55646c', y, ao: 0 });
      } else {
        const solid = H * 0.72;
        q.box(w, solid, w * 0.85, { c });
        if (ctx.near) for (let y = 0.6; y < solid - 0.1; y += 0.34) q.box(w * 1.04, 0.07, w * 0.89, { c: '#3c4a56', y, ao: 0 });
        for (let y = solid; y < H; y += 0.42) {
          q.box(w * (1 - (y - solid) / H), 0.08, w * 0.7, { c: '#b4b0a4', y: y + 0.3, x: ((y - solid) / H) * w * 0.4 });
          for (const sx of [-0.4, 0.4]) if (r() < 0.6) q.box(0.07, 0.42, 0.07, { c: DARK, x: sx * w, y, ao: 0 });
        }
        if (ctx.near) overgrow(q, r, [[-w * 0.3, solid, w * 0.3], [w * 0.35, solid * 0.7, w * 0.45], [0.1, H - 0.2, 0], [w * 0.45, solid * 0.45, 0]], w * 0.3, 1.2);
      }
    });
  };
  // standing in the water of the bay
  for (const [x, z, w, h, lean] of [[-32.7, -3.6, 1.15, 5.6, 8], [-31.2, -5.6, 0.9, 4.0, -5], [-31.6, -1.4, 0.8, 3.0, 16], [-33.4, -8, 0.85, 3.4, -11], [-30.2, -2.6, 0.6, 2.0, 24]] as const) tower(x, z, w, h, lean);
  // the downtown on land
  for (const [x, z, w, h, lean] of [[-35.4, -4.4, 1.0, 5.0, 0], [-36.6, -6.4, 0.85, 3.6, 4], [-38.4, -2.6, 0.75, 2.8, -7], [-34.8, -0.6, 0.7, 2.4, 0]] as const) tower(x, z, w, h, lean);
  tower(-35.8, -2.2, 1.25, 6.4, 0, true);
  ctx.mesh(k, {}, { gloss: 0.25 });
}

/** The pale dome on its ring of columns, mirrored in a little pond. */
function palace(ctx: WorldCtx) {
  const x = -42.8;
  const z = -6;
  const y = ctx.h(x, z) - 0.05;
  const r = mulberry(3);
  const k = ctx.kit('#d8b48c');
  k.cyl(1.35, 1.45, 0.18, { c: '#b0a08a', n: 16 });
  k.ring(8, 1.02, (q) => {
    for (const s of [-0.16, 0.16]) q.cyl(0.075, 0.09, 1.25, { c: '#e2c09a', x: s, y: 0.18, n: 7 });
    q.box(0.55, 0.16, 0.3, { c: '#c99a74', y: 1.43 });
  });
  k.cyl(1.2, 1.2, 0.22, { c: '#e2c8a4', y: 1.55, n: 16, smooth: false });
  k.cyl(0.95, 1.02, 0.35, { c: '#caa47c', y: 1.77, n: 8, smooth: false });
  k.ball(1.0, { c: '#c0704a', y: 2.12, half: true, squash: 0.85, n: 16 });
  k.spire(0.1, 0.4, 6, { c: '#e2c09a', y: 2.93 });
  // colonnade wings, partly collapsed
  for (let i = 0; i < 16; i++) {
    const a = -2.2 + i * 0.16 + (i > 7 ? 3.1 : 0);
    if (i === 3 || i === 12) continue;
    const h = i % 5 === 4 ? 0.45 : 0.85;
    k.cyl(0.07, 0.08, h, { c: '#e2c09a', x: Math.sin(a) * 2.2, z: Math.cos(a) * 2.2, n: 6 });
    if (h > 0.6) k.box(0.42, 0.1, 0.2, { c: '#c99a74', x: Math.sin(a) * 2.2, y: h, z: Math.cos(a) * 2.2, ry: (a * 180) / Math.PI });
  }
  overgrow(k, r, [[0.6, 2.6, 0.55], [-0.85, 1.75, 0.6], [1.15, 1.7, -0.3], [-1.9, 0.9, -0.9], [2.0, 0.9, 0.7]], 0.3, 0.8);
  ctx.mesh(k, { x, y, z, ry: 40, s: 1.15 });
  const pond = ctx.kit(TURQ);
  pond.cyl(0.9, 0.9, 0.06, { c: '#3fb8b0', n: 18 });
  ctx.mesh(pond, { x: x - 2.3, y: ctx.h(x - 2.3, z + 1.2), z: z + 1.2 }, { gloss: 0.9 });
}

/** A ship of the Quen: high stern, ribbed red sails. */
function junk(c = '#8a5a3a'): Kit {
  const k = new Kit(c);
  k.extrude([[-1.2, 0.55], [-0.95, 0.05], [0.7, 0.0], [1.3, 0.5], [0.7, 0.42], [-0.6, 0.4]], 0.7, { c });
  k.box(0.55, 0.3, 0.72, { c: '#5a3a2a', x: -0.82, y: 0.45 }).roof(0.75, 0.22, 0.85, { c: '#2f6a70', x: -0.82, y: 0.75 });
  for (const [x, h, w] of [[-0.2, 1.7, 0.8], [0.55, 1.35, 0.6]] as const) {
    k.cyl(0.03, 0.04, h, { c: '#3a2a20', x, y: 0.4, n: 5 });
    for (let i = 0; i < 4; i++) k.box(0.04, h * 0.17, w * (1 - i * 0.08), { c: i % 2 ? '#c23a2c' : '#d8582f', x: x + 0.05, y: 0.75 + i * h * 0.18, z: 0.08, ao: 0 });
  }
  return k;
}

/** Legacy's Landfall: the Quen around the old monument, piers and ships. */
function landfall(ctx: WorldCtx) {
  const x = -37.6;
  const z = -0.6;
  const y = Math.max(0.2, ctx.h(x, z)) - 0.05;
  const r = mulberry(31);
  const k = ctx.kit(WHITE);
  // the monument: a tall column with a winged figure worn to a stump
  k.cyl(0.85, 0.95, 0.25, { c: CONCRETE, n: 8, smooth: false }).box(0.65, 0.55, 0.65, { c: WHITE, y: 0.25 });
  k.cyl(0.14, 0.24, 2.8, { c: '#d8d0ba', y: 0.8, n: 10 });
  k.box(0.42, 0.16, 0.42, { c: WHITE, y: 3.6 }).spire(0.14, 0.6, 5, { c: '#4a9a80', y: 3.76 });
  k.tris([[0, 4.0, 0], [0.5, 4.45, 0], [0.08, 4.2, 0], [0, 4.0, 0], [0.08, 4.2, 0], [0.5, 4.45, 0], [0, 4.0, 0], [-0.08, 4.2, 0], [-0.5, 4.45, 0], [0, 4.0, 0], [-0.5, 4.45, 0], [-0.08, 4.2, 0]], { c: '#4a9a80' });
  // tents and stilt huts with teal roofs and lanterns
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const d = 1.5 + r() * 0.7;
    const hx = Math.sin(a) * d;
    const hz = Math.cos(a) * d;
    if (!ctx.dry(x + hx, z + hz)) continue;
    k.at({ x: hx, y: ctx.h(x + hx, z + hz) - y - 0.05, z: hz, ry: (a * 180) / Math.PI }, (q) => {
      q.box(0.55, 0.34, 0.45, { c: i % 2 ? '#c9a77c' : WOOD }).eaves(0.85, 0.32, 0.72, { c: i % 3 ? '#2f8a86' : '#b8412f', y: 0.34, curl: 0.12 });
      q.windows(0.34, 0.2, 2, 1, { y: 0.08, z: -0.232, ry: 180, c: LAMP });
    });
  }
  ctx.mesh(k, { x, y, z }, { glow: 3 });
  const pier = ctx.kit(WOOD);
  for (const [px, pz, a, len] of [[-40.6, 0.4, -35, 3.2], [-38.6, 1.6, 8, 2.6]] as const) {
    pier.at({ x: px, z: pz, ry: a }, (q) => {
      q.box(0.5, 0.12, len, { c: WOOD, y: 0.18, z: len / 2 - 0.4 });
      for (let i = 0; i < len; i += 0.6) for (const sx of [-0.22, 0.22]) q.cyl(0.05, 0.06, 0.6, { c: '#4a3224', x: sx, y: -0.35, z: i - 0.3, n: 5 });
      q.ball(0.07, { c: LAMP, y: 0.55, z: len - 0.5, glow: 1.6, n: 6 });
    });
  }
  ctx.mesh(pier, {}, { glow: 3 });
  for (const [sx, sz, ry, s] of [[-42.6, 3.2, 130, 1.1], [-39.6, 5.4, 60, 0.95], [-45, 0.6, 20, 0.85]] as const) {
    const m = ctx.mesh(junk(), { x: sx, y: -0.08, z: sz, ry, s }, { thin: 0.3 });
    ctx.tick((t) => {
      m.position.y = -0.08 + Math.sin(t * 1.1 + sx) * 0.05;
      m.rotation.z = Math.sin(t * 0.8 + sz) * 0.04;
    });
  }
  if (ctx.near) ctx.fire({ x: x + 0.9, z: z + 0.8, size: 0.25 });
}

/** A redwood of the old grove, about one unit tall before scaling. */
function redwood(): Kit {
  const k = new Kit('#8a4630');
  k.cyl(0.03, 0.075, 0.8, { c: '#8a4630', n: 6, ao: 0.4 });
  for (const [y, r, c] of [[0.36, 0.17, '#1c4226'], [0.54, 0.15, '#245032'], [0.7, 0.12, '#2e5e38'], [0.84, 0.085, '#3c6e40']] as const) k.cone(r, 0.24, { c, y, n: 7, ao: 0.5 });
  return k;
}

/** Memorial Grove: giant trees around a timber hall, banners and fire bowls. */
function grove(ctx: WorldCtx) {
  const x = -14;
  const z = -29;
  const y = ctx.h(x, z) - 0.1;
  const r = mulberry(7);
  const k = ctx.kit('#8a4630');
  for (let i = 0; i < 11; i++) {
    const a = 0.75 + (i / 11) * (Math.PI * 2 - 1.5);
    const d = 3.1 + r() * 0.7;
    const h = 5 + r() * 2.6;
    const tx = Math.sin(a) * d;
    const tz = Math.cos(a) * d;
    k.at({ x: tx, y: ctx.h(x + tx, z + tz) - y - 0.2, z: tz }, (q) => {
      q.cyl(0.2, 0.48, h * 0.8, { c: i % 2 ? '#8a4630' : '#9a5236', n: 8, smooth: false, ao: 0.35 });
      for (let j = 0; j < 4; j++) q.crown(1.05 - j * 0.2, { c: '#153a24', tip: '#57894a', y: h * (0.5 + j * 0.15), squash: 0.6, seed: i * 4 + j, n: ctx.near ? 1 : 0 });
    });
  }
  // the hall
  k.box(2.3, 0.2, 1.7, { c: '#7a6a5a' }).box(1.7, 0.75, 1.1, { c: WOOD, y: 0.2 }).eaves(2.6, 1.0, 1.9, { c: '#8a2f2a', y: 0.95, curl: 0.25 });
  k.box(1.0, 0.35, 0.6, { c: WOOD, y: 1.65 }).eaves(1.5, 0.7, 1.1, { c: '#8a2f2a', y: 2.0, curl: 0.2 });
  k.windows(1.3, 0.5, 4, 1, { y: 0.32, z: 0.56, c: LAMP });
  for (const s of [1, -1]) {
    k.tube([[s * 1.3, 0.2, 0.9], [s * 1.5, 1.6, 1.0], [s * 1.0, 2.6, 0.9]], (t) => 0.13 - 0.09 * t, { c: '#e2d6bc' });
    k.cyl(0.05, 0.06, 2.1, { c: '#3a2a22', x: s * 1.9, z: 1.7, n: 5 });
    k.box(0.55, 1.1, 0.05, { c: s > 0 ? '#c2352f' : '#2f8a86', x: s * 1.9, y: 0.85, z: 1.76, ao: 0 });
    k.cyl(0.24, 0.14, 0.18, { c: DARK, x: s * 0.9, y: 0.2, z: 2.0, n: 8 });
  }
  ctx.mesh(k, { x, y, z }, { glow: 3, leaf: 0.6 });
  for (const s of [1, -1]) ctx.fire({ x: x + s * 0.9, z: z + 2.0, y: 0.3, size: 0.3 });
}

/** Plainsong: white dishes on stalks like great blossoms, over fields and round huts. */
function plainsong(ctx: WorldCtx) {
  const X = 14;
  const Z = -4;
  const k = ctx.kit(WHITE);
  const bowls = ctx.kit(WHITE);
  const dishes: [number, number, number, number, number][] = [[0, 0, 5.0, 2.1, 0], [3.4, -1.8, 3.2, 1.3, 35], [-3.2, -1.4, 3.6, 1.45, -30], [2.4, 2.8, 2.2, 0.9, 55], [-2.8, 2.6, 2.5, 1.0, -55]];
  for (const [dx, dz, h, rad, ry] of dishes) {
    const x = X + dx;
    const z = Z + dz;
    k.at({ x, y: ctx.h(x, z) - 0.15, z, ry }, (q) => {
      q.cyl(rad * 0.09, rad * 0.2, h, { c: '#8a948a', n: 8 });
      for (let i = 0; i < 3; i++) q.beam([Math.sin(i * 2.1) * rad * 0.55, 0, Math.cos(i * 2.1) * rad * 0.55], [0, h * 0.55, 0], rad * 0.08, { c: '#6c766e' });
      if (fine) q.tube([[0, 0.3, 0.2], [rad * 0.22, h * 0.45, 0.02], [-rad * 0.12, h * 0.75, 0.1], [0, h, 0.05]], rad * 0.05, { c: MOSS, n: 4 });
    });
    bowls.at({ x, y: ctx.h(x, z) - 0.15, z, ry }, (q) => {
      q.at({ y: h, rx: 38 }, (d) => {
        // the bowl, petal by petal
        d.lathe([[0.05, 0], [rad * 0.5, rad * 0.1], [rad * 0.85, rad * 0.28], [rad, rad * 0.46]], { c: WHITE, n: fine ? 16 : 8, smooth: false, open: true });
        d.lathe([[0.05, 0.05], [rad * 0.3, rad * 0.11], [rad * 0.56, rad * 0.2]], { c: '#e07ab4', n: fine ? 16 : 8, smooth: false, open: true });
        if (fine) d.at({ y: rad * 0.46 - rad }, (c) => c.at({ rx: 90, y: rad, z: -rad }, (e) => e.hoop(rad, rad * 0.035, { c: '#b8c4bc', n: 24 })));
        for (let i = 0; i < 8 && fine; i++) {
          const a = (i / 8) * Math.PI * 2;
          d.beam([Math.sin(a) * rad * 0.95, rad * 0.44, Math.cos(a) * rad * 0.95], [0, rad * 0.75, 0], rad * 0.03, { c: '#8a948a' });
        }
        d.ball(rad * 0.14, { c: '#ffd25a', y: rad * 0.66, glow: 1.1, n: fine ? 8 : 5 });
      });
    });
  }
  // round huts with thatch
  for (let i = 0; i < (ctx.near ? 13 : 0); i++) {
    const a = i * 2.4;
    const d = 1.4 + (i % 4) * 0.75;
    const x = X + Math.sin(a) * d;
    const z = Z + Math.cos(a) * d * 0.8 + 0.7;
    k.at({ x, y: ctx.h(x, z) - 0.06, z, ry: (a * 180) / Math.PI }, (q) => {
      q.cyl(0.3, 0.32, 0.34, { c: '#c8a47a', n: 9 }).cone(0.48, 0.46, { c: i % 3 ? '#b8943f' : '#9a5a86', y: 0.34, n: 9, smooth: false });
      q.windows(0.2, 0.2, 1, 1, { y: 0.06, z: 0.33, c: LAMP });
    });
  }
  // terraced fields, striped
  if (ctx.near)
    for (const [fx, fz, c] of [[-5.2, 2.2, '#d8a83a'], [-4.6, 4.4, '#9ab84a'], [4.8, 2.4, '#b86ab0'], [5.2, 0.2, '#e0c050'], [0.4, 5.0, '#86a83c']] as const)
      for (let i = 0; i < 6; i++) {
        const x = X + fx + (i - 2.5) * 0.3;
        for (let j = -3; j <= 3; j++) k.box(0.18, 0.18, 0.26, { c: i % 2 ? c : '#5c8a34', x, y: ctx.h(x, Z + fz + j * 0.27) - 0.05, z: Z + fz + j * 0.27, ao: 0.2 });
      }
  ctx.mesh(k, {}, { glow: 3 });
  ctx.mesh(bowls, {}, { glow: 3, side: DoubleSide, gloss: 0.2 });
}

/** The base: a hatch of the old builders set into a mountain flank. */
function base(ctx: WorldCtx) {
  const x = 20;
  const z = -18;
  const y = ctx.h(x, z) - 0.1;
  const r = mulberry(29);
  const k = ctx.kit('#777c80');
  k.rock(2.3, { c: '#8a8880', x: 0, y: -0.2, z: -1.8, seed: 3, squash: 1.0 });
  k.rock(1.4, { c: '#7c7c76', x: -2.1, y: -0.2, z: -0.7, seed: 8 }).rock(1.3, { c: '#94908a', x: 2.1, y: -0.2, z: -0.8, seed: 5 });
  k.box(2.4, 2.0, 0.8, { c: '#566068', z: 0.1, top: 0.8 });
  k.cyl(0.85, 0.85, 0.2, { c: DARK, y: 0.95, z: 0.55, rx: 90, n: 8, smooth: false });
  k.at({ y: 0.2, z: 0.68 }, (q) => q.hoop(0.75, 0.08, { c: WHITE, n: 8 }));
  k.box(0.08, 1.25, 0.05, { c: TURQ, y: 0.33, z: 0.7, glow: 1.5, ao: 0 });
  for (const s of [1, -1]) k.box(0.14, 1.4, 0.14, { c: TURQ, x: s * 1.02, y: 0.2, z: 0.5, glow: 1.0, ao: 0 });
  for (let i = 0; i < 3; i++) k.box(2.0 - i * 0.15, 0.14, 0.36, { c: CONCRETE, y: -0.12 * i, z: 0.75 + i * 0.34 });
  // an old mast with a small dish on top
  k.cyl(0.05, 0.1, 2.4, { c: DARK, x: -1.0, y: 1.8, z: -1.2, n: 6 });
  k.lathe([[0.04, 0], [0.55, 0.22]], { c: WHITE, x: -1.0, y: 4.1, z: -1.2, n: 12, rx: 35, open: true });
  overgrow(k, r, [[-1.2, 1.9, 0], [1.3, 1.7, 0.1], [0.4, 2.3, -0.6], [-2.2, 1.0, 0.1], [2.3, 0.9, 0.1]], 0.45, 1.0);
  ctx.mesh(k, { x, y, z }, { glow: 3, gloss: 0.15 });
  ctx.glow({ x, y: y + 1.1, z: z + 1.3, color: TURQ, size: 1.6, power: 0.35, pulse: 0.3 });
}

/** Las Vegas under the dunes: tower tops, a cracked dome, a leaning wheel and lights in the pools. */
function vegas(ctx: WorldCtx) {
  const X = 33;
  const Z = 9;
  const r = mulberry(41);
  const k = ctx.kit('#c9b498');
  const tower = (dx: number, dz: number, w: number, h: number, c: string, neon: string, lean: number, top: number) => {
    const x = X + dx;
    const z = Z + dz;
    k.at({ x, y: ctx.h(x, z) - 0.5, z, rz: lean, ry: r() * 40 - 20 }, (q) => {
      q.box(w, h, w * 0.7, { c });
      if (ctx.near) for (let i = 0; i < Math.floor(h / 0.36) - 1; i++) q.windows(w * 0.86, 0.3, 4, 1, { y: 0.55 + i * 0.36, z: w * 0.352, c: r() < 0.7 ? neon : '#4a4652', glow: r() < 0.6 ? 0.9 : 0, size: w * 0.11 });
      for (const sx of [-w / 2, w / 2]) q.box(0.07, h, 0.07, { c: neon, x: sx, z: w * 0.36, glow: 1.2, ao: 0 });
      if (top === 0) q.ball(w * 0.52, { c: '#c89a4a', y: h, half: true, n: 12, squash: 0.9 }).spire(0.08, 0.7, 5, { c: neon, y: h + w * 0.45, glow: 1.4 });
      else if (top === 1) q.cyl(w * 0.7, w * 0.5, 0.35, { c: WHITE, y: h, n: 12 }).cyl(w * 0.72, w * 0.72, 0.08, { c: neon, y: h + 0.18, n: 12, glow: 1.3 }).spire(0.07, 0.9, 5, { c: DARK, y: h + 0.35 });
      else q.spire(w * 0.6, w * 0.8, 4, { c: '#8a4a3a', y: h });
    });
  };
  tower(-1.8, -1.2, 1.1, 4.4, '#d8c4a0', '#ff4fb0', 0, 0);
  tower(0.3, -2.2, 0.8, 5.8, '#b8a890', TURQ, 0, 1);
  tower(2.0, -0.8, 1.2, 3.2, '#c8ac88', '#ffb040', -9, 2);
  tower(-3.0, 0.9, 0.8, 2.4, '#a89880', TURQ, 14, 2);
  tower(2.9, 1.6, 0.7, 2.2, '#d0b896', '#ff4fb0', -16, 0);
  // half buried glass dome
  const dx = X - 0.2;
  const dz = Z + 1.0;
  k.at({ x: dx, y: ctx.h(dx, dz) - 0.35, z: dz }, (q) => {
    q.ball(1.55, { c: '#3f7c8c', half: true, squash: 0.85, n: 14 });
    for (let i = 0; i < 8 && fine; i++) q.at({ ry: i * 22.5 }, (c) => c.tube(Array.from({ length: 9 }, (_, j) => [Math.cos((j / 8) * Math.PI) * 1.58, Math.sin((j / 8) * Math.PI) * 1.34, 0] as P3), 0.045, { c: '#e2b050', n: 4 }));
    q.cyl(1.66, 1.72, 0.3, { c: '#d8c4a0', n: 16 });
    q.ball(0.18, { c: '#ffd870', y: 1.36, glow: 2, n: 8 });
  });
  // sand drifts against everything
  for (const [sx, sz, s] of [[-2.2, -0.2, 1.3], [1.0, -1.4, 1.1], [2.6, 0.1, 1.0], [-1.2, 1.9, 0.9], [1.7, 1.9, 1.1], [0, -3, 1.3]] as const)
    k.crown(s * 0.8, { c: '#c99a5c', tip: '#ecd29a', x: X + sx, y: ctx.h(X + sx, Z + sz) - 0.45, z: Z + sz, squash: 0.45, lumps: 0.15, seed: Math.round(s * 10), ao: 0.15 });
  ctx.mesh(k, {}, { glow: 3, gloss: 0.3 });
  // the wheel, leaning in the sand
  const w = ctx.kit(WHITE);
  w.at({ y: -2.0 }, (q) => {
    q.hoop(2.0, 0.08, { c: WHITE, n: fine ? 36 : 14 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      q.beam([0, 2, 0], [Math.cos(a) * 2, 2 + Math.sin(a) * 2, 0], 0.04, { c: '#a8a89a' });
      if (fine && i % 4 !== 1) q.ball(0.17, { c: i % 2 ? '#ff4fb0' : TURQ, x: Math.cos(a) * 2.02, y: 1.83 + Math.sin(a) * 2.02, glow: 0.9, n: 6 });
    }
  });
  const wy = ctx.h(X - 4.4, Z - 1.4);
  ctx.mesh(w, { x: X - 4.4, y: wy + 1.4, z: Z - 1.4, ry: 15, rz: 11 }, { glow: 3 });
  // water lights: glowing pools and slow fountains of light
  const p = ctx.kit(TURQ);
  for (const [px, pz, rad] of [[-2.4, 2.8, 0.8], [0.4, 3.4, 1.1], [3.0, 3.0, 0.7]] as const) {
    const x = X + px;
    const z = Z + pz;
    p.cyl(rad + 0.14, rad + 0.18, 0.2, { c: '#d8c4a0', x, y: ctx.h(x, z) - 0.1, z, n: fine ? 16 : 8 });
    p.cyl(rad, rad, 0.22, { c: TURQ, x, y: ctx.h(x, z) - 0.1, z, n: fine ? 16 : 8, glow: 0.45 });
    if (fine) ctx.plume({ x, y: ctx.h(x, z), z, color: '#7af4ff', n: 8, height: 1.8, size: [0.2, 0.5], alpha: 0.55, add: true, glow: 1.4, spread: rad * 0.6, life: 2.2 });
  }
  ctx.mesh(p, {}, { glow: 2.5, gloss: 0.6 });
  ctx.glow({ x: X, y: ctx.h(X, Z) + 2.2, z: Z, color: '#ff6ac0', size: 4, power: 0.28, pulse: 0.25 });
  for (const [bx, bz, c] of [[-1.8, -1.2, '#ff4fb0'], [0.3, -2.2, TURQ]] as const) ctx.beam({ x: X + bx, z: Z + bz, y: 4.5, color: c, height: 7, r: 0.07, power: 0.55 });
}

/** The Carja gate at the head of the red valley. */
function daunt(ctx: WorldCtx) {
  const x = 43.5;
  const z = -1;
  const y = ctx.h(x, z) - 0.1;
  const k = ctx.kit('#c8a47c');
  for (const s of [1, -1]) {
    k.tower(0.55, 2.9, { z: s * 1.25, n: 8, c: '#c8a47c' });
    k.cone(0.82, 0.9, { c: '#a8342a', z: s * 1.25, y: 2.9, n: 8, smooth: false });
    k.spire(0.06, 0.7, 5, { c: '#e0ac40', z: s * 1.25, y: 3.75 });
    k.wall([[0, s * 1.7], [-0.5, s * 3.2]], 1.0, 0.3, {});
    k.box(0.05, 1.1, 0.55, { c: '#a8342a', x: -0.6, y: 1.2, z: s * 1.25, ao: 0 });
  }
  k.box(0.6, 0.6, 1.8, { y: 1.55 }).eaves(1.1, 0.55, 2.1, { c: '#a8342a', y: 2.15 });
  k.windows(1.3, 0.3, 4, 1, { x: -0.31, y: 1.7, ry: -90, c: LAMP });
  // tents of the frontier camp
  for (const [tx, tz] of [[-2.0, 0.9], [-2.6, -0.6], [-1.7, -1.7]] as const) k.roof(0.9, 0.55, 0.7, { c: '#d8b888', x: tx, y: ctx.h(x + tx, z + tz) - y, z: tz });
  ctx.mesh(k, { x, y, z, ry: -8 }, { glow: 3 });
  ctx.fire({ x: x - 1.8, z: z + 0.1, size: 0.35 });
}

/** Burning Shores: broken film city on islands, a fallen sign, studio water tanks and lava. */
function hollywood(ctx: WorldCtx) {
  const r = mulberry(53);
  const k = ctx.kit(WHITE);
  const g = (x: number, z: number) => ctx.h(x, z);
  // towers, snapped
  for (const [x, z, w, h, lean] of [[1.2, 33.6, 1.0, 4.4, 7], [3.6, 34.4, 0.85, 3.2, -10], [2.2, 36.6, 0.7, 2.2, 18], [4.4, 36.0, 0.65, 2.8, 0], [-6.2, 33.8, 0.8, 2.6, -14], [10, 38.2, 0.7, 2.0, 24]] as const) {
    if (x === 10) continue;
    k.at({ x, y: g(x, z) - 0.3, z, rz: lean, ry: r() * 60 }, (q) => {
      q.box(w, h * 0.65, w * 0.8, { c: r() > 0.5 ? '#8a8690' : '#b8a898' });
      if (ctx.near) for (let y = 0.4; y < h * 0.6; y += 0.36) q.box(w * 1.04, 0.07, w * 0.84, { c: '#46424e', y, ao: 0 });
      for (let y = h * 0.65; y < h; y += 0.4) q.box(w * 0.9, 0.07, w * 0.7, { c: '#c0b8a8', y: y + 0.3 }).box(0.07, 0.4, 0.07, { c: DARK, x: w * 0.35, y, ao: 0 }).box(0.07, 0.4, 0.07, { c: DARK, x: -w * 0.35, y, ao: 0 });
      if (ctx.near) overgrow(q, r, [[w * 0.3, h * 0.65, w * 0.3], [-w * 0.4, h * 0.3, w * 0.42]], w * 0.32, 0.9);
    });
  }
  // the old picture palace with its green roof
  k.at({ x: -0.4, y: g(-0.4, 36) - 0.1, z: 36, ry: -15 }, (q) => {
    q.box(1.8, 0.9, 1.3, { c: '#d8b08a' });
    for (let i = 0; i < 6; i++) q.cyl(0.07, 0.08, 0.75, { c: WHITE, x: -0.75 + i * 0.3, z: 0.76, n: 7 });
    q.box(1.9, 0.16, 0.45, { c: '#c23a5c', y: 0.78, z: 0.74 }).eaves(2.2, 0.7, 1.7, { c: '#2f8a76', y: 0.95, curl: 0.3 });
    q.windows(1.4, 0.3, 5, 1, { y: 0.2, z: 0.66, c: LAMP });
  });
  // white slabs of a fallen sign on the headland
  for (let i = 0; i < 7; i++) {
    const x = 0.2 + i * 0.62;
    const z = 32.2 + Math.sin(i) * 0.15;
    if (i === 4) k.box(0.45, 0.14, 1.0, { c: WHITE, x, y: g(x, z + 0.4), z: z + 0.4, ry: 20 });
    else k.box(0.42, 0.95, 0.12, { c: WHITE, x, y: g(x, z) - 0.1, z, rz: (r() - 0.5) * 16, ry: (r() - 0.5) * 14 });
  }
  // studio water tank on stilts
  k.at({ x: 9.4, y: g(9.4, 36.6) - 0.1, z: 36.6 }, (q) => {
    for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] as const) q.beam([a * 1.3, 0, b * 1.3], [a, 1.6, b], 0.09, { c: DARK });
    q.cyl(0.65, 0.65, 0.8, { c: '#b0685a', y: 1.6, n: 12 }).cone(0.75, 0.4, { c: DARK, y: 2.4, n: 12 });
  });
  ctx.mesh(k, {}, { glow: 3 });
  for (const [x, z] of [[8.6, 40], [11.4, 38.2]] as const) ctx.plume({ x, y: g(x, z), z, color: '#c8c0c8', n: 10, height: 3.4, size: [0.3, 1.2], alpha: 0.4, drift: [1.4, -0.3] });
  const top = g(10, 39);
  ctx.plume({ x: 10, y: top + 0.3, z: 39, color: '#4a3c48', hot: '#ff8a3a', n: 14, height: 6, size: [0.6, 2.2], alpha: 0.7, drift: [2, -0.5] });
  ctx.glow({ x: 10, y: top + 0.5, z: 39, color: '#ff6a20', size: 2.6, power: 0.8, pulse: 0.3 });
  ctx.fall([[10, top + 0.1, 39.6], [10.2, g(10.2, 40.6) + 0.1, 40.6], [10.6, g(10.6, 42) + 0.05, 42], [11, 0.1, 43.4]], { w: 0.55, color: '#ff6414', glow: 1.8, speed: 0.6 });
}

/** The red blight: thorny tendrils with glowing pustules. */
function blight(ctx: WorldCtx) {
  const r = mulberry(66);
  const k = ctx.kit('#5a1420');
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const d = 0.25 + (i % 5) * 0.38;
    const x = 23 + Math.sin(a) * d;
    const z = 21 + Math.cos(a) * d;
    const y = ctx.h(x, z) - 0.1;
    const h = 0.7 + r() * 1.5 - d * 0.25;
    k.tube([[x, y, z], [x + Math.sin(a) * 0.3, y + h * 0.65, z + Math.cos(a) * 0.3], [x + Math.sin(a) * 0.1, y + h, z + Math.cos(a) * 0.75]], (t) => 0.14 * (1 - t) + 0.02, { c: i % 2 ? '#7a1a28' : '#4a1020', n: 5 });
    k.ball(0.09 + r() * 0.08, { c: '#ff2a3c', x: x + Math.sin(a) * 0.3, y: y + h * 0.65, z: z + Math.cos(a) * 0.3, glow: 1.6, n: 7 });
  }
  ctx.mesh(k, {}, { glow: 2.4, gloss: 0.4 });
  ctx.glow({ x: 23, y: ctx.h(23, 21) + 0.6, z: 21, color: '#ff2a3c', size: 2.4, power: 0.4, pulse: 0.5 });
}

/** Granite dome with a sheer face and the high fall into the valley. */
function yosemite(ctx: WorldCtx) {
  const k = ctx.kit('#c4c0b4');
  const y = ctx.h(-10, -7.5) - 1.4;
  k.lathe([[2.3, 0], [1.9, 1.6], [1.55, 2.8], [1.0, 3.6], [0.05, 4.0]], { c: '#bcb8ac', n: 11, smooth: false, sweep: 200, rz: 0, ry: -10, tip: '#e8e2d2' });
  k.box(3.7, 2.8, 0.12, { c: '#d6d0c0', y: 0, x: 0.12, ry: 80, top: 0.55, ao: 0.4 });
  ctx.mesh(k, { x: -10, y, z: -7.5 });
  // the fall from the northern wall
  let z = -12.5;
  while (z > -17 && ctx.h(-13.5, z) < 3.8) z -= 0.15;
  const top = ctx.h(-13.5, z);
  const floor = ctx.h(-13.5, -11.6);
  ctx.fall([[-13.5, top + 0.1, z + 0.15], [-13.5, top * 0.82 + floor * 0.18, z + 0.8], [-13.5, floor + 0.1, z + 1.3]], { w: 0.55, speed: 2.6 });
  ctx.plume({ x: -13.5, y: floor, z: z + 1.4, color: '#f2fbff', n: 6, height: 0.9, size: [0.3, 0.9], alpha: 0.5, life: 1.6 });
}

function plants(ctx: WorldCtx) {
  // blossoming trees of the coast in three colours
  const tree = (c: string, tip: string, seed: number) => {
    const k = new Kit(c);
    k.cyl(0.025, 0.045, 0.5, { c: '#5a3a34', n: 4, ao: 0 });
    k.crown(0.33, { c, tip, y: 0.36, squash: 0.62, seed });
    k.crown(0.2, { c, tip, x: 0.2, y: 0.56, z: 0.08, squash: 0.7, seed: seed + 4, n: 0 });
    return k;
  };
  ctx.plant(tree('#8c1c5c', '#f368b4', 3), { mask: 'magenta', n: 1100, size: [0.5, 1.1] });
  ctx.plant(tree('#5a2a86', '#b887e6', 8), { mask: 'magenta', n: 450, size: [0.45, 0.95], seed: 2 });
  // grass plumes and blossom tufts
  const tuft = (a: string, b: string) => {
    const k = new Kit(a);
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(i * 1.26) * 0.3;
      const z = Math.cos(i * 1.26) * 0.3;
      k.tris([[x * 0.2 - 0.09, 0, z * 0.2], [x * 0.2 + 0.09, 0, z * 0.2], [x, 0.7 + (i % 3) * 0.14, z], [x * 0.2 + 0.09, 0, z * 0.2], [x * 0.2 - 0.09, 0, z * 0.2], [x, 0.7 + (i % 3) * 0.14, z]], { c: a, tip: b, ao: 0 });
    }
    return k;
  };
  ctx.plant(tuft('#b02878', '#ff8ac8'), { mask: 'bloom', n: 2400, size: [0.25, 0.45] });
  const grassland = (x: number, z: number) => (x < 0 && x > -36 && z > -22 && z < 26 ? 1 : 0);
  ctx.plant(tuft('#6a3a8a', '#d8a0e0'), { n: 2600, size: [0.22, 0.42], area: (x, z) => grassland(x, z) * (Math.sin(x * 0.9) * Math.cos(z * 0.7) > 0.25 ? 1 : 0), maxSlope: 0.6, maxH: 2.5 });
  ctx.plant('pine', { mask: 'wald', n: 5200, size: [0.4, 0.9], tint: ['#ffffff', '#d8f0c8', '#b8d8c8'], maxH: 6 });
  ctx.plant('jungle', { mask: 'jungle', n: 2400, size: [0.45, 0.95] });
  ctx.plant('palm', { mask: 'river', n: 450, size: [0.55, 1.1], area: (x, z) => (x - z * 0.7 < -6 ? 1 : 0) });
  ctx.plant(redwood(), { mask: 'redwood', n: 2200, size: [0.8, 2.2] });
  ctx.plant('broad', { mask: 'river', n: 700, size: [0.3, 0.6], tint: ['#ffffff', '#d0f0b0'], area: (x, z) => (x - z * 0.7 >= -6 ? 1 : 0) });
  ctx.plant('snowpine', { n: 500, size: [0.35, 0.75], area: (_x, z) => (z < -22 ? 1 : 0), minH: 4, maxH: 6.4, maxSlope: 1.4 });
  const dry = (x: number, z: number) => (x + z * 0.6 > 14 && Math.hypot(x - 33, z - 9) > 5 ? 1 : 0);
  ctx.plant('bush', { n: 900, size: [0.22, 0.5], area: dry, maxSlope: 0.7, tint: ['#e8e090', '#c0d870', '#e0a0b0'] });
  ctx.plant('cactus', { n: 200, size: [0.35, 0.7], area: dry, maxSlope: 0.5 });
  ctx.plant('boulder', { n: 260, size: [0.12, 0.4], area: dry, maxSlope: 1.2, tint: ['#ffd0a0', '#eaa878'] });
  ctx.plant('palm', { n: 90, size: [0.6, 1.0], area: (x, z) => (Math.hypot(x - 33, z - 10) > 3.6 && Math.hypot(x - 33, z - 10) < 6 ? 1 : 0) });
}

function machines(ctx: WorldCtx) {
  const walk = (m: { object: import('three').Group; tick: (t: number) => void }, path: P3[], speed: number, offset = 0) => {
    ctx.put(m.object, true);
    ctx.tick((t) => m.tick(t + offset * 17));
    ctx.travel(m.object, path, { speed, ground: true, offset });
  };
  // the hero crosses the violet grass of the great valley
  walk(mossback(ctx.air, { s: 1.0, speed: 0.34 }), [[-17, 0, 2.5], [-12.5, 0, 5.5], [-12, 0, 9], [-16.5, 0, 8], [-22, 0, 1], [-22.5, 0, -3]], 0.34);
  if (!ctx.near) return;
  for (const [x, z, o, s] of [[-20, 12, 0, 0.9], [-17.5, 14, 0.35, 0.72], [-22.5, 14.5, 0.7, 0.8], [-25, -3, 0.2, 0.85], [-5, -19, 0.5, 0.85], [6, 3, 0.8, 0.9], [8, 5.5, 0.1, 0.7]] as const)
    walk(leafhorn(ctx.air, { s, speed: 0.4 }), [[x - 1.8, 0, z], [x, 0, z + 1.6], [x + 2, 0, z + 0.4], [x + 0.4, 0, z - 1.6]], 0.4, o);
  for (const [x, z, o] of [[-23.5, 17, 0], [-20.5, 21, 0.45]] as const)
    walk(shellback(ctx.air, { s: 0.95, speed: 0.22 }), [[x - 0.8, 0, z - 1.4], [x + 0.8, 0, z + 0.2], [x + 0.6, 0, z + 1.4], [x - 0.8, 0, z + 0.2]], 0.22, o);
  const fly: [number, number, number, P3[]][] = [
    [1.0, 0, 2.6, [[-38, 11, 6], [-28, 12.5, 12], [-20, 11.5, 2], [-30, 12, -9], [-42, 12.5, -3]]],
    [0.7, 0.4, 2.2, [[10, 11, -22], [24, 12, -24], [28, 10.5, -10], [14, 11, -10]]],
    [0.6, 0.7, 2.4, [[-22, 8, 30], [-12, 9, 40], [-18, 10, 48], [-28, 9, 40]]],
  ];
  for (const [s, offset, speed, path] of fly) {
    const g = sailwing(ctx.air, { s, sail: s < 0.8 ? '#7a3f8e' : '#2f8f8a' });
    ctx.put(g.object, true);
    ctx.tick((t) => g.tick(t + offset * 9));
    ctx.travel(g.object, path, { speed, bank: 0.45, offset });
  }
  const coil = dunecoil(ctx.air, { s: 0.85 });
  ctx.pose(coil.object, { x: 20, z: 19, ry: -40, y: ctx.h(20, 19) - 0.1 });
  ctx.put(coil.object, true);
  ctx.tick(coil.tick);
}

/** Lightning over the ocean and rain, only while the storm mood is on. */
function storm(ctx: WorldCtx) {
  if (!ctx.near) return;
  const rain = ctx.weather({ kind: 'rain', amount: 1.1, x: -24, z: 6, reach: 38, height: 22 });
  const bolts: import('three').Mesh[] = [];
  const at = new Vector3();
  for (const [x, z] of [[-48, 8], [-36, 22], [-50, -22]] as const) {
    const k = new Kit('#e8f0ff');
    const r = mulberry(Math.round(x * z) & 1023);
    let p: P3 = [0, 17, 0];
    while (p[1] > 0) {
      const q: P3 = [p[0] + (r() - 0.5) * 2.6, p[1] - 2.4, p[2] + (r() - 0.5) * 1.2];
      k.tube([p, q], 0.09, { glow: 1, n: 3 });
      if (r() < 0.3) k.tube([q, [q[0] + (r() - 0.5) * 4, q[1] - 2.5, q[2]]], 0.04, { glow: 1, n: 3 });
      p = q;
    }
    at.set(x, 0, z);
    const m = ctx.mesh(k, { x: at.x, y: 0, z: at.z }, { glow: 6, noHaze: true });
    m.visible = false;
    bolts.push(m);
  }
  ctx.tick((t) => {
    const c = ctx.air.uSunColor.value;
    const on = c.r + c.g + c.b < 3;
    if (rain) rain.visible = on;
    bolts.forEach((b, i) => {
      const u = (t * (0.31 + i * 0.07) + i * 0.37) % 1;
      b.visible = on && (u < 0.05 || (u > 0.08 && u < 0.11));
    });
  });
}

const build: SceneBuilder = (ctx) => {
  fine = ctx.near;
  bridge(ctx);
  drowned(ctx);
  palace(ctx);
  landfall(ctx);
  grove(ctx);
  plainsong(ctx);
  base(ctx);
  vegas(ctx);
  daunt(ctx);
  hollywood(ctx);
  yosemite(ctx);
  if (ctx.near) blight(ctx);
  machines(ctx);
  plants(ctx);
  storm(ctx);

  ctx.weather({ kind: 'petals', amount: 0.7, x: -26, z: 4, reach: 20, height: 7 });
  ctx.weather({ kind: 'sand', amount: 0.35, x: 32, z: 16, reach: 16, height: 4 });
  ctx.clouds({ y: 18, n: 6, reach: 68, alpha: 0.3 });
  ctx.birds({ x: -38, y: 9, z: -8, n: 18, r: 7, color: '#f2f4f4' });
  ctx.birds({ x: -13, y: 10, z: -27, n: 10, r: 6, color: '#3a2e3a' });
};
export default build;
