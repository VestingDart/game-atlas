import { AdditiveBlending, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, type ShaderMaterial as Mat } from 'three';
import { floraGeometry } from '../../engine/flora';
import { bridge, sailship } from '../../engine/models';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';

type P2 = readonly [number, number];
type P3 = [number, number, number];

const VEN: P2 = [13, -26];
/** Venice is drawn a size up, it is the hero of the sheet. */
const SV = 1.28;
const FLO: P2 = [-9, 15];
const GIM: P2 = [-23, 24];
const MON: P2 = [-9, 31];
const FOR: P2 = [10, 4];

const TILE = '#a8482c';
const TILE2 = '#8f3b27';
const STONE = '#a99c85';
const MARBLE = '#ddd5c2';
const BRICK = '#b97352';
const LEAD = '#8d989c';
const GOLD = '#d9a83c';
const LAMP = '#ffb65a';
const WOOD = '#5b4431';

/** 0 by day, 1 in the carnival night. Read from the light itself so that it follows the mood change. */
const night = (ctx: WorldCtx) => Math.min(1, Math.max(0, (1.6 - (ctx.air.uSunColor.value.r + ctx.air.uSunColor.value.g)) / 0.8));

/** Adds a mesh whose windows glimmer by day and burn at night. */
function lit(ctx: WorldCtx, k: Kit, at: Parameters<WorldCtx['mesh']>[1], day = 0.5, dark = 3.6): Mesh {
  const m = ctx.mesh(k, at, { glow: day });
  const u = (m.material as Mat).uniforms['uGlow']!;
  ctx.tick(() => (u.value = day + (dark - day) * night(ctx)));
  return m;
}

// ------------------------------------------------------------------ Venice

/** Venice is laid out in its own coordinates around VEN, y = 0 is the lagoon. */
const OUTLINE: P2[] = [[-9.8, -0.6], [-8.4, -3.6], [-4.2, -5.3], [0.6, -4.8], [4.6, -5.4], [8.4, -3.4], [9.8, -0.4], [9.4, 2.6], [7.4, 4.9], [2.4, 5.3], [-1.2, 4.3], [-4.6, 4.8], [-7.6, 3.2], [-9.4, 1.6]];
const CANAL: P2[] = [[-9.8, -2.6], [-7, -3.2], [-4.4, -2.7], [-2.6, -1.4], [-1.5, 0.1], [-2.2, 1.7], [-1.6, 3.0], [0.2, 3.3], [1.3, 4.4], [1.6, 6.2]];
const PIAZZA = { x0: 2.3, x1: 8.2, z0: 0.6, z1: 5.6 };

function inside(x: number, z: number, poly: P2[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[i]!;
    const [bx, bz] = poly[j]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c;
  }
  return c;
}
function lineDist(x: number, z: number, line: P2[]): number {
  let d = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[i + 1]!;
    const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return d;
}

const WALLS = ['#c98a62', '#d9b183', '#b9694e', '#e0cba2', '#c57a4c', '#a95a45', '#d8a46c'];

/** A narrow Venetian house with hip roof, tall windows and a flared chimney. */
function palazzo(k: Kit, r: () => number, w: number, h: number, d: number): void {
  const c = WALLS[Math.floor(r() * WALLS.length)]!;
  k.box(w, h, d, { c });
  k.box(w * 1.03, 0.05, d * 1.03, { c: MARBLE, y: h * 0.96, ao: 0 });
  k.roof(w * 1.08, 0.2 + r() * 0.1, d * 1.1, { c: r() > 0.5 ? TILE : TILE2, y: h, hip: 0.45 });
  const cols = Math.max(2, Math.round(w / 0.24));
  const rows = Math.max(2, Math.round(h / 0.27));
  for (const s of [0, 180]) k.at({ ry: s }, () => k.windows(w * 0.9, h * 0.86, cols, rows, { y: h * 0.08, z: d / 2 + 0.006, c: LAMP, glow: r() > 0.35 ? 1 : 0.25, size: 0.07 }));
  if (r() > 0.45) k.box(0.07, 0.3, 0.07, { c: '#b9846a', x: w * 0.25, y: h + 0.02, ao: 0 }).cyl(0.085, 0.045, 0.09, { c: '#c99a80', x: w * 0.25, y: h + 0.32, n: 6 });
}

/** Little humped stone bridge along x. */
function hump(k: Kit, len: number): void {
  k.extrude([[-len / 2, 0], [-len * 0.3, 0], [-len * 0.2, 0.1], [0, 0.15], [len * 0.2, 0.1], [len * 0.3, 0], [len / 2, 0], [len / 2, 0.07], [0, 0.27], [-len / 2, 0.07]], 0.3, { c: MARBLE, ao: 0.1 });
}

