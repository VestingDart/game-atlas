/**
 * Everything here is our own design: the fallen giant, ring-eyed drones, round concrete of the seventies, the dam,
 * the launch site, the gate in the mountain, the seaside hotel and the town below ground at the cut face.
 */
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three';
import type { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import { CAST } from '../../engine/shadow';
import type { WorldCtx } from '../../engine/world';

export const BONE = '#d6c8ac';
export const CORAL = '#c4573a';
export const MUSTARD = '#d99f3a';
export const TEAL = '#2f6c6e';
export const RUST = '#7c4a32';
export const DARK = '#38332f';
export const LAMP = '#ffcf85';

type P3 = [number, number, number];

/** Three stripes, the house colours of this world. */
function stripes(k: Kit, r: number, y: number, t = 0.34, n = 16): void {
  [MUSTARD, CORAL, RUST].forEach((c, i) => k.cyl(r * (1 + i * 0.001), r, t, { c, y: y - i * t, n, open: true, ao: 0 }));
}

/**
 * The hero: a bell-shaped harvesting machine on three stilts. One leg has given way, so the whole hull hangs
 * over the town, split open at the front, cables trailing.
 */
export function colossus(ctx: WorldCtx, x: number, z: number): void {
  const g = ctx.h(x, z);
  const k = ctx.kit(BONE);
  const hip = 14;
  const legs: { pts: P3[] }[] = [
    // front left: standing
    { pts: [[-3.2, hip + 1, 1.8], [-9.5, hip + 6, 5.5], [-11.5, ctx.h(x - 13, z + 8) - g, 8]] },
    // back: standing
    { pts: [[0.5, hip + 1, -3.4], [1.5, hip + 7, -10], [3, ctx.h(x + 3, z - 13) - g, -13]] },
    // front right: collapsed, knee in the sand
    { pts: [[3.4, hip - 0.5, 1.6], [11, ctx.h(x + 11, z + 5) - g + 1.2, 5], [17, ctx.h(x + 17, z + 10) - g + 0.3, 10]] },
  ];
  for (const { pts } of legs) {
    const [a, b, c] = pts as [P3, P3, P3];
    k.tube([a, b], (t) => 1.05 - 0.3 * t, { c: BONE, n: 8 });
    k.tube([b, c], (t) => 0.85 - 0.55 * t, { c: DARK, n: 8 });
    // hydraulic rod beside the thigh
    k.tube([[a[0], a[1] - 1.4, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.1, (a[2] + b[2]) / 2], [b[0], b[1] - 0.6, b[2]]], 0.2, { c: MUSTARD, n: 5 });
    for (const f of [0.3, 0.55]) {
      const p = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      k.tube([p(f), p(f + 0.09)], 1.12 - 0.3 * f, { c: f < 0.4 ? CORAL : MUSTARD, n: 8 });
    }
    k.ball(1.25, { x: b[0], y: b[1] - 1.25, z: b[2], c: RUST, n: 10 });
    k.cyl(0.75, 1.55, 0.8, { x: c[0], y: c[1] - 0.45, z: c[2], c: RUST, n: 7, smooth: false });
  }
  // hull, tipped towards the fallen leg
  k.at({ y: hip, rz: -13, rx: 6 }, (h) => {
    h.lathe([[1.2, -3.2], [4.4, -2.4], [5.2, -0.6], [4.7, 1.6], [3.4, 3.4], [1.4, 4.4], [0.1, 4.6]], { n: 22, c: BONE });
    stripes(h, 5.27, -0.3, 0.42, 22);
    h.cyl(4.45, 4.75, 0.55, { y: -2.55, c: DARK, n: 22 });
    h.ring(14, 4.75, (q) => q.box(0.5, 0.7, 0.3, { c: RUST, y: -2.9, ao: 0 }));
    // the torn flank with its ribs
    h.at({ ry: 34 }, (q) => {
      q.ball(1.9, { c: '#1c1917', z: 3.35, y: -0.2, n: 9, squash: 0.85 });
      for (let i = -2; i <= 2; i++) q.hoop(1.75 - Math.abs(i) * 0.2, 0.09, { c: RUST, x: i * 0.62, z: 4.35, y: -0.5, ry: 90, arc: 170, n: 10 });
      q.ball(0.55, { c: '#ff7a3c', z: 4.2, y: 0.25, glow: 1.6, n: 8 });
    });
    // the single eye
    h.at({ ry: -28, y: 0.9, z: 0 }, (q) => {
      q.cyl(1.25, 1.5, 0.9, { c: DARK, z: 4.1, rx: 90, n: 14 });
      q.ball(0.82, { c: '#8fe0d0', z: 5.0, y: -0.82, glow: 0.7, n: 12 });
    });
    // back plates, hatch, broken mast
    for (let i = 0; i < 5; i++) h.box(1.4, 0.22, 2.2, { c: i % 2 ? '#c7b89b' : RUST, y: 3.3 - i * 0.28, x: -1.1 - i * 0.55, z: -1.6, rz: 30 + i * 6, ry: 25 });
    h.cyl(0.9, 1.1, 0.5, { y: 4.35, c: TEAL, n: 10 });
    h.beam([0, 4.7, 0], [-0.8, 8.4, -0.3], 0.18, { c: DARK }).beam([-0.8, 8.4, -0.3], [0.7, 9.4, 0], 0.11, { c: DARK });
    h.ball(0.22, { x: 0.7, y: 9.25, c: '#ff4a32', glow: 3, n: 6 });
    // cables hanging from the belly
    for (let i = 0; i < 9; i++) {
      const a = i * 2.3;
      const r = 1.4 + (i % 3) * 0.9;
      const len = 3 + ((i * 5) % 7);
      h.tube([[Math.sin(a) * r, -2.6, Math.cos(a) * r], [Math.sin(a) * (r + 0.5), -2.6 - len * 0.6, Math.cos(a) * (r + 0.4)], [Math.sin(a) * (r + 0.2), -2.6 - len, Math.cos(a) * (r + 1)]], 0.07, { c: i % 3 ? DARK : RUST, n: 4 });
    }
  });
  ctx.mesh(k, { x, y: g, z }, { glow: 2.6, gloss: 0.1 });
  if (ctx.near) {
    ctx.plume({ x: x + 3, z: z + 3, y: g + hip, color: '#5c5450', n: 20, height: 8, size: [0.6, 2.8], alpha: 0.42, drift: [3.5, -1], life: 10 });
    ctx.glow({ x: x + 2.6, z: z + 3.8, y: g + hip - 0.2, color: '#ff8a4a', size: 2.6, power: 0.45, pulse: 0.55 });
  }
}

/**
 * Ring-eye drones of our own: a flat ring, a lens in the middle, three short vanes, and a searchlight that
 * sweeps the ground below.
 */
export function drones(ctx: WorldCtx, routes: { path: P3[]; speed: number; s?: number }[]): void {
  const k = ctx.kit(DARK);
  k.at({ y: 0 }, (q) => {
    q.tube(Array.from({ length: 21 }, (_, i) => [Math.sin((i / 20) * 6.283) * 1.05, 0, Math.cos((i / 20) * 6.283) * 1.05] as const), 0.2, { c: BONE, n: 6 });
    q.ball(0.45, { c: TEAL, y: -0.45, n: 10 });
    q.ball(0.17, { c: '#ff5a3c', y: -0.2, z: 0.4, glow: 3, n: 6 });
    for (let a = 0; a < 3; a++) q.at({ ry: a * 120 }, (w) => w.box(0.12, 0.08, 0.95, { c: DARK, z: 0.55, ao: 0 }).box(0.62, 0.1, 0.42, { c: CORAL, z: 1.4, ao: 0 }).box(0.1, 0.05, 0.3, { c: '#8fe0d0', z: 1.4, y: -0.06, glow: 2, ao: 0 }));
  });
  const geo = k.build();
  const mat = solidMaterial(ctx.air, { glow: 2.6 });
  const cone = new ConeGeometry(2.1, 1, 24, 1, true);
  cone.translate(0, -0.5, 0);
  const light = new MeshBasicMaterial({ color: '#ffe7b0', transparent: true, opacity: 0.085, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  routes.forEach((r, i) => {
    const o = new Group();
    const body = new Mesh(geo, mat);
    body.layers.enable(CAST);
    o.add(body);
    o.scale.setScalar(r.s ?? 1);
    ctx.put(o);
    const beam = ctx.put(new Mesh(cone, light));
    beam.renderOrder = 7;
    const spot = ctx.near ? ctx.glow({ color: '#ffdf9a', size: 2.4, power: 0.3 }) : null;
    ctx.travel(o, r.path, { speed: r.speed, bob: 0.25, offset: i * 0.23 });
    ctx.tick((t) => {
      const sx = o.position.x + Math.sin(t * 0.7 + i * 2) * 1.6;
      const sz = o.position.z + Math.cos(t * 0.5 + i) * 1.6;
      const drop = Math.max(1, o.position.y - 0.6 - ctx.h(sx, sz));
      beam.position.set(o.position.x, o.position.y - 0.5, o.position.z);
      beam.scale.set(1, drop, 1);
      beam.rotation.set(-Math.atan2(sz - o.position.z, drop), 0, Math.atan2(sx - o.position.x, drop));
      spot?.position.set(sx, ctx.h(sx, sz) + 0.3, sz);
    });
  });
}

/** Rounded concrete block of the seventies: stacked floors with window bands and a painted stripe. */
export function roundBlock(k: Kit, w: number, d: number, floors: number, accent: string): Kit {
  const r = Math.min(w, d) * 0.32;
  const plan = (grow: number): [number, number][] => {
    const a = w / 2 + grow - r;
    const b = d / 2 + grow - r;
    const out: [number, number][] = [];
    for (const [cx, cz, from] of [[a, b, 0], [-a, b, 90], [-a, -b, 180], [a, -b, 270]] as const)
      for (let i = 0; i <= 4; i++) {
        const t = ((from + i * 22.5) * Math.PI) / 180;
        out.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]);
      }
    return out;
  };
  for (let f = 0; f < floors; f++) {
    const y = f * 0.72;
    k.slab(plan(0), 0.5, { c: f % 2 ? '#c9bb9f' : BONE, y });
    k.slab(plan(-0.14), 0.22, { c: '#2b2a2c', y: y + 0.5, ao: 0 });
    k.windows(w - r * 2, 0.18, Math.max(2, Math.round(w * 2)), 1, { y: y + 0.52, z: d / 2 - 0.12, c: LAMP, glow: f % 3 === 1 ? 1 : 0.15 });
  }
  const top = floors * 0.72;
  k.slab(plan(0.14), 0.2, { c: '#b9aa8e', y: top });
  k.slab(plan(0.02), 0.16, { c: accent, y: top - 0.72 + 0.2 });
  k.ball(Math.min(w, d) * 0.26, { c: '#a89a80', y: top + 0.18, x: w * 0.14, half: true, n: 12, squash: 0.6 });
  k.cyl(0.04, 0.05, 1.1, { c: DARK, x: -w * 0.28, y: top + 0.2, n: 4 }).box(0.5, 0.05, 0.05, { c: DARK, x: -w * 0.28, y: top + 1.05 });
  return k;
}

/** Cross-section of the town below ground, set against the southern cut face. */
export function deepTown(ctx: WorldCtx): void {
  const z = 41.9;
  const k = ctx.kit('#4a362c');
  const W = 30;
  k.box(W, 8.6, 0.5, { c: '#241a17', z: -0.2, y: 0.1, ao: 0 });
  // rock frame around the cavern
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const x = -W / 2 + t * W;
    const arch = 8.3 + Math.sin(t * Math.PI) * 0.7;
    k.rock(1.0 + ((i * 7) % 5) * 0.14, { x, y: arch - 0.5, z: 0.5, c: i % 3 ? '#8a5c40' : '#6d4834', seed: i, squash: 0.7 });
    k.rock(0.7 + ((i * 3) % 4) * 0.12, { x, y: -0.5, z: 1.9, c: '#6d4834', seed: i + 40, squash: 0.6 });
  }
  for (const s of [1, -1]) for (let j = 0; j < 7; j++) k.rock(1.1 + ((j * 5) % 3) * 0.2, { x: s * (W / 2 + 0.3), y: j * 1.2 - 0.4, z: 0.7, c: j % 2 ? '#8a5c40' : '#6d4834', seed: j * s + 70 });
  // three galleries with houses
  const hues = [BONE, '#b8a98d', CORAL, TEAL, MUSTARD, '#9a8a74'];
  [0.5, 3.2, 5.9].forEach((y, level) => {
    const span = W - 2 - level * 1.6;
    k.box(span, 0.22, 2.4, { c: '#8d8070', y, z: 1.1 });
    k.box(span, 0.1, 0.08, { c: MUSTARD, y: y + 0.55, z: 2.25 });
    for (let x = -span / 2 + 0.3; x <= span / 2; x += 0.9) k.box(0.06, 0.4, 0.06, { c: DARK, x, y: y + 0.2, z: 2.25, ao: 0 });
    let x = -span / 2 + 0.4;
    let i = level * 3;
    while (x < span / 2 - 2) {
      const w = 1.2 + ((i * 7) % 5) * 0.22;
      const h = 1.25 + ((i * 3) % 4) * 0.22;
      if (Math.abs(x + w / 2) > 1.7) {
        k.box(w, h, 1.1, { c: hues[(i * 5) % hues.length]!, x: x + w / 2, y: y + 0.22, z: 0.65 });
        k.box(w + 0.14, 0.14, 1.24, { c: '#5b4a40', x: x + w / 2, y: y + 0.22 + h, z: 0.65 });
        k.windows(w * 0.82, h * 0.7, Math.max(2, Math.round(w * 2)), 2, { x: x + w / 2, y: y + 0.42, z: 1.22, c: i % 4 === 0 ? '#8fe0d0' : LAMP, glow: 1.5 });
      }
      x += w + 0.45;
      i++;
    }
    for (let x2 = -span / 2 + 1; x2 < span / 2; x2 += 2.6) k.ball(0.11, { c: LAMP, x: x2, y: y + 2.3, z: 1.9, glow: 3, n: 6 }).beam([x2, y + 2.4, 1.9], [x2, y + 2.68, 1.9], 0.03, { c: DARK });
  });
  // lift shaft up to the surface
  for (const s of [1, -1]) k.beam([s * 1.1, 0, 2], [s * 1.1, 10.2, 2], 0.18, { c: TEAL });
  for (let y = 0.6; y < 10; y += 0.9) k.beam([-1.1, y, 2], [1.1, y + 0.6, 2], 0.07, { c: TEAL });
  k.box(3, 0.3, 1.8, { c: CORAL, y: 10.1, z: 1.2 }).box(2, 1, 1.2, { c: BONE, y: 10.4, z: 0.9, top: 0.7 }).windows(1.4, 0.4, 4, 1, { y: 10.6, z: 1.55, c: LAMP });
  ctx.mesh(k, { z }, { glow: 2.8 });
  if (!ctx.near) return;
  const car = ctx.mesh(ctx.kit(MUSTARD).box(1.7, 1.2, 1.1, { top: 0.85 }).windows(1.2, 0.55, 3, 1, { y: 0.35, z: 0.57, c: LAMP, glow: 1.8 }), { z: z + 2.1 }, { glow: 2.8 });
  ctx.tick((t) => (car.position.y = 4.4 - Math.cos(t * 0.35) * 3.9));
  for (const x of [-9, 0, 9]) ctx.glow({ x, y: 4.2, z: z + 2.4, color: '#ffb866', size: 6, power: 0.16 });
}

