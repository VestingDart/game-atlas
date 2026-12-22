import { Group } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];

const BACK = '#315f50';
const FLANK = '#508366';
const BELLY = '#dcc888';
const FIN = '#1d3a34';
const BONE = '#cfc4a4';
const HORN = '#8d8062';
const MOUTH = '#3c1f24';

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Catmull-Rom through the points, `per` samples between two of them. */
function smoothLine(p: readonly P3[], per: number): P3[] {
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

/** One stretch of body: scaled tube with a pale belly and a ragged crest along the back. */
export function coil(k: Kit, path: readonly P3[], radius: (t: number) => number, o: { sides?: number; per?: number; crest?: boolean } = {}): P3[] {
  const n = o.sides ?? 16;
  const line = smoothLine(path, o.per ?? 12);
  const rings: { p: P3[]; n: P3[]; c: P3; up: P3; fwd: P3; r: number }[] = [];
  let up: P3 = [0, 1, 0];
  line.forEach((c, i) => {
    const fwd = unit(sub(line[Math.min(line.length - 1, i + 1)]!, line[Math.max(0, i - 1)]!));
    // keep the back pointing up (or towards the camera side where the body stands upright)
    let u: P3 = Math.abs(fwd[1]) > 0.93 ? up : [0, 1, 0.001];
    u = unit(add(u, fwd, -(u[0] * fwd[0] + u[1] * fwd[1] + u[2] * fwd[2])));
    up = unit(add(add(up, u, 0.7), fwd, -(up[0] * fwd[0] + up[1] * fwd[1] + up[2] * fwd[2])));
    const side = cross(fwd, up);
    const r = radius(i / (line.length - 1));
    const p: P3[] = [];
    const nn: P3[] = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2;
      const d: P3 = add([up[0] * Math.cos(a), up[1] * Math.cos(a), up[2] * Math.cos(a)], side, Math.sin(a));
      nn.push(d);
      // every other ring stands proud: reads as rows of scales
      p.push(add(c, d, r * (1 + ((i + j) % 2 ? 0.035 : -0.02))));
    }
    rings.push({ p, n: nn, c, up, fwd, r });
  });
  const buckets = new Map<string, { p: P3[]; n: P3[] }>();
  const put = (c: string, pts: P3[], ns: P3[]) => {
    let b = buckets.get(c);
    if (!b) buckets.set(c, (b = { p: [], n: [] }));
    b.p.push(...pts);
    b.n.push(...ns);
  };
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const q = (j + 1) % n;
      const a = rings[i]!;
      const b = rings[i + 1]!;
      const h = Math.cos(((j + 0.5) / n) * Math.PI * 2);
      const c = h > 0.55 ? BACK : h < -0.55 ? BELLY : FLANK;
      // broad dark saddles across the back, belly plates below
      const at = (i * 12) / (o.per ?? 12);
      const saddle = (at + Math.abs(h) * 3) % 11 < 3.6;
      const dark = h < -0.55 ? (at % 2 < 1 ? '#8f7442' : BELLY) : saddle && h > -0.2 ? (h > 0.55 ? '#1e3f37' : '#2f584a') : (i + j) % 2 && h < 0.55 ? '#578a6b' : c;
      put(dark, [a.p[j]!, b.p[q]!, b.p[j]!, a.p[j]!, a.p[q]!, b.p[q]!], [a.n[j]!, b.n[q]!, b.n[j]!, a.n[j]!, a.n[q]!, b.n[q]!]);
    }
  for (const [c, b] of buckets) k.tris(b.p, { c, ao: 0, glow: c === BELLY || c === '#8f7442' ? 0.09 : 0 }, b.n);
  if (o.crest !== false)
    for (let i = 2; i < rings.length - 3; i += 3) {
      const a = rings[i]!;
      const b = rings[i + 3]!;
      const big = i % 2 ? 1 : 0.7;
      const base0 = add(a.c, a.up, a.r * 0.9);
      const base1 = add(b.c, b.up, b.r * 0.9);
      const tip = add(add(a.c, a.up, a.r * (1 + 0.75 * big)), a.fwd, -a.r * 0.2);
      const s = cross(a.fwd, a.up);
      const l = add(base0, s, a.r * 0.14);
      const r = add(base0, s, -a.r * 0.14);
      k.tris([l, base1, tip, base1, r, tip, r, l, tip], { c: FIN, ao: 0 });
    }
  return line;
}