function venice(ctx: WorldCtx): void {
  const [ox, oz] = VEN;
  const r = mulberry(1478);
  const ground = ctx.kit('#b3a58c');
  const houses = ctx.kit();
  const bridges = ctx.kit(MARBLE);
  const TOP = 0.3;

  // ---- the blocks between the small canals
  const W = 1.5;
  const D = 1.2;
  const NX = 14;
  const NZ = 10;
  const vert: P2[][] = [];
  for (let j = 0; j <= NZ; j++) {
    vert[j] = [];
    for (let i = 0; i <= NX; i++) vert[j]![i] = [-NX * W * 0.5 + i * W + (r() - 0.5) * 0.55, -NZ * D * 0.5 + j * D + (r() - 0.5) * 0.4];
  }
  const taken: boolean[][] = [];
  for (let j = 0; j < NZ; j++) {
    taken[j] = [];
    for (let i = 0; i < NX; i++) {
      const q = [vert[j]![i]!, vert[j]![i + 1]!, vert[j + 1]![i + 1]!, vert[j + 1]![i]!];
      const cx = q.reduce((a, p) => a + p[0], 0) / 4;
      const cz = q.reduce((a, p) => a + p[1], 0) / 4;
      if (Math.hypot(cx + 1.75, cz - 0.9) < 1.9 || !inside(cx, cz, OUTLINE) || lineDist(cx, cz, CANAL) < 1.36) continue;
      if (cx > PIAZZA.x0 - 0.5 && cx < PIAZZA.x1 + 0.3 && cz > PIAZZA.z0 - 0.3) continue;
      taken[j]![i] = true;
      const shrink = q.map((p) => [cx + (p[0] - cx) * 0.8, cz + (p[1] - cz) * 0.77] as const);
      ground.slab(shrink, TOP + 0.25, { y: -0.25, c: r() > 0.5 ? '#b3a58c' : '#a8977f', ao: 0.7 });
      const n = r() > 0.55 ? 3 : 2;
      const span = Math.hypot(shrink[1]![0] - shrink[0]![0], shrink[1]![1] - shrink[0]![1]);
      const depth = Math.hypot(shrink[3]![0] - shrink[0]![0], shrink[3]![1] - shrink[0]![1]);
      const tall = cz < -3 ? 0.8 : 1;
      for (let k = 0; k < n; k++)
        houses.at({ x: cx + ((k + 0.5) / n - 0.5) * span * 0.9, z: cz + (r() - 0.5) * 0.1, y: TOP, ry: (r() - 0.5) * 8 }, (h) => palazzo(h, r, (span / n) * 0.86, (0.42 + r() * 0.5) * tall, depth * (0.65 + r() * 0.2)));
    }
  }
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      if (!taken[j]![i]) continue;
      const a = vert[j]![i + 1]!;
      const b = vert[j + 1]![i + 1]!;
      if (taken[j]![i + 1] && r() > 0.55) bridges.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 + (r() - 0.5) * 0.4, y: TOP - 0.05 }, (k) => hump(k, 0.75));
      const c = vert[j + 1]![i]!;
      if (taken[j + 1]?.[i] && r() > 0.65) bridges.at({ x: (c[0] + b[0]) / 2 + (r() - 0.5) * 0.5, z: (c[1] + b[1]) / 2, y: TOP - 0.05, ry: 90 }, (k) => hump(k, 0.68));
    }

  // ---- palaces along both banks of the Grand Canal
  for (let s = 0; s < CANAL.length - 2; s++) {
    const a = CANAL[s]!;
    const b = CANAL[s + 1]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / len;
    const tz = (b[1] - a[1]) / len;
    const ry = (-Math.atan2(tz, tx) * 180) / Math.PI;
    for (let u = 0.35; u < len; u += 0.68)
      for (const side of [1, -1]) {
        const x = a[0] + tx * u - tz * side * 1.02;
        const z = a[1] + tz * u + tx * side * 1.02;
        if (lineDist(x, z, CANAL) < 0.94 || !inside(x, z, OUTLINE)) continue;
        if (x > PIAZZA.x0 - 0.3 && z > PIAZZA.z0) continue;
        if (Math.hypot(x + 1.75, z - 0.9) < 1.7) continue;
        ground.box(0.66, TOP + 0.25, 0.6, { x, z, y: -0.25, ry, c: '#c4b79d', ao: 0.7 });
        houses.at({ x, z, y: TOP, ry }, (h) => palazzo(h, r, 0.58, 0.6 + r() * 0.4, 0.46));
      }
  }

  // ---- Piazza San Marco, paved, with its two columns at the water
  ground.slab([[PIAZZA.x0, PIAZZA.z0], [PIAZZA.x1, PIAZZA.z0], [PIAZZA.x1, PIAZZA.z1], [PIAZZA.x0 + 0.2, PIAZZA.z1]], 0.6, { y: -0.26, c: '#c9bda2', ao: 0.7 });
  for (let i = 0; i < 9; i++) ground.box(0.05, 0.01, 2.5, { x: 2.75 + i * 0.36, z: 4.05, y: 0.34, c: MARBLE, ao: 0 });
  // Riva: the quay with landing poles
  for (let i = 0; i < 26; i++) houses.cyl(0.03, 0.035, 0.55, { x: 2.5 + i * 0.22, z: PIAZZA.z1 + 0.22 + (i % 2) * 0.12, y: -0.1, c: i % 3 === 0 ? '#2f4f6a' : '#8c3b2c', n: 5 });

  // ---- ground and houses
  ctx.mesh(ground, { x: ox, z: oz, s: SV });
  lit(ctx, houses, { x: ox, z: oz, s: SV });
  ctx.mesh(bridges, { x: ox, z: oz, s: SV });

  // ---- Markusdom: five domes, five portals, gold
  const s = ctx.kit(MARBLE);
  s.box(2.7, 1.05, 1.9, { c: '#d8ccb4' });
  s.box(2.86, 0.07, 2.04, { y: 1.05, c: '#e7dfcd', ao: 0 });
  for (let i = -2; i <= 2; i++) {
    const big = i === 0 ? 1.3 : 1;
    const x = i * 0.54;
    s.box(0.4 * big, 0.42 * big, 0.06, { x, z: 0.96, c: '#3a2c22', ao: 0 }).cyl(0.2 * big, 0.2 * big, 0.06, { x, z: 0.96, y: 0.42 * big - 0.06, rx: 90, n: 12, c: GOLD, glow: 0.3 });
    // ogee gables over the upper arches
    s.extrude([[-0.27 * big, 0], [0.27 * big, 0], [0.2 * big, 0.2 * big], [0.05 * big, 0.3 * big], [0, 0.46 * big], [-0.05 * big, 0.3 * big], [-0.2 * big, 0.2 * big]], 0.07, { x, y: 1.1, z: 0.98, c: '#efe8d6', ao: 0 });
    s.cyl(0.13 * big, 0.13 * big, 0.02, { x, y: 1.14, z: 1.0, rx: 90, n: 10, c: '#5b6c88' });
    s.spire(0.045, 0.22, 4, { x: x + 0.27, y: 1.1, z: 0.98, c: MARBLE });
    s.ball(0.035, { x, y: 1.1 + 0.46 * big, z: 0.98, c: GOLD, n: 6, glow: 0.4 });
  }
  for (let i = 0; i < 13; i++) s.cyl(0.028, 0.032, 0.46, { x: -1.3 + i * 0.217, z: 1.02, c: i % 2 ? '#b7867a' : '#e9e1cf', n: 6 });
  // blind arches along the flanks and the apse
  for (const sx of [1, -1])
    for (let i = 0; i < 4; i++) {
      const z = -0.62 + i * 0.42;
      s.box(0.04, 0.4, 0.24, { x: sx * 1.36, z, c: '#6b5444', ao: 0 }).cyl(0.12, 0.12, 0.04, { x: sx * 1.36, z, y: 0.4 - 0.02, rz: 90, n: 12, c: '#6b5444' });
      s.extrude([[-0.19, 0], [0.19, 0], [0.11, 0.16], [0, 0.3], [-0.11, 0.16]], 0.05, { x: sx * 1.36, z, y: 1.1, ry: 90, c: '#efe8d6', ao: 0 });
      s.box(0.07, 1.05, 0.07, { x: sx * 1.37, z: z + 0.21, c: '#b7867a' });
    }
  for (let i = 0; i < 6; i++) s.box(0.22, 0.42, 0.04, { x: -1.05 + i * 0.42, z: -0.96, c: '#6b5444', ao: 0 });
  s.cyl(0.55, 0.55, 0.9, { z: -0.95, n: 8, smooth: false, c: '#d2c6ac' }).cone(0.6, 0.35, { z: -0.95, y: 0.9, n: 8, smooth: false, c: LEAD });
  // the bronze horses
  for (let i = 0; i < 4; i++) s.box(0.06, 0.09, 0.14, { x: -0.18 + i * 0.12, y: 0.66, z: 1.02, c: '#8a6c3a' }).box(0.04, 0.09, 0.04, { x: -0.18 + i * 0.12, y: 0.74, z: 1.08, c: '#8a6c3a' });
  for (const [x, z, k] of [[0, -0.05, 1.3], [-0.85, -0.05, 0.92], [0.85, -0.05, 0.92], [0, -0.72, 0.85], [0, 0.55, 0.85]] as const) {
    s.cyl(0.36 * k, 0.38 * k, 0.34 * k, { x, z, y: 1.12, n: 14, c: '#d2c6ac' });
    s.windows(0.4 * k, 0.16 * k, 4, 1, { x, z: z + 0.375 * k, y: 1.18, c: '#2f2620', glow: 0 });
    s.lathe([[0.4 * k, 0], [0.45 * k, 0.14 * k], [0.42 * k, 0.34 * k], [0.28 * k, 0.52 * k], [0.08 * k, 0.62 * k]], { x, z, y: 1.12 + 0.34 * k, n: 16, smooth: true, c: LEAD });
    // onion lantern and cross
    s.cyl(0.05 * k, 0.05 * k, 0.12 * k, { x, z, y: 1.12 + 0.95 * k, n: 8 }).lathe([[0.02, 0], [0.1 * k, 0.08 * k], [0.02, 0.2 * k]], { x, z, y: 1.12 + 1.06 * k, n: 10, c: LEAD });
    s.box(0.025, 0.2 * k, 0.025, { x, z, y: 1.12 + 1.24 * k, c: GOLD, glow: 0.4 }).box(0.11 * k, 0.025, 0.025, { x, z, y: 1.12 + 1.36 * k, c: GOLD, glow: 0.4 });
  }
  lit(ctx, s, { x: ox + 4.9 * SV, z: oz + 2.0 * SV, y: 0.34 * SV, s: 1.12 * SV }, 0.6, 3);

  // ---- Campanile
  const c = ctx.kit(BRICK);
  c.box(1.25, 0.5, 1.25, { c: MARBLE });
  c.box(0.92, 5.4, 0.92, { y: 0.5 });
  for (let f = 0; f < 4; f++) c.at({ ry: f * 90 }, () => {
    for (const x of [-0.3, 0, 0.3]) c.box(0.09, 5.2, 0.05, { x, y: 0.55, z: 0.47, c: '#c9876a', ao: 0.1 });
    c.windows(0.2, 4.4, 1, 6, { y: 0.9, z: 0.5, c: '#33231c', glow: 0, size: 0.08 });
    // open belfry
    for (let i = 0; i < 5; i++) c.cyl(0.04, 0.045, 0.62, { x: -0.42 + i * 0.21, y: 6.0, z: 0.44, c: MARBLE, n: 6 });
  });
  c.box(1.08, 0.12, 1.08, { y: 5.9, c: MARBLE, ao: 0 }).box(0.55, 0.62, 0.55, { y: 6.02, c: '#2b201b' });
  c.box(1.1, 0.16, 1.1, { y: 6.62, c: MARBLE, ao: 0 }).box(0.9, 0.62, 0.9, { y: 6.78 });
  c.windows(0.6, 0.4, 3, 1, { y: 6.88, z: 0.46, c: MARBLE, glow: 0 });
  c.box(1.02, 0.1, 1.02, { y: 7.4, c: MARBLE, ao: 0 });
  c.spire(0.72, 1.75, 4, { y: 7.5, c: '#5f8a76', ry: 0 });
  c.ball(0.08, { y: 9.18, c: GOLD, n: 8, glow: 0.6 });
  c.box(0.05, 0.3, 0.05, { y: 9.3, c: GOLD, glow: 0.8 }).box(0.26, 0.07, 0.03, { y: 9.46, c: GOLD, glow: 0.8 });
  c.windows(0.3, 0.2, 2, 1, { y: 6.2, z: 0.29, c: LAMP });
  lit(ctx, c, { x: ox + 3.0 * SV, z: oz + 3.5 * SV, y: 0.34 * SV, s: 1.14 });

  // ---- Dogenpalast: two arcades below, pink wall above
  const d = ctx.kit('#d9a58c');
  d.box(1.3, 0.78, 3.0, { c: '#4a372c' });
  for (const sx of [1, -1])
    for (let i = 0; i < 12; i++) d.cyl(0.045, 0.055, 0.4, { x: sx * 0.72, z: -1.45 + i * 0.263, c: MARBLE, n: 6 }).cyl(0.028, 0.03, 0.3, { x: sx * 0.72, z: -1.45 + i * 0.263, y: 0.47, c: MARBLE, n: 5 });
  for (const sz of [1, -1])
    for (let i = 0; i < 6; i++) d.cyl(0.045, 0.055, 0.4, { x: -0.65 + i * 0.26, z: sz * 1.57, c: MARBLE, n: 6 }).cyl(0.028, 0.03, 0.3, { x: -0.65 + i * 0.26, z: sz * 1.57, y: 0.47, c: MARBLE, n: 5 });
  d.box(1.54, 0.07, 3.24, { y: 0.4, c: MARBLE, ao: 0 }).box(1.54, 0.09, 3.24, { y: 0.77, c: MARBLE, ao: 0 });
  d.box(1.5, 0.85, 3.2, { y: 0.86, c: '#d9a58c' });
  d.box(1.58, 0.07, 3.28, { y: 1.71, c: MARBLE, ao: 0 });
  d.roof(3.0, 0.34, 1.26, { y: 1.78, ry: 90, c: LEAD, hip: 0.3 });
  for (let i = 0; i < 16; i++) for (const sx of [1, -1]) d.spire(0.07, 0.17, 4, { x: sx * 0.74, z: -1.55 + i * 0.207, y: 1.78, c: MARBLE });
  for (const [ry, w, off] of [[90, 2.7, 0.756], [-90, 2.7, 0.756], [0, 1.2, 1.61]] as const) d.at({ ry }, () => d.windows(w, 0.4, ry === 0 ? 3 : 6, 1, { y: 1.05, z: off, c: LAMP, size: 0.16 }));
  lit(ctx, d, { x: ox + 7.15 * SV, z: oz + 3.7 * SV, y: 0.34 * SV, s: SV });

  const col = ctx.kit(MARBLE);
  for (const x of [0, 0.85]) col.box(0.26, 0.14, 0.26, { x }).cyl(0.06, 0.08, 1.4, { x, y: 0.14, n: 10, c: x ? '#c9b9a5' : '#b78d7e' }).box(0.2, 0.08, 0.2, { x, y: 1.54 });
  col.box(0.28, 0.13, 0.09, { y: 1.62, c: '#8a6c3a' }).box(0.09, 0.14, 0.09, { x: 0.12, y: 1.72, c: '#8a6c3a' }).box(0.05, 0.26, 0.05, { x: 0.85, y: 1.62, c: '#8a6c3a' });
  ctx.mesh(col, { x: ox + 4.55 * SV, z: oz + 5.25 * SV, y: 0.34 * SV, s: SV });

  // ---- Rialto: one white arch with two rows of shops
  const q = ctx.kit(MARBLE);
  q.extrude([[-1.35, 0], [-0.8, 0], [-0.68, 0.36], [-0.35, 0.6], [0, 0.67], [0.35, 0.6], [0.68, 0.36], [0.8, 0], [1.35, 0], [1.35, 0.3], [0, 0.98], [-1.35, 0.3]], 0.8, { ao: 0.15 });
  for (const e of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const x = e * (0.34 + i * 0.32);
      const y = 0.9 - (Math.abs(x) - 0.12) * 0.5;
      for (const z of [0.22, -0.22]) q.box(0.23, 0.3, 0.2, { x, y, z, c: '#e3d9c4' }).roof(0.27, 0.1, 0.26, { x, y: y + 0.3, z, c: LEAD }).box(0.11, 0.2, 0.02, { x, y: y + 0.03, z: z * 1.48, c: '#5a3a28', glow: 0.6 });
    }
    for (let i = 0; i < 9; i++) q.box(0.04, 0.13, 0.04, { x: e * (0.1 + i * 0.15), y: 0.98 - i * 0.076, z: 0.39 }).box(0.04, 0.13, 0.04, { x: e * (0.1 + i * 0.15), y: 0.98 - i * 0.076, z: -0.39 });
  }
  q.box(0.3, 0.55, 0.66, { y: 0.92, c: MARBLE }).roof(0.76, 0.22, 0.38, { y: 1.47, c: TILE, ry: 90 }).box(0.32, 0.34, 0.3, { y: 0.98, c: '#3c2e24' });
  // across the canal where it bends
  lit(ctx, q, { x: ox - 1.75 * SV, z: oz + 0.9 * SV, y: 0.08, ry: -18, s: 1.42 * SV });

  // ---- San Giorgio across the basin, Murano with its glass furnaces
  const g = ctx.kit(MARBLE);
  g.slab([[-1.6, -0.8], [1.5, -0.9], [1.8, 0.8], [-1.4, 0.9]], 0.55, { y: -0.25, c: '#a8977f' });
  g.at({ y: 0.3 }, () => {
    g.box(1.0, 0.95, 1.2, { c: '#e6ded0', z: -0.05 }).roof(1.26, 0.36, 1.06, { c: TILE, y: 0.95, z: -0.05, ry: 90 });
    g.box(1.1, 0.95, 0.08, { c: MARBLE, z: -0.66 }).extrude([[-0.56, 0], [0.56, 0], [0, 0.34]], 0.09, { y: 0.95, z: -0.66, c: MARBLE });
    for (const x of [-0.4, -0.15, 0.15, 0.4]) g.cyl(0.05, 0.06, 0.95, { x, z: -0.73, c: '#f1ead9', n: 7 });
    g.cyl(0.34, 0.34, 0.35, { y: 1.1, z: 0.3, n: 12 }).ball(0.36, { y: 1.45, z: 0.3, half: true, n: 14, c: LEAD });
    g.box(0.34, 2.3, 0.34, { x: 0.85, z: 0.35, c: BRICK }).box(0.42, 0.3, 0.42, { x: 0.85, z: 0.35, y: 2.3 }).spire(0.28, 0.75, 4, { x: 0.85, z: 0.35, y: 2.6, c: '#5f8a76' });
    for (let i = 0; i < 4; i++) g.at({ x: -1.25 + (i % 2) * 0.35, z: -0.4 + i * 0.3 }, (h) => palazzo(h, r, 0.32, 0.36, 0.28));
  });
  lit(ctx, g, { x: ox + 5.6 * SV, z: oz + 7.9 * SV, s: SV });

  const m = ctx.kit(MARBLE);
  m.slab([[-2.2, -0.6], [-0.4, -1.1], [2.0, -0.8], [2.2, 0.4], [0.4, 0.9], [-1.8, 0.7]], 0.55, { y: -0.25, c: '#a8977f' });
  for (let i = 0; i < 14; i++) m.at({ x: -1.7 + (i % 7) * 0.57 + r() * 0.1, z: (i < 7 ? -0.4 : 0.25) + r() * 0.1, y: 0.3 }, (h) => palazzo(h, r, 0.46, 0.34 + r() * 0.3, 0.4));
  m.cyl(0.1, 0.15, 1.3, { x: 0.3, z: -0.1, y: 0.3, c: BRICK, n: 8 }).cyl(0.08, 0.12, 0.95, { x: -0.9, z: -0.1, y: 0.3, c: BRICK, n: 8 });
  lit(ctx, m, { x: ox - 3.5 * SV, z: oz - 7.7 * SV, s: 1.15 });
  ctx.plume({ x: ox - 3.1 * SV, z: oz - 7.8 * SV, y: 2.0, color: '#c9c2b8', n: 16, height: 3, size: [0.25, 1.1], drift: [1.6, 0.4], alpha: 0.45 });

  // ---- gondolas
  const gondola = () => {
    const k = ctx.kit('#17171a');
    const hull: P2[] = [[-0.55, 0.19], [-0.45, 0.08], [-0.25, 0], [0.25, 0], [0.45, 0.08], [0.58, 0.24], [0.45, 0.15], [0.2, 0.11], [-0.25, 0.11], [-0.45, 0.16]];
    k.extrude(hull, 0.17, { ry: -90, ao: 0 });
    k.box(0.02, 0.17, 0.09, { c: '#c9ced2', y: 0.19, z: 0.56 });
    k.box(0.13, 0.06, 0.22, { c: '#8c2f24', y: 0.1, z: 0.02 });
    k.box(0.08, 0.2, 0.06, { c: '#d8d2c4', y: 0.12, z: -0.3 }).box(0.082, 0.04, 0.062, { c: '#8c2f24', y: 0.2, z: -0.3 }).ball(0.045, { c: '#c79a78', y: 0.31, z: -0.3, n: 8 }).cyl(0.07, 0.07, 0.02, { c: '#d3b25a', y: 0.39, z: -0.3, n: 8 });
    k.beam([0.02, 0.24, -0.28], [0.34, -0.06, -0.52], 0.022, { c: '#7a5a38' });
    k.box(0.06, 0.07, 0.06, { c: LAMP, glow: 1, y: 0.22, z: 0.4 });
    return k;
  };
  const moored = ctx.kit('#17171a');
  for (let i = 0; i < 6; i++) moored.add(gondola().build(), { x: 2.9 + i * 0.5, z: PIAZZA.z1 + 0.75, ry: 4 * (i % 3) - 4, s: 0.95 });
  lit(ctx, moored, { x: ox, z: oz, y: 0.02, s: SV });
  if (ctx.near) {
    const world = (p: P2, dy = 0): P3 => [ox + p[0] * SV, 0.02 + dy, oz + p[1] * SV];
    const along = [...CANAL.map((p) => world([p[0] + 0.2, p[1]])), world([3, 8]), world([5, 6.9]), world([2.6, 6.4])];
    const back = [...CANAL].reverse().map((p) => world([p[0] - 0.2, p[1]]));
    const loops: [P3[], number][] = [
      [[...along, ...back], 0],
      [[...along, ...back], 0.33],
      [[...along, ...back], 0.66],
      [[world([-2, 6.6]), world([3, 7]), world([8.5, 6.4]), world([11, 2]), world([9, 7.6]), world([1, 8.4])], 0],
      [[world([-11.5, 1]), world([-10, 4.5]), world([-6, 6]), world([-2, 6.8]), world([-7, 7.6]), world([-12, 4])], 0.5],
      [[world([-7, -5.5]), world([-3, -6.8]), world([3, -6.6]), world([8, -5.5]), world([2, -7.6]), world([-5, -7.2])], 0.2],
    ];
    for (const [path, offset] of loops) {
      const boat = lit(ctx, gondola(), { s: 1.15 * SV });
      ctx.travel(boat, path, { speed: 0.45, offset, bob: 0.015 });
    }
    // trading ships in the basin and on the Adriatic
    const a = ctx.mesh(sailship({ s: 2.3, sail: '#d9c9a4' }), {});
    ctx.travel(a, [[29, 0, -30], [32, 0, -15], [40, 0, -12], [37, 0, -33]], { speed: 0.5, bob: 0.04 });
    const b = ctx.mesh(sailship({ s: 1.7, masts: 2, sail: '#b9543a' }), {});
    ctx.travel(b, [[23, 0, -20], [19, 0, -17], [10, 0, -15.5], [6, 0, -17], [14, 0, -14], [22, 0, -16]], { speed: 0.3, bob: 0.03 });
    ctx.birds({ x: ox + 2, y: 7, z: oz + 3, n: 22, r: 7, size: 0.28 });
  }
}

