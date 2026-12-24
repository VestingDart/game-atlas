import { Group, Matrix4, Quaternion, Vector3 } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import { underside } from './underside';

type P3 = [number, number, number];
const BARK = '#6d4a30';
const AMBER = '#ffc46a';
const TEAL = '#6ff0d8';
const RED = '#ff4a3a';
const ICE = '#cfe8ff';

/** Radius along a tube from evenly spaced values. */
const taper = (r: number[]) => (t: number) => {
  const u = Math.min(r.length - 1.001, t * (r.length - 1));
  const i = u | 0;
  return r[i]! + (r[i + 1]! - r[i]!) * (u - i);
};

/** The hero: an ancient jungle tree with buttress roots, a spiral walk up the trunk and a layered crown. */
function originTree(ctx: WorldCtx): void {
  const base = ctx.h(0, 0) - 0.5;
  const r = mulberry(7);
  const k = ctx.kit(BARK);
  k.lathe([[3.2, 0], [2.1, 1.6], [1.65, 4.5], [1.45, 9], [1.6, 13], [1.9, 15.2], [0.9, 17]], { n: 11, smooth: false, tip: '#8d6844' });
  // buttress roots and ridges up the trunk
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283 + 0.3;
    const p = (rad: number, y: number, d = 0): P3 => [Math.sin(a + d) * rad, y, Math.cos(a + d) * rad];
    k.tube([p(6 + r() * 1.5, 0.1, 0.25), p(3.8, 0.9, 0.1), p(2.2, 2.6), p(1.6, 6, -0.12), p(1.3, 11, -0.3), p(1.7, 14.5, -0.35)], 0.42, { n: 5, c: i % 2 ? '#5a3b26' : '#7c5638' });
  }
  // spiral walk with posts and lanterns
  for (let i = 0; i < 64; i++) {
    const a = i * 0.31;
    const y = 1.4 + i * 0.19;
    const rad = 2.25 - Math.min(0.45, i * 0.016);
    k.at({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, y, ry: (a * 180) / Math.PI }, () => {
      k.box(0.6, 0.09, 0.75, { c: '#b48a56' });
      if (i % 4 === 0) k.box(0.06, 0.4, 0.06, { z: 0.34, c: '#4a3020' }).box(0.12, 0.14, 0.12, { z: 0.34, y: 0.4, c: AMBER, glow: 1 });
    });
  }
  // two platforms with round huts
  for (const [y, rad, n] of [[6.2, 3.1, 4], [10.8, 2.8, 3]] as const) {
    k.cyl(rad, rad * 0.55, 0.3, { y, n: 12, c: '#a97f4c' });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + y;
      k.at({ x: Math.sin(a) * (rad - 0.65), z: Math.cos(a) * (rad - 0.65), y: y + 0.3, ry: (a * 180) / Math.PI }, () => {
        k.cyl(0.42, 0.48, 0.55, { n: 8, c: '#8a6238' }).cone(0.68, 0.62, { y: 0.55, n: 8, c: '#b99a52' }).box(0.2, 0.28, 0.06, { z: 0.47, y: 0.05, c: AMBER, glow: 1 });
      });
    }
  }
  // great limbs
  const pads: [number, number, number, number][] = [[0, 19.6, 0, 4.4]];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.5;
    const len = i % 2 ? 7.6 : 5.6;
    const y = i % 2 ? 15.2 : 17.6;
    const tip: P3 = [Math.sin(a) * len, y + 0.6, Math.cos(a) * len];
    k.tube([[Math.sin(a) * 0.8, y - 3, Math.cos(a) * 0.8], [Math.sin(a) * len * 0.55, y - 0.4, Math.cos(a) * len * 0.55], tip], 0.36, { n: 5 });
    pads.push([tip[0], tip[1] - 0.7, tip[2], i % 2 ? 3.1 : 3.4]);
    for (let v = 0; v < 3; v++) {
      const f = 0.5 + v * 0.2;
      const top = y - 0.8 + f * 0.6;
      const l = 2 + r() * 3.5;
      const x = Math.sin(a) * len * f;
      const z = Math.cos(a) * len * f;
      k.tube([[x, top, z], [x + r() * 0.5 - 0.25, top - l * 0.6, z], [x, top - l, z]], 0.04, { n: 4, c: '#4f7a3a' });
      if (v === 1) k.ball(0.17, { x, y: top - l - 0.3, z, c: i % 4 === 1 ? TEAL : AMBER, glow: 1, n: 7 });
    }
  }
  ctx.mesh(k, { y: base }, { glow: 2.6 });
  const c = ctx.kit('#3f7a34');
  const greens = ['#2f6a34', '#46823a', '#5f983f', '#7cab46'];
  pads.forEach(([x, y, z, s], i) => {
    c.crown(s, { x, y, z, squash: 0.42, c: greens[i % 3]!, seed: i + 2, n: 2, lumps: 0.45 });
    c.crown(s * 0.62, { x: x * 0.86 + 0.6, y: y + s * 0.42, z: z * 0.86 - 0.4, squash: 0.5, c: greens[(i % 3) + 1]!, seed: i + 20, n: 2, lumps: 0.4 });
  });
  for (let i = 0; i < 70; i++) {
    const [x, y, z, s] = pads[i % pads.length]!;
    const a = r() * 6.283;
    const d = s * (0.55 + r() * 0.55);
    c.crown(0.45 + r() * 0.75, { x: x + Math.cos(a) * d, y: y - 0.2 + r() * s * 0.4, z: z + Math.sin(a) * d, squash: 0.55, c: greens[i % 4]!, seed: i + 40, n: 1, lumps: 0.6 });
  }
  ctx.mesh(c, { y: base }, { leaf: 1, thin: 0.6 });
  ctx.glow({ y: base + 11, color: '#ffb660', size: 8, power: 0.14 });
  ctx.glow({ y: base + 19, color: '#b8ff9a', size: 9, power: 0.1, pulse: 0.2 });

  // a sail-winged sky creature of our own circles the crown
  const b = new Group();
  const body = ctx.kit('#d9b98a');
  body.tube([[0, 0, 1.3], [0, 0.1, 0.3], [0, 0, -0.9]], taper([0.12, 0.34, 0.06]), { n: 6 }).tube([[0, 0, -0.9], [0, -0.3, -2.2], [0, 0.1, -3.4]], 0.04, { n: 4, c: '#7fc8b8' });
  body.ball(0.09, { x: 0.14, y: 0.05, z: 1.05, c: TEAL, glow: 1, n: 6 }).ball(0.09, { x: -0.14, y: 0.05, z: 1.05, c: TEAL, glow: 1, n: 6 });
  b.add(ctx.mesh(body, {}, { glow: 3 }));
  const wings = [-1, 1].map((s) => {
    const w = ctx.kit('#7fc8b8');
    w.tris([[0, 0, 0.7], [s * 2.6, 0, 0.5], [s * 0.4, 0, -0.1]], { ao: 0 }).tris([[0, 0, -0.1], [s * 1.8, 0, -1.1], [s * 0.2, 0, -0.8]], { c: '#c4e8c8', ao: 0 });
    const m = ctx.mesh(w, {}, { side: 2, thin: 0.6 });
    b.add(m);
    return m;
  });
  ctx.put(b, true);
  ctx.tick((t) => wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * Math.sin(t * 2.2) * 0.32)));
  ctx.travel(b, [[12, base + 13, 3], [3, base + 17, -11], [-12, base + 14, -1], [-3, base + 12, 12]], { speed: 2.6, bank: 0.6 });
}

