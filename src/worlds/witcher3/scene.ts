import type { Mesh } from 'three';
import { boat, longship, sailship, windmill } from '../../engine/models';
import type { Kit } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';

const LIGHT = '#ffb257';
const WOOD = '#57412d';

/** Gnarled bare tree, about `h` high. */
function deadTree(k: Kit, h: number, seed: number, c = '#41362b') {
  const s = Math.sin(seed * 12.9) * 0.5;
  const trunk = [[0, 0, 0], [s * h * 0.12, h * 0.3, 0], [-s * h * 0.08, h * 0.55, s * h * 0.06], [s * h * 0.05, h * 0.78, 0]] as const;
  k.tube(trunk, (t) => h * (0.075 - 0.05 * t), { c, n: 6 });
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + seed;
    const from = trunk[1 + (i % 3)]!;
    const l = h * (0.22 + 0.06 * (i % 3));
    const mid = [from[0] + Math.sin(a) * l * 0.6, from[1] + l * 0.55, from[2] + Math.cos(a) * l * 0.6] as const;
    k.tube([from, mid, [mid[0] + Math.sin(a + 0.7) * l * 0.5, mid[1] + l * 0.15, mid[2] + Math.cos(a + 0.7) * l * 0.5]], (t) => h * (0.028 - 0.022 * t), { c, n: 4 });
  }
}

/** Keeps the steep medieval look the same for every keep. */
function turret(k: Kit, x: number, z: number, r: number, h: number, c: string, roof: string, y = 0) {
  k.tower(r, h, { x, y, z, c, n: 10, roof: r * 2.6, roofC: roof });
  k.windows(r * 0.7, h * 0.5, 1, 3, { x, y: y + h * 0.3, z: z + r * 1.02, c: LIGHT, size: r * 0.28 });
}

