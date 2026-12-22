import { Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import { underside } from './underside';
import { fighter, flagship, taper, walker, type P3 } from './models';

const BLUE = '#5fd0ff';
const RED = '#ff5a48';

/** Position of every tile on the table; the ice field `main` sits at the origin. */
const TILES = {
  naboo: [-33, 2, -6],
  endor: [33, 1, -4],
  kamino: [-25, -3, 24],
  tatooine: [25, -2, 24],
  yavin: [-23, 5, -32],
  geonosis: [23, 4, -32],
  jakku: [0, 1, -40],
} satisfies Record<string, P3>;

/** Lit edge around a tile, so the pieces read as fields of one war table. */
function frame(ctx: WorldCtx, r: number, color: string): void {
  const k = ctx.kit('#3a4456');
  const p = (i: number, s: number, y: number): P3 => [Math.cos((i * Math.PI) / 3) * r * s, y, Math.sin((i * Math.PI) / 3) * r * s];
  for (let i = 0; i < 6; i++) {
    k.beam(p(i, 1.035, -1.3), p(i + 1, 1.035, -1.3), 0.5);
    k.beam(p(i, 1.065, -1.3), p(i + 1, 1.065, -1.3), 0.14, { c: color, glow: 0.85 });
    const c = p(i, 1.045, -1.75);
    if (!ctx.near) continue;
    k.box(0.8, 0.9, 0.8, { x: c[0], y: c[1], z: c[2], ry: -i * 60 }).box(0.3, 0.2, 0.3, { x: c[0], y: -0.85, z: c[2], c: color, glow: 1 });
  }
  ctx.mesh(k, {}, { glow: 2.4 });
}

function hoth(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 11, colors: ['#9ab4cc', '#647e9e', '#42587c', '#2a3658'], seed: 2 });
  frame(ctx, 19, BLUE);
  // the hero: three siege walkers wading through the drifts
  const spots: [number, number, number, number, number][] = [
    [2.5, 3.5, 22, 1.35, 0],
    [-10.5, -0.5, 38, 1.05, 2.1],
    [11.5, -3, -14, 0.9, 4.2],
  ];
  for (const [x, z, ry, s, ph] of spots) {
    const c = walker(ctx, ph);
    c.scale.setScalar(s);
    ctx.put(c, true);
    const a = (ry * Math.PI) / 180;
    const place = (t: number) => {
      const d = Math.sin(t * 0.09 + ph) * 2.2;
      const px = x + Math.sin(a) * d;
      const pz = z + Math.cos(a) * d;
      c.position.set(px, ctx.h(px, pz) - 0.05, pz);
      c.rotation.y = a;
    };
    place(0);
    ctx.tick(place);
    if (ctx.near) ctx.plume({ x, z, y: ctx.h(x, z) + 0.3, color: '#dcebf8', n: 9, height: 0.7, spread: 2.6 * s, size: [0.6, 2], alpha: 0.28, life: 3.5 });
  }
  // an ice outpost in the back: gate in the rock, dishes, floodlights
  const y = ctx.h(0, -12) - 0.1;
  const k = ctx.kit('#7c8a9c');
  k.box(7, 2.2, 2.4, { top: 0.82, z: -0.6 }).box(5.4, 0.45, 2.6, { y: 2.2, z: -0.6, c: '#e4ecf4' }).box(2.8, 1.5, 0.2, { z: 0.6, c: '#2a3242' }).box(2.3, 1.15, 0.12, { z: 0.7, c: '#ffb860', glow: 0.8 });
  for (const s of [-1, 1]) {
    k.box(0.7, 2.7, 0.9, { x: s * 1.85, z: 0.55, top: 0.75, c: '#566478' }).box(0.2, 0.3, 0.2, { x: s * 1.85, y: 2.7, z: 0.55, c: RED, glow: 1 });
    k.cyl(0.14, 0.2, 2.2, { x: s * 4.6, n: 6 }).at({ x: s * 4.6, y: 2.3, rx: 40, ry: s * 20 }, () => k.lathe([[0.15, 0], [0.8, 0.2], [1.15, 0.55]], { n: 10, c: '#dce4ec', open: true }).beam([0, 0, 0], [0, 1, 0], 0.08, { c: '#3a4456' }));
  }
  for (let i = 0; i < 6; i++) k.box(0.22, 0.22, 0.12, { x: -2.5 + i, y: 1.8, z: 0.55, c: '#bff0ff', glow: 1 });
  ctx.mesh(k, { x: 0, y, z: -12 }, { glow: 2.6 });
  // defence turrets and barricades of the other side
  const d = ctx.kit('#5c6a7e');
  for (const [x, z, a] of [[-13, 7, 150], [-5, 13, 170], [8, 12.5, 196], [14.5, 6, 220]] as const) {
    d.at({ x, z, y: ctx.h(x, z) - 0.1, ry: a }, () => {
      d.cyl(0.55, 0.85, 0.5, { n: 8 }).ball(0.55, { y: 0.5, half: true, n: 10, c: '#8a98ac' });
      d.tube([[0, 0.75, 0.2], [0, 1.15, 1.5]], 0.13, { n: 6, c: '#2a3242' }).ball(0.12, { y: 1.03, z: 1.52, c: BLUE, glow: 1, n: 6 });
      for (const s of [-1, 1]) d.box(1, 0.45, 0.35, { x: s * 1.35, z: 0.4, ry: s * 14, top: 0.7, c: '#d6e2ee' });
    });
  }
  ctx.mesh(d, {}, { glow: 3 });
  if (ctx.near) {
    const t = new Kit('#e8a040');
    t.box(0.18, 0.28, 0.13, { y: 0.12 }).ball(0.09, { y: 0.4, c: '#33404e', n: 6 }).box(0.06, 0.06, 0.34, { x: 0.1, y: 0.25, z: 0.12, c: '#222a34' }).box(0.14, 0.13, 0.09, { c: '#33404e' });
    const r = mulberry(61);
    const items = Array.from({ length: 70 }, (_, i) => {
      const x = [-13, -5, 8, 14.5][i % 4]! + (r() - 0.5) * 4;
      const z = [6, 11.5, 11, 4.5][i % 4]! + (r() - 0.5) * 2.4;
      return { x, z, ry: 180 + (r() - 0.5) * 50, s: 1.1 + r() * 0.25 };
    }).filter((p) => ctx.dry(p.x, p.z));
    ctx.instances(t, items, {});
    ctx.weather({ kind: 'snow', amount: 0.8, reach: 18, height: 15, y: 2 });
  }
  ctx.plant('boulder', { n: 90, size: [0.25, 0.8], area: (x, z) => (z < -5 || Math.abs(x) > 13 ? 1 : 0.1), tint: ['#cfe0ee', '#a8bccc'], maxSlope: 1.6 });
  for (const [x, z] of [[-8, 9], [5, 9]] as const) ctx.glow({ x, z, y: 1.6, ground: true, color: '#ffa850', size: 1.6, power: 0.35, pulse: 0.5 });
}

