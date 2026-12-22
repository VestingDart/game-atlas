import { Group } from 'three';
import { temple } from '../../engine/models';
import type { Kit } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { athena, zeus } from './statues';
import { trireme } from './trireme';

const MARBLE = '#d9d0ba';
const STONE = '#b3a68a';
const TERRA = '#a8553a';
const LIGHT = '#ffb35c';

const build: SceneBuilder = (ctx) => {
  kephallonia(ctx);
  athens(ctx);
  delphi(ctx);
  korinth(ctx);
  sparta(ctx);
  olympia(ctx);
  mykonos(ctx);
  lesbos(ctx);
  knossos(ctx);
  volcano(ctx);
  fleet(ctx);

  // Taygetos: the altar on the summit and the spear of Sparta beside it, far larger than life
  {
    let x = -14.9;
    let z = 10.6;
    for (let a = -17; a <= -12.5; a += 0.2) for (let b = 8.8; b <= 12.5; b += 0.2) if (ctx.h(a, b) > ctx.h(x, z)) [x, z] = [a, b];
    const k = ctx.kit('#8f8674');
    k.lathe([[0.95, -1.5], [0.66, -0.55], [0.62, 0]], { n: 7, smooth: false, c: '#a49a84', ao: 0.1 }).box(1.0, 0.24, 0.8, { c: '#c4bba4' }).box(0.6, 0.36, 0.5, { y: 0.24, c: MARBLE }).box(0.74, 0.09, 0.62, { y: 0.6, c: MARBLE });
    k.beam([0.7, -0.2, 0.2], [0.55, 1.9, 0.1], 0.1, { c: '#6a4a2c' });
    k.extrude([[-0.17, 0], [0, 0.75], [0.17, 0], [0.07, -0.15], [-0.07, -0.15]], 0.07, { x: 0.54, y: 2.0, z: 0.1, rz: 4, c: '#e0b44a', glow: 0.35 });
    ctx.mesh(k, { x, z, ground: true, y: -0.35 }, { gloss: 0.3, glow: 2 });
    ctx.fire({ x, z, y: 0.4, size: 0.35 });
  }

  // beacon fires on the mountains
  for (const [x, z] of [[-12, -18.2], [-30, -37], [-17.5, 3], [42, -38], [9, 37.5], [-27, -26]] as const) {
    ctx.fire({ x, z, size: 1.0 });
    ctx.glow({ x, z, y: 0.7, ground: true, color: '#ff8a3a', size: 2.6, power: 0.45, pulse: 0.25 });
  }

  // villages
  for (const [x, z, n] of [[-20, -22, 9], [-31, -30, 8], [-2, -23, 7], [-19, 4, 7], [12, 40, 8], [30, 40.5, 7], [44, -37, 9], [43, -11, 6]] as const)
    ctx.town({ x, z, r: 1.6, n, style: 'greek', size: 0.5, lights: LIGHT });

  ctx.plant('olive', { mask: 'olive', n: 5200, size: [0.4, 0.8], tint: ['#ffffff', '#e8ecc8', '#cdd6a8'] });
  ctx.plant('pine', { mask: 'pine', n: 2200, size: [0.4, 0.85], tint: ['#ffffff', '#d5dcb0'] });
  ctx.plant('cypress', { n: 700, size: [0.45, 0.9], area: (x, z) => (ctx.mask('olive', x, z) > 0.1 ? 0.35 : 0.06), maxH: 2.6 });
  ctx.plant('boulder', { n: 500, size: [0.12, 0.4], maxSlope: 1.4, tint: ['#ffffff', '#e8e2d0'] });

  ctx.clouds({ y: 17, n: 6, reach: 62, alpha: 0.32, hole: 0.55 });
  ctx.birds({ x: 22, y: 5, z: 10, n: 14, r: 9, size: 0.35, color: '#f1eee6' });
  ctx.birds({ x: -28, y: 7, z: 6, n: 9, r: 7, size: 0.35, color: '#f1eee6' });
  ikaros(ctx);
};
export default build;