function novigrad(ctx: WorldCtx) {
  const cx = -10;
  const cz = -30;
  const y = ctx.h(cx, cz) - 0.08;
  // city wall with gate towers
  const w = ctx.kit('#948874');
  const ring: [number, number][] = [[-7.6, 3.6], [-8.2, -2], [-5.4, -6.4], [1, -7.6], [6.4, -5], [8, 0.4], [6.4, 5], [1.6, 6.6], [-3.6, 6.2]];
  w.wall(ring, 0.85, 0.34, { closed: true });
  ring.forEach(([x, z], i) => w.tower(0.42, 1.5 + (i % 3) * 0.3, { x, z, c: '#8b806d', n: 9, roof: 0.9, roofC: i % 2 ? '#7a3b2a' : '#4b4f55' }));
  // harbour quay towards the river
  w.box(8, 0.35, 0.8, { x: -1.5, z: 7.5, c: '#7d735f' });
  for (let i = 0; i < 4; i++) w.box(0.3, 0.14, 1.9, { x: -4.5 + i * 2.2, z: 8.4, y: 0.05, c: WOOD });
  ctx.mesh(w, { x: cx, y, z: cz }, { glow: 3 });
  // Temple Isle: terraces, octagonal sanctuary, the Eternal Fire on top of a tall shaft
  const t = ctx.kit('#cbb891');
  t.cyl(3.5, 3.8, 0.55, { c: '#8f826a', n: 8, smooth: false });
  t.cyl(2.7, 2.95, 0.55, { c: '#a8997b', n: 8, smooth: false, y: 0.55 });
  for (const [a, b] of [[-2.3, -1], [2.3, -1], [-2, 1.6], [2, 1.6]] as const) {
    t.tower(0.34, 3.1, { x: a, z: b, y: 0.5, c: '#d0bc92', n: 8 }).spire(0.48, 1.3, 8, { x: a, z: b, y: 3.6, c: '#9c4a2c' }).box(0.16, 0.24, 0.16, { x: a, z: b, y: 4.9, c: '#ffb22e', glow: 2 });
  }
  t.at({ y: 1.1 }, () => {
    t.cyl(1.55, 1.75, 1.9, { n: 8, smooth: false, c: '#cdb98f' });
    t.ring(8, 1.72, (q, i) => {
      q.box(0.3, 2.1, 0.5, { c: '#b7a47c', top: 0.6 }).spire(0.2, 0.7, 4, { y: 2.1, c: '#a8702c', ry: 45 });
      if (i % 2 === 0) q.windows(0.3, 1.1, 1, 1, { y: 0.35, x: 0.55, z: -0.03, c: '#ffcf6a', size: 0.3 });
    });
    t.cone(1.75, 1.2, { y: 1.9, n: 8, smooth: false, c: '#9c4a2c' });
    t.cyl(0.72, 0.95, 4.2, { n: 8, smooth: false, c: '#d8c59a', y: 2.2 });
    t.windows(0.3, 2.6, 1, 3, { y: 3, z: 0.93, c: '#ffcf6a', size: 0.24 });
    t.cyl(1.15, 0.75, 0.35, { n: 8, smooth: false, c: '#a8997b', y: 6.4 });
    t.ring(8, 0.98, (q) => q.box(0.16, 0.95, 0.16, { y: 6.75, c: '#d8c59a' }));
    // open fire bowl instead of a roof: the flame itself is the top of the city
    t.cyl(1.35, 0.6, 0.6, { y: 7.7, c: '#8a6a34', n: 8, smooth: false });
    t.cone(0.85, 2.1, { y: 8.2, c: '#ff8a1e', glow: 2.4, n: 7 }).cone(0.45, 1.5, { x: 0.45, y: 8.2, c: '#ffc44a', glow: 2.6, n: 6, rz: -12 }).cone(0.4, 1.2, { x: -0.45, y: 8.2, c: '#ffb02e', glow: 2.6, n: 6, rz: 14 });
    t.ring(8, 1.3, (q) => q.spire(0.12, 0.6, 4, { y: 8.2, c: '#c29a42' }));
  });
  ctx.mesh(t, { x: cx + 1.6, y, z: cz - 1.4, s: 1.45 }, { glow: 3.4, gloss: 0.1 });
  ctx.glow({ x: cx + 1.6, y: y + 12, z: cz - 1.4, color: '#ff9a2e', size: 9.5, power: 0.85, pulse: 0.12 });
  // market hall and a few tall merchant houses
  const m = ctx.kit('#c3ab84');
  m.box(2.4, 0.9, 1.1).roof(2.6, 0.9, 1.4, { c: '#7a3b2a', y: 0.9 }).windows(2.1, 0.5, 6, 1, { y: 0.2, z: 0.56, c: LIGHT });
  turret(m, -1.5, 0, 0.36, 2.4, '#b7a27e', '#7a3b2a');
  ctx.mesh(m, { x: cx - 4.2, y, z: cz + 1.5, ry: 14 }, { glow: 3 });
  ctx.town({ x: cx, z: cz, r: 6.6, n: 190, style: 'medieval', size: 0.66, lights: LIGHT, area: (x, z) => (Math.hypot(x - cx - 1.6, z - cz + 1.4) > 4 && Math.hypot(x - cx + 4.2, z - cz - 1.5) > 1.8 && Math.hypot((x - cx) / 1.05, z - cz + 0.5) < 6.4 ? 1 : 0) });
  ctx.town({ x: 1, z: -33, r: 2.6, n: 18, style: 'medieval', size: 0.55, lights: LIGHT });
  ctx.plume({ x: cx + 1.6, y: y + 14.5, z: cz - 1.4, color: '#ff9a3a', hot: '#ffe09a', n: 14, height: 3.5, spread: 0.5, size: [1.2, 0.3], life: 1.6, alpha: 0.8, add: true, glow: 2, drift: [0.8, 0] });
  if (ctx.near) {
    for (const [x, z] of [[-13, -26], [-7, -33], [-5, -28]] as const) ctx.plume({ x, z, ground: true, y: 1.2, color: '#8d8780', n: 10, height: 3.5, size: [0.3, 1.1], alpha: 0.35, drift: [1.2, 0.2] });
    ctx.mesh(sailship({ s: 3.2, sail: '#d8ccae', stripe: '#8e3426' }), { x: -20.5, z: -23.2, y: 0.08, ry: 100 });
    ctx.mesh(boat({ s: 1.2, sail: '#c9b98f' }), { x: -12, z: -20.8, y: 0.14, ry: 70 });
    const s = ctx.mesh(sailship({ s: 2.8, masts: 2, sail: '#cfc3a6' }), {});
    ctx.travel(s, [[-33, 0.02, -38], [-30, 0.02, -26], [-34, 0.02, -16], [-40, 0.02, -28]], { speed: 0.5, bob: 0.04 });
  }
}

function oxenfurt(ctx: WorldCtx) {
  const y = ctx.h(7, -15) - 0.05;
  const k = ctx.kit('#bda98a');
  k.wall([[-2, -1.5], [1.4, -1.9], [2.4, 0.2], [1.2, 1.8], [-1.6, 1.6]], 0.5, 0.18, { closed: true, c: '#8f8370' });
  // academy: long hall and a domed library tower
  k.box(1.6, 0.9, 0.7, { z: -0.6 }).roof(1.75, 0.7, 0.9, { c: '#8c4430', y: 0.9, z: -0.6 }).windows(1.4, 0.55, 5, 2, { y: 0.15, z: -0.24, c: LIGHT });
  k.cyl(0.5, 0.56, 2.1, { x: 1.1, z: -0.5, n: 10 }).cyl(0.62, 0.62, 0.14, { x: 1.1, z: -0.5, y: 2.1, c: '#8f8370' }).ball(0.54, { x: 1.1, z: -0.5, y: 2.24, half: true, c: '#4f6b66', squash: 1.15 }).spire(0.06, 0.55, 6, { x: 1.1, z: -0.5, y: 2.8, c: '#caa24c' });
  k.windows(0.6, 1.4, 2, 3, { x: 1.1, z: 0.07, y: 0.4, c: LIGHT, size: 0.11 });
  ctx.mesh(k, { x: 7, y, z: -15 }, { glow: 3 });
  // houses inside the wall, placed by hand so the island is never left empty
  const h = ctx.kit('#cbb896');
  const roofs = ['#8a4630', '#9a5237', '#74402f'];
  [[-1.3, 0.3], [-0.7, 0.9], [0.1, 0.5], [0.8, 0.9], [1.5, 0.3], [-0.2, 1.25], [-1.35, -0.55], [-0.6, 0.1], [0.55, 0.05], [1.85, -0.25], [-1.6, -1.05]].forEach(([x, z], i) => {
    h.at({ x, z, ry: (i % 3) * 40 - 40 }, () => h.box(0.46, 0.4 + (i % 3) * 0.12, 0.36).roof(0.54, 0.34, 0.46, { c: roofs[i % 3], y: 0.4 + (i % 3) * 0.12 }).windows(0.34, 0.16, 2, 1, { y: 0.1, z: 0.19, c: LIGHT }));
  });
  ctx.mesh(h, { x: 7, y, z: -15 }, { glow: 3 });
  for (const [x, z, ry, len] of [[7.4, -19.4, 92, 4.6], [6.6, -10.2, 85, 4.6], [-6, -20, 80, 5.4]] as const) stoneBridge(ctx, x, z, ry, len);
}

