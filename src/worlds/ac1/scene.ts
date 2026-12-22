import { Group, Mesh } from 'three';
import type { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import { sailship, boat } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { BONE, BONE2, DARK, GREY, GREY2, SHADE, WIN, WOOD, banner, crag, curtain, houses, minaret, square, tent } from './build';
import { AKKON, ARSUF, DAMASCUS, JERUSALEM, MASYAF, TOWERS, VILLAGES, type P2 } from './shape';

const MY = 2.0;
/** height of the fortress rock */
const TOP = 9.2;
/** the whole fortress is drawn larger than life */
const MS = 1.25;

/** The fortress of the order on its rock. Front (+z) faces south, towards the village and the valley. */
function masyaf(ctx: WorldCtx): void {
  const near = ctx.near;
  const k = ctx.kit(BONE);
  const plan: [number, number][] = [[-6.4, 0.4], [-4.8, -3.0], [-1.2, -4.0], [3.4, -3.5], [6.4, -1.2], [5.6, 1.8], [2.4, 3.4], [-0.6, 2.8], [-3.6, 3.6], [-5.8, 2.4]];
  crag(k, plan, TOP, { near, spread: 0.42, seed: 5 });
  if (near) {
    // boulders and buttress rocks around the foot
    const r = mulberry(12);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + r() * 0.2;
      const x = Math.cos(a) * (8.6 + r());
      const z = Math.sin(a) * (5.4 + r());
      if (z > 3 && Math.abs(x - 1) < 3.4) continue;
      k.rock(0.6 + r() * 0.9, { c: ['#a89a80', '#96876f', '#b5a78b'][i % 3], x, z, y: -0.2, seed: i + 2, squash: 0.8 + r() });
    }
    // a second shoulder of rock under the eastern tower
    crag(k, [[-1.4, -0.8], [0.6, -1.3], [1.5, 0.2], [0.4, 1.3], [-1.2, 0.8]].map(([x, z]) => [x!, z!] as [number, number]), TOP * 0.55, { near, spread: 0.3, seed: 9 });
  }
  // curtain wall along the rim, with towers
  const rim: P2[] = plan.map(([x, z]) => [x * 0.94, z * 0.9]);
  rim.forEach((a, i) => curtain(k, a, rim[(i + 1) % rim.length]!, TOP - 0.15, 1.15, { near, c: BONE2 }));
  [0, 1, 3, 4, 5, 9].forEach((i, n) => square(k, rim[i]![0], TOP - 1.3, rim[i]![1], 1.05 + (n % 2) * 0.2, 3.3 + (n % 3) * 0.45, { near, ry: n * 17 }));
  // gatehouse at the head of the stairs
  for (const s of [-1, 1]) square(k, 0.9 + s * 0.85, TOP - 2.2, 3.0, 0.85, 4.3, { near });
  k.box(0.9, 1.0, 0.5, { c: BONE, x: 0.9, y: TOP + 0.55, z: 3.0 });
  k.box(0.86, 1.2, 0.2, { c: WIN, glow: 0.55, x: 0.9, y: TOP - 0.6, z: 3.08, ao: 0 });
  // the keep: three stepped blocks and the master's tower
  k.at({ x: -0.6, y: TOP, z: -0.9 }, () => {
    k.box(5.2, 2.2, 3.4, { c: BONE });
    k.box(5.35, 0.14, 3.55, { c: SHADE, y: 2.2, ao: 0 });
    square(k, -0.3, 2.2, -0.2, 3.3, 1.9, { near, d: 2.5 });
    square(k, -0.6, 4.1, -0.35, 1.9, 2.0, { near });
    k.spire(1.45, 1.5, 4, { c: '#8a5a44', x: -0.6, y: 6.2, z: -0.35 });
    if (near) {
      for (let i = 0; i < 6; i++) k.box(0.22, 0.6, 0.06, { c: i % 3 ? DARK : WIN, glow: i % 3 ? 0 : 0.8, x: -2.1 + i * 0.84, y: 0.8, z: 1.72, ao: 0 });
      // the great window of the study
      k.box(0.85, 0.85, 0.05, { c: WIN, glow: 1, x: -0.6, y: 4.75, z: 0.62, ao: 0 });
      k.hoop(0.43, 0.07, { arc: 180, c: SHADE, x: -0.6, y: 5.58, z: 0.64 });
      for (const x of [-0.74, -0.46]) k.box(0.05, 0.85, 0.06, { c: DARK, x, y: 4.75, z: 0.66, ao: 0 });
    }
    square(k, 2.4, 0, 1.0, 1.2, 4.6, { near, roof: '#8a5a44' });
    // the beam for the leap of faith, far out over the drop
    k.box(0.24, 0.12, 2.1, { c: WOOD, x: -2.1, y: 4.0, z: 1.9, ao: 0 });
    k.beam([-2.1, 3.1, 0.9], [-2.1, 4.0, 2.2], 0.1, { c: WOOD });
  });
  // banners of the order
  for (const [x, y, z] of [[-6.0, TOP + 2.2, 0.4], [5.9, TOP + 2.4, -1.1], [1.75, TOP + 2.1, 3.0], [-1.2, TOP + 7.7, -1.2]] as const) banner(k, x, y, z, 1.8, '#e9e2d0', { c: '#8f2f28' });
  for (const s of [-1, 1]) k.box(0.45, 1.5, 0.05, { c: '#e9e2d0', x: 0.9 + s * 0.85, y: TOP - 0.3, z: 3.46, ao: 0 }).box(0.45, 0.22, 0.07, { c: '#8f2f28', x: 0.9 + s * 0.85, y: TOP + 0.5, z: 3.46, ao: 0 });
  // the garden behind the keep
  k.box(3.0, 0.12, 1.6, { c: '#5f7236', x: 3.4, y: TOP, z: -1.2, ao: 0 }).box(1.4, 0.14, 0.4, { c: '#5f97a0', x: 3.4, y: TOP + 0.01, z: -1.0, ao: 0 });
  if (near) for (let i = 0; i < 7; i++) k.cone(0.18, 0.9 + (i % 3) * 0.2, { c: '#33472a', x: 2.2 + i * 0.4, y: TOP + 0.1, z: -1.8 + (i % 2) * 1.2, n: 6 });
  // the stair up the rock, in two flights
  const flight = (a: [number, number, number], b: [number, number, number]) => {
    const n = near ? 18 : 5;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      k.box(1.0, 0.5, Math.max(0.35, Math.hypot(b[0] - a[0], b[2] - a[2]) / n + 0.08), { c: i % 2 ? '#cbbd9c' : '#b8a988', x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t - 0.45, z: a[2] + (b[2] - a[2]) * t, ry: (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI, ao: 0.1 });
    }
  };
  flight([-4.6, 0.3, 7.2], [3.6, 4.2, 5.3]);
  k.box(1.6, 4.2, 1.6, { c: '#9b8c72', x: 3.9, z: 5.0, top: 0.85 });
  flight([3.6, 4.3, 5.0], [0.9, TOP - 0.1, 3.5]);
  square(k, -5.2, 0, 7.3, 1.1, 2.0, { near });
  square(k, 4.4, 2.6, 5.2, 0.95, 2.0, { near });
  // lower palisade gate before the village
  curtain(k, [-9.5, 5.2], [-5.8, 7.4], 0, 0.9, { near, c: BONE2 });
  curtain(k, [-4.5, 7.6], [1.5, 8.2], 0, 0.9, { near, c: BONE2 });
  square(k, -9.5, 0, 5.2, 0.9, 1.7, { near });
  square(k, 1.5, 0, 8.2, 0.9, 1.7, { near });
  ctx.mesh(k, { x: MASYAF[0], y: MY - 0.1, z: MASYAF[1], s: MS }, { glow: 2.6 });
  if (near) for (const [x, z] of [[-1.0, 4.0], [2.6, 4.1]] as const) ctx.fire({ x: MASYAF[0] + x * MS, z: MASYAF[1] + z * MS, y: TOP * MS - 0.05, size: 0.4 });
}

