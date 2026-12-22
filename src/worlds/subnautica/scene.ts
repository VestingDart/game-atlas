import { Color, Group } from 'three';
import { Kit } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { aurora } from './aurora';
import { cyclops, jellies, leviathan, school, seamoth } from './creatures';
import { SEA, water } from './water';

type P3 = [number, number, number];

const shade = (c: string, f: number): string => `#${new Color(c).multiplyScalar(f).getHexString()}`;

/** Scatters points inside a circle, only where `ok` agrees. */
function scatter(ctx: WorldCtx, cx: number, cz: number, rad: number, n: number, ok: (x: number, z: number, h: number) => boolean = () => true) {
  const out: { x: number; z: number; ry: number; s: number }[] = [];
  for (let i = 0; out.length < n && i < n * 8; i++) {
    const a = ctx.rnd() * 6.283;
    const d = Math.sqrt(ctx.rnd()) * rad;
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    if (Math.abs(x) > 43 || Math.abs(z) > 43 || !ok(x, z, ctx.h(x, z))) continue;
    out.push({ x, z, ry: ctx.rnd() * 360, s: ctx.rnd() });
  }
  return out;
}
const sized = (l: { x: number; z: number; ry: number; s: number }[], a: number, b: number) => l.map((p) => ({ ...p, s: a + (b - a) * p.s * p.s }));

/** Mountain island with palms, and the alien gun rising from the sea beside it. */
function island(ctx: WorldCtx): void {
  ctx.plant('palm', { mask: 'isle', n: 60, size: [1.0, 2.0], minH: 25, far: true });
  ctx.plant('bush', { mask: 'isle', n: 220, size: [0.4, 0.9], minH: 25, tint: ['#c8ffd0', '#ffffff'] });
  // a dark gate in the rock, the way down
  const g = ctx.kit('#2c3632');
  g.box(3.2, 3.4, 0.9, { c: '#2c3632', top: 0.8 }).box(1.7, 2.5, 1.0, { c: '#0c1412' });
  for (const sx of [-1, 1]) g.box(0.12, 2.7, 0.1, { x: sx * 1.05, z: 0.5, c: '#7dffa0', glow: 1.6, ao: 0 });
  ctx.mesh(g, { x: -3.4, y: ctx.h(-3.4, -24.4) - 0.5, z: -24.6, ry: 18, s: 0.62 }, { glow: 2.2, gloss: 0.4 });

  const x = 7;
  const z = -28;
  const base = ctx.h(x, z) - 0.6;
  const H = SEA + 5.6 - base;
  const k = ctx.kit('#33403b');
  k.box(8.4, H * 0.55, 6.6, { c: '#26302d', top: 0.86 }).box(6.6, H * 0.46, 5.2, { y: H * 0.54, c: '#33403b', top: 0.8 });
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) k.box(1.3, H * 1.05, 1.3, { x: sx * 3.3, z: sz * 2.5, c: '#3e4c46', top: 0.7 });
  for (let i = 0; i < 5; i++) {
    k.box(5.0 - i * 0.3, 0.13, 0.12, { y: H * (0.42 + i * 0.125), z: 3.12 - i * 0.14, c: '#7dffa0', glow: 1.7, ao: 0 });
    if (i % 2) k.box(0.13, H * 0.12, 0.12, { x: (i - 2) * 1.2, y: H * (0.42 + i * 0.125), z: 3.05 - i * 0.14, c: '#7dffa0', glow: 1.7, ao: 0 });
  }
  // the barrel, folded open towards the sky
  k.at({ y: H * 0.98 }, () => {
    k.cyl(2.3, 2.7, 1.2, { c: '#26302d', n: 10, smooth: false }).hoop(2.0, 0.12, { rx: 90, y: 1.25, z: -2.0, c: '#7dffa0', glow: 1.6, n: 24 });
    k.at({ y: 1.6, rz: -34, ry: -28 }, () => {
      for (const sz of [-1, 1]) k.box(1.5, 9.4, 0.8, { z: sz * 1.05, y: -1.6, c: '#46554e', top: 0.55 });
      for (let i = 0; i < 6; i++) k.box(0.9, 0.3, 2.3, { y: 0.4 + i * 1.25, c: '#1c2422', ao: 0 }).box(0.24, 0.16, 1.5, { y: 0.8 + i * 1.25, c: '#7dffa0', glow: 2, ao: 0 });
      k.box(2.6, 2.2, 3.4, { y: -1.4, c: '#33403b', top: 0.8 });
    });
  });
  ctx.mesh(k, { x, y: base, z, ry: 12 }, { glow: 2.4, gloss: 0.45, paint: 0.4 });
  ctx.glow({ x, y: SEA + 6, z, color: '#6dff98', size: 7, power: 0.35, pulse: 0.2 });
}

