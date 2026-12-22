import { Group } from 'three';
import type { Kit } from '../../engine/kit';
import { dragon } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { crag, root } from './rock';
import { SHELVES, type Shelf } from './shape';

type P3 = [number, number, number];

const STONE = '#8c8271';
const DARK = '#5a544c';
const SLATE = '#3d3a38';
const WOOD = '#57432f';
const GOLD = '#d8ae68';
const GOLD2 = '#a98650';
const ROOF = '#5f4c38';
const GILT = '#f1c35c';
const FIRE = '#ffa030';
const WIN = '#ffb347';

/** Flight of steps from a to b with solid cheeks, supported by piers where it hangs high. */
function stairs(k: Kit, a: P3, b: P3, w: number, c = STONE, piers = 3): void {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const ry = (Math.atan2(dx, dz) * 180) / Math.PI;
  const n = Math.max(6, Math.round(Math.max(len / 0.34, (b[1] - a[1]) / 0.26)));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    k.box(w, 0.34, len / n + 0.05, { c, x: a[0] + dx * t, y: a[1] + (b[1] - a[1]) * t - 0.25, z: a[2] + dz * t, ry, ao: 0 });
  }
  const nx = (dz / len) * (w / 2);
  const nzz = (-dx / len) * (w / 2);
  for (const s of [1, -1]) k.beam([a[0] + nx * s, a[1] + 0.22, a[2] + nzz * s], [b[0] + nx * s, b[1] + 0.22, b[2] + nzz * s], 0.16, { c: DARK });
  k.beam([a[0], a[1] - 0.45, a[2]], [b[0], b[1] - 0.45, b[2]], w * 0.7, { c: DARK });
  for (let i = 1; i <= piers; i++) {
    const t = i / (piers + 1);
    const y = a[1] + (b[1] - a[1]) * t - 0.45;
    const h = 3.5 + (i % 2) * 1.5;
    k.box(w * 0.55, h, w * 0.55, { c: DARK, x: a[0] + dx * t, y: y - h, z: a[2] + dz * t, ry, top: 1.25 });
  }
}

/** Stone bridge on tall arched piers. */
function viaduct(k: Kit, a: P3, b: P3, w: number, depth: number, c = STONE): void {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const ry = (-Math.atan2(dz, dx) * 180) / Math.PI;
  const n = Math.max(2, Math.round(len / 3.2));
  k.at({ x: (a[0] + b[0]) / 2, y: a[1], z: (a[2] + b[2]) / 2, ry, rz: (Math.atan2(b[1] - a[1], len) * 180) / Math.PI }, () => {
    k.box(len + 0.4, 0.45, w, { c, y: -0.45, ao: 0 });
    for (const s of [1, -1]) {
      k.box(len + 0.4, 0.3, 0.16, { c, z: (s * w) / 2, ao: 0 });
      for (let i = 0; i <= n * 3; i++) k.box(0.2, 0.22, 0.2, { c, x: -len / 2 + (i * len) / (n * 3), z: (s * w) / 2, y: 0.3, ao: 0 });
    }
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + (i * len) / n;
      k.box(0.7, depth, w * 0.95, { c: DARK, x, y: -depth - 0.4, top: 0.9, tip: c });
      k.box(0.9, 0.3, w * 1.1, { c, x, y: -1.9, ao: 0 });
      if (i < n) k.hoop(len / n / 2, 0.22, { c, x: x + len / n / 2, y: -0.55 - len / n / 2, arc: 180, n: 10 });
    }
  });
}

/** Slender gothic tower: shaft, windows, pinnacles, steep spire with a gilt tip. */
function gothic(k: Kit, x: number, y: number, z: number, r: number, h: number, sp: number, o: { c?: string; roof?: string; lights?: boolean; near?: boolean } = {}): void {
  const c = o.c ?? GOLD;
  k.at({ x, y, z }, () => {
    k.cyl(r, r * 1.1, h, { c, n: 8, smooth: false });
    k.cyl(r * 1.18, r * 1.18, r * 0.28, { c: GOLD2, y: h - r * 0.28, n: 8, smooth: false });
    k.cyl(r * 1.14, r * 1.2, r * 0.3, { c: GOLD2, y: h * 0.45, n: 8, smooth: false });
    k.cone(r * 1.05, sp, { c: o.roof ?? ROOF, y: h, n: 8, smooth: false });
    k.spire(r * 0.12, sp * 0.3, 4, { c: GILT, y: h + sp * 0.86, glow: 0.35 });
    if (o.near !== false) {
      k.ring(4, r * 1.02, (q) => q.spire(r * 0.2, r * 1.9, 4, { c: GOLD2, y: h - r * 0.1, ry: 45 }), 45);
      if (o.lights !== false) k.ring(4, r * 1.04, (q) => q.windows(r * 0.5, Math.min(1.1, h * 0.3), 1, 2, { y: h * 0.55, c: WIN, size: r * 0.22, glow: 1.1 }), 0);
    }
  });
}

/** Gothic hall along z, gable to the front, with buttresses and lancets. */
function hall(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, near: boolean): void {
  k.at({ x, y, z }, () => {
    k.box(w, h, d, { c: GOLD, tip: '#e3bd78' });
    k.roof(d * 1.02, w * 0.7, w * 1.08, { c: ROOF, y: h, ry: 90 });
    k.beam([0, h + w * 0.7, -d / 2], [0, h + w * 0.7, d / 2], 0.12, { c: GILT });
    const m = Math.round(d / 1.1);
    for (const s of [1, -1]) {
      for (let i = 0; i <= m; i++) {
        const bz = -d / 2 + (i * d) / m;
        k.box(0.22, h * 0.62, 0.3, { c: GOLD2, x: s * (w / 2 + 0.75), z: bz });
        k.spire(0.17, 0.8, 4, { c: GOLD2, x: s * (w / 2 + 0.75), y: h * 0.62, z: bz });
        if (near) k.beam([s * (w / 2 + 0.7), h * 0.56, bz], [s * (w / 2), h * 0.9, bz], 0.12, { c: GOLD2 });
        if (near) k.spire(0.09, 0.75, 4, { c: GOLD2, x: s * (w / 2), y: h, z: bz });
      }
      if (near) k.windows(d * 0.94, h * 0.5, m, 1, { x: s * (w / 2 + 0.02), y: h * 0.28, ry: s * 90, c: WIN, size: 0.3, glow: 0.9 });
    }
  });
}

