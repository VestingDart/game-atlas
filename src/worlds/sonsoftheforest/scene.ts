import { AdditiveBlending, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial } from 'three';
import { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';

const LOG = '#7a5638';
const LOG2 = '#5e402a';
const MOSS = '#47602c';
const ORANGE = '#ff6a14';
const STEEL = '#8a949a';
const DARK = '#23272c';
const ROCK = '#596066';
const ROCK2 = '#474e55';
const LAMP = '#ffb050';
const GREEN = '#6dffa0';
const BONE = '#d8d0ba';

type P3 = [number, number, number];

/** false while the overview map is built */
let fine = true;

/** A wall of round logs lying along x, centred, from y = 0. */
function logs(k: Kit, len: number, n: number, r: number, z: number, ry = 0, x = 0) {
  k.at({ x, z, ry }, (q) => {
    for (let i = 0; i < n; i++) q.tube([[-len / 2, r + i * r * 1.8, 0], [len / 2, r + i * r * 1.8, 0]], r, { c: i % 2 ? LOG : '#8a6442', n: 6 });
  });
}

/** The self-built blockhouse on the lake shore with palisade, fire, jetty and canoe. */
function homestead(ctx: WorldCtx) {
  const x = 14.2;
  const z = 15;
  const y = ctx.h(x, z) - 0.05;
  const r = mulberry(5);
  const k = ctx.kit(LOG);
  k.at({ x: 0.1, z: -0.4, ry: 12, s: 1.15 }, (q) => {
    const rows = 6;
    const lr = 0.11;
    logs(q, 2.7, rows, lr, 0.85);
    logs(q, 2.7, rows, lr, -0.85);
    logs(q, 2.0, rows, lr, 0, 90, 1.2);
    logs(q, 2.0, rows, lr, 0, 90, -1.2);
    const top = rows * lr * 1.8;
    q.roof(3.2, 1.35, 2.5, { c: '#66503a', y: top + 0.05 });
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++) q.tube([[-1.62, top + 0.08 + i * 0.32, s * (1.26 - i * 0.3)], [1.62, top + 0.08 + i * 0.32, s * (1.26 - i * 0.3)]], 0.06, { c: LOG2, n: 4 });
    }
    q.beam([-1.65, top + 1.42, 0], [1.65, top + 1.42, 0], 0.16, { c: LOG2 });
    // door, lit windows, porch
    q.box(0.55, 0.85, 0.08, { c: '#3a281c', y: 0, z: 0.97 });
    for (const wx of [-0.75, 0.75]) {
      q.box(0.5, 0.42, 0.06, { c: '#2a1c12', x: wx, y: 0.4, z: 0.96 });
      q.box(0.38, 0.3, 0.08, { c: LAMP, x: wx, y: 0.46, z: 0.97, glow: 1.5, ao: 0 });
      q.box(0.04, 0.3, 0.1, { c: LOG2, x: wx, y: 0.46, z: 0.97, ao: 0 });
    }
    q.box(0.2, 0.26, 0.06, { c: LAMP, x: 1.32, y: 0.55, z: 0, ry: 90, glow: 1.3, ao: 0 });
    for (const px of [-1.3, -0.45, 0.45, 1.3]) q.cyl(0.05, 0.06, 0.85, { c: LOG2, x: px, z: 1.55, n: 5 });
    q.box(3.0, 0.08, 0.85, { c: '#5a442e', y: 0.85, z: 1.3, rx: 14 });
    // stone chimney
    q.box(0.42, 2.5, 0.42, { c: ROCK, x: -1.0, y: 0, z: -0.55, top: 0.8 }).box(0.46, 0.12, 0.46, { c: DARK, x: -1.0, y: 2.5, z: -0.55 });
  });
  // palisade of sharpened stakes, one gap still open
  const n = fine ? 78 : 30;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (a < 0.3 || a > 5.98 || (a > 2.1 && a < 2.9)) continue; // the lake side and the unfinished bit
    const px = Math.sin(a) * 3.35;
    const pz = Math.cos(a) * 2.9;
    const gy = ctx.h(x + px, z + pz) - y;
    const h = (0.95 + r() * 0.25) * (Math.cos(a) > 0.4 ? 0.62 : 1);
    k.cyl(0.12, 0.13, h, { c: i % 3 ? LOG : LOG2, x: px, y: gy - 0.2, z: pz, n: 6 });
    k.spire(0.12, 0.3, 6, { c: '#c49a68', x: px, y: gy - 0.2 + h, z: pz });
  }
  // wood store, drying rack, stumps
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) k.tube([[-2.6 + j * 0.2 + i * 0.1, 0.1 + i * 0.17, 0.2], [-2.6 + j * 0.2 + i * 0.1, 0.1 + i * 0.17, 1.2]], 0.095, { c: LOG2, n: 6 });
  for (const s of [-0.5, 0.5]) k.beam([2.3 + s, 0, -1.1], [2.3 + s, 0.9, -1.1], 0.07, { c: LOG2 });
  k.beam([1.75, 0.85, -1.1], [2.85, 0.85, -1.1], 0.05, { c: LOG2 });
  for (const [dx, c] of [[-0.3, '#8a3a30'], [0.05, '#b8a888'], [0.35, '#8a3a30']] as const) k.box(0.18, 0.35, 0.03, { c, x: 2.3 + dx, y: 0.48, z: -1.1 });
  // the orange tent in the yard
  k.at({ x: 1.95, z: 1.35, ry: -40 }, (q) => {
    q.roof(1.15, 0.72, 0.95, { c: ORANGE, glow: 0.12 });
    q.box(0.06, 0.5, 0.4, { c: '#4a2410', x: 0.56, ao: 0 });
  });
  // fire ring
  for (let i = 0; i < 8; i++) k.rock(0.11, { c: ROCK2, x: -0.55 + Math.sin(i * 0.785) * 0.34, z: 1.85 + Math.cos(i * 0.785) * 0.34, seed: i });
  ctx.mesh(k, { x, y, z, s: 1.35 }, { glow: 2.6 });
  ctx.fire({ x: x - 0.74, z: z + 2.5, size: 0.42 });
  ctx.plume({ x: x - 0.9, y: y + 4.0, z: z - 1.2, color: '#c2c6c8', n: 9, height: 2.6, size: [0.25, 1.0], alpha: 0.35, drift: [1.1, 0.2] });
  ctx.glow({ x, y: y + 0.8, z: z + 0.9, color: LAMP, size: 2.2, power: 0.25 });

  // jetty into the lake and a canoe drifting beside it
  const j = ctx.kit('#6a5038');
  let sz = z - 2.6;
  while (sz > 8 && ctx.h(x + 1.8, sz) > 1.02) sz -= 0.15;
  for (let i = 0; i < 9; i++) {
    j.box(0.7, 0.07, 0.28, { c: i % 2 ? '#6a5038' : '#76593e', y: 0.14, z: -i * 0.31 + 0.6 });
    if (i % 3 === 0) for (const s of [-0.32, 0.32]) j.cyl(0.05, 0.05, 0.7, { c: LOG2, x: s, y: -0.45, z: -i * 0.31 + 0.6, n: 5 });
  }
  j.cyl(0.03, 0.03, 0.6, { c: DARK, x: 0.3, y: 0.2, z: -1.7, n: 5 }).ball(0.08, { c: LAMP, x: 0.3, y: 0.75, z: -1.7, glow: 2, n: 6 });
  ctx.mesh(j, { x: x + 1.8, y: 0.9, z: sz }, { glow: 3 });
  const canoe = ctx.kit('#b84a20');
  canoe.extrude([[-0.85, 0.2], [-0.55, 0], [0.55, 0], [0.85, 0.2], [0.55, 0.17], [-0.55, 0.17]], 0.42, { c: ORANGE });
  canoe.box(1.0, 0.04, 0.3, { c: LOG2, y: 0.17 });
  const m = ctx.mesh(canoe, { x: x + 3, y: 0.86, z: sz - 1.6, ry: 35 });
  ctx.tick((t) => {
    m.position.y = 0.86 + Math.sin(t * 1.2) * 0.03;
    m.rotation.y = 0.6 + Math.sin(t * 0.25) * 0.25;
  });
}