function naboo(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#8a745a', '#64503f', '#46383a', '#2c2634'], seed: 12 });
  frame(ctx, R, BLUE);
  // a palace of copper-green domes on the terrace
  const y = ctx.h(-1, -5) - 0.1;
  const k = ctx.kit('#dccaa4');
  const dome = (x: number, z: number, r: number, h: number) => {
    k.cyl(r, r * 1.08, h, { x, z, n: 14 }).cyl(r * 1.14, r * 1.14, 0.18, { x, z, y: h, n: 14, c: '#b89c74' }).ball(r * 1.02, { x, z, y: h + 0.15, half: true, squash: 1.1, c: '#4f9c86', n: 16 }).cyl(r * 0.14, r * 0.2, 0.35, { x, z, y: h + 0.1 + r * 1.1, n: 8 }).spire(r * 0.09, 0.8, 6, { x, z, y: h + 0.4 + r * 1.1, c: '#e0b04a' });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.box(0.16, h * 0.45, 0.1, { x: x + Math.sin(a) * r * 1.04, z: z + Math.cos(a) * r * 1.04, y: h * 0.3, ry: i * 45, c: '#ffd48a', glow: 0.55 });
    }
  };
  dome(0, -1.3, 1.9, 2.4);
  dome(-3.2, 0.2, 1.1, 1.8);
  dome(3, 0.3, 1.2, 1.5);
  dome(-5.6, -1, 0.7, 1.4);
  dome(5.2, -1.6, 0.8, 2.1);
  for (const x of [-4.4, 4.4, -1.9, 1.9]) k.cyl(0.24, 0.32, 3.8 + (Math.abs(x) > 3 ? -1 : 0.6), { x, z: 1.4, n: 8 }).cone(0.38, 1.1, { x, z: 1.4, y: 3.8 + (Math.abs(x) > 3 ? -1 : 0.6), n: 8, c: '#4f9c86' });
  k.box(11, 0.6, 0.5, { z: 2.4, c: '#c8b48e' });
  for (let i = 0; i < 12; i++) k.cyl(0.11, 0.11, 0.9, { x: -5.2 + i * 0.95, z: 2.4, y: 0.6, n: 6 });
  k.box(11.2, 0.18, 0.55, { z: 2.4, y: 1.5 });
  ctx.mesh(k, { x: -0.8, y, z: -5, s: 0.95 }, { glow: 2, gloss: 0.15 });
  // waterfalls from the terrace into the lagoon, each starting at the cliff edge
  for (const [x, w] of [[-4.8, 1.3], [-0.8, 2.4], [3.6, 1.6]] as const) {
    let z = -5;
    while (z < 5 && ctx.h(x, z) > 3.7) z += 0.2;
    let foot = z;
    while (foot < 7 && ctx.h(x, foot) > 2.3) foot += 0.2;
    ctx.fall([[x, ctx.h(x, z - 0.6) + 0.12, z - 0.6], [x, 4.3, z + 0.1], [x, 3.2, foot + 0.1], [x, 1.9, foot + 0.6]], { w, color: '#e4f8ff', speed: 1.8, alpha: 0.95, glow: 1.4 });
    if (ctx.near) ctx.plume({ x, y: 1.9, z: foot + 0.7, color: '#eef8ff', n: 9, height: 0.9, spread: w * 0.7, size: [0.5, 1.4], alpha: 0.45, life: 3 });
  }
  ctx.plant('cypress', { n: 70, size: [0.7, 1.3], area: (x, z) => (z > 6.4 || Math.abs(x) > 7 ? 1 : 0), maxSlope: 0.8 });
  ctx.plant('bush', { mask: 'under', n: 220, size: [0.25, 0.5] });
}