function kephallonia(ctx: WorldCtx): void {
  const x = -38;
  const z = -11.6;
  ctx.mesh(zeus(), { x, z, ry: 14, y: ctx.h(x, z) - 0.15, s: 1.28 }, { gloss: 0.25, glow: 2.2 });
  ctx.glow({ x: x - 3.3, y: ctx.h(x, z) + 12.6, z: z - 0.6, color: '#ffe08a', size: 2.2, power: 0.5, pulse: 0.5 });
  ctx.town({ x: x + 1.4, z: z + 2.6, r: 1.5, n: 10, style: 'greek', size: 0.45, lights: LIGHT });
  if (ctx.near) {
    // vineyard rows and the little jetty of Sami
    const k = ctx.kit('#5c4632');
    k.box(1.6, 0.1, 0.35, { y: 0.1 });
    for (let i = 0; i < 4; i++) k.cyl(0.05, 0.05, 0.5, { x: -0.7 + i * 0.47, y: -0.3, n: 5 });
    ctx.mesh(k, { x: x + 4.0, z: z + 1.3, ry: 20 });
  }
}

function athens(ctx: WorldCtx): void {
  const x = 3.7;
  const z = -7.1;
  const y = ctx.h(x, z) - 0.1;
  // the rock of the Acropolis with its walls
  const rock = ctx.kit('#b7a98a');
  const plan = [[-2.5, -0.9], [-1.4, -1.9], [0.9, -2.1], [2.5, -1.3], [2.7, 0.3], [1.6, 1.3], [-0.4, 1.6], [-2.2, 0.9]] as const;
  rock.slab(plan, 1.5, { c: '#a5967a', ao: 0.45 });
  rock.slab(plan.map(([a, b]) => [a * 0.95, b * 0.95] as const), 0.3, { y: 1.45, c: '#cfc3a5' });
  plan.forEach(([a, b], i) => {
    rock.rock(0.55, { x: a * 1.02, z: b * 1.02, y: -0.1, seed: i + 2, squash: 1.5, c: '#968a70' });
    rock.rock(0.35, { x: a * 0.9 + 0.2, z: b * 1.08, y: 0.4, seed: i + 9, squash: 1.2, c: '#b3a688' });
  });
  rock.wall(plan.map(([a, b]) => [a * 0.95, b * 0.95] as const), 0.25, 0.14, { closed: true, y: 1.7, c: '#d6ccb2', merlon: 0 });
  // stairway and gate towards the south
  for (let i = 0; i < 8; i++) rock.box(0.9, 0.22, 0.24, { x: -0.9, y: i * 0.22, z: 3.1 - i * 0.22, c: MARBLE });
  ctx.mesh(rock, { x, y, z });
  ctx.mesh(temple({ w: 1.55, d: 2.6, h: 1.05, cols: 6, c: '#e3dac3', roof: TERRA, inner: '#a2503a' }), { x: x + 1.05, y: y + 1.75, z: z - 0.5, ry: -28 });
  ctx.mesh(athena(), { x: x - 0.95, y: y + 1.7, z: z + 0.25, ry: -6, s: 1.32 }, { gloss: 0.45, glow: 2 });
  if (ctx.near) {
    ctx.fire({ x: x - 0.2, z: z + 1.0, y: 1.9, size: 0.22 });
    // long walls down to the harbour of Piraeus
    const w = ctx.kit(STONE);
    for (const off of [0, 0.55]) w.wall([[-1.4, 2.6 + off], [-3.6 + off * 0.4, 3.4 + off]], 0.3, 0.13, { c: '#c3b698' });
    ctx.mesh(w, { x, z, y: y - 0.05 });
  }
  ctx.town({ x, z, r: 4.3, n: 90, style: 'greek', size: 0.46, lights: LIGHT, area: (a, b) => (Math.hypot((a - x) / 3, (b - z + 0.3) / 2.4) > 1 && !(Math.abs(a - x + 0.9) < 0.7 && b > z) ? 1 : 0) });
}