function jungle(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 17, colors: ['#5a4630', '#43362c', '#2f2a2c', '#1f1d28'], seed: 3 });
  originTree(ctx);
  // smaller giants around the clearing
  const k = ctx.kit(BARK);
  const c = ctx.kit('#356b30');
  for (const [x, z, h] of [[-14, -4, 8], [13, -5, 9.5], [-6, -15, 7], [15, 10, 6], [-15, 11, 5.5], [5, -17, 6]] as const) {
    const y = ctx.h(x, z) - 0.3;
    k.lathe([[0.9, 0], [0.42, 1.2], [0.3, h * 0.85]], { x, z, y, n: 7, smooth: false });
    c.crown(2.2, { x, z, y: y + h * 0.72, squash: 0.36, seed: Math.round(h * 3), n: 2, lumps: 0.6 }).crown(1.2, { x: x - 1.3, z: z + 0.6, y: y + h * 0.66, squash: 0.45, c: '#2c5a2c', seed: Math.round(h * 7), lumps: 0.6 }).crown(1.4, { x: x + 0.5, z, y: y + h * 0.92, squash: 0.55, c: '#5a8c3a', seed: Math.round(h * 5) });
  }
  ctx.mesh(k);
  ctx.mesh(c, {}, { leaf: 1, thin: 0.6 });
  ctx.plant('jungle', { mask: 'jungle', n: 800, size: [0.6, 1.5] });
  ctx.plant('bush', { mask: 'under', n: 700, size: [0.25, 0.55] });
  ctx.plant('reed', { n: 250, size: [0.4, 0.8], area: (x, z) => (Math.hypot(x, z) > 7 ? 1 : 0), maxH: 2 });
  if (ctx.near) {
    ctx.weather({ kind: 'fireflies', amount: 0.7, reach: 17, height: 12, y: 2 });
    for (const [x, z] of [[-10, 8], [11, 6], [9, -10]] as const) ctx.plume({ x, z, y: 1.8, color: '#a9c8b0', n: 10, height: 1.2, spread: 2.4, size: [1.2, 3], alpha: 0.18, life: 8 });
  }
}