// ------------------------------------------------------------------ Florence

function florence(ctx: WorldCtx): void {
  const [fx, fz] = FLO;
  const y = ctx.h(fx, fz - 1);

  // ---- city wall north of the river, with gate towers
  const w = ctx.kit('#b59c78');
  const ring: P2[] = [[-4.9, 1.0], [-5.1, -1.8], [-3.6, -4.1], [-0.8, -5.0], [2.4, -4.6], [4.6, -2.6], [5.0, 0.2]];
  w.wall(ring, 0.55, 0.2, { c: '#b59c78' });
  ring.forEach(([x, z], i) => w.box(0.5, i % 2 ? 1.0 : 1.35, 0.5, { x, z }).spire(0.4, 0.32, 4, { x, z, y: i % 2 ? 1.0 : 1.35, c: TILE, ry: 0 }));
  ctx.mesh(w, { x: fx, z: fz, y: y - 0.08 });

  // ---- Santa Maria del Fiore
  const k = ctx.kit('#e2dac6');
  const GREEN = '#55705f';
  // nave with aisles, facade towards the west
  k.box(2.6, 0.8, 1.45, { x: -1.55 }).box(2.6, 0.55, 0.82, { x: -1.55, y: 0.78 });
  k.roof(2.62, 0.34, 0.92, { x: -1.55, y: 1.33, c: TILE });
  for (const s of [1, -1]) k.box(2.6, 0.05, 0.42, { x: -1.55, y: 0.86, z: s * 0.58, rx: s * 20, c: TILE, ao: 0 });
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) k.box(0.05, 0.8, 0.03, { x: -2.75 + i * 0.3, z: s * 0.735, c: i % 2 ? GREEN : '#b98579', ao: 0 });
  for (const s of [1, -1]) k.box(2.6, 0.05, 0.03, { x: -1.55, y: 0.45, z: s * 0.74, c: GREEN, ao: 0 });
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) k.cyl(0.09, 0.09, 0.02, { x: -2.6 + i * 0.42, y: 1.06, z: s * 0.42, rx: 90, n: 10, c: '#3b3550', glow: 0.4 });
  // facade
  k.box(0.12, 1.5, 1.5, { x: -2.9 }).extrude([[-0.45, 0], [0.45, 0], [0, 0.42]], 0.13, { x: -2.9, y: 1.5, ry: 90 });
  k.cyl(0.2, 0.2, 0.04, { x: -2.97, y: 1.05, rz: 90, n: 14, c: '#4a5a80', glow: 0.5 });
  for (const z of [-0.45, 0, 0.45]) k.box(0.04, 0.42, 0.24, { x: -2.98, z, c: '#4a3427' });
  // tribunes around the crossing
  for (const [x, z] of [[1.15, 0], [0, 1.15], [0, -1.15]] as const) {
    k.cyl(0.72, 0.72, 0.95, { x, z, n: 8, smooth: false, ry: 22.5 });
    k.lathe([[0.76, 0], [0.62, 0.3], [0.36, 0.48], [0.02, 0.56]], { x, z, y: 0.95, n: 8, smooth: false, c: TILE, ry: 22.5 });
  }
  // the octagon drum with its round windows
  k.cyl(1.3, 1.3, 1.9, { n: 8, smooth: false, ry: 22.5 });
  k.cyl(1.38, 1.38, 0.1, { n: 8, smooth: false, ry: 22.5, y: 1.9, c: MARBLE }).cyl(1.34, 1.34, 0.07, { n: 8, smooth: false, ry: 22.5, y: 1.35, c: GREEN });
  k.ring(8, 1.205, (q) => q.cyl(0.2, 0.2, 0.03, { y: 1.62, rx: 90, n: 12, c: MARBLE }).cyl(0.13, 0.13, 0.05, { y: 1.62, rx: 90, n: 12, c: '#2e2b3a', glow: 0.4 }));
  // Brunelleschi's dome: eight red sides, eight white ribs
  const DOME: P2[] = [[1.3, 0], [1.27, 0.4], [1.15, 0.85], [0.93, 1.3], [0.63, 1.68], [0.3, 1.95]];
  k.lathe(DOME, { y: 2.0, n: 8, smooth: false, c: '#b4492a', ry: 22.5, ao: 0.15 });
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    k.tube(DOME.map(([rr, h]) => [Math.sin(a) * (rr + 0.02), 2.0 + h, Math.cos(a) * (rr + 0.02)] as P3), 0.055, { c: '#efe7d4', n: 6 });
  }
  // lantern, golden ball, cross
  k.cyl(0.36, 0.4, 0.1, { y: 3.93, n: 8, c: MARBLE }).cyl(0.19, 0.21, 0.55, { y: 4.0, n: 8, smooth: false });
  k.ring(8, 0.27, (q) => q.box(0.05, 0.4, 0.09, { y: 4.02, c: MARBLE }));
  k.windows(0.14, 0.3, 1, 1, { y: 4.1, z: 0.21, c: LAMP });
  k.cone(0.27, 0.45, { y: 4.55, n: 8, c: MARBLE }).ball(0.12, { y: 4.95, n: 10, c: GOLD, glow: 0.7 }).box(0.03, 0.22, 0.03, { y: 5.17, c: GOLD, glow: 0.7 }).box(0.13, 0.03, 0.03, { y: 5.29, c: GOLD, glow: 0.7 });
  // Giotto's campanile, banded in pink, green and white
  k.at({ x: -2.55, z: 1.15 }, () => {
    k.box(0.58, 4.3, 0.58);
    for (const yy of [0.7, 1.4, 2.25, 3.2, 4.2]) k.box(0.66, 0.09, 0.66, { y: yy, c: GREEN, ao: 0 }).box(0.62, 0.06, 0.62, { y: yy - 0.13, c: '#c08a7c', ao: 0 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(0.09, 4.4, 0.09, { x: sx * 0.29, z: sz * 0.29 });
    for (let f = 0; f < 4; f++) k.at({ ry: f * 90 }, () => k.windows(0.34, 0.62, 2, 1, { y: 2.45, z: 0.296, c: '#2e2b3a', glow: 0.5 }).windows(0.34, 0.8, 1, 1, { y: 3.32, z: 0.296, c: '#2e2b3a', glow: 0.5, size: 0.17 }));
    k.box(0.74, 0.14, 0.74, { y: 4.35, c: MARBLE }).spire(0.42, 0.24, 4, { y: 4.49, c: TILE, ry: 0 });
  });
  // baptistery
  k.at({ x: -3.95, z: 0 }, () => {
    k.cyl(0.62, 0.62, 0.85, { n: 8, smooth: false, ry: 22.5 }).cyl(0.66, 0.66, 0.07, { y: 0.45, n: 8, smooth: false, ry: 22.5, c: GREEN }).cone(0.68, 0.42, { y: 0.85, n: 8, smooth: false, ry: 22.5, c: MARBLE });
    k.box(0.22, 0.34, 0.02, { z: 0.59, c: GOLD, glow: 0.35 }).ball(0.06, { y: 1.3, c: GOLD, n: 6, glow: 0.4 });
  });
  lit(ctx, k, { x: fx + 0.3, z: fz - 2.0, y: y - 0.02, s: 1.22 }, 0.5, 3);

  // ---- Palazzo Vecchio with its off-centre tower
  const p = ctx.kit('#a8875c');
  p.box(1.5, 1.15, 1.1).box(1.62, 0.22, 1.22, { y: 1.15, c: '#b8966a' });
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) p.box(0.11, 0.16, 0.08, { x: -0.72 + i * 0.24, z: s * 0.57, y: 1.37, ao: 0 });
  p.box(0.34, 2.4, 0.34, { x: 0.2, y: 1.2, z: 0.3 }).box(0.56, 0.2, 0.56, { x: 0.2, y: 3.2, z: 0.3, c: '#b8966a' });
  for (const sx of [1, -1]) for (const sz of [1, -1]) p.box(0.06, 0.45, 0.06, { x: 0.2 + sx * 0.17, z: 0.3 + sz * 0.17, y: 3.55 });
  p.box(0.44, 0.08, 0.44, { x: 0.2, z: 0.3, y: 4.0 }).spire(0.3, 0.5, 4, { x: 0.2, z: 0.3, y: 4.08, c: LEAD, ry: 0 });
  p.windows(1.3, 0.8, 5, 2, { y: 0.2, z: 0.556, c: LAMP });
  lit(ctx, p, { x: fx + 2.0, z: fz + 0.6, y: y - 0.02 });

  // ---- Ponte Vecchio: shops hanging over the Arno
  const b = ctx.kit('#a8906c');
  b.add(bridge(2.7, { h: 0.42, w: 0.72, arches: 3, c: '#a8906c' }).build());
  const r = mulberry(33);
  for (let i = 0; i < 8; i++)
    for (const s of [1, -1]) {
      const x = -1.15 + i * 0.33;
      const c = ['#d9a760', '#c98a55', '#e0c08a', '#b9734c'][Math.floor(r() * 4)]!;
      b.box(0.3, 0.28 + r() * 0.1, 0.28, { x, z: s * 0.28, y: 0.44, c }).roof(0.34, 0.12, 0.34, { x, z: s * 0.28, y: 0.76, c: TILE }).box(0.08, 0.1, 0.02, { x, z: s * 0.425, y: 0.55, c: LAMP, glow: 0.8 });
    }
  lit(ctx, b, { x: fx - 0.2, z: 17.4, ry: 90, y: ctx.h(fx - 0.2, 17.4) - 0.05 });

  ctx.town({
    x: fx, z: fz - 0.6, r: 5.2, n: 190, style: 'italian', size: 0.56, lights: LAMP,
    area: (x, z) => {
      const dx = x - fx;
      const dz = z - fz;
      if (dz < -1 && Math.hypot(dx, dz) > 4.5) return 0;
      if (dx > -5.6 && dx < 2.6 && dz > -3.9 && dz < -0.1) return 0; // the cathedral square
      if (Math.abs(dx - 2) < 1.2 && Math.abs(dz - 0.6) < 1) return 0;
      return Math.abs(z - 17.4) < 1.15 ? 0 : 1;
    },
  });
}

