import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { glassGlider, rammer, ringBearer } from './machines';

const SAND = '#c8ab84';
const STONE = '#a98a66';
const ROOF = '#a8382a';
const ROOF2 = '#c25a30';
const GOLD = '#d9a743';
const WOOD = '#5e402b';
const DARK = '#3a3438';
const LIGHT = '#ffb55c';
const BLUE = '#4fc8ff';

type P3 = [number, number, number];

/** The city on the table mountain: three round terraces of red roofs under a tiered palace. */
function mesaCity(ctx: WorldCtx) {
  const X = -14.4;
  const Z = 1.2;
  const Y = ctx.h(X, Z) - 0.05;
  const r = mulberry(91);
  const k = ctx.kit(SAND);
  const ring = (rad: number, n: number) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * 6.2832) * rad, Math.cos((i / n) * 6.2832) * rad] as const);

  // outer wall with round towers
  k.wall(ring(4.85, 22), 0.55, 0.22, { closed: true, c: STONE });
  ring(4.85, 11).forEach(([x, z]) => {
    k.tower(0.26, 1.15, { x, z, c: SAND, n: 10 });
    k.cone(0.38, 0.55, { c: ROOF, x, z, y: 1.15, n: 10 });
  });
  // two raised terraces
  const step = (rad: number, y: number, h: number) => {
    k.cyl(rad, rad + 0.18, h, { c: STONE, y, n: 28, smooth: false });
    k.cyl(rad + 0.07, rad + 0.07, 0.09, { c: SAND, y: y + h - 0.04, n: 28, smooth: false });
  };
  step(3.05, 0, 0.95);
  step(1.75, 0.95, 0.95);
  // arches in the terrace walls
  if (ctx.near) for (const [rad, y, n] of [[3.2, 0.05, 26], [1.9, 1.0, 16]] as const) k.ring(n, rad, (q) => q.box(0.24, 0.5, 0.06, { c: '#4a3426', y, ao: 0 }));
  // stairs to the south and east
  if (ctx.near) for (const ry of [0, 90]) k.at({ ry }, (q) => {
    for (let i = 0; i < 12; i++) q.box(0.7, 0.085 * (i + 1), 0.14, { c: SAND, z: 4.3 - i * 0.14, ao: 0 });
    for (let i = 0; i < 11; i++) q.box(0.55, 0.95 + 0.085 * (i + 1), 0.13, { c: SAND, z: 3.3 - i * 0.13, ao: 0 });
  });

  // houses with red roofs on all three levels
  const house = (x: number, z: number, y: number, ry: number, w: number) => {
    k.at({ x, y, z, ry }, (q) => {
      const h = 0.34 + r() * 0.34;
      q.box(w, h, w * 0.8, { c: ['#dcc6a0', '#cfae86', '#e3d2b2', '#bd9468'][Math.floor(r() * 4)] });
      const roof = r() > 0.5 ? ROOF : ROOF2;
      if (!ctx.near) q.roof(w * 1.25, w * 0.55, w * 1.05, { c: roof, y: h });
      else if (r() > 0.25) q.eaves(w * 1.32, w * 0.42, w * 1.1, { c: roof, y: h });
      else q.ball(w * 0.42, { c: roof, y: h, half: true, n: 10, squash: 0.85 });
      if (ctx.near) q.windows(w * 0.75, h * 0.55, 2, 1, { y: h * 0.2, z: w * 0.405, c: LIGHT, size: 0.085 });
    });
  };
  const rows: [number, number, number, number][] = [[4.3, 28, 0, 0.56], [3.6, 24, 0, 0.6], [2.62, 17, 0.95, 0.54], [2.2, 14, 0.95, 0.48]];
  for (const [rad, n, y, w] of rows)
    for (let i = 0; i < n; i++) {
      const a = ((i + (rad > 4 ? 0.5 : 0)) / n) * 360;
      // keep the stairways free
      if (Math.min(Math.abs(((a + 180) % 360) - 180), Math.abs(a - 90)) < 11) continue;
      const d = rad + (r() - 0.5) * 0.16;
      house(Math.sin((a * Math.PI) / 180) * d, Math.cos((a * Math.PI) / 180) * d, y, a, w * (0.85 + r() * 0.3));
    }

  // the palace: four stacked halls, narrowing, with golden finials
  k.at({ y: 1.9 }, (q) => {
    q.box(2.5, 0.25, 2.1, { c: STONE });
    let y = 0.25;
    for (const [w, d, h] of [[2.05, 1.65, 0.8], [1.55, 1.25, 0.72], [1.1, 0.9, 0.66], [0.68, 0.6, 0.6]] as const) {
      q.box(w, h, d, { c: '#e2cfa8', y });
      for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) q.cyl(0.06, 0.07, h, { c: WOOD, x, z, y, n: 6 });
      q.windows(w * 0.82, h * 0.5, Math.round(w * 3.4), 1, { y: y + h * 0.2, z: d / 2 + 0.01, c: LIGHT, size: 0.11 });
      q.windows(d * 0.8, h * 0.5, Math.round(d * 3), 1, { y: y + h * 0.2, x: w / 2 + 0.01, ry: 90, c: LIGHT, size: 0.11 });
      q.windows(d * 0.8, h * 0.5, Math.round(d * 3), 1, { y: y + h * 0.2, x: -w / 2 - 0.01, ry: -90, c: LIGHT, size: 0.11 });
      q.eaves(w * 1.4, 0.34, d * 1.45, { c: ROOF, y: y + h - 0.04, curl: 0.2 });
      y += h + 0.18;
    }
    q.ball(0.34, { c: GOLD, y: y - 0.05, half: true, n: 14, squash: 1.2 }).spire(0.07, 1.0, 6, { c: GOLD, y: y + 0.3 });
    for (const x of [-1.25, 1.25])
      for (const z of [-1.0, 1.0]) {
        q.tower(0.2, 1.7, { x, z, c: '#e2cfa8', n: 10 });
        q.ball(0.27, { c: GOLD, x, z, y: 1.7, half: true, n: 12, squash: 1.3 }).spire(0.035, 0.5, 5, { c: GOLD, x, z, y: 2.02 });
      }
  });
  // banners on poles
  if (ctx.near) k.ring(12, 3.0, (q, i) => {
    q.cyl(0.025, 0.025, 1.1, { c: WOOD, y: 0.95, n: 5 });
    q.box(0.3, 0.55, 0.03, { c: i % 2 ? ROOF : GOLD, x: 0.17, y: 1.45, ao: 0 });
  }, 15);
  ctx.mesh(k, { x: X, y: Y, z: Z }, { glow: 3, gloss: 0.1 });

  if (ctx.near) cliffLife(ctx, X, Y, Z);
  greatBridge(ctx, X, Y);
}

