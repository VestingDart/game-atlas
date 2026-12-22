import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { COLD, curtain, DARK, lancet, nave, PALE, ruin, SLATE, STONE, tower, wanderer, WARM, WOOD } from './gothic';
import { HOLD, RING } from './shape';
import { eagle, ghostTree } from './spirit';
import { storm } from './storm';

type P3 = [number, number, number];

// ======================================================================= the castle
function castle(c: WorldCtx): void {
  const near = c.near;
  const y = 6.35;
  const k = c.kit(STONE);
  // curtain wall with six towers, torn open in places
  const corner: [number, number][] = [[-2.6, 5.4], [-6.8, 1.2], [-5.6, -5.2], [0.4, -7.8], [6, -4.8], [6.8, 1.6], [2.6, 5.4]];
  const ruinOf = [0.15, 0.7, 0.2, 0.55, 0, 0.35];
  for (let i = 0; i < corner.length - 1; i++) curtain(k, corner[i]!, corner[i + 1]!, y, 2, { ruin: ruinOf[i]!, near, seed: i + 1 });
  corner.forEach(([x, z], i) => tower(k, { x, y, z, r: i === 0 || i === 6 ? 0.82 : 0.98, h: [4, 4.6, 3.4, 5.6, 4.2, 3.6, 4][i]!, near, lit: i % 2 ? COLD : WARM, broken: i === 2 || i === 5, seed: i + 4 }));

  // gatehouse
  k.box(3.6, 2.7, 1.2, { c: STONE, y, z: 5.4 });
  k.roof(3.8, 1.3, 1.6, { c: SLATE, y: y + 2.7, z: 5.4 });
  lancet(k, 0, y, 6.03, 1.2, 1.9, '#15121a', 0);
  lancet(k, 0, y, 5.99, 1.4, 2.1, PALE, 0);
  if (near) for (const s of [1, -1]) lancet(k, s * 1.25, y + 1, 6.03, 0.28, 0.8, WARM, 1.4);

  // the great hall, its roof half gone
  nave(k, { x: -2.8, y, z: -0.6, w: 2.8, h: 3.4, d: 5.8, ry: 12, near, lit: COLD });
  nave(k, { x: 3.6, y, z: 0.4, w: 2.2, h: 2.4, d: 3.8, ry: -28, near, lit: WARM, open: true });

  // the keep
  k.at({ x: 0.8, y, z: -3.4 }, () => {
    k.box(4, 7.4, 3.6, { c: STONE, top: 0.92 });
    for (const h of [2.6, 5.2, 7.3]) k.box(4.05 - h * 0.04, 0.2, 3.7 - h * 0.04, { c: PALE, y: h, ao: 0 });
    k.roof(3.5, 2.6, 3.2, { c: SLATE, y: 7.5, hip: 0.35 });
    for (const [x, z] of [[-1.9, 1.7], [1.9, 1.7], [-1.9, -1.7]] as const) tower(k, { x, y: 0, z, r: 0.55, h: 8.6, roof: 2.2, near, lit: COLD });
    tower(k, { x: 1.9, y: 0, z: -1.7, r: 0.62, h: 7.6, near, broken: true, seed: 9 });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) lancet(k, -0.95 + i * 0.95, 3 + j * 2.4, 1.84 - (3 + j * 2.4) * 0.02, 0.34, 1.2, (i + j) % 3 === 0 ? WARM : COLD, 1.1);
  });
  // the needle tower, the highest thing on the island
  k.at({ x: -2.4, y, z: -4.6 }, () => {
    k.lathe([[1.3, 0], [1.05, 1], [0.95, 9.4], [1.3, 9.9], [1.3, 10.3]], { c: DARK, n: 8, smooth: false });
    k.cyl(0.8, 0.85, 2.4, { c: STONE, y: 10.3, n: 8, smooth: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      k.spire(0.17, 1.5, 4, { c: PALE, x: Math.sin(a) * 1.18, y: 10.3, z: Math.cos(a) * 1.18 });
    }
    k.cone(1, 4.6, { c: SLATE, y: 12.7, n: 8, smooth: false });
    k.spire(0.09, 1.4, 4, { c: '#d6c088', y: 17, glow: 0.6 });
    for (let i = 0; i < 4; i++) lancet(k, Math.sin(i * 1.571) * 0.84, 11, Math.cos(i * 1.571) * 0.84, 0.3, 1.1, COLD, 1.8, i * 90);
    if (near) for (let i = 0; i < 4; i++) lancet(k, Math.sin(i * 0.7) * 1.02, 2.5 + i * 1.7, Math.cos(i * 0.7) * 1.02, 0.22, 0.7, WARM, 1.3, i * 40);
  });

  // causeway on arches down to the south
  const a: P3 = [0, y, 6.2];
  const b: P3 = [0, 4.1, 12.6];
  const steps = near ? 26 : 6;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    k.box(1.7, 0.3, 6.4 / steps + 0.04, { c: i % 2 ? STONE : PALE, y: a[1] + (b[1] - a[1]) * t - 0.3, z: a[2] + (b[2] - a[2]) * t, ao: 0 });
  }
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    const top = a[1] + (b[1] - a[1]) * t - 0.3;
    k.box(1.6, 3.4, 0.55, { c: DARK, y: top - 3.4, z: a[2] + (b[2] - a[2]) * t });
    for (const s of [1, -1]) k.spire(0.14, 0.8, 4, { c: PALE, x: s * 0.82, y: top + 0.3, z: a[2] + (b[2] - a[2]) * t });
  }
  c.mesh(k, {}, { glow: 2.6 });
  c.glow({ x: -2.4, y: y + 11.6, z: -4.2, color: '#66a8ff', size: 2.8, power: 0.45, pulse: 0.2 });
  if (near) {
    c.fire({ x: -1.4, z: 6.6, y: 0.4, size: 0.34 });
    c.fire({ x: 1.4, z: 6.6, y: 0.4, size: 0.34 });
    c.plume({ x: 3.8, z: 0.6, y: y + 2.4, color: '#4a465a', n: 18, height: 6, size: [0.4, 1.8], drift: [2.4, -1], alpha: 0.4 });
  }
}

