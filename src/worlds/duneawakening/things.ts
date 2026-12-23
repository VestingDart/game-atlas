import { Group } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];
const D = Math.PI / 180;

export const STONE = '#b98a5e';
export const STONE_DARK = '#6d4634';
export const METAL = '#6f6a66';
export const TEAL = '#2f6a72';
export const COPPER = '#a9582e';
export const BONE = '#e3d3ac';
export const LAMP = '#ffc46a';

// ------------------------------------------------------------------ the worm

const HIDE = '#a87850';
const HIDE_DARK = '#5e3d2c';
const FLESH = '#4e1c16';

/** Smooth line through a few points, `n` samples. */
function curve(ctl: readonly P3[], n: number): P3[] {
  const out: P3[] = [];
  for (let j = 0; j < n; j++) {
    const u = (j / (n - 1)) * (ctl.length - 1);
    const i = Math.min(ctl.length - 2, Math.floor(u));
    const t = u - i;
    const [p0, p1, p2, p3] = [ctl[Math.max(0, i - 1)]!, ctl[i]!, ctl[i + 1]!, ctl[Math.min(ctl.length - 1, i + 2)]!];
    const f = (q: 0 | 1 | 2) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t * t * t);
    out.push([f(0), f(1), f(2)]);
  }
  return out;
}

/** Ringed body along a line that stays in the y/z plane. Every plate swells towards its front edge. */
function body(k: Kit, line: P3[], r: (t: number) => number, plates: number, near: boolean): void {
  const step = (t: number) => r(t) * (0.9 + 0.14 * ((t * plates) % 1) ** 0.7);
  k.tube(line, step, { n: near ? 28 : 12, c: HIDE });
  const frame = (t: number) => {
    const i = Math.min(line.length - 2, Math.max(1, Math.round(t * (line.length - 1))));
    const [p, q] = [line[i - 1]!, line[i + 1]!];
    const l = Math.hypot(q[1] - p[1], q[2] - p[2]) || 1;
    return { o: line[i]!, ty: (q[1] - p[1]) / l, tz: (q[2] - p[2]) / l };
  };
  const at = (f: ReturnType<typeof frame>, deg: number, R: number, fwd = 0): P3 => {
    const a = deg * D;
    // up vector of the section: tangent turned by 90 degrees inside the plane
    return [f.o[0] + Math.sin(a) * R, f.o[1] + Math.cos(a) * R * f.tz + fwd * f.ty, f.o[2] - Math.cos(a) * R * f.ty + fwd * f.tz];
  };
  for (let j = 1; j < plates; j++) {
    const t = j / plates;
    const f = frame(t);
    const R = r(t);
    k.tube(Array.from({ length: near ? 29 : 13 }, (_, i) => at(f, (i / (near ? 28 : 12)) * 360, R * 0.99)), R * 0.055, { n: near ? 5 : 3, c: HIDE_DARK });
    if (!near) continue;
    const len = (r(t) * 7.2) / plates + 0.35;
    for (let i = -4; i <= 4; i++) {
      const c = i * 19 + (j % 2) * 9.5;
      const [l, m, n, tip] = [at(f, c - 8, R * 0.95), at(f, c, R * 1.03, len * 0.35), at(f, c + 8, R * 0.95), at(f, c, R * (1.12 + 0.05 * ((i + j) & 1)), -len)];
      k.tris([l, m, tip, m, n, tip, l, tip, n], { c: (i + j) % 3 ? '#8f6242' : '#c0905e', ao: 0 });
    }
  }
}

/**
 * The worm breaks through the sand, a second coil shows behind it. Own design: plated rings and a mouth that opens
 * in three lobes around a throat full of teeth. Faces +z, `x`/`z` is the ground below its head.
 */
