import { Group, Mesh } from 'three';
import type { WorldCtx } from '../../engine/world';

/** All machines here are our own designs for this diorama. */
export type P3 = [number, number, number];

export const taper = (r: number[]) => (t: number) => {
  const u = Math.min(r.length - 1.001, t * (r.length - 1));
  const i = u | 0;
  return r[i]! + (r[i + 1]! - r[i]!) * (u - i);
};

const ARMOUR = '#a3acb6';
const ARMOUR_DARK = '#7d8792';
const DARK = '#3a3d45';

/** A four-legged siege walker: slab hull with sloping skirts, head on a short neck. Front is +z, about 9 long. */
export function walker(ctx: WorldCtx, phase: number): Group {
  const g = new Group();
  const body = new Group();
  g.add(body);
  const k = ctx.kit(ARMOUR);
  // hull in three layers, narrower towards the top
  k.box(2.1, 0.7, 4.4, { y: 4.7, c: DARK }).box(2.9, 1.0, 5.6, { y: 5.2, c: ARMOUR_DARK, top: 1.04 }).box(2.95, 1.35, 5.8, { y: 6.2, top: 0.72 }).box(1.9, 0.32, 3.9, { y: 7.55, top: 0.8, c: '#b9c1c8' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.box(0.14, 1.35, 1.24, { x: s * 1.5, y: 5.0, z: -2.05 + i * 1.36, c: i % 2 ? '#949ea9' : '#adb6bf', rz: s * -5 });
    k.box(0.1, 0.16, 4.6, { x: s * 1.6, y: 6.3, c: DARK });
    for (let i = 0; i < 9; i++) k.box(0.08, 0.1, 0.2, { x: s * 1.63, y: 6.33, z: -2 + i * 0.5, c: '#ffd9a0', glow: 1, ao: 0 });
    k.cyl(0.2, 0.26, 0.7, { x: s * 0.75, y: 7.7, z: -2.1, c: DARK, n: 8 });
  }
  k.box(1.5, 1.0, 0.2, { y: 5.5, z: -2.95, c: DARK }).box(1.1, 0.16, 0.1, { y: 5.95, z: -3.06, c: '#ffb46a', glow: 0.9, ao: 0 });
  // neck and head: a blunt helmet with one long slit
  k.box(1.0, 0.95, 1.5, { y: 5.6, z: 3.3, c: DARK });
  for (let i = 0; i < 4; i++) k.box(1.2, 1.1, 0.12, { y: 5.53, z: 2.95 + i * 0.32, c: ARMOUR_DARK });
  k.box(1.9, 0.8, 2.1, { y: 5.05, z: 5.0, c: ARMOUR_DARK, top: 1.05 }).box(1.98, 0.85, 2.2, { y: 5.85, z: 5.0, top: 0.68 });
  k.box(1.5, 0.17, 0.08, { y: 5.92, z: 6.08, c: '#ff5a48', glow: 1.4, ao: 0 });
  for (const s of [-1, 1]) {
    k.cyl(0.12, 0.14, 1.5, { rx: 90, x: s * 0.42, y: 4.98, z: 5.7, c: DARK, n: 7 }).ball(0.13, { x: s * 0.42, y: 4.85, z: 7.2, c: '#ff6a4a', glow: 1.5, n: 6, ao: 0 });
    k.box(0.34, 0.5, 1.1, { x: s * 1.13, y: 5.5, z: 4.9, c: DARK }).cyl(0.07, 0.07, 0.9, { rx: 90, x: s * 1.13, y: 5.75, z: 5.4, c: ARMOUR_DARK, n: 6 });
  }
  body.add(ctx.mesh(k, {}, { glow: 2.6, gloss: 0.25 }));

  const legs: { leg: Group; gait: number }[] = [];
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const l = ctx.kit(ARMOUR_DARK);
      l.cyl(0.62, 0.62, 0.5, { rz: 90, x: 0.25, c: ARMOUR, n: 12 });
      l.tube([[side * 0.12, 0, 0], [side * 0.16, -2.25, 0.32 * end]], taper([0.36, 0.28]), { n: 7, c: ARMOUR });
      l.cyl(0.42, 0.42, 0.46, { rz: 90, x: side * 0.16 + 0.23, y: -2.3, z: 0.32 * end, c: DARK, n: 10 });
      l.tube([[side * 0.16, -2.3, 0.32 * end], [side * 0.16, -4.45, 0]], taper([0.25, 0.32]), { n: 7 });
      l.box(0.2, 1.3, 0.3, { x: side * 0.42, y: -4.0, z: 0.12 * end, c: ARMOUR });
      l.cyl(0.55, 0.86, 0.34, { x: side * 0.16, y: -4.78, n: 10, smooth: false, c: DARK });
      const leg = new Group();
      leg.position.set(side * 1.12, 4.85, end * 1.95);
      leg.add(ctx.mesh(l, {}, {}));
      g.add(leg);
      legs.push({ leg, gait: (side * end > 0 ? 0 : 1) * Math.PI + (end > 0 ? 0.5 : 0) });
    }
  ctx.tick((t) => {
    const w = t * 0.95 + phase;
    for (const { leg, gait } of legs) {
      leg.rotation.x = Math.sin(w + gait) * 0.17;
      leg.position.y = 4.85 + Math.max(0, Math.cos(w + gait)) * 0.3;
    }
    body.position.y = Math.abs(Math.sin(w)) * 0.12;
    body.rotation.z = Math.sin(w) * 0.012;
  });
  return g;
}