// ======================================================================= churches
function church(c: WorldCtx): void {
  const near = c.near;
  const y = c.h(3, 19);
  const k = c.kit(STONE);
  nave(k, { x: 3, y, z: 18.6, w: 2.3, h: 2.1, d: 3.4, ry: -8, near, lit: '#63b4ff' });
  tower(k, { x: 1.4, y, z: 17, r: 0.62, h: 4.4, roof: 2.2, near, lit: '#63b4ff' });
  if (near) {
    const r = mulberry(8);
    for (let i = 0; i < 24; i++) {
      const x = 5 + (i % 4) * 0.55 + r() * 0.15;
      const z = 17.6 + Math.floor(i / 4) * 0.6;
      k.box(0.24, 0.3 + r() * 0.2, 0.09, { c: PALE, x, y: c.h(x, z) - 0.04, z, ry: r() * 30 - 15, rz: r() * 16 - 8, top: 0.75 });
    }
    wanderer(k, 2.6, c.h(2.6, 21.4), 21.4, '#6f7fa8', 180);
    wanderer(k, 3.3, c.h(3.3, 21.6), 21.6, '#8a5a48', 160);
  }
  c.mesh(k, {}, { glow: 2.6 });
  c.glow({ x: 3.2, y: y + 1.6, z: 20.6, color: '#4f9cff', size: 3.6, power: 0.5, pulse: 0.2 });
}