const AZURE = '#3a78bc';
const CEMENT = '#b3aa9a';

/** Arched dam between two cliffs. `y0` is the foot, water spills through three gates in the middle. */
export function dam(ctx: WorldCtx, cx: number, cz: number, y0: number, h: number): void {
  const R = 25;
  const half = 24;
  const n = 13;
  const k = ctx.kit(CEMENT);
  const at = (deg: number, r = R): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [cx + Math.sin(a) * r, cz + R - Math.cos(a) * r];
  };
  const step = (half * 2) / n;
  const w = (2 * Math.PI * R * step) / 360 + 0.12;
  for (let i = 0; i < n; i++) {
    const deg = -half + step * (i + 0.5);
    const [x, z] = at(deg);
    const gate = Math.abs(i - 6) <= 1;
    k.at({ x, z, y: y0, ry: -90 - deg }, (q) => {
      q.extrude([[-0.5, h - (gate ? 1.5 : 0)], [-0.5, -1], [4.4, -1], [3.7, 0], [1.3, h * 0.72], [0.9, h - (gate ? 1.5 : 0)]], w, { c: i % 2 ? CEMENT : '#a89f90' });
    });
    k.at({ x, z, y: y0 + h, ry: -deg }, (q) => {
      q.box(w, 0.26, 2.1, { c: '#8d8578', z: 0.2 }).box(w, 0.34, 0.12, { c: gate ? CORAL : BONE, z: 1.2, y: 0.24 }).box(w, 0.34, 0.12, { c: BONE, z: -0.8, y: 0.24 });
      if (i % 2) q.cyl(0.05, 0.07, 1.3, { c: DARK, z: 0.95, y: 0.24, n: 5 }).ball(0.13, { c: LAMP, z: 0.95, y: 1.5, glow: 3, n: 6, ao: 0 });
    });
  }
  // piers with gate houses, broad painted bands on the two towers
  for (let i = 0; i <= n; i++) {
    const deg = -half + step * i;
    const [x, z] = at(deg);
    const mid = i >= 5 && i <= 8;
    k.at({ x, z, y: y0, ry: -90 - deg }, (q) => q.extrude([[-0.7, h + 0.1], [-0.7, -1], [5.0, -1], [4.3, 0], [1.75, h * 0.74], [1.4, h + 0.1]], mid ? 0.7 : 0.34, { c: '#c4bbaa' }));
    if (mid) k.at({ x, z, y: y0 + h, ry: -deg }, (q) => q.box(0.8, 1.5, 0.9, { c: TEAL, z: -0.1, y: 0.2 }).box(1.0, 0.16, 1.1, { c: MUSTARD, z: -0.1, y: 1.7 }));
  }
  for (const s of [1, -1]) {
    const [x, z] = at(s * 15);
    k.at({ x, z, y: y0 - 0.5, ry: -s * 15 }, (q) => {
      q.cyl(1.25, 1.45, h + 3, { n: 14, c: BONE, z: 0.6 });
      [MUSTARD, CORAL, RUST].forEach((c, i) => q.cyl(1.33, 1.34, 0.34, { n: 14, c, z: 0.6, y: h + 1.5 - i * 0.34, ao: 0, open: true }));
      q.cyl(1.6, 1.3, 0.5, { n: 14, c: DARK, z: 0.6, y: h + 3 }).lathe([[1.42, h + 2.35], [1.44, h + 2.75]], { n: 14, z: 0.6, c: LAMP, glow: 1.7, open: true, ao: 0 });
    });
  }
  ctx.mesh(k, {}, { glow: 2.6, paint: 0.9 });
  for (const i of [-1, 0, 1]) {
    const [x, z] = at(i * step);
    const f = (d: number, y: number): P3 => [x - Math.sin((i * step * Math.PI) / 180) * d, y0 + y, z + d];
    ctx.fall([f(-0.4, h - 1.35), f(1.0, h - 1.4), f(1.5, h * 0.7), f(3.9, 0.1), f(5.6, -0.5)], { w: 1.15, alpha: 0.9 });
    if (ctx.near) ctx.plume({ x, z: z + 5, y: y0 - 0.3, color: '#e8f0ea', n: 10, height: 1.8, size: [0.4, 1.8], alpha: 0.4, drift: [0.3, 0.7], life: 4 });
  }
}

