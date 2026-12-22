import { Group, Vector3 } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { Kit } from '../../engine/kit';
import { mulberry, tileNoise } from '../../engine/noise';
import { underside } from './underside';

const WOOD = '#8a5a3a';
const PLANK = '#b0805a';
const CREAM = '#e2d3b4';
const RUST = '#a3502e';
const MINT = '#7ff2cf';
const AMBER = '#ffb35c';
const WHITE = '#d9d6c8';
const GOLD = '#d2a646';
const HULL = '#8d8a86';

/** Koboh frontier settlement: false fronts, barrel roofs, a water tower and the saloon with its roof garden. */
function outpost(ctx: WorldCtx): void {
  const k = ctx.kit(WOOD);
  const house = (x: number, z: number, ry: number, w: number, h: number, wall: string, roof: string) =>
    k.at({ x, z, ry }, () => {
      k.box(w, h, 1.1, { c: wall });
      k.lathe([[0.56, 0], [0.56, w]], { c: roof, n: 12, sweep: 180, rz: 90, ry: 0, x: w / 2, y: h - 0.04, open: false });
      k.box(w * 1.04, h * 0.55, 0.12, { c: PLANK, y: h * 0.72, z: 0.6 }).box(w * 0.55, 0.16, 0.16, { c: roof, y: h * 1.27, z: 0.6 });
      k.box(w * 1.05, 0.07, 0.55, { c: '#6b412a', y: h * 0.62, z: 0.82 });
      for (const s of [-1, 1]) k.cyl(0.04, 0.04, h * 0.62, { x: s * w * 0.48, z: 1.04, n: 5, c: '#5d3a28' });
      k.windows(w * 0.75, h * 0.3, 3, 1, { y: h * 0.18, z: 0.565, c: AMBER, size: 0.13 });
    });
  house(-3.3, 0.2, 78, 1.7, 1.1, '#a8684a', '#5f6d66');
  house(-2.6, -2.3, 35, 1.4, 0.9, '#c3a178', '#8a4a30');
  house(0.2, -3.3, 0, 2.0, 1.2, '#94603f', '#66756c');
  house(2.9, -2.2, -40, 1.3, 1.0, '#b98d66', '#7c4330');
  house(-2.1, 2.9, 130, 1.5, 0.85, '#8c5a42', '#57645e');
  house(3.6, 2.6, -112, 1.6, 0.95, '#b47a55', '#6a5048');
  // water tower
  k.at({ x: -3.9, z: 2.4 }, () => {
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]] as const) k.beam([x * 1.3, 0, z * 1.3], [x * 0.7, 2.3, z * 0.7], 0.08, { c: '#5d3a28' });
    k.cyl(0.62, 0.62, 0.85, { c: RUST, y: 2.3, n: 12 }).cone(0.7, 0.45, { c: '#5f6d66', y: 3.15, n: 12 });
    for (const y of [2.45, 2.95]) k.hoop(0.63, 0.03, { c: '#3f2c22', y, rx: 90, z: -0.63 });
  });
  ctx.mesh(k, { x: 0, z: 10, y: -0.05, s: 1.3, ground: true }, { glow: 3 });

  // the saloon: two storeys, a domed hall and plants on the roof
  const s = ctx.kit(CREAM);
  s.box(3.1, 1.35, 2.2, { c: '#c99a6c' }).box(3.3, 0.14, 2.4, { c: '#6b412a', y: 1.35 });
  s.box(1.9, 0.85, 1.6, { c: '#d9b78a', x: -0.5, y: 1.49 });
  s.ball(0.82, { c: '#5f857a', x: -0.5, y: 2.34, half: true, squash: 0.62, n: 14 });
  s.windows(2.4, 0.55, 5, 1, { y: 0.28, z: 1.11, c: AMBER, size: 0.2 });
  s.windows(1.4, 0.35, 4, 1, { x: -0.5, y: 1.72, z: 0.81, c: AMBER, size: 0.12 });
  for (let i = 0; i < 9; i++) s.crown(0.2 + (i % 3) * 0.05, { c: i % 2 ? '#5f9a58' : '#7fbf6a', x: 0.65 + (i % 3) * 0.36, z: -0.6 + Math.floor(i / 3) * 0.55, y: 1.49, n: 0, seed: i });
  s.box(0.06, 0.9, 0.06, { c: '#3f2c22', x: 1.45, z: 1.15, y: 1.45 });
  s.hoop(0.34, 0.055, { c: '#ff5ea8', x: 1.45, y: 2.3, z: 1.17, glow: 1 });
  s.hoop(0.18, 0.045, { c: MINT, x: 1.45, y: 2.46, z: 1.17, glow: 1 });
  for (let i = 0; i < 6; i++) s.ball(0.06, { c: '#ffd27a', x: -1.4 + i * 0.56, y: 1.18, z: 1.3, glow: 1, n: 6 });
  ctx.mesh(s, { x: 1.1, z: 12, y: -0.02, ry: -8, s: 1.45, ground: true }, { glow: 3 });
  ctx.glow({ x: 3.1, z: 13.6, y: 3.9, ground: true, color: '#ff6fb0', size: 2, power: 0.6, pulse: 0.3 });
}