function column(k: Kit, x: number, z: number, h: number, c = MARBLE, y = 0): void {
  k.cyl(0.07, 0.09, h, { x, z, y, c, n: 7 }).box(0.22, 0.07, 0.22, { x, z, y: y + h, c });
}

function delphi(ctx: WorldCtx): void {
  const x = -12.4;
  const z = -15.4;
  // terraces climbing the slope, the camera looks up at them
  const steps: [number, number, number][] = [[0, 1.3, 3.0], [0, 0.2, 2.6], [0.1, -0.9, 2.1]];
  const base = ctx.h(x, z + 1.3);
  steps.forEach(([dx, dz, w], i) => {
    const top = base + 0.2 + i * 0.55;
    const k = ctx.kit(STONE);
    for (const side of [-1, 1]) k.rock(0.55, { x: side * (w / 2 + 0.1), y: -0.9, z: 0.1, seed: i * 3 + side + 4, squash: 1.4, c: '#a39a84' });
    k.box(w, 1.5, 1.1, { y: -1.5, c: '#a89a7c' }).box(w + 0.1, 0.08, 1.2, { c: '#d6ccb0' });
    if (i === 0) {
      for (let j = 0; j < 7; j++) column(k, -1.2 + j * 0.4, 0.25, 0.5, MARBLE, 0.08);
      k.box(2.8, 0.14, 0.4, { y: 0.65, z: 0.25, c: TERRA });
    } else if (i === 1) {
      k.add(temple({ w: 1.0, d: 1.9, h: 0.62, cols: 4 }).build(), { x: -0.4, y: 0.08, ry: 90 });
      for (let j = 0; j < 8; j++) column(k, 0.85 + Math.cos((j / 8) * 6.283) * 0.34, Math.sin((j / 8) * 6.283) * 0.34, 0.55, MARBLE, 0.08);
      k.cone(0.5, 0.28, { x: 0.85, y: 0.72, c: TERRA, n: 12 });
    } else {
      // the theatre
      for (let r = 0; r < 4; r++) k.lathe([[0.42 + r * 0.18, 0], [0.58 + r * 0.18, 0.02]], { y: 0.1 + r * 0.14, n: 14, sweep: 180, c: r % 2 ? '#cfc5aa' : '#e0d8c0', open: true }), k.ring(9, 0.5 + r * 0.18, (q) => q.box(0.18, 0.14, 0.14, { y: 0.02 + r * 0.14, c: '#d9d0b6' }), 92, 176);
    }
    ctx.mesh(k, { x: x + dx, y: top, z: z + dz });
  });
  if (ctx.near) {
    ctx.plume({ x: x - 0.4, y: base + 1.6, z: z + 0.2, color: '#d9d4e8', n: 14, height: 2.4, size: [0.15, 0.8], alpha: 0.4 });
    ctx.fire({ x: x + 1.4, z: z + 2.0, size: 0.2 });
  }
}

function korinth(ctx: WorldCtx): void {
  const x = -7.9;
  const z = -6.8;
  // the castle on top of Acrocorinth (the hill itself is part of the relief)
  const k = ctx.kit('#d0c5a8');
  k.wall([[-0.75, -0.45], [0.3, -0.65], [0.75, 0.2], [0.05, 0.62], [-0.7, 0.4]], 0.3, 0.13, { closed: true });
  k.tower(0.14, 0.55, { x: -0.75, z: -0.45, n: 8, merlons: 6 }).tower(0.14, 0.55, { x: 0.75, z: 0.2, n: 8, merlons: 6 });
  k.add(temple({ w: 0.62, d: 0.95, h: 0.42, cols: 4 }).build(), { ry: -20 });
  ctx.mesh(k, { x, z, ground: true, y: -0.1 });
  ctx.town({ x: -7.3, z: -4.7, r: 1.7, n: 24, style: 'greek', size: 0.44, lights: LIGHT });
}