/** Instanced flat-roofed houses inside a round quarter. */
function quarter(ctx: WorldCtx, list: { x: number; z: number; r: number; n: number; free?: [number, number, number][]; area?: (x: number, z: number) => boolean; tone?: string[]; s?: number }[]): void {
  const r = mulberry(31);
  for (const q of list) {
    const kits = houses(q.tone);
    const per: { x: number; z: number; y: number; ry: number; s: number }[][] = kits.map(() => []);
    const gap = (q.s ?? 1) * 0.86;
    let count = 0;
    const cells: [number, number][] = [];
    for (let z = -q.r; z <= q.r; z += gap) for (let x = -q.r; x <= q.r; x += gap) cells.push([x, z]);
    cells.sort(() => r() - 0.5);
    for (const [cx, cz] of cells) {
      if (count >= q.n) break;
      const x = q.x + cx + (r() - 0.5) * 0.2;
      const z = q.z + cz + (r() - 0.5) * 0.2;
      if (Math.hypot(x - q.x, z - q.z) > q.r || !ctx.dry(x, z) || ctx.slope(x, z) > 1) continue;
      if (q.free?.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr) || (q.area && !q.area(x, z))) continue;
      per[Math.floor(r() * kits.length)]!.push({ x, z, y: -0.06, ry: Math.round(r() * 3) * 90 + (r() - 0.5) * 18 - 8, s: (q.s ?? 1) * (0.85 + r() * 0.35) });
      count++;
    }
    per.forEach((l, i) => l.length && ctx.instances(kits[i]!, l, { glow: 2.4 }));
  }
}

/** A ring of walls with square towers on the ground, gates left open. */
function cityWall(ctx: WorldCtx, pts: P2[], o: { h: number; c: string; tower: number; gates: number[]; t?: number; every?: number }): void {
  const k = ctx.kit(o.c);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.max(1, Math.round(len / (o.every ?? 3)));
    for (let j = 0; j < m; j++) {
      const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const p = at(j / m);
      const q = at((j + 1) / m);
      const mid = at((j + 0.5) / m);
      const gate = o.gates.includes(i) && j === Math.floor(m / 2);
      const y = Math.max(0.05, ctx.h(mid[0], mid[1])) - 0.25;
      if (!gate) curtain(k, p, q, y, o.h, { c: o.c, near: ctx.near, t: o.t });
      else {
        for (const e of [0.12, 0.88]) {
          const g = at((j + e) / m);
          square(k, g[0], y, g[1], o.tower * 1.05, o.h + 1.25, { c: o.c, near: ctx.near, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI });
        }
      }
      square(k, p[0], Math.max(0.05, ctx.h(p[0], p[1])) - 0.3, p[1], o.tower, o.h + (j === 0 ? 0.95 : 0.55), { c: o.c, near: ctx.near, ry: (-Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI });
    }
  });
  ctx.mesh(k, {}, { glow: 2.4 });
}