/** Timber galleries and rope lifts on the cliff face. */
function cliffLife(ctx: WorldCtx, X: number, Y: number, Z: number) {
  // hanging timber galleries under the rim
  const g = ctx.kit(WOOD);
  for (const [a, h] of [[18, 1.4], [38, 2.6], [325, 2.0], [300, 3.3], [62, 3.6]] as const) {
    const s = Math.sin((a * Math.PI) / 180);
    const c = Math.cos((a * Math.PI) / 180);
    let d = 4.6;
    while (d < 9 && ctx.h(X + s * d, Z + c * d) > Y - h) d += 0.1;
    g.at({ x: s * (d + 0.12), y: -h, z: c * (d + 0.12), ry: a }, (q) => {
      q.box(1.3, 0.09, 0.6, { c: WOOD }).box(1.05, 0.4, 0.4, { c: '#b08a60', y: 0.09, z: -0.08 }).eaves(1.35, 0.3, 0.72, { c: ROOF2, y: 0.49 });
      for (const x of [-0.55, 0.55]) q.beam([x, 0, 0.2], [x * 0.8, -0.7, -0.3], 0.07);
      q.windows(0.9, 0.25, 3, 1, { y: 0.15, z: 0.125, c: LIGHT, size: 0.09 });
    });
  }
  ctx.mesh(g, { x: X, y: Y, z: Z }, { glow: 3 });

  // rope lifts: a jib on the rim, a cabin riding up and down
  const lifts = [{ a: 8, t: 0 }, { a: 50, t: 2.4 }, { a: 342, t: 4.1 }];
  for (const l of lifts) {
    const s = Math.sin((l.a * Math.PI) / 180);
    const c = Math.cos((l.a * Math.PI) / 180);
    let d = 4.6;
    while (d < 10 && ctx.h(X + s * d, Z + c * d) > 2.6) d += 0.12;
    const tx = X + s * (d + 0.25);
    const tz = Z + c * (d + 0.25);
    const foot = ctx.h(tx, tz);
    const rig = ctx.kit(WOOD);
    const from = 4.6;
    rig.beam([X + s * from, Y + 0.6, Z + c * from], [tx, Y + 0.9, tz], 0.16);
    rig.beam([X + s * from, Y, Z + c * from], [tx - s * 0.6, Y + 0.85, tz - c * 0.6], 0.1);
    for (const o of [-0.22, 0.22]) rig.beam([tx + c * o, Y + 0.9, tz - s * o], [tx + c * o, foot, tz - s * o], 0.035, { c: DARK });
    rig.box(0.9, 0.12, 0.9, { x: tx, y: foot, z: tz, ry: l.a });
    ctx.mesh(rig, {});
    const cab = ctx.kit('#b08a60');
    cab.box(0.55, 0.06, 0.55).box(0.5, 0.45, 0.5, { c: WOOD, y: 0.06 }).eaves(0.75, 0.24, 0.75, { c: ROOF, y: 0.51 }).windows(0.36, 0.22, 2, 1, { y: 0.18, z: 0.26, c: LIGHT, size: 0.11 });
    const m = ctx.mesh(cab, { x: tx, y: foot, z: tz, ry: l.a }, { glow: 3 });
    const run = Y - foot - 0.3;
    ctx.tick((t) => (m.position.y = foot + 0.15 + run * (0.5 - 0.5 * Math.cos(t * 0.35 + l.t))));
  }

}