// ------------------------------------------------------------------ San Gimignano, Monteriggioni, Forlì

function sanGimignano(ctx: WorldCtx): void {
  const [gx, gz] = GIM;
  const y = ctx.h(gx, gz);
  const k = ctx.kit('#bfa57c');
  const towers: [number, number, number, number][] = [
    [-0.9, -0.7, 3.4, 0.42], [-0.3, -0.2, 4.7, 0.46], [0.45, -0.75, 3.9, 0.4], [0.3, 0.35, 5.3, 0.44], [1.15, -0.1, 3.0, 0.42], [-1.35, 0.35, 2.6, 0.4], [-0.55, 0.85, 3.1, 0.38], [1.0, 0.95, 2.3, 0.4], [-0.1, -1.4, 2.5, 0.36], [1.4, -1.0, 2.1, 0.36], [-1.6, -0.55, 2.2, 0.34],
  ];
  towers.forEach(([x, z, h, w], i) => {
    const c = ['#bfa57c', '#a98d68', '#cbb38a'][i % 3]!;
    k.box(w, h, w, { x, z, c }).box(w * 1.14, 0.09, w * 1.14, { x, z, y: h - 0.09, c: '#8f7858', ao: 0 });
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.box(w * 0.22, 0.14, w * 0.22, { x: x + sx * w * 0.42, z: z + sz * w * 0.42, y: h, c, ao: 0 });
    k.windows(w * 0.5, h * 0.55, 1, 3, { x, z: z + w / 2 + 0.006, y: h * 0.38, c: i % 2 ? '#3a2a1e' : LAMP, glow: i % 2 ? 0 : 1, size: 0.09 });
  });
  const wall: P2[] = Array.from({ length: 11 }, (_, i) => [Math.sin((i / 11) * 6.283) * (2.45 + (i % 3) * 0.16), Math.cos((i / 11) * 6.283) * 2.3] as const);
  k.wall(wall, 0.45, 0.16, { closed: true, c: '#a98d68' });
  lit(ctx, k, { x: gx, z: gz, y: y - 0.08 });
  ctx.town({ x: gx, z: gz, r: 2.2, n: 48, style: 'italian', size: 0.46, lights: LAMP, area: (x, z) => (towers.some(([tx, tz]) => Math.hypot(x - gx - tx, z - gz - tz) < 0.36) ? 0 : 1) });
}