/** Simple arched crossing, built along x and turned by ry. */
function stoneBridge(ctx: WorldCtx, x: number, z: number, ry: number, len: number) {
  const k = ctx.kit('#8b8270');
  const n = Math.round(len / 1.1);
  for (let i = 0; i <= n; i++) k.box(0.22, 0.7, 0.62, { x: -len / 2 + (len * i) / n, y: -0.15 });
  for (let i = 0; i < n; i++) k.hoop(len / n / 2 - 0.06, 0.09, { x: -len / 2 + (len * (i + 0.5)) / n, y: 0.02, arc: 180, c: '#9a907c' });
  k.box(len + 0.4, 0.16, 0.7, { y: 0.52 }).box(len + 0.4, 0.14, 0.08, { y: 0.66, z: 0.32 }).box(len + 0.4, 0.14, 0.08, { y: 0.66, z: -0.32 });
  ctx.mesh(k, { x, z, ry, y: 0.1 });
}

function crowsPerch(ctx: WorldCtx) {
  const y = ctx.h(12, 4) - 0.08;
  const k = ctx.kit(WOOD);
  const ring = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    return [Math.sin(a) * 2.6, Math.cos(a) * 2.05] as const;
  });
  ring.forEach(([x, z], i) => {
    if (i !== 22 && i !== 23) for (let j = 0; j < 2; j++) k.cyl(0.02, 0.13, 0.85 + ((i + j) % 3) * 0.08, { x: x + (j * (ring[(i + 1) % 30]![0] - x)) / 2, z: z + (j * (ring[(i + 1) % 30]![1] - z)) / 2, n: 5, c: '#6a4e33' });
  });
  for (const [x, z] of [[-1.9, -1.4], [2, -1.2], [-2.3, 0.9], [1.7, 1.5]] as const) {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.beam([x + a * 0.3, 0, z + b * 0.3], [x + a * 0.22, 1.5, z + b * 0.22], 0.07);
    k.box(0.66, 0.34, 0.66, { x, z, y: 1.45, c: '#735738' }).spire(0.58, 0.55, 4, { x, z, y: 1.79, c: '#4a3a26', ry: 45 });
    k.box(0.12, 0.14, 0.7, { x, z, y: 1.55, c: LIGHT, glow: 1 });
  }
  // the baron's hall
  k.box(1.9, 0.75, 0.95, { z: -0.35, y: 0.2, c: '#80603e' }).roof(2.15, 0.95, 1.3, { z: -0.35, y: 0.95, c: '#6a552e' }).windows(1.6, 0.35, 5, 1, { y: 0.4, z: 0.14, c: LIGHT });
  k.box(0.7, 1.5, 0.7, { x: -0.7, z: -0.55, c: '#6e5134' }).roof(0.9, 0.7, 0.9, { x: -0.7, z: -0.55, y: 1.5, c: '#564526' });
  k.box(0.9, 0.5, 0.6, { x: 0.9, z: 0.8, c: '#73563a' }).roof(1.05, 0.55, 0.85, { x: 0.9, z: 0.8, y: 0.5, c: '#6a552e' });
  // red banner above the gate
  k.cyl(0.03, 0.03, 2.3, { x: -2.6, z: 0.1, n: 5 }).box(0.06, 0.6, 0.55, { x: -2.6, z: 0.4, y: 1.6, c: '#8d2f22' });
  ctx.mesh(k, { x: 12, y, z: 4.2, s: 1.12 }, { glow: 3 });
  stoneBridge(ctx, 8, 4, 0, 3.6);
  ctx.town({ x: 3.6, z: 2.4, r: 1.6, n: 8, style: 'norse', size: 0.48, lights: LIGHT });
  if (ctx.near) ctx.fire({ x: 12.6, z: 5, size: 0.3 });
}