// ======================================================================= the fort in the east
function fort(c: WorldCtx): void {
  const near = c.near;
  const y = c.h(18.5, -3);
  const k = c.kit(STONE);
  k.at({ x: 18.5, y: y - 0.1, z: -3, ry: -12 }, () => {
    const s = 3;
    const sq: [number, number][] = [[-s, s], [-s, -s], [s, -s], [s, s]];
    curtain(k, sq[0]!, sq[1]!, 0, 1.6, { near, seed: 11 });
    curtain(k, sq[1]!, sq[2]!, 0, 1.6, { near, seed: 12, ruin: 0.5 });
    curtain(k, sq[2]!, sq[3]!, 0, 1.6, { near, seed: 13 });
    curtain(k, [s, s], [0.9, s], 0, 1.6, { near, seed: 14 });
    curtain(k, [-0.9, s], [-s, s], 0, 1.6, { near, seed: 15 });
    for (const [x, z] of sq) tower(k, { x, y: 0, z, r: 0.55, h: 2.4, roof: 1.2, near, lit: WARM });
    k.box(2.6, 3.2, 2.2, { c: DARK, z: -0.8 }).roof(2.9, 1.5, 2.6, { c: '#5a2f34', y: 3.2, z: -0.8 });
    lancet(k, -0.6, 1.4, 0.33, 0.3, 0.9, WARM, 1.4);
    lancet(k, 0.6, 1.4, 0.33, 0.3, 0.9, WARM, 1.4);
    // watch scaffold and banners
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) k.box(0.12, 4, 0.12, { c: WOOD, x: 1.9 + x, z: 0.9 + z });
    k.box(1.4, 0.14, 1.4, { c: WOOD, x: 1.9, y: 4, z: 0.9 }).roof(1.6, 0.7, 1.6, { c: '#5a2f34', x: 1.9, y: 4.8, z: 0.9 });
    for (const x of [-1.2, 1.2]) {
      k.cyl(0.04, 0.05, 2.6, { c: WOOD, x, z: s + 0.4, n: 4 });
      k.box(0.55, 1.1, 0.04, { c: '#8a2c34', x: x + 0.3, y: 1.45, z: s + 0.4 });
    }
    if (near) for (let i = 0; i < 16; i++) k.spire(0.07, 0.75, 4, { c: WOOD, x: -3.4 + i * 0.46, z: s + 1.15, rx: 30 });
  });
  c.mesh(k, {}, { glow: 2.6 });
  c.fire({ x: 18.2, z: -1.2, y: 0.2, size: 0.55 });
  c.glow({ x: 18.5, y: y + 1.6, z: -0.2, color: '#ff9038', size: 4, power: 0.35, pulse: 0.15 });
}