/** Tiny figure, for knights and hollows. */
function knight(k: Kit, x: number, y: number, z: number, o: { c?: string; s?: number; ry?: number; praise?: boolean; sit?: boolean } = {}): void {
  const c = o.c ?? '#77797c';
  k.at({ x, y, z, s: o.s ?? 1, ry: o.ry ?? 0 }, () => {
    const h = o.sit ? 0.14 : 0.3;
    for (const s of [1, -1]) k.box(0.1, h, o.sit ? 0.3 : 0.11, { c: SLATE, x: s * 0.08, z: o.sit ? 0.1 : 0 });
    k.box(0.3, 0.36, 0.18, { c, y: h, top: 1.1 });
    k.ball(0.1, { c, y: h + 0.34, n: 10 });
    for (const s of [1, -1]) {
      if (o.praise) k.beam([s * 0.14, h + 0.3, 0], [s * 0.38, h + 0.7, 0], 0.09, { c });
      else k.beam([s * 0.18, h + 0.3, 0], [s * 0.2, h + 0.02, 0.08], 0.09, { c });
    }
    if (o.praise) {
      k.box(0.22, 0.26, 0.02, { c: '#e8e0c8', y: h + 0.04, z: 0.1, ao: 0 });
      k.cyl(0.07, 0.07, 0.02, { c: '#f0a020', y: h + 0.18, z: 0.11, rx: 90, n: 10, glow: 0.6, ao: 0 });
    }
  });
}

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;

  // ======================================================= the needle itself
  {
    const k = ctx.kit(STONE);
    crag(k, { x: 0, z: -13, y0: -2, y1: 35, r0: 15, r1: 6.5, seed: 3, near });
    crag(k, { x: -11, z: -14, y0: -2, y1: 27, r0: 8, r1: 2.2, seed: 9, near });
    crag(k, { x: 12, z: -15, y0: -2, y1: 32, r0: 8, r1: 2, seed: 5, near });
    crag(k, { x: 5, z: -19, y0: -2, y1: 39, r0: 7, r1: 1.4, seed: 14, near });
    crag(k, { x: -6, z: -20, y0: -2, y1: 33, r0: 6, r1: 1.2, seed: 21, near });
    // buttresses that carry the front shelves
    crag(k, { x: 6, z: 7, y0: -1, y1: 10, r0: 7.5, r1: 4, seed: 7, near });
    crag(k, { x: 17, z: -5, y0: -1, y1: 20, r0: 6.5, r1: 2.6, seed: 12, near });
    crag(k, { x: -16, z: -5, y0: -1, y1: 12, r0: 6, r1: 3, seed: 17, near });
    root(k, SHELVES.schrein, { depth: 8, to: [4, 4], keep: 0.42, near });
    root(k, SHELVES.wald, { depth: 9, to: [-11, -8], keep: 0.3, near });
    root(k, SHELVES.burg, { depth: 8.5, to: [-1, -10], keep: 0.45, near });
    root(k, SHELVES.sen, { depth: 10, to: [12, -10], keep: 0.3, near });
    root(k, SHELVES.anor, { depth: 9, to: [0, -13], keep: 0.42, near });
    // loose teeth of rock around the foot
    for (const [x, z, h, r] of [[-30, -6, 9, 3], [-27, -14, 14, 3.5], [25, -14, 13, 3.6], [29, -5, 7, 2.4], [-8, 29, 3.5, 1.6], [16, 25, 4, 1.8], [-31, 6, 5, 2]] as const) crag(k, { x, z, y0: -1, y1: h, r0: r, r1: r * 0.2, seed: x + 40, near });
    ctx.mesh(k, {}, { paint: 1 });
  }

  const block = (name: keyof typeof SHELVES): WorldCtx => {
    const s: Shelf = SHELVES[name];
    return ctx.block(name, { x: s.x, y: s.y, z: s.z });
  };

  anorLondo(block('anor'));
  undeadBurg(block('burg'));
  firelink(block('schrein'));
  darkroot(block('wald'));
  sen(block('sen'));
  depths(ctx);
  links(ctx);

  // ======================================================= sky
  ctx.glow({ x: -3, y: 46, z: -15, color: '#ffc466', size: 12, power: 0.22 });
  if (near) {
    ctx.clouds({ y: 8, n: 7, reach: 52, size: 0.75, alpha: 0.5, hole: 0.72, color: '#f3d2b8' });
    ctx.clouds({ y: 30, n: 4, reach: 58, size: 0.55, alpha: 0.35, hole: 0.75, color: '#f7dcc0' });
    ctx.weather({ kind: 'embers', amount: 0.7, x: -2, z: 20, reach: 16, height: 17, y: 0 });
    ctx.weather({ kind: 'ash', amount: 0.25, reach: 36, height: 44 });
    ctx.birds({ x: 6, y: 36, z: 2, n: 9, r: 17, size: 0.45, color: '#1e1a1a' });
    ctx.birds({ x: -14, y: 20, z: 8, n: 4, r: 7, size: 0.7, color: '#15120f' });
  }
};