function bogano(ctx: WorldCtx): void {
  underside(ctx, { rim: 1.5, depth: 11, colors: ['#8a6c48', '#6a4f3a', '#4a382f', '#2c2428'], seed: 4 });
  // the vault: a round dais, three curved stone petals and a turning gold ring
  const y = ctx.h(0.5, -4.5) - 0.1;
  const k = ctx.kit('#c7b89a');
  k.cyl(2.7, 3, 0.45, { n: 18 }).cyl(2.1, 2.3, 0.35, { y: 0.45, n: 18, c: '#a5957a' });
  for (let i = 0; i < 3; i++)
    k.at({ ry: i * 120 + 60 }, () => {
      k.tube([[0, 0.5, 2.3], [0, 2.2, 2.55], [0, 3.7, 1.9], [0, 4.5, 0.8]], taper([0.55, 0.46, 0.3, 0.07]), { n: 4, c: '#d6c7a6' });
      k.tube([[0, 0.9, 2.62], [0, 2.3, 2.95], [0, 3.6, 2.28]], 0.07, { n: 4, c: TEAL, glow: 1 });
    });
  k.cyl(0.7, 0.9, 0.5, { y: 0.8, n: 6, smooth: false, c: '#8d7f68' });
  ctx.mesh(k, { x: 0.5, y, z: -4.5 }, { glow: 2.4 });
  const ring = ctx.mesh(ctx.kit('#e2b552').hoop(0.95, 0.12, { y: -0.95 }).ball(0.3, { y: -0.3, c: TEAL, glow: 1, n: 10 }), { x: 0.5, y: y + 2.7, z: -4.5 }, { glow: 2.6, gloss: 0.4 });
  ctx.tick((t) => {
    ring.rotation.y = t * 0.7;
    ring.position.y = y + 2.7 + Math.sin(t * 0.9) * 0.18;
  });
  ctx.glow({ x: 0.5, y: y + 2.7, z: -4.5, color: TEAL, size: 3.4, power: 0.4, pulse: 0.2 });
  // landing place with marker lamps
  const l = ctx.kit('#7b7468');
  l.cyl(2, 2.1, 0.14, { n: 8, smooth: false });
  for (let i = 0; i < 8; i++) l.box(0.14, 0.28, 0.14, { x: Math.sin(i * 0.785) * 1.8, z: Math.cos(i * 0.785) * 1.8, y: 0.1, c: AMBER, glow: 1 });
  ctx.mesh(l, { x: 6, z: 4.5, ground: true, y: -0.02 }, { glow: 3 });
  // a second ship of the same yard has set down here: legs out, ramp open, cargo beside it
  const down = courierKit(ctx);
  for (const [lx, lz] of [[-0.45, -0.5], [0.45, -0.5], [0, 1.1]] as const) down.beam([lx, -0.1, lz], [lx * 1.5, -0.86, lz * 1.1], 0.09, { c: '#8a8fa8' }).cyl(0.14, 0.17, 0.06, { x: lx * 1.5, y: -0.9, z: lz * 1.1, n: 8, c: '#4a4c60' });
  down.box(0.42, 0.04, 1.0, { y: -0.52, z: -0.2, rx: 36, c: '#4a4c60' }).box(0.3, 0.02, 0.24, { y: -0.16, z: 0.2, c: '#ffd890', glow: 1, ao: 0 });
  ctx.mesh(down, { x: 6, z: 4.5, y: 1.5 + ctx.h(6, 4.5), ry: 35, s: 1.45 }, { glow: 2, gloss: 0.4, side: 2 });
  const cargo = ctx.kit('#c9774a');
  for (const [cx, cz, cy, cs] of [[1.5, 1.2, 0, 0.42], [1.95, 0.9, 0, 0.36], [1.65, 1.1, 0.42, 0.3], [-1.6, 1.1, 0, 0.4]] as const) cargo.box(cs, cs, cs, { x: cx, y: cy, z: cz, ry: cx * 30, c: cy ? '#4f7f8a' : '#c9774a' }).box(cs * 1.03, 0.05, cs * 1.03, { x: cx, y: cy + cs * 0.45, z: cz, ry: cx * 30, c: '#e6d8bc' });
  ctx.mesh(cargo, { x: 6, z: 4.5, ground: true, y: 0.1 });
  if (ctx.near) ctx.glow({ x: 6, y: ctx.h(6, 4.5) + 0.8, z: 4.5, color: '#ffd890', size: 2.6, power: 0.35 });
  ctx.plant('bush', { mask: 'tuft', n: 260, size: [0.2, 0.42], tint: ['#e8f0a0', '#c8e070'] });
  ctx.plant('boulder', { n: 120, size: [0.15, 0.5], maxSlope: 1.3, tint: ['#e0cca8'] });
  if (ctx.near) {
    // little hoppers: round bodies with three ear fins
    const h = ctx.kit('#f0dcc0');
    h.ball(0.26, { squash: 0.85, n: 10 }).ball(0.17, { z: 0.2, y: 0.22, n: 8 });
    for (const i of [-1, 0, 1]) h.spire(0.06, 0.34, 4, { x: i * 0.1, z: 0.16, y: 0.5, rz: -i * 28, c: '#d9774a' });
    h.ball(0.035, { x: 0.07, z: 0.35, y: 0.34, c: '#22222a', n: 6 }).ball(0.035, { x: -0.07, z: 0.35, y: 0.34, c: '#22222a', n: 6 });
    const geo = h.build();
    [[-2, -0.5], [-0.8, 0.3], [3.2, -1.8], [-5, -7], [4, -7.5]].forEach(([x, z], i) => {
      const m = ctx.mesh(geo, { x: x!, z: z!, ry: i * 77, ground: true });
      const y0 = m.position.y;
      ctx.tick((t) => (m.position.y = y0 + Math.max(0, Math.sin(t * 2.6 + i * 1.7)) * 0.45));
    });
    ctx.birds({ y: 11, n: 6, r: 8, color: '#f4efd8' });
  }
}