/** Jerusalem: the Temple Mount with the golden dome, the long hall on it, the old town around. */
function jerusalem(ctx: WorldCtx): void {
  const near = ctx.near;
  const [x, z] = JERUSALEM;
  const y = ctx.h(x, z) - 0.1;
  const P = (dx: number, dz: number): P2 => [x + dx, z + dz];
  cityWall(ctx, [P(-6.6, -4.4), P(-1, -6.4), P(5.8, -5.4), P(6.6, 1), P(5.8, 5.4), P(-0.5, 6.2), P(-6.2, 4.4), P(-7, 0)], { h: 1.25, c: '#d2bd8e', tower: 0.95, gates: [1, 5, 6] });
  const k = ctx.kit('#d9c79c');
  // the platform
  const mx = 2.3;
  const mz = -0.4;
  k.at({ x: mx, z: mz }, () => {
    k.box(6.4, 1.4, 8.0, { c: '#c2aa7c', top: 0.98 });
    k.box(6.34, 0.1, 7.94, { c: '#e2d5b4', y: 1.4, ao: 0 });
    if (near) {
      // arches in the retaining wall, lamps burning in the vaults beneath
      for (let i = 0; i < 7; i++) {
        const ax = -2.6 + i * 0.86;
        k.box(0.44, 0.6, 0.05, { c: i % 3 === 1 ? WIN : DARK, glow: i % 3 === 1 ? 0.8 : 0, x: ax, y: 0.1, z: 3.98, ao: 0 });
        k.cyl(0.22, 0.22, 0.05, { c: i % 3 === 1 ? WIN : DARK, glow: i % 3 === 1 ? 0.8 : 0, x: ax, y: 0.7, z: 3.98, rx: 90, n: 10, ao: 0 });
      }
      for (let i = 0; i < 9; i++) k.box(0.1, 1.3, 0.18, { c: SHADE, x: -3.2, z: -3.4 + i * 0.85, y: 0 });
    }
  });
  // the Dome of the Rock
  k.at({ x: mx - 0.1, y: 1.5, z: mz - 1.3, s: 1.2 }, () => {
    k.cyl(2.0, 2.05, 0.16, { c: '#e8ddc0', n: 8, smooth: false, ry: 22.5 });
    k.cyl(1.55, 1.55, 0.5, { c: '#e6dcc4', y: 0.16, n: 8, smooth: false, ry: 22.5 });
    k.cyl(1.57, 1.57, 0.55, { c: '#2f6f8a', y: 0.66, n: 8, smooth: false, ry: 22.5 });
    k.cyl(1.66, 1.6, 0.12, { c: '#e8ddc0', y: 1.21, n: 8, smooth: false, ry: 22.5 });
    k.cyl(1.0, 1.5, 0.22, { c: '#8d9a9c', y: 1.33, n: 8, smooth: false, ry: 22.5 });
    k.cyl(0.98, 1.0, 0.62, { c: '#3b7f96', y: 1.45, n: 16 });
    k.lathe([[1.06, 0], [1.14, 0.22], [1.1, 0.6], [0.88, 1.0], [0.52, 1.28], [0.18, 1.42], [0.001, 1.48]], { c: '#e0a93c', y: 2.07, n: near ? 24 : 12, smooth: true, glow: 0.22, ao: 0.1 });
    k.cyl(0.03, 0.06, 0.45, { c: '#ffd370', y: 3.53, n: 5, glow: 0.8 }).hoop(0.14, 0.03, { c: '#ffd370', arc: 270, y: 3.95, glow: 0.8 });
    if (near) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 360;
      const s = Math.sin((a * Math.PI) / 180);
      const c = Math.cos((a * Math.PI) / 180);
      k.box(0.16, 0.34, 0.04, { c: WIN, glow: 0.8, x: s * 1.0, y: 1.58, z: c * 1.0, ry: a, ao: 0 });
      k.box(0.2, 0.34, 0.04, { c: i % 4 === 0 ? '#e8ddc0' : DARK, x: s * 1.46, y: 0.78, z: c * 1.46, ry: a, ao: 0 });
    }
  });
  // Solomon's Temple: the long hall with its grey dome at the southern end
  k.at({ x: mx, y: 1.5, z: mz + 2.7 }, () => {
    k.box(3.4, 0.9, 1.9, { c: '#dccfae' }).roof(3.5, 0.55, 2.0, { c: '#8a8d8c', y: 0.9, hip: 0.1 });
    k.box(1.0, 1.4, 2.0, { c: '#dccfae' }).roof(2.1, 0.6, 1.1, { c: '#8a8d8c', y: 1.4, ry: 90 });
    k.cyl(0.5, 0.5, 0.35, { c: '#dccfae', y: 1.5, z: -0.45, n: 12 }).ball(0.55, { c: '#76818a', y: 1.85, z: -0.45, half: true, n: 14 });
    if (near) for (let i = 0; i < 7; i++) k.box(0.28, 0.5, 0.06, { c: i % 2 ? DARK : WIN, glow: i % 2 ? 0 : 0.7, x: -1.35 + i * 0.45, z: 1.03, ao: 0 });
  });
  // church with the round dome and cross, the citadel tower
  k.at({ x: -3.2, z: -2.2 }, () => {
    k.box(2.0, 0.9, 1.4, { c: '#cbb790' }).roof(2.1, 0.45, 1.5, { c: '#9a7357', y: 0.9 });
    k.cyl(0.6, 0.6, 1.5, { c: '#cbb790', x: -1.0, n: 12 }).ball(0.64, { c: '#6d7a80', x: -1.0, y: 1.5, half: true, n: 14 });
    k.box(0.06, 0.45, 0.06, { c: '#d8aa50', x: -1.0, y: 2.1, glow: 0.5 }).box(0.26, 0.06, 0.06, { c: '#d8aa50', x: -1.0, y: 2.38, glow: 0.5 });
    square(k, 1.2, 0, 0.3, 0.7, 2.3, { c: '#cbb790', near });
  });
  square(k, -6.1, 0, 0.8, 1.5, 3.1, { c: '#c6ad7e', near });
  square(k, -5.0, 0, 1.4, 1.0, 2.0, { c: '#c6ad7e', near });
  minaret(k, 5.0, -4.2, 4.2, 0.24, { square: true });
  minaret(k, 5.2, 3.6, 3.8, 0.22);
  // the bureau: a house with an open court, a wooden lattice over it and cushions below
  k.at({ x: -3.4, z: 2.6, s: 1.15 }, () => {
    for (const [w, d, px, pz] of [[2.0, 0.34, 0, -0.75], [2.0, 0.34, 0, 0.75], [0.34, 1.16, -0.83, 0], [0.34, 1.16, 0.83, 0]] as const) k.box(w, 1.25, d, { c: '#e6dab8', x: px, z: pz });
    k.box(1.34, 0.06, 1.18, { c: '#8c3a2e', y: 0.04, ao: 0 });
    k.box(0.4, 0.14, 0.4, { c: '#5f97a0', x: 0.25, y: 0.1, z: 0.1, ao: 0 });
    for (const [px, pz, c] of [[-0.4, -0.35, '#c98a35'], [-0.45, 0.2, '#3f6a72'], [0.35, -0.4, '#a6452f']] as const) k.box(0.3, 0.14, 0.3, { c, x: px, y: 0.1, z: pz, ry: 20, ao: 0 });
    for (let i = 0; i < 5; i++) k.box(0.06, 0.06, 1.5, { c: WOOD, x: -0.55 + i * 0.275, y: 1.28, ao: 0 });
    k.box(1.6, 0.06, 0.06, { c: WOOD, y: 1.34, ao: 0 });
    k.box(0.16, 0.24, 0.16, { c: WIN, glow: 1.3, x: -0.55, y: 0.1, z: 0.45, ao: 0 });
    banner(k, 0.95, 1.2, 0.85, 1.0, '#e9e2d0', { c: '#8f2f28' });
  });
  ctx.mesh(k, { x, y, z }, { glow: 2.4, gloss: 0.12 });
  if (near) quarter(ctx, [{ x, z, r: 6.4, n: 190, free: [[x + mx, z + mz - 3, 3.6], [x + mx, z + mz, 4.0], [x + mx, z + mz + 3, 3.6], [x - 3.4, z - 2.2, 2.0], [x - 4, z - 2.2, 1.6], [x - 3.4, z + 2.6, 1.7], [x - 5.6, z + 1, 1.5]], s: 0.82 }]);
}

