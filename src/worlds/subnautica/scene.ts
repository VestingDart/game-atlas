import { Kit } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { jellies, rayBoat, sailEel, school } from './creatures';
import { SEA, water } from './water';

type P3 = [number, number, number];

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

/**
 * The hero: "Halbmond", a ring freighter of our own design that broke up on impact. A third of the
 * ring still stands clear of the water, the spine and the drive drum lie across the crater floor.
 */
function wreck(ctx: WorldCtx): void {
  const HULL = '#56636e';
  const PALE = '#c9c2ae';
  const BAND = '#d99a2e';
  const DARK = '#242a31';
  const k = ctx.kit(HULL);
  const R = 9.5;
  // a ring of boxy segments standing upright, with a gap torn into it and one piece fallen off
  const segs = 26;
  for (let i = 0; i < segs; i++) {
    if (i === 3 || i === 4 || i === 11) continue;
    const a = (i / segs) * Math.PI * 2;
    const deg = (a * 180) / Math.PI;
    k.at({ x: Math.cos(a) * R, y: Math.sin(a) * R, rz: deg }, () => {
      const c = i % 5 === 0 ? BAND : i % 2 ? PALE : HULL;
      k.box(2.0, 2.42, 2.7, { c, y: -1.21, ao: 0.15 });
      k.box(0.5, 2.0, 3.0, { x: 1.05, c: DARK, y: -1.0, ao: 0 });
      k.box(0.35, 1.2, 2.2, { x: -1.1, c: DARK, y: -0.6, ao: 0 });
      for (let j = 0; j < 4; j++) {
        k.box(0.06, 0.2, 0.34, { x: 1.32, y: -0.1, z: -1.05 + j * 0.7, c: '#ffd27a', glow: (i + j) % 4 ? 1.2 : 0, ao: 0 });
        k.box(0.3, 0.2, 0.06, { x: -0.4 + j * 0.28, y: -0.1, z: 1.37, c: '#ffd27a', glow: (i * 3 + j) % 5 ? 1 : 0, ao: 0 });
      }
    });
    // ragged ribs at the torn ends
    if (i === 2 || i === 5 || i === 10 || i === 12) {
      const dir = i === 2 || i === 10 ? 1 : -1;
      for (let j = 0; j < 7; j++) {
        const zz = -1.2 + j * 0.4;
        const p = (rad: number, da: number): P3 => [Math.cos(a + da) * rad, Math.sin(a + da) * rad, zz];
        k.tube([p(R + ((j % 3) - 1) * 0.8, dir * 0.09), p(R + ((j % 2) - 0.5) * 1.7, dir * (0.17 + (j % 3) * 0.05))], (u) => 0.13 * (1 - u * 0.8), { c: DARK, n: 4 });
      }
      k.ball(0.55, { x: Math.cos(a + dir * 0.11) * R, y: Math.sin(a + dir * 0.11) * R - 0.55, c: '#ff6a1c', glow: 2, ao: 0 });
    }
  }
  // spokes and hub
  for (const i of [0, 7, 14, 20]) {
    const a = (i / segs) * Math.PI * 2;
    k.beam([Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0], [Math.cos(a) * (R - 1.1), Math.sin(a) * (R - 1.1), 0], 0.9, { c: HULL });
    k.beam([Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0.6], [Math.cos(a) * (R - 1.1), Math.sin(a) * (R - 1.1), 0.6], 0.22, { c: BAND });
  }
  k.cyl(2.1, 2.1, 3.4, { rx: 90, z: -1.7, c: PALE, n: 16, smooth: false });
  k.cyl(1.3, 1.3, 4.0, { rx: 90, z: -2.0, c: DARK, n: 12 });
  k.ball(1.05, { z: 1.7, y: -1.05, c: '#7fe0ff', glow: 0.7, ao: 0 });
  ctx.mesh(k, { x: 3, y: 23.2, z: -6, ry: 16, rz: -9, rx: -7 }, { glow: 2.4, gloss: 0.3, paint: 0.8, flicker: 0.12 });

  // the spine with cargo drums, snapped off and resting on the floor
  const b = ctx.kit(HULL);
  for (let i = 0; i < 9; i++) {
    const z = i * 1.6;
    b.cyl(0.8, 0.8, 1.5, { z, y: 1.0, rx: 90, c: i % 3 ? DARK : PALE, n: 10, smooth: false });
    if (i % 2 === 0) for (const sx of [-1, 1]) b.cyl(0.95, 0.95, 2.4, { x: sx * 1.9, z: z - 1.2, y: 1.0, rx: 90, c: sx > 0 ? HULL : BAND, n: 10, smooth: false }).beam([0, 1, z], [sx * 1.9, 1, z], 0.3, { c: DARK });
  }
  b.cyl(2.3, 1.7, 3.0, { z: 14.6, y: 1.6, rx: 90, c: PALE, n: 12, smooth: false });
  for (const [x, y] of [[0, 1.6], [1.4, 2.6], [-1.4, 2.6], [0, 0.4]] as const) b.cyl(0.75, 0.45, 1.2, { x, y, z: 17.4, rx: 90, c: DARK, n: 10 }).ball(0.4, { x, y: y - 0.4, z: 18.4, c: '#ff8a2c', glow: 1.4, ao: 0 });
  ctx.mesh(b, { x: 7.5, z: -3, y: ctx.h(10, 2) - 0.2, ry: 52, rx: 4 }, { glow: 2.4, gloss: 0.3, paint: 0.8 });

  // the fallen ring segment and scattered plating
  const d = ctx.kit(HULL);
  d.box(2.2, 2.4, 2.8, { c: PALE, rz: 28 }).box(0.6, 2, 3, { c: DARK, x: 1.1, y: 0.4, rz: 28 });
  ctx.mesh(d, { x: -8, z: 0, ry: 40, rx: 14, y: -0.5, ground: true });
  if (ctx.near) {
    const plate = ctx.kit(PALE);
    plate.box(1, 0.14, 0.7, { rz: 14, rx: 8 }).box(0.5, 0.12, 0.6, { x: 0.3, c: BAND, y: 0.12, rz: -10 });
    ctx.instances(plate, sized(scatter(ctx, 4, -4, 15, 60), 0.4, 1.2), { gloss: 0.3 });
  }

  // fire and black smoke where the ring breaks the surface
  const at = (x: number, y: number): P3 => [3 + x * 0.96, 23.2 + y, -6 - x * 0.27];
  for (const [x, y, s] of [[5.5, 5.8, 1.5], [-5.6, 7.2, 1.2], [0.6, 9.4, 0.8]] as const) {
    const [px, py, pz] = at(x + 1.2, y);
    ctx.plume({ x: px, y: py, z: pz, color: '#ff7a22', hot: '#ffe08a', n: 16, size: [s * 1.2, s * 0.3], height: s * 2.6, spread: s * 0.4, life: 1.1, alpha: 0.95, add: true, glow: 2.2, drift: [0.5, 0.1] });
    ctx.plume({ x: px, y: py + s, z: pz, color: '#3a3a42', hot: '#6a4a40', n: 26, size: [s * 0.9, s * 4], height: 11, spread: 0.4, life: 9, alpha: 0.6, drift: [5, 1] });
    ctx.glow({ x: px, y: py + 0.6, z: pz, color: '#ff7a22', size: s * 3, power: 0.5, pulse: 0.3 });
  }
}