export function worm(ctx: WorldCtx, x: number, z: number, ry: number): void {
  const near = ctx.near;
  const g = ctx.h(x + 9 * Math.sin(-ry * D), z - 9 * Math.cos(ry * D));
  const k = ctx.kit(HIDE);
  const line = curve([[0, -7, -9.4], [0, -1, -9.4], [0, 5.6, -8.4], [0, 11, -5], [0, 14, 0], [0, 14.8, 5], [0, 14.4, 9]], near ? 118 : 30);
  body(k, line, (t) => 2.45 + 0.75 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.72), near ? 24 : 12, near);
  // mouth
  const e = line[line.length - 1]!;
  const e0 = line[line.length - 3]!;
  k.at({ x: e[0], y: e[1], z: e[2], rx: -Math.atan2(e[1] - e0[1], e[2] - e0[2]) / D }, (q) => {
    const R = 3.0;
    q.lathe([[R, 0.1], [R * 0.8, -1.6], [R * 0.5, -3.2], [0.4, -4.6]], { rx: 90, n: near ? 24 : 12, c: FLESH, open: true, ao: 0 });
    q.ball(0.9, { z: -4.2, y: -0.9, c: '#ff7a2c', glow: 0.8, n: 8, ao: 0 });
    for (let ring = 0; ring < (near ? 4 : 1); ring++) {
      const n = 30 - ring * 6;
      const r = R * (0.95 - ring * 0.16);
      for (let i = 0; i < n; i++) {
        const a = ((i + (ring % 2) * 0.5) / n) * Math.PI * 2;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const zz = -0.1 - ring * 0.95;
        const l = 1.15 - ring * 0.12;
        q.tube([[c * r, d * r, zz], [c * (r - l * 0.55), d * (r - l * 0.55), zz + l * 0.3], [c * (r - l * 0.8), d * (r - l * 0.8), zz + l * 0.85]], (t) => 0.13 * (1 - t) + 0.012, { n: 4, c: '#efe0ba' });
      }
    }
    for (let lobe = 0; lobe < 3; lobe++) {
      const mid = lobe * 120 + 90;
      const pt = (u: number, v: number, off: number): P3 => {
        const a = (mid + u * 58 * (1 - 0.96 * v ** 1.5)) * D;
        const bow = (1 - u * u) * Math.sin(v * Math.PI) * 0.35;
        const r = R + 0.1 + Math.sin(v * 1.5) * 1.5 + bow + off * Math.cos(v * 0.7);
        return [Math.cos(a) * r, Math.sin(a) * r, 0.05 + v * 5.6 - v * v * 1.1 - off * Math.sin(v * 0.7)];
      };
      const [nu, nv] = near ? [8, 8] : [2, 2];
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          const [u0, u1, v0, v1] = [(i / nu) * 2 - 1, ((i + 1) / nu) * 2 - 1, j / nv, (j + 1) / nv];
          const [a1, b1, c1, d1] = [pt(u0, v0, 0.45 * (1 - v0 * 0.7)), pt(u1, v0, 0.45 * (1 - v0 * 0.7)), pt(u1, v1, 0.45 * (1 - v1 * 0.7)), pt(u0, v1, 0.45 * (1 - v1 * 0.7))];
          q.tris([a1, b1, c1, a1, c1, d1], { c: j % 2 ? HIDE : '#7d5236', ao: 0 });
          const [a2, b2, c2, d2] = [pt(u0, v0, 0), pt(u1, v0, 0), pt(u1, v1, 0), pt(u0, v1, 0)];
          q.tris([a2, c2, b2, a2, d2, c2], { c: j > 5 ? '#6a3324' : '#48201a', ao: 0 });
          if (near && j > 0 && j < 7 && i > 0 && (i + j) % 2) {
            const p = pt(u0 * 0.9, v0, 0);
            const m = pt(u0 * 0.9, v0 * 0.86, -0.75 + v0 * 0.25);
            q.tube([p, m], (t) => 0.1 * (1 - t) + 0.01, { n: 4, c: '#efe0ba' });
          }
        }
    }
  });
  const m = ctx.mesh(k, { x, z, y: g, ry }, { gloss: 0.08, glow: 2.2 });
  // the coil behind
  const c = ctx.kit(HIDE);
  body(c, curve([[0, -5, -15], [0, 0.4, -17], [0, 2.6, -20.5], [0, 0.6, -24], [0, -5, -26.5]], near ? 60 : 14), (t) => 2.5 - 0.5 * t, near ? 16 : 8, near);
  ctx.mesh(c, { x, z, y: g, ry }, { gloss: 0.08 });
  ctx.tick((t) => {
    m.position.y = g + Math.sin(t * 0.55) * 0.4 - 0.2;
    m.rotation.z = Math.sin(t * 0.38) * 0.025;
  });
  if (!near) return;
  const a = ry * D;
  const to = (side: number, fwd: number): [number, number] => [x + Math.cos(a) * side + Math.sin(a) * fwd, z - Math.sin(a) * side + Math.cos(a) * fwd];
  // sand runs off its flanks
  for (const [side, fwd, h, w] of [[2.7, -7.6, 7.5, 1.7], [-2.7, -7.4, 8, 1.7], [1.4, -5.2, 7.6, 1.3], [-1.6, -4.6, 8.4, 1.3], [2.3, -1.6, 11, 0.9], [-2.4, 0.4, 11.6, 0.8]] as const) {
    const p = to(side, fwd);
    const q = to(side * 1.25, fwd + 0.6);
    ctx.fall([[p[0], g + h, p[1]], [(p[0] * 0.4 + q[0] * 0.6), g + h * 0.55, p[1] * 0.4 + q[1] * 0.6], [q[0], ctx.h(q[0], q[1]), q[1]]], { w, color: '#efc07a', speed: 0.8, alpha: 0.5 });
  }
  for (const [side, fwd, n] of [[0, -6.5, 1.2], [4, -9, 1], [-4, -9, 1], [0, -13, 1], [3, -17, 0.7], [-3, -23, 0.7]] as const) {
    const p = to(side, fwd);
    ctx.plume({ x: p[0], z: p[1], y: ctx.h(p[0], p[1]) - 0.2, color: '#dcaa6c', n: Math.round(18 * n), size: [2.4 * n, 6.2 * n], height: 3.4 * n, spread: 3.4 * n, life: 5, alpha: 0.5, drift: [0.8, 0.4] });
  }
}