/** The downed helicopter with its snapped tail, bent blades and a trail of broken trunks. */
function helicopter(ctx: WorldCtx) {
  const x = -9.5;
  const z = 21.5;
  const y = ctx.h(x, z) - 0.1;
  const r = mulberry(12);
  const k = ctx.kit('#3c464a');
  k.at({ y: 0.02, ry: 62, rz: -19, rx: 7, s: 1.55 }, (q) => {
    // cabin and nose
    q.tube([[0, 0.8, -1.2], [0, 0.85, -0.4], [0, 0.85, 0.5], [0, 0.75, 1.3], [0, 0.62, 1.85]], (t) => [0.5, 0.82, 0.85, 0.66, 0.22][Math.round(t * 4)]!, { c: '#d8d6cc', n: 10 });
    q.tube([[0, 0.45, -1.1], [0, 0.42, 0.4], [0, 0.45, 1.45]], (t) => 0.55 - Math.abs(t - 0.5) * 0.4, { c: ORANGE, n: 8 });
    q.ball(0.55, { c: '#16262e', y: 0.55, z: 1.28, n: 10, squash: 0.85 });
    for (const s of [1, -1]) {
      q.box(0.06, 0.62, 0.85, { c: '#101418', x: s * 0.8, y: 0.6, z: -0.05, ao: 0 });
      q.box(0.07, 0.14, 2.0, { c: ORANGE, x: s * 0.82, y: 0.5, z: -0.1, ao: 0 });
      q.beam([s * 0.7, -0.05, -0.9], [s * 0.7, -0.05, 1.3], 0.1, { c: DARK });
      q.beam([s * 0.55, 0.45, 0.6], [s * 0.7, 0, 0.7], 0.08, { c: DARK }).beam([s * 0.55, 0.45, -0.5], [s * 0.7, 0, -0.6], 0.08, { c: DARK });
    }
    // engine and mast
    q.box(0.75, 0.42, 1.2, { c: '#3c464a', y: 1.5, z: -0.4, top: 0.7 });
    q.cyl(0.08, 0.1, 0.55, { c: DARK, y: 1.85, z: -0.2, n: 8 }).ball(0.14, { c: STEEL, y: 2.3, z: -0.2, n: 8 });
    // blades: two whole, one bent into the ground, one torn
    const blade = (pts: P3[]) => q.tube(pts, 0.075, { c: '#1c2024', n: 4 });
    blade([[0, 2.42, -0.2], [1.6, 2.5, 0.3], [3.3, 2.3, 0.85]]);
    blade([[0, 2.42, -0.2], [-1.6, 2.6, -0.7], [-3.3, 2.75, -1.2]]);
    blade([[0, 2.42, -0.2], [-0.6, 2.2, 1.4], [-1.3, 1.0, 2.6], [-1.6, -0.1, 3.0]]);
    blade([[0, 2.42, -0.2], [0.4, 2.5, -1.3]]);
    for (const p of [[3.3, 2.3, 0.85], [-3.3, 2.75, -1.2]] as const) q.box(0.22, 0.17, 0.22, { c: ORANGE, x: p[0], y: p[1] - 0.08, z: p[2] });
  });
  // the tail, snapped off and lying behind
  k.at({ x: -3.4, y: 0.25, z: -1.4, ry: 40, rz: 8, s: 1.55 }, (q) => {
    q.tube([[0.6, 0.35, 0.4], [-0.2, 0.3, -0.1], [-1.2, 0.3, -0.5], [-2.0, 0.5, -0.8]], (t) => 0.3 - 0.18 * t, { c: '#d8d6cc', n: 8 });
    q.box(0.1, 1.0, 0.45, { c: ORANGE, x: -2.0, y: 0.45, z: -0.8, ry: -20, top: 0.6 });
    q.box(0.06, 0.08, 1.1, { c: '#1c2024', x: -1.95, y: 0.9, z: -0.72, rx: 35 });
  });
  // scattered cargo
  for (const [cx, cz, c] of [[2.4, 1.8, '#c8b060'], [3.0, 0.9, ORANGE], [1.2, 2.9, '#4a6a50'], [-2.0, 2.4, '#c8b060']] as const)
    k.box(0.45, 0.32, 0.35, { c, x: cx, y: ctx.h(x + cx, z + cz) - y - 0.03, z: cz, ry: r() * 180 }).box(0.47, 0.07, 0.37, { c: DARK, x: cx, y: ctx.h(x + cx, z + cz) - y + 0.12, z: cz, ry: 30 });
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283;
    const d = 0.6 + r() * 2.6;
    const dx = Math.sin(a) * d * 1.4 - 0.8;
    const dz = Math.cos(a) * d * 0.8;
    k.box(0.12 + r() * 0.3, 0.07, 0.1 + r() * 0.2, { c: i % 3 === 0 ? ORANGE : i % 3 === 1 ? '#c8c6bc' : DARK, x: dx, y: ctx.h(x + dx, z + dz) - y, z: dz, ry: r() * 180, rz: r() * 30 - 15 });
  }
  // felled and splintered trees along the path of the crash
  for (let i = 0; i < 12; i++) {
    const tx = -3.5 - r() * 4.5;
    const tz = -1.5 - r() * 3 + (i % 3) * 1.4;
    const gy = ctx.h(x + tx, z + tz) - y;
    k.cyl(0.1, 0.16, 0.45 + r() * 0.5, { c: LOG2, x: tx, y: gy - 0.1, z: tz, n: 6 }).spire(0.1, 0.35, 4, { c: '#c49a68', x: tx + 0.03, y: gy + 0.3, z: tz });
    if (i % 2) k.tube([[tx + 0.4, gy + 0.2, tz], [tx + 1.9, ctx.h(x + tx + 1.9, z + tz + 0.7) - y + 0.15, tz + 0.7]], 0.11, { c: LOG, n: 6 });
  }
  ctx.mesh(k, { x, y, z }, { gloss: 0.35, glow: 2 });
  ctx.fire({ x: x + 0.5, z: z - 1.4, y: 0.3, size: 0.5 });
  ctx.fire({ x: x - 3.6, z: z - 1.2, size: 0.25 });
  ctx.plume({ x: x + 0.2, y: y + 2.6, z: z - 0.8, color: '#77726e', n: 24, height: 9, size: [0.8, 3.0], alpha: 0.75, drift: [2.6, -0.4], life: 7 });
}