function sparta(ctx: WorldCtx): void {
  const x = -13.6;
  const z = 8;
  const k = ctx.kit('#9c8a6c');
  // long barracks around a drill yard
  for (const [bx, bz, ry] of [[0, -1.3, 0], [-1.5, 0, 90], [1.5, 0, 90]] as const) k.at({ x: bx, z: bz, ry }, () => k.box(2.0, 0.55, 0.6).roof(2.2, 0.34, 0.82, { c: '#8e3527', y: 0.55 }));
  k.box(2.2, 0.04, 1.8, { c: '#c2a97a', z: 0.1 });
  // the shield wall on the yard
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++) {
      const sx = -0.6 + i * 0.24;
      const sz = 0.1 + j * 0.34;
      k.cyl(0.03, 0.05, 0.24, { x: sx, z: sz, c: '#8c2b22', n: 5 }).ball(0.05, { x: sx, z: sz, y: 0.22, c: '#b98b3e', n: 6 }).cyl(0.11, 0.11, 0.035, { x: sx, z: sz + 0.08, y: 0.17, rx: 90, c: '#b9853a', n: 9 });
      k.beam([sx + 0.09, 0.04, sz], [sx + 0.09, 0.62, sz], 0.018, { c: '#4d3a28' });
    }
  // a great bronze shield with the lambda
  k.at({ z: -1.3, y: 0.95 }, () => {
    k.cyl(0.55, 0.55, 0.1, { rx: 90, y: 0.45, c: '#b98a3a', n: 18 }).hoop(0.55, 0.05, { y: -0.1, z: 0.1, c: '#d8ae52' });
    k.beam([-0.26, 0.2, 0.13], [0, 0.76, 0.13], 0.1, { c: '#8f241c' }).beam([0, 0.76, 0.13], [0.26, 0.2, 0.13], 0.1, { c: '#8f241c' });
  });
  ctx.mesh(k, { x, z, ground: true }, { gloss: 0.1 });
  ctx.town({ x, z, r: 2.8, n: 22, style: 'greek', size: 0.42, tint: ['#d9c9a8', '#c9b794'], lights: LIGHT, area: (a, b) => (Math.hypot(a - x, b - z) > 2.0 ? 1 : 0) });
  if (ctx.near) ctx.fire({ x, z: z + 1.0, size: 0.25 });
}

function olympia(ctx: WorldCtx): void {
  const x = -24.3;
  const z = -1.5;
  const k = ctx.kit(MARBLE);
  k.add(temple({ w: 1.3, d: 2.2, h: 0.85, cols: 6 }).build(), { x: -0.7, z: -0.3, ry: 10 });
  // the golden Zeus seated in front of his temple
  k.at({ x: -0.45, z: 1.15, ry: 10 }, () => {
    k.box(0.6, 0.2, 0.55, { c: '#8a7a5c' }).box(0.34, 0.34, 0.3, { y: 0.2, c: '#c99c3a', glow: 0.12 }).box(0.42, 0.8, 0.08, { y: 0.2, z: -0.18, c: '#7a5a2a' });
    k.lathe([[0.13, 0], [0.11, 0.25], [0.15, 0.42], [0.06, 0.48]], { y: 0.52, c: '#e0b44a', n: 8, glow: 0.2 }).ball(0.09, { y: 0.98, c: '#efe2c4', n: 8 }).beam([0.2, 0.2, 0.2], [0.2, 1.2, 0.15], 0.035, { c: '#d8ae52', glow: 0.2 });
  });
  // stadium
  k.at({ x: 1.2, z: 0.2, ry: -12 }, () => {
    k.box(0.85, 0.05, 2.6, { c: '#c4a272' });
    for (const s of [1, -1]) k.box(0.24, 0.14, 2.7, { x: s * 0.55, c: '#7d8044' }).box(0.14, 0.1, 2.5, { x: s * 0.72, y: 0.1, c: '#8a8a4c' });
    for (const s of [1, -1]) k.box(0.7, 0.05, 0.06, { y: 0.05, z: s * 1.1, c: MARBLE });
    for (let i = 0; i < 3; i++) k.cyl(0.025, 0.035, 0.2, { x: -0.2 + i * 0.2, y: 0.05, z: 0.3 - i * 0.2, c: '#8c4a2a', n: 5 }).ball(0.04, { x: -0.2 + i * 0.2, y: 0.24, z: 0.3 - i * 0.2, c: '#d8a878', n: 6 });
  });
  ctx.mesh(k, { x, z, ground: true, y: -0.02 }, { glow: 2 });
}