/** Steep island with an old weather station: stone drum, copper dome, an amber lamp. */
function island(ctx: WorldCtx): void {
  const x = -5;
  const z = -28;
  const y = ctx.h(x, z);
  const k = ctx.kit('#b8ac96');
  k.cyl(3.0, 3.3, 0.45, { n: 8, smooth: false, c: '#7a7268' });
  k.tower(1.25, 3.2, { y: 0.4, n: 10, c: '#c8bca4', flare: 1.1, merlons: 10 });
  k.ball(1.05, { y: 3.6, half: true, c: '#4f9a86', squash: 0.9 }).cyl(0.06, 0.06, 1.5, { y: 4.4, c: '#38444a' });
  for (let i = 0; i < 4; i++) k.at({ y: 5.6, ry: i * 90 }, () => k.beam([0, 0, 0], [0, 0, 0.9], 0.07, { c: '#38444a' }).ball(0.17, { z: 0.95, y: -0.17, c: '#e0785a', ao: 0 }));
  k.windows(1.2, 1.6, 2, 3, { y: 1.0, z: 1.3, c: '#ffc46a' });
  k.box(2.0, 1.1, 1.4, { x: 2.0, y: 0.45, c: '#a89c88' }).roof(2.3, 0.8, 1.7, { x: 2.0, y: 1.55, c: '#8a4a3a' }).windows(1.6, 0.5, 3, 1, { x: 2.0, z: 0.72, y: 0.8, c: '#ffc46a' });
  ctx.mesh(k, { x, y: y - 0.1, z, ry: 8 }, { glow: 2.6, gloss: 0.15 });
  ctx.glow({ x, y: y + 4.2, z, color: '#ffc46a', size: 2.6, power: 0.35, pulse: 0.25 });
  ctx.plant('palm', { mask: 'isle', n: 46, size: [1.0, 1.9], minH: 25, far: true });
  ctx.plant('bush', { mask: 'isle', n: 160, size: [0.4, 0.9], minH: 25, tint: ['#c8ffd0', '#ffffff'] });
}