/** Three-vaned vapour mills, turning. */
function mills(ctx: WorldCtx, at: readonly (readonly [number, number])[]): void {
  at.forEach(([x, z], i) => {
    const y = ctx.h(x, z);
    ctx.mesh(ctx.kit(CREAM).cyl(0.08, 0.2, 2.2, { n: 7 }).ball(0.16, { y: 2.12, c: RUST, n: 8 }), { x, y: y - 0.05, z });
    const k = ctx.kit(CREAM);
    for (let v = 0; v < 3; v++) k.at({ rz: v * 120 }, () => k.box(0.2, 0.9, 0.04, { y: 0.12, top: 0.35 }).box(0.21, 0.14, 0.05, { y: 0.82, c: RUST }));
    const rotor = ctx.mesh(k, { x, y: y + 2.2, z: z + 0.2 });
    ctx.tick((t) => (rotor.rotation.z = t * 0.8 + i));
  });
}

/** An old survey hull wedged into the meadow: overlapping shell plates on bare ribs. */
function wreck(ctx: WorldCtx): void {
  const k = ctx.kit(HULL);
  const rad = (u: number) => 2.7 * Math.pow(Math.max(0.06, Math.sin(Math.PI * (0.08 + 0.86 * u))), 0.65);
  const N = 13;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const x = -7 + i * 1.15;
    const r = rad(u);
    const broken = i === 8 || i === 9;
    // shell plates, each a bit wider than the next
    if (!broken) k.lathe([[r, 0], [r * 0.9, 1.3]], { x: x + 0.65, rz: 90, n: 14, smooth: false, c: i % 3 === 0 ? '#a65a37' : i % 2 ? '#98948d' : HULL, open: true });
    else {
      k.hoop(r * 0.94, 0.16, { x, ry: 90, y: -r * 0.94, c: '#5b4a42' });
      k.lathe([[r * 0.55, 0], [r * 0.5, 1.2]], { x: x + 0.6, rz: 90, n: 9, smooth: false, c: '#3b302c' });
    }
    k.hoop(r * 0.99, 0.09, { x, ry: 90, y: -r * 0.99, c: '#5b4a42' });
    if (!broken && i > 0 && i < N - 1) {
      k.box(0.4, 0.3, 0.7, { x, y: r * 0.93, c: '#6e6a66' });
      if (i % 2 === 0) k.box(0.22, 0.14, 0.06, { x, y: r * 0.45, z: r * 0.9, c: MINT, glow: 1, ao: 0 });
    }
  }
  k.ball(rad(0) * 0.92, { x: -7.1, y: -rad(0) * 0.92, c: '#6e6a66', n: 12 });
  k.cyl(0.5, 0.8, 1.4, { x: 8.1, rz: -90, n: 9, c: '#4a3d37' }).cyl(0.36, 0.5, 0.5, { x: 9.5, rz: -90, n: 9, c: '#2b2523' });
  k.beam([-2, 2, 0], [-3.4, 5.4, -0.4], 0.22, { c: '#6e6a66' }).beam([-3.4, 5.4, -0.4], [-2.6, 6.2, -0.4], 0.14, { c: '#5b4a42' });
  ctx.mesh(k, { x: -1.5, z: -15, y: ctx.h(-1.5, -15) + 1.4, ry: 8, rz: -7, s: 0.92 }, { glow: 2.6, gloss: 0.15 });
  const r = ctx.kit('#7c3522');
  for (const [x, z, s, sd] of [[-7.5, -13.6, 1.6, 2], [-6, -17, 2, 3], [6.3, -15.8, 1.7, 4], [4.8, -13.2, 1, 5], [-1, -18, 1.8, 6]] as const) r.rock(s, { x, z, y: ctx.h(x, z) - 0.6, seed: sd, c: sd % 2 ? '#8f4028' : '#a85433' });
  ctx.mesh(r);
  if (ctx.near) ctx.plume({ x: 4, z: -15, y: 3, ground: true, color: '#6d6560', n: 14, height: 4, size: [0.3, 1.4], drift: [1.6, 0.4], alpha: 0.4 });
}