function mykonos(ctx: WorldCtx): void {
  const x = 25.3;
  const z = 2;
  const r = ctx.rnd;
  const k = ctx.kit('#e9e4d6');
  const cubes: [number, number, number][] = [];
  for (let i = 0; i < 90 && cubes.length < (ctx.near ? 34 : 14); i++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * 1.7;
    const px = Math.cos(a) * d * 1.15;
    const pz = Math.sin(a) * d * 0.85;
    if (!ctx.dry(x + px, z + pz) || cubes.some(([qx, qz]) => Math.hypot(qx - px, qz - pz) < 0.36)) continue;
    cubes.push([px, pz, 0.24 + r() * 0.22]);
  }
  cubes.forEach(([px, pz, h], i) => {
    const y = ctx.h(x + px, z + pz) - 0.08;
    k.at({ x: px, y, z: pz, ry: (i * 37) % 30 }, () => {
      k.box(0.34, h, 0.3, { ao: 0.15, top: 0.96 }).box(0.05, 0.1, 0.01, { z: 0.155, c: '#2f6f9c' });
      if (i % 5 === 0) k.ball(0.14, { y: h, half: true, c: '#2f78ac', n: 8 });
      if (i % 4 === 1) k.box(0.07, 0.08, 0.01, { x: 0.1, y: h * 0.5, z: 0.155, c: LIGHT, glow: 1.2, ao: 0 });
    });
  });
  ctx.mesh(k, { x, z }, { glow: 2.5 });
}

function lesbos(ctx: WorldCtx): void {
  const x = 38.1;
  const z = -27.4;
  const r = ctx.rnd;
  const k = ctx.kit('#8d8b84');
  // petrified trunks
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283;
    const d = 0.7 + Math.sqrt(r()) * 1.5;
    const px = Math.cos(a) * d;
    const pz = Math.sin(a) * d;
    const h = 0.4 + r() * 0.8;
    if (!ctx.dry(x + px, z + pz)) continue;
    const y = ctx.h(x + px, z + pz) - 0.05;
    k.cyl(0.06, 0.13, h, { x: px, z: pz, y, n: 6, c: i % 3 ? '#9a978d' : '#7e7b73', rz: (r() - 0.5) * 20 });
    k.beam([px, y + h * 0.6, pz], [px + (r() - 0.5) * 0.6, y + h * 1.1, pz + (r() - 0.5) * 0.4], 0.07, { c: '#8f8c84' });
  }
  // ruined shrine of the gorgon
  const y = ctx.h(x, z);
  k.at({ y }, () => {
    k.box(1.3, 0.14, 1.0, { c: '#aaa798' });
    for (const [a, b, h] of [[-0.55, -0.38, 0.9], [0.55, -0.38, 1.0], [-0.55, 0.38, 0.35], [0.55, 0.38, 0.6], [0, -0.38, 0.7]] as const) column(k, a, b, h, '#bcb8a6', 0.1);
    k.ball(0.22, { y: 0.55, c: '#7d8a6a', n: 10 }).box(0.3, 0.4, 0.25, { y: 0.14, c: '#8f8c7e' });
    for (let i = 0; i < 9; i++) {
      const a = -1.9 + i * 0.47;
      k.tube([[Math.sin(a) * 0.15, 0.82 + Math.cos(a) * 0.12, 0], [Math.sin(a) * 0.36, 0.82 + Math.cos(a) * 0.3, 0.08], [Math.sin(a + 0.35) * 0.45, 0.82 + Math.cos(a + 0.35) * 0.36, 0.14]], 0.035, { c: '#5f7a4a', n: 4 });
    }
    for (const s of [1, -1]) k.box(0.05, 0.035, 0.02, { x: s * 0.08, y: 0.8, z: 0.21, c: '#9cff9a', glow: 2, ao: 0 });
  });
  ctx.mesh(k, { x, z }, { glow: 2.5 });
  ctx.glow({ x, y: y + 0.8, z: z + 0.3, color: '#7dffa0', size: 1.4, power: 0.3, pulse: 0.4 });
  ctx.town({ x: 36.4, z: -25.6, r: 1.2, n: 8, style: 'greek', size: 0.45, lights: LIGHT });
}

