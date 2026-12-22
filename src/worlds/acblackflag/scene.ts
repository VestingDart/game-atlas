import { AdditiveBlending, BufferAttribute, DoubleSide, Group, Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { Kit, mulberry } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { brig, type P3 } from './ship';

const STONE = '#b7a684';
const STONE2 = '#968468';
const WOOD = '#6b4a30';
const PLANK = '#8a6a45';
const ROOF = '#a8432a';
const WIN = '#ffb65c';
const THATCH = '#a5833f';

/** 0 at noon, 1 in the storm, read from the light so that it follows the mood change. */
const storm = (ctx: WorldCtx) => Math.min(1, Math.max(0, (1.4 - ctx.air.uSunColor.value.g) / 0.6));

/** Whitish water on the surface: wakes and bow waves. */
function foam(ctx: WorldCtx, tris: P3[], opacity: number): Mesh {
  const k = new Kit();
  k.tris(tris, { c: '#cfeeea', ao: 0 });
  return ctx.mesh(k, {}, { opacity, side: DoubleSide, paint: 0.9 });
}

/** A wake behind a ship of length L, in ship coordinates: loose patches of foam that thin out. */
function wake(ctx: WorldCtx, g: Group, L: number): void {
  const r = mulberry(Math.round(L * 77));
  const dense: P3[] = [];
  const thin: P3[] = [];
  const patch = (out: P3[], x: number, z: number, rx: number, rz: number) => {
    const n = 6;
    const pts: P3[] = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.283;
      const k = 0.55 + r() * 0.7;
      return [x + Math.sin(a) * rx * k, 0.05 + r() * 0.01, z + Math.cos(a) * rz * k];
    });
    for (let i = 0; i < n; i++) out.push([x, 0.06, z], pts[i]!, pts[(i + 1) % n]!);
  };
  // churned water astern
  for (let i = 0; i < 70; i++) {
    const f = (i / 70) ** 1.1;
    patch(f < 0.35 ? dense : thin, (r() - 0.5) * L * (0.16 + f * 0.3), -L * 0.45 - f * L * 1.1, L * 0.03 * (1 - f * 0.5), L * 0.06 * (1 - f * 0.4));
  }
  // the bow wave, running out to both sides
  for (const side of [1, -1])
    for (let i = 0; i < 34; i++) {
      const f = i / 34;
      patch(f < 0.4 ? dense : thin, side * L * (0.03 + 0.42 * f ** 0.8) + (r() - 0.5) * L * 0.025, L * 0.52 - f * L * 1.15, L * 0.028 * (1 - f * 0.6), L * 0.045 * (1 - f * 0.4));
    }
  g.add(foam(ctx, dense, 0.7), foam(ctx, thin, 0.38));
}

/** Black flag with our own mark: a pale skull over two sabres. It flaps. */
function flag(ctx: WorldCtx, g: Object3D, at: P3, w: number): void {
  const k = new Kit();
  const h = w * 0.66;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * w;
    const b = ((i + 1) / n) * w;
    k.face([[0, 0, a], [0, h, a], [0, h, b], [0, 0, b]], { c: '#121013', ao: 0 });
  }
  for (const s of [1, -1]) {
    const x = s * w * 0.012;
    const cz = w * 0.5;
    const disc = (y: number, z: number, r: number, c: string, dx = 0) => k.face(Array.from({ length: 9 }, (_, i) => [x + dx * s, y + Math.cos((i / 9) * 6.283) * r, z - Math.sin((i / 9) * 6.283) * r * s] as P3), { c, ao: 0 });
    for (const d of [1, -1]) k.beam([x, h * 0.16, cz - d * w * 0.3], [x, h * 0.6, cz + d * w * 0.3], w * 0.035, { c: '#d8d2c2' });
    disc(h * 0.63, cz, h * 0.21, '#efe9d8', 0.01);
    disc(h * 0.45, cz, h * 0.11, '#efe9d8', 0.012);
    for (const d of [1, -1]) disc(h * 0.62, cz + d * h * 0.085, h * 0.06, '#121013', 0.03);
  }
  const geo = k.build();
  const m = ctx.mesh(geo, {}, { side: DoubleSide, paint: 0.3 });
  m.position.set(...at);
  g.add(m);
  const p = geo.getAttribute('position') as BufferAttribute;
  const rest = Float32Array.from(p.array);
  ctx.tick((t) => {
    for (let i = 0; i < p.count; i++) {
      const z = rest[i * 3 + 2]!;
      const f = z / w;
      p.setX(i, rest[i * 3]! + Math.sin(f * 7 - t * 5) * w * 0.09 * f);
      p.setY(i, rest[i * 3 + 1]! + Math.sin(f * 4 - t * 4) * w * 0.04 * f - f * f * w * 0.07);
    }
    p.needsUpdate = true;
    geo.computeBoundingSphere();
  });
}