function bog(ctx: WorldCtx) {
  // the hanging tree, dressed with ropes, charms and red rags
  const g = ctx.kit('#382e26');
  g.tube([[0, -0.2, 0], [0.25, 1.4, 0.1], [-0.15, 2.7, 0], [0.2, 3.9, -0.1], [0, 4.6, 0]], (t) => 0.7 - 0.5 * t, { n: 9 });
  for (let i = 0; i < 6; i++) g.tube([[0, 0.5, 0], [Math.sin(i * 1.1) * 0.7, 0.12, Math.cos(i * 1.1) * 0.7], [Math.sin(i * 1.1) * 1.5, -0.15, Math.cos(i * 1.1) * 1.5]], (t) => 0.22 - 0.18 * t, { n: 5 });
  const limbs: [number, number, number][][] = [
    [[0, 2.4, 0], [-1.3, 3.1, 0.2], [-2.6, 3.2, 0.5], [-3.2, 3.9, 0.5]],
    [[0, 2.9, 0], [1.2, 3.8, 0.1], [2.4, 3.9, -0.2], [3.0, 4.7, -0.2]],
    [[0, 3.8, 0], [-0.7, 4.7, -0.5], [-1.8, 5.2, -0.6], [-2.0, 6.0, -0.8]],
    [[0, 4.2, 0], [0.7, 5.2, 0.4], [1.4, 5.5, 0.7], [1.3, 6.3, 0.9]],
    [[0, 4.4, 0], [-0.1, 5.5, 0], [0.2, 6.4, -0.3], [-0.2, 7.0, -0.4]],
  ];
  limbs.forEach((l, i) => {
    g.tube(l, (t) => 0.24 - 0.2 * t, { n: 6 });
    for (let j = 1; j < 3; j++) {
      const p = l[j]!;
      const len = 0.6 + ((i + j) % 3) * 0.3;
      g.beam(p, [p[0], p[1] - len, p[2] + 0.05], 0.03, { c: '#8a7650' });
      if ((i + j) % 2) g.box(0.2, 0.42, 0.05, { x: p[0], y: p[1] - len - 0.38, z: p[2] + 0.05, c: '#8c2f24', top: 0.6 });
      else g.hoop(0.14, 0.028, { x: p[0], y: p[1] - len - 0.28, z: p[2] + 0.05, c: '#cdbd96' });
      g.tube([p, [p[0] + 0.45, p[1] + 0.25, p[2] + 0.3], [p[0] + 0.6, p[1] + 0.7, p[2] + 0.4]], 0.035, { n: 4 });
    }
  });
  ctx.mesh(g, { x: 4.5, y: ctx.h(4.5, 23) - 0.15, z: 23, s: 1.45, ry: -12 });
  // candles between the roots
  const c = ctx.kit('#e6d3a0');
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72;
    c.cyl(0.04, 0.04, 0.14, { x: Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, n: 5 }).box(0.05, 0.08, 0.05, { x: Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, y: 0.14, c: LIGHT, glow: 2 });
  }
  ctx.mesh(c, { x: 4.5, z: 23, ground: true }, { glow: 4, flicker: 0.4 });
  ctx.glow({ x: 4.5, z: 23.8, y: 0.5, ground: true, color: '#ff9d40', size: 3.5, power: 0.45, pulse: 0.25 });
  // crooked hut on stilts
  const h = ctx.kit('#5a4a37');
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) h.beam([a * 0.75, -0.2, b * 0.55], [a * 0.6, 0.8, b * 0.45], 0.12);
  h.box(1.6, 0.8, 1.15, { y: 0.75, c: '#665138', rz: 3 }).roof(2.1, 1.15, 1.7, { y: 1.5, c: '#57502c', rz: -4 }).windows(1.0, 0.3, 2, 1, { y: 1, z: 0.6, c: '#ffc25a' });
  h.box(0.2, 0.9, 0.2, { x: 0.5, y: 1.9, c: '#3e342a', rz: -9 });
  ctx.mesh(h, { x: -6, z: 23.4, ry: 26, ground: true }, { glow: 3.5 });
  ctx.plume({ x: -5.6, z: 23.2, y: 3.3, ground: true, color: '#77736a', n: 12, height: 3, size: [0.25, 1], alpha: 0.4, drift: [1, 0.3] });
  if (ctx.near) {
    const dk = [0, 1, 2].map((s) => {
      const k = ctx.kit();
      deadTree(k, 1, s * 3 + 1);
      return k;
    });
    dk.forEach((k, v) => {
      const items = [];
      for (let i = 0; items.length < 30 && i < 600; i++) {
        const x = -16 + ((i * 7.31 + v * 3.7) % 30);
        const z = 12 + ((i * 4.77 + v * 8.1) % 18);
        if (ctx.dry(x, z) && ctx.mask('bog', x, z) > 0.3 && Math.hypot(x - 4.5, z - 23) > 3.4) items.push({ x, z, ry: i * 47, s: 0.8 + (i % 5) * 0.22 });
      }
      ctx.instances(k, items);
    });
    for (const [x, z] of [[-3, 21], [-10, 18], [0, 27], [9, 20]] as const) ctx.glow({ x, z, y: 0.5, ground: true, color: '#8fe0b0', size: 1.2, power: 0.55, pulse: 0.5 });
    for (const [x, z] of [[-8, 20], [2, 17], [-13, 25]] as const) ctx.plume({ x, z, ground: true, color: '#b9b79c', n: 10, height: 0.7, size: [1.2, 3], alpha: 0.16, drift: [1, 0] });
  }
}

