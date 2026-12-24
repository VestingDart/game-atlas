import type { Kit, P3 } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';
import { BONE, COPPER, LAMP, METAL, STONE_DARK, TEAL, bunker } from './things';

const D = Math.PI / 180;
const HULL = '#a39684';
const HULL_DARK = '#4a423e';

/** Tent roof on four poles, one corner pulled up. */
export function awning(k: Kit, w: number, d: number, h: number, o: { x?: number; z?: number; y?: number; ry?: number; c: string }): void {
  k.at(o, (q) => {
    const c: P3[] = [[-w / 2, h * 0.8, d / 2], [w / 2, h, d / 2], [w / 2, h * 0.85, -d / 2], [-w / 2, h * 1.15, -d / 2]];
    const m: P3 = [0, h * 0.82, 0];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [c[i]!, c[(i + 1) % 4]!];
      q.tris([a, b, m, b, a, m], { c: o.c, ao: 0 });
      q.beam([a[0], 0, a[2]], a, 0.06, { c: '#5a4030' });
    }
  });
}

/** Tall funnel that wrings water out of the wind. */
export function windtrap(k: Kit, x: number, z: number, h: number, ry = 0): void {
  k.at({ x, z, ry }, (q) => {
    q.box(0.5, h, 0.5, { c: '#8f6d4c', top: 0.7 });
    q.extrude([[-0.5, 0], [0.45, 0], [0.75, 1], [-0.25, 0.75]], 0.62, { y: h - 0.1, ry: 90, c: '#c6a271' });
    for (let i = 0; i < 3; i++) q.box(0.5, 0.05, 0.12, { y: h + 0.2 + i * 0.2, z: 0.6 + i * 0.06, c: HULL_DARK });
  });
}

