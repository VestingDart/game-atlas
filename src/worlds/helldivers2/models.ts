import { Group, Mesh } from 'three';
import type { WorldCtx } from '../../engine/world';

/** Ship, capsules, troops and bugs are our own designs for this diorama. Fronts are +z. */
export type P3 = [number, number, number];

export const taper = (r: number[]) => (t: number) => {
  const u = Math.min(r.length - 1.001, t * (r.length - 1));
  const i = u | 0;
  return r[i]! + (r[i + 1]! - r[i]!) * (u - i);
};

const STEEL = '#59606c';
const NIGHT = '#23262e';
const IVORY = '#cfc6ac';
const TEAL = '#2fa89a';

/** Carrier "hammerhead": broad bow shield, slim neck, a drum of drop tubes under the belly, two outrigger guns. About 26 long. */
export function carrier(ctx: WorldCtx): Mesh {
  const k = ctx.kit(STEEL);
  // bow shield: a wide blunt chisel
  k.slab([[-5.2, 8.2], [-2.2, 12.6], [2.2, 12.6], [5.2, 8.2], [2, 6], [-2, 6]], 1.5, { y: -0.6, c: IVORY });
  k.slab([[-4.2, 8.3], [-1.8, 11.4], [1.8, 11.4], [4.2, 8.3], [1.6, 6.8], [-1.6, 6.8]], 0.5, { y: 0.9, c: STEEL });
  k.box(3.2, 0.16, 0.7, { y: 1.4, z: 9.4, c: TEAL });
  for (let i = -3; i <= 3; i++) k.box(0.45, 0.22, 0.12, { x: i * 0.62, y: -0.1, z: 12.62, c: '#ffd890', glow: 1 });
  // neck and stern block
  k.box(2.4, 2, 13, { y: -0.9, z: 0, c: STEEL }).box(1.3, 0.7, 11, { y: 1.1, z: -0.4, top: 0.7, c: IVORY }).box(1.5, 0.8, 9, { y: -1.7, z: 0, c: NIGHT });
  k.box(5.4, 3.2, 5, { y: -1.6, z: -8.2, top: 0.82, c: STEEL }).box(2.6, 1.6, 2.6, { y: 1.6, z: -8, top: 0.7, c: IVORY }).box(2.1, 0.35, 0.14, { y: 2.3, z: -6.75, c: '#9fe4ff', glow: 1 });
  k.cyl(0.08, 0.14, 3, { x: 0.8, y: 3.1, z: -8.8, n: 5, c: NIGHT }).box(0.18, 0.18, 0.18, { x: 0.8, y: 6.1, z: -8.8, c: '#ff5040', glow: 1 });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(0.1, 0.16, 0.5, { x: s * 1.23, y: 0.2, z: -5 + i * 1.6, c: '#ffd890', glow: 1 });
  // the drop drum with its ring of tubes
  k.cyl(2.5, 2.1, 1.5, { y: -3.1, z: 1.5, n: 12, smooth: false, c: NIGHT }).cyl(2.62, 2.62, 0.3, { y: -2.2, z: 1.5, n: 12, smooth: false, c: TEAL });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.cyl(0.42, 0.42, 0.55, { x: Math.sin(a) * 1.45, z: 1.5 + Math.cos(a) * 1.45, y: -3.6, n: 8, c: STEEL }).cyl(0.3, 0.3, 0.06, { x: Math.sin(a) * 1.45, z: 1.5 + Math.cos(a) * 1.45, y: -3.65, n: 8, c: '#6ff0d8', glow: 1 });
  }
  // outriggers with one long gun each
  for (const s of [-1, 1]) {
    k.beam([s * 1.2, 0, -2.5], [s * 5, -0.6, -1], 0.6, { c: STEEL });
    k.box(1.4, 1.3, 8, { x: s * 5.2, y: -1.3, z: 0, top: 0.75, c: IVORY }).box(1.45, 0.4, 1.2, { x: s * 5.2, y: -0.8, z: -2, c: TEAL });
    k.tube([[s * 5.2, -0.7, 4], [s * 5.2, -0.7, 8.4]], taper([0.34, 0.2]), { n: 6, c: NIGHT });
    k.ball(0.55, { x: s * 5.2, y: -1.2, z: -4.3, c: '#7fdcff', glow: 1, n: 8 });
  }
  for (const [x, y] of [[-1.6, -0.6], [1.6, -0.6], [0, 0.6]] as const) k.cyl(0.85, 0.55, 1, { x, y, z: -11.2, rx: 90, n: 8, c: NIGHT }).ball(0.6, { x, y: y - 0.6, z: -11.5, c: '#8fe8ff', glow: 1, n: 8 });
  return ctx.mesh(k, {}, { glow: 2.4, gloss: 0.3 });
}