function endor(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#5a4630', '#43362c', '#2f2a2c', '#201e2a'], seed: 13 });
  frame(ctx, R, RED);
  const k = ctx.kit('#7a4c30');
  const c = ctx.kit('#2f6434');
  const all: [number, number, number][] = [[-4.5, -1, 9], [1, -4.5, 11], [5, 0, 8.5], [-1.5, 3.5, 6.5], [-7, -5, 7], [7, -5.5, 7.5]];
  const trees = ctx.near ? all : all.slice(0, 4);
  trees.forEach(([x, z, h], i) => {
    const y = ctx.h(x, z) - 0.2;
    k.lathe([[1.1, 0], [0.62, 1], [0.46, h * 0.6], [0.3, h]], { x, z, y, n: 9 });
    for (let j = 0; j < 4; j++) c.crown(1.9 - j * 0.34, { x, z, y: y + h * 0.66 + j * 1.05, squash: 0.55, seed: i * 7 + j, c: j % 2 ? '#3f7a3a' : '#2c5c32', lumps: 0.5 });
    if (i < 4) {
      const hy = y + 2.4 + (i % 2) * 0.9;
      k.cyl(1.55, 1.1, 0.2, { x, z, y: hy, n: 10, c: '#a87c48' });
      k.cyl(0.55, 0.62, 0.75, { x: x + 0.8, z: z + 0.55, y: hy + 0.2, n: 8, c: '#96683c' }).cone(0.85, 0.75, { x: x + 0.8, z: z + 0.55, y: hy + 0.95, n: 8, c: '#c49c54' });
      k.box(0.22, 0.34, 0.08, { x: x + 1, z: z + 1.14, y: hy + 0.25, ry: 20, c: '#ffc46a', glow: 1 });
      for (let j = 0; j < 5; j++) k.box(0.1, 0.14, 0.1, { x: x + Math.sin(j * 1.3 - 2) * 1.45, z: z + Math.cos(j * 1.3 - 2) * 1.45, y: hy + 0.2, c: '#ffd27a', glow: 1 });
    }
  });
  // sagging rope bridges between the platforms
  for (const [a, b] of [[0, 1], [1, 2], [0, 3]] as const) {
    const [p, q] = [trees[a]!, trees[b]!];
    const pa: P3 = [p[0], ctx.h(p[0], p[1]) + 2.3 + (a % 2) * 0.9, p[1]];
    const pb: P3 = [q[0], ctx.h(q[0], q[1]) + 2.3 + (b % 2) * 0.9, q[1]];
    const mid: P3 = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 - 0.6, (pa[2] + pb[2]) / 2];
    k.tube([pa, mid, pb], 0.14, { n: 4, c: '#b48c58' });
  }
  ctx.mesh(k, {}, { glow: 2.8 });
  ctx.mesh(c, {}, { leaf: 1, thin: 0.6 });
  ctx.plant('pine', { mask: 'wood', n: 330, size: [0.7, 1.6] });
  ctx.glow({ x: -1, y: 5, z: 0, color: '#ffb660', size: 4, power: 0.2 });
  if (ctx.near) ctx.weather({ kind: 'fireflies', amount: 0.3, reach: 10, height: 6, y: 2 });
}