/** Damascus: the great mosque with its court, the citadel, the souks, palms all around. */
function damascus(ctx: WorldCtx): void {
  const near = ctx.near;
  const [x, z] = DAMASCUS;
  const y = ctx.h(x, z) - 0.1;
  const P = (dx: number, dz: number): P2 => [x + dx, z + dz];
  cityWall(ctx, [P(-5.6, -2.4), P(-3, -4.8), P(3, -5), P(5.6, -2), P(5.4, 2.4), P(2, 4.2), P(-3, 4), P(-5.8, 1.4)], { h: 1.0, c: '#c9a86c', tower: 0.8, gates: [1, 3, 5, 7], every: 2.6 });
  const k = ctx.kit('#e0cfa6');
  // the Umayyad mosque
  k.at({ x: 0.3, z: -0.6 }, () => {
    k.box(6.0, 0.24, 4.4, { c: '#cdb98e' });
    k.box(5.6, 0.04, 2.3, { c: '#f0e8d2', y: 0.24, z: 0.6, ao: 0 });
    // arcades around the court
    for (let i = 0; i <= 14; i++) k.box(0.13, 0.62, 0.13, { x: -2.8 + i * 0.4, y: 0.24, z: 1.95 });
    k.box(5.8, 0.2, 0.5, { c: '#d8b878', y: 0.86, z: 2.05, ao: 0 });
    for (const s of [1, -1]) {
      for (let i = 0; i <= 5; i++) k.box(0.13, 0.62, 0.13, { x: s * 2.8, y: 0.24, z: -0.4 + i * 0.42 });
      k.box(0.5, 0.2, 2.6, { c: '#d8b878', x: s * 2.85, y: 0.86, z: 0.65, ao: 0 });
    }
    // prayer hall
    k.box(5.6, 1.15, 1.6, { y: 0.24, z: -1.3 }).roof(5.7, 0.6, 1.75, { c: '#7f9488', y: 1.39, z: -1.3, hip: 0.05 });
    k.box(1.4, 1.9, 1.8, { y: 0.24, z: -1.25 }).roof(1.9, 0.7, 1.5, { c: '#7f9488', y: 2.14, z: -1.25, ry: 90 });
    k.cyl(0.62, 0.62, 0.5, { y: 2.6, z: -1.35, n: 8 }).ball(0.68, { c: '#88a096', y: 3.1, z: -1.35, half: true, n: 14, squash: 1.05 });
    k.spire(0.05, 0.45, 4, { c: '#e0ae48', y: 3.75, z: -1.35, glow: 0.6 });
    k.box(0.7, 1.0, 0.05, { c: '#c58a34', glow: 0.25, y: 0.9, z: -0.34, ao: 0 });
    if (near) for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 1.5) k.box(0.2, 0.55, 0.05, { c: i % 3 ? DARK : WIN, glow: i % 3 ? 0 : 0.7, x: -2.55 + i * 0.46, y: 0.45, z: -0.48, ao: 0 });
    // fountain and the little treasury on columns
    k.cyl(0.4, 0.44, 0.14, { c: '#d8ccac', y: 0.28, z: 0.7, n: 10 }).cyl(0.3, 0.3, 0.02, { c: '#5f97a0', y: 0.42, z: 0.7, n: 10 });
    for (let i = 0; i < 6; i++) k.cyl(0.05, 0.05, 0.55, { x: -1.7 + Math.sin(i * 1.05) * 0.34, z: 0.6 + Math.cos(i * 1.05) * 0.34, y: 0.28, n: 5 });
    k.cyl(0.46, 0.46, 0.34, { c: '#c09a50', x: -1.7, z: 0.6, y: 0.83, n: 8 }).ball(0.44, { c: '#88a096', x: -1.7, z: 0.6, y: 1.17, half: true, n: 10 });
    minaret(k, 3.0, -2.0, 5.6, 0.34, { square: true, c: '#ece2c8' });
    minaret(k, -3.0, -2.0, 4.6, 0.3, { square: true });
    minaret(k, 0, 2.35, 5.0, 0.3, { square: true });
  });
  // citadel in the north-west corner
  for (const [dx, dz, h] of [[-4.6, -2.6, 2.4], [-3.0, -3.5, 2.8], [-3.6, -1.7, 2.0]] as const) square(k, dx, 0, dz, 1.2, h, { c: '#b9985f', near });
  curtain(k, [-4.6, -2.6], [-3, -3.5], 0, 1.5, { c: '#b9985f', near });
  curtain(k, [-4.6, -2.6], [-3.6, -1.7], 0, 1.5, { c: '#b9985f', near });
  // vaulted souks with striped awnings
  for (const [dx, dz, len, ry] of [[-0.6, 2.9, 4.6, 0], [3.9, 0.4, 3.6, 90], [-3.9, 0.6, 2.6, 90]] as const) {
    k.at({ x: dx, z: dz, ry }, () => {
      k.box(len, 0.62, 0.62, { c: '#d6c092' });
      k.cyl(0.33, 0.33, len, { c: '#c7a56a', rz: 90, x: len / 2, y: 0.62, n: 10 });
      for (let i = 0; near && i < len / 0.7; i++) k.box(0.42, 0.05, 0.34, { c: ['#a6452f', '#c98a35', '#3f6a72', '#e3d3a8'][i % 4], x: -len / 2 + 0.35 + i * 0.7, y: 0.5, z: 0.46, rx: 20, ao: 0 });
      for (let i = 0; near && i < len / 0.9; i++) k.box(0.12, 0.12, 0.12, { c: WIN, glow: 1, x: -len / 2 + 0.5 + i * 0.9, y: 0.96, ao: 0 });
    });
  }
  ctx.mesh(k, { x, y, z }, { glow: 2.4 });
  if (near) quarter(ctx, [{ x, z, r: 5.3, n: 170, s: 0.8, tone: ['#e2cd9c', '#d0b27a', '#c79a62', '#eadfc0'], free: [[x + 0.3, z - 0.6, 2.9], [x - 1.8, z - 0.6, 2.2], [x + 2.4, z - 0.6, 2.2], [x - 3.8, z - 2.6, 1.8], [x - 0.6, z + 2.9, 1.0], [x - 2.2, z + 2.9, 1.0], [x + 1, z + 2.9, 1.0], [x + 3.9, z + 0.4, 1.2], [x - 3.9, z + 0.6, 1.1]] }, { x: x - 1, z: z + 6.6, r: 2.0, n: 16, s: 0.8 }]);
}