/** A brig on the water that rides the swell. */
function ship(ctx: WorldCtx, o: { x: number; z: number; ry: number; L: number; flag?: boolean; sail?: string; seam?: string; band?: string; fine?: boolean; ensign?: string; wake?: boolean }): { g: Group; ports: P3[] } {
  const b = brig({ L: o.L, fine: o.fine ?? false, sail: o.sail, seam: o.seam, band: o.band });
  const g = new Group();
  g.add(ctx.mesh(b.hull, {}, { paint: 0.55, glow: 2.4 }), ctx.mesh(b.sails, {}, { side: DoubleSide, thin: 0.55, paint: 0.3 }));
  if (o.flag) flag(ctx, g, [b.truck[0], b.truck[1], b.truck[2]], o.L * 0.24);
  else if (o.ensign) {
    const k = new Kit();
    k.box(0.02, o.L * 0.07, o.L * 0.13, { c: o.ensign, z: o.L * 0.065, ao: 0 });
    const m = ctx.mesh(k, {}, { side: DoubleSide });
    m.position.set(...b.truck);
    g.add(m);
  }
  if (o.wake !== false && ctx.near) wake(ctx, g, o.L);
  g.position.set(o.x, 0, o.z);
  g.rotation.order = 'YXZ';
  g.rotation.y = (o.ry * Math.PI) / 180;
  ctx.put(g, true);
  const phase = o.x * 0.7;
  ctx.tick((t) => {
    g.position.y = Math.sin(t * 0.9 + phase) * o.L * 0.008;
    g.rotation.x = Math.sin(t * 0.7 + phase) * 0.018;
    g.rotation.z = Math.sin(t * 0.55 + phase * 2) * 0.03;
  });
  return { g, ports: b.ports };
}

/** Little colonial houses, a handful of kinds, scattered in one go. */
function houses(ctx: WorldCtx, o: { x: number; z: number; r: number; n: number; walls: string[]; roofs: string[]; size: number; seed: number; keep?: (x: number, z: number) => boolean; ry?: number }): void {
  const r = mulberry(o.seed);
  const kits = o.walls.map((c, i) => {
    const k = new Kit();
    const tall = i % 2 ? 0.62 : 0.46;
    k.box(0.9, tall, 0.66, { c }).roof(1.02, 0.34, 0.82, { c: o.roofs[i % o.roofs.length]!, y: tall, hip: i % 3 ? 0 : 0.35 });
    k.windows(0.75, tall, 3, i % 2 ? 2 : 1, { z: 0.335, c: '#3a2a20', glow: 0, size: 0.11 });
    k.windows(0.75, tall, 3, i % 2 ? 2 : 1, { z: -0.335, ry: 180, c: '#3a2a20', glow: 0, size: 0.11 });
    if (i % 3 === 0) k.box(0.1, 0.22, 0.1, { c: '#8a6a58', x: 0.28, y: tall + 0.12 });
    return k;
  });
  const lists: { x: number; z: number; y: number; ry: number; s: number }[][] = kits.map(() => []);
  const taken: [number, number][] = [];
  const n = ctx.near ? o.n : Math.round(o.n * 0.3);
  for (let i = 0; taken.length < n && i < n * 30; i++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * o.r;
    const x = o.x + Math.cos(a) * d;
    const z = o.z + Math.sin(a) * d;
    const s = o.size * (0.8 + r() * 0.45) * (ctx.near ? 1 : 1.5);
    if (!ctx.dry(x, z) || (o.keep && !o.keep(x, z)) || taken.some(([p, q]) => Math.hypot(p - x, q - z) < o.size * 0.95)) continue;
    taken.push([x, z]);
    lists[Math.floor(r() * kits.length)]!.push({ x, z, y: -0.04, ry: (o.ry ?? 0) + (r() > 0.5 ? 90 : 0) + (r() - 0.5) * 16, s });
  }
  kits.forEach((k, i) => lists[i]!.length && ctx.instances(k, lists[i]!));
}

/** A jetty on posts from the shore towards dir. */
function jetty(ctx: WorldCtx, x: number, z: number, ry: number, len: number): void {
  const k = new Kit();
  for (let i = 0; i < len / 0.22; i++) k.box(0.55, 0.05, 0.2, { c: i % 2 ? PLANK : '#7a5c3c', y: 0.18, z: i * 0.22 });
  for (let i = 0; i <= len; i += 0.6) for (const s of [1, -1]) k.cyl(0.04, 0.045, 0.8, { c: WOOD, x: s * 0.27, y: -0.5, z: i, n: 5 });
  ctx.mesh(k, { x, z, ry });
}

/** Walks from (x, z) towards dir (degrees) until the water begins. */
function shore(ctx: WorldCtx, x: number, z: number, ry: number): [number, number] {
  const dx = Math.sin((ry * Math.PI) / 180);
  const dz = Math.cos((ry * Math.PI) / 180);
  let d = 0;
  while (d < 12 && ctx.h(x + dx * d, z + dz * d) > 0.08) d += 0.15;
  return [x + dx * d, z + dz * d];
}

/** Ribs of a ship that did not make it. */
function wreck(ctx: WorldCtx, x: number, z: number, ry: number, s: number): void {
  const k = new Kit();
  k.beam([0, 0.15, -1.3], [0, 0.2, 1.2], 0.14, { c: '#4a3626' }).beam([0, 0.2, 1.2], [0, 0.9, 1.65], 0.12, { c: '#4a3626' });
  for (let i = 0; i < 7; i++) {
    const zz = -1.1 + i * 0.37;
    const h = 0.75 - ((i * 0.37) % 0.4);
    for (const side of [1, -1]) if (side > 0 || i % 3 !== 1) k.tube([[0, 0.15, zz], [side * 0.45, 0.28, zz], [side * 0.55, h, zz]], 0.045, { c: i % 2 ? '#5c4430' : '#705640', n: 4 });
  }
  for (let j = 0; j < 3; j++) k.beam([0.52, 0.3 + j * 0.12, -1.0], [0.5, 0.3 + j * 0.13, 0.4 - j * 0.3], 0.09, { c: '#62492f' });
  k.beam([-0.2, 0.2, -0.2], [-1.2, 1.5, 0.3], 0.09, { c: '#4a3626' });
  k.face([[-1.15, 1.4, 0.28], [-0.5, 0.65, 0.0], [-0.55, 1.25, -0.35]], { c: '#cfc4a8', ao: 0 }).face([[-1.15, 1.4, 0.28], [-0.55, 1.25, -0.35], [-0.5, 0.65, 0.0]], { c: '#cfc4a8', ao: 0 });
  ctx.mesh(k, { x, z, ry, s, y: Math.max(-0.1, ctx.h(x, z) - 0.1), rz: 9 });
}