/** Sheol: the hull of a freighter, torn in two, glowing where the reactor lies open. Bow points to +x. */
export function wreck(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit(HULL);
  const y = ctx.h(x, z);
  const n = ctx.near ? 22 : 12;
  // stern: three engine bells, open towards the break
  k.at({ x: -3.4, y: 0.7, rz: 9, ry: 14 }, (q) => {
    q.lathe([[1.0, -1.7], [1.5, -1], [1.75, 0.4], [1.7, 1.8]], { rz: -90, n, open: true, c: HULL });
    q.lathe([[1.6, -0.9], [1.55, 1.75]], { rz: -90, n, open: true, c: '#2c2624', ao: 0 });
    for (const [a, b] of [[0, 0.62], [0.55, -0.32], [-0.55, -0.32]] as const) q.lathe([[0.28, 0], [0.36, 0.3], [0.5, 0.75]], { x: -1.6, y: b, z: a, rz: 90, n: 12, open: true, c: HULL_DARK });
    for (let i = 0; i < 4; i++) q.hoop(1.68 + Math.min(i, 2) * 0.04, 0.07, { x: -0.7 + i * 0.75, y: -1.68 - Math.min(i, 2) * 0.04, ry: 90, n, c: '#7d6f60' });
    for (const s of [-1, 1]) q.extrude([[-1.4, 0], [0.7, 0], [-0.5, 1.9], [-1.3, 1.9]], 0.16, { y: 0.4, z: s * 1.3, rx: s * 52, c: COPPER });
    q.extrude([[-1.4, 0], [0.9, 0], [-0.4, 2.2], [-1.3, 2.2]], 0.18, { y: 1.4, c: COPPER });
    q.box(2, 0.34, 0.07, { x: 0.3, y: 0.35, z: 1.76, c: TEAL });
  });
  // bare ribs and a snapped keel between the halves
  for (let i = 0; i < 6; i++) k.hoop(1.6 - i * 0.05, 0.09, { x: -1.3 + i * 0.52, y: -1.05 + Math.sin(i * 2.2) * 0.12, z: i * 0.06, ry: 90 + Math.sin(i * 1.7) * 9, arc: 150 + ((i * 47) % 90), rz: 0, c: '#5c4c42', n: 16 });
  k.tube([[-2, -0.4, 0], [0, -0.25, 0.1], [2, -0.5, 0.35]], 0.16, { c: '#5c4c42', n: 5 });
  for (let i = 0; i < 7; i++) k.tube([[-1.7 + i * 0.4, 1.5 - i * 0.1, 0.4 - (i % 3) * 0.4], [-1.2 + i * 0.4, 0.9, 0.5 - (i % 3) * 0.4], [-0.9 + i * 0.3, 0.2, 0.6 - (i % 3) * 0.5]], 0.035, { c: i % 2 ? COPPER : '#2c2624', n: 4 });
  // bow: nose down in the ground, cockpit glass dark
  k.at({ x: 3.3, y: 0.35, z: 0.5, rz: -13, ry: -16 }, (q) => {
    q.lathe([[1.6, -1.3], [1.62, 0.2], [1.35, 1.7], [0.8, 2.8], [0.12, 3.3]], { rz: -90, n, open: true, c: HULL });
    q.lathe([[1.5, -1.28], [1.5, 0.4], [1.2, 1.6]], { rz: -90, n, open: true, c: '#2c2624', ao: 0 });
    q.ball(0.62, { x: 1.3, y: 1.05, squash: 0.6, c: '#26343c', n: 12 });
    for (let i = 0; i < 3; i++) q.hoop(1.63 - i * 0.03, 0.06, { x: -0.9 + i * 0.7, y: -1.63 + i * 0.03, ry: 90, n, c: '#7d6f60' });
    q.box(1.7, 0.3, 0.07, { x: 0, y: 0.3, z: 1.6, c: TEAL });
    q.windows(1.6, 0.2, 5, 1, { x: 0, y: -0.15, z: 1.62, c: '#1c1a1a', size: 0.16 });
  });
  // reactor core
  k.ball(0.5, { x: 0.1, y: 0.5, z: 0.1, c: '#7ccf3e', glow: 0.75, n: 12, ao: 0 });
  for (let i = 0; i < 3; i++) k.hoop(0.8, 0.05, { x: 0.1, y: -0.3, z: 0.1, ry: i * 60, c: '#3a3634', n: 14 });
  // plates and drums thrown about, warning posts
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const r = 2.5 + (i % 4) * 0.5;
    if (i % 3) k.box(0.5 + (i % 3) * 0.25, 0.06, 0.5, { x: Math.sin(a) * r, z: Math.cos(a) * r * 0.8, y: 0.05, ry: i * 40, rx: 14 * ((i % 3) - 1), c: i % 2 ? HULL : '#6f5f52' });
    else k.cyl(0.16, 0.16, 0.42, { x: Math.sin(a) * r, z: Math.cos(a) * r * 0.8, n: 8, c: '#c9a02a' });
  }
  for (const [px, pz] of [[-1.8, 2.6], [1.9, 2.9], [3.3, -2]] as const) k.cyl(0.04, 0.05, 1.1, { x: px, z: pz, n: 5, c: METAL }).extrude([[-0.22, 0], [0.22, 0], [0, 0.4]], 0.05, { x: px, z: pz, y: 0.95, c: '#e8b820' });
  ctx.mesh(k, { x, z, y: y + 0.1, ry: 10 }, { glow: 2.4, gloss: 0.25 });
  if (ctx.near) {
    ctx.glow({ x, z, y: y + 0.8, color: '#8cff5a', size: 4.6, power: 0.45, pulse: 0.3 });
    ctx.plume({ x, z, y: y + 0.9, color: '#8fae52', n: 9, size: [0.4, 1.8], height: 3, spread: 0.5, life: 7, alpha: 0.28, drift: [0.7, 0.3] });
  }
}