/** Launch site: a rocket still on its pad, an empty gantry, hangars and fuel spheres. */
export function spaceport(ctx: WorldCtx, x: number, z: number): void {
  const y = ctx.h(x, z) - 0.1;
  const k = ctx.kit(CEMENT);
  const gantry = (gx: number, gz: number, h: number, c: string) =>
    k.at({ x: gx, z: gz }, (q) => {
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) q.beam([a * 0.9, 0, b * 0.9], [a * 0.62, h, b * 0.62], 0.2, { c });
      for (let i = 0; i < Math.floor(h / 1.5); i++) {
        const t = 0.9 - (0.28 * i * 1.5) / h;
        for (let r = 0; r < 4; r++) q.at({ ry: r * 90, y: i * 1.5 }, () => q.beam([-t, 0.1, t], [t, 1.5, t], 0.09, { c }).beam([-t, 1.5, t], [t, 1.5, t], 0.1, { c: i % 2 ? c : MUSTARD }));
      }
      for (const f of [0.42, 0.68, 0.9]) q.box(2.6, 0.24, 0.5, { x: 1.7, y: h * f, c: MUSTARD });
      q.beam([0, h, 0], [0, h + 2.4, 0], 0.14, { c: DARK }).beam([-1.4, h + 0.4, 0], [3.4, h + 0.9, 0], 0.22, { c }).ball(0.2, { y: h + 2.3, c: '#ff4a32', glow: 3, n: 6 });
    });
  // pads
  for (const [px, pz] of [[7, 1], [-4, -4]] as const) k.cyl(3.6, 4.0, 0.7, { x: px, z: pz, n: 8, smooth: false, c: '#8f8779' }).cyl(2.2, 2.2, 0.06, { x: px, z: pz, y: 0.7, n: 20, c: '#4a433d' });
  gantry(4.2, 1, 12, RUST);
  gantry(-6.8, -4, 9.5, TEAL);
  k.at({ x: 7, z: 1, y: 1.5 }, (q) => {
    q.lathe([[0.72, 0], [1.15, 0.5], [1.2, 6.4], [1.0, 8.4], [0.55, 10.2], [0.06, 11.4]], { n: 18, c: BONE });
    [MUSTARD, CORAL, RUST].forEach((c, i) => q.cyl(1.22, 1.22, 0.42, { y: 4.9 - i * 0.42, n: 18, c, open: true, ao: 0 }));
    q.cyl(1.215, 1.215, 0.5, { y: 0.9, n: 18, c: DARK, open: true, ao: 0 }).ball(0.3, { y: 7.2, z: 0.92, c: '#8fe0d0', glow: 0.8, n: 8 });
    q.ring(4, 1.1, (f) => f.face([[-0.08, 0, 0], [-0.08, -0.9, 1.2], [-0.08, 0.6, 1.2], [-0.08, 2.4, 0]], { c: CORAL }).face([[0.08, 2.4, 0], [0.08, 0.6, 1.2], [0.08, -0.9, 1.2], [0.08, 0, 0]], { c: CORAL }), 45);
    for (let i = 0; i < 4; i++) q.cone(0.4, 0.8, { x: Math.sin(i * 1.57) * 0.5, z: Math.cos(i * 1.57) * 0.5, y: -0.6, c: DARK, n: 8 });
  });
  // hangars half round, control tower, fuel spheres
  for (const [hx, hz, len] of [[-13, 3, 7], [-13, -2.4, 7]] as const) {
    k.at({ x: hx, z: hz }, (q) => {
      q.cyl(2.2, 2.2, len, { rz: 90, x: len / 2, n: 20, c: '#cfc3aa' });
      for (let i = 0; i <= 5; i++) q.hoop(2.24, 0.1, { ry: 90, x: -len / 2 + (i * len) / 5, y: -2.24, c: i === 2 || i === 3 ? CORAL : '#a89a80', n: 20 });
      q.box(0.1, 1.5, 2.6, { x: len / 2 + 0.02, c: DARK }).windows(2.2, 0.3, 5, 1, { x: len / 2 + 0.08, y: 1.55, ry: 90, c: LAMP });
    });
  }
  k.at({ x: 0.5, z: 6 }, (q) => {
    q.cyl(0.7, 1.0, 5, { n: 10, c: CEMENT }).cyl(1.8, 1.2, 0.8, { y: 5, n: 10, smooth: false, c: BONE }).cyl(1.9, 1.8, 0.7, { y: 5.8, n: 10, smooth: false, c: '#8fe0d0', glow: 0.5 }).cyl(1.5, 2.0, 0.4, { y: 6.5, n: 10, smooth: false, c: CORAL }).beam([0, 6.8, 0], [0, 8.6, 0], 0.08, { c: DARK });
  });
  for (let i = 0; i < 3; i++) k.ball(1.1, { x: 12.4, z: -4 + i * 2.7, y: 0.9, c: BONE, n: 14 }).cyl(1.12, 1.12, 0.2, { x: 12.4, z: -4 + i * 2.7, y: 1.9, c: MUSTARD, n: 14, ao: 0 }).cyl(0.7, 0.9, 1.0, { x: 12.4, z: -4 + i * 2.7, c: DARK, n: 8 });
  ctx.mesh(k, { x, y, z }, { glow: 2.6 });
  if (ctx.near) ctx.plume({ x: x + 7, z: z + 1, y: y + 1, color: '#ece6da', n: 12, height: 1.6, size: [0.5, 2.2], spread: 2, alpha: 0.3, drift: [1.2, 0.5], life: 6 });
}

