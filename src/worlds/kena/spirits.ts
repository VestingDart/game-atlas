/**
 * "Samenlinge", little spirits of our own: pear-shaped seed bodies in pale mint and apricot, a leaf
 * sprouting from the head, rosy cheeks and small dot eyes. They sit everywhere, some of them hop.
 */
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

function seedling(ctx: WorldCtx, body: string, topper: 'leaf' | 'twin' | 'blossom'): Kit {
  const k = ctx.kit(body);
  // pear body, broad at the bottom, lifted on two stubby feet
  k.lathe([[0.05, 0.08], [0.34, 0.16], [0.4, 0.34], [0.32, 0.56], [0.2, 0.74], [0.09, 0.86], [0.01, 0.9]], { n: 11, smooth: true, glow: 0.22, ao: 0.25 });
  for (const s of [-1, 1]) {
    k.ball(0.11, { x: s * 0.17, z: 0.08, c: '#7a5a3a', squash: 0.7, n: 7 });
    k.ball(0.04, { x: s * 0.12, y: 0.47, z: 0.34, c: '#2a1c18', ao: 0, n: 6 });
    k.ball(0.05, { x: s * 0.23, y: 0.37, z: 0.31, c: '#ff8a7a', ao: 0, n: 6, squash: 0.6 });
  }
  const leaf = (dx: number, c: string) => {
    k.tris([[0, 0.98, 0], [dx * 0.2, 1.14, 0.12], [dx * 0.48, 1.16, 0], [0, 0.98, 0], [dx * 0.48, 1.16, 0], [dx * 0.2, 1.14, -0.12]], { c, ao: 0, glow: 0.3 });
  };
  k.tube([[0, 0.86, 0], [0.03, 1.0, 0]], 0.025, { c: '#4a7a34', n: 4 });
  if (topper === 'leaf') leaf(1, '#7ac84a');
  if (topper === 'twin') {
    leaf(1, '#58b868');
    leaf(-1, '#8ed060');
  }
  if (topper === 'blossom') {
    for (let i = 0; i < 5; i++) k.ball(0.1, { x: Math.sin(i * 1.256) * 0.12 + 0.03, z: Math.cos(i * 1.256) * 0.12, y: 0.95, c: '#ffb0c8', glow: 0.35, squash: 0.45, ao: 0, n: 7 });
    k.ball(0.07, { x: 0.03, y: 0.99, c: '#ffd860', glow: 0.8, ao: 0, n: 6 });
  }
  return k;
}

/** `sits`: x, z, height above ground, size. `hoppers` move in little arcs. */
export function seedlings(ctx: WorldCtx, sits: [number, number, number, number][], hoppers: [number, number, number, number][]): void {
  const kinds = [seedling(ctx, '#e8f4d8', 'leaf'), seedling(ctx, '#c8ecd8', 'twin'), seedling(ctx, '#ffe0b8', 'blossom')];
  kinds.forEach((kit, kind) => {
    const still = sits.filter((_, i) => i % 3 === kind).map(([x, z, y, s]) => ({ x, z, y, s, ry: (ctx.rnd() - 0.5) * 110 }));
    if (still.length) ctx.instances(kit, still, { glow: 1.5, paint: 0.35 });
    const jump = hoppers.filter((_, i) => i % 3 === kind);
    if (!jump.length) return;
    const mesh = ctx.instances(kit, jump.map(([x, z, y, s]) => ({ x, z, y, s })), { glow: 1.5, paint: 0.35 });
    mesh.frustumCulled = false;
    const M = new Matrix4();
    const Q = new Quaternion();
    const V = new Vector3();
    const S = new Vector3();
    const UP = new Vector3(0, 1, 0);
    const base = jump.map(([x, z, y]) => ctx.h(x, z) + y);
    ctx.tick((t) => {
      jump.forEach(([x, z, , s], i) => {
        const u = (t * 1.3 + i * 0.77 + kind) % 2.4;
        const up = u < 1 ? Math.sin(u * Math.PI) : 0;
        const squash = u >= 1 && u < 1.25 ? Math.sin(((u - 1) / 0.25) * Math.PI) * 0.2 : 0;
        V.set(x, base[i]! + up * s * 1.1, z);
        Q.setFromAxisAngle(UP, Math.sin(Math.floor((t * 1.3 + i * 0.77 + kind) / 2.4) * 2.1 + i) * 1.1);
        S.set(s * (1 + squash), s * (1 - squash + up * 0.1), s * (1 + squash));
        mesh.setMatrixAt(i, M.compose(V, Q, S));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });
}
