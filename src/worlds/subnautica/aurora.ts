import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';
import { SEA } from './water';

type P3 = [number, number, number];

const SHELL = '#d6d8d2';
const PANEL = '#b4bab8';
const BELLY = '#39444c';
const STRIPE = '#e07a24';
const DARK = '#171c21';
const LEN = 38;

/** half height, half width and centre line of the hull at u = 0 (stern) .. 1 (torn bow) */
const hull = (u: number): { h: number; w: number; y: number } => {
  const swell = Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.72)) ** 0.7;
  return { h: 2.8 + 4.9 * swell, w: 2.6 + 3.5 * swell, y: 0.9 * u };
};
const point = (u: number, a: number, grow = 0): P3 => {
  const { h, w, y } = hull(u);
  const s = Math.sin(a);
  const c = Math.cos(a);
  return [(0.5 - u) * LEN, y + Math.sign(s) * Math.abs(s) ** 0.86 * (h + grow) * (s > 0 ? 1 : 0.82), Math.sign(c) * Math.abs(c) ** 0.72 * (w + grow)];
};

/** The skin of the ship as bands of plates between `from` and a torn edge. */
function skin(k: Kit, near: boolean, from: number, edge: (a: number) => number): void {
  const N = near ? 44 : 18;
  const M = near ? 46 : 14;
  const normal = (u: number, a: number): P3 => {
    const e = 0.02;
    const p = point(u, a - e);
    const q = point(u, a + e);
    const r = point(Math.max(0, u - e), a);
    const t = point(Math.min(1, u + e), a);
    const ax = q[0] - p[0];
    const ay = q[1] - p[1];
    const az = q[2] - p[2];
    const bx = t[0] - r[0];
    const by = t[1] - r[1];
    const bz = t[2] - r[2];
    const n: P3 = [by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax];
    const out = n[1] * Math.sin(a) + n[2] * Math.cos(a) > 0 ? 1 : -1;
    return [n[0] * out, n[1] * out, n[2] * out];
  };
  for (let j = 0; j < N; j++) {
    const a0 = (j / N) * Math.PI * 2;
    const a1 = ((j + 1) / N) * Math.PI * 2;
    const side = Math.sin((a0 + a1) / 2);
    for (let i = 0; i < M; i++) {
      const at = (n: number, a: number) => from + (edge(a) - from) * (n / M);
      const u = (at(i, a0) + at(i + 1, a0)) / 2;
      const plate = ((i * 7 + j * 13) % 11) / 11;
      const seam = near && (i % 7 === 0 || (j % 6 === 0 && side > 0.3));
      const c = seam ? '#8e9694' : side < -0.3 ? BELLY : Math.abs(side - 0.16) < 0.12 ? (u > 0.1 && u < 0.66 ? STRIPE : SHELL) : side < 0 ? '#5a666c' : u > 0.8 ? ((i + j) % 3 ? '#7c7872' : '#4c4844') : plate > 0.8 ? PANEL : SHELL;
      const p = [point(at(i, a0), a0), point(at(i + 1, a0), a0), point(at(i + 1, a1), a1), point(at(i, a1), a1)] as const;
      const m = [normal(at(i, a0), a0), normal(at(i + 1, a0), a0), normal(at(i + 1, a1), a1), normal(at(i, a1), a1)] as const;
      k.tris([p[0], p[2], p[1], p[0], p[3], p[2]], { c, ao: 0 }, [m[0], m[2], m[1], m[0], m[3], m[2]]);
    }
  }
}

/**
 * The hero: the Aurora, broken on the slope east of the shallows, her torn bow towards the escape pod.
 * Our own simplified ship: whale shaped hull, four drives, bridge on the back, fire where the bow was.
 */