/** A squat stone fort with bastions, cannon and a flag. */
function fort(k: Kit, r: number, h: number, ensign: string): void {
  const pts = [0, 1, 2, 3, 4].map((i) => [Math.sin((i / 5) * 6.283) * r, Math.cos((i / 5) * 6.283) * r] as const);
  k.slab(pts, h * 0.75, { c: STONE2 });
  k.at({ y: h * 0.75 }, () => k.wall(pts, h * 0.3, r * 0.14, { closed: true, c: STONE }));
  for (const [x, z] of pts) {
    k.tower(r * 0.24, h * 1.15, { x: x * 1.04, z: z * 1.04, c: STONE, n: 7, merlons: 6, flare: 1.1 });
  }
  pts.forEach(([x, z], i) => {
    const [x2, z2] = pts[(i + 1) % 5]!;
    const mx = (x + x2) / 2;
    const mz = (z + z2) / 2;
    const ry = (Math.atan2(mx, mz) * 180) / Math.PI;
    k.at({ x: mx, y: h * 0.45, z: mz, ry }, () => k.box(r * 0.12, r * 0.09, r * 0.02, { c: '#171210', z: 0.01, ao: 0 }).tube([[0, r * 0.04, -r * 0.05], [0, r * 0.04, r * 0.14]], r * 0.026, { c: '#1d1a17' }));
  });
  k.box(r * 0.7, h * 0.55, r * 0.55, { c: '#d6c49c', y: h * 0.75 }).roof(r * 0.82, h * 0.36, r * 0.68, { c: ROOF, y: h * 1.3, hip: 0.4 });
  k.beam([r * 0.2, h * 1.3, 0], [r * 0.2, h * 2.5, 0], r * 0.035, { c: WOOD });
  k.box(r * 0.5, h * 0.36, 0.03, { c: ensign, x: r * 0.46, y: h * 2.1, ao: 0 }).box(r * 0.5, h * 0.07, 0.04, { c: '#e8dfc8', x: r * 0.46, y: h * 2.245, ao: 0 });
}

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;

  // ---- the hero: our brig under full sail, seen from the quarter
  ship(ctx, { x: -13.5, z: 25, ry: 122, L: 15.5, flag: true, fine: near });

  // ---- Havanna: red roofs, the cathedral and the fortress at the harbour mouth
  {
    const x = -23.6;
    const z = -15.2;
    const c = new Kit();
    c.box(1.5, 1.15, 2.2, { c: '#d9c49a' }).roof(2.3, 0.6, 1.72, { c: ROOF, y: 1.15, ry: 90 });
    for (const [s, h, w] of [[-1, 2.5, 0.72], [1, 2.05, 0.6]] as const) {
      const tx = s * 0.95;
      c.box(w, h, w, { c: '#cdb587', x: tx, z: 1.0 }).box(w * 1.14, 0.09, w * 1.14, { c: '#e4d6b4', x: tx, y: h, z: 1.0 });
      c.box(w * 0.74, 0.5, w * 0.74, { c: '#d9c49a', x: tx, y: h + 0.09, z: 1.0 }).windows(w * 0.6, 0.4, 2, 1, { x: tx, y: h + 0.13, z: 1.0 + w * 0.375, c: WIN });
      c.ball(w * 0.42, { c: ROOF, x: tx, y: h + 0.59, z: 1.0, half: true, n: 10 }).spire(0.05, 0.4, 6, { c: '#d8b45a', x: tx, y: h + 0.59 + w * 0.4, z: 1.0 });
    }
    // baroque gable with door and rose window
    c.extrude([[-0.62, 0], [0.62, 0], [0.62, 1.3], [0.4, 1.35], [0.3, 1.7], [0, 1.95], [-0.3, 1.7], [-0.4, 1.35], [-0.62, 1.3]], 0.14, { c: '#e2cfa4', z: 1.14 });
    c.box(0.34, 0.55, 0.04, { c: '#4a2f1e', z: 1.22 }).hoop(0.15, 0.035, { c: '#8a6a45', y: 0.9, z: 1.22 });
    c.windows(0.22, 0.22, 1, 1, { y: 0.94, z: 1.22, c: WIN, size: 0.14 });
    ctx.mesh(c, { x, z: z - 0.4, s: 1.25, ground: true, y: -0.05 }, { glow: 2 });
    houses(ctx, { x, z: z + 0.3, r: 4.2, n: 95, size: 0.62, seed: 11, walls: ['#e6d3a8', '#d99a6c', '#e9e0c6', '#9fb8a8', '#d8b35f', '#cf8a72'], roofs: [ROOF, '#97381f', '#bb5530'], keep: (px, pz) => Math.hypot(px - x, pz - z + 0.4) > 1.9 });
    // the fortress on its rock, out at the point
    const [fx, fz] = shore(ctx, x - 1.5, z, 228);
    const f = new Kit();
    f.rock(1.9, { c: '#8a7a5e', y: -1.1, squash: 0.55, seed: 3 });
    f.at({ y: 0.25 }, () => fort(f, 1.6, 0.95, '#a82c20'));
    f.tower(0.34, 2.8, { x: -0.7, y: 0.9, z: 0.7, c: '#e0d2ac', n: 10, merlons: 7 });
    f.cyl(0.2, 0.2, 0.34, { c: '#ffd27a', x: -0.7, y: 3.75, z: 0.7, glow: 1, n: 8 }).cone(0.3, 0.34, { c: ROOF, x: -0.7, y: 4.08, z: 0.7, n: 8 });
    ctx.mesh(f, { x: fx + 0.5, z: fz - 0.6, s: 1.1 }, { glow: 2.5 });
    const [hx, hz] = shore(ctx, x + 1.5, z, 10);
    jetty(ctx, hx, hz - 0.3, 6, 2.8);
    if (near) {
      ship(ctx, { x: hx + 2.6, z: hz - 2.6, ry: 105, L: 3.2, ensign: '#a82c20', wake: false });
      ship(ctx, { x: hx - 1.8, z: hz - 3.4, ry: 80, L: 2.4, ensign: '#d8b45a', wake: false });
    }
  }

  // ---- Kingston: red brick, a windmill and cane
  {
    const x = 11.5;
    const z = 25;
    houses(ctx, { x, z: z + 0.1, r: 2.7, n: 48, size: 0.6, seed: 23, walls: ['#b0624a', '#e8e0cc', '#a9553f', '#d9cba6'], roofs: ['#5c5a58', '#7c3a2a', '#4e5560'] });
    const g = new Kit();
    // great house with veranda
    g.box(2.1, 0.12, 1.4, { c: STONE }).box(1.6, 0.75, 0.9, { c: '#efe6d0', y: 0.12 }).roof(2.2, 0.55, 1.5, { c: '#8a3b28', y: 0.87, hip: 0.4 });
    for (let i = 0; i < 8; i++) g.cyl(0.035, 0.035, 0.75, { c: '#f4ecd8', x: -0.95 + i * 0.27, y: 0.12, z: 0.62, n: 6 });
    g.windows(1.4, 0.55, 5, 1, { y: 0.2, z: 0.46, c: WIN });
    ctx.mesh(g, { x: 7, z: 23.4, ry: 8, s: 1.15, ground: true, y: -0.05 }, { glow: 2 });
    // the sugar mill
    const m = new Kit();
    m.lathe([[0.62, 0], [0.45, 1.4], [0.4, 1.8]], { c: '#cbb88e', n: 10 }).cone(0.52, 0.6, { c: '#6b4a30', y: 1.8, n: 10 }).box(0.24, 0.45, 0.1, { c: '#3a2618', z: 0.58 });
    ctx.mesh(m, { x: 5.2, z: 25.4, ground: true, y: -0.05 });
    const w = new Kit();
    for (let i = 0; i < 4; i++)
      w.at({ rz: i * 90 + 45 }, () => {
        w.box(0.07, 1.45, 0.05, { c: WOOD, ao: 0 }).box(0.34, 1.0, 0.02, { c: '#e6dcc0', x: 0.18, y: 0.4, ao: 0 });
      });
    w.cyl(0.11, 0.11, 0.3, { c: '#3a2618', rx: 90, z: -0.2 });
    const wm = ctx.mesh(w, { x: 5.2, z: 26.05, y: ctx.h(5.2, 25.4) + 1.65 }, { side: DoubleSide });
    ctx.tick((t) => (wm.rotation.z = t * 0.7));
    const [jx, jz] = shore(ctx, x + 1, z, 8);
    jetty(ctx, jx, jz - 0.3, 8, 2.6);
    const f = new Kit();
    fort(f, 1.0, 0.7, '#8f2030');
    const [kx, kz] = shore(ctx, x + 2.5, z, 60);
    ctx.mesh(f, { x: kx - 0.7, z: kz - 0.4, y: 0.1 });
    if (near) {
      ship(ctx, { x: jx + 2.4, z: jz + 2.3, ry: 255, L: 3.4, ensign: '#8f2030', wake: false });
      ctx.plume({ x: 7.9, z: 22.9, y: 1.6, ground: true, color: '#cfc6b4', n: 12, height: 2.6, size: [0.2, 0.9], alpha: 0.4 });
    }
  }

  // ---- Nassau: shacks, tents, the tavern, wrecks on the beach
  {
    const x = 10;
    const z = -25;
    const t = new Kit();
    t.box(2.0, 0.85, 1.1, { c: '#7d5c3c' }).roof(2.35, 0.65, 1.55, { c: THATCH, y: 0.85 });
    t.box(2.2, 0.06, 0.6, { c: PLANK, y: 0.55, z: 0.8 }).box(2.3, 0.05, 0.75, { c: '#9c7c3c', y: 0.85, z: 0.85, rx: 14 });
    for (const s of [-1, 0, 1]) t.cyl(0.04, 0.04, 0.85, { c: WOOD, x: s * 1.0, z: 1.1, n: 5 });
    t.windows(1.6, 0.45, 4, 1, { y: 0.15, z: 0.56, c: WIN });
    t.beam([-1.0, 0.9, 0], [-1.0, 2.7, 0], 0.06, { c: WOOD }).box(0.8, 0.48, 0.03, { c: '#141014', x: -0.6, y: 2.2, ao: 0 }).ball(0.11, { c: '#e8e0cc', x: -0.6, y: 2.33, n: 7 });
    ctx.mesh(t, { x: x - 0.3, z: z - 0.2, ry: -8, s: 1.2, ground: true, y: -0.05 }, { glow: 2.4 });
    houses(ctx, { x, z, r: 3.2, n: 34, size: 0.56, seed: 37, walls: ['#7d5c3c', '#94704a', '#66492f', '#a58358'], roofs: [THATCH, '#8c6e34', '#6b5230'], keep: (px, pz) => Math.hypot(px - x + 0.3, pz - z + 0.2) > 1.6 });
    // old stone battery above the harbour
    const b = new Kit();
    b.wall([[-1.5, 0.3], [-0.6, -0.35], [0.6, -0.35], [1.5, 0.3]], 0.6, 0.3, { c: STONE2 }).tower(0.42, 0.95, { x: -1.6, z: 0.4, c: STONE2, n: 8, merlons: 5 });
    ctx.mesh(b, { x: x + 1.8, z: z - 2, ry: 20, ground: true, y: -0.1 });
    // tents of old sail
    const tent = new Kit();
    tent.roof(0.75, 0.48, 0.65, { c: '#e0d2ae' }).beam([-0.45, 0.48, 0], [0.45, 0.48, 0], 0.04, { c: WOOD });
    if (near) ctx.instances(tent, [[7.3, -23.9, 20], [8.3, -23.6, -35], [12.7, -24.2, 70], [12.2, -26.6, 10], [6.8, -25.7, 100]].map(([px, pz, ry]) => ({ x: px!, z: pz!, y: -0.03, ry: ry! })));
    const [sx, sz] = shore(ctx, x, z, 0);
    wreck(ctx, sx + 2.4, sz + 0.5, 70, 1.05);
    const [ex, ez] = shore(ctx, x + 1, z + 0.5, 55);
    wreck(ctx, ex - 0.45, ez - 0.35, 140, 1.0);
    wreck(ctx, ...shore(ctx, x - 1, z, -70), 20, 0.85);
    jetty(ctx, ...shore(ctx, x, z + 0.6, 12), 8, 2.2);
    ctx.fire({ x: 8.9, z: -23.6, size: 0.35 });
    ctx.fire({ x: 11.6, z: -25.9, size: 0.3 });
    if (near) {
      ship(ctx, { x: 6.5, z: -18.8, ry: 60, L: 3.6, sail: '#cdbb94', wake: false });
      ship(ctx, { x: 14.5, z: -21.5, ry: -40, L: 2.6, sail: '#b9a27c', wake: false });
    }
  }

  // ---- Tulum: stepped temple on the cliff
  {
    const x = -39.3;
    const z = 6;
    const y = ctx.h(x - 0.5, z);
    const k = new Kit();
    const s1 = '#cfc3a2';
    const s2 = '#b3a684';
    k.box(3.3, 0.45, 2.8, { c: s2, top: 0.94 }).box(2.7, 0.45, 2.25, { c: s1, y: 0.45, top: 0.93 }).box(2.1, 0.45, 1.7, { c: s2, y: 0.9, top: 0.92 });
    for (let i = 0; i < 9; i++) k.box(0.8, 0.15, 0.18, { c: '#ddd3b4', y: i * 0.15, z: 1.8 - i * 0.12 });
    k.box(1.35, 0.72, 1.0, { c: s1, y: 1.35 }).box(1.5, 0.1, 1.14, { c: '#a9552f', y: 2.07 }).box(1.38, 0.3, 1.02, { c: s1, y: 2.17, top: 1.1 }).box(1.55, 0.1, 1.18, { c: s2, y: 2.47 });
    for (const dx of [-0.34, 0, 0.34]) k.box(0.2, 0.46, 0.04, { c: '#241a12', x: dx, y: 1.35, z: 0.51, ao: 0 });
    for (const dx of [-0.17, 0.17]) k.cyl(0.04, 0.045, 0.46, { c: '#e2d8ba', x: dx, y: 1.35, z: 0.54, n: 6 });
    ctx.mesh(k, { x, z, y: y - 0.1, ry: 90, s: 1.2 });
    const t = new Kit();
    t.box(1.0, 0.3, 0.9, { c: s2 }).box(0.75, 0.6, 0.65, { c: s1, y: 0.3 }).box(0.9, 0.14, 0.8, { c: s2, y: 0.9 }).box(0.22, 0.38, 0.04, { c: '#241a12', y: 0.3, z: 0.33, ao: 0 });
    ctx.mesh(t, { x: x + 0.6, z: z - 2.6, ry: 65, ground: true, y: -0.05 });
    ctx.mesh(t, { x: x + 0.9, z: z + 2.5, ry: 115, s: 0.8, ground: true, y: -0.05 });
    const w = new Kit();
    w.wall([[x + 0.8, z - 3.6], [x - 2.6, z - 3.4], [x - 2.7, z + 3.3], [x + 0.7, z + 3.5]], 0.4, 0.26, { c: s2, y: y - 0.1 });
    ctx.mesh(w, {});
    if (near) {
      ctx.fire({ x: x + 2.1, z: z - 0.5, y: 0.1, size: 0.3 });
      ctx.fire({ x: x + 2.1, z: z + 0.6, y: 0.1, size: 0.3 });
    }
  }

  // ---- Kap Bonavista, Andreas Island, Great Inagua, Long Bay
  {
    {
      const [wx, wz] = shore(ctx, -32.8, -6.5, -20);
      wreck(ctx, wx + 0.35, wz - 0.9, 115, 1.35);
    }
    ctx.fire({ x: -32.2, z: -7.3, size: 0.4 });
    ctx.plume({ x: -32.2, z: -7.3, y: 0.4, ground: true, color: '#8d857a', n: 14, height: 4, size: [0.3, 1.3], alpha: 0.4 });

    const a = new Kit();
    fort(a, 1.55, 0.9, '#a82c20');
    ctx.mesh(a, { x: 22, z: -18.1, ry: 20, ground: true, y: -0.1 });

    const g = new Kit();
    g.box(1.9, 0.14, 1.2, { c: STONE }).box(1.5, 0.95, 0.85, { c: '#e6d6ae', y: 0.14 }).roof(1.75, 0.55, 1.15, { c: ROOF, y: 1.09, hip: 0.3 });
    g.box(1.8, 0.05, 0.4, { c: WOOD, y: 0.58, z: 0.6 });
    for (let i = 0; i < 6; i++) g.cyl(0.03, 0.03, 0.9, { c: '#f4ecd8', x: -0.82 + i * 0.328, y: 0.14, z: 0.74, n: 6 });
    g.windows(1.3, 0.8, 5, 2, { y: 0.17, z: 0.435, c: WIN, size: 0.1 });
    g.box(0.55, 1.5, 0.55, { c: '#dfcc9e', x: -0.95, y: 0.14 }).spire(0.45, 0.5, 4, { c: ROOF, x: -0.95, y: 1.64, ry: 45 });
    ctx.mesh(g, { x: 30, z: -5, s: 1.2, ground: true, y: -0.05 }, { glow: 2 });
    houses(ctx, { x: 30.5, z: -4, r: 3, n: 12, size: 0.5, seed: 51, walls: ['#d9c49a', '#94704a', '#e9e0c6'], roofs: [ROOF, THATCH], keep: (px, pz) => Math.hypot(px - 30, pz + 5) > 1.7 });
    const [ix, iz] = shore(ctx, 30, -4.5, 6);
    jetty(ctx, ix, iz - 0.3, 5, 2.4);
    if (near) for (const [dx, dz, ry] of [[-2.4, 2.4, 70], [2.2, 3, -60], [0.3, 4.6, 100]] as const) ship(ctx, { x: ix + dx, z: iz + dz, ry, L: 2.5, ensign: '#141014', wake: false });

    houses(ctx, { x: 28.5, z: 30, r: 2.2, n: 12, size: 0.55, seed: 61, walls: ['#7d5c3c', '#94704a'], roofs: [THATCH, '#8c6e34'] });
    jetty(ctx, ...shore(ctx, 29.3, 30.4, 10), 10, 1.8);
    const c = new Kit();
    for (const r of [45, -45]) c.box(1.1, 0.04, 0.2, { c: '#b3261a', ry: r, ao: 0 });
    c.box(0.5, 0.26, 0.34, { c: '#6b4428', x: 0.8 }).box(0.52, 0.12, 0.36, { c: '#d2a646', x: 0.8, y: 0.26, glow: 0.4 });
    ctx.mesh(c, { x: 27, z: 30.6, ground: true, y: 0.03 });
    if (near) ctx.fire({ x: 27.8, z: 29.4, size: 0.3 });
  }

  // ---- the observatory: a stone dome in the jungle, its rings still turning
  {
    const x = 2;
    const z = 21.5;
    const y = ctx.h(x, z);
    const k = new Kit();
    k.cyl(1.55, 1.75, 0.55, { c: '#6f7564', n: 10, smooth: false }).cyl(1.2, 1.3, 0.35, { c: '#868b76', y: 0.55, n: 10, smooth: false });
    k.ball(0.95, { c: '#9a9c84', y: 0.85, half: true, n: 14 });
    k.ring(8, 1.45, (q) => q.box(0.24, 1.25, 0.2, { c: '#7d826d', y: 0.3, top: 0.55 }).box(0.08, 0.5, 0.02, { c: '#7ff2dc', y: 0.7, z: 0.1, glow: 1.2 }));
    k.ball(0.22, { c: '#b6fff0', y: 1.85, glow: 2, n: 10 });
    ctx.mesh(k, { x, z, y: y - 0.1 }, { glow: 2.6 });
    [1.25, 1.55].forEach((r, i) => {
      const h = new Kit();
      h.hoop(r, 0.05, { c: '#c9a65a', y: -r, n: 28, glow: 0.25 });
      const m = ctx.mesh(h, { x, z, y: y + 2.05 }, { gloss: 0.4 });
      m.rotation.order = 'YXZ';
      ctx.tick((t) => m.rotation.set(0.5 + i * 0.7, t * (0.35 - i * 0.6), 0));
    });
    ctx.glow({ x, y: y + 2.1, z, color: '#5cf0d0', size: 2.6, power: 0.45, pulse: 0.3 });
  }

  // ---- a Spanish fort that stands in the sea itself
  {
    const k = new Kit();
    k.cyl(2.0, 2.3, 1.4, { c: '#857456', y: -0.7, n: 12, smooth: false });
    k.at({ y: 0.6 }, () => fort(k, 1.9, 1.0, '#a82c20'));
    ctx.mesh(k, { x: -10, z: 6.5, ry: 12 }, { glow: 2 });
  }

  // ---- a fight at sea: two ships, broadside to broadside
  {
    const a = ship(ctx, { x: 16.5, z: 11.8, ry: 76, L: 5.6, ensign: '#141014', sail: '#d9ccae', fine: false });
    const b = ship(ctx, { x: 22.5, z: 16.6, ry: 82, L: 6.2, ensign: '#a82c20', band: '#8c2f22', sail: '#f0e8d4', fine: false });
    const flashes: Mesh[] = [];
    const muzzle = (g: Group, ports: P3[], side: number) => {
      ports
        .filter((p) => Math.sign(p[0]) === side)
        .filter((_, i) => i % 2 === 0)
        .forEach((p) => {
          const m = ctx.glow({ color: '#ffb048', size: 0.85, power: 1.9 });
          const core = new Mesh(new Kit().ball(0.1, { c: '#ffffff', n: 6 }).build(), new MeshBasicMaterial({ color: '#ffe6a8', transparent: true, blending: AdditiveBlending, depthWrite: false }));
          m.add(core);
          m.position.set(p[0] + side * 0.2, p[1], p[2]);
          g.add(m);
          flashes.push(m);
        });
    };
    // a lies north-west of b: a fires from starboard, b from port
    muzzle(a.g, a.ports, -1);
    muzzle(b.g, b.ports, 1);
    ctx.tick((t) =>
      flashes.forEach((m, i) => {
        const p = (t * 0.45 + i * 0.173 + 0.02) % 1;
        m.scale.setScalar(p < 0.16 ? 1.3 - p * 5 : 0.001);
      }),
    );
    for (const [x, z, s] of [[18, 13.4, 1], [19.8, 14.6, 1.25], [21, 15, 0.9], [16.8, 13, 0.8]] as const)
      ctx.plume({ x, z, y: 0.7, color: '#d8d4c8', n: 12, height: 1.8, size: [0.5 * s, 2.1 * s], alpha: 0.55, life: 6, drift: [1.4, -0.4] });
    ctx.plume({ x: 22.8, z: 16.4, y: 1.4, color: '#2e2a28', hot: '#ff8a2b', n: 18, height: 6, size: [0.4, 1.8], alpha: 0.65, drift: [2.2, 0.4] });
    if (near) {
      // shot falling short
      for (const [x, z] of [[20.5, 11], [15.5, 15.8], [24.5, 12.8]] as const) ctx.plume({ x, z, color: '#eef8f6', n: 8, height: 1.5, size: [0.2, 0.7], alpha: 0.7, life: 1.6, drift: [0, 0] });
    }
  }

  // ---- whales
  {
    const body = (breach: boolean) => {
      const k = new Kit();
      const path: P3[] = [[0, 0, -2.6], [0, 0.08, -1.9], [0, 0.15, -0.8], [0, 0.18, 0.4], [0, 0.15, 1.4], [0, 0.05, 2.1], [0, -0.04, 2.45]];
      const rad = [0.1, 0.24, 0.66, 0.84, 0.78, 0.56, 0.2];
      const at = (u: number) => {
        const f = u * (rad.length - 1);
        const i = Math.min(rad.length - 2, Math.floor(f));
        return rad[i]! + (rad[i + 1]! - rad[i]!) * (f - i);
      };
      k.tube(path, at, { c: '#27445c', n: 10 });
      // pale grooved belly
      k.tube([[0, -0.2, -0.6], [0, -0.3, 0.5], [0, -0.22, 1.5], [0, -0.1, 2.25]], (t) => 0.1 + 0.42 * Math.sin(Math.PI * (0.1 + t * 0.8)), { c: '#c9d4d2', n: 9 });
      for (const s of [1, -1]) {
        const fin: P3[] = [[s * 0.55, -0.15, 0.9], [s * 1.9, -0.55, 0.0], [s * 1.75, -0.5, -0.25], [s * 0.6, -0.2, 0.35]];
        k.face(fin, { c: '#31506a', ao: 0 }).face([...fin].reverse(), { c: '#cfd8d4', ao: 0 });
        const fl: P3[] = [[0, 0, -2.45], [s * 1.25, 0.05, -3.15], [s * 0.75, 0.04, -3.2], [0, 0, -2.9]];
        k.face(fl, { c: '#223c52', ao: 0 }).face([...fl].reverse(), { c: '#223c52', ao: 0 });
        k.ball(0.07, { c: '#0b1116', x: s * 0.62, y: 0.02, z: 1.7, n: 6 });
      }
      k.face([[0, 0.9, -0.5], [0, 1.2, -0.95], [0, 0.82, -1.0]], { c: '#223c52', ao: 0 }).face([[0, 0.9, -0.5], [0, 0.82, -1.0], [0, 1.2, -0.95]], { c: '#223c52', ao: 0 });
      return ctx.mesh(k, {}, { gloss: 0.45, paint: breach ? 0.7 : 0.5 });
    };
    // the leap: out of the sea, over, and back with a splash
    const g = new Group();
    g.position.set(-30, 0, 27);
    g.rotation.y = 1.9;
    const w = body(true);
    g.add(w);
    w.scale.setScalar(1.45);
    ctx.put(g, true);
    ctx.tick((t) => {
      const p = (t / 9 + 0.3) % 1;
      const u = Math.min(1, p / 0.6);
      w.position.set(0, Math.sin(u * Math.PI) * 3.4 - 1.6 - (p > 0.6 ? 4 : 0), (u - 0.5) * 3);
      w.rotation.set(-1.15 + u * 1.9, 0, Math.sin(u * 3) * 0.35);
    });
    if (near) {
      ctx.plume({ x: -31.4, z: 27.5, color: '#f4fbf8', n: 26, height: 1.6, size: [0.5, 1.9], alpha: 0.75, life: 2.2, spread: 0.9, drift: [0.2, 0.1] });
      for (const [x, z, ry, o] of [[-37, 36, 70, 0], [-33.5, 39, 80, 2], [36, -31, 200, 4]] as const) {
        const m = body(false);
        m.position.set(x, -0.45, z);
        m.rotation.y = (ry * Math.PI) / 180;
        ctx.tick((t) => {
          m.position.y = -0.5 + Math.sin(t * 0.6 + o) * 0.28;
          m.rotation.x = Math.cos(t * 0.6 + o) * 0.1;
        });
        ctx.plume({ x: x + Math.sin((ry * Math.PI) / 180) * 1.5, z: z + Math.cos((ry * Math.PI) / 180) * 1.5, y: 0.4, color: '#f4fbf8', n: 12, height: 2.4, size: [0.15, 0.8], alpha: 0.65, life: 2.4, drift: [0.3, 0] });
      }
    }
  }

  // ---- only when the storm blows: waterspout, lightning, rain
  if (near) {
    const spout = new Group();
    spout.position.set(-31, 0, 12);
    const layers: Mesh[] = [];
    const rad = (v: number) => 0.45 + 0.5 * v + 3.6 * v ** 4;
    for (let j = 0; j < 3; j++) {
      const k = new Kit();
      for (let a = 0; a < 5; a++) {
        const path: P3[] = [];
        for (let i = 0; i <= 26; i++) {
          const v = i / 26;
          const ang = (a / 5) * 6.283 + v * (7 + j * 2) + j;
          const r = rad(v) * (0.55 + j * 0.25);
          path.push([Math.cos(ang) * r + Math.sin(v * 4) * 1.1, v * 17, Math.sin(ang) * r]);
        }
        k.tube(path, (v) => 0.16 + 0.55 * v ** 2, { c: j === 0 ? '#e2eef0' : '#a9bfc6', n: 5 });
      }
      const m = ctx.mesh(k, {}, { opacity: 0.34 - j * 0.05, glow: 0 });
      spout.add(m);
      layers.push(m);
    }
    ctx.put(spout);
    const extras: Object3D[] = [
      spout,
      ctx.plume({ x: -31, z: 12, color: '#dcecea', n: 30, height: 2.4, size: [0.8, 3], alpha: 0.6, life: 2.4, spread: 1.4 }),
      ctx.plume({ x: -30, z: 12, y: 16.5, color: '#4a5660', n: 34, height: 1.2, size: [3, 8], alpha: 0.7, life: 12, spread: 3, drift: [2, 1] }),
    ];
    const rain = ctx.weather({ kind: 'rain', amount: 1.1, reach: 46, height: 24 });
    if (rain) extras.push(rain);
    // lightning
    const r = mulberry(5);
    const bolts = [[-4, -34], [27, -12], [-40, -16]].map(([bx, bz]) => {
      const k = new Kit();
      let p: P3 = [bx!, 22, bz!];
      for (let i = 1; i <= 9; i++) {
        const q: P3 = [bx! + (r() - 0.5) * 3.2, 22 - i * 2.4, bz! + (r() - 0.5) * 1.5];
        k.beam(p, q, 0.22 - i * 0.012, { c: '#e8f4ff', glow: 1.6 });
        if (i === 3 || i === 6) k.beam(q, [q[0] + (r() > 0.5 ? 2.6 : -2.6), q[1] - 3, q[2]], 0.09, { c: '#e8f4ff', glow: 1.2 });
        p = q;
      }
      const bolt = ctx.mesh(k, {}, { glow: 5, noHaze: true });
      const light = ctx.glow({ x: bx, y: 13, z: bz, color: '#a8c8ff', size: 12, power: 0.55 });
      return [bolt, light] as const;
    });
    ctx.tick((t) => {
      const on = storm(ctx) > 0.5;
      for (const e of extras) e.visible = on;
      layers.forEach((m, i) => (m.rotation.y = -t * (2.6 - i * 0.6)));
      spout.position.x = -31 + Math.sin(t * 0.15) * 1.5;
      bolts.forEach(([bolt, light], i) => {
        const p = (t * 0.31 + i * 0.37 + 0.05) % 1;
        const lit = on && (p < 0.1 || (p > 0.14 && p < 0.18));
        bolt.visible = light.visible = lit;
      });
    });
  }

  // ---- vegetation and sky
  ctx.plant('palm', { mask: 'palm', n: 1500, size: [0.8, 1.55], tint: ['#ffffff', '#e8f0c0', '#cfe6b0'], maxH: 2.6 });
  ctx.plant('jungle', { mask: 'jungle', n: 4200, size: [0.45, 0.95], tint: ['#ffffff', '#d5e8b8', '#b8d8a8'] });
  if (near) {
    const cane = new Kit();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      cane.tris([[Math.sin(a) * 0.12 - 0.03, 0, Math.cos(a) * 0.12], [Math.sin(a) * 0.12 + 0.03, 0, Math.cos(a) * 0.12], [Math.sin(a) * 0.22, 1, Math.cos(a) * 0.22]], { c: i % 2 ? '#a9b44a' : '#c6c464', ao: 0.4 });
    }
    ctx.plant(cane, { mask: 'cane', n: 900, size: [0.3, 0.45] });
  }
  ctx.plant('boulder', { n: 140, size: [0.2, 0.55], maxH: 0.6, tint: ['#d8ccb0'] });
  ctx.clouds({ y: 24, n: 9, reach: 80, hole: 0.88, size: 0.95, alpha: 0.8 });
  ctx.clouds({ y: 7, n: 10, reach: 170, hole: 0.82, size: 2.2, alpha: 0.85, speed: 0.3 });
  ctx.birds({ x: -13, y: 17, z: 22, n: 10, r: 8, size: 0.45 });
  ctx.birds({ x: 10, y: 7, z: -24, n: 12, r: 5, size: 0.35 });
};
export default build;