// ======================================================================= the shrouded city
function noklateo(c: WorldCtx): void {
  const near = c.near;
  const X = -14;
  const Z = 12.5;
  const y = c.h(X, Z) - 0.08;
  const k = c.kit('#b9bccb');
  const dome = (x: number, z: number, r: number, h: number) => {
    k.cyl(r, r * 1.06, h, { c: '#a3a7b8', x, y, z, n: near ? 12 : 7, smooth: false });
    k.cyl(r * 1.12, r * 1.12, 0.14, { c: '#c6c9d6', x, y: y + h, z, n: near ? 12 : 7, smooth: false });
    k.ball(r * 0.96, { c: '#8a93b4', x, y: y + h + 0.1, z, half: true, n: near ? 12 : 7, squash: 1.15 });
    k.spire(r * 0.1, r * 1.1, 4, { c: '#d9e4ff', x, y: y + h + r * 1.1, z, glow: 0.5 });
    if (near) for (let i = 0; i < 6; i++) lancet(k, x + Math.sin(i * 1.047) * r * 1.02, y + h * 0.3, z + Math.cos(i * 1.047) * r * 1.02, r * 0.2, h * 0.45, '#8ff4ff', 1.2, i * 60);
  };
  dome(X, Z - 1.4, 1.7, 2.3);
  dome(X - 2.9, Z + 0.6, 1, 1.5);
  dome(X + 2.7, Z + 1, 0.85, 1.9);
  dome(X - 0.4, Z + 2.8, 0.7, 0.9);
  for (const [x, z, h] of [[-3.6, -2.2, 5.2], [3.2, -2, 6.4], [1.4, -3.6, 3.8], [-1.6, -3.8, 4.6]] as const) {
    k.box(0.75, h, 0.75, { c: '#a9adbd', x: X + x, y, z: Z + z, top: 0.8 });
    k.spire(0.52, 1.7, 4, { c: '#6c7598', x: X + x, y: y + h, z: Z + z, ry: 45 });
    lancet(k, X + x, y + h * 0.68, Z + z + 0.36, 0.22, 0.8, '#8ff4ff', 1.5);
  }
  // a street of high arches
  for (let i = 0; i < 5; i++) {
    const x = X + 1.6 + i * 0.95;
    k.box(0.2, 1.5 - (i % 2) * 0.4, 0.3, { c: '#c6c9d6', x, y, z: Z + 3.2 });
    if (i < 4) k.hoop(0.47, 0.08, { c: '#c6c9d6', x: x + 0.47, y: y + 1.05, z: Z + 3.2, arc: 180, n: 8 });
  }
  if (near) for (const [x, z, s] of [[-4.4, 2.2, 41], [4.4, -0.4, 44], [-4, -0.6, 45]] as const) ruin(k, X + x, c.h(X + x, Z + z), Z + z, x * 20, s);
  c.mesh(k, {}, { glow: 2.4, gloss: 0.15 });
  // long mourning veils strung between the towers
  const veil = c.kit('#cfd6f0');
  const drape = (a: P3, b: P3, len: number, seed: number) => {
    const n = near ? 14 : 5;
    const r = mulberry(seed);
    const drop = Array.from({ length: n + 1 }, () => len * (0.55 + r() * 0.65));
    const top = (t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * 0.7, a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const p = top(i / n);
      const q = top((i + 1) / n);
      const P: P3 = [p[0], p[1] - drop[i]!, p[2] + Math.sin(i * 1.3) * 0.2];
      const Q: P3 = [q[0], q[1] - drop[i + 1]!, q[2] + Math.sin((i + 1) * 1.3) * 0.2];
      veil.tris([p, P, Q, p, Q, q], { c: '#cfd6f0', ao: 0, glow: 0.12 });
    }
  };
  drape([X - 3.6, y + 5, Z - 2.2], [X - 1.6, y + 4.4, Z - 3.8], 2.2, 1);
  drape([X - 3.6, y + 4.6, Z - 2.2], [X - 2.9, y + 2.8, Z + 0.6], 1.6, 2);
  drape([X + 3.2, y + 6, Z - 2], [X + 2.7, y + 3, Z + 1], 2.4, 3);
  drape([X + 1.4, y + 3.6, Z - 3.6], [X + 3.2, y + 5.6, Z - 2], 2, 4);
  c.mesh(veil, {}, { opacity: 0.5, side: 2, sway: 0.12, paint: 0.3 });
  c.glow({ x: X, y: y + 2.4, z: Z + 1, color: '#62d8ff', size: 6, power: 0.28, pulse: 0.2 });
  if (near) {
    for (const [x, z] of [[-3, 3], [3, 3], [0, 0.6], [-4, -2]] as const) c.plume({ x: X + x, z: Z + z, y: y + 0.3, color: '#aab4d8', n: 14, height: 1.6, size: [1.2, 3], alpha: 0.3, drift: [0.8, 0.3], life: 14 });
    c.weather({ kind: 'fireflies', amount: 0.14, size: 0.55, color: '#9ff4ff', x: X, z: Z, reach: 5.5, height: 5, y });
  }
}

// ======================================================================= the mountaintop
function mountaintop(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#a8c8ee');
  const r = mulberry(61);
  // blue ice needles on the flanks
  for (let i = 0; i < (near ? 70 : 16); i++) {
    const a = r() * 6.28;
    const d = 2 + r() * 5.5;
    const x = -14.5 + Math.cos(a) * d;
    const z = -14 + Math.sin(a) * d;
    k.spire(0.15 + r() * 0.28, 0.8 + r() * r() * 2.8, 5, { c: r() > 0.5 ? '#b9dcff' : '#8fb4e8', x, y: c.h(x, z) - 0.2, z, rz: (r() - 0.5) * 30, rx: (r() - 0.5) * 30, glow: 0.18 });
  }
  // the frozen shrine on the summit's shoulder
  const x = -11.6;
  const z = -11.6;
  const y = c.h(x, z) - 0.2;
  nave(k, { x, y, z, w: 1.5, h: 1.4, d: 2, ry: 32, near, lit: '#bfe8ff', open: true });
  tower(k, { x: x - 1.5, y: c.h(x - 1.5, z + 0.2) - 0.3, z: z + 0.2, r: 0.45, h: 2.8, near, broken: true, seed: 5 });
  c.mesh(k, {}, { gloss: 0.6, glow: 1.8 });
  c.glow({ x: -13.5, y: c.h(-14, -14.5) + 0.6, z: -13.5, color: '#8fc8ff', size: 4, power: 0.3 });
  if (near) {
    c.weather({ kind: 'snow', amount: 0.3, x: -14, z: -14, reach: 9, height: 12, y: 5, size: 0.7 });
    c.plume({ x: -14, z: -15, y: c.h(-14, -15), color: '#cfe0ff', n: 18, height: 1, size: [0.6, 3.4], drift: [6, 2], alpha: 0.32, life: 8 });
  }
}