/** The camp of the others: hide tents, stakes with rags, a great figure of sticks, rain. */
function village(ctx: WorldCtx) {
  const x = 7;
  const z = 28;
  const y = ctx.h(x, z) - 0.05;
  const r = mulberry(77);
  const k = ctx.kit('#8a7258');
  const g = (dx: number, dz: number) => ctx.h(x + dx, z + dz) - y;
  for (const [dx, dz, s] of [[-2.2, -0.6, 1.1], [1.9, -1.5, 0.95], [2.4, 1.3, 1.05], [-1.3, 2.0, 0.85], [0.2, -2.6, 0.9]] as const)
    k.at({ x: dx, y: g(dx, dz) - 0.05, z: dz, s, ry: r() * 360 }, (q) => {
      q.lathe([[0.75, 0], [0.45, 0.6], [0.08, 1.15]], { c: r() > 0.5 ? '#8a7258' : '#76604a', n: 7, smooth: false });
      for (let i = 0; i < 4; i++) q.beam([Math.sin(i * 1.57) * 0.3, 0.8, Math.cos(i * 1.57) * 0.3], [-Math.sin(i * 1.57) * 0.22, 1.55, -Math.cos(i * 1.57) * 0.22], 0.05, { c: BONE });
      q.box(0.28, 0.45, 0.1, { c: '#1a120c', z: 0.62, rx: -26 });
    });
  // stakes with red rags
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    const dx = Math.sin(a) * 3.6;
    const dz = Math.cos(a) * 3.3;
    const h = 1.1 + r() * 0.7;
    k.beam([dx, g(dx, dz) - 0.2, dz], [dx + (r() - 0.5) * 0.3, g(dx, dz) + h, dz], 0.1, { c: LOG2 });
    k.beam([dx - 0.3, g(dx, dz) + h * 0.8, dz], [dx + 0.3, g(dx, dz) + h * 0.86, dz], 0.06, { c: LOG2 });
    k.box(0.22, 0.45, 0.04, { c: '#a02a22', x: dx + 0.18, y: g(dx, dz) + h * 0.45, z: dz, rz: r() * 20 - 10 });
    k.ball(0.1, { c: BONE, x: dx, y: g(dx, dz) + h, z: dz, n: 6 });
  }
  // the figure of sticks, arms spread
  k.at({ x: -0.3, y: g(-0.3, -0.7), z: -0.9 }, (q) => {
    for (const s of [1, -1]) {
      q.tube([[s * 0.45, 0, 0], [s * 0.14, 1.2, 0]], 0.09, { c: LOG2 });
      q.tube([[0, 2.0, 0], [s * 0.9, 2.3, 0.1], [s * 1.35, 2.95, 0.15]], 0.07, { c: LOG });
      q.tube([[s * 0.12, 2.6, 0], [s * 0.45, 3.0, 0], [s * 0.42, 3.45, 0]], 0.05, { c: BONE });
    }
    q.lathe([[0.18, 1.1], [0.38, 1.9], [0.14, 2.3]], { c: '#4a3628', n: 6, smooth: false });
    q.rock(0.25, { c: BONE, y: 2.25, seed: 4 });
  });
  ctx.mesh(k, { x, y, z }, { glow: 2 });
  ctx.fire({ x: x + 0.3, z: z + 0.5, size: 0.6 });
  ctx.weather({ kind: 'rain', amount: 0.17, size: 0.65, x, z, reach: 8, height: 11, y: 0.5 });
  if (fine) for (const [dx, dz] of [[0, 0], [-3, 1], [3, -1]] as const) ctx.plume({ x: x + dx, y: y + 10, z: z + dz, color: '#59636e', n: 7, height: 0.6, size: [2.4, 3.2], alpha: 0.4, life: 18, spread: 2 });
}

