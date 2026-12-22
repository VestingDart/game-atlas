/** Own creatures: the great watching eye, its small servants, bats, slimes and fish. */
import { DoubleSide, Group, type Mesh } from 'three';
import type { WorldCtx } from '../../engine/world';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { Land } from './land';
import { floor } from './deco';
import { FRONT } from './depth';

type P3 = [number, number, number];

/** A kit as a mesh that belongs to `group` instead of the world. */
function part(ctx: WorldCtx, group: Group, k: Kit, mat: Parameters<WorldCtx['mesh']>[2] = {}): Mesh {
  const m = ctx.mesh(k, {}, { paint: 0, ...mat });
  ctx.group.remove(m);
  m.traverse((c) => c.layers.enable(1));
  group.add(m);
  return m;
}

/** Point on a sphere: `a` is the angle away from the front (+z), `b` goes round it. */
const onBall = (rad: number, a: number, b: number): P3 => [Math.sin(a) * Math.cos(b) * rad, Math.sin(a) * Math.sin(b) * rad, Math.cos(a) * rad];

function ring(k: Kit, rad: number, a0: number, a1: number, n: number, colors: string[], glow = 0): void {
  for (let i = 0; i < n; i++) {
    const b0 = (i / n) * Math.PI * 2;
    const b1 = ((i + 1) / n) * Math.PI * 2;
    k.face([onBall(rad, a0, b0), onBall(rad, a1, b0), onBall(rad, a1, b1), onBall(rad, a0, b1)], { c: colors[i % colors.length]!, ao: 0, glow });
  }
}

/** The eye: ball, veins, iris, and a train of torn red cords behind it. */
function eye(ctx: WorldCtx, R: number, near: boolean, big: boolean): { root: Group; cords: Group } {
  const root = new Group();
  const n = near && big ? 32 : 12;
  const ball = ctx.kit('#e8dcd0');
  const step = near && big ? 0.16 : 0.45;
  for (let a = 0.6; a < Math.PI - 0.01; a += step)
    ring(ball, R, a, Math.min(Math.PI, a + step), n, a > 2.3 ? ['#b8685c', '#a85450'] : a > 1.7 ? ['#dcc0b4', '#d4b4aa'] : ['#f0e6da', '#e8dcd0']);
  // iris and pupil, slightly proud of the ball
  ring(ball, R * 1.012, 0.5, 0.62, n, ['#14505c'], 0.1);
  ring(ball, R * 1.02, 0.36, 0.5, n, ['#1e9c94', '#27b4a0'], 0.3);
  ring(ball, R * 1.025, 0.27, 0.36, n, ['#7ce0b0', '#48c8a4'], 0.45);
  ring(ball, R * 1.03, 0.001, 0.27, n, ['#0c0810']);
  const glint = onBall(R * 1.06, 0.3, 2.2);
  ball.box(R * 0.13, R * 0.13, R * 0.05, { c: '#ffffff', x: glint[0], y: glint[1], z: glint[2], glow: 1, ao: 0 });
  if (near && big) {
    const r = mulberry(31);
    for (let v = 0; v < 23; v++) {
      let b = (v / 23) * Math.PI * 2 + r() * 0.3;
      const path: P3[] = [];
      for (let a = 2.5; a > 0.62 + r() * 0.45; a -= 0.18) {
        b += (r() - 0.5) * 0.3;
        path.push(onBall(R * 1.008, a, b));
      }
      ball.tube(path, (t) => R * 0.042 * (1 - t * 0.82), { c: '#b01830', n: 4 });
    }
  }
  part(ctx, root, ball, { gloss: big ? 0.5 : 0, glow: 1 });
  const cords = new Group();
  const k = ctx.kit('#8c1c2c');
  const r = mulberry(5);
  const count = big ? (near ? 13 : 6) : 4;
  for (let i = 0; i < count; i++) {
    const b = (i / count) * Math.PI * 2;
    const s = onBall(R * 0.9, 2.6 + r() * 0.3, b);
    const len = R * (1.5 + r() * 1.3);
    const phase = r() * 6;
    const path: P3[] = [];
    for (let j = 0; j <= (near ? 8 : 3); j++) {
      const t = j / (near ? 8 : 3);
      path.push([s[0] * (1 + t * 0.25) + Math.sin(t * 6 + phase) * R * 0.14 * t, s[1] * (1 + t * 0.25) + Math.cos(t * 5 + phase) * R * 0.14 * t - t * t * R * 0.25, s[2] - t * len]);
    }
    k.tube(path, (t) => R * 0.15 * (1 - t * 0.85), { c: i % 2 ? '#8c1c2c' : '#b83440', n: near ? 6 : 3 });
  }
  part(ctx, cords, k);
  root.add(cords);
  return { root, cords };
}

