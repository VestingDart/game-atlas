import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';
import { CRUST, LEVEL, REALMS, outline, radius, type Realm } from './shape';

export type P3 = [number, number, number];

const BARK = ['#3c4650', '#2f3944', '#4a5258', '#354048'];
const VEIN = '#5ff2d4';

/** Catmull-Rom through the points. */
function curve(p: readonly P3[], per: number): P3[] {
  const out: P3[] = [];
  const at = (i: number) => p[Math.min(p.length - 1, Math.max(0, i))]!;
  for (let i = 0; i < p.length - 1; i++)
    for (let j = 0; j < per; j++) {
      const t = j / per;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const f = (q: 0 | 1 | 2) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      out.push([f(0), f(1), f(2)]);
    }
  out.push(at(p.length - 1));
  return out;
}

/** A limb of the tree: a few strands twisted around one another, with a vein of light between them. */
function limb(k: Kit, path: readonly P3[], r0: number, r1: number, o: { near: boolean; strands?: number; twist?: number; vein?: number; phase?: number }): P3[] {
  const line = curve(path, o.near ? 10 : 4);
  const n = o.strands ?? 3;
  const twist = o.twist ?? 2.4;
  const at = (s: number, off: number, rad: number): P3[] =>
    line.map((p, i) => {
      const t = i / (line.length - 1);
      const r = r0 + (r1 - r0) * t;
      const a = (s / n) * Math.PI * 2 + t * twist * Math.PI + (o.phase ?? 0) + off;
      const wob = Math.sin(t * 23 + s * 2.1) * r * 0.1;
      return [p[0] + Math.cos(a) * (r * rad + wob), p[1] + Math.sin(a) * r * rad * 0.45, p[2] + Math.sin(a) * (r * rad + wob)];
    });
  for (let s = 0; s < n; s++) k.tube(at(s, 0, 0.55), (t) => (r0 + (r1 - r0) * t) * 0.68, { n: o.near ? 8 : 5, c: BARK[(s + Math.round(r0)) % BARK.length], ao: 0 });
  const vein = o.vein ?? 1;
  if (vein > 0 && o.near)
    for (let s = 0; s < n; s++) {
      if (s % 2 && n > 3) continue;
      // lies on the bark, in the groove between two strands
      k.tube(at(s, Math.PI / n, 1.04), (t) => (0.03 + (r0 + (r1 - r0) * t) * 0.055) * vein, { n: 4, c: VEIN, glow: 0.75, ao: 0 });
    }
  return line;
}

/** Jagged rock below a realm, so that it reads as torn out of the earth. */
export function underside(k: Kit, p: Realm, near: boolean): void {
  const n = near ? 56 : 24;
  const depth = [0, 0.1, 0.24, 0.42, 0.66, 1];
  const width = [1.0, 0.95, 0.76, 0.54, 0.3, 0.02];
  const noise = (i: number, j: number) => {
    const v = Math.sin(i * 12.9898 + j * 78.233 + p.seed * 3.1) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  const shade = [p.rock, '#232a33', p.rock, '#1a2029', '#141920'];
  const rings: P3[][] = depth.map((d, j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const r = radius(p, a) * width[j]! * (1 + (j ? noise(i, j) * 0.34 : -0.015));
      const y = CRUST + 0.3 - d * p.deep * (1 + noise(j, i + 7) * (j ? 0.55 : 0));
      return [p.cx + Math.sin(a) * r, j ? y : CRUST + 0.3, p.cz + Math.cos(a) * r * p.flat];
    }),
  );
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const q = (i + 1) % n;
      const a = rings[j]![i]!;
      const b = rings[j]![q]!;
      const c = rings[j + 1]![q]!;
      const d = rings[j + 1]![i]!;
      k.tris([a, c, b], { c: shade[(j + (i % 3 === 0 ? 1 : 0)) % shade.length], ao: 0 });
      k.tris([a, d, c], { c: shade[(j + (i % 4 === 0 ? 2 : 0)) % shade.length], ao: 0 });
    }
  const rim = outline(p, near ? 34 : 12);
  rim.forEach(([x, z], i) => {
    const s = p.r * (0.07 + Math.abs(noise(i, 3)) * 0.14);
    const ix = p.cx + (x - p.cx) * 0.88;
    const iz = p.cz + (z - p.cz) * 0.88;
    k.rock(s, { x: ix, z: iz, y: CRUST - s * 1.25, c: i % 3 ? p.rock : '#252d37', squash: 1.5, rough: 0.8, seed: i + p.seed });
    if (i % 2 === 0) k.cone(s * 0.6, s * (2 + Math.abs(noise(i, 9)) * 5), { x: p.cx + (x - p.cx) * 0.7, z: p.cz + (z - p.cz) * 0.7, y: CRUST - s * 1.5, rx: 180, n: 5, c: '#202833' });
  });
}

