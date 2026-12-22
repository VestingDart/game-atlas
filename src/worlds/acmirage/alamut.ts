/** Alamut on its own rock: a fortress that is still being built, with an eagle circling it. Block coordinates. */
import { Group, Mesh } from 'three';
import { solidMaterial } from '../../engine/materials';
import { mulberry } from '../../engine/noise';
import type { WorldCtx } from '../../engine/world';
import { dome, GOLD, LAMP, opening, PALE, soldier, TEAL, WOOD, type P3 } from './build';
import type { Add } from './city';
import { ALAMUT } from './shape';

const STONE = '#c4a47e';
const STONE2 = '#a5855f';
const ROOF = '#7a3b2a';

export function alamut(c: WorldCtx, add: Add): void {
  const near = c.near;
  const T = ALAMUT.top;
  const k = c.kit(STONE);
  const r = mulberry(1090);
  const n = near ? 10 : 5;

  // the curtain wall follows the rim of the summit and grows straight out of the rock
  const rim: [number, number][] = [[-5, -0.4], [-2.6, -3.1], [2.5, -3.3], [5.2, -1.4], [4.2, 1.9], [0.2, 2.6], [-3.5, 2.1]];
  rim.forEach(([ax, az], i) => {
    const [bx, bz] = rim[(i + 1) % rim.length]!;
    const len = Math.hypot(bx - ax, bz - az);
    const ry = (Math.atan2(-(bz - az), bx - ax) * 180) / Math.PI;
    k.at({ x: (ax + bx) / 2, z: (az + bz) / 2, y: T - 1.6, ry }, () => {
      k.box(len, 2.9, 0.45, { c: STONE2 }).box(len, 0.12, 0.6, { c: PALE, y: 2.75, ao: 0 });
      if (near) for (let j = 0; j < Math.floor(len / 0.5); j++) k.box(0.26, 0.3, 0.45, { c: STONE, x: -len / 2 + 0.3 + j * 0.5, y: 2.87, ao: 0 });
    });
    k.lathe([[0.85, 0], [0.62, 1.6], [0.56, 4.3 + (i % 3) * 0.5]], { c: STONE, x: ax, y: T - 2.4, z: az, n });
    const top = T - 2.4 + 4.3 + (i % 3) * 0.5;
    if (i === 3 || i === 4) return; // these two are not finished yet
    k.cyl(0.7, 0.7, 0.14, { c: PALE, x: ax, y: top, z: az, n, ao: 0 });
    k.cone(0.76, 1.1, { c: ROOF, x: ax, y: top + 0.14, z: az, n });
    if (near) for (const a of [-30, 40]) opening(k, ax + Math.sin((a * Math.PI) / 180) * 0.59, top - 1.0, az + Math.cos((a * Math.PI) / 180) * 0.59, 0.18, 0.42, { c: LAMP, glow: 1, ry: a });
  });

  // the gate, the hall of the Hidden Ones and the great tower
  k.at({ x: -1.6, y: T - 0.2, z: 2.45, ry: -7 }, () => {
    k.box(1.6, 2.0, 0.8, { c: STONE });
    opening(k, 0, 0.1, 0.42, 0.7, 1.35, { rim: TEAL });
    k.box(1.8, 0.2, 1.0, { c: PALE, y: 2.0, ao: 0 });
    for (const s of [-1, 1]) k.box(0.3, 0.3, 0.2, { c: STONE, x: s * 0.6, y: 2.2, z: 0.35 });
  });
  k.at({ x: 1.3, y: T - 0.2, z: -0.3 }, () => {
    k.box(3.2, 1.8, 2.1, { c: PALE });
    k.roof(3.5, 1.1, 2.4, { c: ROOF, y: 1.8, hip: 0.35 });
    if (near) for (let i = -2; i <= 2; i++) opening(k, i * 0.56, 0.4, 1.06, 0.26, 0.82, { c: LAMP, glow: 1, rim: STONE2 });
  });
  k.at({ x: -1.9, y: T - 0.2, z: -0.9 }, () => {
    k.box(2.0, 5.2, 2.0, { c: STONE, top: 0.86 });
    k.box(2.14, 0.18, 2.14, { c: PALE, y: 5.2, ao: 0 });
    if (near) for (const a of [0, 90, 180, 270]) k.at({ ry: a }, () => {
      opening(k, 0, 3.7, 0.9, 0.4, 0.9, { c: LAMP, glow: 1, rim: PALE });
      for (const x of [-0.4, 0.4]) opening(k, x, 2.0, 0.95, 0.2, 0.5, { c: LAMP, glow: 1 });
      for (let i = -2; i <= 2; i++) k.box(0.24, 0.3, 0.16, { c: STONE, x: i * 0.44, y: 5.38, z: 0.93, ao: 0 });
    });
    dome(k, 0, 5.3, 0, 0.68, { c: TEAL, n: near ? 12 : 6, drumH: 0.45, finial: near });
    k.box(0.04, 1.5, 0.04, { c: WOOD, x: 0.85, y: 5.3, z: 0.85 }).box(0.8, 0.48, 0.03, { c: '#8a2420', x: 1.27, y: 6.3, z: 0.85, ao: 0 });
  });

  if (near) {
    // scaffolding on the unfinished corner and a treadwheel crane
    k.at({ x: 4.8, y: T - 1.8, z: 0.3, ry: 76 }, () => {
      for (let i = 0; i <= 4; i++) for (const d of [0.55, 1.0]) k.box(0.08, 4.4, 0.08, { c: WOOD, x: -1.6 + i * 0.8, z: d });
      for (const y of [1.4, 2.6, 3.8]) k.box(3.4, 0.07, 0.6, { c: '#9a7044', y, z: 0.78, ao: 0 });
      k.beam([-1.6, 1.4, 1], [-0.8, 2.6, 1], 0.05, { c: WOOD }).beam([0, 2.6, 1], [0.8, 3.8, 1], 0.05, { c: WOOD });
    });
    k.at({ x: 3.6, y: T, z: 1.0 }, () => {
      k.box(0.14, 2.6, 0.14, { c: WOOD }).beam([0, 2.5, 0], [2.4, 3.2, 0.5], 0.11, { c: WOOD }).beam([0, 1.2, 0], [1.2, 2.82, 0.25], 0.07, { c: WOOD });
      k.hoop(0.45, 0.05, { c: WOOD, x: -0.1, y: 0, z: 0.28, n: 14 }).box(0.02, 2.1, 0.02, { c: '#d8c8a0', x: 2.4, y: 1.1, z: 0.5 }).box(0.42, 0.32, 0.36, { c: STONE, x: 2.4, y: 0.8, z: 0.5 });
    });
    for (let i = 0; i < 12; i++) k.box(0.3, 0.2, 0.22, { c: i % 2 ? STONE : STONE2, x: 1.6 + (i % 4) * 0.34, y: T - 0.02 + Math.floor(i / 8) * 0.2, z: 1.2 + Math.floor((i % 8) / 4) * 0.3, ry: r() * 30 });
    for (const [x, z] of [[-2.6, 2.2], [-0.5, 2.3], [-3.6, 0.6]] as const) soldier(k, x, T, z, '#d8d0c0');
    // the training ground halfway up, with a wooden beam walk and a haystack to jump into
    const y = c.h(-4.5, 7);
    k.at({ x: -4.5, y, z: 7 }, () => {
      for (let i = 0; i < 5; i++) k.box(0.12, 0.6 + i * 0.15, 0.12, { c: WOOD, x: -1.2 + i * 0.55 });
      k.cone(0.55, 0.6, { c: '#d8b050', x: 1.8, z: 0.4, n: 9 });
    });
    // lanterns up the path
    for (const [x, z] of [[-9, 10.4], [-4, 9], [2, 10], [5.6, 6.6], [1, 5.4], [-4, 6], [-5.4, 3.4]] as const) {
      const h = c.h(x, z);
      k.box(0.06, 0.55, 0.06, { c: WOOD, x, y: h, z }).box(0.14, 0.17, 0.14, { c: LAMP, x, y: h + 0.55, z, glow: 2.2, ao: 0 });
    }
    // boulders and dry trees on the flanks
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.28;
      const d = 6 + r() * 4;
      const x = Math.cos(a) * d * 1.05;
      const z = Math.sin(a) * d;
      if (x < -11 || x > 9 || z < -10 || z > 12) continue;
      k.rock(0.25 + r() * 0.5, { c: ['#8a6a50', '#a0805e', '#6e5240'][i % 3]!, x, y: c.h(x, z) - 0.25, z, seed: i });
    }
  }
  add(k, 1.4, 3.2);

  // broken buttresses of rock, so that the block does not read as one smooth column
  const q = c.kit('#8a6a52');
  const rock = ['#7a5a44', '#93705a', '#a6846a', '#684c3c'];
  const crag = (x: number, z: number, y1: number, w: number, seed: number) => {
    const rnd = mulberry(seed * 13 + 3);
    const m = near ? 6 : 4;
    const y0 = c.h(x, z) - 0.8;
    const rib = Array.from({ length: m }, () => 0.6 + rnd() * 0.8);
    const rows = near ? 4 : 2;
    const rings: P3[][] = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const s = w * (1.3 - t * 0.95) * (j % 2 ? 1.15 : 0.9);
      rings.push(rib.map((f, i) => {
        const a = (i / m) * Math.PI * 2 + seed;
        return [x * (1 - t * 0.16) + Math.cos(a) * s * f, y0 + (y1 - y0) * t + (rnd() - 0.5) * 0.6, z * (1 - t * 0.16) - Math.sin(a) * s * f] as P3;
      }));
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < m; i++) {
        const a = rings[j]![i]!;
        const b = rings[j]![(i + 1) % m]!;
        const d = rings[j + 1]![(i + 1) % m]!;
        const e = rings[j + 1]![i]!;
        q.tris([a, b, d, a, d, e], { c: rock[Math.floor(rnd() * 4)]!, ao: 0 });
      }
    const top = rings[rows]!;
    for (let i = 0; i < m; i++) q.tris([[x * 0.84, y1 + 0.3, z * 0.84], top[i]!, top[(i + 1) % m]!], { c: rock[i % 4]!, ao: 0 });
  };
  const count = near ? 26 : 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + r() * 0.2;
    const out = 0.95 + r() * 0.35;
    const x = Math.cos(a) * 6.2 * out;
    const z = Math.sin(a) * 4.6 * out - 0.4;
    // the south side stays lower, that is where the path arrives
    const h = T * (z > 1.5 ? 0.35 + r() * 0.3 : 0.45 + r() * 0.45);
    crag(x, z, h, 0.8 + r() * 0.7, i + 1);
  }
  add(q, 1, 1);
  if (!near) return;

  c.fire({ x: -3.6, z: 2.6, y: 0.4, size: 0.35 });
  c.plant('bush', { n: 120, mask: 'scrub', size: [0.3, 0.6], tint: ['#e0c080', '#b0a868'], maxSlope: 2.4 });
  c.plant('cypress', { n: 40, mask: 'scrub', size: [0.6, 1.2], maxSlope: 1.8, tint: ['#c0c8a0'] });

  // the eagle
  const skin = solidMaterial(c.air, { thin: 0.5 });
  const g = new Group();
  const body = c.kit('#5a3a26');
  body.tube([[0, 0, -0.5], [0, 0, 0], [0, 0.06, 0.34]], (t) => 0.08 + Math.sin(t * 3.14) * 0.11, { n: 8 });
  body.ball(0.11, { c: '#ece0c8', y: -0.02, z: 0.42, n: 8 }).spire(0.05, 0.18, 4, { c: GOLD, y: 0.08, z: 0.5, rx: 110 });
  const fan: P3[] = [[0, 0, -0.45], [-0.3, 0, -0.9], [0.3, 0, -0.9]];
  body.tris([...fan, ...[...fan].reverse()], { c: '#3a261a', ao: 0 });
  g.add(new Mesh(body.build(), skin));
  const wings = [1, -1].map((s) => {
    const w = c.kit('#6a4428');
    const root: P3 = [0, 0, 0.2];
    const pts: P3[] = [[s * 0.7, 0.03, 0.26], [s * 1.35, 0.06, 0.02], [s * 1.2, 0.02, -0.24], [s * 0.9, 0, -0.18], [s * 0.6, 0, -0.34], [s * 0.3, 0, -0.26], [0, 0, -0.24]];
    for (let i = 0; i < pts.length - 1; i++) {
      const tri: P3[] = [root, pts[i]!, pts[i + 1]!];
      w.tris([...tri, ...[...tri].reverse()], { c: i % 2 ? '#7a5232' : '#4e3220', ao: 0 });
    }
    const m = new Mesh(w.build(), skin);
    g.add(m);
    return m;
  });
  g.scale.setScalar(1.8);
  c.put(g, true);
  c.tick((t) => {
    const a = (t - 20) * 0.17 + 5.6;
    g.position.set(Math.cos(a) * 8, T + 6.2 + Math.sin(a * 2) * 0.7, Math.sin(a) * 6);
    g.rotation.y = Math.atan2(-Math.sin(a) * 8, Math.cos(a) * 6);
    const flap = 0.15 + Math.sin(t * 2.4) * 0.3 * (0.5 + 0.5 * Math.sin(t * 0.4));
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * flap));
  });
}