// ======================================================================= Anor Londo
function anorLondo(a: WorldCtx): void {
  const near = a.near;
  const k = a.kit(GOLD);
  const y = 0.45;
  // the great wall
  const ring = [[-12.6, 1], [-11.4, -5], [-6, -7.4], [4, -7.6], [10.8, -5.4], [12.8, 0.5], [10.6, 5.4], [4, 7.4], [-5, 7.5], [-10.8, 5.6]] as const;
  k.wall(ring, 1.5, 0.55, { closed: true, c: GOLD2, y, merlon: near ? 0.26 : 0 });
  ring.forEach(([x, z], i) => gothic(k, x, y, z, i % 2 ? 0.5 : 0.62, 2.5 + (i % 3) * 0.4, 1.7 + (i % 2) * 0.5, { near }));
  // terrace and grand stair up to the cathedral
  k.box(11.5, 1.1, 7.6, { c: GOLD2, y, z: -1.6, tip: GOLD });
  stairs(k, [0, y, 6.6], [0, y + 1.1, 2.1], 3, '#e0c088', 0);
  const t = y + 1.1;
  // cathedral: nave, transept, twin front towers, crossing spire
  hall(k, 0, t, -1.8, 3.4, 4.2, 6.6, near);
  k.box(8.2, 3.4, 2.1, { c: GOLD, y: t, z: -2.2, tip: '#e3bd78' });
  k.roof(8.3, 1.5, 2.3, { c: ROOF, y: t + 3.4, z: -2.2 });
  for (const s of [1, -1]) {
    gothic(k, s * 2.25, t, 1.6, 0.85, 6.4, 3.6, { near });
    gothic(k, s * 4.1, t, -2.2, 0.55, 4.6, 2.3, { near });
    gothic(k, s * 2.1, t, -4.9, 0.5, 5, 2.6, { near });
  }
  gothic(k, 0, t + 3.6, -2.2, 0.85, 3, 5.2, { near });
  // gable with rose window and portal
  k.extrude([[-1.7, 0], [1.7, 0], [1.7, 4.2], [0, 6], [-1.7, 4.2]], 0.3, { c: '#e3bd78', y: t, z: 1.55 });
  k.cyl(0.95, 0.95, 0.1, { c: GOLD2, y: t + 3.55, z: 1.73, rx: 90, n: 20 });
  k.cyl(0.75, 0.75, 0.06, { c: '#ffc45a', y: t + 3.55, z: 1.82, rx: 90, n: 20, glow: 1.5, ao: 0 });
  for (let i = 0; i < 8; i++) k.beam([0, t + 3.55, 1.89], [Math.sin(i * 0.785) * 0.8, t + 3.55 + Math.cos(i * 0.785) * 0.8, 1.89], 0.06, { c: GOLD2 });
  for (const x of [-0.9, 0, 0.9]) {
    const h = x ? 0.9 : 1.5;
    k.extrude([[-0.34, 0], [0.34, 0], [0.34, h], [0, h + 0.45], [-0.34, h]], 0.06, { c: '#ffb347', x, y: t, z: 1.73, glow: x ? 0.5 : 0.9 });
  }
  if (near) for (const x of [-1.45, -0.46, 0.46, 1.45]) k.cyl(0.07, 0.09, 2.3, { c: '#e8c98c', x, y: t, z: 1.9, n: 6 }).spire(0.14, 0.6, 4, { c: GILT, x, y: t + 2.3, z: 1.9 });
  // side palaces
  for (const [x, z, w, h, d] of [[-7.6, -2.6, 2.2, 2.5, 4], [7.4, 1.2, 2.2, 2.3, 3.6], [-8, 2.6, 1.8, 1.7, 2.8]] as const) {
    hall(k, x, y, z, w, h, d, near);
    for (const s of [1, -1]) gothic(k, x + s * (w / 2), y, z + d / 2, 0.34, h + 1.1, 1.8, { near });
  }
  // the round tower that turns: lift of Anor Londo
  k.lathe([[1.5, 0], [1.25, 0.4], [1.2, 3.2], [1.55, 3.5]], { c: GOLD2, x: -5, y, z: 4, n: 14 });
  k.at({ x: -5, y: y + 3.5, z: 4 }, () => {
    k.ring(10, 1.25, (q) => q.cyl(0.09, 0.11, 1.3, { c: GOLD }));
    k.cyl(1.55, 1.45, 0.3, { c: GOLD2, y: 1.3, n: 14 });
    k.cone(1.45, 2.2, { c: ROOF, y: 1.6, n: 14, smooth: false }).spire(0.14, 1.2, 4, { c: GILT, y: 3.6, glow: 0.5 });
  });
  // the Duke's Archives, set back to the right
  k.at({ x: 8.5, z: -4.2, y }, () => {
    k.cyl(1.7, 2, 5.4, { c: '#b9ab90', n: 10, smooth: false });
    for (const h of [1.8, 3.6, 5.3]) k.cyl(1.85, 1.85, 0.22, { c: '#8e8370', y: h, n: 10, smooth: false });
    k.cyl(1.05, 1.15, 2.3, { c: '#b9ab90', y: 5.4, n: 10, smooth: false }).cone(1.35, 2.8, { c: '#3f4a5e', y: 7.7, n: 10, smooth: false });
    if (near) k.ring(10, 1.9, (q) => q.windows(0.6, 4.6, 1, 3, { y: 0.4, c: '#9fd8ff', size: 0.24, glow: 1.2 }));
    for (let i = 0; i < 9; i++) k.spire(0.3 + (i % 3) * 0.12, 1.2 + (i % 4) * 0.55, 5, { c: '#bfe4f5', x: Math.sin(i * 2.1) * 2.1, z: Math.cos(i * 2.1) * 2.1, y: 0, rz: Math.sin(i * 3) * 24, rx: Math.cos(i * 5) * 20, glow: 0.45 });
  });
  // the two giant guardians on the stair
  for (const s of [1, -1]) {
    k.at({ x: s * 2.4, y: t - 0.35, z: 3.1 }, () => {
      k.box(0.8, 0.5, 0.8, { c: GOLD2 }).box(0.45, 1.1, 0.3, { c: '#8d877a', y: 0.5, top: 1.25 }).ball(0.2, { c: '#8d877a', y: 1.6, n: 10 });
      k.beam([s * 0.3, 0.5, 0.25], [s * 0.3, 2.4, 0.25], 0.07, { c: GILT });
    });
  }
  // little roofs of the city inside the wall
  if (near) {
    for (let i = 0; i < 46; i++) {
      const x = -11 + ((i * 7.31) % 22);
      const z = -5 + ((i * 3.77) % 11.5);
      if ((Math.abs(x) < 6 && z < 3.4) || (Math.abs(x) < 2 && z > 2) || Math.hypot(x + 5, z - 4) < 2 || Math.hypot(x - 8.5, z + 4.2) < 2.6) continue;
      if (Math.abs(x - 7.4) < 2 && Math.abs(z - 1.2) < 2.6) continue;
      if (Math.abs(x + 7.7) < 1.8 && Math.abs(z) < 5) continue;
      const h = 0.7 + (i % 4) * 0.28;
      k.box(0.8, h, 1, { c: i % 2 ? GOLD : '#c49b5c', x, y, z }).roof(1.05, 0.62, 0.95, { c: ROOF, x, y: y + h, z, ry: 90 });
    }
    for (let i = 0; i < 9; i++) gothic(k, -4.6 + i * 1.15, y, 5.6 + (i === 4 ? 9 : 0), 0.14, 1 + (i % 2) * 0.3, 0.8, { lights: false, near: false });
  }
  a.mesh(k, {}, { glow: 2.4, gloss: 0.12, paint: 0.7 });
  a.glow({ x: 0, y: t + 3.6, z: 2.6, color: '#ffbe58', size: 2.6, power: 0.5 });
}

