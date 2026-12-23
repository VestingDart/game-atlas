import type { Kit, P3, Part } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

const LOG = '#6a4f38';
const LOG_DARK = '#4d3828';
const PLANK = '#8a6c4a';
const THATCH = '#8a7644';
const SNOW = '#cfd8de';
const STONE = '#7f7b73';
const LIGHT = '#ffb35c';

type Lodge = Part & { w?: number; h?: number; l?: number; roof?: string; wall?: string; porch?: boolean; chimney?: boolean };

/** Nordic lodge: stone footing, log walls, steep roof down to the eaves, crossed gable boards. Door faces +z. */
export function lodge(k: Kit, o: Lodge): void {
  const { w = 1, h = 0.55, l = 1.4, roof = THATCH, wall = LOG, porch = true, chimney = true, s: size = 1, ...at } = o;
  k.at({ ...at, s: size * 0.68 }, (q) => {
    q.box(w * 1.08, 0.16, l * 1.06, { c: STONE });
    q.box(w, h, l, { y: 0.12, c: wall });
    for (const s of [-1, 1]) for (const e of [-1, 1]) q.cyl(0.055, 0.06, h + 0.16, { x: (s * w) / 2, z: (e * l) / 2, n: 6, c: LOG_DARK });
    const ry = h + 0.08;
    const rise = w * 0.86;
    q.roof(l * 1.22, rise, w * 1.38, { y: ry, ry: 90, c: roof });
    q.box(0.09, 0.09, l * 1.28, { y: ry + rise - 0.06, c: LOG_DARK });
    // gable: planks, crossed boards that end in horns
    for (const e of [-1, 1]) {
      const z = (e * l * 1.22) / 2 + e * 0.02;
      for (const s of [-1, 1]) {
        q.beam([s * w * 0.68, ry, z], [-s * w * 0.13, ry + rise * 1.2, z], 0.075, { c: PLANK });
        q.beam([-s * w * 0.13, ry + rise * 1.2, z], [-s * w * 0.27, ry + rise * 1.26, z + e * 0.05], 0.055, { c: PLANK });
      }
    }
    q.box(w * 0.26, h * 0.82, 0.05, { y: 0.14, z: l / 2 + 0.01, c: '#2c2018' }).box(w * 0.18, h * 0.66, 0.05, { y: 0.14, z: l / 2 + 0.03, c: LIGHT, glow: 0.55, ao: 0 });
    q.windows(l * 0.62, 0.16, 3, 1, { x: w / 2 + 0.01, y: h * 0.55, ry: 90, c: LIGHT, size: 0.13 });
    q.windows(l * 0.62, 0.16, 3, 1, { x: -w / 2 - 0.01, y: h * 0.55, ry: -90, c: LIGHT, size: 0.13 });
    if (porch) {
      for (const s of [-1, 1]) q.cyl(0.04, 0.045, h * 0.95, { x: s * w * 0.32, z: l / 2 + 0.36, n: 5, c: LOG_DARK });
      q.box(w * 0.82, 0.05, 0.46, { y: h * 0.95, z: l / 2 + 0.22, rx: 12, c: roof }).box(w * 0.86, 0.08, 0.44, { z: l / 2 + 0.24, c: PLANK });
    }
    if (chimney) q.box(0.2, rise + 0.32, 0.2, { x: w * 0.24, y: h, z: -l * 0.24, c: STONE, top: 0.85 });
  });
}

function fence(k: Kit, pts: readonly (readonly [number, number])[]): void {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42));
    for (let j = 0; j <= n; j++) k.cyl(0.03, 0.035, 0.34, { x: a[0] + ((b[0] - a[0]) * j) / n, z: a[1] + ((b[1] - a[1]) * j) / n, n: 5, c: LOG_DARK });
    for (const y of [0.16, 0.28]) k.beam([a[0], y, a[1]], [b[0], y, b[1]], 0.035, { c: PLANK });
  }
}