/** A research raft of planks and barrels, moored over the deep with a striped tent and a windsock. */
function raft(ctx: WorldCtx): void {
  const x = 25;
  const z = -33;
  const g = ctx.kit('#8a6a48');
  for (let i = 0; i < 11; i++) g.box(0.72, 0.24, 6.4 - Math.abs(i - 5) * 0.35, { x: -4 + i * 0.8, y: 0.3, c: i % 3 ? '#8a6a48' : '#a0805a' });
  for (const sx of [-3.2, 0, 3.2]) for (const sz of [-2.2, 2.2]) g.cyl(0.55, 0.55, 1.5, { x: sx - 0.75, z: sz, y: -0.1, rz: -90, c: '#2e7c84', n: 10 });
  for (let i = 0; i < 6; i++) g.tris([[-2.6, 0.55, -1.6 + i * 0.5], [-2.6, 0.55, -1.1 + i * 0.5], [-1.4, 2.3, -0.1], [-0.2, 0.55, -1.1 + i * 0.5], [-0.2, 0.55, -1.6 + i * 0.5], [-1.4, 2.3, -0.1]], { c: i % 2 ? '#e8e0cc' : '#c85a48', ao: 0 });
  g.cyl(0.08, 0.1, 3.4, { x: 2.6, z: -1.2, y: 0.5, c: '#4a3a2c' }).cyl(0.12, 0.34, 1.5, { x: 2.7, z: -1.2, y: 3.75, rz: -96, c: '#ff8a5a', n: 8, open: true });
  g.box(0.9, 0.7, 0.9, { x: 1.3, z: 1.2, y: 0.55, c: '#c8b48a', ry: 20 }).box(0.6, 0.5, 0.6, { x: 2.5, z: 1.0, y: 0.55, c: '#7a9a8a', ry: -15 });
  g.ball(0.22, { x: 2.6, z: -1.2, y: 3.9, c: '#ffe08a', glow: 2, ao: 0, n: 8 });
  const m = ctx.mesh(g, { x, y: SEA, z, ry: -22, s: 1.15 }, { glow: 2.4, side: 2 });
  ctx.tick((t) => {
    m.position.y = SEA + Math.sin(t * 0.9) * 0.14;
    m.rotation.z = Math.sin(t * 0.7) * 0.03;
  });
}