function greatBridge(ctx: WorldCtx, X: number, Y: number) {
  // the great bridge to the east, on tall arched piers
  const b = ctx.kit(STONE);
  const x0 = X + 4.7;
  const x1 = 0.2;
  const y1 = ctx.h(x1, 1) + 0.12;
  const n = 6;
  const deck = (u: number): P3 => [x0 + (x1 - x0) * u, Y + (y1 - Y) * u * u * (3 - 2 * u), 1];
  for (let i = 0; i < 24; i++) {
    const a = deck(i / 24);
    const c = deck((i + 1) / 24);
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    b.at({ x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2 - 0.2, z: 1, rz: (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI }, (q) => {
      q.box(len + 0.04, 0.24, 0.95, { c: SAND, ao: 0 });
      for (const z of [-0.46, 0.46]) q.box(len + 0.04, 0.18, 0.08, { c: STONE, y: 0.24, z, ao: 0 });
    });
  }
  for (let i = 1; i < n; i++) {
    const p = deck(i / n);
    const g0 = Math.min(ctx.h(p[0], 0.6), ctx.h(p[0], 1.4)) - 0.4;
    const h = p[1] - 0.2 - g0;
    if (h < 0.3) continue;
    b.box(0.42, h, 0.8, { c: STONE, x: p[0], y: g0, z: 1, top: 0.82 });
    for (const z of [0.55, 1.45]) {
      b.cyl(0.08, 0.08, 0.7, { c: SAND, x: p[0], y: p[1], z, n: 8 });
      b.cone(0.15, 0.3, { c: ROOF, x: p[0], y: p[1] + 0.7, z, n: 8 });
      b.ball(0.06, { c: LIGHT, x: p[0], y: p[1] + 0.55, z: z + (z < 1 ? 0.14 : -0.14), glow: 1.4, n: 6 });
    }
  }
  // arches between the piers
  for (let i = 0; i < n; i++) {
    const p = deck(i / n);
    const q = deck((i + 1) / n);
    const m = (p[0] + q[0]) / 2;
    const w = (q[0] - p[0]) / 2 - 0.16;
    const top = Math.min(p[1], q[1]) - 0.28;
    if (top - ctx.h(m, 1) < w * 0.9) continue;
    const arc: P3[] = Array.from({ length: 9 }, (_, j) => [m - Math.cos((j / 8) * Math.PI) * w, top - w * 0.8 + Math.sin((j / 8) * Math.PI) * w * 0.8, 1]);
    b.tube(arc, 0.13, { c: SAND, n: 5 });
  }
  ctx.mesh(b, {}, { glow: 3 });
}

/** The needle: a slim dark mast with three swept fins and hovering rings, on its own rock. */
function needle(ctx: WorldCtx) {
  const x = -23.5;
  const z = -7.5;
  const y = ctx.h(x, z) - 0.1;
  const k = ctx.kit(DARK);
  k.cyl(0.8, 1.0, 0.7, { c: STONE, n: 8, smooth: false });
  k.lathe([[0.5, 0.7], [0.3, 3.5], [0.17, 8.5], [0.02, 12.4]], { c: '#565058', n: 9, smooth: false });
  for (let i = 0; i < 3; i++)
    k.at({ ry: i * 120 + 20 }, (q) => {
      q.tube([[0, 0.7, 1.05], [0, 2.6, 0.62], [0, 5.2, 0.55], [0, 7.6, 0.75]], (t) => 0.17 - 0.13 * t, { c: '#c99a52', n: 5 });
      for (const h of [2.6, 5.2]) q.beam([0, h, 0.6], [0, h + 0.3, 0.1], 0.1, { c: '#c99a52' });
    });
  k.ball(0.22, { c: BLUE, y: 12.1, glow: 2, n: 10 });
  for (let i = 0; i < 9; i++) k.box(0.09, 0.3, 0.09, { c: BLUE, y: 1.4 + i * 1.05, z: 0.42 - i * 0.032, glow: 1.2, ao: 0 });
  ctx.mesh(k, { x, y, z }, { glow: 3, gloss: 0.35 });
  for (const [h, rad, sp] of [[9.3, 0.95, 0.4], [10.4, 0.66, -0.55]] as const) {
    const q = ctx.kit('#c99a52');
    q.at({ rx: 90, z: -rad }, (c) => c.hoop(rad, 0.07, { n: 30 }));
    const m = ctx.mesh(q, { x, y: y + h, z }, { gloss: 0.4 });
    ctx.tick((t) => m.rotation.set(Math.sin(t * sp) * 0.16, t * sp, Math.cos(t * sp * 0.8) * 0.16));
  }
  ctx.glow({ x, y: y + 12.3, z, color: BLUE, size: 2.6, power: 0.7, pulse: 0.3 });
  ctx.beam({ x, z, y: 12.3, color: BLUE, height: 9, r: 0.09, power: 0.7 });
}

/** Broken high-rises of the old world, overgrown, with a ruined stadium. */
function oldCity(ctx: WorldCtx) {
  const r = mulberry(17);
  const k = ctx.kit('#6b7580');
  const tower = (x: number, z: number, w: number, h: number, lean: number) => {
    k.at({ x, y: ctx.h(x, z) - 0.25, z, ry: r() * 60 - 30, rz: lean }, (q) => {
      const solid = h * (0.45 + r() * 0.2);
      q.box(w, solid, w * 0.85, { c: r() > 0.5 ? '#6d747c' : '#7d776e' });
      if (ctx.near) for (let y = 0.45; y < solid - 0.2; y += 0.42) q.box(w * 1.04, 0.07, w * 0.89, { c: '#3f4750', y, ao: 0 });
      // bare floors and columns above, broken off unevenly
      for (let y = solid; y < h; y += ctx.near ? 0.45 : 0.9) {
        const shrink = 1 - ((y - solid) / (h - solid)) * 0.45;
        q.box(w * shrink, 0.08, w * 0.85 * shrink, { c: '#8a8a8a', y: y + 0.36, x: (1 - shrink) * w * 0.35 });
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) if (r() < shrink) q.box(0.08, 0.45, 0.08, { c: '#55595e', x: (sx * w) / 2.3 + (1 - shrink) * w * 0.3, y, z: (sz * w * 0.85) / 2.3, ao: 0 });
      }
      if (ctx.near) for (const s of [-0.3, 0.15, 0.35]) q.beam([s * w, h - 0.3, 0], [s * w + r() * 0.3 - 0.15, h + 0.3 + r() * 0.6, r() * 0.2], 0.05, { c: '#4a3b34' });
      q.box(w * 1.06, 0.14, w * 0.9, { c: '#e4e8ea', y: solid - 0.02 });
      // ivy
      if (ctx.near) for (let i = 0; i < 4; i++) q.crown(w * 0.22, { c: '#3f5238', x: (r() - 0.5) * w, y: r() * solid * 0.6, z: w * 0.42, n: 0, squash: 1.6, seed: i });
    });
  };
  for (const [x, z, w, h, lean] of [
    [21.4, -21.5, 1.3, 7.6, 0], [23.6, -22.6, 1.1, 6.2, 0], [24.8, -19.8, 1.4, 5.4, 9], [22.4, -18.6, 1.0, 4.4, 0],
    [19.4, -19.6, 0.9, 3.4, -6], [26.4, -22, 0.9, 3.8, 0], [21.2, -23.8, 0.8, 3.0, 14], [19, -22.8, 0.9, 2.3, 0], [26.6, -18, 1.0, 2.0, -11],
  ] as const)
    tower(x, z, w, h, lean);
  // stadium bowl with gaps
  k.at({ x: 24, y: ctx.h(24, -15.6) - 0.15, z: -15.6, ry: 20 }, (q) => {
    for (let i = 0; i < 22; i++) {
      if (i % 7 === 3) continue;
      const a = (i / 22) * Math.PI * 2;
      q.at({ x: Math.sin(a) * 2.3, z: Math.cos(a) * 1.7, ry: (a * 180) / Math.PI }, (c) => {
        const h = 0.55 + r() * 0.45;
        c.box(0.6, h, 0.34, { c: '#8d8780' }).box(0.62, 0.16, 0.5, { c: '#e4e8ea', y: h, z: -0.05, rx: 16 });
      });
    }
    q.box(2.4, 0.05, 1.5, { c: '#8f9a82', y: 0.14, ao: 0 });
  });
  ctx.mesh(k, {}, { gloss: 0.15 });
}