function monteriggioni(ctx: WorldCtx): void {
  const [mx, mz] = MON;
  const y = ctx.h(mx, mz);
  const k = ctx.kit('#b4a084');
  const ring: P2[] = Array.from({ length: 14 }, (_, i) => [Math.sin((i / 14) * 6.283) * (3.1 + (i % 2) * 0.12), Math.cos((i / 14) * 6.283) * (3.0 - (i % 3) * 0.08)] as const);
  k.wall(ring, 0.8, 0.26, { closed: true, c: '#b4a084' });
  ring.forEach(([x, z], i) => {
    const h = i === 0 ? 1.7 : 1.35;
    const ry = (i / 14) * 360;
    k.box(0.6, h, 0.56, { x, z, ry, c: '#a9957a' });
    for (const sx of [1, -1]) for (const sz of [1, -1]) k.at({ x, z, ry }, () => k.box(0.15, 0.17, 0.15, { x: sx * 0.22, z: sz * 0.2, y: h, ao: 0 }));
  });
  // the gate that faces the road
  k.box(0.36, 0.52, 0.62, { x: ring[0]![0], z: ring[0]![1], c: '#2c2018', ao: 0 });
  lit(ctx, k, { x: mx, z: mz, y: y - 0.1 });

  // ---- Villa Auditore: loggia, two wings, a tower, red cloth
  const v = ctx.kit('#d9b27c');
  v.slab([[-1.4, -0.9], [1.4, -0.9], [1.4, 1.0], [-1.4, 1.0]], 0.22, { c: '#b4a084' });
  v.at({ y: 0.22 }, () => {
    v.box(1.5, 1.05, 0.9, { z: -0.25 }).roof(1.66, 0.36, 1.06, { y: 1.05, z: -0.25, c: TILE, hip: 0.35 });
    for (const s of [1, -1]) v.box(0.55, 0.78, 1.25, { x: s * 0.98, c: '#cda06c' }).roof(1.38, 0.26, 0.68, { x: s * 0.98, y: 0.78, ry: 90, c: TILE2, hip: 0.4 });
    v.box(0.55, 1.95, 0.55, { z: -0.45, c: '#d9b27c' }).roof(0.72, 0.28, 0.72, { z: -0.45, y: 1.95, c: TILE, hip: 1 });
    for (let i = 0; i < 6; i++) v.cyl(0.035, 0.04, 0.42, { x: -0.62 + i * 0.25, z: 0.38, c: MARBLE, n: 6 });
    v.box(1.45, 0.07, 0.3, { z: 0.34, y: 0.42, c: MARBLE });
    v.windows(1.3, 0.34, 5, 1, { y: 0.6, z: 0.206, c: LAMP, size: 0.1 });
    v.windows(0.24, 0.3, 1, 1, { y: 1.5, z: -0.17, c: LAMP });
    for (const s of [1, -1]) v.box(0.16, 0.55, 0.03, { x: s * 0.98, y: 0.12, z: 0.64, c: '#8c2620', ao: 0.1 });
    v.box(0.02, 0.5, 0.02, { z: -0.45, y: 2.22, c: WOOD }).box(0.36, 0.2, 0.02, { x: 0.2, z: -0.45, y: 2.5, c: '#8c2620', ao: 0 });
  });
  lit(ctx, v, { x: mx - 0.3, z: mz - 0.7, y: y - 0.02, s: 1.12 });
  ctx.town({ x: mx, z: mz, r: 2.65, n: 30, style: 'italian', size: 0.46, lights: LAMP, area: (x, z) => (Math.abs(x - mx + 0.3) < 1.9 && z - mz < 1.0 && z - mz > -2 ? 0 : Math.abs(x - mx + 0.3) < 0.7 && z > mz ? 0 : 1) });
}