/** The floating island: a wooded rock carried by huge gas bubbles. */
function floating(ctx: WorldCtx): void {
  const g = new Group();
  const k = ctx.kit('#6a5c4c');
  const lump = (a: number, i: number) => 1 + Math.sin(a * 3 + i) * 0.09 + Math.sin(a * 7 + i * 2.3) * 0.05;
  // grass on top, rock below, both as one irregular turned shape
  const shape = (rings: [number, number, string][]) => {
    const n = ctx.near ? 34 : 12;
    for (let i = 0; i < rings.length - 1; i++) {
      const [r0, y0, c] = rings[i]!;
      const [r1, y1] = rings[i + 1]!;
      for (let j = 0; j < n; j++) {
        const at = (r: number, y: number, m: number, q: number): P3 => {
          const a = (m / n) * Math.PI * 2;
          const rr = r * lump(a, q);
          return [Math.sin(a) * rr * 1.16, y + Math.sin(a * 5 + q) * 0.12 + Math.sin(a * 2 + 1) * 0.2 * (y > 0 ? 1 : 0.4), Math.cos(a) * rr];
        };
        const [p, q, u, v] = [at(r0, y0, j, i), at(r0, y0, j + 1, i), at(r1, y1, j, i + 1), at(r1, y1, j + 1, i + 1)];
        k.tris([p, q, v, p, v, u], { c: (i * 3 + j * 5) % 7 < 2 ? shade(c, 0.9) : c, ao: 0 });
      }
    }
  };
  shape([[0.2, -4.4, '#4a4038'], [1.7, -3.7, '#54493e'], [3.3, -2.4, '#665846'], [4.5, -1.0, '#77674f'], [5.0, -0.2, '#8d7c60'], [4.7, 0.35, '#57773c'], [3.8, 0.75, '#4c7038'], [2.6, 1.15, '#5a8040'], [1.4, 1.7, '#66904a'], [0.05, 1.9, '#66904a']]);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    k.rock(0.5 + (i % 4) * 0.18, { x: Math.sin(a) * 5.2, y: -0.7 + (i % 3) * 0.2, z: Math.cos(a) * 4.5, seed: i, c: i % 2 ? '#7d6c54' : '#665846' });
  }
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const d = 0.8 + Math.sqrt(i) * 0.85;
    const r = 1.35 - (i % 5) * 0.16;
    const [x, z] = [Math.sin(a) * d * 1.1, Math.cos(a) * d];
    const y = -4.4 + d * 0.55 - (i % 3) * 0.7;
    k.ball(r, { x, y: y - r, z, c: '#5c3f78', glow: 0.22, tip: '#c78fc4', ao: 0, n: 16 });
    k.ball(r * 0.3, { x: x + r * 0.5, y: y - r * 0.1, z: z + r * 0.72, c: '#ffd6ec', glow: 0.5, ao: 0, n: 8 });
  }
  // the old base of the survivors
  k.cyl(0.75, 0.75, 1.9, { x: 0.6, y: 1.9, z: 0.9, rz: 90, c: '#d8d4c4', n: 12 }).cyl(0.78, 0.78, 0.3, { x: -0.1, y: 1.9, z: 0.9, rz: 90, c: '#c8843a', n: 12 }).ball(0.3, { x: 0.2, y: 1.7, z: 1.62, c: '#6fd8ff', glow: 1.2, ao: 0, n: 10 });
  g.add(ctx.mesh(k, {}, { glow: 2, gloss: 0.15, paint: 1 }));
  const palm = ctx.kit('#6a5238');
  for (const [x, z, h, a] of [[-1.6, 0.8, 2.4, 0.3], [1.9, -0.6, 2.8, -0.2], [2.9, 1.0, 1.9, -0.5], [-3.0, -0.4, 2.2, 0.4], [0.1, -1.6, 2.9, 0.1], [-0.6, 1.9, 1.8, 0.3]] as const) {
    const y = Math.abs(x) > 2.5 ? 0.6 : 1.2;
    palm.tube([[x, y, z], [x + a * 0.5, y + h * 0.6, z], [x + a * 1.4, y + h, z]], (t) => 0.12 - t * 0.05, { c: '#6a5238', n: 5 });
    for (let i = 0; i < 8; i++) {
      const b = i * 0.785;
      const p: P3 = [x + a * 1.4, y + h, z];
      const q: P3 = [p[0] + Math.sin(b) * 1.15, p[1] - 0.25, p[2] + Math.cos(b) * 1.15];
      const m: P3 = [(p[0] + q[0]) / 2 + Math.cos(b) * 0.2, p[1] + 0.32, (p[2] + q[2]) / 2 - Math.sin(b) * 0.2];
      const n: P3 = [(p[0] + q[0]) / 2 - Math.cos(b) * 0.2, p[1] + 0.32, (p[2] + q[2]) / 2 + Math.sin(b) * 0.2];
      palm.tris([p, m, q, p, q, n], { c: '#2f6a34', tip: '#86b84c', ao: 0 });
    }
  }
  g.add(ctx.mesh(palm, {}, { side: 2 }));
  g.position.set(-35, SEA, 33);
  g.scale.setScalar(1.1);
  ctx.put(g);
  ctx.tick((t) => {
    g.position.y = SEA + Math.sin(t * 0.5) * 0.12;
    g.rotation.y = Math.sin(t * 0.08) * 0.06;
  });
}