/** Rocks around a doorway: the frame every bunker and cave mouth shares. */
function outcrop(k: Kit, seed: number, s = 1) {
  const r = mulberry(seed);
  for (const [x, y, z, rad] of [[-1.15, 0, -0.1, 0.8], [1.15, 0, -0.15, 0.85], [0, 1.1, -0.65, 1.0], [-0.7, 0.5, -0.8, 0.9], [0.8, 0.5, -0.85, 0.95], [-1.8, -0.2, 0.3, 0.45], [1.85, -0.2, 0.35, 0.5]] as const)
    k.rock(rad * s, { c: r() > 0.5 ? ROCK : ROCK2, x: x * s, y: y * s - 0.2, z: z * s, seed: seed + Math.round(x * 9), squash: 0.95 });
  if (fine) for (let i = 0; i < 4; i++) k.crown(0.35 * s, { c: '#2c4420', tip: MOSS, x: (r() - 0.5) * 2 * s, y: (1.5 + r() * 0.5) * s, z: (-0.4 - r() * 0.4) * s, squash: 0.35, n: 0, seed: i });
}

/** A steel door with hazard frame and a small lamp. */
function hatch(k: Kit, lamp: string, door = '#6a747a', frame = ORANGE) {
  k.box(1.25, 1.4, 0.35, { c: DARK, z: 0.2 });
  k.box(0.9, 1.15, 0.12, { c: door, z: 0.4 });
  k.at({ y: 0.58, z: 0.48 }, (q) => q.at({ y: -0.2 }, (c) => c.hoop(0.2, 0.04, { c: DARK, n: 10 })));
  for (const s of [-0.58, 0.58]) for (let i = 0; i < 5; i++) k.box(0.14, 0.24, 0.1, { c: i % 2 ? DARK : frame, x: s, y: i * 0.25, z: 0.42, ao: 0 });
  k.box(1.3, 0.16, 0.45, { c: frame, y: 1.3, z: 0.25 });
  k.box(0.2, 0.12, 0.08, { c: lamp, y: 1.34, z: 0.5, glow: 2.4, ao: 0 });
  k.box(1.1, 0.1, 0.5, { c: '#7c8084', y: -0.04, z: 0.65 });
}