/** A lofted shape along +z: sections [z, half width, top, bottom]. */
function loft(k: Kit, sec: readonly (readonly [number, number, number, number])[], top: string, low: string, n = 14): void {
  const ring = ([z, w, hi, lo]: readonly [number, number, number, number]): P3[] =>
    Array.from({ length: n }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [Math.sign(s) * Math.abs(s) ** 0.75 * w, (hi + lo) / 2 + Math.sign(c) * Math.abs(c) ** 0.8 * ((hi - lo) / 2), z];
    });
  const rs = sec.map(ring);
  const A: P3[] = [];
  const B: P3[] = [];
  for (let i = 0; i < rs.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const q = (j + 1) % n;
      const t = Math.cos(((j + 0.5) / n) * Math.PI * 2) > -0.35 ? A : B;
      t.push(rs[i]![j]!, rs[i + 1]![q]!, rs[i]![q]!, rs[i]![j]!, rs[i + 1]![j]!, rs[i + 1]![q]!);
    }
  for (const [end, flip] of [[rs[0]!, false], [rs[rs.length - 1]!, true]] as const)
    for (let j = 1; j < n - 1; j++) A.push(end[0]!, end[flip ? j + 1 : j]!, end[flip ? j : j + 1]!);
  k.tris(A, { c: top, ao: 0 });
  k.tris(B, { c: low, ao: 0 });
}