// ======================================================================= Undead Burg and Parish
function undeadBurg(b: WorldCtx): void {
  const near = b.near;
  const y = 0.45;
  const k = b.kit('#81786a');
  // ramparts along the front with fat towers
  k.wall([[-11.2, 1.5], [-9, 5.2], [-3, 6.4], [3, 5.6], [8.8, 5], [11, 1], [9.5, -3]], 1.2, 0.5, { y, merlon: near ? 0.22 : 0 });
  for (const [x, z, h] of [[-9, 5.2, 2.6], [-3, 6.4, 2], [3, 5.6, 3.1], [8.8, 5, 2.4], [-11.2, 1.5, 2.2], [11, 1, 3.4]] as const) k.tower(0.75, h, { x, y, z, n: 9, merlons: near ? 8 : 0, c: '#8a8070' });
  // gatehouse
  k.box(2.2, 2.3, 1.2, { x: -6, y, z: 5.7, c: '#7a7264' }).roof(2.4, 1, 1.5, { x: -6, y: y + 2.3, z: 5.7, c: SLATE }).box(0.7, 1.1, 0.1, { x: -6, y, z: 6.34, c: '#1c1612' });
  // the Parish church with the first bell
  k.at({ x: -7.6, y, z: -2.8, ry: 14 }, () => {
    k.box(2.2, 2.4, 3.6, { c: '#8f8673' }).roof(3.8, 1.5, 2.5, { c: SLATE, y: 2.4, ry: 90 });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) k.box(0.24, 1.7, 0.3, { c: '#777060', x: s * 1.2, z: -1.4 + i * 0.95 }).spire(0.18, 0.45, 4, { c: '#777060', x: s * 1.2, y: 1.7, z: -1.4 + i * 0.95 });
    k.windows(3.2, 0.9, 4, 1, { x: 1.12, y: 0.7, ry: 90, c: WIN, size: 0.25 }).windows(1.6, 0.8, 2, 1, { y: 0.9, z: 1.82, c: WIN, size: 0.26 });
    // bell tower
    k.at({ x: -0.4, z: -2.2 }, () => {
      k.box(1.5, 4.4, 1.5, { c: '#8f8673' });
      for (const [px, pz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.box(0.28, 1.2, 0.28, { c: '#8f8673', x: px * 0.6, y: 4.4, z: pz * 0.6 }).spire(0.2, 0.9, 4, { c: SLATE, x: px * 0.66, y: 5.75, z: pz * 0.66 });
      k.lathe([[0.44, 0], [0.32, 0.12], [0.24, 0.5], [0.08, 0.66]], { c: '#c99a45', y: 4.6, n: 12 });
      k.box(1.6, 0.18, 1.6, { c: '#6f6759', y: 5.55 }).spire(0.95, 2.6, 4, { c: SLATE, y: 5.73, ry: 45 });
    });
  });
  // old keep on the right, rising behind the roofs
  k.at({ x: 7.4, y, z: -1.6 }, () => {
    k.box(2.4, 2.8, 2.2, { c: '#776f62' }).roof(2.6, 1.2, 2.5, { c: SLATE, y: 2.8 });
    k.tower(0.6, 4.2, { x: 1.4, z: -0.8, n: 9, roof: 1.4, roofC: SLATE });
    if (near) k.windows(1.8, 1.4, 3, 2, { y: 0.7, z: 1.12, c: WIN, size: 0.2 });
  });
  k.tower(0.7, 3.4, { x: -1.5, y, z: -0.5, n: 9, merlons: 8, c: '#857c6c' });
  if (near) {
    // stair houses and arches between the lanes
    for (const [x, z, ry] of [[-4.5, 1.2, 0], [0.8, 2.6, 30], [4.6, 0.6, -20]] as const) k.at({ x, y, z, ry }, () => k.box(0.3, 1.2, 0.4, { x: -0.7 }).box(0.3, 1.2, 0.4, { x: 0.7 }).box(1.7, 0.35, 0.45, { y: 1.2 }));
    knight(k, 0, y, 4.9, { c: '#8a8d90', s: 1.1 });
  }
  b.mesh(k, {}, { glow: 3 });
  b.town({ x: 0.5, z: 2.4, r: 8.4, n: 110, style: 'medieval', size: 0.92, tint: ['#c9bda8', '#a99c88', '#b5a590', '#8f8578'], lights: WIN, area: (x, z) => (z > -0.8 && z < 4.8 && Math.abs(x) < 9.6 && Math.hypot(x + 1.5, z + 0.5) > 1.2 ? 1 : 0) });
  b.town({ x: 2.2, z: -2.6, r: 3.4, n: 18, style: 'medieval', size: 0.9, tint: ['#a99c88', '#8f8578'], lights: WIN });
  if (near) {
    for (const [x, z] of [[-3.5, 2.8], [5.5, 3.4], [2, -0.3]] as const) b.fire({ x, z, y: 0.5, size: 0.28 });
    b.plume({ x: 4, z: 0, y: 1.5, color: '#3d3734', n: 14, height: 5, size: [0.4, 1.6], drift: [2.4, 0.3], alpha: 0.4 });
  }
}

// ======================================================================= Firelink Shrine
function firelink(s: WorldCtx): void {
  const near = s.near;
  const y = 0.45;
  const k = s.kit('#8b8474');
  // the bonfire: ash heap, stones and the coiled sword
  k.at({ x: 0, y, z: 2.4 }, () => {
    k.lathe([[0.95, 0], [0.55, 0.2], [0.02, 0.36]], { c: '#4a433e', n: 12 });
    k.ring(11, 0.98, (q, i) => q.rock(0.18 + (i % 3) * 0.04, { c: '#6c665d', seed: i + 1, y: -0.08 }));
    k.at({ y: 0.25, rz: 8 }, () => {
      k.box(0.11, 1.75, 0.045, { c: '#6b4a38', y: 0 });
      const coil: P3[] = [];
      for (let i = 0; i <= 40; i++) coil.push([Math.cos(i * 0.62) * 0.11, 0.1 + i * 0.026, Math.sin(i * 0.62) * 0.11]);
      k.tube(coil, 0.032, { c: '#ff8a30', n: 4, glow: 0.7 });
      k.box(0.55, 0.08, 0.1, { c: '#7a5a44', y: 1.6 }).cyl(0.045, 0.045, 0.36, { c: '#3c2c22', y: 1.66, n: 6 }).ball(0.08, { c: '#7a5a44', y: 1.98, n: 8 });
    });
  });
  // broken shrine: a row of arches and the roofless chapel
  for (let i = 0; i < 4; i++) {
    const x = -7 + i * 1.7;
    k.box(0.44, 2.2 - (i === 3 ? 1.1 : 0), 0.5, { x, y, z: -2.6 });
    if (i < 2) k.hoop(0.85, 0.2, { x: x + 0.85, y: y + 2.05, z: -2.6, arc: 180, n: 10 });
  }
  k.at({ x: -6.8, y, z: 1.2, ry: 90 }, () => {
    k.wall([[-2, -1.1], [2, -1.1]], 2, 0.34, { merlon: 0 }).wall([[-2, 1.1], [0.2, 1.1]], 1.3, 0.34, { merlon: 0 }).wall([[-2, -1.1], [-2, 1.1]], 2.4, 0.34, { merlon: 0 });
    k.extrude([[-1.25, 0], [1.25, 0], [0, 1.3]], 0.34, { x: -2, y: 2.4, ry: 90 });
    k.windows(2.8, 0.8, 4, 1, { y: 0.8, z: -0.9, c: '#141110', size: 0.34, glow: 0 });
  });
  // Frampt's round pool with fallen pillars
  k.hoop(1.5, 0.22, { x: 5.6, y: y + 0.05, z: -1.8, rx: 90, n: 24 }).cyl(1.4, 1.4, 0.05, { c: '#2c3a3a', x: 5.6, y, z: -3.3, n: 20 });
  k.cyl(0.26, 0.3, 1.9, { x: 7.4, y, z: -0.6, n: 8 }).cyl(0.24, 0.24, 2.2, { x: 6.2, y: y + 0.24, z: 0.9, rz: 90, ry: 30, n: 8 });
  // the graveyard
  for (let i = 0; i < 34; i++) {
    const x = 3.4 + (i % 7) * 0.86 + Math.sin(i * 7) * 0.22;
    const z = 1.6 + Math.floor(i / 7) * 0.9 + Math.cos(i * 5) * 0.2;
    if (i % 5 === 0) k.box(0.08, 0.62, 0.08, { c: '#57514a', x, y, z, rz: Math.sin(i) * 14 }).box(0.34, 0.08, 0.08, { c: '#57514a', x, y: y + 0.4, z, rz: Math.sin(i) * 14 });
    else k.box(0.3, 0.42 + (i % 3) * 0.1, 0.11, { c: '#9a9486', x, y: y - 0.05, z, ry: Math.sin(i * 3) * 22, rz: Math.sin(i * 9) * 9, top: 0.8 });
  }
  // the old tree
  k.at({ x: -3.2, y, z: 4.2 }, () => {
    k.tube([[0, 0, 0], [0.15, 1.2, -0.1], [-0.1, 2.3, 0.1], [0.1, 3.1, 0]], (t) => 0.34 - 0.2 * t, { c: '#43372c', n: 7 });
    for (const [a, h, l] of [[0.3, 1.7, 1.6], [2.3, 2.2, 1.8], [4.2, 2.6, 1.4], [5.4, 2.9, 1.1]] as const) {
      k.tube([[0, h, 0], [Math.sin(a) * l * 0.55, h + 0.55, Math.cos(a) * l * 0.55], [Math.sin(a + 0.2) * l, h + 0.6, Math.cos(a + 0.2) * l]], (t) => 0.13 - 0.11 * t, { c: '#43372c', n: 5 });
      k.tube([[Math.sin(a) * l * 0.55, h + 0.55, Math.cos(a) * l * 0.55], [Math.sin(a - 0.5) * l * 0.8, h + 1.15, Math.cos(a - 0.5) * l * 0.8]], (t) => 0.06 - 0.05 * t, { c: '#43372c', n: 4 });
    }
  });
  // the crestfallen warrior by the fire, and the knight who praises the sun at the edge
  k.box(0.9, 0.3, 0.4, { x: -1.9, y, z: 2.3 });
  knight(k, -1.9, y + 0.28, 2.35, { c: '#8d9094', s: 1.35, ry: 90, sit: true });
  k.box(1.1, 0.35, 0.9, { x: 1.9, y, z: 6, c: '#6f685c' });
  knight(k, 1.9, y + 0.35, 6, { c: '#b4ab94', s: 1.55, ry: -35, praise: true });
  s.mesh(k, {}, { glow: 3 });
  s.fire({ x: 0, z: 2.4, y: 0.55, size: 0.5 });
  s.glow({ x: 0, y: y + 0.7, z: 2.4, color: '#ff9a40', size: 2.6, power: 0.55, pulse: 0.15 });
  if (near) {
    s.plume({ x: 0, z: 2.4, y: 1.6, color: '#8a7568', n: 12, height: 4, size: [0.15, 0.8], drift: [1.2, 0], alpha: 0.28 });
    s.plant('dead', { n: 16, size: [0.9, 1.7], area: (x, z) => (Math.hypot(x, z - 2.4) > 2.6 && (z < -0.5 || Math.abs(x) > 8) ? 1 : 0) });
    s.plant('bush', { n: 110, size: [0.25, 0.55], tint: ['#c8c08a', '#a8a878'], area: (x, z) => (Math.hypot(x, z - 2.4) > 2 ? 1 : 0) });
    s.plant('boulder', { n: 70, size: [0.15, 0.5] });
  }
}

// ======================================================================= Darkroot Garden
function darkroot(w: WorldCtx): void {
  const near = w.near;
  const y = 0.45;
  const tree = w.kit('#2a2a2c');
  tree.cyl(0.04, 0.07, 0.55, { n: 5, ao: 0 });
  tree.crown(0.3, { c: '#10303c', tip: '#3d7f94', y: 0.4, squash: 0.95, seed: 4, n: near ? 1 : 0 });
  tree.crown(0.18, { c: '#153a4a', tip: '#5aa4b4', x: 0.14, y: 0.78, seed: 9, n: 0 });
  const list: { x: number; z: number; s: number; ry: number; y: number }[] = [];
  for (let i = 0; i < 190 && list.length < (near ? 105 : 26); i++) {
    const x = Math.sin(i * 12.99) * 7.4;
    const z = Math.sin(i * 78.23 + 1.7) * 6.8;
    if (Math.hypot(x / 8, z / 7.5) > 0.9 || Math.hypot(x + 1, z - 2) < 2.3) continue;
    list.push({ x, z, s: (near ? 1.3 : 2.1) + (i % 5) * 0.22, ry: i * 47, y: -0.05 });
  }
  w.instances(tree, list, { leaf: 1, thin: 0.6 });
  // Artorias' grave: a ring of stones and his great sword
  const k = w.kit('#7b8084');
  k.at({ x: -1, y, z: 2 }, () => {
    k.cyl(1.5, 1.65, 0.28, { n: 14 }).cyl(0.9, 1, 0.25, { y: 0.28, n: 12 });
    k.box(0.75, 1.1, 0.22, { y: 0.5, top: 0.75 });
    k.box(0.22, 2.3, 0.06, { c: '#c4d2da', z: 0.4, y: 0.6, rz: -5 }).box(0.8, 0.12, 0.14, { c: '#8a7a50', z: 0.4, y: 2.85, x: -0.2, rz: -5 }).box(0.1, 0.45, 0.1, { c: '#453a2a', z: 0.4, y: 2.95, x: -0.21, rz: -5 });
    if (near) k.ring(9, 1.9, (q, i) => q.box(0.18, 0.4 + (i % 3) * 0.14, 0.14, { c: '#5d676c', top: 0.7 }));
  });
  w.mesh(k, {}, { gloss: 0.3 });
  w.glow({ x: -1, y: 2, z: 2.3, color: '#5fc8ff', size: 2.6, power: 0.45, pulse: 0.3 });
  if (near) {
    w.weather({ kind: 'fireflies', amount: 0.3, color: '#8fe4ff', reach: 7, height: 3.5, y: 0.5 });
    w.plant('bush', { n: 180, size: [0.3, 0.6], tint: ['#6fa0b8', '#4f8890'], area: (x, z) => (Math.hypot(x + 1, z - 2) > 1.8 ? 1 : 0) });
  }
}

// ======================================================================= Sen's Fortress
function sen(f: WorldCtx): void {
  const near = f.near;
  const y = 0.45;
  const k = f.kit('#6d675c');
  k.box(8.6, 3.2, 5.2, { y, z: -0.8, top: 0.94 });
  k.box(8.4, 0.3, 5, { c: '#57524a', y: y + 3.2, z: -0.8 });
  for (const [x, z] of [[-4.1, 1.6], [4.1, 1.6], [-4.1, -3.2], [4.1, -3.2]] as const) k.tower(0.95, 4.6, { x, y, z, n: 8, merlons: near ? 8 : 0, c: '#766f62' });
  // upper works and the giant's tower
  k.box(4.4, 2.2, 3, { y: y + 3.5, z: -1.6 }).wall([[-2.2, -0.1], [2.2, -0.1]], 0.25, 0.2, { y: y + 5.7, merlon: near ? 0.3 : 0 });
  k.tower(1.1, 3.4, { x: 1.2, y: y + 3.5, z: -2.4, n: 8, merlons: 8 });
  k.wall([[-4, 1.75], [4, 1.75]], 0.3, 0.24, { y: y + 3.2, merlon: near ? 0.3 : 0 });
  // the black gate
  k.box(2, 2.4, 0.3, { c: '#8a8172', y, z: 1.95 }).box(1.3, 1.9, 0.1, { c: '#141110', y, z: 2.12 });
  for (let i = 0; i < 6; i++) k.box(0.07, 1.9, 0.05, { c: '#4b4a48', x: -0.55 + i * 0.22, y, z: 2.19 });
  if (near) {
    k.windows(2.6, 1.8, 3, 2, { x: -2.6, y: y + 0.8, z: 1.82, c: WIN, size: 0.16 }).windows(2.6, 1.8, 3, 2, { x: 2.6, y: y + 0.8, z: 1.82, c: WIN, size: 0.16 });
    // the gallery of blades in front of the upper works
    for (let i = 0; i < 5; i++) k.box(0.2, 1.7, 0.3, { x: -3.4 + i * 1.7, y: y + 3.5, z: 0.9 });
    k.box(7.2, 0.25, 0.4, { y: y + 5.2, z: 0.9 });
  }
  f.mesh(k, {}, { glow: 2.6 });
  // swinging blades
  for (let i = 0; i < 4; i++) {
    const p = f.kit('#a9adb0');
    p.beam([0, 0, 0], [0, -1.25, 0], 0.08, { c: '#3a332c' });
    p.extrude([[-0.55, -1.2], [-0.35, -1.55], [0, -1.68], [0.35, -1.55], [0.55, -1.2], [0, -1.35]], 0.07, { c: '#c2c6c8' });
    const m = f.mesh(p, { x: -2.55 + i * 1.7, y: y + 5.2, z: 0.9 }, { gloss: 0.8 });
    f.tick((t) => (m.rotation.z = Math.sin(t * 1.9 + i * 1.6) * 0.85));
  }
  // the rolling boulder on its ramp
  const ramp = f.kit('#57524a');
  stairs(ramp, [-6.6, y + 0.1, 3.4], [-1.6, y + 0.1, 3.4], 1.2, '#57524a', 0);
  f.mesh(ramp);
  const ball = f.kit('#8b8172');
  ball.rock(0.75, { seed: 6, rough: 0.14, squash: 1, y: -0.27 });
  const bm = f.mesh(ball, { x: -5, y: y + 0.85, z: 3.4 });
  f.tick((t) => {
    const u = (t * 0.22) % 1;
    bm.position.x = -6.4 + 4.8 * u * u;
    bm.rotation.z = -u * u * 6.4;
  });
}

// ======================================================================= the depths
function depths(c: WorldCtx): void {
  const near = c.near;

  // ---- Blighttown: scaffolds climbing out of the poison swamp
  {
    const k = c.kit(WOOD);
    const post = (x: number, z: number, top: number) => k.box(0.17, top - 0.8, 0.17, { x, y: 0.8, z, c: '#4a3828', ao: 0.2 });
    const decks: [number, number, number, number, number][] = [
      [-22, 9, 2.6, 4.4, 2.6], [-17, 10, 3.6, 3.6, 2.4], [-20, 5, 5.4, 5, 2.6], [-14.5, 7.5, 6.8, 3.4, 2.2], [-18, 8.5, 8.6, 3.8, 2.2],
      [-21, 3, 9.4, 3, 2], [-14, 5, 10.4, 4, 2.2], [-17, 3, 12.2, 3.6, 2], [-24, 5.5, 4.4, 2.4, 2],
    ];
    decks.forEach(([x, z, y, w, d], i) => {
      k.box(w, 0.18, d, { x, y, z, ry: (i % 3) * 9 - 9, c: i % 2 ? '#6f5537' : '#5d4730' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(x + (sx * w) / 2.3, z + (sz * d) / 2.3, y);
      for (const sz of [-1, 1]) k.beam([x - w / 2.3, y - 1.8, z + (sz * d) / 2.3], [x + w / 2.3, y - 0.2, z + (sz * d) / 2.3], 0.09, { c: '#3e2f22' });
      // shacks with crooked roofs
      if (i % 3 !== 2) {
        const sx = x - w * 0.2;
        k.box(1.1, 0.75, 0.9, { x: sx, y: y + 0.18, z: z - d * 0.15, ry: i * 13, c: '#544230' }).roof(1.35, 0.5, 1.15, { x: sx, y: y + 0.92, z: z - d * 0.15, ry: i * 13, c: i % 2 ? '#3c3328' : '#4d3a26' });
        k.box(0.16, 0.24, 0.05, { c: WIN, x: sx, y: y + 0.4, z: z - d * 0.15 + 0.47, glow: 1.2, ao: 0 });
      }
      if (near) {
        for (let j = 0; j <= 5; j++) k.box(0.07, 0.45, 0.07, { x: x - w / 2 + (j * w) / 5, y: y + 0.18, z: z + d / 2 });
        k.box(w, 0.06, 0.06, { x, y: y + 0.6, z: z + d / 2 });
      }
    });
    // ladders and planks between the decks
    for (let i = 0; i < decks.length - 2; i++) {
      const [x, z, y] = decks[i]!;
      const [x2, z2, y2] = decks[i + 1]!;
      for (const s of [-0.22, 0.22]) k.beam([x + s, y + 0.2, z], [x2 + s, y2 + 0.2, z2], 0.08, { c: '#7a5f3e' });
      if (near) for (let j = 1; j < 9; j++) k.box(0.5, 0.05, 0.14, { x: x + ((x2 - x) * j) / 9, y: y + 0.17 + ((y2 - y) * j) / 9, z: z + ((z2 - z) * j) / 9, c: '#7a5f3e', ao: 0 });
    }
    // the great wheel
    k.at({ x: -12.6, y: 0.8, z: 11 }, () => k.box(0.3, 3.2, 0.3, { x: -0.3, c: '#4a3828' }));
    c.mesh(k, {}, { glow: 3 });
    const wheel = c.kit('#6b5034');
    wheel.hoop(2, 0.13, { y: -2, n: 22 }).hoop(1.6, 0.08, { y: -1.6, n: 22 });
    for (let i = 0; i < 8; i++) wheel.beam([0, 0, 0], [Math.cos(i * 0.785) * 2, Math.sin(i * 0.785) * 2, 0], 0.11);
    for (let i = 0; i < 12; i++) wheel.box(0.4, 0.3, 0.45, { x: Math.cos(i * 0.524) * 2, y: Math.sin(i * 0.524) * 2 - 0.15, rz: i * 30 });
    const wm = c.mesh(wheel, { x: -12.6, y: 4, z: 11.3, ry: 18 });
    c.tick((t) => (wm.rotation.z = -t * 0.3));
    if (near) {
      for (const [x, z] of [[-24, 0], [-20, 11], [-17, -1], [-26, 6]] as const) c.plume({ x, z, y: 1, color: '#8ea63c', n: 14, height: 3.2, size: [0.6, 2], alpha: 0.28, drift: [0.6, 0.2] });
      for (const [x, z, y] of [[-20, 5, 6], [-14, 5, 11], [-17, 10, 4.2]] as const) c.fire({ x, z, y: y - c.h(x, z), size: 0.22 });
      c.plant('mushroom', { n: 130, size: [0.3, 1], tint: ['#d9c9a0', '#b0c070'], area: (x, z) => (Math.hypot(x + 21, z - 1) < 9 ? 1 : 0) });
      c.plant('dead', { n: 34, size: [0.7, 1.6], area: (x, z) => (Math.hypot(x + 24, z + 2) < 10 ? 1 : 0) });
    }
  }

  // ---- Ash Lake: still water and the trunks that reach the sky
  {
    const k = c.kit('#8c857a');
    for (const [x, z, h, r] of [[-25, 16, 15, 1.05], [-19.5, 19.5, 10.5, 0.75], [-28.5, 12.5, 12, 0.7], [-18, 14.5, 7, 0.45], [-24, 22, 8, 0.55]] as const) {
      const p: P3[] = [];
      for (let i = 0; i <= 8; i++) p.push([x + Math.sin(i * 0.9 + x) * 0.3, 0.2 + (h * i) / 8, z + Math.cos(i * 0.7 + z) * 0.3]);
      k.tube(p, (t) => r * (1.7 - 1.1 * Math.min(1, t * 3.2) + 0.4 * t * t), { c: '#948a7b', n: near ? 10 : 6 });
      for (let i = 0; i < (near ? 6 : 3); i++) {
        const a = i * 1.05 + x;
        k.tube([[x, h * 0.9, z], [x + Math.sin(a) * r * 2.2, h + 0.5 + (i % 2) * 0.6, z + Math.cos(a) * r * 2.2], [x + Math.sin(a) * r * 3.8, h + 0.6 + (i % 3) * 0.5, z + Math.cos(a) * r * 3.8]], (t) => r * (0.55 - 0.45 * t), { c: '#7d756a', n: 5 });
        k.tube([[x, 1.6, z], [x + Math.sin(a) * r * 1.6, 0.6, z + Math.cos(a) * r * 1.6], [x + Math.sin(a) * r * 3, 0.3, z + Math.cos(a) * r * 3]], (t) => r * (0.5 - 0.4 * t), { c: '#7d756a', n: 5 });
      }
      k.crown(r * 2.6, { c: '#3b4038', tip: '#7f8270', x, y: h - 0.3, z, squash: 0.45, seed: Math.round(h), n: near ? 1 : 0 });
    }
    c.mesh(k, {}, { leaf: 0.35 });
  }

  // ---- Lost Izalith: the lava sea, the witch city and the Bed of Chaos
  {
    const k = c.kit('#3a2a24');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const p: P3[] = [
        [-2 + Math.sin(a) * 0.4, 3.4, 20.5 + Math.cos(a) * 0.4],
        [-2 + Math.sin(a + 0.3) * 1.8, 4.2 + (i % 3) * 0.5, 20.5 + Math.cos(a + 0.3) * 1.5],
        [-2 + Math.sin(a + 0.7) * 3, 1.8, 20.5 + Math.cos(a + 0.7) * 2.4],
        [-2 + Math.sin(a + 0.9) * 3.7, 0.3, 20.5 + Math.cos(a + 0.9) * 3],
      ];
      k.tube(p, (t) => 0.42 - 0.3 * t, { c: '#241712', n: 6 });
    }
    k.tube([[-2, 0.3, 20.5], [-2.2, 2.2, 20.4], [-1.9, 3.8, 20.5]], (t) => 1 - 0.45 * t, { c: '#2a1a14', n: 9 });
    k.ball(0.55, { c: '#ff8a20', x: -1.95, y: 3.5, z: 20.7, n: 10, glow: 1.6 });
    // domes and towers of the witches, half sunk
    for (const [x, z, s] of [[-9, 20, 1], [-7.6, 23.6, 0.75], [4.6, 21.5, 0.9], [3.2, 24.4, 0.6], [-11, 23, 0.6]] as const) {
      k.at({ x, y: 0.3, z, s }, () => {
        k.cyl(0.9, 1.05, 1.5, { c: '#5a463a', n: 8, smooth: false }).ball(0.95, { c: '#6e5640', y: 1.5, half: true, n: 12 }).spire(0.14, 1.1, 5, { c: '#3c2b22', y: 2.35 });
        k.windows(1.1, 0.7, 2, 1, { y: 0.5, z: 0.99, c: '#ff7a1a', size: 0.3, glow: 1.6 });
      });
    }
    if (near) for (let i = 0; i < 18; i++) k.spire(0.35, 1 + (i % 4) * 0.45, 5, { c: '#1d1310', x: -2 + Math.sin(i * 2.4) * (5 + (i % 5)), y: 0.2, z: 21.5 + Math.cos(i * 2.4) * (3 + (i % 3)), rz: Math.sin(i * 5) * 18 });
    c.mesh(k, {}, { glow: 2.4 });
    c.glow({ x: -2, y: 1.6, z: 21, color: '#ff5a10', size: 8.5, power: 0.42, pulse: 0.12 });
    c.glow({ x: -9, y: 1, z: 19, color: '#ff6a18', size: 4.5, power: 0.35, pulse: 0.2 });
    // lava pouring out of the rock
    c.fall([[-8, 6.5, 11.5], [-7.7, 6, 13.6], [-7.4, 2.6, 15], [-7, 0.8, 17.4]], { w: 0.95, color: '#ff6a14', glow: 2.4, speed: 0.8 });
    c.fall([[-1.5, 4.2, 14.4], [-1.3, 3.9, 16], [-1.2, 1.4, 17], [-1.1, 0.6, 19]], { w: 0.7, color: '#ff7a1a', glow: 2.4, speed: 0.9 });
    if (near) {
      for (const [x, z] of [[-6, 22], [2, 20], [-3, 25]] as const) c.plume({ x, z, y: 0.5, color: '#3b2a28', hot: '#ff6a20', n: 16, height: 6, size: [0.5, 2.2], alpha: 0.34, drift: [1.6, 0.2] });
      for (const [x, z] of [[-6, 20], [1.5, 23]] as const) c.fire({ x, z, size: 0.6 });
    }
  }

  // ---- New Londo: drowned city with its ghosts
  {
    const k = c.kit('#5f6a6c');
    const houses: [number, number, number, number, number][] = [
      [21, 0, 2.2, 1.4, 20], [24.5, 2.5, 3.2, 1.2, -10], [27, 6, 1.8, 1.5, 40], [22, 6.5, 4.2, 1.5, 0], [19.5, 9.5, 1.6, 1.3, 25], [25, 10, 2.4, 1.1, -30], [27.5, 0.5, 1.4, 1, 10], [20, 3.5, 1.2, 1, -45],
    ];
    houses.forEach(([x, z, h, w, ry], i) => {
      k.box(w, h, w * 1.25, { x, y: 0.1, z, ry, c: '#656e6e' });
      if (i % 3) k.roof(w * 1.35, w * 0.7, w * 1.15, { x, y: h + 0.1, z, ry: ry + 90, c: '#39434a' });
      else k.at({ x, y: h + 0.1, z, ry }, () => k.wall([[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]], 0.22, 0.14, { closed: true, merlon: 0.14 }));
      if (near) k.windows(w * 0.8, h * 0.6, 2, 2, { x: x + Math.sin((ry * Math.PI) / 180) * w * 0.63, y: h * 0.3, z: z + Math.cos((ry * Math.PI) / 180) * w * 0.63, ry, c: '#0e1416', size: 0.16, glow: 0 });
    });
    gothic(k, 23.6, 0.1, -2, 0.6, 3.6, 2.2, { c: '#6c7474', roof: '#39434a', lights: false, near });
    viaduct(k, [17.5, 1.9, 4.5], [28.5, 1.9, 4.5], 0.8, 1.6, '#6d7574');
    c.mesh(k, {});
    const g = c.kit('#8ff0e0');
    for (const s of [1, -1]) g.cone(0.22, 0.55, { x: s * 0.02, n: 7, glow: 1.2, ao: 0 });
    g.ball(0.11, { y: 0.45, n: 8, glow: 1.4, ao: 0 });
    for (let i = 0; i < 6; i++) {
      const m = c.mesh(g, { x: 20 + (i % 3) * 3, y: 1.2, z: 1 + (i % 2) * 6 }, { glow: 1.6, opacity: 0.6 });
      c.tick((t) => {
        m.position.x = 22.5 + Math.sin(t * 0.21 + i * 1.7) * 4.6;
        m.position.z = 4.5 + Math.cos(t * 0.17 + i * 2.3) * 5;
        m.position.y = 1.3 + Math.sin(t * 1.3 + i) * 0.35 + (i % 2) * 0.8;
      });
    }
    c.glow({ x: 23, y: 1.6, z: 4, color: '#3fc8c0', size: 6, power: 0.2 });
  }

  // ---- Tomb of Giants: a black mouth, huge bones
  {
    const k = c.kit('#cfc6b0');
    k.rock(2.6, { c: '#2a2523', x: 10.5, y: -0.4, z: 18, seed: 9, squash: 1 });
    k.extrude([[-1.5, 0], [-1.1, 1.6], [0, 2.3], [1.1, 1.6], [1.5, 0]], 0.3, { c: '#060505', x: 11.2, y: 0.8, z: 20.6, ry: 14 });
    // ribs
    for (let i = 0; i < 5; i++) for (const s of [1, -1]) k.tube([[11.6 + i * 0.1, 2.3 - i * 0.12, 22 + i * 0.75], [11.6 + s * 1.3, 1.9 - i * 0.1, 22.2 + i * 0.75], [11.6 + s * 1.5, 0.6, 22.4 + i * 0.75]], (t) => 0.2 - 0.13 * t, { n: 6 });
    k.tube([[11.6, 2.35, 21.4], [12, 1.8, 25.6]], 0.2, { n: 6 });
    // skull
    k.at({ x: 8.4, y: 0.7, z: 23.4, ry: -20, rz: 8 }, () => {
      k.ball(1.05, { n: 12, squash: 0.85 }).box(1.2, 0.5, 0.9, { z: 0.55, y: 0.1, top: 0.8 });
      for (const s of [1, -1]) k.ball(0.28, { c: '#0a0807', x: s * 0.38, y: 0.75, z: 0.85, n: 8 }).ball(0.07, { c: '#ff9a30', x: s * 0.38, y: 0.96, z: 1.12, n: 6, glow: 2 });
    });
    c.mesh(k, {}, { glow: 3 });
  }

  if (near) {
    c.plant('boulder', { n: 520, size: [0.2, 0.9], maxSlope: 1.6, area: (x, z) => (Math.hypot(x + 2, z - 21) > 9 && Math.hypot(x + 23, z - 17) > 9 ? 1 : 0) });
    c.plant('dead', { n: 60, size: [0.6, 1.4], area: (x, z) => (z > -6 && Math.abs(x) < 20 && Math.hypot(x + 2, z - 21) > 10 ? 1 : 0) });
  }
}

// ======================================================================= everything that ties it together
function links(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(STONE);
  // socle to the shrine: stair over a tall aqueduct
  stairs(k, [17, 1.5, 17], [13.6, 13, 11.5], 1.4, STONE, 4);
  // Blighttown up to the shrine
  stairs(k, [-15.5, 12.4, 3], [-5.8, 13, 9], 1.1, '#6f5537', 1);
  // shrine up to the burg, in two flights
  stairs(k, [9, 13, 8], [15, 17.8, 7], 1.5, STONE, 1);
  k.box(2.2, 0.5, 2.2, { x: 15.2, y: 17.3, z: 6.6, c: DARK }).box(1.6, 7, 1.6, { x: 15.4, y: 10.3, z: 6.2, c: DARK, top: 1.2 });
  stairs(k, [15, 17.8, 6], [8, 22.9, 3.2], 1.5, STONE, 1);
  // the old aqueduct behind the shrine
  viaduct(k, [13.5, 14.8, 4.5], [22, 14.8, 4], 0.9, 8);
  // the drake's bridge, reaching far out to its gate tower
  viaduct(k, [-8, 23, 7.2], [-25, 23, 9.5], 1.7, 6.5, '#938975');
  k.at({ x: -26, z: 9.6 }, () => {
    k.box(3, 0.8, 3, { y: 15.4, c: DARK, top: 1.15 }).box(2.5, 8.4, 2.5, { y: 16.2, c: '#857c6c' });
    k.wall([[-1.35, -1.35], [1.35, -1.35], [1.35, 1.35], [-1.35, 1.35]], 0.35, 0.3, { closed: true, y: 24.6, merlon: 0.4 });
    k.spire(1.4, 4.4, 4, { y: 15.5, rx: 180, c: DARK });
    k.box(1, 1.5, 0.1, { y: 23, x: 1.27, ry: 90, c: '#171210' });
  });
  // burg down to the dark wood
  stairs(k, [-21, 17.5, 5], [-12.5, 22.9, 5.2], 1.2, STONE, 1);
  // burg to Sen's Fortress
  viaduct(k, [7.8, 23, -1], [13, 27.5, 0.5], 1.2, 4.5);
  // Sen up to Anor Londo: the long stair
  stairs(k, [20.5, 27.5, 0.5], [16.5, 32, -8.5], 1.3, '#a08e6c', 2);
  stairs(k, [16.5, 32, -9], [10.8, 36.2, -7.5], 1.3, '#bba478', 1);
  c.mesh(k, {}, {});

  // ---- the lift from the Parish down to the shrine
  const l = c.kit(DARK);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.box(0.24, 11.4, 0.24, { x: sx * 0.95, y: 12.8, z: sz * 0.95, c: '#5d5549', ao: 0 });
  for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) l.beam([-0.95, 14 + i * 2.2, sz * 0.95], [0.95, 15.8 + i * 2.2, sz * 0.95], 0.08, { c: '#4b4339' }).beam([sz * 0.95, 14 + i * 2.2, 0.95], [sz * 0.95, 15.8 + i * 2.2, -0.95], 0.08, { c: '#4b4339' });
  l.box(2.5, 0.35, 2.5, { y: 24.1, c: STONE }).spire(1.6, 1.7, 4, { y: 24.45, ry: 45, c: SLATE });
  l.box(2.6, 0.3, 2.6, { y: 12.75, c: STONE });
  c.mesh(l, { x: -4, z: 8.3 });
  const cab = c.kit('#7a5f3e');
  cab.box(1.55, 0.2, 1.55);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cab.box(0.08, 0.9, 0.08, { x: sx * 0.72, z: sz * 0.72, c: '#3c3026' });
  cab.box(1.6, 0.1, 1.6, { y: 0.9, c: '#4b3a28' }).box(0.16, 0.2, 0.16, { y: 0.66, c: WIN, glow: 1.6, ao: 0 });
  const lift = c.mesh(cab, { x: -4, y: 13.1, z: 8.3 }, { glow: 3 });
  c.tick((t) => (lift.position.y = 13.1 + 9 * (0.5 - 0.5 * Math.cos(t * 0.35))));
  // bridge from the lift head to the Parish
  const b = c.kit(STONE);
  viaduct(b, [-4, 23.1, 7.6], [-4, 23.1, 4], 1.2, 1.5);
  c.mesh(b);

  // ---- the Hellkite: one perched on the tower, waiting
  const d = dragon(c.air, { s: 7.5, c: '#5a2418', wing: '#7a3524', glow: '#ffb020', belly: '#a5764a' });
  const holder = new Group();
  holder.add(d.object);
  holder.position.set(-25.6, 25.6, 9.6);
  holder.rotation.y = 1.45;
  c.put(holder, true);
  c.tick((t) => d.tick(t * 0.45 + 1));
  if (near) {
    const fire = c.plume({ x: -22.3, y: 25.6, z: 9.3, color: '#ff5a10', hot: '#ffe08a', n: 26, size: [0.3, 1.5], height: 0.4, drift: [4.6, -0.4], life: 1.3, add: true, glow: 2.2, alpha: 0.8 });
    c.tick((t) => (fire.visible = t % 9 < 4.5 || t === 20));
  }
  // ---- and gargoyles circling Anor Londo
  for (let i = 0; i < 2; i++) {
    const g = dragon(c.air, { s: 3, c: '#4a453c', wing: '#5d5546', beat: 0.7 });
    c.put(g.object, true);
    c.tick(g.tick);
    c.travel(g.object, [[-19, 42 + i, -8], [-6, 45, 3], [13, 41, 1], [19, 44, -12], [3, 48, -22], [-13, 44, -18]], { speed: 3, bank: 0.5, offset: i * 0.5 });
  }
}

export default build;