/** Drop capsule: a faceted spearhead with four air brakes. About 2 tall, tip at y = 0. */
export function capsule(ctx: WorldCtx) {
  const k = ctx.kit(IVORY);
  k.lathe([[0.02, 0], [0.34, 0.55], [0.55, 1.2], [0.48, 1.85], [0.2, 2.1]], { n: 6, smooth: false });
  k.cyl(0.57, 0.57, 0.18, { y: 1.15, n: 6, smooth: false, c: TEAL });
  for (let i = 0; i < 4; i++) k.at({ ry: i * 90 + 45 }, () => k.box(0.34, 0.75, 0.07, { z: 0.72, y: 1.5, rx: 26, c: NIGHT }));
  k.box(0.14, 0.22, 0.06, { y: 1.45, z: 0.5, c: '#9fe4ff', glow: 1 });
  return k;
}

/** Trooper of our own: flat-topped helmet, lamp strip, teal pauldron, short cloak. About 1 tall. */
export function trooper(ctx: WorldCtx) {
  const k = ctx.kit('#3c424e');
  for (const s of [-1, 1]) k.box(0.13, 0.36, 0.15, { x: s * 0.11, c: NIGHT });
  k.box(0.42, 0.38, 0.25, { y: 0.34, top: 1.15 }).box(0.19, 0.12, 0.27, { x: 0.24, y: 0.64, c: TEAL });
  k.cyl(0.15, 0.16, 0.22, { y: 0.74, n: 6, smooth: false, c: IVORY }).box(0.2, 0.05, 0.04, { y: 0.83, z: 0.15, c: '#7fe0ff', glow: 1 });
  k.box(0.1, 0.1, 0.62, { x: 0.18, y: 0.48, z: 0.28, c: NIGHT });
  k.face([[-0.2, 0.72, -0.14], [-0.3, 0.2, -0.36], [0.3, 0.2, -0.36], [0.2, 0.72, -0.14]], { c: TEAL }).face([[0.2, 0.72, -0.14], [0.3, 0.2, -0.36], [-0.3, 0.2, -0.36], [-0.2, 0.72, -0.14]], { c: TEAL });
  return k;
}

/** Bug of our own: a tick-like crawler with ridged shell, glowing sacs and hooked mandibles. About 1.3 long. */
export function bug(ctx: WorldCtx) {
  const k = ctx.kit('#8a8a34');
  const LEG = '#3a2c20';
  k.ball(0.45, { y: 0.28, z: -0.2, squash: 0.62, n: 8, c: '#8f7a2c' }).ball(0.28, { y: 0.3, z: 0.35, squash: 0.75, n: 7, c: '#6a5a24' });
  for (let i = 0; i < 3; i++) k.spire(0.1, 0.3, 4, { y: 0.75, z: -0.45 + i * 0.25, rx: -30, c: '#d8c890' });
  for (const s of [-1, 1]) {
    k.ball(0.13, { x: s * 0.3, y: 0.42, z: -0.45, c: '#ffb020', glow: 0.9, n: 6 });
    k.ball(0.05, { x: s * 0.13, y: 0.5, z: 0.58, c: '#ff4020', glow: 1, n: 5 });
    k.tube([[s * 0.15, 0.35, 0.55], [s * 0.36, 0.25, 0.9], [s * 0.08, 0.15, 1.05]], taper([0.08, 0.05, 0.01]), { n: 4, c: '#d8c890' });
    for (let i = 0; i < 3; i++) k.tube([[s * 0.25, 0.42, -0.35 + i * 0.3], [s * 0.7, 0.7, -0.55 + i * 0.45], [s * 0.88, 0, -0.65 + i * 0.55]], taper([0.08, 0.06, 0.02]), { n: 4, c: LEG });
  }
  return k;
}

/** Bob a group of bugs without moving their spots: handy for swarms. */
export function scuttle(ctx: WorldCtx, g: Group, speed: number): void {
  ctx.tick((t) => (g.position.y = Math.abs(Math.sin(t * speed)) * 0.07));
}
