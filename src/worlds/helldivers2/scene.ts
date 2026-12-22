import { Group, Mesh } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { mulberry } from '../../engine/noise';
import { underside } from './underside';
import { bug, capsule, carrier, scuttle, taper, trooper, type P3 } from './models';

/** The galaxy map is a disc of light: centre and height. */
export const C = { x: 0, y: 7, z: -13 };
const R = 36;

const BUG = '#ff9a1e';
const BOT = '#ff3a30';
const VOID = '#9a6aff';
const CYAN = '#58c8ff';

/** Point on the disc, angle in degrees clockwise from north. */
const polar = (a: number, r: number, y = 0): P3 => [Math.sin((a * Math.PI) / 180) * r, y, -Math.cos((a * Math.PI) / 180) * r];

/** Ragged outer edge of a front, by angle. */
const front = (a: number, base: number) => base + Math.sin(a * 0.13) * 1.8 + Math.sin(a * 0.31 + 2) * 1.2;

const FRONTS: { from: number; to: number; inner: number; color: string }[] = [
  { from: 205, to: 318, inner: 14, color: BOT },
  { from: 325, to: 397, inner: 20, color: VOID },
  { from: 44, to: 140, inner: 17, color: BUG },
];

function disc(ctx: WorldCtx): void {
  const step = ctx.near ? 4 : 18;
  const at = { x: C.x, y: C.y, z: C.z };
  const band = (color: string, from: number, to: number, r0: (a: number) => number, r1: number, y: number, opacity: number, glow: number) => {
    const k = ctx.kit(color);
    for (let a = from; a < to - 0.1; a += step) {
      const b = Math.min(to, a + step);
      k.face([polar(a, r0(a), y), polar(a, r1, y), polar(b, r1, y), polar(b, r0(b), y)], { ao: 0, glow });
    }
    const m = ctx.mesh(k, at, { opacity, side: 2, noHaze: true, glow: 1.4 });
    m.renderOrder = 1;
  };
  band('#12305c', 0, 360, () => 0.5, R, -0.2, 0.62, 0.5);
  band('#1f5a96', 0, 360, () => 0.5, 13, -0.15, 0.45, 0.6);
  for (const f of FRONTS) band(f.color, f.from, f.to, (a) => front(a, f.inner), R, -0.05, 0.34, 0.8);
  // rim, rings, sector borders and the front lines
  const l = ctx.kit(CYAN);
  const arc = (r: (a: number) => number, from: number, to: number, w: number, c: string, glow: number, y = 0) => {
    for (let a = from; a < to - 0.1; a += step) l.beam(polar(a, r(a), y), polar(Math.min(to, a + step), r(Math.min(to, a + step)), y), w, { c, glow, ao: 0 });
  };
  arc(() => R, 0, 360, 0.42, CYAN, 1);
  arc(() => R + 1.5, 0, 360, 0.12, CYAN, 0.6);
  for (const r of [13, 24.5]) arc(() => r, 0, 360, 0.09, '#6aa8d8', 0.55);
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5 + (i % 2) * 6;
    l.beam(polar(a, i % 2 ? 13 : 7.5), polar(a + ((i * 7) % 9) - 4, 24.5), 0.09, { c: '#6aa8d8', glow: 0.55 });
    l.beam(polar(a + ((i * 7) % 9) - 4, 24.5), polar(a + ((i * 5) % 11) - 5, R), 0.09, { c: '#6aa8d8', glow: 0.55 });
  }
  for (let i = 0; i < 72; i++) l.box(0.14, 0.14, i % 6 ? 0.5 : 1.3, { x: polar(i * 5, R + 2.4)[0], z: polar(i * 5, R + 2.4)[2], ry: -i * 5, c: CYAN, glow: 0.7 });
  for (const f of FRONTS) {
    arc((a) => front(a, f.inner), f.from, f.to, 0.45, f.color, 1, 0.05);
    for (const a of [f.from, f.to]) l.beam(polar(a, front(a, f.inner), 0.05), polar(a, R, 0.05), 0.22, { c: f.color, glow: 0.9 });
  }
  ctx.mesh(l, at, { glow: 1.9, noHaze: true });
}