/** Vermillius: a trial gate cut from the red rock, a flight of steps, cloths and fire bowls. Front +z. */
export function shrine(ctx: WorldCtx, x: number, z: number, ry: number): void {
  const k = ctx.kit('#c26a4a');
  for (let i = 0; i < 5; i++) k.box(3.4 - i * 0.16, 0.16, 0.42, { y: i * 0.16, z: 2.0 - i * 0.36, c: i % 2 ? '#d08058' : '#c26a4a' });
  k.box(4.6, 0.8, 2.4, { z: -0.9, c: '#ad5a3e', top: 0.95 });
  k.at({ y: 0.8, z: -0.9 }, (q) => {
    for (const s of [-1, 1]) {
      q.box(1.05, 3.5, 1.3, { x: s * 1.35, c: '#c26a4a', top: 0.72 });
      for (let j = 0; j < 4; j++) q.box(0.92 - j * 0.05, 0.1, 1.36 - j * 0.07, { x: s * 1.35, y: 0.5 + j * 0.8, c: '#8f4530' });
      q.box(0.5, 2.2, 0.06, { x: s * 1.33, y: 0.9, z: 0.63, c: s > 0 ? '#e0a64a' : TEAL, rx: -5 });
      q.lathe([[0.1, 0], [0.13, 0.5], [0.34, 0.7]], { x: s * 2.15, z: 1.0, n: 10, c: '#5a3a2c' }).ball(0.2, { x: s * 2.15, y: 0.78, z: 1.0, c: '#ffb24a', glow: 1.6, n: 7 });
    }
    // stepped lintel with a disc
    q.box(4.0, 0.42, 1.35, { y: 3.4, c: '#d08058' }).box(3.3, 0.36, 1.15, { y: 3.82, c: '#c26a4a' }).box(2.3, 0.32, 0.95, { y: 4.18, c: '#d08058' });
    q.cyl(0.42, 0.42, 0.12, { y: 3.82, z: 0.72, rx: 90, n: 18, c: '#e8b45c' }).cyl(0.2, 0.2, 0.16, { y: 3.82, z: 0.74, rx: 90, n: 12, c: '#5a2418' });
    // the way in: dark, light far inside
    q.box(1.75, 3.2, 0.1, { z: -0.35, c: '#2c1512', ao: 0 }).box(0.95, 2.1, 0.08, { z: -0.26, c: '#e8923c', glow: 0.5, ao: 0 });
  });
  bunker(k, 1.1, 0.8, 1, { x: 2.9, z: 0.9, ry: -20, c: '#a8593e' });
  awning(k, 1.6, 1.3, 1, { x: -2.9, z: 0.9, ry: 20, c: '#d8a860' });
  ctx.mesh(k, { x, z, ry, y: ctx.h(x, z) - 0.2 }, { glow: 2.2 });
}

