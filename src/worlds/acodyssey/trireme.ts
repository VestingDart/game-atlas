/** A Greek trireme: long low hull, bronze ram, a bank of oars each side and one striped square sail. */
import { Group } from 'three';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];

export function trireme(ctx: WorldCtx, sail: string, stripe: string): { object: Group; row: (t: number) => void } {
  const g = new Group();
  const k = ctx.kit('#5a3a24');
  // hull from cross sections, stern at -z
  const sec: [number, number, number][] = [[-1.45, 0.05, 0.46], [-1.15, 0.22, 0.34], [-0.6, 0.32, 0.27], [0.2, 0.33, 0.26], [0.95, 0.27, 0.27], [1.4, 0.12, 0.31], [1.6, 0.03, 0.34]];
  for (let i = 0; i < sec.length - 1; i++) {
    const [z0, w0, h0] = sec[i]!;
    const [z1, w1, h1] = sec[i + 1]!;
    for (const s of [1, -1]) {
      const quad = (a: P3, b: P3, c: P3, d: P3, col: string) => k.tris(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c], { c: col, ao: 0 });
      quad([s * w0 * 0.45, -0.06, z0], [s * w1 * 0.45, -0.06, z1], [s * w1, h1 * 0.55, z1], [s * w0, h0 * 0.55, z0], '#3a2418');
      quad([s * w0, h0 * 0.55, z0], [s * w1, h1 * 0.55, z1], [s * w1, h1 * 0.8, z1], [s * w0, h0 * 0.8, z0], stripe);
      quad([s * w0, h0 * 0.8, z0], [s * w1, h1 * 0.8, z1], [s * w1, h1, z1], [s * w0, h0, z0], '#8a5f34');
    }
    k.tris([[-w0, h0 * 0.85, z0], [w1, h1 * 0.85, z1], [w0, h0 * 0.85, z0], [-w0, h0 * 0.85, z0], [-w1, h1 * 0.85, z1], [w1, h1 * 0.85, z1]], { c: '#a67e4c', ao: 0 });
  }
  // bronze ram, painted eyes, curling stern
  k.cone(0.09, 0.55, { y: 0.06, z: 1.5, rx: 90, c: '#c08a3a', n: 6 }).box(0.3, 0.035, 0.12, { y: 0.04, z: 1.62, c: '#c08a3a' });
  for (const s of [1, -1]) k.ball(0.06, { x: s * 0.12, y: 0.15, z: 1.3, c: '#f2ead8', n: 7 }).ball(0.028, { x: s * 0.17, y: 0.18, z: 1.33, c: '#14100c', n: 5 });
  k.tube([[0, 0.3, 1.5], [0, 0.55, 1.62], [0, 0.66, 1.5]], (t) => 0.05 - 0.025 * t, { c: '#8a5f34', n: 5 });
  k.tube([[0, 0.35, -1.35], [0, 0.7, -1.68], [0, 1.0, -1.55], [0, 0.98, -1.32]], (t) => 0.06 - 0.035 * t, { c: '#8a5f34', n: 5 });
  // shields along the rail
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) k.cyl(0.075, 0.075, 0.025, { x: s * 0.335, y: 0.25, z: -0.75 + i * 0.24, rz: s * 90, c: i % 2 ? '#b9853a' : stripe, n: 8 });
  // mast, yard, sail
  k.cyl(0.025, 0.035, 1.55, { y: 0.2, z: 0.05, c: '#6a4a2e', n: 6 }).beam([-0.72, 1.66, 0.09], [0.72, 1.66, 0.09], 0.05, { c: '#6a4a2e' });
  const nx = 7;
  const P = (i: number, j: number): P3 => {
    const u = i / nx - 0.5;
    const v = j / 4;
    return [u * (1.36 - 0.12 * (1 - v)), 0.68 + v * 0.96, 0.1 + Math.cos(u * Math.PI) * Math.sin(Math.PI * (0.1 + v * 0.9)) * 0.34];
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < 4; j++) {
      const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      k.tris([a, b, c, a, c, d, b, a, c, c, a, d], { c: i % 2 ? stripe : sail, ao: 0 });
    }
  k.tris([[0, 1.78, 0.05], [0, 1.66, 0.05], [0.02, 1.72, -0.35], [0, 1.66, 0.05], [0, 1.78, 0.05], [0.02, 1.72, -0.35]], { c: stripe, ao: 0 });
  g.add(ctx.mesh(k, {}, { thin: 0.5 }));
  const oars = [1, -1].map((s) => {
    const o = ctx.kit('#c9a878');
    for (let i = 0; i < 13; i++) {
      const z = -0.9 + i * 0.145;
      o.beam([s * 0.29, 0.17, z], [s * 0.82, -0.03, z - 0.14], 0.028, { ao: 0 }).box(0.11, 0.015, 0.06, { x: s * 0.83, y: -0.035, z: z - 0.145, c: '#e0c69a', ao: 0 });
    }
    const m = ctx.mesh(o, {});
    g.add(m);
    return m;
  });
  return {
    object: g,
    row: (t) => oars.forEach((m) => m.position.set(0, Math.max(0, Math.sin(t * 2.6)) * 0.07, Math.cos(t * 2.6) * 0.11)),
  };
}