/** A planet on the map with a short stem down to the disc and a marker ring. */
function world(ctx: WorldCtx, x: number, z: number, r: number, color: string, o: Parameters<WorldCtx['planet']>[0]): Mesh {
  const y = C.y + 1.2 + r;
  const k = ctx.kit(color);
  k.hoop(r + 0.55, 0.11, { y: C.y - r - 0.45, rx: 90, c: color, glow: 1 });
  ctx.mesh(ctx.kit(color).hoop(r * 1.5, 0.13, { y: -r * 1.5, c: color, glow: 1 }), { x, y: C.y + 0.12, z, rx: 90 }, { glow: 2, noHaze: true });
  ctx.mesh(ctx.kit(color).cyl(0.06, 0.06, 1.2, { glow: 0.8 }), { x, y: C.y, z }, { glow: 1.5 });
  return ball(ctx, { ...o, x, y, z, r });
}

/** Painted planet up close, a plain low ball on the overview map. */
function ball(ctx: WorldCtx, o: Parameters<WorldCtx['planet']>[0]): Mesh {
  if (ctx.near) return ctx.planet(o);
  const r = o.r ?? 1;
  return ctx.mesh(ctx.kit(o.colors[1]).ball(r, { y: -r, n: 10, ao: 0 }), { x: o.x, y: o.y, z: o.z });
}