/** The Shield Wall fort: a gate as high as the first terrace, watch towers and a landing shelf. Front +z. */
export function wallFort(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit('#b98058');
  const y = ctx.h(x, z) - 0.6;
  k.box(12.5, 1.1, 5, { z: 0.6, c: '#a26c48', top: 0.95 });
  k.at({ y: 1 }, (q) => {
    q.box(8.4, 4.4, 2.8, { z: -0.6, c: '#b98058', top: 0.88 });
    for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) q.box(0.34, 4.5, 0.5, { x: -3.8 + i * 0.95, z: 0.72, rx: -4, c: '#94603f' });
    q.box(7.6, 0.4, 2.7, { y: 4.4, z: -0.6, c: '#7d4e36' });
    q.windows(6.8, 0.4, 12, 1, { y: 3.35, z: 0.72, c: LAMP, size: 0.2 });
    // hangar gate, half open
    q.box(2.7, 3, 0.3, { z: 0.72, c: '#6a4230' }).box(2.2, 2.6, 0.34, { z: 0.74, c: '#f0a850', glow: 0.55, ao: 0 });
    for (const s of [-1, 1]) q.box(0.72, 2.6, 0.12, { x: s * 0.74, z: 0.96, c: '#5e544c' }).box(0.6, 0.1, 0.16, { x: s * 0.74, y: 1.2, z: 0.98, c: '#d8a030' });
    for (const s of [-1, 1]) {
      q.box(2, 6.6, 2.2, { x: s * 5, z: -0.3, c: '#a9724c', top: 0.7 });
      q.box(1.9, 0.5, 2.0, { x: s * 5, y: 6.6, z: -0.3, c: '#7d4e36' }).box(1.2, 0.9, 1.3, { x: s * 5, y: 7.1, z: -0.3, c: '#b98058', top: 0.8 });
      q.windows(0.9, 2.6, 2, 4, { x: s * 5, y: 3, z: 0.72, c: LAMP, size: 0.17 });
      q.ball(0.22, { x: s * 5, y: 8.25, z: -0.3, c: '#ff5a3a', glow: 2.2, n: 8 });
      q.box(0.7, 2.6, 0.05, { x: s * 3.35, y: 0.9, z: 1.08, c: '#2f7a54' }).cone(0.2, 0.3, { x: s * 3.35, y: 2.7, z: 1.12, n: 4, c: '#e8c070' });
    }
    // dish and masts on the roof
    q.lathe([[0.05, 0], [0.9, 0.42]], { x: -1.8, y: 5.4, z: -0.6, rx: 42, n: 14, open: true, c: BONE }).beam([-1.8, 4.8, -0.8], [-1.8, 5.5, -0.65], 0.1, { c: METAL });
    for (const [a, h] of [[1.2, 2.4], [1.8, 1.6]] as const) q.cyl(0.03, 0.06, h, { x: a, y: 4.8, z: -0.8, n: 5, c: METAL });
    // shelf in front, marked for landing
    q.cyl(1.75, 1.85, 0.22, { x: 0, z: 2.9, n: 20, c: '#6a5c50' }).cyl(1.3, 1.3, 0.24, { x: 0, z: 2.9, n: 20, c: '#8a7a68' });
    for (let i = 0; i < 8; i++) q.ball(0.08, { x: Math.sin(i * 45 * D) * 1.6, y: 0.27, z: 2.9 + Math.cos(i * 45 * D) * 1.6, c: '#ffd890', glow: 2, n: 5 });
  });
  ctx.mesh(k, { x, z, y }, { glow: 2.4 });
}

/** Cliff village in the rift: houses on ledges, ladders and a rope bridge between two hanging platforms. */
export function riftVillage(ctx: WorldCtx, a: P3, b: P3): void {
  const k = ctx.kit(METAL);
  const at = (t: number, sag: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  const n = 26;
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const ang = Math.atan2(b[0] - a[0], b[2] - a[2]);
  const [sx, sz] = [Math.cos(ang) * 0.42, -Math.sin(ang) * 0.42];
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.5) / n, 1.2);
    k.box(0.95, 0.07, (len / n) * 0.72, { x: p[0], y: p[1], z: p[2], ry: ang / D, c: i % 3 ? '#c9a06a' : '#a97f50' });
  }
  for (const s of [-1, 1]) {
    k.tube(Array.from({ length: 15 }, (_, i) => { const p = at(i / 14, 1.2); return [p[0] + sx * s, p[1] + 0.55, p[2] + sz * s] as const; }), 0.04, { c: BONE, n: 4 });
    for (let i = 1; i < 14; i += 2) { const p = at(i / 14, 1.2); k.beam([p[0] + sx * s, p[1], p[2] + sz * s], [p[0] + sx * s, p[1] + 0.55, p[2] + sz * s], 0.035, { c: BONE }); }
  }
  for (const i of [3, 7, 11]) { const p = at(i / 14, 1.2); k.ball(0.12, { x: p[0] + sx, y: p[1] + 0.32, z: p[2] + sz, c: LAMP, glow: 2.4, n: 6 }); }
  for (const [p, dir] of [[a, -1], [b, 1]] as const) {
    k.at({ x: p[0], y: p[1], z: p[2], ry: ang / D }, (q) => {
      q.box(3.2, 0.26, 2.4, { y: -0.26, z: dir * 1.0, c: STONE_DARK });
      for (const s of [-1, 1]) {
        q.box(0.42, 2.3, 0.42, { x: s * 0.62, z: dir * 0.05, c: '#a3714c', top: 0.75 }).ball(0.15, { x: s * 0.62, y: 2.45, z: dir * 0.05, c: LAMP, glow: 2.4, n: 6 });
        q.beam([s * 1.4, -3, dir * 1.6], [s * 1.4, -0.2, dir * 0.2], 0.13, { c: '#6a4a34' });
      }
      q.box(1.7, 0.16, 0.3, { y: 2.05, z: dir * 0.05, c: '#7d4e36' });
      bunker(q, 1.3, 1.3, 1.1, { x: -0.9, z: dir * 1.7, c: '#c08a5c' });
      bunker(q, 1.1, 1.9, 1, { x: 0.8, z: dir * 1.9, c: '#a9744c' });
      awning(q, 1.1, 0.9, 0.9, { x: 1.2, z: dir * 0.7, c: dir > 0 ? '#c0542e' : TEAL });
    });
  }
  ctx.mesh(k, {}, { glow: 2.4 });
  if (!ctx.near) return;
  for (const [p, dir] of [[a, -1], [b, 1]] as const) {
    const [fx, fz] = [p[0] + Math.sin(ang) * dir * 0.9, p[2] + Math.cos(ang) * dir * 0.9];
    ctx.fire({ x: fx, z: fz, y: p[1] + 0.05, size: 0.5 });
    ctx.glow({ x: fx, z: fz, y: p[1] + 1, color: '#ff9a48', size: 6, power: 0.35, pulse: 0.15 });
  }
}