/** A weir wall across the reservoir with gate towers and two spillways. */
function dam(ctx: WorldCtx): void {
  const k = ctx.kit('#c4ab8c');
  const pts = [[16.2, -13.2], [17.3, -11.2], [19, -10.1], [21.2, -9.6], [23.6, -10], [25.6, -11.4]] as const;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]!;
    const [bx, bz] = pts[i + 1]!;
    const l = Math.hypot(bx - ax, bz - az);
    const ry = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    k.at({ x: (ax + bx) / 2, z: (az + bz) / 2, ry }, () => {
      k.box(l + 0.25, 3.4, 0.95, { y: 0.8 }).box(l + 0.3, 0.2, 1.25, { y: 4.2, c: '#8d7862' }).box(0.3, 3, 0.45, { y: 0.8, z: 0.62, c: '#a48c70', top: 0.6 });
    });
  }
  for (const [x, z] of [pts[0], pts[2], pts[4], pts[5]]) k.cyl(0.55, 0.7, 4.6, { x, z, y: 0.6, n: 8, smooth: false }).ball(0.6, { x, z, y: 5.2, half: true, c: '#5f857a', n: 10 }).box(0.14, 0.3, 0.14, { x, z: z + 0.62, y: 4.5, c: MINT, glow: 1 });
  ctx.mesh(k, {}, { glow: 3 });
  if (ctx.near)
    for (const [x, z] of [[20.2, -9.1], [22.4, -9.15]] as const) {
      ctx.fall([[x, 3.3, z], [x, 2.8, z + 0.4], [x, 1.2, z + 0.7]], { w: 0.8, color: '#cdefe6' });
      ctx.plume({ x, z: z + 0.9, y: 1.1, color: '#d9efe9', n: 7, height: 0.9, size: [0.3, 0.9], alpha: 0.35 });
    }
}

/** Slim white pylon with gold collars and a floating lens. */
function pylon(ctx: WorldCtx, x: number, z: number, h: number): void {
  const k = ctx.kit(WHITE);
  k.cyl(0.85, 1.05, 0.5, { n: 8, smooth: false, c: '#b9ae98' });
  k.lathe([[0.52, 0.5], [0.22, h * 0.55], [0.3, h * 0.82], [0.12, h]], { n: 6, smooth: false });
  for (const f of [0.34, 0.68]) k.cyl(0.46 - f * 0.2, 0.46 - f * 0.2, 0.14, { y: h * f, n: 10, c: GOLD });
  for (let i = 0; i < 3; i++) k.at({ ry: i * 120 }, () => k.beam([0, 0.3, 1.05], [0, h * 0.42, 0.22], 0.12, { c: WHITE }).beam([0, h * 0.8, 0.22], [0, h * 1.14, 0.55], 0.08, { c: GOLD }));
  k.ball(0.24, { y: h * 1.03, c: MINT, glow: 1, n: 10 });
  const y = ctx.h(x, z) - 0.15;
  ctx.mesh(k, { x, y, z }, { glow: 3, gloss: 0.2 });
  ctx.glow({ x, z, y: y + h * 1.03 + 0.25, color: MINT, size: 1.5, power: 0.55, pulse: 0.25 });
}

function array(ctx: WorldCtx): void {
  pylon(ctx, -23, -18, 7.4);
  pylon(ctx, -26.6, -15.6, 4.4);
  pylon(ctx, -19.8, -20.4, 4.8);
  const k = ctx.kit(WHITE);
  k.cyl(0.14, 0.22, 1.3, { n: 7 });
  k.at({ y: 1.35, rx: -38 }, () => {
    k.lathe([[0.1, 0], [0.9, 0.18], [1.5, 0.55]], { n: 18, open: true });
    k.lathe([[1.5, 0.53], [0.9, 0.12], [0.1, -0.06]], { n: 18, open: true, c: '#a49c8a' });
    k.hoop(1.5, 0.06, { y: 0.55, c: GOLD, rx: 90, z: -1.5 });
    k.cyl(0.03, 0.03, 1.1, { n: 5, c: GOLD }).ball(0.12, { y: 1.05, c: MINT, glow: 1, n: 8 });
  });
  ctx.mesh(k, { x: -20.5, z: -15, ry: 20, ground: true }, { glow: 3 });
}

/** Rigs, pipes and flare stacks on the tar flats. */
function tarworks(ctx: WorldCtx): void {
  const k = ctx.kit('#6d584a');
  for (const [x, z, h] of [[19.5, 22, 3.2], [24.5, 25, 2.4]] as const) {
    const y = ctx.h(x, z) - 0.1;
    k.at({ x, z, y }, () => {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.beam([a * 0.7, 0, b * 0.7], [a * 0.18, h, b * 0.18], 0.09);
      for (const f of [0.33, 0.66]) k.box(1.4 - f * 1, 0.08, 1.4 - f * 1, { y: h * f, c: RUST });
      k.box(0.6, 0.35, 0.6, { y: h, c: CREAM }).box(0.1, 0.1, 0.1, { y: h + 0.4, c: AMBER, glow: 1 });
    });
  }
  const y = ctx.h(22, 24) + 0.2;
  k.cyl(0.09, 0.09, 5, { x: 19.5, z: 22, y, rz: -90, ry: -31, n: 6, c: RUST });
  k.cyl(0.55, 0.55, 0.9, { x: 17.6, z: 25.4, y: y - 0.4, n: 10, c: '#8a7260' }).ball(0.55, { x: 17.6, z: 25.4, y: y + 0.5, half: true, c: RUST, n: 10 });
  ctx.mesh(k, {}, { glow: 3, gloss: 0.15 });
  if (ctx.near) {
    ctx.fire({ x: 24.5, z: 25, y: 2.9, size: 0.3 });
    for (const [x, z] of [[22, 21], [23.5, 28], [18, 20]] as const) ctx.plume({ x, z, ground: true, color: '#4a3d3a', n: 9, height: 2.8, size: [0.3, 1.3], alpha: 0.35, drift: [1, 0.3] });
  }
}