/** Grey-green highlands: a tomb gate in the mountain, wind wheels and an excavation. */
function zeffo(ctx: WorldCtx): void {
  underside(ctx, { rim: 1.8, depth: 11, colors: ['#6a6f70', '#50565c', '#3a3f48', '#262a35'], seed: 6 });
  const y = ctx.h(0, -1.5) - 0.1;
  const k = ctx.kit('#98a098');
  k.box(5.4, 0.35, 2.2, { z: 0.2 }).box(4.4, 0.35, 1.6, { y: 0.35 });
  k.box(3.6, 3.4, 1.4, { y: 0.7, z: -0.9, top: 0.84, c: '#848c86' });
  k.box(1.3, 2.2, 0.2, { y: 0.7, z: -0.2, c: '#1d2426' }).box(0.75, 1.7, 0.12, { y: 0.7, z: -0.1, c: TEAL, glow: 0.55, ao: 0 });
  for (const s of [-1, 1]) {
    k.box(0.5, 3.1, 0.55, { x: s * 1.05, y: 0.7, z: 0.05, top: 0.75 }).spire(0.32, 0.7, 4, { x: s * 1.05, y: 3.8, z: 0.05, c: '#6c746e' });
    k.box(0.55, 1.6, 0.7, { x: s * 2.2, y: 0.35, z: 0.3, top: 0.7, c: '#7a827c' }).ball(0.3, { x: s * 2.2, y: 1.95, z: 0.3, c: '#b6bcae', n: 8 });
  }
  k.box(3.1, 0.4, 0.9, { y: 3.7, z: -0.35, c: '#aab0a4' }).extrude([[-1.2, 0], [1.2, 0], [0, 1.2]], 0.7, { y: 4.1, z: -0.45, c: '#7a827c' }).hoop(0.3, 0.07, { y: 4.22, z: -0.05, c: TEAL, glow: 1 });
  ctx.mesh(k, { x: 0, y, z: -1.5 }, { glow: 2.6 });
  ctx.glow({ x: 0, y: y + 1.6, z: -1.1, color: TEAL, size: 2, power: 0.45, pulse: 0.2 });
  // wind wheels
  for (const [x, z, h, s] of [[-7, 2, 3.4, 1], [-4.5, 5.5, 2.6, 0.75], [9, -5, 3, 0.85]] as const) {
    const gy = ctx.h(x, z) - 0.1;
    ctx.mesh(ctx.kit('#8a928c').cyl(0.16, 0.36, h, { n: 6 }), { x, z, y: gy });
    const w = ctx.kit('#d8d2bc');
    w.hoop(1.1, 0.07, { y: -1.1 });
    for (let i = 0; i < 6; i++) w.at({ rz: i * 60 }, () => w.box(0.34, 0.85, 0.04, { y: 0.15, top: 1.6 }));
    w.ball(0.16, { y: -0.16, c: TEAL, glow: 1, n: 8 });
    const rotor = ctx.mesh(w, { x, z: z + 0.25, y: gy + h, s }, { glow: 2.2 });
    ctx.tick((t) => (rotor.rotation.z = t * 1.3 + x));
  }
  // the dig: crane, crates, floodlights
  const d = ctx.kit('#5c6168');
  const dy = ctx.h(6, 0) - 0.05;
  d.beam([5.2, dy, -0.8], [5.2, dy + 3, -0.8], 0.14, { c: '#d9a441' }).beam([5.2, dy + 3, -0.8], [7.6, dy + 3.2, 0.2], 0.12, { c: '#d9a441' }).beam([7.4, dy + 3.2, 0.15], [7.4, dy + 1.2, 0.15], 0.03);
  d.box(0.6, 0.4, 0.5, { x: 7.4, y: dy + 0.8, z: 0.15, c: '#8d8f86' });
  for (const [x, z] of [[4.6, 0.8], [5.3, 1.1], [7.8, -1.4]] as const) d.box(0.6, 0.45, 0.55, { x, z, y: ctx.h(x, z) - 0.05, c: '#4a505a' }).box(0.5, 0.06, 0.45, { x, z, y: ctx.h(x, z) + 0.4, c: RED, glow: 0.7 });
  for (const [x, z] of [[4, -0.3], [8.3, 1]] as const) d.cyl(0.05, 0.08, 1.4, { x, z, y: ctx.h(x, z), n: 5 }).box(0.36, 0.22, 0.18, { x, z, y: ctx.h(x, z) + 1.4, c: '#fff1c4', glow: 1 });
  ctx.mesh(d, {}, { glow: 3 });
  ctx.plant('boulder', { n: 170, size: [0.2, 0.7], maxSlope: 1.4, tint: ['#aab6bc'] });
  ctx.plant('pine', { n: 110, size: [0.5, 0.95], area: (x, z) => (z > 3 && Math.hypot(x, z) < 12 ? 0.7 : 0), tint: ['#b8c8b0'] });
  if (ctx.near) {
    for (const [x, z] of [[-6, 6], [6, 6]] as const) ctx.plume({ x, z, y: ctx.h(x, z) + 0.6, color: '#cfd8d8', n: 12, height: 0.6, drift: [6, 1.2], size: [0.5, 2], alpha: 0.25, life: 4 });
  }
}