function bunkers(ctx: WorldCtx) {
  const place = (x: number, z: number, ry: number, seed: number, lamp: string, extra: (k: Kit) => void, o: { s?: number; door?: string; frame?: string; rocks?: boolean } = {}) => {
    const k = ctx.kit(ROCK);
    if (o.rocks !== false) outcrop(k, seed);
    hatch(k, lamp, o.door, o.frame);
    extra(k);
    const y = ctx.h(x, z) - 0.05;
    ctx.mesh(k, { x, y, z, ry, s: o.s ?? 1.15 }, { glow: 2.5, gloss: 0.15 });
    ctx.glow({ x: x + Math.sin((ry * Math.PI) / 180) * 1.2, y: y + 1.1, z: z + Math.cos((ry * Math.PI) / 180) * 1.2, color: lamp, size: 1.3, power: 0.4, pulse: 0.15 });
  };
  const dig = (k: Kit) => {
    for (const [x, z, s] of [[-1.4, 1.2, 0.55], [1.5, 1.3, 0.45]] as const) k.crown(s, { c: '#4a3626', tip: '#7a5e40', x, y: -0.15, z, squash: 0.5, n: 0 });
    k.beam([-1.1, 0.1, 1.5], [-0.8, 1.2, 1.3], 0.07, { c: LOG }).box(0.26, 0.3, 0.05, { c: STEEL, x: -1.12, z: 1.52, rz: 15 });
    k.beam([1.1, 0, 1.0], [1.25, 0.8, 0.9], 0.07, { c: LOG }).box(0.3, 0.16, 0.08, { c: '#c2301c', x: 1.36, y: 0.72, z: 0.9 });
  };
  place(31.5, -21, -10, 31, '#ffd060', dig);
  place(-28, -22, 15, 11, '#ffd060', dig);
  // the flooded one
  place(-24, 24, -15, 23, '#60d8ff', (k) => {
    k.cyl(1.35, 1.35, 0.1, { c: '#2e6e74', y: 0.02, z: 1.3, n: 16 });
    k.tube([[-0.9, 0, 0.9], [-0.95, 0.9, 0.9], [-0.55, 1.0, 1.1]], 0.1, { c: '#8a5a3a' }).tube([[1.1, 0.1, 0.6], [1.2, 0.5, 1.4], [0.7, 0.1, 2.0]], 0.08, { c: '#8a5a3a' });
  });
  place(-20, -30, 10, 41, GREEN, (k) => {
    k.box(0.7, 0.08, 0.7, { c: STEEL, x: 1.3, y: 0.1, z: 1.0, ry: 20, rx: -30 });
    for (let i = 0; i < 3; i++) k.cyl(0.18, 0.18, 0.4, { c: '#7a3a30', x: -1.3 - i * 0.25, z: 0.9 + (i % 2) * 0.3, n: 8 });
  });
  place(-34, -6, -15, 53, '#d060ff', (k) => {
    for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.9, { c: DARK, x: s * 1.0, z: 1.3, n: 5 }).ball(0.09, { c: '#ff60c0', x: s * 1.0, y: 0.95, z: 1.3, glow: 2, n: 6 });
    k.box(1.9, 0.05, 0.05, { c: '#a03060', y: 0.72, z: 1.3 });
  });
  place(31, 3.5, -62, 61, LAMP, (k) => {
    for (const s of [-1, 1]) k.cyl(0.04, 0.05, 0.7, { c: DARK, x: s * 0.8, z: 1.2, n: 5 }).ball(0.08, { c: LAMP, x: s * 0.8, y: 0.75, z: 1.2, glow: 2, n: 6 });
  });
  // the luxury door on the beach: pale stone, brass, two lanterns
  place(40, -6, -55, 71, '#fff0c0', (k) => {
    for (const s of [-1, 1]) {
      k.cyl(0.14, 0.17, 1.6, { c: '#e8e2d2', x: s * 0.95, z: 0.55, n: 10 }).ball(0.16, { c: '#d8a840', x: s * 0.95, y: 1.6, z: 0.55, n: 8 });
      k.ball(0.09, { c: LAMP, x: s * 0.95, y: 1.95, z: 0.55, glow: 2.4, n: 6 });
    }
    k.box(2.4, 0.18, 0.7, { c: '#e8e2d2', y: 1.55, z: 0.4 }).box(2.1, 0.12, 1.1, { c: '#d8d0bc', y: -0.02, z: 1.0 });
  }, { door: '#d8a840', frame: '#e8e2d2' });
}

/** Cave mouths that breathe green light. */
function caves(ctx: WorldCtx) {
  const spots: [number, number, number, number][] = [[5.8, 16.5, -5, 1.15], [-22, 6, 20, 1.0], [17, -15, -25, 1.0], [-7, -27, 0, 0.9]];
  for (const [x, z, ry, s] of spots) {
    const y = ctx.h(x, z) - 0.15;
    const k = ctx.kit(ROCK2);
    outcrop(k, Math.round(x * 3 + z), 1.05);
    k.lathe([[0.85, 0], [0.8, 0.6], [0.5, 1.1], [0.02, 1.3]], { c: '#07100c', z: -0.1, n: 10, ao: 0 });
    k.ball(0.45, { c: '#2a9a60', y: -0.1, z: 0.45, glow: 1.2, n: 8, squash: 0.6, ao: 0 });
    for (const [dx, dy] of [[-0.6, 1.0], [-0.2, 1.2], [0.3, 1.15], [0.65, 0.9]] as const) k.spire(0.1, 0.45, 4, { c: ROCK, x: dx, y: dy, z: 0.65, rx: 180 });
    ctx.mesh(k, { x, y, z, ry, s }, { glow: 2.4 });
    const a = (ry * Math.PI) / 180;
    ctx.glow({ x: x + Math.sin(a) * 1.1, y: y + 0.6, z: z + Math.cos(a) * 1.1, color: GREEN, size: 2.2, power: 0.5, pulse: 0.3 });
    ctx.plume({ x: x + Math.sin(a) * 0.9, y: y + 0.1, z: z + Math.cos(a) * 0.9, color: '#8affc0', n: 6, height: 1.3, size: [0.3, 1.0], alpha: 0.22, life: 4 });
  }
}