/** A nameless traveller on a brown horse, hood up. */
function traveller(ctx: WorldCtx) {
  if (!ctx.near) return;
  const k = ctx.kit('#6a4a30');
  k.box(0.22, 0.24, 0.6, { y: 0.34 });
  for (const [x, z] of [[-0.08, 0.23], [0.08, 0.23], [-0.08, -0.23], [0.08, -0.23]] as const) k.beam([x, 0.4, z], [x, 0, z + 0.03], 0.065, { c: '#4c3422' });
  k.beam([0, 0.52, 0.24], [0, 0.78, 0.4], 0.13).box(0.11, 0.11, 0.24, { y: 0.72, z: 0.47, rx: 18 }).beam([0, 0.55, -0.3], [0, 0.26, -0.44], 0.07, { c: '#2c1f16' });
  k.box(0.2, 0.3, 0.16, { y: 0.56, c: '#38503f', top: 0.75 }).box(0.3, 0.3, 0.06, { y: 0.52, z: -0.12, rx: 22, c: '#2f4537' }).ball(0.085, { y: 0.85, c: '#38503f' });
  const o = ctx.mesh(k, { s: 1.5 });
  ctx.travel(o, [[1.5, 0, 31], [3, 0, 27.5], [2, 0, 19], [-1, 0, 12], [-3, 0, 4], [-1, 0, 12], [2.6, 0, 20], [3.4, 0, 27]], { speed: 0.6, ground: true });
}

function velenLife(ctx: WorldCtx) {
  // two army camps in matching but opposed colours
  for (const [x, z, c, flag] of [[18, 15, '#3a3936', '#1f1f1f'], [-15, -10, '#c9bb9a', '#8e2a20']] as const) {
    const k = ctx.kit(c);
    for (let i = 0; i < 9; i++) {
      const px = (i % 3) * 1.1 - 1.1 + ((i * 7) % 3) * 0.12;
      const pz = Math.floor(i / 3) * 1.0 - 1;
      k.spire(0.42, 0.55, 6, { x: px, z: pz });
    }
    for (const s of [-1.8, 1.8]) k.cyl(0.03, 0.03, 1.6, { x: s, c: WOOD, n: 5 }).box(0.5, 0.36, 0.03, { x: s + 0.26, y: 1.2, c: flag });
    ctx.mesh(k, { x, z, ground: true, ry: x });
    if (ctx.near) ctx.fire({ x: x + 0.5, z: z + 0.5, size: 0.35 });
  }
  ctx.town({ x: -3, z: 3, r: 1.8, n: 11, style: 'norse', size: 0.55, lights: LIGHT });
  ctx.town({ x: -15, z: 3, r: 1.4, n: 7, style: 'norse', size: 0.52, lights: LIGHT });
  ctx.town({ x: 18, z: -26, r: 1.6, n: 9, style: 'medieval', size: 0.5, lights: LIGHT });
  // a burnt hamlet
  const r = ctx.kit('#2c2622');
  for (let i = 0; i < 6; i++) r.box(0.6, 0.2 + (i % 3) * 0.14, 0.45, { x: (i % 3) * 0.9, z: Math.floor(i / 3) * 0.9, ry: i * 23 }).beam([(i % 3) * 0.9, 0, Math.floor(i / 3) * 0.9], [(i % 3) * 0.9 + 0.2, 0.8, Math.floor(i / 3) * 0.9], 0.07);
  ctx.mesh(r, { x: 15, z: 19.5, ground: true });
  ctx.plume({ x: 16, z: 20, ground: true, color: '#46413c', n: 18, height: 5, size: [0.4, 1.8], drift: [2.5, 0.6], alpha: 0.5 });
  if (!ctx.near) return;
  for (const [x, z] of [[-14, -4], [16, -27]] as const) {
    const m = windmill(ctx.air, { h: 2.6, c: '#8d7c60', roof: '#5a4630' });
    m.object.position.set(x, ctx.h(x, z) - 0.05, z);
    m.object.rotation.y = 0.35;
    ctx.put(m.object, true);
    ctx.tick(m.tick);
  }
}