/** Red badlands with a village of hide tents, bone arches and red fire. */
function dathomir(ctx: WorldCtx): void {
  underside(ctx, { rim: 1.8, depth: 11, colors: ['#7a241c', '#56141a', '#390f1c', '#220c1a'], seed: 9 });
  const k = ctx.kit('#8a4a34');
  for (const [x, z, s] of [[-3.2, 2, 1], [-1.6, 5.6, 0.85], [2.6, 5, 1.1], [3.6, 1.4, 0.8], [0.4, 0.2, 1.4]] as const) {
    const y = ctx.h(x, z) - 0.08;
    k.at({ x, z, y, s: s * 1.35, ry: (Math.atan2(-x, 3 - z) * 180) / Math.PI }, () => {
      k.lathe([[1.05, 0], [0.9, 0.55], [0.4, 1.3], [0.08, 1.55]], { n: 7, smooth: false, c: '#b0785a' });
      k.box(0.4, 0.6, 0.2, { z: 0.9, c: '#ff7a3a', glow: 0.8 });
      for (let i = 0; i < 4; i++) k.at({ ry: i * 90 + 45 }, () => k.tube([[0, 0, 1.12], [0, 1.1, 0.75], [0, 1.95, 0.05]], taper([0.09, 0.07, 0.02]), { n: 4, c: '#e4d2b4' }));
    });
  }
  // the great bone gate
  const gy = ctx.h(0, 7.6) - 0.1;
  for (const [s, z] of [[1, 7.6], [0.8, 8.8]] as const) {
    k.hoop(1.7 * s, 0.17, { y: gy - 1.7 * s, z, arc: 250, c: '#e4d2b4' });
    for (const x of [-1, 1]) k.spire(0.14, 0.7, 4, { x: x * 1.6 * s, z, y: gy + 0.6 * s, rz: -x * 40, c: '#e4d2b4' });
  }
  for (const [x, z] of [[-6, -2], [6, 3], [-5, 7]] as const) k.cyl(0.07, 0.11, 2.4, { x, z, y: ctx.h(x, z) - 0.1, n: 5, c: '#2a1214' }).box(0.6, 0.9, 0.05, { x: x + 0.34, z, y: ctx.h(x, z) + 1.3, c: '#a52a2a' });
  ctx.mesh(k, {}, { glow: 2.6 });
  for (const [x, z] of [[0, 3.4], [-4.4, 4.6], [4.8, 3.8]] as const) ctx.fire({ x, z, size: 0.35, color: '#ff3b22' });
  ctx.plant('dead', { n: 70, size: [0.6, 1.3], area: (x, z) => (Math.hypot(x, z - 3) > 5 && Math.hypot(x, z) < 11 ? 1 : 0), tint: ['#b06a5a'] });
  ctx.plant('boulder', { n: 150, size: [0.2, 0.6], maxSlope: 1.4, tint: ['#c05a44', '#8a3430'] });
  if (ctx.near) {
    for (const [x, z] of [[-7, 1], [6, -6], [3, 8]] as const) ctx.plume({ x, z, y: ctx.h(x, z) + 0.4, color: '#d0503c', n: 14, height: 1, spread: 2.5, size: [1, 3], alpha: 0.22, life: 7, add: true });
  }
}