/** Own-design grazers: six legs, a humped back and a fan-shaped crest. */
function grazer(ctx: WorldCtx, hide: string): { object: Group; tick: (t: number) => void } {
  const g = new Group();
  const k = ctx.kit(hide);
  k.ball(0.55, { y: 0.55, squash: 0.62, n: 12 }).ball(0.4, { z: -0.4, y: 0.62, squash: 0.7, n: 10 });
  k.beam([0, 0.95, 0.3], [0, 1.35, 0.85], 0.17).ball(0.19, { z: 0.92, y: 1.22, n: 10 });
  for (let i = -2; i <= 2; i++) k.beam([0, 1.45, 0.85], [i * 0.13, 1.8 - Math.abs(i) * 0.07, 0.72], 0.035, { c: MINT });
  g.add(ctx.mesh(k));
  const legs = [-1, 1].flatMap((s) =>
    [0.38, 0, -0.42].map((z, i) => {
      const leg = ctx.mesh(ctx.kit('#5b3a30').box(0.11, 0.72, 0.13, { y: -0.72, top: 1.5 }));
      leg.position.set(s * 0.33, 0.74, z);
      g.add(leg);
      return { leg, ph: i * 2.1 + (s > 0 ? 3.14 : 0) };
    }),
  );
  return { object: g, tick: (t) => legs.forEach((l) => (l.leg.rotation.x = Math.sin(t * 2.4 + l.ph) * 0.32)) };
}

/** Small canvas glider of our own: two curved sails and a pilot pod. */
function glider(ctx: WorldCtx): void {
  const k = ctx.kit(CREAM);
  for (const s of [-1, 1]) {
    k.tris([[0, 0.05, 0.5], [s * 2.1, 0.45, -0.35], [s * 0.15, 0.1, -0.55], [0, 0.05, 0.5], [s * 0.15, 0.1, -0.55], [s * 2.1, 0.45, -0.35]], { c: CREAM, ao: 0 });
    k.beam([0, 0.07, 0.5], [s * 2.1, 0.46, -0.35], 0.07, { c: RUST });
    k.ball(0.09, { x: s * 2.1, y: 0.4, z: -0.38, c: MINT, glow: 1, n: 8 });
  }
  k.ball(0.2, { y: -0.32, squash: 0.8, c: RUST, n: 10 }).beam([0, 0.05, 0], [0, -0.25, 0], 0.05, { c: '#3f2c22' });
  const m = ctx.mesh(k, {}, { glow: 3, side: 2 });
  ctx.travel(m, [[-20, 11, 14], [-4, 13, 24], [18, 10, 18], [22, 12, -2], [4, 10, -6], [-18, 12, -4]], { speed: 3, bank: 0.6, bob: 0.15 });
}