function skellige(c: WorldCtx) {
  // Kaer Trolde: keep on the rock needle, bridge across to the neighbouring cliff
  const y = c.h(-5.5, -8.5) - 0.3;
  const k = c.kit('#8a8880');
  k.wall([[-2.6, -1.8], [0.4, -2.9], [2.6, -0.6], [1, 2], [-2, 1.7]], 1.4, 0.5, { closed: true });
  k.box(2.6, 2.4, 2, { x: -0.4, z: -0.6, c: '#908d84' }).roof(2.9, 1.7, 2.5, { x: -0.4, z: -0.6, y: 2.4, c: '#3f5052' }).windows(2.2, 1.4, 4, 2, { x: -0.4, y: 0.5, z: 0.42, c: LIGHT, size: 0.26 });
  turret(k, 1.5, -0.9, 0.75, 4.6, '#96938a', '#35474b');
  turret(k, -2.2, -1.2, 0.55, 3.4, '#908d84', '#35474b');
  turret(k, 0.5, 1.4, 0.45, 2.4, '#908d84', '#35474b');
  c.mesh(k, { x: -5.5, y, z: -8.5, s: 1.6 }, { glow: 3.5 });
  const b = c.kit('#7d7a72');
  b.box(5.6, 0.5, 1.1);
  for (const x of [-1.6, 0, 1.6]) b.box(0.5, 7, 0.8, { x, y: -7, top: 0.8 });
  for (const x of [-2.4, -0.8, 0.8, 2.4]) b.hoop(0.65, 0.2, { x, y: -0.8, arc: 180 });
  b.box(5.6, 0.3, 0.16, { y: 0.5, z: 0.48 }).box(5.6, 0.3, 0.16, { y: 0.5, z: -0.48 });
  c.mesh(b, { x: -10.6, y: y + 0.2, z: -10.4, ry: -18 });
  c.town({ x: 3, z: -13, r: 4, n: 18, style: 'norse', size: 1.6, lights: LIGHT, maxSlope: 1.6 });
  c.town({ x: -22, z: -11, r: 4, n: 12, style: 'norse', size: 1.6, lights: LIGHT, maxSlope: 1.6 });
  c.plant('snowpine', { mask: 'pine', n: 350, size: [1.2, 2.2], minH: 7 });
  c.plant('pine', { mask: 'pine', n: 1500, size: [1.4, 2.8], maxH: 8 });
  c.plant('boulder', { n: 120, size: [0.4, 1.2], maxH: 3 });
  if (c.near) {
    const routes: [number, number, number][][] = [
      [[-3, 0.1, -30], [14, 0.1, -36], [20, 0.1, -46], [0, 0.1, -48], [-16, 0.1, -34]],
      [[36, 0.1, -8], [42, 0.1, 6], [32, 0.1, 30], [8, 0.1, 40], [30, 0.1, 40], [46, 0.1, 12]],
      [[-40, 0.1, 20], [-24, 0.1, 40], [-44, 0.1, 46], [-48, 0.1, 30]],
    ];
    routes.forEach((r, i) => c.travel(c.mesh(longship({ s: 4.6, stripe: ['#8e3426', '#2f5560', '#7a6a2c'][i] }), {}), r, { speed: 1.2, bob: 0.1 }));
    c.mesh(longship({ s: 3.8 }), { x: 4, y: 0.1, z: -19, ry: 200 });
    c.birds({ x: -6, y: 24, z: -8, n: 9, r: 9, size: 0.8, color: '#e8e6e0' });
  }
}

