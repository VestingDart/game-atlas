import { Group, type Mesh } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];
const TAU = Math.PI * 2;

export const IRON = '#3d4458';
export const VERDIGRIS = '#4f8a7c';
export const WOOD = '#6a4c40';
export const SNOW = '#c9d2e4';
export const CORE = '#ff7a2e';
export const LAMP = '#ffb45a';

/** The heat source of this town, an original design: a molten globe in a copper-green cage with a crown of flues. */
export function emberHeart(ctx: WorldCtx, x: number, z: number): { top: number; flues: P3[] } {
  const y = ctx.h(x, z) - 0.2;
  const s = 1.15;
  const k = ctx.kit(IRON);
  // stepped octagonal footing with furnace mouths
  k.cyl(4.2, 4.6, 0.8, { n: 8, smooth: false, c: '#4a4250' }).cyl(3.4, 3.8, 0.7, { y: 0.8, n: 8, smooth: false, c: '#5a4c54' });
  k.ring(8, 4.28, (q) => q.box(1.1, 0.45, 0.14, { y: 0.14, c: LAMP, glow: 1.3 }), 22.5);
  k.cyl(1.1, 2.2, 2.1, { y: 1.5, n: 12, c: IRON });
  // the globe
  const cy = 6.1;
  const R = 2.7;
  k.ball(R, { y: cy - R, c: CORE, glow: 1.15, n: 22, ao: 0 });
  // cage: meridians, belts, rivet studs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    k.tube(Array.from({ length: 13 }, (_, j) => {
      const b = -1.25 + (2.5 * j) / 12;
      return [Math.sin(a) * Math.cos(b) * (R + 0.08), cy + Math.sin(b) * (R + 0.08), Math.cos(a) * Math.cos(b) * (R + 0.08)] as const;
    }), 0.17, { c: VERDIGRIS, n: 6 });
  }
  for (const b of [-0.6, 0.05, 0.7]) {
    k.tube(Array.from({ length: 33 }, (_, j) => [Math.sin((j / 32) * TAU) * Math.cos(b) * (R + 0.14), cy + Math.sin(b) * (R + 0.14), Math.cos((j / 32) * TAU) * Math.cos(b) * (R + 0.14)] as const), b === 0.05 ? 0.32 : 0.16, { c: b === 0.05 ? '#3c6c64' : VERDIGRIS, n: 6 });
  }
  k.ring(16, R + 0.42, (q) => q.ball(0.17, { y: cy + 0.05, c: '#c9a060', n: 6 }));
  // three curved buttresses
  k.ring(3, 0, (q) => {
    q.tube([[0, 0.9, 5], [0, 4, 5], [0, 7.2, 3.9], [0, 9, 1.9]], (t) => 0.55 - 0.28 * t, { c: IRON, n: 8 });
    q.box(1.3, 1.2, 1.5, { z: 5, c: '#4a4250', top: 0.7 });
    q.ball(0.26, { y: 4.4, z: 5.5, c: LAMP, glow: 2.2, n: 7 });
  }, 60);
  // crown of seven flues
  k.cyl(1.9, 1.4, 0.7, { y: cy + R - 0.35, n: 14, c: VERDIGRIS });
  const flues: P3[] = [];
  const flue = (fx: number, fz: number, h: number, r: number) => {
    const base = cy + R + 0.2;
    k.cyl(r * 0.8, r, h, { x: fx, z: fz, y: base, c: IRON, n: 9 }).cyl(r * 1.1, r * 1.1, 0.24, { x: fx, z: fz, y: base + h, c: '#8a5a48', n: 9 });
    k.cyl(r * 0.6, r * 0.6, 0.05, { x: fx, z: fz, y: base + h + 0.25, c: LAMP, glow: 2, n: 9 });
    flues.push([x + fx * s, y + (base + h + 0.3) * s, z + fz * s]);
  };
  flue(0, 0, 3.2, 0.62);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    flue(Math.sin(a) * 1.25, Math.cos(a) * 1.25, i % 2 ? 1.5 : 2.2, 0.3);
  }
  ctx.mesh(k, { x, z, y, s }, { glow: 2.1, gloss: 0.35 });
  return { top: y + (cy + R + 3.6) * s, flues };
}

/** Timber house on stilts with a steep snow roof. Front faces +z. */
export function stiltHouse(ctx: WorldCtx, v: number): Kit {
  const k = ctx.kit(WOOD);
  const w = [1.15, 1.5, 0.95][v]!;
  const h = [0.6, 0.55, 0.95][v]!;
  const d = [0.85, 0.8, 0.85][v]!;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.09, 0.42, 0.09, { x: sx * w * 0.42, z: sz * d * 0.4, c: '#2e2428' });
  k.box(w, h, d, { y: 0.38, c: [WOOD, '#5a4650', '#74584a'][v]! });
  k.roof(w * 1.12, 0.5, d * 1.25, { y: 0.38 + h, c: '#343a50' });
  k.roof(w * 1.14, 0.4, d * 0.95, { y: 0.54 + h, c: SNOW });
  k.windows(w * 0.8, h * 0.7, v === 2 ? 2 : 3, v === 2 ? 2 : 1, { y: 0.46, z: d / 2 + 0.012, c: LAMP, glow: 1.5, size: 0.17 });
  k.windows(d * 0.6, h * 0.6, 1, 1, { y: 0.48, x: w / 2 + 0.012, ry: 90, c: LAMP, glow: 1.3, size: 0.17 });
  k.box(0.16, 0.45, 0.16, { x: w * 0.25, y: 0.62 + h, z: -d * 0.18, c: '#2e2428' });
  return k;
}

/** Two-legged lamp strider, a tall heron of iron. Walks along +z. */
export function strider(ctx: WorldCtx, s: number): Group {
  const g = new Group();
  const body = ctx.kit(IRON);
  body.lathe([[0.1, 0], [0.75, 0.45], [0.7, 1], [0.25, 1.35]], { y: 3.1, n: 10, c: '#8a5a48' });
  body.tube([[0, 4, 0.4], [0, 4.9, 1], [0, 5, 1.7]], 0.16, { c: IRON, n: 7 });
  body.box(0.55, 0.5, 0.75, { y: 4.75, z: 1.9, c: VERDIGRIS, top: 0.75 });
  body.ball(0.2, { y: 4.7, z: 2.3, c: LAMP, glow: 2.6, n: 8 });
  body.cyl(0.14, 0.18, 0.8, { y: 4.3, z: -0.35, c: '#2e2a34', n: 7 });
  body.windows(0.7, 0.3, 3, 1, { y: 3.65, z: 0.74, c: LAMP });
  g.add(ctx.mesh(body, {}, { glow: 2.2, gloss: 0.3 }));
  const legs = [-1, 1].map((side) => {
    const l = ctx.kit(IRON);
    l.tube([[0, 0, 0], [side * 0.15, -1.2, -0.9], [side * 0.15, -3.45, 0.1]], 0.13, { n: 6 });
    l.ball(0.24, { y: -0.2, c: VERDIGRIS, n: 8 });
    l.box(0.45, 0.14, 0.95, { x: side * 0.15, y: -3.55, z: 0.35, c: '#2e2a34' });
    const m = ctx.mesh(l, {});
    m.position.set(side * 0.62, 3.55, 0);
    g.add(m);
    return m as Mesh;
  });
  g.scale.setScalar(s);
  ctx.tick((t) => legs.forEach((m, i) => (m.rotation.x = 0.28 * Math.sin(t * 2.2 + i * Math.PI))));
  return ctx.put(g, true);
}