/** Ice world: a cave under a frozen arch, full of crystals in every colour. */
function ilum(ctx: WorldCtx): void {
  underside(ctx, { rim: 1.8, depth: 11, colors: ['#a9c4dc', '#7393b4', '#4a628a', '#2c3960'], seed: 11 });
  const y = ctx.h(0, 3) - 0.2;
  const a = ctx.kit(ICE);
  a.hoop(2.7, 0.75, { y: y - 2.7, z: 0.4, arc: 200, n: 14, c: '#b9d8f4' }).hoop(2.3, 0.5, { y: y - 2.3, z: -0.5, arc: 200, n: 12, c: '#86acd8' });
  const r = mulberry(19);
  for (let i = 0; i < 16; i++) {
    const t = -1.6 + (i / 15) * 3.2;
    a.spire(0.22 + r() * 0.35, 0.9 + r() * 2.3, 5, { x: Math.sin(t) * 3, y: y + Math.cos(t) * 2.7, z: 0.3 + r() * 0.6, rz: (-t * 180) / Math.PI, c: i % 2 ? '#d8ecff' : '#9cc4ee' });
  }
  ctx.mesh(a, { y: 0, z: 1.2 }, { gloss: 0.6 });
  const c = ctx.kit('#ffffff');
  const cols = ['#4ab8ff', '#5dff8a', '#c46aff', '#ffd23a', '#4affe0', '#ff5a9a'];
  cols.forEach((col, i) => {
    const t = (i / (cols.length - 1) - 0.5) * 2.4;
    const x = Math.sin(t) * 2;
    const z = 2.3 + Math.cos(t) * 1.3;
    const h = ctx.h(x, z) - 0.1;
    c.spire(0.34, 2, 6, { x, z, y: h, rz: -t * 18, c: col, glow: 0.8 }).spire(0.2, 1.2, 6, { x: x + 0.3, z: z + 0.2, y: h, rz: -30, c: col, glow: 0.8 });
    ctx.glow({ x, y: h + 0.8, z, color: col, size: 1.1, power: 0.45, pulse: 0.3 });
  });
  c.spire(0.5, 2.2, 6, { y: y + 0.1, z: 1, c: '#dff6ff', glow: 0.9 });
  ctx.mesh(c, {}, { glow: 2.4 });
  const sp = ctx.kit('#bcdcf6');
  for (let i = 0; i < 26; i++) {
    const ang = r() * 6.283;
    const d = 5 + r() * 5;
    const x = Math.cos(ang) * d;
    const z = Math.sin(ang) * d;
    if (ctx.dry(x, z)) sp.spire(0.2 + r() * 0.35, 0.8 + r() * 2.2, 5, { x, z, y: ctx.h(x, z) - 0.3, rz: (r() - 0.5) * 30 });
  }
  ctx.mesh(sp, {}, { gloss: 0.5 });
  ctx.plant('snowpine', { n: 90, size: [0.5, 0.9], area: (x, z) => (z > 2 && Math.hypot(x, z - 3) > 4.5 && Math.hypot(x, z) < 11 ? 0.8 : 0) });
  ctx.weather({ kind: 'snow', amount: 0.14, reach: 10, height: 10, y: 1, size: 0.8 });
}

/** A broken freighter hull of our own design: ribbed, plated in patches, lying in the scrap. */
function hulk(k: Kit, len: number, rad: number, paint: string): void {
  const n = Math.round(len / 1.1);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + i * 1.1;
    const s = rad * (0.65 + 0.35 * Math.sin((Math.PI * (i + 0.7)) / (n + 0.4)));
    k.hoop(s, 0.1, { x, ry: 90, y: -s, c: '#4a4f54' });
    if (i % 5 !== 3 && i < n - 1) k.lathe([[s, 0], [s * 0.97, 1.02]], { x: x + 1.05, rz: 90, n: 8, smooth: false, open: true, sweep: i % 3 === 0 ? 260 : 360, c: i % 4 === 1 ? paint : i % 2 ? '#787e7c' : '#666c6e' });
  }
  k.beam([-len / 2, -rad * 0.4, 0], [len / 2, -rad * 0.4, 0], 0.25, { c: '#3a3e42' });
  k.box(len * 0.16, rad * 0.7, rad * 0.8, { x: len * 0.14, y: rad * 0.8, c: '#8a8f8c', top: 0.6 });
  for (let i = 0; i < 6; i++) k.box(0.16, 0.1, 0.06, { x: -len * 0.3 + i * 0.5, y: rad * 0.3, z: rad * 0.95, c: AMBER, glow: 1 });
}

function bracca(ctx: WorldCtx): void {
  underside(ctx, { rim: 1.6, depth: 10, colors: ['#4c5254', '#3a3330', '#2a2428', '#1a1a22'], seed: 13 });
  for (const [x, z, ry, rz, len, rad, paint, lift] of [[-1, -3, 12, 9, 13, 2.2, '#a4542c', 1.2], [3, 4.5, -38, -14, 8, 1.4, '#b8862f', 0.5], [-6, 4, 70, 22, 6, 1.1, '#5d7d78', 0.3]] as const) {
    const k = ctx.kit('#666c6e');
    hulk(k, len, rad, paint);
    ctx.mesh(k, { x, z, ry, rz, y: ctx.h(x, z) + lift }, { glow: 2.6, gloss: 0.35, side: 2 });
  }
  const c = ctx.kit('#c79a3a');
  for (const [x, z, h, dir] of [[-7, -4, 5.5, 1], [7, -1, 4.6, -1]] as const) {
    const y = ctx.h(x, z) - 0.3;
    c.beam([x, y, z], [x, y + h, z], 0.3).beam([x - dir * 1.2, y + h, z], [x + dir * 4, y + h + 0.3, z], 0.2).beam([x, y + h + 1, z], [x + dir * 4, y + h + 0.3, z], 0.06, { c: '#2c2f32' });
    c.beam([x + dir * 3.6, y + h + 0.2, z], [x + dir * 3.6, y + h - 2, z], 0.05, { c: '#2c2f32' }).box(0.7, 0.5, 0.6, { x: x + dir * 3.6, y: y + h - 2.5, z, c: '#666c6e' });
    c.box(0.3, 0.3, 0.3, { x, z, y: y + h + 1, c: RED, glow: 1 });
  }
  const r = mulberry(61);
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 21;
    const z = (r() - 0.5) * 21;
    if (!ctx.dry(x, z)) continue;
    c.box(0.2 + r() * 0.9, 0.08 + r() * 0.35, 0.2 + r() * 0.6, { x, z, y: ctx.h(x, z) - 0.05, ry: r() * 180, rz: (r() - 0.5) * 40, c: ['#5a6064', '#8e5230', '#3c4246', '#777d7a'][i % 4]! });
  }
  ctx.mesh(c, {}, { glow: 3, gloss: 0.25 });
  if (ctx.near) {
    ctx.weather({ kind: 'rain', amount: 0.3, reach: 10, height: 11, y: 0 });
    ctx.fire({ x: 1.6, z: 0.6, y: 0.4, size: 0.3, color: '#9fd4ff' });
    ctx.plume({ x: -3, z: 1, y: ctx.h(-3, 1) + 0.5, color: '#8d9498', n: 14, height: 5, size: [0.5, 2.2], drift: [1.5, 0.5], alpha: 0.35 });
  }
}