function systems(ctx: WorldCtx): void {
  // Super Earth with its ring of stations, in the middle of everything
  const ey = C.y + 7.2;
  ball(ctx, { x: C.x, y: ey, z: C.z, r: 5.4, colors: ['#2f6a3a', '#5a8a44', '#9a9a60', '#c8b888'], sea: 0.5, seaColor: '#1c5a94', clouds: 0.55, air: '#7fc8ff', ice: 0.14, lights: '#ffd27a', seed: 5, spin: 0.04 });
  const ring = ctx.kit('#e8dcc0');
  ring.lathe([[7.5, -0.14], [8.3, -0.14], [8.3, 0.14], [7.5, 0.14], [7.5, -0.14]], { n: ctx.near ? 48 : 24, smooth: false });
  for (let i = 0; i < 8; i++) {
    const p = polar(i * 45, 7.9);
    ring.box(0.8, 0.8, 0.8, { x: p[0], z: p[2], y: -0.4, ry: -i * 45, c: '#8a94a8' }).box(0.3, 0.14, 0.3, { x: p[0], z: p[2], y: 0.42, c: '#ffd27a', glow: 1 });
  }
  const g = new Group();
  const tilt = new Group();
  tilt.rotation.set(0.22, 0, -0.28);
  tilt.add(ctx.mesh(ring, {}, { glow: 2.4 }));
  g.add(tilt);
  g.position.set(C.x, ey, C.z);
  ctx.put(g, true);
  ctx.tick((t) => (tilt.rotation.y = t * 0.12));
  ctx.glow({ x: C.x, y: ey, z: C.z, color: '#4aa8ff', size: 10, power: 0.2 });
  ctx.mesh(ctx.kit(CYAN).cyl(3.2, 4.2, 0.35, { n: 24, c: '#2a6aa8', glow: 0.5 }), { x: C.x, y: C.y, z: C.z }, { glow: 1.4 });

  // machine front, west
  world(ctx, -28, -34, 3.3, BOT, { colors: ['#2a2a30', '#484a52', '#6a6a72', '#9a9290'], lights: '#ff3a20', lightsAmount: 0.8, air: '#ff6a50', seed: 9 });
  const grid = ctx.kit('#8a8f98');
  grid.hoop(4.3, 0.2, { y: -4.3 }).hoop(4.7, 0.09, { y: -4.7, c: BOT, glow: 1 });
  for (let i = 0; i < 6; i++) grid.box(0.5, 1.2, 0.5, { x: Math.sin(i * 1.047) * 4.3, y: Math.cos(i * 1.047) * 4.3 - 0.6, rz: -i * 60, c: '#50545e' });
  const cage = ctx.mesh(grid, { x: -28, y: C.y + 4.5, z: -34, ry: 20 }, { glow: 2.4 });
  ctx.tick((t) => (cage.rotation.y = 0.35 + Math.sin(t * 0.2) * 0.4));
  world(ctx, -24, -18, 2.7, BOT, { colors: ['#0c1a16', '#173226', '#285036', '#4a6a44'], air: '#ff5040', lights: '#ff2a18', lightsAmount: 0.6, seed: 14 });
  // Malevelon Creek: jungle crowns around the planet and red fire criss-crossing in the dark
  const wood = ctx.kit('#1f5a30');
  const rr = mulberry(19);
  for (let i = 0; i < (ctx.near ? 90 : 20); i++) {
    const u = rr() * 2 - 1;
    const a = rr() * 6.283;
    const q = Math.sqrt(1 - u * u);
    const p: P3 = [q * Math.cos(a) * 2.72, u * 2.72, q * Math.sin(a) * 2.72];
    wood.ball(0.2 + rr() * 0.2, { x: p[0], y: p[1] - 0.25, z: p[2], n: 6, c: i % 3 ? '#1f5a30' : '#3a7a38' });
  }
  const bolts = ctx.kit('#ff3a30');
  for (let i = 0; i < 14; i++) bolts.at({ ry: i * 67, rx: (i * 37) % 80 - 40 }, () => bolts.box(0.09, 0.09, 1.1, { x: 3.5 + (i % 3) * 0.35, glow: 1, ao: 0 }));
  ctx.mesh(wood, { x: -24, y: C.y + 3.9, z: -18 }, { leaf: 1 });
  const fire = ctx.mesh(bolts, { x: -24, y: C.y + 3.9, z: -18 }, { glow: 3, noHaze: true });
  ctx.tick((t) => (fire.rotation.y = t * 0.5));
  world(ctx, -13.5, -5, 2.3, BOT, { colors: ['#5a3a2a', '#86603c', '#b08a58', '#d4b888'], sea: 0.42, seaColor: '#244a66', clouds: 0.3, air: '#ffa070', seed: 21 });
  world(ctx, -11, 4, 2.1, BOT, { colors: ['#20222c', '#3a3c48', '#5a586a', '#8a8090'], lights: '#ffb040', lightsAmount: 1, air: '#ff7a40', seed: 33 });
  // Emeria: the two fleets meet right above the planet, Vernen Wells burns
  const ships = ctx.kit('#8a8f98');
  for (let i = 0; i < (ctx.near ? 9 : 4); i++)
    ships.at({ ry: i * 41, rz: ((i * 29) % 50) - 25 }, () => {
      const blue = i % 2 === 0;
      ships.box(0.2, 0.14, 0.7, { x: 3.2 + (i % 3) * 0.35, c: blue ? '#e8e0cc' : '#50545e' }).box(0.1, 0.08, 0.2, { x: 3.2 + (i % 3) * 0.35, z: -0.45, c: blue ? '#7fdcff' : '#ff3a30', glow: 1 });
    });
  const battle = ctx.mesh(ships, { x: -13.5, y: C.y + 3.5, z: -5 }, { glow: 3 });
  ctx.tick((t) => (battle.rotation.y = -t * 0.4));
  for (const [dx, dy, dz, o] of [[2.2, 0.8, 1.6, 0], [-1.8, -0.4, 2.1, 1], [0.6, 2, 1.8, 2]] as const) {
    const g = ctx.glow({ x: -13.5 + dx, y: C.y + 3.5 + dy, z: -5 + dz, color: '#ffb050', size: 1.1, power: 0.9 });
    ctx.tick((t) => (g.visible = (t * 0.9 + o * 0.37) % 1 < 0.55));
  }
  for (const [dx, dy, dz] of [[1, 0.6, 1.6], [-1.2, -0.5, 1.5]] as const) ctx.plume({ x: -11 + dx, y: C.y + 3.3 + dy, z: 4 + dz, color: '#ff7a22', hot: '#ffe0a0', n: 9, size: [0.8, 0.25], height: 1.8, spread: 0.3, life: 1.1, alpha: 0.9, add: true, glow: 2.4 });

  // the black hole and what is left of a planet on its path
  const hy = C.y + 4;
  ctx.mesh(ctx.kit('#000000').ball(2.3, { y: -2.3, n: ctx.near ? 24 : 10, ao: 0 }), { x: 17, y: hy, z: -3 }, { noHaze: true });
  const acc = ctx.kit('#ffb060');
  for (const [rad, th, c, gl] of [[2.75, 0.3, '#fff0d0', 1], [3.4, 0.45, '#ffa040', 1], [4.3, 0.3, '#c850c0', 0.9], [5.2, 0.14, '#6a50ff', 0.8]] as const) acc.hoop(rad, th, { y: -rad, rx: 90, c, glow: gl });
  for (let i = 0; i < 40; i++) {
    const p = polar(i * 9 * 2.3, 3 + (i % 11) * 0.28);
    acc.box(0.14, 0.1, 0.5, { x: p[0], z: p[2], ry: -i * 20.7 + 90, c: i % 2 ? '#ffd090' : '#b070ff', glow: 1 });
  }
  const whirl = new Group();
  whirl.add(ctx.mesh(acc, {}, { glow: 2.6, noHaze: true }));
  const tip = new Group();
  tip.add(whirl);
  tip.position.set(17, hy, -3);
  tip.rotation.set(0.3, 0, 0.18);
  ctx.put(tip);
  ctx.tick((t) => (whirl.rotation.y = t * 0.6));
  ctx.mesh(ctx.kit('#ffb060').hoop(2.5, 0.14, { y: -2.5, c: '#ffd8a0', glow: 1 }), { x: 17, y: hy, z: -3, rx: -25 }, { glow: 2.4, noHaze: true });
  // shattered planet, drifting apart
  const shard = ctx.kit('#8a6a58');
  const r = mulberry(12);
  for (let i = 0; i < (ctx.near ? 46 : 14); i++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * 2.8;
    shard.rock(0.2 + r() * r() * 0.9, { x: Math.cos(a) * d * 1.3, y: (r() - 0.5) * 2, z: Math.sin(a) * d * 0.8, seed: i, rough: 0.6, c: r() > 0.8 ? '#ff7a2a' : '#8a6a58', glow: r() > 0.8 ? 0.7 : 0 });
  }
  const bits = ctx.mesh(shard, { x: 10, y: C.y + 3, z: -7 }, { glow: 2 });
  ctx.tick((t) => (bits.rotation.y = t * 0.15));

  // bug front, east: a few infested planets
  for (const [x, z, s, seed] of [[27, -17, 3, 41], [21, -27, 2.1, 47], [28, -1, 1.7, 53]] as const) world(ctx, x, z, s, BUG, { colors: ['#4a2a12', '#7a4a1a', '#a8782a', '#d0a84a'], air: '#ffb040', lights: '#c8ff40', lightsAmount: 0.35, seed });
  // the violet front, north, with drifting lens ships of our own shape
  world(ctx, 4, -43, 3.1, VOID, { colors: ['#1a1038', '#32206a', '#5a3aa8', '#9a7ae0'], air: '#b090ff', lights: '#e0a0ff', lightsAmount: 0.7, seed: 61 });
  for (const [x, z, s, o] of [[-5, -40, 1.2, 0], [12, -38, 0.9, 2], [-11, -44, 0.7, 4]] as const) {
    const k = ctx.kit('#4a3a78');
    k.lathe([[0.05, -0.45], [1, -0.2], [2.1, 0], [1, 0.2], [0.05, 0.5]], { n: 12, smooth: false });
    k.ball(0.45, { y: -0.05, c: '#d8a0ff', glow: 1, n: 10 });
    for (let i = 0; i < 3; i++) k.at({ ry: i * 120 }, () => k.tube([[0, 0, 1.9], [0, -0.7, 2.7], [0, -1.9, 2.4]], taper([0.2, 0.13, 0.02]), { n: 4, c: '#8a70c8' }));
    const m = ctx.mesh(k, { x, y: C.y + 5, z, s: s * 1.25 }, { glow: 2.6, gloss: 0.6 });
    ctx.tick((t) => {
      m.position.y = C.y + 5 + Math.sin(t * 0.7 + o) * 0.6;
      m.rotation.y = t * 0.3 + o;
    });
  }
  // supply routes: dotted lines between the systems
  if (ctx.near) {
    const k = ctx.kit('#bfe4ff');
    const nodes: [number, number][] = [[0, -13], [-13.5, -5], [-24, -18], [-28, -34], [-11, 4], [10, -7], [17, -3], [28, -1], [27, -17], [21, -27], [4, -43]];
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [0, 4], [1, 4], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [0, 9], [9, 10], [0, 10]] as const) {
      const [p, q] = [nodes[a]!, nodes[b]!];
      const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.2);
      for (let i = 1; i < n; i++) k.box(0.2, 0.1, 0.2, { x: p[0] + ((q[0] - p[0]) * i) / n, z: p[1] + ((q[1] - p[1]) * i) / n, y: C.y + 0.1, glow: 0.8, ao: 0 });
    }
    ctx.mesh(k, {}, { glow: 1.8, noHaze: true });
  }
}