/** Arrakeen: eight slanted walls around a palace in tiers, with market, gardens and landing pad. */
export function arrakeen(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit('#d0ac7c');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    // the wall towards the viewer is the gate
    k.at({ x: Math.sin(a) * 6.3, z: Math.cos(a) * 6.3, ry: a / D }, (q) => {
      q.box(4.9, 1.9, 1.3, { c: '#c49a6a', top: 0.82 }).box(4.2, 0.2, 0.9, { y: 1.9, c: '#a9804e' });
      for (let j = -2; j <= 2; j++) q.box(0.22, 1.8, 0.24, { x: j * 0.85, z: 0.56, rx: -8, c: '#b08458' });
      q.box(1.45, 3.1, 1.8, { x: 2.4, c: '#b98d5e', top: 0.62 }).box(1.0, 0.22, 1.2, { x: 2.4, y: 3.1, c: '#8f6840' });
      q.windows(0.4, 0.7, 1, 2, { x: 2.4, y: 1.5, z: 0.72, c: LAMP, size: 0.16 });
      if (i === 7 || i === 0) q.box(1.3, 1.5, 0.3, { x: i ? 0.6 : -0.6, z: 0.6, c: '#5c3c28' }).box(0.9, 1.15, 0.34, { x: i ? 0.6 : -0.6, z: 0.62, c: '#f0b060', glow: 0.5 });
    });
  }
  // palace in four tiers with buttresses
  const tier = (w: number, h: number, d: number, y: number, c: string) => {
    k.box(w, h, d, { y, c, top: 0.8 }).box(w * 0.86, 0.22, d * 0.86, { y: y + h, c: '#8f6840' });
    k.windows(w * 0.62, 0.36, Math.round(w * 2.4), 1, { y: y + h * 0.5, z: (d / 2) * 0.92, c: LAMP, size: 0.15 });
    k.windows(d * 0.6, 0.36, Math.round(d * 2.2), 1, { y: y + h * 0.5, x: (w / 2) * 0.92, ry: 90, c: LAMP, size: 0.15 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(0.55, h * 1.12, 0.55, { x: (s * w) / 2.15, z: (e * d) / 2.15, y, c: '#c0935f', top: 0.6 });
  };
  tier(5.6, 1.9, 4.2, 0, '#d8b886');
  tier(4.1, 1.7, 3, 2, '#dcc090');
  tier(2.7, 1.7, 2.1, 3.9, '#d8b886');
  tier(1.5, 1.8, 1.3, 5.8, '#e2c898');
  k.cone(0.55, 1.6, { y: 7.8, c: COPPER, n: 4 });
  for (const s of [-1, 1]) {
    k.box(0.62, 1.7, 0.05, { x: s * 1.5, y: 0.15, z: 2.16, rx: -6, c: '#2f7a54' }).box(0.3, 0.3, 0.07, { x: s * 1.5, y: 1.05, z: 2.12, rx: -6, c: '#e8c070' });
    k.cyl(0.3, 0.42, 4.2, { x: s * 2.5, z: -1.7, n: 10, c: '#c9a270' }).ball(0.42, { x: s * 2.5, y: 4.2, z: -1.7, half: true, c: '#5f9a8c', n: 12 });
  }
  for (let i = 0; i < 4; i++) k.box(1.7 - i * 0.12, 0.12, 0.26, { y: i * 0.12, z: 2.95 - i * 0.22, c: '#c49a6a' });
  // town between palace and wall
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (ctx.rnd() - 0.5) * 0.14;
    if (Math.abs(Math.sin(a / 2)) < 0.13) continue;
    const d = 3.9 + (i % 2) * 0.95;
    bunker(k, 0.75 + ctx.rnd() * 0.45, 0.45 + ctx.rnd() * 0.75, 0.75, { x: Math.sin(a) * d, z: Math.cos(a) * d, ry: a / D + (ctx.rnd() - 0.5) * 24, c: i % 3 ? '#c49a6a' : '#d2ae80' });
  }
  for (const [ax, az, c] of [[-0.95, 4.2, '#c0542e'], [1, 4.4, TEAL], [-1.3, 5.1, '#e0b050'], [1.5, 5.2, '#8c3a2a']] as const) awning(k, 0.9, 0.7, 0.62, { x: ax, z: az, c });
  windtrap(k, 4.6, 1.1, 1.8, 40);
  windtrap(k, -4.7, 0.4, 1.8, -50);
  ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.1, s: 0.72, ry: 8 }, { glow: 2.4 });
}