function tatooine(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#b48454', '#8a5c3c', '#62402f', '#3e2a2c'], seed: 14 });
  frame(ctx, R, RED);
  const k = ctx.kit('#f0e2c2');
  const r = mulberry(21);
  const house = (x: number, z: number, s: number) => {
    const y = ctx.h(x, z) - 0.08;
    k.at({ x, z, y, s, ry: r() * 360 }, () => {
      k.cyl(0.9, 1, 0.75, { n: 12, c: '#dcc8a0' }).ball(0.9, { y: 0.75, half: true, squash: 0.8, n: 12 });
      k.box(0.32, 0.5, 0.2, { z: 0.92, c: '#4a3428' }).box(0.14, 0.14, 0.08, { x: 0.45, z: 0.86, y: 0.4, c: '#ffc46a', glow: 0.8 });
      if (r() > 0.5) k.box(1.1, 0.6, 0.9, { x: 1.1, c: '#d4bc92' });
      if (r() > 0.6) k.cyl(0.05, 0.05, 0.9, { y: 1.4, c: '#6a5a4a', n: 5 });
    });
  };
  for (const [x, z, s] of [[-3.6, -2.6, 1.25], [-0.6, -3.8, 1.7], [2.8, -2.8, 1.1], [-4.6, 1.2, 1], [4.4, 0.6, 1.35], [-2.2, 3.6, 0.9], [2.4, 3.8, 1.05], [-6.4, -1.4, 0.8], [6.2, -2.2, 0.75]] as const) house(x, z, s);
  // round landing pit with a parked freighter of our own
  const y = ctx.h(0.3, 0.3);
  k.at({ x: 0.3, z: 0.3, y: y - 0.1 }, () => {
    k.lathe([[2.5, 0], [2.5, 0.75], [2.05, 0.75], [2.05, 0.12]], { n: 16, smooth: false, c: '#cfae7e', open: true });
    k.cyl(2.05, 2.05, 0.14, { n: 16, c: '#6a5646' });
    k.ball(0.95, { y: 0.35, squash: 0.45, n: 12, c: '#a85a3c' }).ball(0.35, { y: 0.95, z: 0.3, c: '#2c3a4a', n: 8 });
    for (const s of [-1, 1]) k.box(0.3, 0.3, 1.7, { x: s * 1.15, y: 0.45, z: -0.2, c: '#d8ccb0' }).ball(0.15, { x: s * 1.15, y: 0.45, z: -1.1, c: BLUE, glow: 1, n: 6 });
  });
  for (const [x, z] of [[5.8, 3.6], [-6.4, 3.4]] as const) k.cyl(0.14, 0.32, 3.2, { x, z, y: ctx.h(x, z) - 0.1, n: 7, c: '#b09a76' }).ball(0.4, { x, z, y: ctx.h(x, z) + 2.9, c: '#d8ccb0', n: 8 });
  ctx.mesh(k, {}, { glow: 2.5 });
  ctx.plant('boulder', { n: 80, size: [0.2, 0.5], tint: ['#e0b880'], area: (x, z) => (Math.hypot(x, z) > 7 ? 1 : 0) });
  if (ctx.near) ctx.weather({ kind: 'dust', amount: 0.3, reach: 10, height: 4, y: 2 });
}