function landmarks(ctx: WorldCtx) {
  const r = mulberry(5);

  // pass fortress between the two lands
  {
    const y = ctx.h(12, 3.5) - 0.1;
    const k = ctx.kit('#9a7d60');
    for (const s of [1, -1]) {
      k.tower(0.5, 2.6, { z: s * 1.15, n: 8, merlons: 8 });
      k.cone(0.68, 0.8, { c: ROOF, z: s * 1.15, y: 2.6, n: 8, smooth: false });
      k.wall([[0, s * 1.5], [0.2, s * 3.4]], 1.2, 0.34, {});
    }
    k.box(0.5, 0.55, 1.6, { y: 1.25 }).eaves(1.0, 0.45, 2.0, { c: ROOF, y: 1.8 });
    k.box(0.52, 1.2, 0.1, { c: WOOD, z: 0.5 }).box(0.52, 1.2, 0.1, { c: WOOD, z: -0.5 });
    k.windows(1.2, 0.3, 4, 1, { x: -0.27, y: 1.35, ry: -90, c: LIGHT }).windows(1.2, 0.3, 4, 1, { x: 0.27, y: 1.35, ry: 90, c: LIGHT });
    ctx.mesh(k, { x: 12, y, z: 3.5 }, { glow: 3 });
    for (const s of [1, -1]) ctx.fire({ x: 11.3, z: 3.5 + s * 0.7, size: 0.28 });
  }

  // the Nora village behind its palisade
  {
    const y = ctx.h(30, 13);
    const k = ctx.kit(WOOD);
    const posts = ctx.near ? 70 : 24;
    for (let i = 0; i < posts; i++) {
      const a = (i / posts) * Math.PI * 2;
      if (Math.abs(a - 4.6) < 0.22) continue;
      const x = 30 + Math.sin(a) * 2.5;
      const z = 13 + Math.cos(a) * 2.5;
      k.cyl(0.085, 0.1, 0.7 + (i % 2) * 0.12, { x, z, y: ctx.h(x, z) - 0.15, n: 5, c: i % 3 ? WOOD : '#77543a' });
      k.spire(0.085, 0.18, 4, { x, z, y: ctx.h(x, z) + 0.55 + (i % 2) * 0.12, c: '#8a6a45' });
    }
    for (const [x, z, ry, s] of [[-1.1, -0.8, 30, 1], [0.9, -1.2, -20, 0.9], [1.3, 0.5, -70, 1.1], [-0.9, 1.1, 60, 0.9], [0.1, 0, 10, 1.45]] as const)
      k.at({ x: 30 + x, y: y - 0.05, z: 13 + z, ry, s }, (q) => {
        q.box(0.85, 0.35, 0.6, { c: '#7a5a3e' }).roof(1.05, 0.65, 0.86, { c: '#8d7440', y: 0.3 });
        for (const e of [-0.5, 0.5]) for (const d of [1, -1]) q.beam([e, 0.95, 0], [e * 1.12, 1.25, d * 0.2], 0.05, { c: '#c9b48c' });
        q.windows(0.4, 0.2, 2, 1, { y: 0.08, z: 0.31, c: LIGHT });
      });
    ctx.mesh(k, {}, { glow: 3 });
    ctx.fire({ x: 30.7, z: 13.6, size: 0.4 });
  }

  // the sacred mountain: a steel door in the rock at its foot
  {
    let z = 25.5;
    while (z > 20 && ctx.h(37, z) < 3.5) z -= 0.2;
    const y = ctx.h(37, z + 1);
    const k = ctx.kit('#6e6a66');
    for (const s of [1, -1]) {
      k.box(0.55, 2.3, 0.7, { x: s * 1.15, top: 0.75 });
      k.box(0.12, 1.5, 0.1, { c: BLUE, x: s * 1.1, y: 0.35, z: 0.37, glow: 0.9, ao: 0 });
    }
    k.box(2.9, 0.5, 0.8, { y: 2.2 });
    k.cyl(1.0, 1.0, 0.25, { c: '#4a4c52', y: 1.05, z: -0.15, rx: 90, n: 8, smooth: false });
    k.at({ y: 0.4, z: 0.14 }, (q) => q.hoop(0.65, 0.07, { c: GOLD, n: 24 }));
    for (let i = 0; i < 5; i++) k.box(2.4 - i * 0.1, 0.14, 0.4, { c: '#8a847a', y: -0.14 * i, z: 0.55 + i * 0.36 });
    ctx.mesh(k, { x: 37, y: y - 0.05, z: z + 0.5 }, { glow: 3, gloss: 0.2 });
    ctx.glow({ x: 37, y: y + 1.1, z: z + 1.2, color: BLUE, size: 2, power: 0.35 });
  }

  // the company tower, snapped in the middle
  {
    const y = ctx.h(-4, -24) - 0.2;
    const k = ctx.kit('#545c66');
    k.lathe([[1.25, 0], [0.85, 3], [0.72, 5.4]], { n: 6, smooth: false });
    for (let h = 0.6; h < 5.2; h += 0.55) k.cyl(1.2 - h * 0.11, 1.2 - h * 0.11, 0.08, { c: '#2e343c', y: h, n: 6, smooth: false });
    for (let i = 0; i < 6; i++) k.beam([Math.sin(i * 1.05) * 0.68, 5.3, Math.cos(i * 1.05) * 0.68], [Math.sin(i * 1.05) * 0.6, 5.7 + r() * 1.3, Math.cos(i * 1.05) * 0.6], 0.09, { c: '#3a3f46' });
    k.lathe([[0.7, 0], [0.55, 2.2], [0.1, 3.3]], { c: '#646c76', x: 1.9, y: 0.2, z: 0.8, rz: -76, n: 6, smooth: false });
    k.box(0.14, 0.14, 0.05, { c: '#ff4030', y: 3.4, z: 0.9, glow: 2 });
    ctx.mesh(k, { x: -4, y, z: -24 }, { glow: 3, gloss: 0.25 });
  }

  // the buried facility in the northern mountains
  {
    let z = -30;
    while (z > -37 && ctx.h(14.5, z) < 3.4) z -= 0.2;
    const y = ctx.h(14.5, z + 0.6);
    const k = ctx.kit('#7a8288');
    k.lathe([[1.5, 0], [1.3, 0.5], [0.7, 1.1], [0.05, 1.35]], { n: 8, smooth: false, c: '#6b737b', sweep: 360 });
    k.box(1.0, 0.85, 0.5, { c: '#3a4048', z: 1.2 });
    k.box(0.62, 0.62, 0.06, { c: BLUE, z: 1.47, y: 0.05, glow: 0.8, ao: 0 });
    for (const s of [1, -1]) k.tube([[s * 1.6, 0, 0.6], [s * 1.9, 1.2, 0.5], [s * 1.7, 2.3, 0.3]], (t) => 0.2 - 0.15 * t, { c: '#8d959c' });
    ctx.mesh(k, { x: 14.5, y: y - 0.2, z }, { glow: 3, gloss: 0.3 });
    ctx.glow({ x: 14.5, y: y + 0.6, z: z + 1.8, color: BLUE, size: 1.8, power: 0.45 });
  }

  // the shadow fortress in the far north-west: black stone under a sun disc
  {
    const y = ctx.h(-40, -23) - 0.15;
    const k = ctx.kit('#4a3430');
    const ring = Array.from({ length: 8 }, (_, i) => [Math.sin(i * 0.785 + 0.39) * 2.9, Math.cos(i * 0.785 + 0.39) * 2.9] as const);
    k.wall(ring, 1.1, 0.34, { closed: true, c: '#54382f' });
    ring.forEach(([x, z]) => {
      k.tower(0.34, 1.8, { x, z, c: '#4a3430', n: 6 });
      k.spire(0.45, 0.9, 6, { c: '#2b2426', x, z, y: 1.8 });
    });
    let h = 0;
    for (const w of [2.4, 1.8, 1.25]) {
      k.box(w, 0.75, w, { c: '#5a3a30', y: h, top: 0.86 });
      k.windows(w * 0.7, 0.35, 4, 1, { y: h + 0.2, z: (w / 2) * 0.95, c: '#ff6a30' });
      h += 0.75;
    }
    k.box(0.35, 1.3, 0.35, { c: '#2b2426', y: h, top: 0.6 });
    k.cyl(0.8, 0.8, 0.12, { c: '#b8402a', y: h + 1.9, z: -0.06, rx: 90, n: 20 });
    k.cyl(0.42, 0.42, 0.14, { c: '#ff8a3c', y: h + 1.9, z: -0.07, rx: 90, n: 20, glow: 0.8 });
    for (let i = 0; i < 12; i++) k.at({ y: h + 1.9, rz: i * 30 }, (q) => q.spire(0.09, 0.55, 4, { c: '#d9873a', y: 0.82 }));
    ctx.mesh(k, { x: -40, y, z: -23, ry: 25 }, { glow: 3 });
    ctx.fire({ x: -38.6, z: -20.3, size: 0.45 });
    ctx.fire({ x: -41.8, z: -20.6, size: 0.45 });
  }

  // the Banuk settlement under the northern ridge
  {
    const k = ctx.kit('#6a5646');
    for (const [x, z, s] of [[-1, 0, 1.2], [0.6, 0.7, 0.95], [0.5, -0.9, 0.9], [-0.6, 1.3, 0.8], [1.6, -0.1, 0.75]] as const) {
      const px = 26 + x;
      const pz = -43 + z;
      k.at({ x: px, y: ctx.h(px, pz) - 0.08, z: pz, s, ry: x * 40 }, (q) => {
        q.lathe([[0.62, 0], [0.5, 0.35], [0.12, 0.8]], { n: 7, smooth: false, c: '#7a5f48' });
        q.lathe([[0.4, 0.45], [0.1, 0.83]], { n: 7, smooth: false, c: '#e6ebee' });
        for (const a of [0, 2.1, 4.2]) q.beam([Math.sin(a) * 0.3, 0.6, Math.cos(a) * 0.3], [-Math.sin(a) * 0.14, 1.15, -Math.cos(a) * 0.14], 0.045, { c: '#4a3a2e' });
        q.box(0.2, 0.28, 0.05, { c: LIGHT, z: 0.57, glow: 0.9, ao: 0 });
      });
    }
    // blue cable banners on poles
    for (const [x, z] of [[24.4, -41.6], [27.8, -41.9], [25.6, -44.5]] as const) {
      const y = ctx.h(x, z);
      k.cyl(0.05, 0.06, 1.5, { x, y, z, n: 5 });
      k.box(0.45, 0.5, 0.04, { c: '#3d86b8', x: x + 0.24, y: y + 0.9, z, ao: 0 });
      k.ball(0.09, { c: BLUE, x, y: y + 1.48, z, glow: 1.6, n: 8 });
    }
    ctx.mesh(k, {}, { glow: 3 });
    ctx.fire({ x: 26, z: -42.4, size: 0.35 });
  }

  // overgrown temple steps in the jungle
  {
    const y = ctx.h(-33, 33) - 0.2;
    const k = ctx.kit('#8d8a72');
    let h = 0;
    for (const w of [3.2, 2.5, 1.8, 1.1]) {
      k.box(w, 0.55, w, { y: h, c: h % 1.1 ? '#85836b' : '#96927a' });
      k.box(w * 1.03, 0.09, w * 1.03, { y: h + 0.5, c: '#4f6b39' });
      h += 0.55;
    }
    for (const x of [-0.3, 0.3]) k.box(0.14, 0.75, 0.14, { c: '#b0aa90', x, y: h });
    k.box(0.85, 0.16, 0.2, { c: '#b0aa90', y: h + 0.75 });
    ctx.mesh(k, { x: -33, y, z: 33, ry: 30 });
  }
}