/** Where the underside of a realm ends, in world units. */
const keel = (p: Realm): P3 => [p.x + p.cx * p.s, p.y + (CRUST - LEVEL - p.deep * 0.5) * p.s, p.z + p.cz * p.s];

/** Yggdrasil: trunk, roots, a limb to every realm, a crown of light. */
export function worldTree(ctx: WorldCtx): void {
  const near = ctx.near;
  const rnd = ctx.rnd;
  const wood = ctx.kit(BARK[0]);
  const opt = { near };

  // trunk behind Midgard
  const trunk: P3[] = [[0, -5, -14], [0.5, 6, -15.5], [-0.8, 15, -14], [0.6, 23, -15.5], [0, 31, -15]];
  limb(wood, trunk, 5.6, 2.6, { ...opt, strands: 6, twist: 1.7, vein: 1.1 });
  // second, thinner winding that runs the other way
  limb(wood, [[3, -5, -12], [-4, 7, -12.5], [3.5, 17, -16], [-2, 27, -13], [1, 34, -15]], 2.4, 0.9, { ...opt, strands: 3, twist: -2.6, vein: 0.8 });

  // roots down into the clouds
  const roots: P3[][] = [
    [[-1, 9, -15], [-9, 3, -11], [-17, 1.5, -2], [-24, -2.5, 8]],
    [[1, 9, -15], [10, 3, -10], [18, 2, -1], [26, -2.5, 8]],
    [[-1, 8, -15], [-6, 2, -20], [-18, 0.5, -26], [-30, -3, -24]],
    [[1, 8, -15], [8, 2, -22], [20, 1, -24], [34, -3, -18]],
    [[-2, 5, -12], [-7, 1, -4], [-12, 0.5, 4], [-13, -3, 16]],
    [[2, 5, -12], [8, 0.5, -2], [9, 0.8, 10], [15, -3, 24]],
    [[0, 6, -12], [0, 1.5, -5], [-2, -3, 4]],
  ];
  roots.forEach((r, i) => limb(wood, r, 2.5, 0.3, { ...opt, strands: 3, twist: 1.5, vein: i % 2 ? 0.7 : 1, phase: i }));

  // one limb out to every realm, ending in fingers that cradle it
  const starts: Record<string, P3[]> = {
    asgard: [[0, 29, -15], [1.5, 33, -15]],
    alfheim: [[-1, 22, -15], [-10, 27, -12], [-21, 23.5, -8]],
    vanaheim: [[1, 22, -15], [10, 26, -13], [21, 22.5, -8]],
    jotunheim: [[-2, 13, -14], [-13, 16, -10], [-25, 10, -2]],
    svartalfheim: [[2, 13, -14], [13, 16, -10], [25, 10, -1]],
    niflheim: [[-2, 6, -13], [-13, 8, -4], [-22, 2, 8]],
    helheim: [[2, 6, -13], [13, 8, -3], [21, 2, 9]],
    muspelheim: [[-2, 8, -16], [-16, 7, -20], [-34, 1, -17]],
  };
  const tips: P3[] = [];
  for (const [name, path] of Object.entries(starts)) {
    const p = REALMS[name]!;
    const end = keel(p);
    limb(wood, [...path, end], name === 'asgard' ? 2.8 : 2.1, 0.75, { ...opt, strands: 3, twist: 1.8, phase: p.seed });
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + p.seed;
      const R = p.r * p.s;
      const mid: P3 = [end[0] + Math.sin(a) * R * 0.62, end[1] + 0.4, end[2] + Math.cos(a) * R * 0.55];
      const tip: P3 = [p.x + p.cx * p.s + Math.sin(a) * R * 1.1, p.y - 0.7, p.z + p.cz * p.s + Math.cos(a) * R * 0.95];
      limb(wood, [end, mid, tip], 0.55, 0.08, { ...opt, strands: 2, vein: 0.6, phase: f });
      tips.push(tip);
    }
  }

  // crown: wide boughs above and between the realms
  const boughs: P3[][] = [
    [[0, 30, -15], [-8, 38, -17], [-19, 41, -15], [-28, 39, -11]],
    [[0, 30, -15], [9, 39, -18], [20, 42, -16], [29, 39, -12]],
    [[0, 31, -15], [-5, 42, -20], [-13, 49, -22], [-22, 50, -20]],
    [[0, 31, -15], [5, 43, -22], [12, 49, -24], [21, 49, -21]],
    [[0, 31, -15], [-1, 40, -24], [1, 50, -26]],
    [[-1, 24, -16], [-14, 33, -22], [-30, 37, -20], [-41, 33, -14]],
    [[1, 24, -16], [15, 34, -23], [31, 37, -20], [42, 32, -12]],
    [[-1, 17, -17], [-16, 22, -22], [-32, 25, -18], [-44, 22, -10]],
    [[1, 17, -17], [17, 21, -23], [34, 24, -19], [45, 23, -9]],
  ];
  boughs.forEach((b, i) => {
    const line = limb(wood, b, i < 4 ? 1.7 : 1.3, 0.12, { ...opt, strands: 3, twist: 1.6, vein: 0.8, phase: i * 2 });
    for (let q = 2; q <= 5; q++) {
      const at = line[Math.floor((line.length - 1) * (q / 5.4))]!;
      const side = q % 2 ? 1 : -1;
      const end: P3 = [at[0] + side * (3 + rnd() * 3), at[1] + 2 + rnd() * 4, at[2] + (rnd() - 0.5) * 7];
      limb(wood, [at, [(at[0] + end[0]) / 2, (at[1] + end[1]) / 2 + 1.2, (at[2] + end[2]) / 2], end], 0.4, 0.06, { ...opt, strands: 2, vein: 0.5 });
      tips.push(end);
    }
    tips.push(line[line.length - 1]!);
  });
  ctx.mesh(wood, {}, { glow: 1.5, paint: 1 });

  // leaves of light: little blades gathered around the twig ends
  const leaf = ctx.kit('#ffffff');
  const blade = (a: number, tilt: number, x: number, y: number, z: number) =>
    leaf.at({ x, y, z, ry: a, rx: tilt }, () => {
      const pts: P3[] = [[0, 0, -0.5], [0.26, 0, 0], [0, 0, 0.5], [-0.26, 0, 0]];
      leaf.tris([pts[0]!, pts[2]!, pts[1]!, pts[0]!, pts[3]!, pts[2]!, pts[0]!, pts[1]!, pts[2]!, pts[0]!, pts[2]!, pts[3]!], { glow: 1, ao: 0 });
    });
  for (let i = 0; i < 9; i++) blade(i * 137, (i % 5) * 28 - 56, Math.sin(i * 2.4) * (0.3 + (i % 3) * 0.35), ((i % 4) - 1.5) * 0.3, Math.cos(i * 2.4) * (0.3 + (i % 3) * 0.35));
  const cols = ['#2fbfae', '#48e0c4', '#7ff5d8', '#2a93b8', '#1f7f8c', '#b8ffe8'];
  const clumps: { x: number; y: number; z: number; ry: number; s: number; c: string }[] = [];
  const per = near ? 42 : 6;
  for (const t of tips) {
    const big = t[1] > 30 || Math.abs(t[0]) > 38;
    const R = big ? 4.2 : 1.7;
    const count = Math.round(per * (big ? 1 : 0.4));
    for (let i = 0; i < count; i++) {
      const a = rnd() * 6.283;
      const d = Math.sqrt(rnd()) * R;
      clumps.push({ x: t[0] + Math.sin(a) * d, y: t[1] + (rnd() - 0.35) * R * 0.75 - (d / R) * 0.6, z: t[2] + Math.cos(a) * d * 0.8, ry: rnd() * 360, s: (big ? 0.85 : 0.65) * (0.6 + rnd() * 0.8) * (near ? 1 : 2.4), c: cols[Math.floor(rnd() * cols.length)]! });
    }
  }
  ctx.instances(leaf, clumps, { glow: 0.55, sway: 0.25, thin: 0.9, paint: 0.4 }, true);
  tips.forEach((t, i) => {
    if (i % 4 === 0 && (t[1] > 30 || Math.abs(t[0]) > 38)) ctx.glow({ x: t[0], y: t[1], z: t[2], color: i % 8 ? '#2fd8c0' : '#4aa8ff', size: 5.5, power: 0.16, pulse: 0.25 });
  });

  // sap rising: sparks that climb the trunk
  for (const [x, y, z, h] of [[-4, 1, -8, 14], [4, 10, -9, 15], [-2, 21, -10, 14], [0, 33, -14, 12]] as const)
    ctx.plume({ x, y, z, color: '#4fe8d0', hot: '#d8fff4', n: near ? 34 : 8, size: [0.28, 0.08], height: h / 2, spread: 3.4, life: 9, alpha: 0.9, add: true, glow: 2.2, drift: [0.6, 0.4] });
  ctx.glow({ x: 0, y: 20, z: -13, color: '#1f9f96', size: 13, power: 0.2 });
}