// ======================================================================= the crater
function crater(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit('#2c252a');
  const r = mulberry(19);
  for (let i = 0; i < (near ? 46 : 14); i++) {
    const a = r() * 6.28;
    const d = 4.3 + r() * 1.6;
    const x = 4 + Math.cos(a) * d;
    const z = -18 + Math.sin(a) * d;
    k.spire(0.28 + r() * 0.35, 0.8 + r() * r() * 2.6, 5, { c: r() > 0.5 ? '#332a30' : '#453840', x, y: c.h(x, z) - 0.4, z, rz: -Math.cos(a) * 18, rx: Math.sin(a) * 18 });
  }
  // glowing fissures running down the outer flank
  for (let i = 0; i < 6; i++) {
    const a = 0.4 + i * 1.02;
    const pts: P3[] = [];
    for (let j = 0; j <= 7; j++) {
      const d = 5 + j * 0.6;
      const b = a + Math.sin(j * 2.1 + i) * 0.1;
      const x = 4 + Math.cos(b) * d;
      const z = -18 + Math.sin(b) * d;
      pts.push([x, c.h(x, z) - 0.02, z]);
    }
    k.tube(pts, (t) => 0.13 - t * 0.1, { c: '#ff6a18', n: 4, glow: 1.5 });
  }
  c.mesh(k, {}, { glow: 2.2 });
  const y = c.h(4, -18);
  c.glow({ x: 4, y: y + 1.6, z: -18, color: '#ff5a14', size: 7, power: 0.55, pulse: 0.15 });
  c.plume({ x: 4, z: -18, y: y + 0.6, color: '#4c3c48', hot: '#b4461c', n: 34, height: 11, size: [1, 4], spread: 1.6, drift: [5, -1.5], alpha: 0.6, life: 12 });
  if (near) {
    for (const [dx, dz] of [[-1.6, 0.6], [1.4, -0.8], [0.3, 1.5]] as const) c.fire({ x: 4 + dx, z: -18 + dz, y: 0.1, size: 0.5 });
    c.weather({ kind: 'embers', amount: 0.35, x: 4, z: -18, reach: 5, height: 9, y });
  }
}