/** The broken moon: a shell with a bite out of it, an inner core and a drifting field of fragments. */
function moon(ctx: WorldCtx, cx: number, cy: number, cz: number, R: number): void {
  const nz = tileNoise(77);
  const fine = tileNoise(131);
  const bite = new Vector3(-0.42, -0.34, 0.84).normalize();
  const level = ctx.near ? 5 : 3;
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => new Vector3(p[0], p[1], p[2]).normalize());
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  let tris: Vector3[][] = f.map((q) => [v[q[0]!]!, v[q[1]!]!, v[q[2]!]!]);
  for (let l = 0; l < level; l++)
    tris = tris.flatMap(([a, b, c]) => {
      const m = (p: Vector3, q: Vector3) => p.clone().add(q).normalize();
      const x = m(a!, b!);
      const y = m(b!, c!);
      const z = m(c!, a!);
      return [[a!, x, z], [x, b!, y], [z, y, c!], [x, y, z]];
    });
  const gone = (d: Vector3) => {
    const jag = nz(d.x * 3.1 + 9, d.y * 3.1 + d.z * 2.3 + 9, 64) * 0.42 + fine(d.x * 8 + 3, d.z * 8 + d.y * 7, 64) * 0.2;
    const crack = Math.abs(d.y * 0.75 + d.x * 0.62 - 0.1 + nz(d.z * 2.4 + 30, d.x * 2.4, 64) * 0.3) < 0.035 && d.z > 0.1;
    const back = Math.abs(d.x * 0.7 - d.y * 0.55 + 0.12 + nz(d.y * 3 + 40, d.z * 3 + 8, 64) * 0.35) < 0.032 && d.z < 0.1;
    return d.dot(bite) + jag > 0.66 || crack || back;
  };
  const craters = Array.from({ length: 26 }, (_, i) => {
    const r = mulberry(500 + i);
    return { d: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), s: 0.09 + r() * r() * 0.26 };
  });
  const relief = (d: Vector3) => {
    let h = 1 + nz(d.x * 2.2 + 50, d.y * 2.2 + d.z * 1.7, 64) * 0.07 + fine(d.x * 7, d.z * 7 + d.y * 5 + 20, 64) * 0.035;
    let shade = 0;
    for (const c of craters) {
      const a = d.distanceTo(c.d) / c.s;
      if (a < 1) {
        h -= (1 - a * a) * c.s * 0.13;
        shade = Math.max(shade, 1 - a);
      } else if (a < 1.3) h += (1.3 - a) * c.s * 0.1;
    }
    return { h, shade };
  };
  const tones = ['#968a9e', '#837890', '#6f6580', '#5a516c', '#463f58'];
  const out: [number, number, number][][] = tones.map(() => []);
  const inner: [number, number, number][] = [];
  const walls: [number, number, number][] = [];
  const P = (d: Vector3, s: number): [number, number, number] => [d.x * R * s, d.y * R * s, d.z * R * s];
  const open = new Map<string, [Vector3, Vector3, number]>();
  const key = (p: Vector3) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
  for (const [a, b, c] of tris) {
    const mid = a!.clone().add(b!).add(c!).normalize();
    if (gone(mid)) continue;
    const rm = relief(mid);
    const tone = Math.min(4, Math.max(0, Math.floor(1.6 + rm.shade * 2.6 - nz(mid.x * 4 + 70, mid.y * 4 + mid.z * 3, 64) * 2.2)));
    out[tone]!.push(P(a!, relief(a!).h), P(b!, relief(b!).h), P(c!, relief(c!).h));
    for (const [p, q] of [[a!, b!], [b!, c!], [c!, a!]] as const) {
      const back = `${key(q)}|${key(p)}`;
      if (open.has(back)) open.delete(back);
      else open.set(`${key(p)}|${key(q)}`, [p, q, 0]);
    }
  }
  for (const [p, q] of open.values()) {
    const a = P(p, relief(p).h);
    const b = P(q, relief(q).h);
    const c = P(p, 0.76);
    const d = P(q, 0.76);
    walls.push(a, c, b, b, c, d);
  }
  for (const [a, b, c] of tris) if (gone(a!.clone().add(b!).add(c!).normalize())) inner.push(P(a!, 0.6 + fine(a!.x * 6, a!.y * 6 + a!.z * 4, 64) * 0.12), P(b!, 0.6 + fine(b!.x * 6, b!.y * 6 + b!.z * 4, 64) * 0.12), P(c!, 0.6 + fine(c!.x * 6, c!.y * 6 + c!.z * 4, 64) * 0.12));
  const g = new Group();
  g.position.set(cx, cy, cz);
  const k = ctx.kit();
  out.forEach((pts, i) => pts.length && k.tris(pts, { c: tones[i]!, ao: 0 }));
  k.tris(walls, { c: '#7a3f3a', ao: 0 });
  if (inner.length) k.tris(inner, { c: '#3d2b44', ao: 0 });
  // glowing heart and the old works inside the cavity
  k.ball(R * 0.3, { y: -R * 0.3, c: '#ff9a5a', glow: 0.75, n: 14 });
  const rnd = mulberry(9);
  for (let i = 0; i < 60; i++) {
    const d = bite.clone().add(new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1)).normalize();
    const s = 0.62 + rnd() * 0.1;
    k.box(0.18 + rnd() * 0.7, 0.14 + rnd() * 0.5, 0.18 + rnd() * 0.5, { x: d.x * R * s, y: d.y * R * s, z: d.z * R * s, c: i % 4 === 0 ? MINT : '#8d8296', glow: i % 4 === 0 ? 1 : 0, ry: i * 37 });
  }
  for (let i = 0; i < 5; i++) k.beam(P(bite.clone().add(new Vector3(-0.5 + i * 0.2, 0.35, 0)).normalize(), 0.62), P(bite.clone().add(new Vector3(0.3 - i * 0.14, -0.45, 0)).normalize(), 0.66), 0.14, { c: '#6b6276' });
  g.add(ctx.mesh(k, {}, { glow: 1.6 }));
  ctx.put(g, false);
  ctx.tick((time) => (g.rotation.y = Math.sin(time * 0.05) * 0.14));
  ctx.glow({ x: cx + bite.x * R * 0.5, y: cy + bite.y * R * 0.5, z: cz + bite.z * R * 0.5, color: '#ff8a5a', size: R * 0.75, power: 0.3, pulse: 0.2 });

  // fragments spilling out of the bite and a thin ring of grit
  const swarm = new Group();
  swarm.position.set(cx, cy, cz);
  const rock = new Kit('#6f6480').rock(1, { seed: 3, rough: 0.7 }).build();
  const r = mulberry(1234);
  const items: { x: number; y: number; z: number; ry: number; s: number; c?: string }[] = [];
  for (let i = 0; i < (ctx.near ? 170 : 40); i++) {
    const u = r();
    const d = bite.clone().add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9 + u)).normalize();
    const rr = R * (1.04 + u * 0.75);
    items.push({ x: d.x * rr, y: d.y * rr, z: d.z * rr, ry: r() * 360, s: (0.12 + Math.pow(r(), 3) * 1.3) * (1.1 - u * 0.6), c: r() > 0.7 ? '#e0a080' : '#ffffff' });
  }
  for (let i = 0; i < (ctx.near ? 260 : 60); i++) {
    const a = r() * 6.283;
    const rr = R * (1.45 + r() * 0.3);
    items.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.16 + (r() - 0.5), z: Math.sin(a) * rr * 0.75, ry: r() * 360, s: 0.08 + Math.pow(r(), 4) * 0.55 });
  }
  const inst = ctx.instances(rock, items, {}, true);
  swarm.add(inst);
  ctx.put(swarm);
  ctx.tick((time) => {
    swarm.rotation.y = Math.sin(time * 0.07) * 0.22;
    swarm.position.y = cy + Math.sin(time * 0.21) * 0.3;
  });
}