/** Bell-shaped survival buoy with a float collar. */
function bellBuoy(ctx: WorldCtx): void {
  const k = ctx.kit('#e4ded0');
  k.lathe([[1.25, -0.7], [1.3, 0], [1.05, 0.8], [0.62, 1.45], [0.16, 1.75]], { n: 14, smooth: true, c: '#e4ded0', ao: 0.1 });
  k.hoop(1.5, 0.34, { y: -0.05, z: -1.5, rx: 90, c: '#22808a' });
  for (let i = 0; i < 4; i++) k.at({ ry: i * 90 + 45 }, () => k.ball(0.22, { z: 1.12, y: 0.15, c: '#ffd98a', glow: 1.6, ao: 0 }).beam([0, 0.0, 1.5], [0, 1.45, 0.62], 0.09, { c: '#22808a' }));
  k.cyl(0.04, 0.04, 1.3, { y: 1.7, c: '#404850' }).ball(0.17, { y: 2.9, c: '#ff5a5a', glow: 2.6, ao: 0 });
  const m = ctx.mesh(k, { x: -13, y: SEA - 0.1, z: 9 }, { glow: 2.5, gloss: 0.4, paint: 0.5 });
  ctx.tick((t) => {
    m.position.y = SEA - 0.1 + Math.sin(t * 1.1) * 0.18;
    m.rotation.z = Math.sin(t * 0.8) * 0.07;
  });
  // anchor line down to the reef
  const line = ctx.kit('#38444a').tube([[-13, ctx.h(-12.4, 9.6), 9.6], [-12.6, 21.5, 9.4], [-13, SEA - 0.8, 9]], 0.05, { n: 4 });
  ctx.mesh(line, {});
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
    [26, -16, 9.5, 3.4, '#2f6c8c', '#6affe0'],
    [21, -19, 7, 2.4, '#35588e', '#8ad0ff'],
    [31, -12, 6.2, 2.2, '#2a7a74', '#b0ffc8'],
    [22, -11, 4.6, 1.7, '#5a4a92', '#c8a0ff'],
    [30, -23, 7.8, 2.6, '#3a5890', '#6affe0'],
    [17, -16, 3.6, 1.3, '#2a7a74', '#b0ffc8'],
  ];
  for (const [x, z, h, r, c, rim] of big) ctx.mesh(make(Math.min(h, SEA - 1.2 - ctx.h(x, z)), r, c, rim), { x, z, ground: true, ry: x * 17 }, { glow: 2.2, gloss: 0.15 });
  if (ctx.near) ctx.instances(make(1, 0.45, '#2f6c8c', '#8affe8', true), sized(scatter(ctx, 25, -16, 10, 90, (x, z) => ctx.mask('shroom', x, z) > 0.4), 0.5, 2.2), { glow: 2.2 });
}

/** A lost ship's anchor, house high, with its chain snaking along the brine. */
function anchor(ctx: WorldCtx): void {
  const IRON = '#6a5a50';
  const k = ctx.kit(IRON);
  k.cyl(0.36, 0.42, 6.4, { n: 8 }).box(3.6, 0.4, 0.4, { y: 5.0, c: '#7a6a5a' });
  k.hoop(0.8, 0.2, { y: 6.3, c: IRON });
  k.tube([[-3.0, 2.3, 0], [-2.3, 0.7, 0], [0, 0, 0], [2.3, 0.7, 0], [3.0, 2.3, 0]], 0.38, { n: 7 });
  for (const sx of [-1, 1]) k.spire(0.7, 1.3, 4, { x: sx * 3.05, y: 2.0, rz: sx * -14, c: '#8a7460' });
  ctx.mesh(k, { x: -12, y: ctx.h(-12, 33) - 0.3, z: 33, ry: 20, rz: 17 }, { gloss: 0.3 });
  const chain = ctx.kit(IRON);
  for (let i = 0; i < 16; i++) {
    const x = -13.8 - i * 0.55;
    const z = 33 + Math.sin(i * 0.5) * 1.4 + i * 0.18;
    chain.hoop(0.34, 0.09, { x, z, y: ctx.h(x, z) + (i % 2 ? 0.05 : -0.2), rx: i % 2 ? 90 : 0, ry: 160, n: 10 });
  }
  ctx.mesh(chain, {}, { gloss: 0.3 });
}