function pier(k: Kit, a: readonly [number, number], b: readonly [number, number], y: number, w = 0.5): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ry = (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
  k.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, ry }, (q) => {
    const n = Math.round(len / 0.16);
    for (let i = 0; i < n; i++) q.box(w, 0.05, 0.13, { y, z: -len / 2 + (i + 0.5) * (len / n), c: i % 3 ? PLANK : '#7a5c3e' });
    for (let i = 0; i <= Math.round(len / 0.7); i++) for (const s of [-1, 1]) q.cyl(0.045, 0.05, 1.3, { x: (s * w) / 2, y: y - 1.05, z: -len / 2 + Math.min(len, i * 0.7), n: 5, c: LOG_DARK });
  });
}

/** Flusswald: one street, the saw mill on the river with a turning wheel. */
export function riverwood(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z);
  const k = ctx.kit(LOG);
  lodge(k, { x: -1.9, z: -0.3, ry: 70, w: 1.0, l: 1.5 });
  lodge(k, { x: -1.6, z: 1.1, ry: 105, w: 0.85, l: 1.15 });
  lodge(k, { x: 1.35, z: -1.0, ry: -50, w: 1.3, l: 1.9, h: 0.8 });
  lodge(k, { x: 1.9, z: 0.6, ry: -95, w: 0.95, l: 1.3 });
  lodge(k, { x: 0.5, z: 1.55, ry: 170, w: 0.9, l: 1.2 });
  lodge(k, { x: -0.6, z: 2.3, ry: 160, w: 0.75, l: 1, porch: false });
  fence(k, [[-1.2, 3], [0.8, 3], [2.4, 1.9]]);
  // saw mill
  k.at({ x: -0.55, z: -1.55, ry: 121, s: 0.8 }, (q) => {
    q.box(1.0, 0.1, 2.0, { y: 0.42, c: PLANK });
    for (const s of [-1, 1]) for (const e of [-1, 0, 1]) q.cyl(0.05, 0.06, e ? 1.3 : 1.3, { x: s * 0.45, z: e * 0.9, n: 5, c: LOG_DARK });
    q.roof(2.3, 0.7, 1.35, { y: 1.28, ry: 90, c: THATCH });
    q.cyl(0.11, 0.11, 1.6, { x: -0.1, y: 0.62, z: -0.8, rx: 90, n: 8, c: '#a5845a' });
    q.cyl(0.3, 0.3, 0.03, { x: 0.06, y: 0.7, z: 0.2, rz: 90, n: 16, c: '#a9acae' });
    for (let i = 0; i < 6; i++) q.cyl(0.09, 0.09, 1.1, { x: -1.0 + (i % 3) * 0.19, y: 0.1 + Math.floor(i / 3) * 0.17, z: 0.7, rx: 90, n: 7, c: i % 2 ? '#94744c' : '#7d5f40' });
  });
  ctx.mesh(k, { x, y: y - 0.12, z, ry: 0 }, { glow: 2.8 });
  if (!ctx.near) return;
  const w = ctx.kit(PLANK);
  w.hoop(0.55, 0.05, { y: -0.55, c: LOG_DARK, n: 18 }).hoop(0.55, 0.05, { y: -0.55, z: 0.32, c: LOG_DARK, n: 18 });
  for (let i = 0; i < 10; i++) w.at({ rz: i * 36 }, (q) => q.box(0.05, 0.24, 0.4, { y: 0.42, z: 0.16 }).beam([0, 0, 0.16], [0, 0.5, 0.16], 0.04, { c: LOG_DARK }));
  const wheel = ctx.mesh(w, { x: x - 1.05, y: ctx.h(x - 1.4, z - 2.3) + 0.42, z: z - 2.2, ry: 31 });
  ctx.tick((_t, dt) => { wheel.rotateZ(dt * 0.7); });
  for (const [a, b] of [[1.4, -1.2], [-1.9, -0.4]] as const) ctx.plume({ x: x + a, z: z + b, y: y + 1.7, color: '#b9b4ac', n: 9, size: [0.12, 0.6], height: 1.7, life: 6, alpha: 0.5, drift: [0.5, 0.2] });
  ctx.fire({ x: x - 0.4, z: z + 0.2, size: 0.22 });
}