function toussaint(c: WorldCtx) {
  // Beauclair: pale palace with slender turrets over colourful roofs
  const y = c.h(0, -4) - 0.2;
  const k = c.kit('#e2d6bd');
  k.cyl(5.2, 6, 1.6, { c: '#bfae8e', n: 10, smooth: false });
  k.at({ y: 1.6 }, () => {
    k.box(5.4, 2.8, 3).roof(5.8, 1.9, 3.5, { c: '#a8503a', y: 2.8 }).windows(4.8, 2, 7, 2, { y: 0.4, z: 1.52, c: LIGHT, size: 0.34 });
    k.box(2.4, 5.2, 2.2, { z: -0.6 }).spire(2, 3.2, 8, { z: -0.6, y: 5.2, c: '#3d7a78' }).windows(1.8, 1.4, 3, 1, { y: 3.4, z: 0.52, c: LIGHT, size: 0.34 });
    const spots: [number, number, number, number, string][] = [[-3, 1.5, 0.55, 5, '#3d7a78'], [3, 1.5, 0.55, 5.6, '#3d7a78'], [-3.2, -1.4, 0.65, 7, '#a8503a'], [3.3, -1.3, 0.5, 6.2, '#c69a3e'], [-1.2, -1.9, 0.4, 9.2, '#c69a3e'], [1.4, -1.8, 0.48, 8, '#3d7a78'], [0, 2.4, 0.34, 3.6, '#c69a3e']];
    for (const [x, z, r, h, roof] of spots) {
      turret(k, x, z, r, h, '#e8dcc2', roof);
      k.cyl(0.04, 0.04, 1.1, { x, z, y: h + r * 2.5, c: '#6b5a40', n: 4 }).box(0.6, 0.3, 0.05, { x: x + 0.3, z, y: h + r * 2.5 + 0.75, c: '#b23a4a' });
    }
  });
  c.mesh(k, { x: 0, y, z: -5, s: 1.12 }, { glow: 3 });
  c.town({ x: 0, z: -4, r: 11, n: 90, style: 'italian', size: 1.5, tint: ['#ffffff', '#ffd2c4', '#cfe3f0', '#fff0b8'], lights: LIGHT, maxSlope: 2, area: (x, z) => (Math.hypot(x, z + 5) > 6.6 ? 1 : 0) });
  // Corvo Bianco: the white vineyard house
  const h = c.kit('#eee6d2');
  h.box(4, 1.7, 2.2).roof(4.4, 1.1, 2.7, { c: '#a85a38', y: 1.7, hip: 0.3 }).box(2, 1.4, 1.8, { x: 2.6, z: 1.4 }).roof(2.3, 0.8, 2.2, { x: 2.6, z: 1.4, y: 1.4, c: '#98502f', hip: 0.3 });
  h.windows(3.4, 0.7, 5, 1, { y: 0.5, z: 1.12, c: LIGHT, size: 0.32 }).box(0.5, 1, 0.5, { x: -1.2, y: 2, c: '#d8ccb4' });
  h.wall([[-4, -2.4], [4.8, -2.4], [4.8, 4], [-4, 4]], 0.6, 0.3, { c: '#b9a888', merlon: 0 });
  c.mesh(h, { x: -21, z: 18, ry: 14, ground: true, y: -0.1 }, { glow: 3 });
  const cy = c.kit('#33481f');
  cy.cyl(0.08, 0.1, 0.3, { c: WOOD, n: 5 }).lathe([[0.2, 0.2], [0.42, 0.9], [0.3, 2.1], [0.02, 3.2]], { n: 7 });
  c.instances(cy, [[-26, 16], [-26, 19], [-25.5, 22], [-18, 23], [-15.5, 22.5], [-21, 24], [-24, 13], [-12, 15], [-9, 16], [-6, 17], [6, 12], [9, 13]].map(([x, z]) => ({ x: x!, z: z!, s: 1.1 })));
  c.plant('broad', { mask: 'grove', n: 700, size: [1.2, 2.4], tint: ['#ffffff', '#e8d890', '#d8b870'] });
  c.plant('bush', { mask: 'vine', n: 1300, size: [0.5, 0.8], tint: ['#cfe08a', '#b8c060'] });
  c.fall([[-22, 16, -28], [-21, 13, -25.5], [-20, 9, -24], [-19, 6, -22]], { w: 1.6 });
}

function kaerMorhen(c: WorldCtx) {
  const y = c.h(5, -12) - 0.3;
  const k = c.kit('#8f877a');
  k.wall([[-7, -5], [-2, -7.4], [6, -6], [7.4, 0], [4, 5.4], [-4, 5]], 2, 0.8, { closed: true, c: '#7d766a' });
  k.box(5, 3.6, 3.6, { z: -2.4 }).roof(5.5, 2.4, 4.3, { z: -2.4, y: 3.6, c: '#5c3c30' }).windows(4.2, 2, 5, 2, { y: 0.8, z: -0.56, c: LIGHT, size: 0.42 });
  turret(k, -3.6, -3, 1.3, 7.4, '#968d7e', '#4f362c');
  // the broken tower and the breach
  k.cyl(1.1, 1.3, 4.6, { x: 4, z: -2.4, n: 9, smooth: false, c: '#8a8274' });
  for (const [a, h] of [[0, 1.6], [70, 0.9], [150, 2.2], [250, 0.6]] as const) k.box(0.7, h, 0.5, { x: 4 + Math.sin(a * 0.01745) * 0.8, z: -2.4 + Math.cos(a * 0.01745) * 0.8, y: 4.4, ry: a, c: '#8a8274' });
  turret(k, -6.6, 1.2, 0.8, 3.4, '#8a8274', '#4f362c');
  k.box(0.9, 1.3, 0.9, { x: 7, z: 1.6, c: '#80796c', rz: 8 });
  for (let i = 0; i < 9; i++) k.rock(0.5 + (i % 3) * 0.2, { x: 5 + (i % 3) * 1.1, z: 3 + Math.floor(i / 3) * 0.8, c: '#7a746a', seed: i });
  c.mesh(k, { x: 5, y, z: -12, s: 1.55 }, { glow: 3.5 });
  c.plume({ x: 3, y: y + 11, z: -14, color: '#8d8880', n: 12, height: 6, size: [0.6, 2.4], alpha: 0.35, drift: [2, 0.5] });
  c.plant('pine', { mask: 'pine', n: 1900, size: [1.6, 3.2], maxH: 11 });
  c.plant('snowpine', { mask: 'pine', n: 400, size: [1.4, 2.6], minH: 10 });
  c.plant('boulder', { n: 150, size: [0.5, 1.6] });
  if (c.near) c.birds({ x: 0, y: 24, z: -10, n: 7, r: 12, size: 0.9, color: '#2e2c2a' });
}