/** Where the capsules come down, on the plateau. */
const DROPS: [number, number][] = [[-3.5, 31], [10.5, 28.5], [5, 41]];

function battlefield(ctx: WorldCtx): void {
  underside(ctx, { rim: 2, depth: 10, colors: ['#8a4a2a', '#5e2c20', '#3c1c1e', '#24121e'], seed: 8 });
  // burrows: mounds of chewed earth with a sick glow inside
  const k = ctx.kit('#6a3a22');
  for (const [x, z, s] of [[-10, 27, 1.3], [-11.5, 36, 1], [18, 30, 1.2], [17, 41, 0.9]] as const) {
    const y = ctx.h(x, z) - 0.25;
    k.at({ x, z, y, s }, () => {
      k.lathe([[2, 0], [1.4, 0.9], [0.85, 1.25], [0.7, 0.55], [0.15, 0.4]], { n: 9, smooth: false });
      k.cyl(0.65, 0.65, 0.1, { y: 0.5, n: 9, c: '#d8ff40', glow: 0.9 });
      k.ring(5, 1.25, (_, i) => k.spire(0.18, 0.9 + (i % 2) * 0.5, 4, { y: 0.6, rx: 30, c: '#d8c890' }));
    });
    ctx.glow({ x, z, y: y + 1.6, color: '#c8ff40', size: 2 * s, power: 0.35, pulse: 0.3 });
  }
  ctx.mesh(k, {}, { glow: 2.2 });
  // swarm closing in from the burrows
  const b = bug(ctx).build();
  const r = mulberry(5);
  const count = ctx.near ? 60 : 4;
  const swarm: { x: number; z: number; ry: number; s: number }[] = [];
  for (let i = 0, guard = 2000; swarm.length < count && i < guard; i++) {
    const [hx, hz] = ([[-10, 27], [-11.5, 36], [18, 30], [17, 41]] as const)[swarm.length % 4]!;
    const f = r() * 0.6;
    const x = hx + (3.5 - hx) * f + (r() - 0.5) * 4;
    const z = hz + (33.5 - hz) * f + (r() - 0.5) * 4;
    if (!ctx.dry(x, z) || Math.hypot(x - 3.5, z - 33.5) < 5.5) continue;
    swarm.push({ x, z, ry: (Math.atan2(3.5 - x, 33.5 - z) * 180) / Math.PI + (r() - 0.5) * 30, s: 1 + r() * 0.6 });
  }
  const herd = new Group();
  const inst = ctx.instances(b, swarm, { glow: 2.4 });
  herd.add(inst);
  ctx.put(herd, true);
  scuttle(ctx, herd, 5);
  // one very large one rearing at the edge
  const big = ctx.mesh(bug(ctx), { x: 17, z: 35, y: ctx.h(17, 35) - 0.1, ry: -100, s: 5.6, rx: -10 }, { glow: 2.2 });
  ctx.tick((t) => (big.rotation.x = -0.18 + Math.sin(t * 1.3) * 0.07));
  // the squad in a circle, back to back, with a banner
  const t = trooper(ctx).build();
  const squad: [number, number][] = [[1.6, 32.6], [3.8, 31.4], [5.8, 33.4], [3.4, 35.4]];
  ctx.instances(t, squad.map(([x, z]) => ({ x, z, ry: (Math.atan2(x - 3.6, z - 33.2) * 180) / Math.PI, s: 2.7 })), { glow: 2.4 });
  const fy = ctx.h(3.6, 33.2) - 0.1;
  const f = ctx.kit('#2a2e36');
  f.cyl(0.09, 0.12, 5.2, { n: 6 }).box(1.9, 1.15, 0.06, { x: 0.99, y: 3.9, c: '#2fa89a' }).box(1.9, 0.26, 0.07, { x: 0.99, y: 4.35, c: '#e8e0cc' }).ball(0.16, { y: 5.2, c: '#ffd890', glow: 1, n: 8 });
  ctx.mesh(f, { x: 3.6, y: fy, z: 33.2 }, { glow: 2.4, side: 2 });
  // tracer fire outwards
  const dash = ctx.kit('#ffe08a').box(0.07, 0.07, 0.8, { glow: 1, ao: 0 }).build();
  squad.forEach(([x, z], i) => {
    const a = Math.atan2(x - 3.6, z - 33.2);
    for (let j = 0; j < (ctx.near ? 3 : 1); j++) {
      const m = ctx.mesh(dash, {}, { glow: 3.5, noHaze: true });
      const y = ctx.h(x, z) + 1;
      const move = (time: number) => {
        const u = (time * 2.2 + j / 3 + i * 0.27) % 1;
        const d = 1.3 + u * 6;
        m.position.set(x + Math.sin(a + (j - 1) * 0.09) * d, y - u * 0.4, z + Math.cos(a + (j - 1) * 0.09) * d);
        m.rotation.y = a + (j - 1) * 0.09;
      };
      move(0.4);
      ctx.tick(move);
    }
    ctx.glow({ x: x + Math.sin(a) * 1.1, z: z + Math.cos(a) * 1.1, y: 1, ground: true, color: '#ffcc60', size: 0.9, power: 0.6, pulse: 0.8 });
  });
  // burning ground
  for (const [x, z, s] of [[-7, 35, 0.9], [15, 36, 0.7], [1, 25, 0.8], [-4, 42, 0.6], [12, 23, 0.7]] as const) {
    ctx.fire({ x, z, size: s, color: '#ff6a18' });
    if (ctx.near) ctx.plume({ x, z, y: ctx.h(x, z) + 1.4, color: '#2a1c1c', n: 12, height: 5, spread: 0.8, size: [0.8, 2.6], alpha: 0.4, life: 6, drift: [1.4, 0.3] });
  }
  ctx.plant('boulder', { n: 150, size: [0.2, 0.7], maxSlope: 1.6, tint: ['#b86840', '#7a4030'], area: (x, z) => (Math.hypot(x - 3.6, z - 33) > 5 ? 1 : 0) });
  ctx.plant('dead', { n: 60, size: [0.6, 1.4], tint: ['#a06048'], area: (x, z) => (Math.hypot(x - 3.6, z - 33) > 8 ? 1 : 0) });
  if (ctx.near) ctx.weather({ kind: 'embers', amount: 0.6, x: 4, z: 32, reach: 18, height: 12, y: 2 });
}