/** Cloner's station of our own: petal shaped decks on stilts in a storm sea. */
function kamino(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#2a5a72', '#1e3e58', '#172c46', '#101c34'], seed: 15 });
  frame(ctx, R, BLUE);
  const k = ctx.kit('#e4e8e4');
  const deck = (x: number, z: number, r: number, h: number) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      k.beam([x + Math.sin(a) * r * 0.9, 1.2, z + Math.cos(a) * r * 0.9], [x + Math.sin(a) * r * 0.45, h, z + Math.cos(a) * r * 0.45], 0.24, { c: '#8a98a4' });
    }
    k.cyl(r, r * 0.7, 0.35, { x, z, y: h, n: 6, smooth: false });
    for (let i = 0; i < 6; i++) k.box(0.16, 0.12, 0.16, { x: x + Math.sin((i / 6) * 6.283) * r * 0.94, z: z + Math.cos((i / 6) * 6.283) * r * 0.94, y: h + 0.35, c: BLUE, glow: 1 });
    // two curved shells like a half opened bud
    for (const s of [-1, 1]) k.tube([[x + s * r * 0.55, h + 0.35, z], [x + s * r * 0.55, h + r * 0.75, z], [x + s * r * 0.12, h + r * 1.15, z]], taper([r * 0.3, r * 0.24, 0.05]), { n: 6, c: '#d4dce0' });
    k.cyl(r * 0.3, r * 0.34, r * 0.6, { x, z, y: h + 0.35, n: 10, c: '#a8b8c4' }).cyl(r * 0.32, r * 0.32, 0.14, { x, z, y: h + 0.35 + r * 0.3, n: 10, c: '#bfeaff', glow: 0.9 });
  };
  deck(0, -1.5, 3.6, 3.8);
  deck(-5.8, 2.6, 2.1, 2.8);
  deck(5.6, 2.2, 2.3, 3.2);
  deck(2.4, -6.6, 1.6, 2.4);
  for (const [a, b] of [[[0, 4, -1.5], [-5.8, 3, 2.6]], [[0, 4, -1.5], [5.6, 3.4, 2.2]], [[0, 4, -1.5], [2.4, 2.6, -6.6]]] as [P3, P3][]) k.beam(a, b, 0.34, { c: '#c4ccd0' });
  ctx.mesh(k, {}, { glow: 2.6, gloss: 0.5 });
  if (ctx.near) {
    ctx.weather({ kind: 'rain', amount: 0.5, reach: 11, height: 11, y: 1.5 });
    for (const [x, z] of [[-6, -5], [6.5, -3], [0, 7.5]] as const) ctx.plume({ x, z, y: 1.5, color: '#cfe6f0', n: 9, height: 0.9, spread: 1.2, size: [0.4, 1.3], alpha: 0.4, life: 2.4 });
  }
}