/** Akkon: grey crusader stone, double wall, the great keep, the cathedral and the harbour in smoke. */
function akkon(ctx: WorldCtx): void {
  const near = ctx.near;
  const [x, z] = AKKON;
  const y = Math.max(0.2, ctx.h(x + 1, z)) - 0.1;
  const P = (dx: number, dz: number): P2 => [x + dx, z + dz];
  cityWall(ctx, [P(-2.0, -2.8), P(1.6, -3.6), P(4.6, -2), P(4.8, 2.4), P(1.6, 3.6), P(-1.8, 2.8)], { h: 1.45, c: GREY, tower: 1.05, gates: [2], t: 0.45, every: 2.4 });
  cityWall(ctx, [P(2.0, -4.6), P(5.8, -2.6), P(6.0, 3.0), P(2.2, 4.6)], { h: 0.7, c: GREY2, tower: 0.75, gates: [1], every: 2.2 });
  const k = ctx.kit(GREY);
  // the citadel of the Hospitallers
  square(k, 2.4, 0, -1.2, 2.2, 3.6, { c: GREY, near });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) square(k, 2.4 + sx * 1.15, 0, -1.2 + sz * 1.15, 0.72, 4.4, { c: GREY2, near, roof: sz < 0 ? '#4c5662' : undefined });
  // the cathedral
  k.at({ x: 0.1, z: 0.8 }, () => {
    k.box(3.0, 1.5, 1.2, { c: '#9a9994' }).roof(3.1, 0.9, 1.35, { c: '#4c5662', y: 1.5 });
    k.box(0.9, 1.4, 2.4, { c: '#9a9994', x: 0.5 }).roof(2.5, 0.75, 1.0, { c: '#4c5662', x: 0.5, y: 1.4, ry: 90 });
    k.box(0.9, 3.4, 0.9, { c: '#a3a29c', x: -1.7 }).spire(0.7, 2.0, 4, { c: '#3f4854', x: -1.7, y: 3.4 });
    k.box(0.05, 0.4, 0.05, { c: '#c8b070', x: -1.7, y: 5.3 }).box(0.22, 0.05, 0.05, { c: '#c8b070', x: -1.7, y: 5.55 });
    if (near) {
      for (let i = 0; i < 5; i++) {
        for (const s of [1, -1]) k.box(0.16, 0.9, 0.3, { c: GREY2, x: -1.0 + i * 0.6, z: s * 0.72, top: 0.6 });
        k.box(0.14, 0.55, 0.05, { c: WIN, glow: 0.7, x: -0.72 + i * 0.5, y: 0.6, z: 0.63, ao: 0 });
      }
    }
  });
  banner(k, 2.4, 3.6, -1.2, 1.8, '#d8d4c8', { c: '#7c2620', cross: true });
  banner(k, -1.6, 0.5, -2.4, 3.0, '#2c2c30', { c: '#d8d4c8', cross: true });
  ctx.mesh(k, { x, y, z }, { glow: 2.4 });
  // breakwater with the tower at its end
  const h = ctx.kit(GREY2);
  const mole: P2[] = [P(-1.6, 3.2), P(-4.4, 4.6), P(-7.2, 4.0), P(-8.2, 1.8)];
  mole.slice(1).forEach((b, i) => curtain(h, mole[i]!, b, -0.3, 0.85, { c: GREY2, near, t: 0.7 }));
  square(h, x - 8.2, -0.3, z + 1.4, 1.2, 2.9, { c: GREY, near });
  h.box(0.3, 0.3, 0.3, { c: WIN, glow: 1.2, x: x - 8.2, y: 2.75, z: z + 1.4, ao: 0 });
  for (const dz of [-1.6, 0.2, 2.0]) h.box(2.6, 0.12, 0.34, { c: WOOD, x: x - 3.6, y: 0.1, z: z + dz });
  ctx.mesh(h, {}, { glow: 2.4 });
  for (const [dx, dz, n] of [[1.5, -1.0, 22], [-0.8, -2.0, 16], [3.8, 2.4, 14]] as const)
    ctx.plume({ x: x + dx, z: z + dz, y: y + 1.6, color: '#4a4744', hot: '#8a6a50', n: near ? n : 7, height: 7, size: [0.8, 3.4], drift: [3.5, 1.2], alpha: 0.7 });
  if (!near) return;
  quarter(ctx, [{ x: x + 1.2, z, r: 3.8, n: 75, s: 0.78, tone: ['#a5a29a', '#8f8d86', '#9b958a', '#b4b0a4'], free: [[x + 2.4, z - 1.2, 2.2], [x + 0.2, z + 0.8, 1.8], [x - 1.5, z + 0.8, 1.2]] }]);
  for (const [dx, dz, ry] of [[-4.6, -0.8, 30], [-4.4, 1.6, -60], [-6.6, -2.4, 100]] as const) ctx.mesh(sailship({ s: 2.4, hull: '#3d2e26', sail: '#cfc8b6', stripe: '#7c2620' }), { x: x + dx, y: -0.08, z: z + dz, ry });
  ctx.fire({ x: x + 1.5, z: z - 1.0, y: 1.6, size: 0.5 });
}