function whiteOrchard(c: WorldCtx) {
  const inn = c.kit('#d3c09a');
  inn.box(4.4, 2, 2.6).roof(4.9, 2, 3.3, { c: '#86703a', y: 2 }).windows(3.8, 0.9, 5, 1, { y: 0.6, z: 1.32, c: LIGHT, size: 0.42 });
  inn.box(2, 1.6, 2, { x: 2.6, z: 1.4 }).roof(2.4, 1.3, 2.4, { x: 2.6, z: 1.4, y: 1.6, c: '#7a6634', ry: 90 }).box(0.6, 1.3, 0.6, { x: -1.2, y: 3, c: '#7a5a48' });
  c.mesh(inn, { x: -2, z: 3, ry: 8, ground: true, y: -0.1 }, { glow: 3 });
  c.town({ x: 0, z: 8, r: 8, n: 22, style: 'medieval', size: 2, lights: LIGHT, area: (x, z) => (Math.hypot(x + 2, z - 3) > 4.5 ? 1 : 0) });
  // orchards in blossom, planted in rows
  const tree = c.kit('#e9e2cc');
  tree.cyl(0.14, 0.2, 0.8, { c: WOOD, n: 5 }).crown(0.8, { y: 0.55, c: '#6f7c3c', tip: '#a9a862', seed: 3, lumps: 0.55 });
  for (let i = 0; i < 9; i++) tree.ball(0.13, { x: Math.sin(i * 2.4) * 0.68, z: Math.cos(i * 2.4) * 0.68, y: 0.95 + (i % 4) * 0.22, c: '#f0e2d6', n: 6 });
  const items = [];
  for (const [ox, oz] of [[-19, -8], [2, -17], [-17, 17]] as const)
    for (let i = 0; i < 30; i++) {
      const x = ox + (i % 6) * 2.5 - 6;
      const z = oz + Math.floor(i / 6) * 2.5 - 5;
      if (c.dry(x, z)) items.push({ x, z, ry: i * 61, s: 0.95 + (i % 4) * 0.08 });
    }
  c.instances(tree, items, { leaf: 1 });
  c.plant('broad', { mask: 'wood', n: 1100, size: [1.6, 3.2] });
  if (c.near) {
    const m = windmill(c.air, { h: 7, c: '#a8987a', roof: '#6b4a30' });
    m.object.position.set(-14, c.h(-14, 2) - 0.1, 2);
    m.object.rotation.y = 0.5;
    c.put(m.object, true);
    c.tick(m.tick);
  }
}

const build: SceneBuilder = (ctx) => {
  novigrad(ctx);
  oxenfurt(ctx);
  crowsPerch(ctx);
  bog(ctx);
  velenLife(ctx);
  traveller(ctx);

  skellige(ctx.block('skellige', { x: -43, y: -0.1, z: -7, s: 0.38 }));
  toussaint(ctx.block('toussaint', { x: 37, y: 0.6, z: 31, s: 0.36 }));
  kaerMorhen(ctx.block('kaermorhen', { x: 40, y: 2.4, z: -31, s: 0.34 }));
  whiteOrchard(ctx.block('whiteorchard', { x: 42, y: 1.4, z: 0, s: 0.26 }));

  ctx.plant('pine', { mask: 'wood', n: 2600, size: [0.5, 1.15], tint: ['#ffffff', '#d8d8a8'] });
  ctx.plant('broad', { mask: 'wood', n: 1700, size: [0.5, 1.0], tint: ['#d0c880', '#e8b868', '#a8b068'], seed: 2 });
  ctx.plant('golden', { mask: 'autumn', n: 1100, size: [0.45, 0.95], tint: ['#d8a860', '#c88850', '#e0c070'] });
  ctx.plant('reed', { n: 900, size: [0.4, 0.75], area: (x, z) => (ctx.mask('bog', x, z) > 0.1 ? 1 : 0) });
  ctx.plant('bush', { n: 900, size: [0.2, 0.45], tint: ['#c0b070', '#a0a060'] });
  ctx.plant('boulder', { n: 200, size: [0.15, 0.4] });
  ctx.birds({ x: 4, y: 8, z: 22, n: 10, r: 5, color: '#1d1a18' });
  ctx.birds({ x: -14, y: 11, z: -30, n: 7, color: '#e4e2da' });
  ctx.clouds({ y: 20, n: 6, reach: 78, alpha: 0.28, size: 0.8, color: '#f2d9c2' });

  // winter night: snow and pale lights fade in with the second mood (its sunlight is blue)
  const snow = ctx.weather({ kind: 'snow', amount: 1.5, reach: 62, height: 26 });
  const pale: Mesh[] = [ctx.glow({ x: -20, y: 17, z: -38, color: '#9ff2e0', size: 16, power: 0.45, pulse: 0.3 }), ctx.glow({ x: 14, y: 19, z: -42, color: '#8fd8ff', size: 13, power: 0.4, pulse: 0.4 })];
  ctx.tick(() => {
    const s = ctx.air.uSunColor.value;
    const winter = s.b > s.r;
    if (snow) snow.visible = winter;
    for (const p of pale) p.visible = winter;
  });
};
export default build;