/** Horned head, nose towards +z, neck joint at the origin, about 8 units long. */
function head(k: Kit, ice: Kit, near: boolean): void {
  // skull and upper jaw
  loft(k, [[-0.8, 1.5, 1.4, -1.0], [0.6, 2.2, 1.95, -0.75], [2.0, 2.15, 1.9, -0.45], [3.0, 1.55, 1.25, -0.35], [4.6, 1.2, 0.95, -0.35], [5.8, 1.25, 0.95, -0.4], [6.7, 0.85, 0.55, -0.35], [7.0, 0.35, 0.2, -0.2]], BACK, FLANK);
  // lower jaw, hanging a little open
  k.at({ y: -0.85, z: 0.8, rx: 15 }, () => loft(k, [[-0.6, 1.55, 0.2, -1.2], [1.0, 1.65, 0.1, -1.25], [2.8, 1.15, 0.05, -0.9], [4.6, 0.85, 0.1, -0.65], [5.7, 0.4, 0.15, -0.3]], MOUTH, FLANK));
  // forehead ridge, brows, nose
  loft(k, [[-0.2, 0.5, 2.35, 1.4], [1.6, 0.7, 2.55, 1.3], [3.2, 0.35, 1.6, 0.9], [5.4, 0.5, 1.3, 0.6], [6.4, 0.25, 0.85, 0.4]], FIN, BACK, 8);
  for (const s of [1, -1]) {
    k.tube([[s * 0.7, 1.85, 3.1], [s * 1.75, 1.75, 2.2], [s * 2.15, 1.7, 0.8], [s * 2.4, 2.3, -0.6]], (t) => 0.34 - 0.2 * t, { c: FLANK, n: 7 });
    // eyes under the brow
    k.ball(0.42, { c: '#ffc23a', x: s * 1.72, y: 0.75, z: 2.3, n: 10, glow: 1.3, ao: 0 });
    k.box(0.16, 0.66, 0.2, { c: '#2a1204', x: s * 2.1, y: 0.83, z: 2.4, ao: 0 });
    k.ball(0.2, { c: '#071013', x: s * 0.6, y: 0.75, z: 6.4, n: 8 });
    // horns
    k.tube([[s * 1.2, 1.55, 0.4], [s * 2.3, 2.7, -0.9], [s * 2.7, 3.2, -2.8], [s * 2.3, 3.9, -4.6]], (t) => 0.55 * (1 - t) + 0.04, { c: HORN, n: 8 });
    k.tube([[s * 1.7, 0.5, 0.2], [s * 2.9, 0.8, -0.9], [s * 3.3, 1.5, -2.4]], (t) => 0.34 * (1 - t) + 0.03, { c: HORN, n: 6 });
    k.tube([[s * 1.55, -0.4, 0.5], [s * 2.7, -0.7, -0.5], [s * 3.2, -0.3, -1.8]], (t) => 0.22 * (1 - t) + 0.02, { c: HORN, n: 5 });
    // frill at the back of the jaw
    for (let i = 0; i < 4; i++) {
      const y = 0.9 - i * 0.55;
      k.tris([[s * 1.6, y + 0.35, 0.2], [s * 1.6, y - 0.3, 0.2], [s * (3.2 - i * 0.15), y + 0.15, -1.6], [s * 1.6, y - 0.3, 0.2], [s * 1.6, y + 0.35, 0.2], [s * (3.2 - i * 0.15), y + 0.15, -1.6]], { c: i % 2 ? FIN : '#21494a', ao: 0 });
    }
    // teeth
    for (let i = 0; i < 9; i++) {
      const z = 2.3 + i * 0.5;
      const w = z < 3 ? 1.45 : z < 6 ? 1.08 : 0.7;
      const big = i === 7 || i === 2;
      k.cone(big ? 0.17 : 0.1, big ? 1.0 : 0.42, { c: BONE, x: s * w, y: -0.3, z, rx: 180, n: 5, ao: 0 });
      if (i < 7) k.cone(0.09, i === 5 ? 0.7 : 0.35, { c: BONE, x: s * (w - 0.2), y: -0.9 - (z - 0.8) * 0.27, z, n: 5, ao: 0 });
    }
  }
  // crest over the skull
  for (let i = 0; i < 6; i++) k.tube([[0, 2.2 - i * 0.05, 1.8 - i * 0.55], [0, 3.3 - i * 0.12, 1.0 - i * 0.65]], (t) => 0.2 * (1 - t) + 0.01, { c: i % 2 ? HORN : FIN, n: 4 });
  // beard: icicles and hanging weed under the chin
  const r = (i: number) => (Math.sin(i * 91.7) * 4375.5) % 1;
  for (let i = 0; i < (near ? 30 : 12); i++) {
    const z = 0.6 + (i % 10) * 0.46 + Math.abs(r(i)) * 0.3;
    const s = i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : -1;
    const x = s * (1.0 - z * 0.1);
    const y = -1.95 - (z - 1) * 0.24;
    ice.cone(0.14 + Math.abs(r(i + 3)) * 0.12, 0.8 + Math.abs(r(i + 7)) * 1.5, { c: '#a9d6dc', tip: '#eefcff', x, y: y + 0.25, z, rx: 180, n: 5, ao: 0 });
    if (i % 2 === 0) k.tube([[x * 1.1, y + 0.4, z], [x * 1.3, y - 0.9, z - 0.4], [x * 1.25, y - 2.0 - Math.abs(r(i)), z - 0.9]], (t) => 0.1 * (1 - t) + 0.015, { c: i % 4 ? '#3c5138' : '#55603a', n: 4 });
  }
  if (near)
    for (const s of [1, -1]) k.tube([[s * 0.9, 0.1, 6.5], [s * 2.0, -0.6, 6.0], [s * 2.5, -2.2, 4.8], [s * 2.3, -3.6, 4.4]], (t) => 0.13 * (1 - t) + 0.015, { c: BELLY, n: 5 });
}