// ======================================================================= the rotted woods
function rot(c: WorldCtx): void {
  const near = c.near;
  const tree = c.kit('#4a2a24');
  tree.tube([[0, 0, 0], [0.12, 0.35, 0.04], [-0.1, 0.7, -0.03], [0.06, 1.05, 0.02]], (t) => 0.1 - t * 0.07, { c: '#3c2320', n: 5 });
  tree.tube([[0.02, 0.4, 0], [0.34, 0.68, 0.1], [0.46, 0.92, 0.08]], (t) => 0.05 - t * 0.035, { c: '#3c2320', n: 4 });
  tree.tube([[-0.05, 0.55, 0], [-0.32, 0.8, -0.14], [-0.4, 1.1, -0.1]], (t) => 0.045 - t * 0.03, { c: '#3c2320', n: 4 });
  for (const [x, y, z, s] of [[0.06, 0.95, 0.02, 0.27], [0.45, 0.83, 0.08, 0.2], [-0.4, 1, -0.1, 0.22]] as const) tree.crown(s, { c: '#571418', tip: '#b8482e', x, y, z, squash: 0.6, n: 0, lumps: 0.6, seed: Math.round(s * 100) });
  const r = mulberry(5);
  const spots: { x: number; z: number; y: number; ry: number; s: number }[] = [];
  for (let i = 0; i < 4000 && spots.length < (near ? 125 : 16); i++) {
    const x = 14 + (r() - 0.5) * 15;
    const z = 12 + (r() - 0.5) * 15;
    if (r() > c.mask('rot', x, z) || !c.dry(x, z)) continue;
    spots.push({ x, z, y: -0.06, ry: r() * 360, s: (near ? 0.8 : 1.6) + r() * r() * 1.3 });
  }
  c.instances(tree, spots, { leaf: 1, thin: 0.6 });
  if (near) c.plant('dead', { n: 70, size: [1, 2.3], tint: ['#e0a898', '#c0887c'], area: (x, z) => (Math.hypot(x - 14, z - 12) < 6.8 ? 1 : 0) });
  // swollen rot blooms
  const k = c.kit('#b0402c');
  for (const [x, z, s] of [[11.6, 11.8, 1.55], [17, 14.6, 1.1], [16.4, 8.6, 0.85]] as const) {
    k.at({ x, y: c.h(x, z), z, s }, () => {
      k.tube([[0, 0, 0], [0.2, 0.9, 0], [0, 1.8, 0.1]], (t) => 0.28 - t * 0.12, { c: '#d8c4a0', n: 7 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const tip: P3 = [Math.sin(a) * 1.5, 2.5, Math.cos(a) * 1.5];
        const l: P3 = [Math.sin(a - 0.42) * 0.7, 1.85, Math.cos(a - 0.42) * 0.7];
        const rr: P3 = [Math.sin(a + 0.42) * 0.7, 1.85, Math.cos(a + 0.42) * 0.7];
        k.tris([[0, 1.75, 0], l, tip, [0, 1.75, 0], tip, rr, [0, 1.75, 0], tip, l, [0, 1.75, 0], rr, tip], { c: i % 2 ? '#c04a30' : '#9c2c24', ao: 0, glow: 0.12 });
      }
      k.ball(0.3, { c: '#ffb070', y: 1.75, n: 9, glow: 0.8 });
    });
  }
  c.mesh(k, {}, { glow: 1.8, thin: 0.5 });
  c.glow({ x: 14, y: c.h(14, 11) + 1.6, z: 11, color: '#e0442c', size: 7, power: 0.22, pulse: 0.25 });
  if (near) {
    c.weather({ kind: 'spores', amount: 0.35, color: '#ff8a60', x: 14, z: 12, reach: 7, height: 6, y: 2.6 });
    c.plant('mushroom', { n: 90, size: [0.3, 0.9], tint: ['#ffc0a0', '#e07060', '#d8d0b0'], area: (x, z) => (Math.hypot(x - 14, z - 12) < 6.4 ? 1 : 0) });
  }
}

// ======================================================================= the mire
function mire(c: WorldCtx): void {
  const near = c.near;
  const water = c.kit('#1d3a3a');
  for (const [x, z, r] of [[-21, -1, 2.3], [-17, 2.2, 1.6], [-19.5, -4.4, 1.3], [-22.5, 3, 1.1]] as const) water.cyl(r, r, 0.05, { c: '#244a48', x, y: 1.86, z, n: near ? 16 : 8, ao: 0, glow: 0.08 });
  c.mesh(water, {}, { gloss: 1, paint: 0.2 });
  const y = c.h(-19.5, 0.6);
  const k = c.kit(STONE);
  // a drowned bell tower, leaning
  k.at({ x: -19.6, y: y - 1, z: -1.6, rz: 9, rx: -5 }, () => {
    k.box(1.3, 4, 1.3, { c: DARK }).box(1.45, 0.2, 1.45, { c: PALE, y: 3.3 }).spire(0.95, 1.9, 4, { c: SLATE, y: 4, ry: 45 });
    lancet(k, 0, 2.2, 0.67, 0.34, 0.9, '#7fe0c0', 1.4);
  });
  if (near) {
    for (let i = 0; i < 12; i++) k.box(0.55, 0.09, 0.5, { c: WOOD, x: -15.8 - i * 0.58, y: c.h(-15.8 - i * 0.58, 0.6) + 0.14, z: 0.4 + Math.sin(i * 0.8) * 0.4, ry: Math.sin(i) * 14 });
    c.plant('dead', { n: 46, mask: 'mire', size: [0.9, 2], tint: ['#a8b0a0', '#888c80'] });
    c.plant('reed', { n: 260, mask: 'mire', size: [0.5, 1], tint: ['#8a9a78', '#a8a880'] });
    for (const [x, z] of [[-21, -1], [-17, 2], [-20, 4]] as const) c.plume({ x, z, y: 2, color: '#7fa890', n: 12, height: 1.4, size: [0.8, 2.6], alpha: 0.28, drift: [1, 0.2], life: 12 });
    c.weather({ kind: 'fireflies', amount: 0.25, color: '#8affb8', x: -19, z: 0, reach: 5, height: 3, y: 2 });
  }
  c.mesh(k, {}, { glow: 2.4 });
  c.glow({ x: -19, y: 2.8, z: 0, color: '#4fc8a0', size: 4.5, power: 0.2, pulse: 0.3 });
}

// ======================================================================= the Roundtable Hold, outside the night
function hold(c: WorldCtx): void {
  const near = c.near;
  const y = HOLD.top - 0.05;
  const k = c.kit('#a89c88');
  k.at({ x: HOLD.x, y, z: HOLD.z }, () => {
    k.cyl(3.6, 3.9, 0.35, { c: '#8a8070', n: near ? 20 : 10 });
    // a drum open to the front, so that one can look at the table
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const open = Math.cos(a) > 0.35;
      const x = Math.sin(a) * 2.9;
      const z = Math.cos(a) * 2.9;
      if (open) k.cyl(0.14, 0.17, 1.5, { c: '#bfb29a', x, y: 0.35, z, n: 6 });
      else {
        k.box(1.34, 2.9, 0.4, { c: '#a89c88', x: x, y: 0.35, z, ry: (a * 180) / Math.PI });
        k.spire(0.2, 1, 4, { c: SLATE, x: x * 1.06, y: 3.25, z: z * 1.06 });
        if (near) lancet(k, x * 0.93, 1.1, z * 0.93, 0.34, 1.2, WARM, 1.1, (a * 180) / Math.PI + 180);
      }
    }
    k.at({ ry: 72 }, () => k.lathe([[3.2, 0], [2.7, 0.55], [2.5, 0.6]], { c: SLATE, y: 3.25, n: near ? 24 : 12, open: true, sweep: 216 }).lathe([[2.45, 0.55], [2.65, 0.5], [3.15, 0]], { c: '#2c3248', y: 3.25, n: near ? 24 : 12, open: true, sweep: 216 }));
    // the round table and its candles
    k.cyl(0.35, 0.5, 0.6, { c: WOOD, y: 0.35, n: 8 }).cyl(1.45, 1.45, 0.16, { c: '#7a5a3c', y: 0.95, n: near ? 24 : 12 });
    k.cyl(0.5, 0.5, 0.04, { c: '#e0b060', y: 1.11, n: 12, glow: 0.7, ao: 0 });
    if (near)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        k.box(0.07, 0.22, 0.07, { c: '#e8dcc0', x: Math.sin(a) * 1.15, y: 1.11, z: Math.cos(a) * 1.15 }).spire(0.05, 0.14, 4, { c: WARM, x: Math.sin(a) * 1.15, y: 1.33, z: Math.cos(a) * 1.15, glow: 2 });
        k.box(0.34, 0.7, 0.34, { c: '#5c4632', x: Math.sin(a) * 1.95, y: 0.35, z: Math.cos(a) * 1.95, ry: (a * 180) / Math.PI });
      }
  });
  if (near) {
    const t = y + 0.35;
    wanderer(k, HOLD.x - 1.5, t, HOLD.z + 1.5, '#6f7fa8', 130);
    wanderer(k, HOLD.x + 1.6, t, HOLD.z + 1.3, '#8a4a3c', 230);
    wanderer(k, HOLD.x + 0.2, t, HOLD.z + 2.3, '#7a8a58', 180);
  }
  c.mesh(k, {}, { glow: 2.4 });
  c.glow({ x: HOLD.x, y: y + 1.8, z: HOLD.z + 0.4, color: '#ffb458', size: 4.6, power: 0.45, pulse: 0.12 });
}