/** Falkenring: dark lodges between the trees, a long hall for the jarl, graves on the slope. */
export function falkreath(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit(LOG);
  const dark = '#5d5a3a';
  lodge(k, { x: 0.2, z: -1.6, ry: 6, w: 1.7, l: 2.6, h: 0.95, roof: dark });
  for (const [a, b, ry, s] of [[-1.9, -0.6, 70, 1], [-1.7, 1.1, 95, 0.9], [1.9, -0.4, -75, 1], [1.8, 1.2, -100, 0.95], [0.3, 1.9, 175, 0.9], [-2.6, 2.3, 130, 0.8], [-0.95, 1.7, 165, 0.85], [1.5, 2.5, -150, 0.85], [-2.7, 0.35, 80, 0.8]] as const) lodge(k, { x: a, z: b, ry, s, roof: dark, wall: '#5f4733' });
  k.cyl(0.32, 0.36, 0.26, { x: 0, z: 0.35, n: 10, c: STONE }).cyl(0.24, 0.24, 0.28, { x: 0, z: 0.35, n: 10, c: '#1f2c33' });
  ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.12 }, { glow: 2.8 });
  if (!ctx.near) return;
  const g = ctx.kit('#8b8d87');
  for (let i = 0; i < 34; i++) {
    const [a, b] = [(i % 7) * 0.4 + ctx.rnd() * 0.12, Math.floor(i / 7) * 0.42 + ctx.rnd() * 0.1];
    const gx = -4.6 + a;
    const gz = -0.9 + b;
    g.at({ x: gx, z: gz, y: ctx.h(x + gx, z + gz) - ctx.h(x, z), ry: (ctx.rnd() - 0.5) * 24, rz: (ctx.rnd() - 0.5) * 12 }, (q) => q.box(0.16, 0.26 + ctx.rnd() * 0.12, 0.06, { y: -0.04, c: i % 3 ? '#8b8d87' : '#74776f' }));
  }
  ctx.mesh(g, { x, z, y: ctx.h(x, z) });
  ctx.plume({ x: x + 0.5, z: z - 2.1, y: ctx.h(x, z) + 1.9, color: '#a7a39c', n: 9, size: [0.14, 0.7], height: 1.8, life: 6, alpha: 0.45, drift: [0.5, 0.2] });
  ctx.fire({ x, z: z + 1.05, size: 0.24 });
}

/** Dämmerstern: snowed-in houses round the bay, two piers, a ship and the mine in the hill. */
export function dawnstar(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit(LOG);
  const y = ctx.h(x, z);
  for (const [a, b, ry, s] of [[-2.1, 0.5, 40, 1], [-0.6, 0.9, 185, 1.15], [1.0, 0.7, 170, 0.95], [2.3, 0.1, -50, 1], [-1.4, -0.9, 60, 0.85], [1.4, -0.8, -100, 0.85], [0.2, 0.0, 175, 1], [-3, -0.4, 30, 0.8], [0.35, 1.8, 190, 0.9]] as const)
    lodge(k, { x: a, z: b, y: Math.max(-0.5, ctx.h(x + a, z + b) - y), ry, s, roof: SNOW });
  pier(k, [-0.4, -1.4], [-0.8, -4.6], 0.42 - y);
  pier(k, [1.4, -1.6], [1.9, -4.2], 0.42 - y);
  ctx.mesh(k, { x, z, y: y - 0.1 }, { glow: 2.8 });
}