/** The neat course: flags, sand, a shade roof and two carts doing their rounds. */
function golf(ctx: WorldCtx) {
  const k = ctx.kit('#e8e4d8');
  for (const [x, z] of [[25, -28.5], [29.5, -27], [23.5, -23.5]] as const) {
    const y = ctx.h(x, z);
    k.cyl(0.04, 0.04, 1.7, { c: '#eee8da', x, y, z, n: 5 });
    k.tris([[0, 1.7, 0], [0.75, 1.5, 0], [0, 1.3, 0], [0, 1.7, 0], [0, 1.3, 0], [0.75, 1.5, 0]], { c: ORANGE, x, y, z, glow: 0.2, ao: 0 });
  }
  const px = 27.6;
  const pz = -20.6;
  const py = ctx.h(px, pz);
  for (const [a, b] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]] as const) k.cyl(0.05, 0.05, 0.95, { c: '#eee8da', x: px + a, y: py, z: pz + b, n: 5 });
  k.roof(2.1, 0.65, 1.5, { c: '#e8e4d8', x: px, y: py + 0.95, z: pz, hip: 0.4 });
  k.box(0.9, 0.3, 0.5, { c: LOG, x: px, y: py, z: pz });
  ctx.mesh(k, {}, { glow: 2 });
  const cart = () => {
    const c = new Kit('#eee8da');
    c.box(0.75, 0.28, 1.25, { c: '#eee8da', y: 0.18 }).box(0.7, 0.2, 0.35, { c: '#eee8da', y: 0.42, z: 0.4, top: 0.8 });
    c.box(0.65, 0.34, 0.14, { c: DARK, y: 0.46, z: -0.3 });
    for (const [a, b] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.5], [0.3, -0.5]] as const) c.cyl(0.025, 0.025, 0.65, { c: STEEL, x: a, y: 0.45, z: b, n: 4 });
    c.box(0.85, 0.09, 1.15, { c: '#2f6a4a', y: 1.1, z: -0.1 });
    for (const [a, b] of [[-0.4, 0.42], [0.4, 0.42], [-0.4, -0.42], [0.4, -0.42]] as const) c.cyl(0.19, 0.19, 0.14, { c: DARK, x: a + (a > 0 ? 0.07 : -0.07), y: 0.19, z: b, rz: 90, n: 10 });
    for (const a of [-0.22, 0.22]) c.box(0.12, 0.09, 0.05, { c: LAMP, x: a, y: 0.34, z: 0.64, glow: 2, ao: 0 });
    return c;
  };
  if (!ctx.near) return;
  const loop: P3[] = [[22, 0, -21], [24, 0, -25], [27, 0, -25.5], [30, 0, -29], [32, 0, -25], [29, 0, -21], [25, 0, -20]];
  for (const offset of [0, 0.5]) {
    const m = ctx.mesh(cart(), {}, { glow: 2.5, gloss: 0.3 });
    ctx.travel(m, loop, { speed: 1.1, ground: true, offset });
  }
}

/** The ice camp with its printer in the open. */
function iceCamp(ctx: WorldCtx) {
  const x = -12;
  const z = 12;
  const y = ctx.h(x, z) - 0.08;
  const g = (dx: number, dz: number) => ctx.h(x + dx, z + dz) - y;
  const k = ctx.kit(ORANGE);
  for (const [dx, dz, ry] of [[-1.2, -0.2, 30], [1.0, -0.8, -35]] as const) k.roof(1.25, 0.75, 1.0, { c: ORANGE, x: dx, y: g(dx, dz) - 0.04, z: dz, ry, glow: 0.18 });
  // the printer: a frame with a glowing bed and a half-made piece
  k.at({ x: 0.4, y: g(0.4, 0.8), z: 0.8, ry: -20 }, (q) => {
    q.box(1.0, 0.3, 0.8, { c: '#3a4248' });
    for (const [a, b] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]] as const) q.box(0.08, 0.95, 0.08, { c: STEEL, x: a, y: 0.3, z: b });
    q.box(1.0, 0.1, 0.8, { c: '#3a4248', y: 1.25 });
    q.box(0.75, 0.04, 0.55, { c: '#60d8ff', y: 0.31, glow: 1.6, ao: 0 });
    q.box(0.22, 0.3, 0.22, { c: ORANGE, y: 0.35, glow: 0.4 });
    q.beam([-0.45, 0.85, 0], [0.45, 0.85, 0], 0.06, { c: STEEL }).box(0.16, 0.18, 0.16, { c: DARK, y: 0.76 });
  });
  for (const [dx, dz] of [[-2.0, 0.9], [2.0, 0.4]] as const) {
    k.cyl(0.035, 0.035, 1.3, { c: DARK, x: dx, y: g(dx, dz) - 0.1, z: dz, n: 4 });
    k.box(0.45, 0.25, 0.03, { c: ORANGE, x: dx + 0.23, y: g(dx, dz) + 0.95, z: dz, glow: 0.3 });
  }
  ctx.mesh(k, { x, y, z }, { glow: 2.4 });
  ctx.fire({ x: x - 0.2, z: z + 1.4, size: 0.3 });
  ctx.glow({ x: x + 0.4, y: y + 0.8, z: z + 0.8, color: '#60d8ff', size: 1.4, power: 0.3, pulse: 0.3 });
}