/** Arsuf: two camps facing each other on the coastal plain. */
function arsuf(ctx: WorldCtx): void {
  const near = ctx.near;
  const [x, z] = ARSUF;
  const k = ctx.kit('#e6ded0');
  const at = (dx: number, dz: number) => ({ x: x + dx, y: Math.max(0.05, ctx.h(x + dx, z + dz)) - 0.05, z: z + dz });
  for (const [dx, dz, c] of [[0.2, -2.4, '#e6ded0'], [1.6, -1.6, '#d8cfbc'], [0.0, -0.8, '#a6452f'], [1.8, -3.2, '#e6ded0']] as const) {
    const p = at(dx, dz);
    tent(k, p.x, p.y, p.z, dx === 0 ? 0.72 : 0.52, c, '#8f2f28');
  }
  for (const [dx, dz, c] of [[4.6, 1.2, '#c99a4a'], [5.4, 2.6, '#3f6a5a'], [3.8, 2.8, '#d8b878']] as const) {
    const p = at(dx, dz);
    tent(k, p.x, p.y, p.z, 0.55, c, '#2e4a40');
  }
  for (const [dx, dz, c, cross] of [[0.8, 0.2, '#e8e2d4', true], [1.2, 2.0, '#e8e2d4', true], [-0.2, 1.2, '#a6332a', false], [3.6, 0.6, '#d8a53c', false], [4.4, 3.4, '#35604c', false]] as const) {
    const p = at(dx, dz);
    banner(k, p.x, p.y, p.z, 2.0, c, cross ? { c: '#9c2a22', cross: true } : { c: '#2a241c' });
  }
  ctx.mesh(k);
  if (!near) return;
  // the two battle lines, figure by figure
  const soldier = (c: string, shield: string) => ctx.kit(c).box(0.11, 0.24, 0.09, {}).ball(0.055, { c: '#8f8a80', y: 0.23, n: 5 }).box(0.11, 0.15, 0.03, { c: shield, y: 0.07, z: 0.07 }).box(0.018, 0.5, 0.018, { c: WOOD, x: 0.08 });
  const r = mulberry(1191);
  for (const [c, shield, dx, ry] of [['#cfc9ba', '#9c2a22', 1.6, 90], ['#54483a', '#d8a53c', 3.1, -90]] as const) {
    const list: { x: number; z: number; ry: number; s: number }[] = [];
    for (let i = 0; i < 60; i++) list.push({ x: x + dx + (i % 3) * 0.3 * (ry > 0 ? -1 : 1) + (r() - 0.5) * 0.14, z: z - 0.4 + Math.floor(i / 3) * 0.2 + (r() - 0.5) * 0.1, ry: ry + (r() - 0.5) * 30, s: 1.1 });
    ctx.instances(soldier(c, shield), list.filter((p) => ctx.dry(p.x, p.z)));
  }
  ctx.plume({ x: x + 2.4, z: z + 1.6, y: 0.3, ground: true, color: '#cdb78c', n: 16, height: 1.6, size: [0.5, 2.0], drift: [1.2, 0.4], alpha: 0.35 });
  ctx.fire({ x: x + 0.6, z: z - 1.6, size: 0.3 });
}

/** A lookout tower with the beam and perch that every climber looks for. */
function lookout(k: Kit, near: boolean): void {
  square(k, 0, 0, 0, 0.8, 2.7, { c: '#c9b78f', near, lit: false });
  k.box(0.5, 0.6, 0.5, { c: WOOD, y: 2.7 }).spire(0.55, 0.45, 4, { c: '#8a5a44', y: 3.3 });
  k.box(0.14, 0.07, 1.0, { c: WOOD, y: 2.85, z: 0.75, ao: 0 }).beam([0, 2.3, 0.4], [0, 2.85, 1.0], 0.06, { c: WOOD });
  k.ball(0.09, { c: '#f0ead8', y: 2.98, z: 1.18, n: 6, squash: 0.8 });
}