function knossos(ctx: WorldCtx): void {
  const x = 20.5;
  const z = 40;
  const k = ctx.kit('#d8bd8c');
  // palace terraces with the red Minoan columns
  for (const [px, pz, w, h] of [[-1.1, -0.7, 1.7, 0.5], [-0.3, -1.1, 1.1, 0.9], [-1.6, 0.4, 0.8, 0.35]] as const) {
    k.box(w, h, 0.8, { x: px, z: pz }).box(w + 0.1, 0.07, 0.9, { x: px, y: h, z: pz, c: '#a4442c' });
    for (let i = 0; i < Math.round(w / 0.28); i++) k.cyl(0.06, 0.045, 0.34, { x: px - w / 2 + 0.16 + i * 0.28, y: h + 0.07, z: pz + 0.3, c: '#b23a24', n: 7 });
    k.box(w, 0.09, 0.82, { x: px, y: h + 0.41, z: pz, c: '#e2cba0' });
  }
  // bull horns on the roof
  for (const s of [1, -1]) k.tube([[-0.3 + s * 0.05, 1.45, -1.1], [-0.3 + s * 0.28, 1.55, -1.1], [-0.3 + s * 0.32, 1.95, -1.1]], (t) => 0.09 * (1 - t * 0.85), { c: '#f0e6cc', n: 6 });
  // the labyrinth
  k.at({ x: 1.15, z: 0.15 }, () => {
    k.cyl(1.22, 1.22, 0.04, { c: '#8b7450', n: 28 });
    for (let i = 0; i < 5; i++) {
      const rr = 0.3 + i * 0.22;
      const gap = i * 137 + 40;
      const n = 8 + i * 3;
      for (let j = 0; j < n; j++) {
        const a = ((gap + 25 + (310 * j) / n) * Math.PI) / 180;
        const b = ((gap + 25 + (310 * (j + 1)) / n) * Math.PI) / 180;
        k.wall([[Math.sin(a) * rr, Math.cos(a) * rr], [Math.sin(b) * rr, Math.cos(b) * rr]], 0.24, 0.07, { c: '#e0caa0', merlon: 0 });
      }
    }
    k.cyl(0.07, 0.1, 0.3, { c: '#4a2c20', n: 6 }).ball(0.09, { y: 0.28, c: '#4a2c20', n: 7 });
    for (const s of [1, -1]) k.tube([[s * 0.05, 0.4, 0], [s * 0.17, 0.44, 0], [s * 0.18, 0.56, 0]], 0.025, { c: '#e8dcc0', n: 4 });
  });
  ctx.mesh(k, { x, z, ground: true });
  if (ctx.near) ctx.fire({ x: x + 1.15, z: z + 0.15, y: 0.1, size: 0.14 });
}

function volcano(ctx: WorldCtx): void {
  const x = 26.6;
  const z = 19.4;
  ctx.plume({ x, z, ground: true, y: 0.3, color: '#6e6468', hot: '#ff7a30', n: 34, height: 9, size: [0.4, 3.2], drift: [3.5, 1.2], alpha: 0.6, glow: 2 });
  ctx.glow({ x, z, ground: true, y: 0.4, color: '#ff6a20', size: 1.8, power: 0.8, pulse: 0.3 });
  ctx.town({ x: 28.6, z: 18.4, r: 0.8, n: 6, style: 'greek', size: 0.34, lights: LIGHT });
}