/** The escape pod: white capsule, orange bands, four flotation bags. This is where it all starts. */
function escapePod(ctx: WorldCtx): void {
  const k = ctx.kit('#ece8dc');
  k.lathe([[1.0, -1.1], [1.42, -0.6], [1.5, 0.3], [1.3, 1.15], [0.8, 1.7], [0.62, 1.8]], { n: 20, smooth: true, c: '#ece8dc', ao: 0.1 });
  k.cyl(0.6, 0.66, 0.28, { y: 1.74, c: '#4a5254', n: 16 }).cyl(0.42, 0.42, 0.1, { y: 2.02, c: '#f2700c', n: 16 });
  k.lathe([[1.51, -0.1], [1.52, 0.35]], { n: 20, c: '#f2700c', open: true, ao: 0 });
  for (let i = 0; i < 4; i++)
    k.at({ ry: i * 90 + 32 }, () => {
      k.ball(0.62, { z: 1.85, y: -0.62, squash: 0.72, c: '#f2700c', n: 12 }).beam([0, -0.1, 1.3], [0, -0.1, 1.9], 0.3, { c: '#4a5254' });
      k.box(0.5, 0.42, 0.1, { z: 1.36, y: 0.62, rx: -18, c: '#7fdcff', glow: 0.9, ao: 0 });
      k.ball(0.1, { z: 1.52, y: -0.28, c: '#ffd98a', glow: 2, ao: 0, n: 6 });
    });
  k.cyl(0.03, 0.03, 1.5, { x: 0.3, y: 1.9, c: '#404850' }).ball(0.12, { x: 0.3, y: 3.3, c: '#ff5a3a', glow: 2.8, ao: 0, n: 8 });
  const m = ctx.mesh(k, { x: -13, y: SEA + 0.2, z: 9, s: 1.15 }, { glow: 2.5, gloss: 0.45, paint: 0.4 });
  ctx.tick((t) => {
    m.position.y = SEA + 0.2 + Math.sin(t * 1.1) * 0.18;
    m.rotation.z = Math.sin(t * 0.8) * 0.07;
    m.rotation.x = Math.sin(t * 0.63 + 1) * 0.05;
  });
}