/** The blue steel gate where the highway runs into the mountain. */
export function blueGate(ctx: WorldCtx, x: number, z: number, ry: number): void {
  const y = ctx.h(x, z) - 0.2;
  const k = ctx.kit(CEMENT);
  k.box(12.5, 7.6, 5, { z: -1.9, c: '#9a9183', top: 0.9 }).box(11.6, 0.8, 5.2, { z: -1.6, y: 7.2, c: '#7f776b' });
  k.box(7.4, 5.9, 0.2, { z: 0.72, c: '#a8d8ff', glow: 1.3, ao: 0 });
  for (const s of [1, -1]) {
    k.box(1.5, 6.6, 1.6, { x: s * 4.5, z: 0.9, c: BONE, top: 0.86 });
    [MUSTARD, CORAL, RUST].forEach((c, i) => k.box(1.44, 0.3, 1.62, { x: s * 4.5, z: 0.92, y: 4.6 - i * 0.3, c, ao: 0 }));
    k.ball(0.26, { x: s * 4.5, z: 1.4, y: 6.7, c: '#8fd0ff', glow: 3, n: 8 });
  }
  k.box(10.8, 0.95, 1.9, { z: 0.8, y: 6.0, c: BONE }).box(6.4, 0.5, 0.1, { z: 1.8, y: 6.24, c: AZURE, glow: 0.5, ao: 0 });
  const leaf = (q: Kit, dir: number) => {
    q.box(3.7, 5.8, 0.55, { x: dir * 1.85, c: AZURE });
    for (let i = 0; i < 4; i++) q.box(3.6, 0.26, 0.2, { x: dir * 1.85, y: 0.6 + i * 1.45, z: 0.32, c: '#2a588c' });
    q.beam([dir * 0.2, 0.5, 0.36], [dir * 3.5, 5.3, 0.36], 0.24, { c: '#5f98d6' }).beam([dir * 3.5, 0.5, 0.36], [dir * 0.2, 5.3, 0.36], 0.24, { c: '#5f98d6' });
  };
  k.at({ x: -3.75, z: 1.1, ry: 0 }, (q) => leaf(q, 1));
  k.at({ x: 3.75, z: 1.1, ry: 52 }, (q) => leaf(q, -1));
  ctx.mesh(k, { x, y, z, ry }, { glow: 2.6 });
  if (ctx.near) {
    const a = (ry * Math.PI) / 180;
    ctx.glow({ x: x + Math.sin(a) * 2.4, z: z + Math.cos(a) * 2.4, y: y + 3, color: '#8fcaff', size: 9, power: 0.4 });
  }
}