/** A climbing line with orange flags up the southern face of the peak. */
function summit(ctx: WorldCtx) {
  const k = ctx.kit(DARK);
  const route: [number, number][] = [[-11, 7], [-8.5, 4], [-6.5, 2], [-5.5, -0.5], [-3.8, -2], [-3, -4]];
  let prev: P3 | null = null;
  for (let i = 0; i < route.length; i++) {
    const [x, z] = route[i]!;
    const y = ctx.h(x, z);
    k.cyl(0.05, 0.05, 0.9, { c: DARK, x, y: y - 0.15, z, n: 4 });
    k.tris([[0, 0.75, 0], [0.55, 0.6, 0], [0, 0.45, 0], [0, 0.75, 0], [0, 0.45, 0], [0.55, 0.6, 0]], { c: ORANGE, x, y, z, glow: 0.35, ao: 0 });
    const p: P3 = [x, y + 0.6, z];
    if (prev && fine) {
      const a: P3 = prev;
      const pts = Array.from({ length: 7 }, (_, j): P3 => {
        const u = j / 6;
        const px = a[0] + (p[0] - a[0]) * u;
        const pz = a[2] + (p[2] - a[2]) * u;
        return [px, ctx.h(px, pz) + 0.3, pz];
      });
      k.tube(pts, 0.025, { c: '#c87838', n: 3 });
    }
    prev = p;
  }
  ctx.mesh(k, {}, { glow: 1.6 });
  ctx.plume({ x: -3, y: ctx.h(-3, -4) - 0.3, z: -4, color: '#f2f7fa', n: 14, height: 0.8, size: [0.5, 2.4], alpha: 0.35, drift: [6, -1], life: 5 });
  ctx.weather({ kind: 'snow', amount: 0.25, x: -3, z: -4, reach: 11, height: 9, y: 6 });
}

/** Grey fins circling off the coast. */
function sharks(ctx: WorldCtx) {
  if (!ctx.near) return;
  for (const [cx, cz, rad, sp, o] of [[-14, 46, 2.6, 0.9, 0], [27, 42, 2.2, 0.7, 0.4], [-49, 6, 2, 0.8, 0.7]] as const) {
    for (let i = 0; i < 3; i++) {
      const k = new Kit('#4a545c');
      k.extrude([[-0.45, 0], [0.4, 0], [-0.25, 0.75]], 0.07, { ry: -90 });
      k.extrude([[-0.2, 0], [0.15, 0], [-0.1, 0.3]], 0.05, { ry: -90, z: -0.95 });
      const m = ctx.mesh(k, {}, { gloss: 0.5 });
      const r = rad * (0.7 + i * 0.28);
      const path = Array.from({ length: 8 }, (_, j): P3 => [cx + Math.sin((j / 8) * 6.283) * r, 0.02, cz + Math.cos((j / 8) * 6.283) * r]);
      ctx.travel(m, path, { speed: sp, offset: o + i * 0.33 });
    }
  }
}