function geonosis(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#8a3c1e', '#62261a', '#421a1c', '#2a1222'], seed: 16 });
  frame(ctx, R, RED);
  const y = ctx.h(0, 2.5) - 0.1;
  const k = ctx.kit('#b4653a');
  // open arena of weathered stone
  k.at({ x: 0, y, z: 2.5 }, () => {
    k.lathe([[5, 0], [4.9, 1.7], [4.3, 1.9], [3.2, 0.25]], { n: 24, smooth: false, open: true, sweep: 360 });
    k.cyl(3.2, 3.2, 0.2, { n: 24, c: '#d49a62' });
    k.ring(14, 4.75, () => k.box(0.55, 2.4, 0.7, { top: 0.6, c: '#8a4426' }));
    k.ring(14, 5.12, () => k.box(0.24, 0.45, 0.1, { y: 0.5, c: '#ffb050', glow: 0.9 }), 13);
    k.ring(3, 1.8, () => k.cyl(0.14, 0.2, 1.3, { c: '#6a3420', n: 6 }).ball(0.16, { y: 1.3, c: '#9cff6a', glow: 1, n: 6 }));
  });
  // termite spires
  for (const [x, z, h] of [[-5.5, -4.5, 7.5], [0.5, -6.5, 9.5], [5.8, -3.5, 6.5]] as const) {
    const gy = ctx.h(x, z) - 0.4;
    k.lathe([[1.7, 0], [0.95, h * 0.25], [0.75, h * 0.45], [0.5, h * 0.7], [0.14, h]], { x, z, y: gy, n: 9, smooth: false, c: '#a4522c' });
    for (const [dx, f] of [[1, 0.6], [-0.8, 0.45]] as const) k.spire(0.34, h * 0.35, 5, { x: x + dx, z: z + 0.3, y: gy + h * f * 0.6, c: '#8a3e22' });
    for (let i = 0; i < 4; i++) k.box(0.2, 0.3, 0.14, { x: x + (i % 2 ? 0.35 : -0.25), z: z + 1.05 - i * 0.16, y: gy + h * (0.18 + i * 0.13), c: '#ffb050', glow: 1 });
  }
  ctx.mesh(k, {}, { glow: 2.6 });
  ctx.plant('boulder', { n: 110, size: [0.2, 0.55], maxSlope: 1.5, tint: ['#d07848', '#9a4a2a'], area: (x, z) => (Math.hypot(x, z - 2.5) > 5.6 ? 1 : 0) });
  if (ctx.near) ctx.plume({ x: -5, z: 5, y: 2.3, color: '#e08a50', n: 12, height: 0.8, spread: 2, size: [0.8, 2.6], alpha: 0.25, life: 6 });
}

function yavin(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#5c5438', '#434032', '#2f302e', '#20222a'], seed: 17 });
  frame(ctx, R, BLUE);
  const y = ctx.h(0, -1) - 0.1;
  const k = ctx.kit('#b0a684');
  for (let i = 0; i < 5; i++) k.box(7.4 - i * 1.3, 1.1, 6 - i * 1.05, { y: i * 1.1, top: 0.9, c: i % 2 ? '#9c9474' : '#b8ae8c' });
  k.box(1.6, 1.2, 1.4, { y: 5.5, c: '#8a8266' }).box(1.9, 0.3, 1.7, { y: 6.7, c: '#c4ba98' }).box(0.6, 0.7, 0.1, { y: 5.5, z: 0.72, c: '#ffc46a', glow: 0.9 });
  for (let i = 0; i < 12; i++) k.box(1.3, 0.24, 0.55, { y: i * 0.46, z: 3.25 - i * 0.23, c: '#d0c6a4' });
  ctx.mesh(k, { x: 0, y, z: -1.5 }, { glow: 2.4 });
  const f = [-4.6, 4.4].map((x, i) => {
    const m = fighter(ctx, 'sickle');
    m.position.set(x, ctx.h(x, 3.4) + 0.55, 3.4);
    m.rotation.y = i ? -0.5 : 0.5;
    m.scale.setScalar(0.85);
    return m;
  });
  void f;
  ctx.plant('jungle', { mask: 'jungle', n: 330, size: [0.6, 1.3] });
  if (ctx.near) ctx.birds({ y: 9, n: 6, r: 6, color: '#f0e8c8' });
}