/** Ocean world as a floating ball of water with the dark fortress inside. */
function nur(ctx: WorldCtx, cx: number, cy: number, cz: number): void {
  const R = 8;
  const g = new Group();
  g.position.set(cx, cy, cz);
  const k = ctx.kit('#3a4452');
  k.cone(3.6, 5, { rx: 180, y: -2, n: 9, smooth: false, c: '#2c3848' }).cyl(3.4, 3.6, 0.6, { y: -2, n: 10, c: '#3a4a58' });
  k.cyl(1.5, 2.1, 1.4, { y: -1.4, n: 8, smooth: false, c: '#46505e' }).cyl(0.7, 1.1, 3.6, { y: 0, n: 8, smooth: false, c: '#333c4a' }).cyl(1.15, 0.75, 0.6, { y: 3.4, n: 8, c: '#525c6a' }).spire(0.45, 1.8, 6, { y: 4, c: '#222833' });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566;
    const x = Math.sin(a) * 2.5;
    const z = Math.cos(a) * 2.5;
    k.cyl(0.28, 0.45, 1.8 + (i % 2), { x, z, y: -1.4, n: 6, c: '#3d4654' }).spire(0.32, 0.9, 6, { x, z, y: 0.4 + (i % 2), c: '#222833' });
    k.beam([x, -0.4, z], [x * 0.3, 0.6, z * 0.3], 0.14, { c: '#525c6a' }).box(0.14, 0.5, 0.14, { x: x * 1.13, z: z * 1.13, y: -0.6, c: RED, glow: 1 });
  }
  for (let i = 0; i < 12; i++) k.box(0.12, 0.26, 0.12, { x: Math.sin(i * 0.52) * (i % 2 ? 0.95 : 0.85), z: Math.cos(i * 0.52) * (i % 2 ? 0.95 : 0.85), y: 0.4 + (i % 3) * 0.9, c: RED, glow: 1 });
  g.add(ctx.mesh(k, { s: 1.25 }, { glow: 3.4 }));
  const w = ctx.kit('#2f86b4').ball(R, { y: -R, n: 36, c: '#2f86b4', ao: 0 });
  g.add(ctx.mesh(w, {}, { opacity: 0.2, gloss: 0.9 }));
  ctx.put(g);
  ctx.tick((t) => (g.position.y = cy + Math.sin(t * 0.4) * 0.4));
  ctx.glow({ x: cx, y: cy, z: cz, color: '#3fa8e0', size: R * 1.5, power: 0.22, pulse: 0.15 });
  // droplets orbiting the sphere
  const r = mulberry(77);
  const drop = new Kit('#8fd4ee').ball(1, { n: 6 }).build();
  const items = Array.from({ length: ctx.near ? 140 : 40 }, () => {
    const a = r() * 6.283;
    const d = R * (1.12 + r() * 0.3);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.22 + (r() - 0.5), z: Math.sin(a) * d * 0.8, s: 0.05 + r() * r() * 0.3 };
  });
  const m = ctx.instances(drop, items, { gloss: 0.8 }, true);
  m.position.set(cx, cy, cz);
  ctx.tick((t) => (m.rotation.y = t * 0.12));
  if (ctx.near) ctx.plume({ x: cx, y: cy - 6, z: cz, color: '#bfe8ff', n: 18, height: 10, spread: 3.5, size: [0.15, 0.4], alpha: 0.55, life: 6 });
}