function forli(ctx: WorldCtx): void {
  const [x0, z0] = FOR;
  const y = ctx.h(x0, z0);
  const k = ctx.kit('#a45f42');
  // moat around the Rocca di Ravaldino
  k.slab([[-2.5, -1.2], [-1.6, -2.2], [1.5, -2.3], [2.5, -1.3], [2.4, 1.3], [1.4, 2.2], [-1.6, 2.1], [-2.4, 1.2]], 0.07, { c: '#35564e', ao: 0 });
  k.slab([[-1.75, -1.55], [1.75, -1.55], [1.75, 1.55], [-1.75, 1.55]], 0.24, { c: STONE });
  k.at({ y: 0.2 }, () => {
    const c: P2[] = [[-1.35, -1.15], [1.35, -1.15], [1.35, 1.15], [-1.35, 1.15]];
    k.wall(c, 0.85, 0.34, { closed: true, c: '#a45f42' });
    for (const [x, z] of c) k.tower(0.52, 1.25, { x, z, n: 12, merlons: 9, c: '#a96446', flare: 1.14 });
    k.box(0.95, 2.1, 0.95, { x: -0.3, z: -0.25, c: '#9a573c' }).box(1.12, 0.2, 1.12, { x: -0.3, z: -0.25, y: 2.1 }).spire(0.75, 0.55, 4, { x: -0.3, z: -0.25, y: 2.3, c: TILE2, ry: 0 });
    k.windows(0.6, 0.8, 2, 2, { x: -0.3, z: 0.23, y: 0.95, c: LAMP });
    k.box(0.46, 0.55, 0.42, { z: 1.2, c: '#2c2018', ao: 0 });
    k.box(0.02, 0.7, 0.02, { x: -0.3, z: -0.25, y: 2.8, c: WOOD }).box(0.42, 0.24, 0.02, { x: -0.07, z: -0.25, y: 3.22, c: '#c9a23c', ao: 0 });
  });
  k.box(0.34, 0.06, 0.9, { z: 1.85, y: 0.16, c: WOOD });
  lit(ctx, k, { x: x0, z: z0 - 0.2, y: y - 0.03 });
  ctx.town({ x: x0 - 0.4, z: z0 + 3.7, r: 1.4, n: 18, style: 'italian', size: 0.48, lights: LAMP });
  ctx.town({ x: x0 - 3.9, z: z0 + 0.3, r: 1.2, n: 10, style: 'italian', size: 0.46, lights: LAMP });
  if (ctx.near) {
    ctx.plant('reed', { n: 500, size: [0.35, 0.65], area: (x, z) => (Math.hypot(x - x0 - 1, z - z0) < 5 && Math.hypot(x - x0, z - z0) > 3 ? 1 : 0) });
    ctx.plant('reed', { n: 500, size: [0.35, 0.6], seed: 3, area: (x, z) => { const d = Math.hypot((x - VEN[0]) / 15.5, (z - VEN[1]) / 11.5); return d > 1 && d < 1.3 ? 1 : 0; } });
  }
}