/** Desert graveyard: the same flagship, broken and half buried. */
function jakku(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 7.5, colors: ['#9a805c', '#72604a', '#50443e', '#322c34'], seed: 18 });
  frame(ctx, R, RED);
  const wreck = flagship(ctx);
  ctx.mesh(wreck, { x: -0.5, y: ctx.h(0, 0) + 0.2, z: -0.5, ry: 64, rz: 24, rx: -9, s: 0.62 }, { glow: 0.5 });
  const k = ctx.kit('#7a7468');
  const r = mulberry(41);
  for (let i = 0; i < 24; i++) {
    const x = (r() - 0.5) * 17;
    const z = (r() - 0.5) * 15;
    k.box(0.3 + r() * 1.3, 0.14 + r() * 0.4, 0.3 + r(), { x, z, y: ctx.h(x, z) - 0.1, ry: r() * 360, rz: (r() - 0.5) * 50, c: r() > 0.5 ? '#8a847a' : '#565a66' });
  }
  k.box(0.9, 0.7, 0.9, { x: 4.5, z: 6, y: ctx.h(4.5, 6) - 0.05, c: '#b4603c' }).cone(1, 0.7, { x: 4.5, z: 6, y: ctx.h(4.5, 6) + 0.65, c: '#d8b070', n: 6 }).box(0.2, 0.24, 0.1, { x: 4.5, z: 6.47, y: ctx.h(4.5, 6), c: '#ffc46a', glow: 1 });
  ctx.mesh(k, {}, { glow: 2.5 });
}

const R = 11.5;

/** Faint hex lattice far below: the glass of the war table. */
function lattice(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const k = ctx.kit('#2f6a9c');
  const s = 11;
  const seen = new Set<string>();
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const cx = i * s * 1.5;
      const cz = (j + (i & 1) * 0.5) * s * Math.sqrt(3);
      if (Math.hypot(cx, cz) > 52) continue;
      for (let e = 0; e < 6; e++) {
        const a = [cx + Math.cos((e * Math.PI) / 3) * s, cz + Math.sin((e * Math.PI) / 3) * s] as const;
        const b = [cx + Math.cos(((e + 1) * Math.PI) / 3) * s, cz + Math.sin(((e + 1) * Math.PI) / 3) * s] as const;
        const key = [Math.round(a[0] + b[0]), Math.round(a[1] + b[1])].join();
        if (seen.has(key)) continue;
        seen.add(key);
        const fade = Math.max(0.15, 1 - Math.hypot(a[0] + b[0], a[1] + b[1]) / 120);
        k.beam([a[0], 0, a[1]], [b[0], 0, b[1]], 0.14, { c: '#3f8ac4', glow: fade * 0.7, ao: 0 });
      }
    }
  ctx.mesh(k, { y: -19 }, { glow: 1.6, noHaze: true });
}