/** Desert shard with rock needles and a stepped lantern temple. */
function desertShard(ctx: WorldCtx): void {
  underside(ctx, { rim: 2.2, depth: 9, colors: ['#8d6256', '#6b4644', '#4a3138', '#2f2130'], seed: 5 });
  const k = ctx.kit('#c9a88e');
  k.box(5.2, 0.7, 5.2, { top: 0.94 }).box(4, 0.7, 4, { y: 0.7, top: 0.94 }).box(2.9, 0.7, 2.9, { y: 1.4, top: 0.94, c: '#d6b89c' });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    k.box(0.45, 2.3, 0.45, { x: x * 0.85, z: z * 0.85, y: 2.1, c: '#e0c6a8' });
    k.cyl(0.12, 0.28, 3.4, { x: x * 2.25, z: z * 2.25, y: 0.7, n: 4, c: '#b8927a' }).spire(0.2, 0.5, 4, { x: x * 2.25, z: z * 2.25, y: 4.1, c: GOLD });
  }
  k.box(2.4, 0.35, 2.4, { y: 4.4 }).spire(1.5, 1.7, 8, { y: 4.75, c: '#7c5560' }).spire(0.18, 1.1, 4, { y: 6.2, c: GOLD });
  k.ball(0.45, { y: 2.85, c: MINT, glow: 1, n: 12 });
  for (let i = 0; i < 6; i++) k.box(1.4, 0.24, 0.45, { z: 2.6 + i * 0.32, y: 1.4 - i * 0.26, c: '#b8927a' });
  ctx.mesh(k, { ground: true, y: -0.1 }, { glow: 2.6 });
  ctx.glow({ y: ctx.h(0, 0) + 2.9, color: MINT, size: 2.4, power: 0.5, pulse: 0.2 });
  if (ctx.near) {
    const tent = ctx.kit('#a3502e').spire(0.55, 0.7, 6).box(0.2, 0.3, 0.2, { z: 0.42, c: AMBER, glow: 1 });
    for (const [x, z, ry] of [[-4.5, 4, 20], [-3.2, 5.6, 80], [4.6, 3.6, -40], [3, 6, 10]] as const) ctx.mesh(tent, { x, z, ry, ground: true }, { glow: 2.4 });
    ctx.fire({ x: -3.8, z: 4.6, size: 0.25 });
    ctx.plant('boulder', { n: 90, size: [0.2, 0.55], tint: ['#e8c0a8', '#c9a090'], area: (x, z) => (Math.hypot(x, z) > 4.5 && Math.hypot(x, z) < 13 ? 1 : 0) });
    ctx.weather({ kind: 'sand', amount: 0.12, reach: 11, height: 4, y: 3 });
  }
}