/** Jörmungandr: loops in the lake, two coils around the shore crags and the head beside Tyr's temple. */
export function serpent(ctx: WorldCtx): void {
  const near = ctx.near;
  const sides = near ? 18 : 9;
  const per = near ? 14 : 5;
  const mat = { gloss: 0.3, paint: 0.9 };
  const onLand = (pts: readonly (readonly [number, number, number])[]): P3[] => pts.map(([x, z, lift]) => [x, Math.max(ctx.h(x, z), 2) + lift, z]);

  const stretch = (path: P3[], r: (t: number) => number, phase: number, bob = 0.18) => {
    const k = ctx.kit(BACK);
    coil(k, path, r, { sides, per });
    const m = ctx.mesh(k, {}, mat);
    if (bob) ctx.tick((t) => (m.position.y = Math.sin(t * 0.35 + phase) * bob));
  };
  const thick = (a: number, mid: number, b: number) => (t: number) => (t < 0.5 ? a + (mid - a) * Math.sin(t * Math.PI) : b + (mid - b) * Math.sin(t * Math.PI));

  // around the western and the eastern crag
  stretch(onLand([[-15, 2, -3], [-20, -1, 0.9], [-25, -3, 1.4], [-30.5, -7, 1.2], [-31, -13, 1.4], [-26, -16.5, 1.3], [-21, -15, 0.8], [-15, -12, -3]]), thick(1.7, 2.5, 1.9), 0, 0);
  stretch(onLand([[17, 14, -3], [22, 9, 1], [27, 7, 1.3], [32, 3, 1.3], [31.5, -4, 1.4], [26, -6.5, 1.4], [20, -9, 0.6], [14, -13, -3]]), thick(1.6, 2.4, 1.9), 1, 0);
  // loops breaking the surface
  stretch([[-20, -1.6, 6], [-17.5, 3.6, 9], [-13.5, 7.6, 12], [-9.5, 4.6, 14.5], [-8, -1.6, 16]], thick(1.7, 2.2, 1.6), 2);
  stretch([[5, -1.6, 19], [7.5, 4.0, 17], [11.5, 6.4, 14], [15, 4.0, 10.5], [16.5, -1.6, 7]], thick(1.5, 2.0, 1.5), 3.5);
  stretch([[-16, -1.5, -8], [-12, 6, -13], [-6, 9.6, -15], [0, 6, -14], [3, -1.8, -12]], thick(2.2, 2.7, 2.1), 5);
  // tail tip
  stretch([[-4, -0.8, 17], [-2, 1.9, 15.5], [0.2, 3.4, 14.8], [1.6, 4.9, 15.6]], (t) => 1.2 - t * 1.1, 4, 0.3);

  // neck and head, turning very slowly around the point where it leaves the water
  const base: P3 = [13.5, 0, -7];
  const rig = new Group();
  rig.position.set(...base);
  const neck = ctx.kit(BACK);
  const local = (p: P3): P3 => sub(p, base);
  coil(neck, ([[16, -3, -9], [14, 3, -8.5], [15, 9, -8], [14.4, 13.6, -6.2], [11.4, 15.6, -4.2], [9, 15.2, -2.6]] as P3[]).map(local), (t) => 3.5 - 1.3 * t + 0.4 * Math.sin(t * 3.14), { sides, per });
  const skull = ctx.kit(BACK);
  const ice = ctx.kit('#bfe4e8');
  const at = local([9.2, 15.1, -2.8]);
  skull.at({ x: at[0], y: at[1], z: at[2], ry: -52, rx: 12, s: 1.6 }, () => ice.at({ x: at[0], y: at[1], z: at[2], ry: -52, rx: 12, s: 1.6 }, () => head(skull, ice, near)));
  const parts = [ctx.mesh(neck, {}, mat), ctx.mesh(skull, {}, { gloss: 0.3, glow: 2.6 }), ctx.mesh(ice, {}, { gloss: 0.8, glow: 1 })];
  for (const m of parts) rig.add(m);
  ctx.put(rig, true);
  ctx.tick((t) => {
    rig.rotation.y = Math.sin(t * 0.11) * 0.075;
    rig.rotation.x = Math.sin(t * 0.17 + 1) * 0.018;
    rig.position.y = Math.sin(t * 0.23) * 0.25;
  });

  if (near)
    for (const [x, z, s] of [[-20, 6, 1.1], [-8, 16, 1], [5, 18, 0.9], [16, 7, 0.9], [-16, -8, 1.2], [3, -12, 1.2], [13.5, -7.5, 1.8], [-4, 17, 0.7], [-15, 2, 1], [17, 14, 1], [-15, -12, 1], [14, -13, 1]] as const)
      ctx.plume({ x, z, y: 2.1, color: '#e4f0ec', n: 14, size: [s * 0.9, s * 2.4], height: s * 1.1, spread: s * 1.1, life: 3.2, alpha: 0.26, drift: [0.5, 0.2] });
}