// ------------------------------------------------------------------ Rome on its own small block

function rome(ctx: WorldCtx): void {
  const b = ctx.block('rom', { x: 15, z: 60, y: -0.4 });
  const h = (x: number, z: number) => b.h(x, z) - 0.04;
  // the Colosseum, one side broken away
  const k = b.kit('#cbb592');
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    const broken = i > 3 && i < 12;
    const levels = broken ? 2 : 4;
    for (let l = 0; l < levels; l++) {
      const x = Math.sin(a) * 2.2;
      const z = Math.cos(a) * 1.75;
      const ry = (Math.atan2(Math.sin(a) / 2.2, Math.cos(a) / 1.75) * 180) / Math.PI;
      k.box(0.54, 0.44, 0.34, { x, z, ry, y: l * 0.46, c: l % 2 ? '#c2ab87' : '#cbb592', ao: l ? 0.05 : 0.4 });
      if (l < 3) k.at({ x, z, ry }, () => k.box(0.22, 0.28, 0.02, { y: l * 0.46 + 0.05, z: 0.175, c: '#4a3626', ao: 0 }));
    }
  }
  k.lathe([[1.0, 0.05], [1.9, 0.7]], { n: 24, open: true, c: '#a58c6a', smooth: true });
  k.cyl(1.0, 1.0, 0.08, { n: 24, c: '#c9a870' });
  b.mesh(k, { x: 3.2, z: 2.0, y: h(3.2, 2.0) });
  // old St Peter's and the Sistine Chapel
  const p = b.kit('#d3c5a6');
  p.box(1.1, 1.1, 2.6).roof(2.66, 0.45, 1.22, { c: TILE, y: 1.1, ry: 90 });
  for (const s of [1, -1]) p.box(0.45, 0.6, 2.6, { x: s * 0.77 }).box(0.55, 0.06, 2.64, { x: s * 0.77, y: 0.6, c: TILE2 });
  p.box(0.28, 2.1, 0.28, { x: 1.3, z: 1.2, c: BRICK }).spire(0.25, 0.5, 4, { x: 1.3, z: 1.2, y: 2.1, c: TILE, ry: 0 });
  p.box(0.62, 1.25, 1.4, { x: -1.55, z: -0.6, c: '#b9855f' }).roof(1.45, 0.22, 0.7, { x: -1.55, z: -0.6, y: 1.25, c: TILE2, ry: 90 });
  p.windows(0.7, 0.5, 3, 1, { y: 0.45, z: 1.31, c: LAMP });
  p.cyl(0.05, 0.09, 1.2, { z: 2.1, c: '#c08f72', n: 4 });
  lit(b, p, { x: -6.4, z: 0.2, y: h(-6.4, 0.2), ry: 12 });
  // Castel Sant'Angelo with its angel, and the bridge to it
  const c = b.kit('#b89f7c');
  c.box(2.0, 0.45, 2.0).cyl(0.82, 0.86, 0.95, { y: 0.45, n: 18 }).cyl(0.9, 0.9, 0.16, { y: 1.4, n: 18, c: '#a98d68' });
  c.ring(14, 0.84, (q) => q.box(0.18, 0.16, 0.12, { y: 1.56, ao: 0 }));
  c.box(0.62, 0.55, 0.62, { y: 1.56 }).box(0.04, 0.36, 0.04, { y: 2.11, c: '#8a6c3a' });
  c.extrude([[-0.28, 0.14], [0, 0], [0.28, 0.14], [0.08, 0.12], [0, 0.22], [-0.08, 0.12]], 0.03, { y: 2.26, c: GOLD });
  c.windows(0.8, 0.3, 4, 1, { y: 0.8, z: 0.866, c: LAMP });
  lit(b, c, { x: -5.6, z: -3.6, y: h(-5.6, -3.6) });
  b.mesh(bridge(2.4, { h: 0.4, w: 0.5, c: '#c4b296' }), { x: -3.5, z: -3.6, y: h(-5.6, -3.6) - 0.3 });
  b.town({ x: 0, z: -2, r: 7.5, n: 120, style: 'italian', size: 0.5, lights: LAMP, area: (x, z) => (Math.hypot(x - 3.2, z - 2) < 3 || Math.hypot(x + 6.4, z - 0.2) < 2.4 || Math.hypot(x + 5.6, z + 3.6) < 1.8 ? 0 : 1) });
  if (ctx.near) {
    const pine = b.kit('#4a3727');
    pine.cyl(0.04, 0.06, 0.8, { n: 5 }).crown(0.42, { c: '#2c3d1c', tip: '#5e6e30', y: 0.68, squash: 0.45, seed: 4 });
    const r = mulberry(9);
    const items: { x: number; z: number; s: number }[] = [];
    for (let i = 0; items.length < 46 && i < 500; i++) {
      const x = (r() - 0.5) * 21;
      const z = (r() - 0.5) * 18;
      if (b.dry(x, z) && b.dry(x + 0.7, z) && b.dry(x - 0.7, z) && Math.hypot(x, z * 1.15) > 6.4 && b.h(x, z) > 0.2) items.push({ x, z, s: 0.8 + r() * 0.5 });
    }
    b.instances(pine, items, { leaf: 0.8 });
  }
}

// ------------------------------------------------------------------ countryside

function countryside(ctx: WorldCtx): void {
  const r = mulberry(1499);
  const towns: [P2, number][] = [[FLO, 6], [GIM, 2.9], [MON, 3.7], [FOR, 3.4]];
  const free = (x: number, z: number) => ctx.dry(x, z) && towns.every(([p, d]) => Math.hypot(x - p[0], z - p[1]) > d) && Math.hypot((x - VEN[0]) / 15.5, (z - VEN[1]) / 11.5) > 1.15;

  // cypresses in rows along the Tuscan roads and crowns of the hills
  const rows: P2[][] = [
    [[-9, 21], [-12, 23], [-10.5, 27], [-9.4, 27.4]],
    [[-13, 18.5], [-17, 22], [-20.4, 23.4]],
    [[-21, 26.4], [-18, 29], [-12.6, 30.6]],
    [[-8, 34.5], [-6, 37], [2, 43]],
    [[-4, 13], [0, 9], [4, 6]],
  ];
  const trees: { x: number; z: number; s: number; y: number }[] = [];
  for (const line of rows)
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i]!;
      const b = line[i + 1]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let u = 0; u < len; u += 0.55)
        for (const s of [1, -1]) {
          const x = a[0] + ((b[0] - a[0]) * u) / len - ((b[1] - a[1]) / len) * s * 0.5;
          const z = a[1] + ((b[1] - a[1]) * u) / len + ((b[0] - a[0]) / len) * s * 0.5;
          if (free(x, z)) trees.push({ x, z, y: -0.03, s: 0.72 + r() * 0.3 });
        }
    }
  for (let c = 0; c < 60; c++) {
    const x = -32 + r() * 40;
    const z = 17 + r() * 26;
    const a = r() * 3.14;
    const n = 3 + Math.floor(r() * 7);
    for (let i = 0; i < n; i++) {
      const px = x + Math.cos(a) * i * 0.42;
      const pz = z + Math.sin(a) * i * 0.42;
      if (free(px, pz)) trees.push({ x: px, z: pz, y: -0.03, s: 0.6 + r() * 0.45 });
    }
  }
  ctx.instances(floraGeometry('cypress').clone(), trees, { leaf: 0.6, sway: 0.5 });

  if (!ctx.near) return;
  // vineyards: short rows of vines on the striped ground
  const vine = ctx.kit('#4a5d22');
  for (let i = 0; i < 4; i++) vine.crown(0.09, { x: -0.24 + i * 0.16, y: 0.02, c: '#3d511c', tip: '#8c9a3e', n: 0, seed: i });
  const vines: { x: number; z: number; ry: number }[] = [];
  for (const [vx, vz, a, rx, rz] of [[-17, 19, 0.4, 2.4, 1.7], [-27, 29, -0.5, 2.6, 1.9], [-16, 32.5, 0.15, 2.4, 1.8], [-2.5, 27, -0.35, 2.6, 1.9], [-19, 36.5, 0.6, 2.2, 1.5], [-2, 36, 0.3, 2.2, 1.6]] as const) {
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (let v = -rz + 0.2; v < rz; v += 0.55)
      for (let u = -rx; u < rx; u += 0.64) {
        const x = vx + u * ca - v * sa;
        const z = vz + u * sa + v * ca;
        if (free(x, z)) vines.push({ x, z, ry: (-a * 180) / Math.PI });
      }
  }
  ctx.instances(vine, vines, { leaf: 0.8 });
  // farmhouses
  for (const [x, z] of [[-18, 16], [-26, 32], [-13, 36], [-3, 24], [3, 33], [-27, 14], [8, 27], [-6, -4], [-20, -8], [-33, -13], [-12, -22], [-28, -27], [4, 13]] as const)
    ctx.town({ x, z, r: 1.1, n: 5, style: 'italian', size: 0.46, lights: LAMP, area: (a, b) => (free(a, b) ? 1 : 0) });
}