/** An invented courier ship: flat shell hull, two upswept tail blades and a ring drive. Front is +z. */
function courierKit(ctx: WorldCtx): Kit {
  const k = ctx.kit('#e6d8bc');
  k.tube([[0, 0, 2], [0, 0.08, 1], [0, 0.1, -0.2], [0, 0, -1]], taper([0.06, 0.5, 0.62, 0.22]), { n: 6 });
  k.ball(0.27, { z: 0.75, y: 0.22, c: '#35406e', squash: 0.6, n: 10 });
  for (const s of [-1, 1]) {
    // broad shell wings, drooping at the tips
    const tip: P3 = [s * 1.7, -0.3, -0.7];
    k.tris(s > 0 ? [[0.35, 0.12, 0.9], tip, [0.35, 0.12, -0.7]] : [[-0.35, 0.12, 0.9], [-0.35, 0.12, -0.7], tip], { c: '#d9684a', ao: 0 });
    k.beam([s * 0.35, 0.12, 0.9], tip, 0.09, { c: '#35406e' });
    // tail blades
    k.tube([[s * 0.2, 0.15, -0.6], [s * 0.65, 0.8, -1.3], [s * 0.85, 1.55, -2]], taper([0.17, 0.11, 0.01]), { n: 4, c: '#35406e' });
    k.ball(0.09, { x: tip[0], y: tip[1] - 0.09, z: tip[2], c: '#ffd27a', glow: 1, n: 8 });
  }
  k.hoop(0.5, 0.11, { y: -0.5, z: -1.35, c: '#8a8fa8' }).hoop(0.34, 0.06, { y: -0.34, z: -1.4, c: '#7fe8ff', glow: 1 });
  for (const a of [0, 2.1, -2.1]) k.beam([0, 0, -0.85], [Math.sin(a) * 0.5, Math.cos(a) * 0.5, -1.35], 0.07, { c: '#8a8fa8' });
  return k;
}

function courier(ctx: WorldCtx): void {
  const k = courierKit(ctx);
  const g = new Group();
  g.add(ctx.mesh(k, { s: 1.6 }, { glow: 3.5, gloss: 0.4, side: 2 }));
  g.add(ctx.glow({ z: -2.4, color: '#5fd8ff', size: 1.3, power: 0.8, pulse: 0.2 }));
  ctx.put(g, true);
  ctx.travel(g, [[13, 7, 26], [30, 10, 7], [28, 18, -17], [4, 21, -27], [-24, 20, -16], [-34, 12, 6], [-18, 6, 27]], { speed: 4.2, bank: 0.7, offset: 0.93 });
}

/** Thin dotted jump routes between the pieces, with a light running along each. */
function routes(ctx: WorldCtx, nodes: P3[][]): void {
  const dot = new Kit('#7fc8e8').box(0.13, 0.13, 0.13, { glow: 1, ao: 0 }).build();
  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const M = new Matrix4();
  nodes.forEach(([a, b], i) => {
    const mid: P3 = [(a![0] + b![0]) / 2, Math.max(a![1], b![1]) + 6, (a![2] + b![2]) / 2];
    const at = (t: number): P3 => [0, 1, 2].map((c) => (1 - t) ** 2 * a![c]! + 2 * t * (1 - t) * mid[c]! + t * t * b![c]!) as P3;
    const n = Math.round(Math.hypot(b![0] - a![0], b![2] - a![2]) / 1.1);
    const items = Array.from({ length: n }, (_, j) => {
      const p = at((j + 0.5) / n);
      return { x: p[0], y: p[1], z: p[2] };
    });
    ctx.instances(dot, items, { glow: 1.3, noHaze: true }, true);
    if (!ctx.near) return;
    const run = ctx.instances(dot, Array.from({ length: 4 }, () => ({ x: a![0], y: a![1], z: a![2] })), { glow: 4, noHaze: true }, true);
    run.frustumCulled = false;
    ctx.tick((t) => {
      for (let j = 0; j < 4; j++) {
        const p = at((t * 0.16 + i * 0.23 - j * 0.014 + 10) % 1);
        one.setScalar(2.4 - j * 0.45);
        run.setMatrixAt(j, M.compose(new Vector3(...p), q, one));
      }
      run.instanceMatrix.needsUpdate = true;
    });
  });
}

const build: SceneBuilder = (ctx) => {
  jungle(ctx);
  bogano(ctx.block('bogano', { x: 30, y: -2, z: 19, ry: -12 }));
  zeffo(ctx.block('zeffo', { x: -36, y: 5, z: -8, ry: 16 }));
  dathomir(ctx.block('dathomir', { x: 36, y: 6, z: -10, ry: -14 }));
  ilum(ctx.block('ilum', { x: -20, y: 17, z: -31, ry: 10 }));
  bracca(ctx.block('bracca', { x: -30, y: -3, z: 19, ry: 14 }));
  nur(ctx, 19, 20, -31);
  courier(ctx);
  routes(ctx, [
    [[-25, 1, 15], [-9, 4, 13]],
    [[-30, 2, 14], [-37, 8, -1]],
    [[-37, 12, -13], [-27, 19, -28]],
    [[-12, 21, -31], [11, 20, -31]],
    [[25, 17, -27], [33, 10, -16]],
    [[37, 9, -2], [32, 4, 13]],
    [[23, 4, 17], [9, 4, 12]],
  ]);
  // loose rubble between the worlds
  const rock = new Kit('#6a6272').rock(1, { seed: 6, rough: 0.7 }).build();
  const r = mulberry(303);
  const items = [];
  while (items.length < (ctx.near ? 130 : 30)) {
    const x = (r() - 0.5) * 100;
    const z = (r() - 0.5) * 80 - 5;
    if (Math.hypot(x, z) < 26) continue;
    items.push({ x, y: -12 + r() * 14, z, ry: r() * 360, s: 0.1 + r() ** 3 * 1.1 });
  }
  const m = ctx.instances(rock, items, {}, true);
  ctx.tick((t) => (m.position.y = Math.sin(t * 0.17) * 0.6));
};
export default build;