/** The villages of the Kingdom, its towers, riders on the roads, haystacks. */
function kingdom(ctx: WorldCtx): void {
  const near = ctx.near;
  for (const [x, z] of TOWERS) {
    const k = ctx.kit('#c9b78f');
    lookout(k, near);
    ctx.mesh(k, { x, z, y: -0.1, ground: true, ry: x * 17 });
  }
  if (!near) return;
  quarter(ctx, VILLAGES.map(([x, z], i) => ({ x, z, r: 1.7, n: i === 0 ? 13 : 9, s: 0.85, tone: ['#cdb890', '#b79d70', '#c4a877', '#d9cba8'] })));
  const hay = ctx.kit('#c9a54e').cone(0.34, 0.45, { n: 8 }).cyl(0.34, 0.3, 0.14, { n: 8 });
  const r = mulberry(5);
  ctx.instances(hay, VILLAGES.flatMap(([x, z]) => [0, 1, 2].map(() => ({ x: x + (r() - 0.5) * 4, z: z + (r() - 0.5) * 4 }))).filter((p) => ctx.dry(p.x, p.z)));
  // riders
  const rider = (cloak: string, horse: string) => {
    const k = ctx.kit(horse);
    k.box(0.16, 0.17, 0.46, { y: 0.2 }).box(0.11, 0.24, 0.13, { y: 0.3, z: 0.24, rx: 25 }).box(0.09, 0.09, 0.2, { y: 0.5, z: 0.34 });
    for (const sx of [-0.05, 0.05]) for (const sz of [-0.17, 0.17]) k.box(0.045, 0.21, 0.045, { x: sx, z: sz });
    k.box(0.13, 0.26, 0.11, { c: cloak, y: 0.36, z: -0.02 }).ball(0.07, { c: cloak, y: 0.6, n: 6 });
    return k;
  };
  const ride = (kit: Kit, path: P2[], speed: number, offset: number) => {
    const m = ctx.mesh(kit, { s: 1.5 });
    ctx.travel(m, path.map(([x, z]) => [x, 0.02, z] as [number, number, number]), { ground: true, speed, offset });
  };
  const road: P2[] = [[MASYAF[0], MASYAF[1] + 9], [3, 1], [6, 8], [9, 9], [8, 18], [5, 22], [8, 17], [6, 9], [2, 1]];
  ride(rider('#efeadc', '#e4ddd0'), road, 0.8, 0);
  ride(rider('#8f2f28', '#4a3426'), road, 0.8, 0.45);
  ride(rider('#54483a', '#2e241c'), [[14, 6], [18, 2], [30, -6], [42, -8], [30, -4], [18, 3]], 0.7, 0.2);
  // a caravan of camels out in the sand
  const camel = () => {
    const k = ctx.kit('#a98456');
    k.box(0.18, 0.2, 0.46, { y: 0.28 }).ball(0.13, { y: 0.44, n: 7 }).box(0.08, 0.3, 0.08, { y: 0.4, z: 0.27, rx: 30 }).box(0.09, 0.09, 0.17, { y: 0.66, z: 0.38 });
    for (const sx of [-0.06, 0.06]) for (const sz of [-0.17, 0.17]) k.box(0.045, 0.3, 0.045, { x: sx, z: sz });
    k.box(0.28, 0.14, 0.22, { c: '#a6452f', y: 0.42, z: -0.12 });
    return k;
  };
  for (let i = 0; i < 6; i++) ride(camel(), [[31, -10], [40, -14], [43, -4], [37, 6], [34, 16], [40, 26], [33, 22], [30, 6]], 0.5, i * 0.012);
  // wooden posts of the Saracen guards at the roadside
  const k = ctx.kit(WOOD);
  for (const [x, z] of [[1.5, -5], [10.5, 8], [-5, 8]] as const) {
    const y = ctx.h(x, z);
    tent(k, x, y - 0.05, z, 0.4, '#c99a4a', '#2e4a40');
    banner(k, x + 0.7, y - 0.05, z, 1.4, '#35604c', { c: '#e3d3a8' });
  }
  ctx.mesh(k);
}

/** The eagle that circles the master's tower. */
function eagle(ctx: WorldCtx): void {
  const mat = () => solidMaterial(ctx.air, { thin: 0.3 });
  const body = ctx.kit('#4a3526');
  body.tube([[0, 0, -0.5], [0, 0.02, 0], [0, 0.06, 0.42]], (t) => 0.1 + Math.sin(t * Math.PI) * 0.1, { n: 7 });
  body.ball(0.11, { c: '#e9e4d6', y: -0.03, z: 0.5, n: 7 }).spire(0.05, 0.16, 4, { c: '#d9a33c', y: 0.04, z: 0.58, rx: 100 });
  body.tris([[0, 0, -0.45], [-0.3, 0, -0.95], [0.3, 0, -0.95], [0, 0, -0.45], [0.3, 0, -0.95], [-0.3, 0, -0.95]], { c: '#e9e4d6', ao: 0 });
  const g = new Group();
  g.add(new Mesh(body.build(), mat()));
  const wings = [1, -1].map((s) => {
    const k = ctx.kit('#3f2d20');
    const pts: [number, number, number][] = [[0, 0, 0.28], [s * 0.85, 0.05, 0.3], [s * 1.6, 0.02, 0.02], [s * 1.5, 0, -0.18], [s * 1.2, 0, -0.14], [s * 1.12, 0, -0.34], [s * 0.7, 0, -0.26], [0, 0, -0.3]];
    for (let i = 1; i < pts.length - 1; i++) k.tris([pts[0]!, pts[i]!, pts[i + 1]!, pts[0]!, pts[i + 1]!, pts[i]!], { c: i < 3 ? '#4a3526' : '#2e2118', ao: 0 });
    const m = new Mesh(k.build(), mat());
    g.add(m);
    return m;
  });
  g.scale.setScalar(2.1);
  ctx.put(g, true);
  ctx.travel(g, [[-13, 26.5, -20], [-6, 28, -11], [9, 26.5, -15], [13, 28.5, -25], [2, 27.5, -33], [-10, 27, -30]], { speed: 3, bank: 0.7 });
  ctx.tick((t) => {
    const flap = Math.sin(t * 2.6) * 0.35 * Math.max(0, Math.sin(t * 0.6)) + 0.1;
    wings[0]!.rotation.z = flap;
    wings[1]!.rotation.z = -flap;
  });
}

