import { Group } from 'three';
import type { Kit } from '../../engine/kit';
import { mulberry } from '../../engine/noise';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];

/** One floating rock: flat green top at y = 0, ragged tip hanging below. */
function rock(k: Kit, r: number, depth: number, seed: number): void {
  const rnd = mulberry(seed);
  const n = 16;
  const steps = [0, 0.07, 0.2, 0.38, 0.58, 0.8, 1];
  const wide = [1, 1.07, 0.86, 0.66, 0.44, 0.25, 0.03];
  const rim = Array.from({ length: n }, () => 0.72 + rnd() * 0.5);
  const off: [number, number] = [(rnd() - 0.5) * r * 0.5, (rnd() - 0.5) * r * 0.4];
  const rings: P3[][] = steps.map((f, j) =>
    rim.map((q, i) => {
      const a = (i / n) * Math.PI * 2;
      const w = r * wide[j]! * (j === 0 ? q : q * (0.75 + rnd() * 0.5));
      return [Math.sin(a) * w + off[0] * f, -depth * f * (j > 1 ? 0.75 + rnd() * 0.5 : 1), Math.cos(a) * w + off[1] * f];
    }),
  );
  const cols = ['#8b7a66', '#6f5d50', '#584a46', '#4a3d42', '#3d323c', '#332a36'];
  for (let j = 0; j < rings.length - 1; j++) {
    const hi = rings[j]!;
    const lo = rings[j + 1]!;
    for (let i = 0; i < n; i++) {
      const m = (i + 1) % n;
      k.tris([lo[i]!, lo[m]!, hi[m]!], { c: cols[j], ao: 0 });
      k.tris([lo[i]!, hi[m]!, hi[i]!], { c: i % 3 === 0 ? cols[Math.min(5, j + 1)] : cols[j], ao: 0 });
    }
  }
  const top = rings[0]!;
  const inner: P3[] = top.map((p) => [p[0] * 0.6, 0.1 + rnd() * 0.25, p[2] * 0.6]);
  for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    k.tris([top[i]!, top[m]!, inner[m]!, top[i]!, inner[m]!, inner[i]!], { c: i % 2 ? '#6c7a3c' : '#7b8743', ao: 0 });
    k.tris([inner[i]!, inner[m]!, [0, 0.3, 0]], { c: '#86904a', ao: 0 });
  }
  // hanging spikes and roots of stone
  for (let i = 0; i < 6; i++) {
    const a = rnd() * 6.28;
    const d = rnd() * r * 0.5;
    k.spire(r * (0.1 + rnd() * 0.12), depth * (0.3 + rnd() * 0.4), 5, { x: Math.sin(a) * d, z: Math.cos(a) * d, y: -depth * (0.35 + rnd() * 0.2), rx: 180, c: '#4a3d42' });
  }
}

const STONE = '#d8cbb0';
const SHADE = '#a8987e';
const LUMEN = '#a9ecff';

/** Broken colonnade, gate and tower on the big island. */
function ruins(k: Kit): void {
  k.box(4.6, 0.3, 3.2, { c: SHADE, y: 0.1 }).box(3.8, 0.3, 2.6, { c: STONE, y: 0.4 });
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1]) {
      const h = i === 4 ? 0.7 : i === 1 && s > 0 ? 1.1 : 2.0;
      k.cyl(0.14, 0.17, h, { x: -1.6 + i * 0.64, z: s * 1.05, y: 0.7, c: STONE, n: 8 });
      k.box(0.42, 0.14, 0.42, { x: -1.6 + i * 0.64, z: s * 1.05, y: 0.7 + h, c: SHADE });
    }
  k.box(2.0, 0.24, 0.42, { x: -0.65, z: -1.05, y: 2.82, c: STONE }).box(1.4, 0.24, 0.42, { x: 0.95, z: 1.05, y: 2.82, c: STONE, rz: -6 });
  // the gate of light
  k.at({ x: 0.1, y: 0.7 }, () => {
    k.hoop(0.95, 0.17, { c: SHADE, ry: 90, n: 24 });
    k.hoop(0.76, 0.05, { c: LUMEN, ry: 90, y: 0.19, glow: 2.6, n: 24 });
  });
  k.at({ x: -3.3, z: -1.0 }, () => {
    k.tower(0.6, 3.4, { c: STONE, n: 10, merlons: 7 });
    k.tower(0.36, 1.5, { y: 3.4, c: SHADE, n: 8, roof: 1.5, roofC: '#3f6f78' });
    k.windows(0.6, 1.8, 2, 3, { y: 1.1, z: 0.62, c: LUMEN, glow: 1.6 });
  });
  k.at({ x: 3.1, z: 0.9, ry: -25 }, () => {
    k.box(0.34, 2.2, 0.4, { x: -0.7, c: STONE }).box(0.34, 2.2, 0.4, { x: 0.7, c: STONE });
    k.hoop(0.7, 0.18, { arc: 180, y: 2.2 - 0.0, c: STONE, n: 14 });
  });
  for (let i = 0; i < 14; i++) k.box(0.3, 0.2 + (i % 3) * 0.12, 0.3, { x: Math.sin(i * 2.4) * (2.4 + (i % 4) * 0.45), z: Math.cos(i * 2.4) * (1.7 + (i % 3) * 0.35), y: 0.1, ry: i * 33, c: i % 2 ? STONE : SHADE });
}