/** First own base: rooms put together piece by piece, water tanks, landing pad, laundry in the wind. */
export function homestead(ctx: WorldCtx, x: number, z: number): void {
  const k = ctx.kit('#c4935f');
  bunker(k, 2.6, 1.5, 2);
  bunker(k, 1.4, 2.3, 1.4, { x: -2, z: -0.5 });
  bunker(k, 1.6, 0.9, 1.2, { x: 1.9, z: 0.8, ry: 20 });
  bunker(k, 1.2, 0.7, 1, { x: 0.1, y: 1.65, z: -0.2 });
  k.beam([-2, 2.3, -0.5], [-2, 4.2, -0.5], 0.1, { c: METAL }).ball(0.13, { x: -2, y: 4.2, z: -0.5, c: '#ff5533', glow: 2, n: 6 });
  windtrap(k, 1.6, -1.3, 2.2, -20);
  for (const [a, b] of [[-0.9, 1.6], [-1.55, 1.45]] as const) k.cyl(0.3, 0.3, 0.75, { x: a, z: b, n: 12, c: TEAL }).cyl(0.32, 0.32, 0.07, { x: a, z: b, y: 0.75, n: 12, c: METAL });
  awning(k, 1.5, 1.1, 0.95, { x: -2.5, z: 1.3, ry: 15, c: '#c0542e' });
  k.cyl(1.15, 1.25, 0.18, { x: 1.1, z: 2.6, c: METAL, n: 16 }).cyl(0.8, 0.8, 0.2, { x: 1.1, z: 2.6, c: '#8a7a68', n: 16 });
  for (let i = 0; i < 6; i++) k.ball(0.06, { x: 1.1 + Math.sin(i * 60 * D) * 1.05, y: 0.22, z: 2.6 + Math.cos(i * 60 * D) * 1.05, c: LAMP, glow: 2, n: 5 });
  for (let i = 0; i < 5; i++) k.box(0.34, 0.3, 0.34, { x: 2.7 - (i % 3) * 0.4, z: 1.7 + Math.floor(i / 3) * 0.4, ry: i * 9, c: i % 2 ? COPPER : '#8a6a44' });
  ctx.mesh(k, { x, z, ry: 12, y: ctx.h(x, z) - 0.15 }, { glow: 2.4 });
}