const build: SceneBuilder = (ctx) => {
  mesaCity(ctx);
  needle(ctx);
  oldCity(ctx);
  landmarks(ctx);

  // ---- machines
  const walk = (s: number, speed: number, path: [number, number, number][], offset = 0) => {
    const m = ringBearer(ctx.air, { s, speed });
    ctx.put(m.object, true);
    ctx.tick((t) => m.tick(t + offset * 31));
    ctx.travel(m.object, path, { speed, ground: true, offset });
  };
  // the big one strides round the plain beside the city
  walk(1.1, 0.5, [[3.5, 0, 7], [1, 0, 12.5], [-4, 0, 17], [1, 0, 18.5], [6, 0, 13]]);
  if (ctx.near) {
    for (const [s, x, z, o] of [[1.35, 3, 26, 0], [1.1, 7, 33, 0.3], [1.0, -12, 38, 0.6]] as const) {
      const m = rammer(ctx.air, { s: s * 0.75, speed: 0.55 });
      ctx.put(m.object, true);
      ctx.tick((t) => m.tick(t + o * 7));
      ctx.travel(m.object, [[x - 3, 0, z], [x, 0, z + 3], [x + 4, 0, z + 1], [x + 2, 0, z - 3]], { speed: 0.55, ground: true, offset: o });
    }
    const fly: [number, number, number, number, [number, number, number][]][] = [
      [1.25, 0, 2.4, 0, [[-30, 12, 8], [-18, 13.5, 15], [-7, 12.5, 9], [-9, 14, -12], [-30, 13, -10]]],
      [0.8, 0.5, 2.0, 1, [[18, 11, -26], [30, 12, -18], [22, 10, -6], [10, 11.5, -16]]],
      [0.6, 0.45, 2.4, 2, [[-22, 11, 18], [-8, 12, 24], [-18, 13, 32], [-32, 11, 24]]],
    ];
    for (const [s, offset, speed, , path] of fly) {
      const g = glassGlider(ctx.air, { s });
      ctx.put(g.object, true);
      ctx.tick((t) => g.tick(t + offset * 5));
      ctx.travel(g.object, path, { speed, bank: 0.5, offset });
    }
  }

  // ---- green and stone
  ctx.plant('pine', { mask: 'pine', n: 6800, size: [0.4, 0.95], tint: ['#ffffff', '#cfdcb8', '#b7c8a0'], maxH: 6 });
  ctx.plant('autumnbirch', { mask: 'aspen', n: 1500, size: [0.35, 0.8], tint: ['#ffffff', '#ffd9a0', '#f0a860'] });
  ctx.plant('jungle', { mask: 'jungle', n: 2600, size: [0.4, 0.95] });
  ctx.plant('palm', { mask: 'jungle', n: 280, size: [0.6, 1.1] });
  ctx.plant('snowpine', { mask: 'snowpine', n: 2200, size: [0.4, 0.95] });
  ctx.plant('broad', { mask: 'river', n: 900, size: [0.25, 0.55], tint: ['#ffffff', '#e0e6a0'] });
  const west = (x: number, z: number) => (x < -2 && z > -18 && z < 24 && Math.hypot(x + 14.4, z - 1.2) > 8 ? 1 : 0);
  ctx.plant('cactus', { n: 240, size: [0.4, 0.8], area: west, maxSlope: 0.5 });
  ctx.plant('bush', { n: 800, size: [0.25, 0.55], area: west, maxSlope: 0.7, tint: ['#e8d890', '#c9b870'] });
  ctx.plant('boulder', { n: 520, size: [0.15, 0.55], maxSlope: 1.2, area: west, tint: ['#e89a70', '#c9765a'] });
  ctx.plant('boulder', { n: 200, size: [0.15, 0.45], maxSlope: 1.2, area: (x) => (x > 8 ? 1 : 0), seed: 2 });
  // red rock needles in the western desert
  if (ctx.near) {
    const rock = new Kit('#a84a30');
    rock.lathe([[0.55, 0], [0.34, 0.5], [0.4, 0.8], [0.22, 1.5], [0.3, 1.75], [0.05, 2.0]], { n: 7, smooth: false, tip: '#d9835a' });
    const r = mulberry(8);
    const spots: { x: number; z: number; s: number; ry: number }[] = [];
    for (const [cx, cz] of [[-36, 20], [-43, -2], [-24, -16], [-10, -16], [-6, 22], [-20, 20]] as const)
      for (let i = 0; i < 9; i++) {
        const x = cx + (r() - 0.5) * 7;
        const z = cz + (r() - 0.5) * 7;
        if (ctx.dry(x, z) && ctx.slope(x, z) < 1) spots.push({ x, z, s: 0.4 + r() * r() * 1.3, ry: r() * 360 });
      }
    ctx.instances(rock, spots.map((p) => ({ ...p, y: -0.15 })));
  }

  ctx.weather({ kind: 'snow', amount: 0.6, z: -36, reach: 30, height: 14 });
  ctx.weather({ kind: 'dust', amount: 0.5, x: -26, z: 6, reach: 22, height: 6 });
  ctx.clouds({ y: 19, n: 5, reach: 70, alpha: 0.24 });
  ctx.birds({ x: -13, y: 13.5, z: 2, n: 14, r: 7, color: '#3a2e2a' });
  if (ctx.near) ctx.plume({ x: -12.6, y: 9, z: 2.4, color: '#b9a99a', n: 8, height: 3.5, size: [0.3, 1.1], alpha: 0.25, drift: [1.5, 0.4] });
};
export default build;