/** Terraced seaside hotel in a crescent, awnings in the house colours. Opens towards its own +z. */
export function resort(ctx: WorldCtx, x: number, z: number, ry: number): void {
  const k = ctx.kit('#ece2cc');
  const y = ctx.h(x, z) - 0.2;
  const R = 8.5;
  for (let f = 0; f < 5; f++)
    for (let i = -5; i <= 5; i++) {
      if (Math.abs(i) > 5 - Math.floor(f * 0.8)) continue;
      k.at({ ry: i * 9 }, (q) => {
        const zz = -R - f * 0.55;
        q.box(1.5 + f * 0.09, 0.95, 2.6, { z: zz, y: f * 1.02, c: '#ece2cc' });
        q.box(1.56 + f * 0.09, 0.12, 3.1, { z: zz + 0.2, y: f * 1.02 + 0.92, c: '#d8ccb2' });
        q.face([[-0.7, f * 1.02 + 0.92, zz + 1.35], [-0.7, f * 1.02 + 0.66, zz + 1.95], [0.7, f * 1.02 + 0.66, zz + 1.95], [0.7, f * 1.02 + 0.92, zz + 1.35]], { c: [CORAL, MUSTARD, TEAL][(i + 5) % 3] });
        q.windows(1.2, 0.5, 2, 1, { z: zz + 1.32, y: f * 1.02 + 0.2, c: (i * 3 + f) % 4 ? '#5a6a70' : LAMP, glow: (i * 3 + f) % 4 ? 0 : 1.4 });
      });
    }
  k.at({ z: -R - 2.4, y: 5 }, (q) => q.box(3.4, 1.2, 0.3, { c: AZURE, y: 0.8 }).beam([-1.4, 0, 0], [-1.4, 1, 0], 0.12, { c: DARK }).beam([1.4, 0, 0], [1.4, 1, 0], 0.12, { c: DARK }).box(2.8, 0.26, 0.1, { c: BONE, y: 1.3, z: 0.2, glow: 1, ao: 0 }));
  ctx.mesh(k, { x, y, z, ry }, { glow: 2.4 });
}