export function creatures(ctx: WorldCtx, land: Land): void {
  const near = ctx.near;
  const r = mulberry(19);

  // ---- the great eye hangs in front of the case and watches the little house
  const boss = eye(ctx, 4, near, true);
  boss.root.position.set(3, 50, 5.2);
  boss.root.rotation.order = 'YXZ';
  ctx.put(boss.root);
  const look = (t: number) => {
    boss.root.position.set(3 + Math.sin(t * 0.35) * 1.2, 50 + Math.sin(t * 0.8) * 0.6, 5.2);
    boss.root.rotation.set(0.36 + Math.sin(t * 0.5) * 0.08, -0.82 + Math.sin(t * 0.33) * 0.12, 0);
    boss.cords.rotation.z = Math.sin(t * 1.3) * 0.16;
  };
  look(0);
  ctx.tick(look);
  if (!near) return;

  // servants
  for (let i = 0; i < 6; i++) {
    const s = eye(ctx, 0.55 + (i % 3) * 0.1, near, false);
    ctx.put(s.root);
    const cx = 3 + Math.cos(i * 2.1) * 7;
    const cy = 46 + Math.sin(i * 2.7) * 4.5;
    const path: P3[] = [0, 1, 2, 3, 4].map((k) => [cx + Math.cos(k * 1.256 + i) * 3, cy + Math.sin(k * 2.5 + i) * 1.2, 4.6 + Math.sin(k * 1.256 + i) * 1.8]);
    ctx.travel(s.root, path, { speed: 1.6, offset: i / 6 });
  }

  // ---- bats in the caves
  const bats: [number, number, number][] = [[-8, 20, 6], [-4, 19, 4], [13, 17.8, 7], [16, 17, 5], [22, 27, 3], [-28, 25, 3], [0, 8, 12], [-14, 7.4, 8]];
  bats.forEach(([x, y, w], i) => {
    const bat = new Group();
    const body = ctx.kit(y < 10 ? '#c03c28' : '#7c6490');
    body.box(0.3, 0.34, 0.3, { y: -0.15 });
    for (const s of [-1, 1]) {
      body.spire(0.08, 0.22, 4, { x: s * 0.1, y: 0.17 });
      body.box(0.07, 0.07, 0.04, { c: '#ffd840', x: s * 0.08, y: 0.02, z: 0.16, glow: 1.4, ao: 0 });
    }
    part(ctx, bat, body);
    const wings = [1, -1].map((s) => {
      const k = ctx.kit(y < 10 ? '#8c2418' : '#5a4670');
      k.face([[0, 0.1, 0], [s * 0.75, 0.32, 0], [s * 0.6, -0.05, 0], [s * 0.4, 0.02, 0], [s * 0.25, -0.14, 0], [0, -0.08, 0]], { ao: 0 });
      return part(ctx, bat, k, { side: DoubleSide });
    });
    ctx.put(bat);
    const path: P3[] = [0, 1, 2, 3, 4, 5].map((k) => [x + Math.cos(k * 1.047) * w * 0.55, y + Math.sin(k * 2.094 + i) * 0.8, FRONT + 0.2 + Math.sin(k * 1.047) * 0.3]);
    ctx.travel(bat, path, { speed: 2.4, offset: r() });
    // they are seen from the side, so the wings always face the glass
    ctx.tick((t) => {
      bat.rotation.set(0, 0, 0);
      wings.forEach((m, k) => (m.rotation.y = (k ? -1 : 1) * Math.sin(t * 11 + i * 2) * 0.9));
    });
  });

  // ---- slimes hop about
  const slimes: [number, number, string, number][] = [[2.9, 46, '#4cd85c', 1], [-9.6, 46, '#48a0f0', 0.8], [-33.5, 46, '#a0e040', 0.9], [27.5, 46, '#a0e8ff', 0.75], [31.5, 46, '#f0b840', 0.7], [11.8, 16.5, '#b060e0', 0.9], [-25.5, 25, '#f06060', 0.7], [-13, 46, '#9060d8', 0.75]];
  slimes.forEach(([x, y, c, s], i) => {
    const y0 = floor(land, x, y);
    const g = new Group();
    const shell = ctx.kit(c);
    shell.box(1.3, 0.55, 1, {}).box(1.05, 0.3, 0.85, { y: 0.55 }).box(0.6, 0.18, 0.55, { y: 0.85 });
    part(ctx, g, shell, { opacity: 0.78 });
    const face = ctx.kit('#14141c');
    for (const e of [-0.24, 0.24]) face.box(0.14, 0.24, 0.05, { x: e, y: 0.35, z: 0.52, ao: 0 });
    face.box(0.16, 0.12, 0.05, { c: '#ffffff', x: -0.42, y: 0.7, z: 0.44, ao: 0, glow: 0.5 });
    part(ctx, g, face);
    g.scale.setScalar(s);
    ctx.put(g);
    const z = i < 5 || i === 7 ? 1.6 : 0.8;
    const hop = (t: number) => {
      const p = (t * 0.55 + i * 0.37) % 1;
      const up = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0;
      const squash = p >= 0.45 && p < 0.6 ? 0.22 * Math.sin(((p - 0.45) / 0.15) * Math.PI) : 0;
      g.position.set(x, y0 + up * 1.3, z);
      g.scale.set(s * (1 + squash), s * (1 - squash + up * 0.12), s * (1 + squash));
    };
    hop(0);
    ctx.tick(hop);
  });

  // ---- fish in both seas
  for (const [x, y, c] of [[-43, 31.5, '#f08838'], [-41.5, 29.5, '#d0d8e8'], [43, 30.5, '#f0d048'], [41.8, 32.5, '#f06878']] as const) {
    const k = ctx.kit(c);
    k.box(0.3, 0.36, 0.7, { y: -0.18 }).box(0.08, 0.5, 0.22, { y: -0.25, z: -0.45 });
    for (const s of [-0.16, 0.16]) k.box(0.02, 0.1, 0.1, { c: '#101018', x: s, y: 0, z: 0.22, ao: 0 });
    const f = ctx.mesh(k, {}, { paint: 0 });
    ctx.travel(f, [[x - 1.6, y, FRONT + 0.02], [x, y + 0.4, FRONT + 0.3], [x + 1.6, y, FRONT + 0.02], [x, y - 0.4, FRONT - 0.3]], { speed: 1, offset: r() });
  }

  // ---- a minecart on its way through the cavern
  const cart = ctx.kit('#8c8c98');
  cart.box(0.8, 0.5, 1.2, { y: 0.2, top: 1.2 }).box(0.6, 0.12, 0.9, { c: '#f0c028', y: 0.66, glow: 0.4 });
  for (const x of [-0.34, 0.34]) for (const z of [-0.4, 0.4]) cart.box(0.14, 0.3, 0.3, { c: '#3c3c48', x, z });
  const m = ctx.mesh(cart, {}, { paint: 0 });
  const roll = (t: number) => {
    const u = (t * 0.11) % 2;
    m.position.set(4.4 + (u < 1 ? u : 2 - u) * 17.6, 15.5, 1);
    m.rotation.y = Math.PI / 2;
  };
  roll(0.4);
  ctx.tick(roll);
}