/** A slab of endless city with stacked towers and lanes of traffic. */
function cityShard(ctx: WorldCtx): void {
  underside(ctx, { rim: 2.2, depth: 8, colors: ['#2b3044', '#22263a', '#1a1c2e', '#131421'], seed: 8 });
  const r = mulberry(91);
  const k = ctx.kit('#3a4058');
  const lights = ['#ffc27a', '#ffc27a', '#7fe6e0', '#ff7fb0'];
  const n = ctx.near ? 150 : 45;
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 25;
    const z = (r() - 0.5) * 25;
    if (Math.abs(x) + Math.abs(z) > 17.5 || ctx.h(x, z) < 0.5) continue;
    const centre = Math.max(0, 1 - Math.hypot(x, z) / 13);
    const h = 0.8 + r() * 2.2 + centre * centre * r() * 6;
    const w = 0.6 + r() * 0.8;
    const c = ['#3a4058', '#4a4f68', '#2f3450', '#5a566c'][i % 4]!;
    const lc = lights[Math.floor(r() * lights.length)]!;
    k.at({ x, z, y: 0.95, ry: r() > 0.7 ? 45 : 0 }, () => {
      if (i % 3 === 0) k.cyl(w * 0.42, w * 0.55, h, { n: 8, c });
      else k.box(w, h, w * (0.7 + (i % 5) * 0.1), { c, top: i % 4 === 1 ? 0.7 : 1 });
      if (h > 2.6) k.cyl(w * 0.22, w * 0.3, h * 0.35, { y: h, n: 8, c }).cyl(0.02, 0.02, 0.8, { y: h * 1.35, n: 4, c: '#8a8ea0' });
      for (let y = 0.35; y < h - 0.2; y += 0.55) if (r() > 0.35) k.box(w * (i % 3 === 0 ? 0.88 : 1.02), 0.07, w * (i % 3 === 0 ? 0.88 : 0.72 + (i % 5) * 0.1), { y, c: lc, glow: r() > 0.5 ? 0.75 : 0.4, ao: 0 });
    });
  }
  ctx.mesh(k, {}, { glow: 1.8, gloss: 0.2 });
  // traffic: rings of little craft above the roofs
  const lanes = ctx.near ? ([[6.5, 3.6, 0.22, '#ffd27a'], [10, 5.2, -0.16, '#7ff2e6'], [13.5, 2.4, 0.11, '#ff7a9a']] as const) : ([] as const);
  lanes.forEach(([rad, y, speed, c], li) => {
    const car = new Kit(c).box(0.11, 0.09, 0.5, { glow: 1, ao: 0 }).build();
    const items = Array.from({ length: 34 }, (_, i) => {
      const a = (i / 34) * 6.283 + r() * 0.12;
      return { x: Math.sin(a) * rad, z: Math.cos(a) * rad * 0.8, y: y + (r() - 0.5) * 0.3, ry: (a * 180) / Math.PI + 90, s: 0.8 + r() * 0.6 };
    });
    const m = ctx.instances(car, items, { glow: 3 }, true);
    m.rotation.z = (li - 1) * 0.06;
    ctx.tick((t) => (m.rotation.y = t * speed * 0.5));
  });
  ctx.glow({ y: 3, color: '#ff9a6a', size: 9, power: 0.12 });
}

/** A lonely crystal asteroid with a listening station, and a small green isle in a veil of mist. */
function farRocks(ctx: WorldCtx): void {
  const k = ctx.kit('#5b5468');
  k.rock(3.2, { y: -1.2, seed: 12, rough: 0.7, squash: 0.9 }).rock(1.7, { x: 2, y: -2.4, seed: 4, c: '#474155' }).rock(1.2, { x: -2.3, y: 0.4, seed: 8, c: '#6b6378' });
  const r = mulberry(31);
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.283;
    k.spire(0.18 + r() * 0.3, 0.8 + r() * 2, 5, { x: Math.cos(a) * (1 + r() * 2), z: Math.sin(a) * (1 + r() * 2), y: 0.3 + r() * 1.2, rx: Math.sin(a) * 45, rz: -Math.cos(a) * 45, c: i % 2 ? '#9fdcff' : '#c7a8ff', glow: 0.6 });
  }
  k.cyl(0.8, 0.9, 0.7, { y: 2.3, n: 8, c: '#8d8a92' }).cyl(0.4, 0.5, 0.6, { y: 3, n: 8, c: '#a5a2aa' }).box(0.08, 1.2, 0.08, { y: 3.6, c: '#6e6a72' }).box(0.12, 0.12, 0.12, { y: 4.8, c: '#ff5a4a', glow: 1 });
  const nova = ctx.mesh(k, { x: -43, y: 11, z: 14 }, { glow: 2.4, gloss: 0.3 });
  ctx.glow({ x: -43, y: 12, z: 14, color: '#a8b8ff', size: 4, power: 0.3, pulse: 0.2 });
  ctx.tick((t) => {
    nova.rotation.y = t * 0.06;
    nova.position.y = 11 + Math.sin(t * 0.3) * 0.5;
  });

  const i = ctx.kit('#5a4a52');
  i.cone(3.4, 5, { rx: 180, n: 9, smooth: false }).rock(1.4, { x: 1.2, y: -3, seed: 21 });
  i.cyl(3.5, 3.4, 0.5, { n: 14, c: '#4f7a52' }).crown(1.6, { y: 0.3, c: '#5fa46a', squash: 0.6, seed: 3 }).crown(1.1, { x: -1.8, z: 0.8, y: 0.3, c: '#7fc47a', seed: 5 });
  i.crown(0.9, { x: 1.9, z: -0.9, y: 0.35, c: '#4a8a62', seed: 9 }).spire(0.3, 2.4, 6, { x: 1.4, z: 1.6, y: 0.4, c: WHITE }).ball(0.16, { x: 1.4, z: 1.6, y: 2.9, c: MINT, glow: 1, n: 8 });
  const isle = ctx.mesh(i, { x: 43, y: 12, z: 16 }, { glow: 2.6 });
  ctx.tick((t) => (isle.position.y = 12 + Math.sin(t * 0.27 + 2) * 0.45));
  if (ctx.near) {
    ctx.plume({ x: 43, y: 10.5, z: 16, color: '#a9a2d8', n: 22, height: 2, size: [1.6, 3.8], spread: 4, alpha: 0.2, life: 9 });
    ctx.fall([[45.6, 12.3, 18.2], [46.2, 11.8, 18.8], [46.4, 7, 19]], { w: 0.5, color: '#cdefe6' });
  }
}