/** Rifton: walled town on stilts, a canal through the middle, bridges and a guard at the lake gate. */
export function riften(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit(LOG);
  const wall = '#8c7859';
  const ring: [number, number][] = [[-3.1, -2.3], [2.9, -2.5], [3.5, 0.3], [2.9, 2.2], [-2.7, 2.3], [-3.5, 0.2]];
  k.wall(ring, 0.75, 0.2, { closed: true, c: wall });
  for (const [a, b] of ring) k.tower(0.34, 1.25, { x: a, z: b, n: 8, c: wall, roof: 0.6, roofC: '#5f4a2b' });
  // canal with plank walks
  k.box(6.2, 0.1, 0.74, { y: 0.05, z: 0.2, c: '#2c5560', ao: 0 });
  for (const s of [-1, 1]) k.box(6, 0.24, 0.2, { z: 0.2 + s * 0.48, c: PLANK });
  for (const a of [-1.7, 0, 1.7]) k.box(0.44, 0.07, 1.25, { x: a, y: 0.3, z: 0.2, c: '#9a7850' });
  // Mistveil: the big hall
  lodge(k, { x: 1.5, z: -1.35, ry: -4, w: 1.9, l: 2.2, h: 1.1, roof: '#6a5530' });
  for (const [a, b, ry] of [[-2.2, -1.4, 5], [-1.05, -1.5, -4], [0.05, -1.55, 4], [-2.1, 1.35, 178], [-1.0, 1.4, 184], [0.15, 1.35, 176], [1.25, 1.4, 182], [2.3, 1.2, 190], [2.75, -0.7, -80]] as const) lodge(k, { x: a, z: b, ry, s: 0.82, chimney: a % 2 > 0, roof: b > 0 ? '#7a6438' : '#6a5530' });
  pier(k, [-0.4, 2.3], [-0.2, 5.4], 0.28, 0.6);
  pier(k, [-0.3, 4.3], [2.4, 4.7], 0.28, 0.5);
  ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.05 }, { glow: 2.8 });
  if (ctx.near) for (const [a, b] of [[-2.6, 0.9], [2.4, -0.3]] as const) ctx.glow({ x: x + a, z: z + b, y: ctx.h(x, z) + 0.6, color: LIGHT, size: 1.6, power: 0.4 });
}

/** The few houses that are left of Winterfeste, one hangs over the edge. */
export function winterhold(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit(LOG);
  const y = ctx.h(x, z);
  for (const [a, b, ry, s] of [[-1.6, 0.6, 50, 1], [-0.7, 1.7, 160, 0.9], [1.5, 1.3, -130, 1], [1.7, -0.2, -80, 0.9]] as const) lodge(k, { x: a, z: b, y: ctx.h(x + a, z + b) - y, ry, s, roof: SNOW });
  // ruins: posts and half a frame
  for (const [a, b] of [[-2.2, -0.9], [2.6, -1.3]] as const) for (let i = 0; i < 4; i++) k.beam([a + (i % 2) * 0.7, ctx.h(x + a, z + b) - y, b + (i >> 1) * 0.8], [a + (i % 2) * 0.7 + 0.12 * i, ctx.h(x + a, z + b) - y + 0.3 + i * 0.16, b + (i >> 1) * 0.8], 0.09, { c: LOG_DARK });
  ctx.mesh(k, { x, z, y: y - 0.1 }, { glow: 2.8 });
}

/** Hoch-Hrothgar: heavy grey monastery with twin stairs, half sunk in the mountain. Front +z. */
export function hrothgar(k: Kit): void {
  const c = '#74777d';
  const d = '#5a5d64';
  k.box(3.4, 0.5, 2.0, { c: d, top: 0.96 });
  k.at({ y: 0.5 }, (q) => {
    q.box(2.5, 0.95, 1.3, { c, top: 0.94 }).box(2.6, 0.12, 1.36, { y: 0.92, c: d });
    q.box(1.4, 0.85, 1.05, { y: 1.02, c, top: 0.92 }).box(1.45, 0.1, 1.08, { y: 1.85, c: d }).box(0.72, 0.8, 0.7, { y: 1.93, c, top: 0.85 }).spire(0.52, 0.5, 4, { y: 2.72, ry: 45, c: d });
    for (const s of [-1, 1]) {
      q.box(0.62, 1.5, 0.8, { x: s * 1.42, z: 0.2, c, top: 0.86 }).spire(0.44, 0.46, 4, { x: s * 1.42, z: 0.2, y: 1.5, ry: 45, c: d });
      for (let i = 0; i < 6; i++) q.box(0.5, 0.09, 0.2, { x: s * 0.78, y: -0.42 + i * 0.08, z: 1.62 - i * 0.16, c: i % 2 ? c : d });
      q.box(0.2, 1.05, 0.2, { x: s * 0.42, z: 0.66, c: d }).box(0.24, 0.7, 0.03, { x: s * 0.42, y: 0.2, z: 0.78, c: '#38506a' });
    }
    q.windows(1.9, 0.4, 6, 1, { y: 0.36, z: 0.655, c: LIGHT, size: 0.13 }).windows(0.9, 0.3, 3, 1, { y: 1.32, z: 0.53, c: LIGHT, size: 0.12 });
    q.box(0.42, 0.66, 0.05, { z: 0.665, c: '#2a2422' });
  });
}
export type { P3 };