// ------------------------------------------------------------------ Leonardo's flying machine

function flyer(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const object = new Group();
  const body = ctx.kit(WOOD);
  // the hooded pilot hangs under the frame
  body.box(0.22, 0.2, 0.7, { c: '#e8e2d4', y: -0.42 }).ball(0.13, { c: '#efe9dc', y: -0.32, z: 0.42, n: 10 }).box(0.24, 0.06, 0.12, { c: '#a3261f', y: -0.33, z: -0.05 });
  body.box(0.07, 0.07, 0.45, { c: '#4a3727', x: 0.07, y: -0.4, z: -0.5 }).box(0.07, 0.07, 0.45, { c: '#4a3727', x: -0.07, y: -0.4, z: -0.5 });
  body.beam([0, 0, -0.95], [0, 0.02, 0.75], 0.06).beam([0, 0, 0.2], [0.14, -0.32, 0.1], 0.035).beam([0, 0, 0.2], [-0.14, -0.32, 0.1], 0.035);
  body.tris([[0, 0, -0.7], [0.42, 0.02, -1.15], [0, 0, -0.98], [0, 0, -0.7], [0, 0, -0.98], [-0.42, 0.02, -1.15]], { c: '#e6d3a8', ao: 0 });
  object.add(ctx.mesh(body, {}, { side: 2 }));
  const wings: Mesh[] = [];
  for (const s of [1, -1]) {
    const k = ctx.kit(WOOD);
    const tips: P3[] = [[0.75 * s, 0.14, 0.42], [2.0 * s, 0.05, 0.12], [1.55 * s, 0, -0.3], [1.0 * s, 0, -0.34], [0.5 * s, 0, -0.44], [0, 0, -0.35]];
    for (let i = 0; i < tips.length - 1; i++) k.face([[0, 0, 0.3], tips[i]!, tips[i + 1]!], { c: i % 2 ? '#d8c192' : '#e6d3a8', ao: 0 });
    for (const t of tips.slice(1, 5)) k.beam([0.75 * s, 0.15, 0.42], t, 0.028);
    k.beam([0, 0.01, 0.3], tips[0]!, 0.05).beam(tips[0]!, tips[1]!, 0.045);
    const m = ctx.mesh(k, {}, { side: 2, thin: 0.6 });
    wings.push(m);
    object.add(m);
  }
  ctx.put(object, true);
  object.scale.setScalar(1.55);
  ctx.tick((t) => wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.1 + Math.sin(t * 1.3) * 0.09))));
  ctx.travel(object, [[2, 10.5, -10], [10, 9, -14], [20, 8, -17], [27, 10, -28], [17, 12.5, -36], [4, 11, -31], [-3, 11.5, -18], [-8, 12, -2]], { speed: 1.9, bank: 0.7, offset: 0.93 });
}

// ------------------------------------------------------------------ carnival fireworks

function fireworks(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const N = 130;
  const COLORS = [[1.0, 0.55, 0.2], [1.0, 0.25, 0.35], [0.45, 0.8, 1.0], [1.0, 0.85, 0.45], [0.7, 0.45, 1.0], [0.4, 1.0, 0.6]];
  const spots: [number, number, number][] = [[9, 12, -29], [18, 14, -25], [13, 16, -33], [21, 11, -20], [5, 13, -22], [14, 11, -18]];
  const quad = new PlaneGeometry(1, 1);
  const r = mulberry(52);
  const shells = spots.map(([x, y, z], s) => {
    const g = new InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute('position', quad.getAttribute('position'));
    g.setAttribute('uv', quad.getAttribute('uv'));
    const a = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const u = r() * 2 - 1;
      const th = r() * 6.283;
      const q = Math.sqrt(1 - u * u);
      a.set([q * Math.cos(th), u, q * Math.sin(th), 0.55 + r() * 0.45], i * 4);
    }
    g.setAttribute('aDir', new InstancedBufferAttribute(a, 4));
    g.instanceCount = N;
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: ctx.air.uTime, uAt: { value: [x, y, z] }, uTint: { value: COLORS[s] }, uPhase: { value: s * 0.61 } },
      vertexShader: /* glsl */ `
attribute vec4 aDir; uniform float uTime, uPhase; uniform vec3 uAt; varying vec2 vUv; varying float vA;
void main() {
  float t = fract(uTime / 3.4 + uPhase);
  float open = 1.0 - pow(1.0 - t, 3.0);
  float trail = fract(float(gl_InstanceID) * 0.381);
  vec3 p = uAt + aDir.xyz * aDir.w * 4.8 * open * (0.55 + 0.45 * step(0.34, trail) + trail * 0.3);
  p.y -= t * t * 2.0;
  vA = smoothstep(0.0, 0.03, t) * pow(1.0 - t, 1.6) * (0.75 + 0.25 * sin(uTime * 23.0 + aDir.w * 90.0));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * (1.1 + 1.0 * aDir.w * (1.0 - t));
  vUv = uv; gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: /* glsl */ `uniform vec3 uTint; varying vec2 vUv; varying float vA;
void main() { float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.6); gl_FragColor = vec4(uTint * 9.0, a * min(1.0, vA * 2.2)); }`,
    });
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;
    mesh.name = 'firework';
    return ctx.put(mesh);
  });
  const glows = spots.map(([x, y, z], s) => ctx.glow({ x, y, z, size: 5, power: 0.22, color: ['#ff8c33', '#ff4059', '#73ccff', '#ffd973', '#b373ff', '#66ff99'][s] }));
  ctx.tick(() => {
    const on = night(ctx) > 0.5;
    for (const m of [...shells, ...glows]) m.visible = on;
  });
}

const build: SceneBuilder = (ctx) => {
  venice(ctx);
  florence(ctx);
  sanGimignano(ctx);
  monteriggioni(ctx);
  forli(ctx);
  rome(ctx);
  countryside(ctx);
  flyer(ctx);
  fireworks(ctx);

  ctx.plant('broad', { mask: 'broad', n: 5200, size: [0.24, 0.58], tint: ['#ffffff', '#e2d9a0', '#c4c88c', '#f0c890'] });
  ctx.plant('olive', { mask: 'olive', n: 2000, size: [0.3, 0.55] });
  ctx.plant('pine', { n: 1500, size: [0.35, 0.7], area: (x, z) => (z < -34 && ctx.h(x, z) > 1.5 && ctx.h(x, z) < 4.4 ? 1 : 0) });
  ctx.plant('cypress', { n: 700, size: [0.35, 0.7], seed: 7, area: (x, z) => (z > 8 && x < 12 && ctx.h(x, z) < 2.6 && ctx.mask('olive', x, z) > 0.2 ? 1 : 0) });
  ctx.clouds({ y: 14.5, n: 7, reach: 72, alpha: 0.34, hole: 0.55 });
};
export default build;