/** Tall parasol fungi, the big ones by hand. */
function fungi(ctx: WorldCtx): void {
  const make = (h: number, r: number, cap: string, rim: string, small = false): Kit => {
    const k = ctx.kit('#9ab8b0');
    k.tube([[0, -0.4, 0], [0.35, h * 0.4, 0.1], [-0.1, h * 0.75, 0], [0.1, h, 0]], (t) => r * (0.3 - t * 0.17), { c: '#7ea6a4', n: small ? 5 : 8, glow: 0.12 });
    k.lathe([[r * 0.16, h - r * 0.3], [r, h - r * 0.14], [r * 0.86, h + r * 0.14], [r * 0.45, h + r * 0.4], [0.05, h + r * 0.46]], { n: small ? 9 : 16, c: cap, glow: 0.2, smooth: true, ao: 0.2 });
    k.hoop(r * 0.98, small ? 0.04 : 0.09, { y: h - r * 0.14, z: -r * 0.98, rx: 90, c: rim, glow: 1.5, n: small ? 9 : 20 });
    for (let i = 0; i < (small ? 3 : 9); i++) k.ball(r * 0.07, { x: Math.sin(i * 2.4) * r * (0.3 + (i % 3) * 0.17), z: Math.cos(i * 2.4) * r * (0.3 + (i % 3) * 0.17), y: h + r * (0.3 - (i % 3) * 0.07), c: rim, glow: 1.2, ao: 0, n: 6 });
    return k;
  };
  const big: [number, number, number, number, string, string][] = [
    [-33, -7, 11, 3.8, '#2f6c8c', '#6affe0'],
    [-38, -11, 8, 2.7, '#35588e', '#8ad0ff'],
    [-28, -3, 7, 2.4, '#2a7a74', '#b0ffc8'],
    [-37, -1, 5.4, 1.9, '#5a4a92', '#c8a0ff'],
    [-29, -13, 9, 2.9, '#3a5890', '#6affe0'],
    [-25, -8, 4.4, 1.5, '#2a7a74', '#b0ffc8'],
  ];
  for (const [x, z, h, r, c, rim] of big) ctx.mesh(make(Math.min(h, SEA - 1.2 - ctx.h(x, z)), r, c, rim), { x, z, ground: true, ry: x * 17 }, { glow: 2.2, gloss: 0.15 });
  if (ctx.near) ctx.instances(make(1, 0.45, '#2f6c8c', '#8affe8', true), sized(scatter(ctx, -33, -7, 10, 110, (x, z) => ctx.mask('shroom', x, z) > 0.4), 0.5, 2.2), { glow: 2.2 });
}

/** The dead giant in the brine: skull, spine and a row of ribs one could drive through. */
function skeleton(ctx: WorldCtx): void {
  const BONE = '#d8dcc0';
  const k = ctx.kit(BONE);
  const spine: P3[] = [[0, 3.4, 0], [3, 4.3, 0.2], [7, 4.4, 0], [11, 3.6, -0.5], [15, 2.2, -1.2], [19, 0.7, -2.4]];
  k.tube(spine, (t) => 0.5 - t * 0.32, { c: BONE, tip: '#f0f4d8', n: 8 });
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = 2 + t * 13;
    const top = 4.4 - Math.abs(t - 0.3) * 1.9;
    const w = (3.3 - t * 1.9) * (i % 2 ? 1 : 0.94);
    for (const sz of [-1, 1]) if (!(i === 5 && sz > 0)) k.tube([[x, top, 0], [x + 0.2, top - 0.3, sz * w * 0.75], [x + 0.5, top * 0.45, sz * w], [x + 0.9, 0.1, sz * w * 0.7]], (u) => 0.27 * (1 - u * 0.65), { c: BONE, n: 6 });
    k.spire(0.3, 0.9, 4, { x, y: top + 0.2, rz: 18, c: BONE });
  }
  // skull with an open jaw
  k.at({ x: -0.6, y: 3.0, rz: 12 }, () => {
    k.lathe([[0.7, 0.6], [1.7, -0.4], [1.75, -1.6], [1.15, -3.6], [0.5, -5.2], [0.1, -5.5]], { rz: -90, n: 12, smooth: true, c: BONE, ao: 0.1 });
    for (const sz of [-1, 1]) k.ball(0.55, { x: -1.7, y: 0.1, z: sz * 1.4, c: '#1a2a22', ao: 0, n: 10 }).tube([[0.2, 0.9, sz * 0.8], [1.8, 2.0, sz * 1.6], [3.2, 2.2, sz * 2.3]], (u) => 0.34 * (1 - u * 0.8), { c: BONE, n: 6 });
    k.tube([[0.2, -1.2, 1.3], [-2.6, -2.5, 1.0], [-5.2, -2.6, 0], [-2.6, -2.5, -1.0], [0.2, -1.2, -1.3]], 0.3, { c: BONE, n: 7 });
    for (let i = 0; i < 7; i++) k.spire(0.17, 0.8, 4, { x: -5 + i * 0.62, y: -2.4, z: 0.25 + i * 0.12, c: '#f4f4e0' }).spire(0.17, 0.8, 4, { x: -5 + i * 0.62, y: -2.4, z: -0.25 - i * 0.12, c: '#f4f4e0' });
  });
  ctx.mesh(k, { x: -12, y: ctx.h(-11, 33) - 0.5, z: 33.5, ry: 14, s: 0.92 }, { gloss: 0.2, paint: 0.6 });
}