const build: SceneBuilder = (ctx) => {
  water(ctx);
  wreck(ctx);
  island(ctx);
  raft(ctx);
  fungi(ctx);
  bellBuoy(ctx);
  anchor(ctx);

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
    ctx.instances(bell('#b466e0'), sized(scatter(ctx, -18, -13, 6, 22), 1.0, 2.6), { glow: 2, side: 2 });
    if (ctx.near) ctx.instances(bell('#e07ac0'), sized(scatter(ctx, -18, -13, 7, 90), 0.4, 1.1), { glow: 1.8, side: 2 });
    ctx.glow({ x: -18, y: ctx.h(-18, -13) + 2.4, z: -13, color: '#a050ff', size: 8, power: 0.3 });
  }

  // ember cauldron and brine river glow
  ctx.plume({ x: 29, y: ctx.h(29, 29) + 0.2, z: 29, color: '#ff5a14', hot: '#ffc060', n: 30, size: [1.4, 0.4], height: 6, spread: 4, life: 4, alpha: 0.8, add: true, glow: 1.6 });
  ctx.glow({ x: 29, y: ctx.h(29, 29) + 1.5, z: 29, color: '#ff6a1a', size: 12, power: 0.45, pulse: 0.15 });
  for (const [x, z] of [[-19, 37], [-8, 31], [3, 23], [13, 27], [15, 39]] as const) ctx.glow({ x, y: ctx.h(x, z) + 0.8, z, color: '#4aff7a', size: 4.5, power: 0.25, pulse: 0.2 });
  if (ctx.near) ctx.plume({ x: 3, y: ctx.h(3, 23), z: 23, color: '#5aff8a', n: 22, size: [0.6, 2.4], height: 2.2, spread: 2.5, alpha: 0.16, add: true, glow: 1, life: 8 });

  // vehicles and animals
  if (ctx.near) {
    const boat = rayBoat(ctx, 1.5);
    ctx.travel(boat, [[-30, 19.5, 30], [-8, 20.5, 26], [10, 18.5, 20], [22, 19, 4], [8, 21.5, 12], [-14, 21.5, 24]], { speed: 1.5, bob: 0.15, bank: 0.25, offset: 0.08 });
    sailEel(ctx, [[-12, 20.5, 24], [4, 22, 22], [17, 20.5, 13], [19, 21, -1], [9, 19, -14], [-8, 20, -12], [-22, 20, 3], [-24, 19, 18]], { s: 1.4, speed: 2.4 });
    school(ctx, { x: -13, y: 21.8, z: 9, r: 4.5, n: 60, c: '#f2c84a', belly: '#e8683c', s: 0.9, speed: 0.4 });
    school(ctx, { x: -27, y: 19.5, z: 20, r: 5, n: 80, c: '#9fd8e8', belly: '#3a6a90', s: 0.8, speed: -0.3 });
    school(ctx, { x: 20, y: 17.5, z: 14, r: 6, n: 50, c: '#ff8a70', belly: '#8a3048', s: 1.1, speed: 0.25 });
    school(ctx, { x: 2, y: 20.5, z: 27, r: 6, n: 60, c: '#d0e8ff', belly: '#4a70b0', s: 0.75, speed: 0.45 });
    school(ctx, { x: 25, y: 20.5, z: -15, r: 6.5, n: 40, c: '#8affd0', belly: '#2a7a70', s: 0.9, speed: -0.22 });
    jellies(ctx, [[34, 15, 2, 1.6], [36, 19, 10, 1.1], [-36, 15, 16, 2], [-33, 18, 30, 1.2], [-37, 11, -14, 1.5], [37, 14, -20, 1.3]], '#8ab8ff');
    jellies(ctx, [[-18, 18, -13, 1], [-22, 16, -10, 0.7], [-31, 12, -6, 1.1]], '#e88ae0');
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
      const spots = scatter(ctx, -14, 9, 30, 210, (x, z, h) => ctx.mask('kelp', x, z) > 0.5 && h < 18.4 && Math.hypot(x + 18, z + 13) > 9);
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
      ctx.instances(kit, sized(scatter(ctx, -14, 9, 16, n, (x, z, h) => reef(x, z) < 15 && h < 21.5 && Math.hypot(x + 13, z - 9) > 2), a, b), { side: 2, glow: 2, sway: 0.04 });

    // thorn vines in the black trench, pale with red knots
    const vine = ctx.kit('#c8c0c8');
    vine.tube([[0, 0, 0], [0.12, 0.35, 0.05], [-0.08, 0.7, 0], [0.05, 1, 0.08]], (t) => 0.025 - t * 0.012, { c: '#6a6a7a', tip: '#e0d8e0', n: 4 });
    for (let i = 0; i < 4; i++) vine.ball(0.055, { x: Math.sin(i * 2.4) * 0.09, z: Math.cos(i * 2.4) * 0.09, y: 0.28 + i * 0.19, c: '#ff3a4a', glow: 1.4, ao: 0, n: 6 });
    for (const [cx, cz] of [[-31, -5], [-29, -17]] as const) ctx.instances(vine, sized(scatter(ctx, cx, cz, 9, 80, (_x, _z, h) => h < 12), 2, 5.5), { sway: 0.08, glow: 2 });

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
