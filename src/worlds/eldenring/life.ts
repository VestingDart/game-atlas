import { Group, Mesh } from 'three';
import { solidMaterial } from '../../engine/materials';
import type { Kit } from '../../engine/kit';
import type { WorldCtx } from '../../engine/world';

/** A horse with rider, nose towards +z, about 1.4 tall. */
function rider(k: Kit, horse: string, man: string, glow: number): void {
  for (const [x, z] of [[-0.14, 0.28], [0.14, 0.32], [-0.14, -0.3], [0.14, -0.26]] as const) k.box(0.08, 0.45, 0.09, { x, z, c: horse, glow });
  k.tube([[0, 0.55, -0.4], [0, 0.6, 0], [0, 0.56, 0.36]], 0.19, { c: horse, n: 7, glow });
  k.tube([[0, 0.62, 0.32], [0, 0.95, 0.52], [0, 1.0, 0.68]], (t) => 0.13 - t * 0.06, { c: horse, n: 6, glow });
  k.tube([[0, 0.65, -0.4], [0, 0.55, -0.68]], 0.06, { c: man, n: 4, glow });
  k.box(0.24, 0.38, 0.2, { y: 0.72, c: man, glow }).ball(0.12, { y: 1.08, c: man, glow, n: 8 });
  k.cyl(0.018, 0.018, 1.3, { x: 0.22, y: 0.5, rz: -8, c: man, glow, n: 4 });
}

/** The golden Tree Sentinel on his patrol, and a spectral steed running through the grass. */
export function grazers(ctx: WorldCtx): void {
  const s = ctx.kit('#b8861c');
  rider(s, '#9a7018', '#d8a62c', 0.2);
  const sentinel = ctx.mesh(s, { s: 1.5 }, { glow: 2, gloss: 0.3 });
  ctx.travel(sentinel, [[-9, 0, 22], [-5, 0, 20.5], [-1.5, 0, 22.5], [-4, 0, 24.5], [-8, 0, 24]], { speed: 0.6, ground: true });
  if (!ctx.near) return;
  const t = ctx.kit('#6fd8ff');
  rider(t, '#7fe0ff', '#3f6f9a', 0.7);
  const torrent = ctx.mesh(t, {}, { glow: 1.6, opacity: 0.8, noHaze: true });
  ctx.travel(torrent, [[2, 0, 27], [12, 0, 29], [11, 0, 18], [4, 0, 17], [-1, 0, 31]], { speed: 3.2, ground: true, bob: 0.14 });
}

/** A walking mausoleum: an old stone creature carrying a chapel through the lake. */
export function turtle(ctx: WorldCtx): void {
  const root = new Group();
  const mat = solidMaterial(ctx.air, { glow: 2.6 });
  const b = ctx.kit('#6d6a5c');
  b.ball(1.0, { y: 0.9, half: true, squash: 0.75, c: '#5e5b4e', n: 14 });
  b.tube([[0, 1.0, 0.7], [0, 1.15, 1.35], [0, 1.0, 1.7]], (t) => 0.3 - t * 0.1, { n: 7 });
  b.box(0.8, 0.8, 0.9, { y: 1.55, c: '#8d8874' }).roof(1.0, 0.55, 1.1, { y: 2.35, c: '#4b463a', ry: 90 });
  b.tower(0.2, 1.3, { y: 1.6, z: -0.5, n: 8, roof: 0.6, roofC: '#4b463a' });
  b.windows(0.6, 0.4, 3, 1, { y: 1.75, z: 0.47, c: '#ffc45a' });
  root.add(new Mesh(b.build(), mat));
  const legs: Mesh[] = [];
  for (const [x, z] of [[-0.75, 0.6], [0.75, 0.6], [-0.75, -0.6], [0.75, -0.6]] as const) {
    const l = ctx.kit('#575446');
    l.cyl(0.22, 0.3, 1.1, { y: -1.0, n: 7, smooth: false });
    const m = new Mesh(l.build(), mat);
    m.position.set(x, 1.0, z);
    legs.push(m);
    root.add(m);
  }
  root.scale.setScalar(1.15);
  ctx.put(root, true);
  ctx.tick((t) => legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 1.1 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.25)));
  ctx.travel(root, [[-34, 0, 2], [-29, 0, 4], [-30, 0, 9], [-35, 0, 7]], { speed: 0.35, ground: true, bob: 0.06 });
}