export function aurora(ctx: WorldCtx): void {
  const near = ctx.near;
  const k = ctx.kit(SHELL);
  const jag = (a: number) => 0.93 + Math.sin(a * 5) * 0.02 + Math.sin(a * 11 + 1) * 0.022 + (Math.sin(a) > 0.4 ? -0.045 : 0.015);
  skin(k, near, 0, jag);

  // what the broken bow lays open: decks, ribs and embers
  const cut = hull(0.9);
  const bx = (0.5 - 0.86) * LEN;
  k.cyl(cut.w * 0.94, cut.w * 0.94, 0.4, { x: bx + 1.6, y: cut.y, rz: 90, c: '#2a1710', n: 24, ao: 0 });
  for (let i = -2; i <= 2; i++) {
    const w = cut.w * 1.8 * Math.sqrt(1 - (i / 3.1) ** 2);
    k.box(3.4, 0.22, w, { x: bx - 0.2, y: cut.y + i * 1.9, c: '#4a4f52', ao: 0 });
    for (let j = 0; j < 4; j++) if ((i * 3 + j) % 4) k.box(1.2, 0.9, 0.5, { x: bx + 0.8, y: cut.y + i * 1.9 + 0.3, z: (j - 1.5) * w * 0.24, c: '#ff8a34', glow: 1.3, ao: 0 });
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + 0.2;
    const p = point(0.92, a, -0.25);
    const q = point(1, a, -0.7 - (i % 3) * 0.5);
    k.tube([p, [q[0] - (i % 4) * 0.5, q[1], q[2]]], (t) => 0.22 * (1 - t * 0.75), { c: i % 3 ? DARK : '#5a5650', n: 5 });
  }

  // drives: four big nozzles in a cross at the stern
  const stern = 0.5 * LEN;
  for (const [y, z] of [[2.6, 3.5], [2.6, -3.5], [-2.2, 3.5], [-2.2, -3.5]] as const) {
    k.cyl(2.15, 1.75, 7.6, { x: stern + 2.8, y, z, rz: 90, c: PANEL, n: near ? 20 : 10 });
    k.cyl(2.25, 2.25, 0.7, { x: stern - 0.6, y, z, rz: 90, c: STRIPE, n: near ? 20 : 10 });
    k.cyl(1.55, 2.0, 1.6, { x: stern + 4.2, y, z, rz: 90, c: DARK, n: near ? 20 : 10 });
    k.cyl(1.4, 1.4, 0.2, { x: stern + 4.35, y, z, rz: 90, c: '#5a2a1c', glow: 0.35, n: 16, ao: 0 });
    k.beam([stern - 3.4, y * 0.6, z * 0.5], [stern - 0.4, y, z], 1.5, { c: '#5a666c' });
  }
  // long sponsons on both flanks, ridge along the back
  for (const sz of [-1, 1]) {
    k.at({ x: 4.5, y: 0.4, z: sz * 6.1 }, () => {
      k.box(15, 1.7, 1.5, { y: -0.85, c: '#5a666c', top: 0.9 }).box(13.4, 0.5, 1.0, { y: 0.85, c: SHELL });
      if (near) for (let i = 0; i < 9; i++) k.box(1.0, 0.75, 0.12, { x: -5.6 + i * 1.4, y: -0.3, z: sz * 0.74, c: i % 4 === 1 ? '#ffb86a' : '#2a3238', glow: i % 4 === 1 ? 1.1 : 0, ao: 0 });
    });
    k.tube([0.06, 0.2, 0.36, 0.52, 0.68, 0.84].map((u) => point(u, sz > 0 ? 0.95 : Math.PI - 0.95, 0.1)), 0.24, { c: '#8e9694', n: 6 });
  }
  // fins
  k.extrude([[0, 0], [7.5, 0], [2.6, 6.4], [0.2, 6.6]], 0.5, { x: stern - 9, y: 4.0, c: SHELL }).extrude([[0.6, 4.6], [3.6, 4.6], [2.6, 6.4], [0.2, 6.6]], 0.56, { x: stern - 9, y: 4.0, c: STRIPE });
  for (const sz of [-1, 1]) k.at({ x: stern - 7.6, y: 1.2, z: sz * 4.2, rx: sz * 72 }, () => k.extrude([[0, 0], [6.4, 0], [2.2, 4.8], [0.4, 5]], 0.42, { c: PANEL }));

  // bridge and upper works
  for (const [x, w, h, d] of [[3.2, 9, 1.5, 4.4], [2.2, 5.6, 1.4, 3.2], [1.6, 2.9, 1.2, 2.3]] as const) {
    const y = 7.6 + (x === 3.2 ? 0 : x === 2.2 ? 1.4 : 2.7);
    k.box(w, h, d, { x: -x + 1, y: y - 0.3, c: x === 2.2 ? PANEL : SHELL, top: 0.86 });
    if (near) for (let i = 0; i < Math.round(w * 1.6); i++) for (const sz of [-1, 1]) if ((i * 5 + (sz + 1)) % 7) k.box(0.3, 0.22, 0.08, { x: -x + 1 - w * 0.4 + i * 0.5, y: y + 0.3, z: sz * d * 0.49, c: '#ffdca0', glow: 1.1, ao: 0 });
  }
  k.cyl(0.05, 0.1, 3.4, { x: -0.8, y: 11.2, c: '#5a666c', n: 6 }).ball(0.18, { x: -0.8, y: 14.5, c: '#ff4a30', glow: 2.6, ao: 0, n: 8 });

  // portholes, cargo gates and burnt holes along the flank
  if (near) {
    for (const [a, step] of [[0.02, 1], [Math.PI - 0.02, 1], [0.42, 2], [Math.PI - 0.42, 2]] as const)
      for (let i = 4; i < 44; i += step) {
        if ((i * 7) % 5 === 0) continue;
        const p = point(0.08 + i * 0.0172, a, 0.02);
        k.box(0.26, 0.2, 0.1, { x: p[0], y: p[1], z: p[2], c: '#ffd89a', glow: (i * 3) % 7 < 5 ? 1.2 : 0, ao: 0 });
      }
    for (const [u, a, r] of [[0.3, 0.32, 1.5], [0.56, 0.12, 1.9], [0.74, 0.5, 1.3], [0.45, 2.7, 1.6]] as const) {
      const p = point(u, a, 0.03);
      k.ball(r, { x: p[0], y: p[1] - r * 0.55, z: p[2] - Math.cos(a) * r * 0.75, squash: 0.62, c: '#16110f', ao: 0, n: 12 });
      k.ball(r * 0.4, { x: p[0], y: p[1] - r * 0.25, z: p[2] + Math.cos(a) * 0.02, squash: 0.6, c: '#ff6a1c', glow: 1.6, ao: 0, n: 8 });
    }
  }
  const pose = { x: 20.5, y: SEA - 0.4, z: -8, ry: 27, rx: -7, rz: -4, s: 1.1 };
  const ship = ctx.mesh(k, pose, { glow: 2.4, gloss: 0.4, paint: 0.22, flicker: 0.1 });

  if (near) {
    const plate = ctx.kit(PANEL);
    plate.box(1, 0.14, 0.7, { rz: 14, rx: 8 }).box(0.5, 0.12, 0.6, { x: 0.3, c: STRIPE, y: 0.12, rz: -10 });
    const spots = Array.from({ length: 110 }, () => {
      const t = ctx.rnd();
      const side = (ctx.rnd() - 0.5) * 20;
      return { x: 4 + t * 34 + side * 0.25, z: 4 - t * 19 + side, ry: ctx.rnd() * 360, s: 0.35 + ctx.rnd() ** 2 };
    }).filter((p) => Math.abs(p.x) < 42 && Math.abs(p.z) < 42);
    ctx.instances(plate, spots, { gloss: 0.3 });
  }

  // fire in the bow and on the back, one long black smoke trail
  ship.updateMatrixWorld(true);
  const world = (p: P3): P3 => {
    const v = ship.position.clone().set(...p).applyMatrix4(ship.matrix);
    return [v.x, v.y, v.z];
  };
  for (const [p, s] of [[[bx - 1.2, 3.4, 1.6], 2.2], [[bx + 0.4, 5.6, -1.4], 1.7], [[2.5, 6.6, 1.6], 1.1], [[stern - 1, 5, -2], 1.2]] as [P3, number][]) {
    const [x, y, z] = world(p);
    ctx.plume({ x, y, z, color: '#ff7a22', hot: '#ffe08a', n: 18, size: [s * 1.1, s * 0.3], height: s * 2.6, spread: s * 0.5, life: 1.1, alpha: 0.95, add: true, glow: 2.2, drift: [0.5, 0.1] });
    ctx.plume({ x, y: y + s, z, color: '#2c2c33', hot: '#6a4a40', n: 26, size: [s * 0.9, s * 3.4], height: 9 + s * 3, spread: 0.5, life: 9, alpha: 0.6, drift: [6, -2] });
    ctx.glow({ x, y: y + 0.6, z, color: '#ff7a22', size: s * 3.4, power: 0.5, pulse: 0.3 });
  }
}