// ------------------------------------------------------------------ machines

/** Flapping-wing flyer: drop-shaped cabin, long tail, two sets of blade wings beating against each other. Nose +z. */
export function thopter(ctx: WorldCtx, s: number): Group {
  const g = new Group();
  const k = ctx.kit('#8d7a62');
  k.lathe([[0.04, -1.0], [0.42, -0.5], [0.56, 0.1], [0.46, 0.65], [0.12, 1.1]], { rx: 90, n: 10, c: '#8d7a62' });
  k.ball(0.42, { z: 0.72, y: -0.32, c: '#ffd9a0', glow: 0.7, n: 10 }).hoop(0.4, 0.05, { z: 0.55, y: -0.36, c: '#4a3e36', n: 12 });
  k.tube([[0, 0.1, -0.8], [0, 0.3, -2.3], [0, 0.42, -3.7]], (t) => 0.25 - 0.17 * t, { c: '#6f5e4c', n: 7 });
  k.box(1.7, 0.05, 0.5, { y: 0.4, z: -3.7, c: COPPER }).box(0.05, 0.75, 0.55, { y: 0.35, z: -3.7, c: COPPER });
  for (const sx of [1, -1]) {
    k.box(0.42, 0.42, 1.7, { x: sx * 0.58, y: 0.1, c: '#6a5a4a', top: 0.8 }).tube([[sx * 0.4, -0.3, 0.4], [sx * 0.8, -0.95, 0.6], [sx * 0.8, -0.95, -0.9]], 0.05, { c: METAL, n: 4 });
    k.ball(0.09, { x: sx * 0.6, y: 0.25, z: -0.95, c: '#ff5a3a', glow: 2.4, n: 6 });
  }
  g.add(ctx.mesh(k, {}, { gloss: 0.3, glow: 2 }));
  for (const sx of [1, -1])
    for (const set of [0, 1]) {
      const w = ctx.kit('#d8c49a');
      for (const i of [0, 1]) {
        const zz = 0.65 - (set + i * 2) * 0.4;
        const yaw = (0.35 - (set + i * 2) * 0.24) * 1.1;
        const p = (d: number, half: number): [P3, P3] => [[sx * (0.6 + d * Math.cos(yaw)), 0.42, zz + d * Math.sin(yaw) + half], [sx * (0.6 + d * Math.cos(yaw)), 0.42, zz + d * Math.sin(yaw) - half]];
        const [a1, a2] = p(0, 0.09);
        const [b1, b2] = p(1.7, 0.22);
        const [c1, c2] = p(4.1, 0.07);
        w.face([a1, b1, c1, c2, b2, a2], { ao: 0 }).face([a2, b2, c2, c1, b1, a1], { ao: 0, c: '#b89c70' });
      }
      const m = ctx.mesh(w, {}, { thin: 0.5 });
      g.add(m);
      if (ctx.near) ctx.tick((t) => (m.rotation.z = sx * (0.16 + Math.sin(t * 31 + set * Math.PI) * 0.3)));
    }
  g.scale.setScalar(s);
  return ctx.put(g, true);
}