const build: SceneBuilder = (ctx) => {
  masyaf(ctx);
  jerusalem(ctx);
  damascus(ctx);
  akkon(ctx);
  if (ctx.near) arsuf(ctx);
  kingdom(ctx);
  eagle(ctx);
  if (!ctx.near) return;

  // the village under the rock
  const [mx, mz] = MASYAF;
  quarter(ctx, [
    { x: mx - 3.5, z: mz + 13, r: 3.6, n: 34, s: 0.9, tone: ['#cbb28a', '#b09670', '#c2a478', '#d6c5a2'] },
    { x: mx + 5, z: mz + 12.5, r: 2.8, n: 18, s: 0.9, tone: ['#cbb28a', '#b09670', '#c2a478', '#d6c5a2'] },
  ]);
  {
    const k = ctx.kit(BONE2);
    k.box(1.6, 0.9, 1.0).roof(1.7, 0.4, 1.1, { c: '#8a5a44', y: 0.9 }).box(0.26, 0.4, 0.05, { c: WIN, glow: 0.8, z: 0.52, ao: 0 });
    ctx.mesh(k, { x: mx - 1, z: mz + 13.5, ry: 12, ground: true }, { glow: 2.4 });
  }

  // the coast: fishing boats and a merchant under sail
  for (const [x, z, ry] of [[-14, -28, 20], [-13.5, -3, -40], [-14, 24, 70], [-16, 37, 10]] as const) ctx.mesh(boat({ s: 1.3, sail: '#ded3ba' }), { x, y: -0.04, z, ry });
  const ship = (c: string, path: P2[], speed: number, offset: number) => {
    const m = ctx.mesh(sailship({ s: 3, hull: '#4a362a', sail: c, stripe: '#9c2a22' }), {});
    ctx.travel(m, path.map(([x, z]) => [x, -0.08, z] as [number, number, number]), { speed, offset, bob: 0.05 });
  };
  const route: P2[] = [[-22, -38], [-27, -12], [-24, 8], [-21, 30], [-30, 42], [-33, 4], [-28, -30]];
  ship('#e2dccb', route, 0.8, 0.1);
  ship('#d6cdb6', route, 0.8, 0.55);

  ctx.plant('palm', { mask: 'oasis', n: 750, size: [0.65, 1.15] });
  ctx.plant('broad', { mask: 'oasis', n: 650, seed: 2, size: [0.55, 0.95] });
  ctx.plant('palm', { mask: 'bank', n: 260, seed: 3, size: [0.6, 1.0] });
  ctx.plant('pine', { mask: 'cedar', n: 1500, size: [0.55, 1.15], tint: ['#e8e4d0', '#cfd4c8'] });
  ctx.plant('olive', { mask: 'olive', n: 1300, size: [0.45, 0.85] });
  ctx.plant('cypress', { n: 200, size: [0.6, 1.1], area: (x, z) => (Math.hypot(x - mx, z - mz - 9) < 8 || Math.hypot(x - JERUSALEM[0], z - JERUSALEM[1]) < 9 && Math.hypot(x - JERUSALEM[0], z - JERUSALEM[1]) > 7.4 ? 0.7 : 0) });
  ctx.plant('boulder', { n: 700, size: [0.2, 0.7], maxSlope: 1.6, tint: ['#e8dcc0', '#c9bfa8'], area: (x, z) => (Math.hypot(x - mx, z - mz) < 17 && Math.hypot(x - mx, z - mz) > 9 ? 1 : x > -6 ? 0.25 : 0) });
  ctx.plant('bush', { n: 900, size: [0.25, 0.55], tint: ['#d8c89a', '#b8b088'], area: (x) => (x > -8 && x < 30 ? 1 : 0.1) });
  ctx.fall([[13.2, ctx.h(13.2, -29) + 1.6, -29], [12.4, ctx.h(12.4, -27.5) + 0.5, -27.5], [12, ctx.h(12, -26) + 0.1, -26]], { w: 0.6 });
  // sand banners over the eastern desert
  for (const [x, z] of [[36, -26], [40, 8], [33, 28], [41, 40], [32, -40]] as const)
    ctx.plume({ x, z, y: 0.3, ground: true, color: '#e2cda0', n: 18, height: 1.8, size: [0.8, 3.6], drift: [6, 2.4], alpha: 0.26, spread: 1.2 });
  ctx.weather({ kind: 'sand', amount: 0.3, x: 24, z: 4, reach: 24, height: 9 });
  ctx.birds({ x: mx + 2, y: 18, z: mz + 2, n: 8, r: 7, size: 0.25, color: '#3a2e24' });
  ctx.birds({ x: -14, y: 4, z: 12, n: 12, r: 6, size: 0.26, color: '#eee8da' });
  ctx.clouds({ y: 19, n: 4, reach: 70, alpha: 0.2, color: '#eee4d2', hole: 0.65 });
};
export default build;