/** Volleys of blaster fire between the fields, red against green. */
function lasers(ctx: WorldCtx): void {
  if (!ctx.near) return;
  const lanes: [P3, P3, string][] = [
    [[-33, 9, -6], [-9, 8, -3], '#5dff7a'],
    [[31, 8, -4], [8, 7, -2], '#ff4a3a'],
    [[-25, 5, 24], [-6, 4, 7], '#ff4a3a'],
    [[25, 5, 24], [9, 4, 8], '#5dff7a'],
    [[-23, 12, -32], [10, 26, -40], '#ff4a3a'],
    [[23, 11, -32], [-6, 30, -40], '#5dff7a'],
    [[14, 30, -35], [33, 9, -5], '#5dff7a'],
    [[2, 9, 5], [-9, 3, 12], '#ff4a3a'],
    [[-14, 3, 9], [-6, 7, 1], '#5dff7a'],
    [[15, 3, 6], [8, 6, -1], '#ff4a3a'],
  ];
  const geo = new Kit('#ffffff').box(0.16, 0.16, 1, { y: -0.08, glow: 1, ao: 0 }).build();
  const per = 4;
  const items = lanes.flatMap((l) => Array.from({ length: per }, () => ({ x: 0, y: -100, z: 0, c: l[2] })));
  const m: InstancedMesh = ctx.instances(geo, items, { glow: 3.2, noHaze: true }, true);
  m.frustumCulled = false;
  const q = new Quaternion();
  const M = new Matrix4();
  const a = new Vector3();
  const b = new Vector3();
  const p = new Vector3();
  const s = new Vector3();
  const Z = new Vector3(0, 0, 1);
  const update = (t: number) => {
    lanes.forEach(([from, to], i) => {
      a.set(...from);
      b.set(...to);
      const len = a.distanceTo(b);
      q.setFromUnitVectors(Z, p.subVectors(b, a).normalize());
      for (let j = 0; j < per; j++) {
        // volleys: each lane fires, then rests
        const u = ((t * 26) / len + i * 0.37 + j * 0.11) % 1.45;
        s.set(1, 1, u < 1 ? 2.6 : 0);
        if (u >= 1) s.set(0, 0, 0);
        p.lerpVectors(a, b, Math.min(1, u));
        p.y += Math.sin(Math.min(1, u) * Math.PI) * 1.5 + (j % 2) * 0.5;
        m.setMatrixAt(i * per + j, M.compose(p, q, s));
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
  update(3.1);
  ctx.tick((t) => update(t + 3.1));
}

function air(ctx: WorldCtx): void {
  const ship = ctx.mesh(flagship(ctx), { x: 9, y: 27, z: -37, ry: -62, rz: 5, s: 1.12 }, { glow: 2.4, gloss: 0.35 });
  ctx.tick((t) => (ship.position.y = 27 + Math.sin(t * 0.25) * 0.5));
  for (const [x, y, z] of [[20.5, 26.2, -43]] as const) ctx.glow({ x, y, z, color: '#6fd8ff', size: 4.5, power: 0.4, pulse: 0.2 });
  const flights: { kind: 'sickle' | 'thorn'; path: P3[]; off: number }[] = [
    { kind: 'sickle', path: [[-30, 16, 10], [-8, 19, 16], [14, 15, 4], [2, 17, -14], [-22, 21, -12]], off: 0.02 },
    { kind: 'thorn', path: [[30, 18, 12], [12, 22, -10], [-16, 24, -20], [-36, 17, 0], [-6, 14, 24], [20, 16, 26]], off: 0.55 },
    { kind: 'sickle', path: [[34, 14, -10], [16, 25, -28], [-12, 22, -18], [6, 15, 8], [28, 12, 14]], off: 0.31 },
  ];
  for (const f of ctx.near ? flights : []) {
    for (let i = 0; i < 3; i++) {
      const g = new Group();
      const m = fighter(ctx, f.kind);
      m.position.set(0, i * 0.25, 0);
      m.scale.setScalar(1.15);
      g.add(m);
      ctx.put(g, true);
      ctx.travel(g, f.path, { speed: 5.5, bank: 0.8, offset: f.off - i * 0.022 + (i === 2 ? 0.006 : 0) });
    }
  }
  // two planets far behind, only up close
  if (!ctx.near) return;
  ctx.planet({ x: -44, y: 27, z: -52, r: 7, colors: ['#3a2a58', '#6a4a7c', '#a87a8c', '#e0b4a0'], bands: 9, air: '#c89ad0', spin: 0.01 });
  ctx.planet({ x: 44, y: 34, z: -44, r: 4, colors: ['#6a5a50', '#8a766a', '#a8948a', '#c4b4a8'], air: '#c8c0d8', spin: 0.02 });
}

const build: SceneBuilder = (ctx) => {
  const at = (name: keyof typeof TILES) => {
    const [x, y, z] = TILES[name];
    return { x, y, z };
  };
  naboo(ctx.block('naboo', at('naboo')));
  endor(ctx.block('endor', at('endor')));
  tatooine(ctx.block('tatooine', at('tatooine')));
  kamino(ctx.block('kamino', at('kamino')));
  geonosis(ctx.block('geonosis', at('geonosis')));
  yavin(ctx.block('yavin', at('yavin')));
  jakku(ctx.block('jakku', at('jakku')));
  hoth(ctx);
  lattice(ctx);
  lasers(ctx);
  air(ctx);
};
export default build;