// ======================================================================= camps and ruins all over
function scatter(c: WorldCtx): void {
  const near = c.near;
  const k = c.kit(STONE);
  const ruins: [number, number, number, number][] = [[-7, 20, 20, 3], [-22, 11, 70, 4], [10, 21, -30, 6], [21, 7, 90, 7], [13, -12, 40, 9], [-6, -20, -20, 10], [-9, -7, 60, 12], [22, -11, 10, 13], [-3, 24, 0, 15], [9, -7, -60, 18], [-20, -8, 30, 21], [7, 9, 45, 24], [-7, 9, -50, 27], [16, -18, 75, 30]];
  if (near) for (const [x, z, ry, s] of ruins) ruin(k, x, c.h(x, z), z, ry, s);
  const camps: [number, number][] = [[-7, 17], [9, 16], [20.5, 3], [11, -9], [-5, -13], [-11.5, 4], [17, -13], [-20, 14]];
  camps.forEach(([x, z], i) => {
    const y = c.h(x, z);
    for (let j = 0; j < 6; j++) k.rock(0.11, { c: DARK, x: x + Math.sin(j) * 0.34, y: y - 0.05, z: z + Math.cos(j) * 0.34, seed: j });
    if (near) {
      for (let j = 0; j < 3; j++) wanderer(k, x + Math.sin(j * 1.8 + i) * 0.75, y - 0.02, z + Math.cos(j * 1.8 + i) * 0.75, ['#6f7fa8', '#8a4a3c', '#7a8a58'][j]!, ((j * 1.8 + i) * 180) / Math.PI + 180);
      k.roof(0.9, 0.6, 0.8, { c: '#7a6a58', x: x - 1.3, y: c.h(x - 1.3, z) - 0.03, z: z - 0.4, ry: 30 + i * 40 });
    }
    c.fire({ x, z, y: 0.08, size: 0.46 });
  });
  c.mesh(k, {}, {});
}

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;
  castle(ctx);
  church(ctx);
  fort(ctx);
  noklateo(ctx);
  mountaintop(ctx);
  crater(ctx);
  rot(ctx);
  mire(ctx);
  hold(ctx);
  scatter(ctx);

  ghostTree(ctx, { x: 0.5, y: 17, z: -9 });
  eagle(ctx, { s: 1.9, r: 15, y: 17, speed: 0.16, phase: 0.9 });
  eagle(ctx, { s: 1.3, r: 20, y: 13, speed: -0.13, phase: 3.6 });
  storm(ctx, RING);

  ctx.plant('spruce', { mask: 'wood', n: 2200, size: [0.55, 1.25], maxSlope: 1.9, tint: ['#b8c8d0', '#98b0b0', '#d0d8c8'] });
  ctx.plant('broad', { mask: 'wood', n: 500, size: [0.6, 1.1], tint: ['#a8c0b8', '#c8c8a0'], seed: 2 });
  ctx.plant('autumnbirch', { mask: 'birch', n: 420, size: [0.6, 1.2], tint: ['#e8d0a0', '#c8a878', '#f0e0b0'] });
  if (near) {
    ctx.plant('bush', { n: 800, size: [0.25, 0.6], tint: ['#98a890', '#c0b880', '#788878'], minH: 2.2, maxH: 6, area: (x, z) => (Math.hypot(x, z + 1) < 8 || Math.hypot(x + 14, z - 12.5) < 4.5 || Math.hypot(x - 14, z - 12) < 6 || Math.hypot(x - 4, z + 18) < 7 || Math.hypot(x, z) > 27 ? 0 : 1) });
    ctx.plant('boulder', { n: 300, size: [0.18, 0.6], tint: ['#b8c0d0'], maxSlope: 2, minH: 1.8, area: (x, z) => (Math.hypot(x, z + 1) < 8 || Math.hypot(x, z) > 28 ? 0 : 1) });
    ctx.weather({ kind: 'rain', amount: 0.55, reach: 30, height: 24, color: '#9fb4e8' });
  }
};

export default build;