/** The fleet's flagship: a long arrowhead with a split bow and one slim command tower. Front is +z, about 28 long. */
export function flagship(ctx: WorldCtx): Kit_ {
  const k = ctx.kit('#8c97a4');
  const PALE = '#aab4bf';
  const NIGHT = '#434c59';
  const deck = (w: number, z0: number, z1: number, y0: number, h: number, c: string, notch = 0) => {
    // one half per side so that the bow can be split
    for (const s of [-1, 1]) {
      const [tip, rear, mid]: [P3, P3, P3] = [[s * (0.35 + notch * 0.5), y0, z1], [s * w, y0, z0], [0, y0, z0]];
      const ridge: P3 = [s * 0.4, y0 + h, z0 + 1.5];
      const heart: P3 = [0, y0 + h * 0.5, z1 - 6 * (notch ? 1 : 0) - 0.5];
      const f = (a: P3, b: P3, d: P3, col = c) => k.tris(s > 0 ? [a, b, d] : [a, d, b], { c: col, ao: 0 });
      f(tip, rear, ridge);
      f(tip, ridge, heart, PALE);
      f(ridge, rear, mid, NIGHT);
      f(ridge, mid, [0, y0 + h, z0 + 1.5], NIGHT);
      f(ridge, [0, y0 + h, z0 + 1.5], heart, PALE);
      const under: P3 = [0, y0 - h * 0.6, z0 + 3];
      f(tip, under, rear, NIGHT);
      f(rear, under, mid, NIGHT);
    }
  };
  deck(7.6, -11, 16, 0, 1.7, '#8c97a4', 1.2);
  deck(4.6, -10, 6.5, 1.25, 1.2, '#98a3af');
  deck(2.7, -9.4, 0.5, 2.1, 0.9, PALE);
  // light bands along the edge
  for (const s of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const t = (i + 0.5) / 26;
      k.box(0.09, 0.1, 0.34, { x: s * (7.5 - 6.55 * t), y: 0.1 + (i % 3) * 0.13, z: -10.6 + 25.5 * t, c: '#ffe2a8', glow: 1, ao: 0 });
      if (i < 13) k.box(0.09, 0.09, 0.3, { x: s * (4.4 - 7 * t), y: 1.5 + (i % 2) * 0.16, z: -9.6 + 26 * t, c: '#ffe2a8', glow: 1, ao: 0 });
    }
  // tower: a fin with the bridge on top and a ring behind it
  k.box(1.1, 3.4, 2.8, { y: 2.6, z: -7.4, top: 0.62, c: ARMOUR }).box(3.6, 0.7, 1.3, { y: 5.7, z: -7.3, top: 0.86, c: PALE }).box(3.2, 0.16, 0.1, { y: 5.98, z: -6.64, c: '#ffe2a8', glow: 1.2, ao: 0 });
  k.hoop(0.95, 0.13, { y: 6.35, z: -7.6, c: NIGHT, n: 18 }).beam([0, 6.3, -7.6], [0, 8.6, -7.6], 0.09, { c: NIGHT });
  // engines
  for (const [x, y, r] of [[0, -0.1, 1.05], [-2.9, 0, 0.8], [2.9, 0, 0.8]] as const) k.cyl(r, r * 1.15, 1.2, { rx: -90, x, y, z: -10.6, c: NIGHT, n: 14 }).cyl(r * 0.8, r * 0.8, 0.1, { rx: -90, x, y, z: -11.75, c: '#8fe0ff', glow: 1.6, n: 14, ao: 0 });
  return k;
}
type Kit_ = ReturnType<WorldCtx['kit']>;

/** Two fighter types of our own: the pale "sickle" and the dark "thorn". Front is +z. */
export function fighter(ctx: WorldCtx, kind: 'sickle' | 'thorn'): Mesh {
  if (kind === 'sickle') {
    const k = ctx.kit('#e4dcc4');
    k.tube([[0, 0, 1.2], [0, 0.05, 0], [0, 0, -0.9]], taper([0.08, 0.34, 0.18]), { n: 6 });
    for (const s of [-1, 1]) {
      k.tube([[s * 0.2, 0, -0.3], [s * 1.25, 0, -0.45], [s * 1.6, 0, 0.35], [s * 1.35, 0, 1.25]], taper([0.2, 0.15, 0.1, 0.02]), { n: 4, c: '#3f86a8' });
      k.ball(0.13, { x: s * 0.35, y: -0.13, z: -1, c: '#8fe8ff', glow: 1, n: 6 });
    }
    k.ball(0.18, { y: 0.1, z: 0.3, c: '#28304a', n: 8 });
    return ctx.mesh(k, {}, { glow: 3.5 });
  }
  const k = ctx.kit('#4a4652');
  k.ball(0.42, { y: -0.42, squash: 0.7, n: 8 }).ball(0.16, { y: -0.12, z: 0.4, c: '#ff6a4a', glow: 1, n: 6 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    k.tube([[Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [Math.cos(a) * 1.15, Math.sin(a) * 1.15, -0.1], [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 1.15]], taper([0.14, 0.11, 0.02]), { n: 4, c: '#a8584a' });
  }
  k.ball(0.18, { y: -0.18, z: -0.45, c: '#ff8a5a', glow: 1, n: 6 });
  return ctx.mesh(k, {}, { glow: 3.5 });
}