/** The carrier above the plateau, its capsules and the strike from orbit. */
function fleet(ctx: WorldCtx): void {
  const at = { x: -15, y: 21, z: 25 };
  const ship = new Group();
  const hull = carrier(ctx);
  ship.add(hull);
  ship.position.set(at.x, at.y, at.z);
  ship.rotation.set(0.04, (68 * Math.PI) / 180, -0.05, 'YXZ');
  ship.scale.setScalar(1.12);
  ctx.put(ship, true);
  ctx.tick((t) => (ship.position.y = at.y + Math.sin(t * 0.35) * 0.35));
  ctx.glow({ x: at.x - 12, y: at.y, z: at.z - 5, color: '#6fd8ff', size: 4, power: 0.35, pulse: 0.2 });
  // capsules: eject, fall on an arc, sit for a moment in their dust
  const pod = capsule(ctx).build();
  const from: P3 = [at.x + 2, at.y - 4.5, at.z + 1];
  DROPS.forEach(([x, z], i) => {
    const ground = ctx.h(x, z) - 0.35;
    const g = new Group();
    g.add(ctx.mesh(pod, { s: 2.1 }, { glow: 2.4 }));
    const flame = new Group();
    flame.add(ctx.mesh(ctx.kit('#ffb040').cone(0.5, 3.6, { y: 3, c: '#ff8a20', tip: '#ffe8a0', glow: 1, n: 7 }), {}, { glow: 3, opacity: 0.75, noHaze: true }));
    g.add(flame);
    ctx.put(g, true);
    const move = (time: number) => {
      const u = (time / 4.5 + i / 3 + 0.22) % 1;
      const v = Math.min(1, u / 0.62);
      const px = from[0] + (x - from[0]) * v;
      const pz = from[2] + (z - from[2]) * v;
      const py = from[1] + (ground - from[1]) * v * v;
      g.position.set(px, py, pz);
      g.rotation.z = v < 1 ? (x - from[0]) * 0.012 * (1 - v) : 0;
      g.rotation.x = v < 1 ? -(z - from[2]) * 0.012 * (1 - v) : 0;
      flame.visible = v < 1;
    };
    move(0);
    ctx.tick(move);
    if (ctx.near) ctx.plume({ x, z, y: ground + 0.6, color: '#d8a878', n: 9, height: 0.6, spread: 1.8, size: [0.6, 1.8], alpha: 0.3, life: 3 });
  });
  // one capsule that has already landed, hatch open
  const k = capsule(ctx);
  ctx.mesh(k, { x: -2.5, z: 37.5, y: ctx.h(-2.5, 37.5) - 0.4, rz: 8, s: 2.1 }, { glow: 2.4 });
  // strike from orbit
  const sx = -6.5;
  const sz = 29;
  const gy = ctx.h(sx, sz);
  const strike = new Group();
  strike.add(ctx.mesh(ctx.kit('#bfefff').cyl(0.22, 0.22, 28, { glow: 1, ao: 0, n: 8 }), {}, { glow: 3.5, noHaze: true }));
  strike.add(ctx.mesh(ctx.kit('#3aa8ff').cyl(0.6, 0.6, 28, { glow: 1, ao: 0, n: 8 }), {}, { glow: 2, opacity: 0.3, noHaze: true }));
  strike.position.set(sx, gy, sz);
  ctx.put(strike);
  const burst = ctx.glow({ x: sx, y: gy + 0.6, z: sz, color: '#ff9a40', size: 4.5, power: 0.8, pulse: 0.3 });
  ctx.tick((t) => {
    const u = (t * 0.22 + 0.1) % 1;
    strike.visible = u < 0.45;
    burst.visible = u < 0.6;
    strike.scale.set(1 + Math.sin(t * 30) * 0.12, 1, 1 + Math.sin(t * 30) * 0.12);
  });
  if (ctx.near) ctx.plume({ x: sx, z: sz, y: gy + 0.3, color: '#ffa050', hot: '#fff0c0', n: 14, height: 2.6, spread: 1.6, size: [0.8, 2.4], alpha: 0.7, life: 2, add: true, glow: 2 });
}

const build: SceneBuilder = (ctx) => {
  disc(ctx);
  systems(ctx);
  battlefield(ctx);
  fleet(ctx);
};
export default build;