/** Search parties with torches: a cone of light that only shows at night. */
function torches(ctx: WorldCtx) {
  if (!ctx.near) return;
  const beamMat = new MeshBasicMaterial({ color: new Color('#ffe6b0'), transparent: true, opacity: 0.085, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const geo = new ConeGeometry(0.75, 3.2, 14, 1, true);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 1.6);
  const walkers: { g: Group; light: Mesh[] }[] = [];
  const routes: [number, P3[]][] = [
    [0, [[12, 0, 18.5], [6, 0, 20], [-1, 0, 21], [3, 0, 24], [9, 0, 21]]],
    [0.4, [[-14, 0, 22], [-19, 0, 25], [-15, 0, 29], [-10, 0, 27]]],
    [0.7, [[10, 0, 5], [10, 0, -5], [14, 0, -12], [13, 0, -2]]],
  ];
  for (const [offset, path] of routes) {
    const g = new Group();
    const k = new Kit('#3a4a3a');
    k.box(0.16, 0.3, 0.12, { c: DARK, y: 0 }).box(0.28, 0.36, 0.18, { c: ORANGE, y: 0.3 }).ball(0.11, { c: '#c89a78', y: 0.66, n: 6 }).box(0.08, 0.08, 0.14, { c: '#fff0c0', x: 0.18, y: 0.45, z: 0.14, glow: 2.6, ao: 0 });
    const body = ctx.mesh(k, {}, { glow: 2.5 });
    g.add(body);
    const cone = new Mesh(geo, beamMat);
    cone.position.set(0.18, 0.5, 0.2);
    cone.rotation.x = 0.12;
    cone.renderOrder = 7;
    g.add(cone);
    ctx.put(g);
    ctx.travel(g, path, { speed: 0.45, ground: true, offset });
    walkers.push({ g, light: [cone] });
  }
  ctx.tick((t) => {
    const c = ctx.air.uSunColor.value;
    const night = c.r + c.g + c.b < 3;
    walkers.forEach((w, i) => {
      w.light.forEach((l) => {
        l.visible = night;
        l.rotation.y = Math.sin(t * 0.9 + i * 2) * 0.5;
      });
    });
  });
}

/**
 * Fog lying in the valleys and over the water: flat, ragged sheets just below the tree tops,
 * lit by the sky, slowly shifting. Trees and roofs stick out of them.
 */
function mist(ctx: WorldCtx) {
  if (!ctx.near) return;
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...ctx.air },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
uniform sampler2D uNoise; uniform float uTime, uInk; uniform vec3 uSkyColor, uSunColor, uHaze;
varying vec2 vUv; varying vec3 vW;
void main() {
  float n = texture2D(uNoise, vW.xz * 0.045 + vec2(uTime * 0.004, vW.y * 0.37)).r;
  float n2 = texture2D(uNoise, vW.xz * 0.14 - vec2(uTime * 0.006, 0.0)).r;
  float d = length(vUv - 0.5) * 2.0 + (n - 0.5) * 1.5 + (n2 - 0.5) * 0.7;
  float a = smoothstep(1.0, 0.1, d) * smoothstep(0.34, 0.66, n * 0.6 + n2 * 0.4) * 0.5;
  vec3 c = uSkyColor * 0.75 + uSunColor * 0.22 + uHaze * 0.25;
  gl_FragColor = vec4(c, a * (1.0 - uInk));
}`,
  });
  const geo = new PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  for (const [x, z, sx, sz] of [[-19, -17, 22, 11], [-31, 13, 18, 13], [10, -25, 14, 18], [22, 4, 18, 14], [20, 27, 14, 16], [-3, 34, 20, 10], [34, -11, 14, 12], [-24, -3, 13, 16], [9, -8, 11, 13], [-22, 31, 16, 10]] as const) {
    const y = Math.max(0.9, ctx.h(x, z)) + 0.45;
    for (let i = 0; i < 2; i++) {
      const m = new Mesh(geo, mat);
      m.position.set(x + i * 1.6, y + i * 0.45, z - i);
      m.scale.set(sx * (1 - i * 0.25), 1, sz * (1 - i * 0.25));
      m.renderOrder = 3;
      ctx.put(m);
      ctx.tick((t) => (m.position.x = x + i * 1.6 + Math.sin(t * 0.07 + x + i) * 1.4));
    }
  }
}

function forest(ctx: WorldCtx) {
  // the yard and the crash clearing stay free of scrub too
  const open = (x: number, z: number) => (Math.hypot(x - 14.5, z - 16) < 6 || Math.hypot(x + 10, z - 22) < 5.5 ? 0 : 1);
  // wet, ragged firs of the north coast
  const fir = (a: string, b: string, c: string, lean: number) => {
    const k = new Kit(a);
    k.cyl(0.015, 0.035, 0.35, { c: '#3a2a20', n: 4, ao: 0 });
    k.cone(0.24, 0.42, { c: a, y: 0.14, n: 6, ao: 0.55 });
    k.cone(0.18, 0.4, { c: b, x: lean, y: 0.38, n: 6, ao: 0.45 });
    k.cone(0.12, 0.36, { c, x: -lean * 0.5, y: 0.62, n: 5, ao: 0.4 });
    k.cone(0.05, 0.24, { c, y: 0.86, n: 4, ao: 0.2 });
    return k;
  };
  ctx.plant(fir('#122b22', '#1b3b2c', '#2c5238', 0.02), { mask: 'wald', n: 4600, size: [0.55, 1.35], maxH: 7 });
  ctx.plant(fir('#1d3420', '#2e4a28', '#4a6432', -0.02), { mask: 'wald', n: 3000, size: [0.45, 1.1], maxH: 7, seed: 2 });
  ctx.plant('spruce', { mask: 'wald', n: 1600, size: [0.6, 1.2], seed: 3, maxH: 7, tint: ['#ffffff', '#c8e0d8'] });
  ctx.plant('birch', { mask: 'laub', n: 420, size: [0.35, 0.8], tint: ['#ffffff', '#ffe0a0'] });
  ctx.plant('broad', { mask: 'laub', n: 420, size: [0.3, 0.65], tint: ['#e0d890', '#b8b878'] });
  ctx.plant('dead', { n: 320, size: [0.4, 0.9], maxSlope: 1, minH: 0.3, maxH: 6, area: (x, z) => (x > 18 && x < 34 && z > -33 && z < -18 ? 0 : 0.5 * open(x, z)) });
  ctx.plant('bush', { n: 1500, size: [0.18, 0.42], maxSlope: 0.8, maxH: 4, area: (x, z) => (x > 19 && x < 33 && z > -34 && z < -18 ? 0 : open(x, z)), tint: ['#a8b878', '#c8a860'] });
  ctx.plant('boulder', { n: 650, size: [0.15, 0.6], maxSlope: 1.6, area: (x, z) => (Math.hypot(x - 26, z + 26) > 8 ? open(x, z) : 0), tint: ['#b8c0c4', '#98a098'] });
}

/** Warm points that carry the night: lanterns and embers, only switched on after dark. */
function nightLights(ctx: WorldCtx) {
  if (!ctx.near) return;
  const lamps = ([[14.2, 1.6, 15.6, 5], [-9.5, 1.4, 20.5, 3.6], [7, 1.2, 28.4, 4.2], [-12, 1.1, 12.8, 3], [15.8, 1.4, 12, 1.8], [27.6, 1.0, -20.6, 2.2]] as const).map(([x, y, z, size]) =>
    ctx.glow({ x, y: ctx.h(x, z) + y, z, color: '#ff9430', size, power: 0.6, pulse: 0.2 }),
  );
  ctx.tick(() => {
    const c = ctx.air.uSunColor.value;
    const night = c.r + c.g + c.b < 3;
    for (const l of lamps) l.visible = night;
  });
}

const build: SceneBuilder = (ctx) => {
  fine = ctx.near;
  homestead(ctx);
  helicopter(ctx);
  village(ctx);
  bunkers(ctx);
  caves(ctx);
  golf(ctx);
  iceCamp(ctx);
  summit(ctx);
  sharks(ctx);
  torches(ctx);
  forest(ctx);
  mist(ctx);
  nightLights(ctx);
  ctx.clouds({ y: 17, n: 5, reach: 74, alpha: 0.28, color: '#dfe6ea', hole: 0.8 });
  ctx.birds({ x: -3, y: 15, z: -4, n: 12, r: 9, color: '#1c1e22' });
  ctx.birds({ x: 24, y: 6, z: 8, n: 10, r: 6, color: '#e8ecee' });
};
export default build;