/** Tracked spice factory. */
export function harvester(ctx: WorldCtx, x: number, z: number, ry: number): void {
  const k = ctx.kit(METAL);
  for (const sx of [-1.35, 1.35]) {
    k.box(0.8, 0.7, 4.6, { x: sx, c: '#3c3432' });
    for (let i = 0; i < 6; i++) k.cyl(0.34, 0.34, 0.9, { x: sx - 0.45, y: 0.36, z: -1.9 + i * 0.76, rz: -90, c: '#5a504a', n: 8 });
  }
  k.box(2.4, 1.1, 4, { y: 0.55, c: '#a8793f', top: 0.86 });
  k.box(1.7, 0.9, 1.6, { y: 1.65, z: -0.9, c: '#8a5f34', top: 0.8 }).box(1, 0.6, 0.8, { y: 1.65, z: 1.25, c: TEAL, top: 0.7 });
  k.windows(0.9, 0.3, 4, 1, { y: 1.8, z: 1.68, c: LAMP });
  k.windows(3.2, 0.4, 7, 1, { x: 1.19, y: 0.9, ry: 90, c: LAMP }).windows(3.2, 0.4, 7, 1, { x: -1.19, y: 0.9, ry: -90, c: LAMP });
  k.cyl(0.26, 0.3, 1.5, { x: 0.45, y: 2.4, z: -1.3, c: '#3c3432', n: 8 }).cyl(0.2, 0.24, 1.1, { x: -0.45, y: 2.4, z: -1.1, c: '#3c3432', n: 8 });
  // intake scoop
  k.extrude([[0, 0], [1.5, 0], [0.3, 0.9], [0, 0.9]], 2.6, { z: 2.0, ry: -90, c: COPPER });
  for (let i = -5; i <= 5; i++) k.cone(0.08, 0.4, { x: i * 0.23, z: 3.55, y: 0.12, rx: 100, c: BONE, n: 5 });
  ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.15, ry }, { glow: 2.2, gloss: 0.2 });
  if (ctx.near) {
    const a = ry * D;
    ctx.plume({ x: x - Math.sin(a) * 2.6, z: z - Math.cos(a) * 2.6, y: ctx.h(x, z) + 0.4, color: '#e0701f', hot: '#ffb04a', n: 26, size: [1, 3.6], height: 3, spread: 0.8, life: 6, alpha: 0.5, drift: [-1.6, -0.8] });
  }
}

/** Slanted-walled desert outpost block. */
export function bunker(k: Kit, w: number, h: number, d: number, o: { x?: number; y?: number; z?: number; ry?: number; c?: string } = {}): void {
  k.at(o, (q) => {
    q.box(w, h, d, { c: o.c ?? STONE, top: 0.74 });
    q.box(w * 1.08, Math.min(0.16, h * 0.14), d * 1.08, { c: '#94694a' });
    q.box(w * 0.78, h * 0.1, d * 0.78, { y: h, c: STONE_DARK }).box(w * 0.66, h * 0.06, d * 0.66, { y: h * 1.08, c: '#a37a54' });
    if (w > 1) q.box(w * 0.2, h * 0.16, d * 0.24, { x: -w * 0.16, y: h * 1.1, c: '#7a6250' }).cyl(0.05, 0.06, h * 0.32, { x: w * 0.2, y: h * 1.1, z: -d * 0.12, n: 6, c: METAL });
    q.windows(w * 0.55, h * 0.35, Math.max(2, Math.round(w * 2)), 1, { y: h * 0.38, z: (d / 2) * 0.88, c: LAMP, size: 0.14 });
    q.windows(d * 0.5, h * 0.35, 2, 1, { y: h * 0.38, x: (w / 2) * 0.88, ry: 90, c: LAMP, size: 0.14 });
  });
}