function fleet(ctx: WorldCtx): void {
  const routes: { s: number; sail: string; stripe: string; path: [number, number][]; speed: number; offset?: number }[] = [
    // the Adrestia, biggest, off the west coast of the Peloponnese
    { s: 1.9, sail: '#e8dcc0', stripe: '#a32a20', speed: 0.7, path: [[-31, 9], [-24, 15], [-23, 24], [-30, 28], [-38, 21], [-37, 11]] },
    { s: 1.35, sail: '#e8dcc0', stripe: '#2c5f8c', speed: 0.6, path: [[6, 9], [15, 12], [16, 22], [7, 26], [0, 20], [1, 13]] },
    { s: 1.25, sail: '#e8dcc0', stripe: '#2c5f8c', speed: 0.6, offset: 0.5, path: [[6, 9], [15, 12], [16, 22], [7, 26], [0, 20], [1, 13]] },
    { s: 1.3, sail: '#d9b25a', stripe: '#6b2a62', speed: 0.55, path: [[12, -24], [22, -26], [28, -19], [21, -13], [13, -15]] },
    { s: 1.3, sail: '#e8dcc0', stripe: '#c0662a', speed: 0.55, path: [[-18, 32], [-8, 30], [-4, 38], [-12, 45], [-24, 40]] },
    { s: 1.2, sail: '#1f1d1f', stripe: '#8e2018', speed: 0.5, path: [[33, 8], [40, 12], [42, 24], [35, 28], [31, 14]] },
  ];
  for (const [i, o] of routes.entries()) {
    if (!ctx.near && i > 2) break;
    const t = trireme(ctx, o.sail, o.stripe);
    const g = new Group();
    g.add(t.object);
    t.object.scale.setScalar(o.s * (ctx.near ? 1 : 1.3));
    ctx.put(g, true);
    ctx.tick((time) => t.row(time + i * 1.7));
    ctx.travel(g, o.path.map(([a, b]) => [a, 0.02, b]), { speed: o.speed, bob: 0.04, offset: o.offset });
  }
}

/** The eagle, wide wings, circling over Attica. */
function ikaros(ctx: WorldCtx): void {
  const g = new Group();
  const body = ctx.kit('#4a3322');
  body.tube([[0, 0, -0.5], [0, 0, -0.2], [0, 0.02, 0.2], [0, 0.08, 0.42]], (t) => [0.04, 0.16, 0.13, 0.06][Math.round(t * 3)]!, { n: 7 });
  body.ball(0.11, { y: 0.02, z: 0.47, c: '#e2d3b0', n: 8 }).cone(0.05, 0.18, { y: 0.1, z: 0.56, rx: 100, c: '#d99a2a', n: 5 });
  for (const s of [-0.7, 0, 0.7]) body.tris([[0, 0, -0.4], [s * 0.4, 0, -0.9], [s * 0.4 + 0.18, 0, -0.85], [0, 0, -0.4], [s * 0.4 + 0.18, 0, -0.85], [s * 0.4, 0, -0.9]], { c: '#e2d3b0', ao: 0 });
  g.add(ctx.mesh(body, {}));
  const wings = [1, -1].map((s) => {
    const k = ctx.kit('#4a3322');
    const P = (x: number, z: number): [number, number, number] => [s * x, 0, z];
    const both = (pts: [number, number, number][], c: string) => k.tris([...pts, ...[...pts].reverse()], { c, ao: 0 });
    both([P(0.05, 0.25), P(0.75, 0.3), P(0.7, -0.15)], '#5a3f28');
    both([P(0.05, 0.25), P(0.7, -0.15), P(0.08, -0.22)], '#6d4c2e');
    for (let i = 0; i < 5; i++) both([P(0.68, 0.28 - i * 0.09), P(1.45 - i * 0.1, 0.12 - i * 0.17), P(0.66, 0.16 - i * 0.09)], i % 2 ? '#35241a' : '#46301f');
    const m = ctx.mesh(k, {}, { thin: 0.6 });
    g.add(m);
    return m;
  });
  g.scale.setScalar(1.7);
  ctx.put(g, true);
  ctx.tick((t) => wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.14 + Math.sin(t * 1.9) * 0.22))));
  ctx.travel(g, [[10, 12, -1], [15, 13, -12], [5, 14, -19], [-6, 12.5, -11], [-2, 11.5, 2]], { speed: 2.4, bank: 0.5 });
}