function tree(k: Kit, x: number, z: number, s: number): void {
  k.cyl(0.07 * s, 0.1 * s, 0.7 * s, { x, z, y: 0.15, c: '#4c3b30', n: 5 });
  k.crown(0.46 * s, { x, z, y: 0.62 * s, c: '#2c4420', tip: '#87923c', squash: 0.75, seed: Math.round(x * 7 + z * 3 + 40) });
}

export function abyss(ctx: WorldCtx): void {
  const spots = [
    { x: 9, y: 17.5, z: -12, r: 8, d: 10, main: true },
    { x: -5.5, y: 14.5, z: -8, r: 3.4, d: 5 },
    { x: 22.5, y: 21, z: -16, r: 3.8, d: 5.4 },
    { x: 21, y: 13.5, z: -3, r: 2.4, d: 3.6 },
    { x: -1, y: 22.5, z: -19, r: 1.8, d: 3 },
    { x: 6, y: 25, z: -22, r: 1.2, d: 2 },
    { x: 1, y: 19, z: -2, r: 0.9, d: 1.5 },
  ];
  spots.forEach((s, i) => {
    const g = new Group();
    g.position.set(s.x, s.y, s.z);
    ctx.put(g, true);
    const k = ctx.kit(STONE);
    rock(k, s.r, s.d, 31 + i * 7);
    if (s.main) {
      ruins(k);
      for (const [x, z, t] of [[-4.6, 1.4, 1.5], [-2.2, 3.4, 1.1], [4.4, -1.8, 1.3], [1.6, -3.6, 1], [4.6, 1.9, 0.8], [-3.6, -3, 0.9]] as const) tree(k, x, z, t);
    } else if (i < 5) {
      tree(k, -s.r * 0.35, 0.2, 0.9 + (i % 2) * 0.3);
      if (i === 1) k.tower(0.34, 1.9, { x: 0.8, y: 0.15, c: STONE, n: 8, merlons: 5 }).windows(0.3, 0.9, 1, 2, { x: 0.8, y: 0.7, z: 0.36, c: LUMEN, glow: 1.6 });
      if (i === 2) for (let j = 0; j < 4; j++) k.cyl(0.13, 0.16, 1.6 - j * 0.25, { x: 0.2 + j * 0.5, z: 0.6 - j * 0.2, y: 0.2, c: STONE, n: 8 });
      if (i === 3) k.hoop(0.75, 0.13, { c: SHADE, y: 0.2, x: 0.4, ry: 20 }).hoop(0.58, 0.04, { c: LUMEN, y: 0.37, x: 0.4, ry: 20, glow: 2.6 });
    }
    g.add(ctx.mesh(k, {}, { glow: 2.2 }));
    // water pouring over the edge into nothing
    const falls = s.main ? [0.4, -0.95, 2.4] : i < 4 ? [0.3 + i] : [];
    for (const a of falls) {
      const dx = Math.sin(a);
      const dz = Math.cos(a);
      const e = s.r * 0.9;
      const f = ctx.fall(
        [[dx * e * 0.6, 0.45, dz * e * 0.6], [dx * e * 1.05, 0.2, dz * e * 1.05], [dx * (e + 0.7), -1.6, dz * (e + 0.7)], [dx * (e + 0.95), -s.y * 0.45, dz * (e + 0.95)], [dx * (e + 1.1), -s.y * 0.72, dz * (e + 1.1)]],
        { w: s.main ? 1.4 : 0.75, glow: 0.9, alpha: 0.95 },
      );
      g.add(f);
      if (ctx.near) g.add(ctx.plume({ x: dx * (e + 1.1), y: -s.y * 0.74, z: dz * (e + 1.1), color: '#dceefa', n: 9, size: [0.5, 1.8], height: 1, alpha: 0.28 }));
    }
    if (ctx.near) ctx.tick((t) => (g.position.y = s.y + Math.sin(t * 0.35 + i * 2.1) * 0.22));
  });

  ctx.glow({ x: 9.1, y: 19.5, z: -12, color: '#8fe0ff', size: 6, power: 0.5, pulse: 0.15 });
  ctx.beam({ x: 9.1, z: -12, y: 18.6 - ctx.h(9.1, -12), color: '#a9ecff', height: 16, r: 0.34, power: 0.7 });

  // loose rocks orbiting between the islands
  const k = ctx.kit('#6f5d50');
  k.rock(0.45, { seed: 4 }).spire(0.25, 0.6, 5, { rx: 180, y: 0.1, c: '#4a3d42' });
  const g = new Group();
  g.position.set(9, 17, -12);
  ctx.put(g, true);
  const rnd = mulberry(99);
  g.add(ctx.instances(k, Array.from({ length: ctx.near ? 46 : 12 }, () => {
    const a = rnd() * 6.28;
    const d = 8 + rnd() * 8;
    return { x: Math.cos(a) * d, z: Math.sin(a) * d * 0.8, y: -5 + rnd() * 10, ry: rnd() * 360, s: 0.25 + rnd() * rnd() * 1.1 };
  }), {}, true));
  if (ctx.near) ctx.tick((t) => (g.rotation.y = t * 0.025));
}