const build: SceneBuilder = (ctx) => {
  water(ctx);
  aurora(ctx);
  island(ctx);
  floating(ctx);
  fungi(ctx);
  escapePod(ctx);
  skeleton(ctx);

  // glow cavern: hanging bells on stalks
  {
    // a bent stalk with a bell that hangs from its tip, open below, with a bright clapper
    const bell = (c: string) => {
      const k = ctx.kit('#5a3a78');
      k.tube([[0, -0.1, 0], [-0.05, 0.9, 0], [0.12, 1.45, 0], [0.42, 1.55, 0], [0.55, 1.35, 0]], (t) => 0.06 - t * 0.035, { n: 5 });
      k.lathe([[0.34, 0.82], [0.22, 0.92], [0.18, 1.15], [0.11, 1.3], [0.01, 1.36]], { x: 0.55, n: 10, c, glow: 0.8, smooth: true, open: true, ao: 0 });
      k.ball(0.08, { x: 0.55, y: 0.78, c: '#ffd8ff', glow: 1.8, ao: 0, n: 6 });
      return k;
    };
    ctx.instances(bell('#b466e0'), sized(scatter(ctx, -14, -15, 6, 22), 1.0, 2.6), { glow: 2, side: 2 });
    if (ctx.near) ctx.instances(bell('#e07ac0'), sized(scatter(ctx, -14, -15, 7, 90), 0.4, 1.1), { glow: 1.8, side: 2 });
    ctx.glow({ x: -14, y: ctx.h(-14, -15) + 2.4, z: -15, color: '#a050ff', size: 8, power: 0.3 });
  }

  // ember cauldron and brine river glow
  ctx.plume({ x: 29, y: ctx.h(29, 29) + 0.2, z: 29, color: '#ff5a14', hot: '#ffc060', n: 30, size: [1.4, 0.4], height: 6, spread: 4, life: 4, alpha: 0.8, add: true, glow: 1.6 });
  ctx.glow({ x: 29, y: ctx.h(29, 29) + 1.5, z: 29, color: '#ff6a1a', size: 12, power: 0.45, pulse: 0.15 });
  for (const [x, z] of [[-19, 37], [-8, 31], [3, 23], [13, 27], [15, 39]] as const) ctx.glow({ x, y: ctx.h(x, z) + 0.8, z, color: '#4aff7a', size: 4.5, power: 0.25, pulse: 0.2 });
  if (ctx.near) ctx.plume({ x: 3, y: ctx.h(3, 23), z: 23, color: '#5aff8a', n: 22, size: [0.6, 2.4], height: 2.2, spread: 2.5, alpha: 0.16, add: true, glow: 1, life: 8 });

  // vehicles and animals
  if (ctx.near) {
    const sub = seamoth(ctx, 1.25);
    ctx.travel(sub, [[-30, 19.5, 30], [-8, 20.5, 26], [10, 18.5, 20], [22, 19, 8], [8, 21.5, 14], [-14, 21.5, 24]], { speed: 1.5, bob: 0.15, bank: 0.25, offset: 0.08 });
    const big = cyclops(ctx, 1.05);
    ctx.travel(big, [[-30, 17.5, 8], [-38, 17, 18], [-26, 15, 32], [-16, 16, 30], [-22, 17.5, 16]], { speed: 0.5, bob: 0.1, bank: 0.05, offset: 0.4 });
    leviathan(ctx, [[8, 18.5, 14], [18, 19.5, 7], [30, 19.5, 3], [38, 17, 10], [34, 18, 20], [20, 19, 20]], { s: 1.75, speed: 2.4 });
    school(ctx, { x: -13, y: 21.8, z: 9, r: 4.5, n: 60, c: '#f2c84a', belly: '#e8683c', s: 0.9, speed: 0.4 });
    school(ctx, { x: -27, y: 19.5, z: 20, r: 5, n: 80, c: '#9fd8e8', belly: '#3a6a90', s: 0.8, speed: -0.3 });
    school(ctx, { x: 20, y: 17.5, z: 14, r: 6, n: 50, c: '#ff8a70', belly: '#8a3048', s: 1.1, speed: 0.25 });
    school(ctx, { x: 2, y: 20.5, z: 27, r: 6, n: 60, c: '#d0e8ff', belly: '#4a70b0', s: 0.75, speed: 0.45 });
    school(ctx, { x: -32, y: 20.5, z: -6, r: 6.5, n: 40, c: '#8affd0', belly: '#2a7a70', s: 0.9, speed: -0.22 });
    jellies(ctx, [[36, 13, 30, 1.6], [38, 19, 16, 1.1], [-38, 14, 14, 2], [-20, 10, 38, 1.2], [4, 13, 36, 1.5], [22, 12, 38, 1.3]], '#8ab8ff');
    jellies(ctx, [[-14, 18, -15, 1.2], [-17, 15, -12, 0.8], [-11, 16, -17, 0.9]], '#e88ae0');
  }

  // ---- plants of the sea floor
  if (ctx.near) {
    // thread weed: thin stalks with blade leaves, reaching for the light
    for (const [seed, c, tip] of [[1, '#2e5a28', '#a8c04a'], [2, '#4a5a1c', '#d0b848']] as const) {
      const k = ctx.kit(c);
      const path: P3[] = Array.from({ length: 7 }, (_, i) => [Math.sin(i * 1.3 + seed) * 0.035, i / 6, Math.cos(i * 1.1 + seed) * 0.035]);
      k.tube(path, 0.012, { n: 4, c, tip });
      for (let i = 1; i < 12; i++) {
        const y = i / 12.5;
        const a = i * 2.4 + seed;
        const dx = Math.sin(a) * 0.11;
        const dz = Math.cos(a) * 0.11;
        k.tris([[0, y, 0], [dx * 0.6 - dz * 0.22, y + 0.06, dz * 0.6 + dx * 0.22], [dx, y + 0.13, dz], [0, y, 0], [dx, y + 0.13, dz], [dx * 0.6 + dz * 0.22, y + 0.05, dz * 0.6 - dx * 0.22]], { c, tip, ao: 0 });
        if (i % 4 === 0) k.ball(0.018, { x: dx * 0.5, z: dz * 0.5, y, c: '#e8ff90', glow: 1, ao: 0, n: 5 });
      }
      const spots = scatter(ctx, -14, 9, 30, 210, (x, z, h) => ctx.mask('kelp', x, z) > 0.5 && h < 18.4 && Math.hypot(x + 14, z + 15) > 9 && !(x < -23 && z < 3));
      ctx.instances(k, spots.map((p) => ({ ...p, s: Math.min(3 + p.s * 6, SEA - 1.2 - ctx.h(p.x, p.z)) })), { sway: 0.09, side: 2, thin: 0.7, glow: 1.6 });
    }
    // rust grass
    const tuft = ctx.kit('#8a3820');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const x = Math.sin(a) * 0.16 * (i % 3);
      const z = Math.cos(a) * 0.16 * (i % 3);
      tuft.tris([[x - 0.05, 0, z], [x + 0.05, 0, z], [x + Math.sin(a) * 0.14, 0.55 + (i % 4) * 0.12, z + Math.cos(a) * 0.14]], { c: '#7a2a1c', tip: '#ff8a3c', ao: 0.4 });
    }
    ctx.instances(tuft, sized(scatter(ctx, 20, 11, 16, 1500, (x, z) => ctx.mask('grass', x, z) > 0.4), 0.7, 1.7), { sway: 0.5, side: 2, thin: 0.6 });

    // corals in five shapes and colours
    const tubes = ctx.kit('#e8708a');
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 2.4) * 0.3 * (i % 3);
      const z = Math.cos(i * 2.4) * 0.3 * (i % 3);
      const h = 0.45 + (i % 3) * 0.3;
      tubes.cyl(0.14, 0.09, h, { x, z, n: 8, c: '#c84a78', tip: '#ffb09a', open: true }).hoop(0.14, 0.035, { x, z: z - 0.14, y: h, rx: 90, c: '#ffd8a0', glow: 0.7, n: 10 });
    }
    const fan = ctx.kit('#8a5ac8');
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.24;
      fan.tube([[0, 0, 0], [Math.sin(a) * 0.55, 0.55, 0], [Math.sin(a * 1.25) * 0.95, Math.cos(a) * 1.05, 0]], (t) => 0.06 - t * 0.04, { c: '#7a48b8', tip: '#e0a0ff', n: 4 });
    }
    fan.hoop(0.62, 0.025, { c: '#b078e0', arc: 120, y: 0 });
    const brain = ctx.kit('#c8a040');
    brain.ball(0.55, { squash: 0.65, c: '#b88a3a', half: true });
    for (let i = 0; i < 4; i++) brain.hoop(0.5 - i * 0.11, 0.035, { rx: 90, y: 0.09 + i * 0.08, z: -(0.5 - i * 0.11), c: '#f0d070', n: 14 });
    const horn = ctx.kit('#40c0b0');
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      horn.tube([[0, 0, 0], [Math.sin(a) * 0.25, 0.4, Math.cos(a) * 0.25], [Math.sin(a) * 0.5, 0.65 + (i % 3) * 0.22, Math.cos(a) * 0.5]], (t) => 0.08 - t * 0.05, { c: '#1e7a80', tip: '#8affe0', n: 5, glow: 0.25 });
    }
    const cup = ctx.kit('#e88040');
    cup.lathe([[0.1, 0], [0.16, 0.25], [0.55, 0.55], [0.62, 0.62]], { n: 10, c: '#c85a30', tip: '#ffc870', open: true });
    const reef = (x: number, z: number) => Math.hypot(x + 14, (z - 9) * 1.15);
    for (const [kit, n, a, b] of [[tubes, 110, 0.5, 1.5], [fan, 80, 0.5, 1.5], [brain, 70, 0.4, 1.5], [horn, 100, 0.5, 1.4], [cup, 60, 0.4, 1.3]] as const)
      ctx.instances(kit, sized(scatter(ctx, -14, 9, 16, n, (x, z, h) => reef(x, z) < 15 && h < 21.5 && Math.hypot(x + 13, z - 9) > 2.4), a, b), { side: 2, glow: 2, sway: 0.04 });

    // thorn vines in the black trench, pale with red knots
    const vine = ctx.kit('#c8c0c8');
    vine.tube([[0, 0, 0], [0.12, 0.35, 0.05], [-0.08, 0.7, 0], [0.05, 1, 0.08]], (t) => 0.025 - t * 0.012, { c: '#6a6a7a', tip: '#e0d8e0', n: 4 });
    for (let i = 0; i < 4; i++) vine.ball(0.055, { x: Math.sin(i * 2.4) * 0.09, z: Math.cos(i * 2.4) * 0.09, y: 0.28 + i * 0.19, c: '#ff3a4a', glow: 1.4, ao: 0, n: 6 });
    for (const [cx, cz] of [[-35, -28], [-26, -36]] as const) ctx.instances(vine, sized(scatter(ctx, cx, cz, 9, 80, (_x, _z, h) => h < 12), 2, 5.5), { sway: 0.08, glow: 2 });

    // brine plants and glowing buds everywhere in the deep
    const bud = ctx.kit('#2a6a5a');
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7;
      bud.tube([[0, 0, 0], [Math.sin(a) * 0.14, 0.3 + i * 0.1, Math.cos(a) * 0.14]], 0.022, { n: 3 }).ball(0.07, { x: Math.sin(a) * 0.14, z: Math.cos(a) * 0.14, y: 0.27 + i * 0.1, c: ['#6affe0', '#7ab8ff', '#b0ff7a', '#d08aff'][i]!, glow: 1.5, ao: 0, n: 5 });
    }
    ctx.instances(bud, sized(scatter(ctx, 0, 0, 62, 520, (_x, _z, h) => h < 17.5), 0.5, 1.8), { glow: 2.4 });
  }
  ctx.plant('boulder', { n: 500, size: [0.3, 1.3], maxSlope: 2, maxH: 20, tint: ['#6a8a90', '#8a9a90', '#56606a'] });
  ctx.plant('coral', { n: 500, size: [0.5, 1.2], area: (x, z) => (Math.hypot(x + 14, z - 9) < 17 ? 1 : 0.04), maxH: 21, tint: ['#ffffff', '#ffc0d0', '#c0e0ff'] });

  ctx.weather({ kind: 'bubbles', amount: 0.9, reach: 42, height: SEA - 1, size: 0.8 });
  ctx.weather({ kind: 'spores', amount: 0.5, reach: 40, height: 20, color: '#8ae8ff', size: 0.7 });
  ctx.birds({ x: -5, y: 34, z: -26, n: 10, r: 8, color: '#e8eef0' });
};
export default build;