const build: SceneBuilder = (ctx) => {
  underside(ctx, { rim: 2.5, depth: 23, colors: ['#9a4a30', '#78362a', '#54282a', '#3a1f2b', '#281826'], seed: 2 });
  outpost(ctx);
  wreck(ctx);
  dam(ctx);
  array(ctx);
  pylon(ctx, -30, 21, 4.6);
  pylon(ctx, 31, -15, 4.2);
  pylon(ctx, 3, -24.5, 3.6);
  tarworks(ctx);
  moon(ctx, 7, 28, -24, 11.5);

  desertShard(ctx.block('jedha', { x: -40, y: 8, z: -26, ry: 15 }));
  cityShard(ctx.block('coruscant', { x: 40, y: 7, z: -24, ry: -20 }));
  farRocks(ctx);

  if (ctx.near) {
    mills(ctx, [[-6.5, 7], [-7.5, 10.5], [6.2, 14], [-4, 17]]);
    glider(ctx);
    // glowing bulbs along water and forest edge
    const bulb = ctx.kit('#2f5c4b');
    for (const [x, z, h] of [[0, 0, 0.55], [0.18, 0.08, 0.36], [-0.14, 0.14, 0.26]] as const) bulb.cyl(0.015, 0.025, h, { x, z, n: 4 }).ball(0.075, { x, z, y: h, c: '#ffffff', glow: 1, n: 6, ao: 0 });
    const r = mulberry(55);
    const items: { x: number; z: number; s: number; ry: number; c: string }[] = [];
    for (let i = 0; i < 9000 && items.length < 230; i++) {
      const x = (r() - 0.5) * 76;
      const z = (r() - 0.5) * 64 + 4;
      if (!ctx.dry(x, z) || ctx.slope(x, z) > 0.9 || Math.max(ctx.mask('green', x, z), ctx.mask('wood', x, z) * 0.6) < r()) continue;
      items.push({ x, z, s: 0.55 + r() * 0.7, ry: r() * 360, c: ['#7ff2cf', '#7ff2cf', '#c79bff', '#ffd27a'][Math.floor(r() * 4)]! });
    }
    ctx.instances(bulb, items, { glow: 1.6 });
    const herd: [number, number, number, string][] = [[-6, 24, 0, '#c9855a'], [-4, 27, 0.5, '#d9a878'], [3.5, -5, 0.2, '#b9704e']];
    for (const [x, z, off, hide] of herd) {
      const g = grazer(ctx, hide);
      ctx.put(g.object, true);
      ctx.tick(g.tick);
      ctx.travel(g.object, [[x - 2.5, 0, z], [x, 0, z - 2], [x + 2.5, 0, z + 0.5], [x, 0, z + 2]], { speed: 0.35, ground: true, offset: off });
    }
    ctx.birds({ x: -8, y: 12, z: 4, n: 14, r: 13, color: '#e9d8c4' });
    ctx.birds({ x: 22, y: 13, z: -4, n: 7, r: 6, color: '#7ff2cf', size: 0.6 });
    ctx.weather({ kind: 'dust', amount: 0.5, reach: 34, height: 8, y: 3 });
  }

  ctx.plant('pine', { mask: 'wood', n: 1900, size: [0.55, 1.25], tint: ['#9fe0c4', '#c4f0d0', '#86c8b8'] });
  ctx.plant('bush', { mask: 'green', n: 900, size: [0.25, 0.6], tint: ['#ffffff', '#e8d890'] });
  ctx.plant('golden', { n: 170, size: [0.5, 0.95], tint: ['#ffc48a', '#ffd9a0'], area: (x, z) => (Math.hypot(x, z - 10) > 7 && Math.hypot(x + 1, z + 15) > 9 ? 0.6 : 0), maxSlope: 0.45, maxH: 4.6 });
  ctx.plant('dead', { n: 70, size: [0.5, 1], area: (x, z) => (Math.hypot(x - 21, z - 23) < 9 ? 1 : 0) });
  ctx.plant('boulder', { n: 520, size: [0.15, 0.6], maxSlope: 1.3, tint: ['#e89a70', '#c9765a', '#ffc0a0'] });
  ctx.plant('reed', { n: 260, size: [0.35, 0.7], mask: 'green' });
};
export default build;
