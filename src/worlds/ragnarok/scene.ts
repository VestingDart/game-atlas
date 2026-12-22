import type { SceneBuilder } from '../../engine/world';
import { REALM_BUILDERS, midgard } from './realms';
import { LEVEL, REALMS } from './shape';
import { underside, worldTree, type P3 } from './tree';

const build: SceneBuilder = (ctx) => {
  worldTree(ctx);

  // Midgard is the main block and already in place
  const u = ctx.kit(REALMS.main!.rock);
  underside(u, REALMS.main!, ctx.near);
  ctx.mesh(u);
  midgard(ctx);

  // the other eight hang in the branches and roots
  let i = 0;
  for (const [name, fill] of Object.entries(REALM_BUILDERS)) {
    const p = REALMS[name]!;
    const at = ctx.block(name, { x: p.x, y: p.y - LEVEL * p.s, z: p.z, s: p.s });
    const k = at.kit(p.rock);
    underside(k, p, ctx.near);
    at.mesh(k);
    fill(at);
    // each drifts a hand's breadth on its own
    const group = ctx.blockGroups.get(name)!.group;
    const y0 = group.position.y;
    const phase = i++ * 1.7;
    ctx.tick((t) => (group.position.y = y0 + Math.sin(t * 0.3 + phase) * 0.22));
  }

  // Sindri's house: a warm light on a bough between the realms
  {
    const [x, y, z]: P3 = [0, 20.5, -7.6];
    const b = ctx.kit('#3c4650');
    b.tube([[0, -5, -5.5], [0.5, -1.6, -2.4], [0, -0.7, 1]], (t) => 1.2 - t * 0.4, { n: 7 });
    for (const s of [1, -1]) b.tube([[s * 0.4, -2.4, -3.5], [s * 2.2, -1.1, -0.5], [s * 2.4, -0.3, 1.4]], (t) => 0.55 - t * 0.35, { n: 6 });
    b.box(6, 0.35, 4.2, { y: -0.35, c: '#6a4a30' });
    for (let j = 0; j < 7; j++) b.box(0.12, 0.6, 0.12, { x: -2.9 + j * 0.966, z: 2, c: '#4a3424' });
    b.box(5.9, 0.1, 0.1, { y: 0.58, z: 2, c: '#4a3424' });
    b.box(3.4, 1.8, 2.4, { x: -0.4, z: -0.4, c: '#7a5434' }).roof(4.3, 1.6, 3.4, { x: -0.4, z: -0.4, y: 1.7, c: '#4f6a5a' });
    b.box(1.6, 1.3, 1.6, { x: 2, z: -0.5, c: '#6a462c' }).roof(2.0, 0.9, 2.2, { x: 2, z: -0.5, y: 1.3, c: '#5a4634', ry: 90 });
    b.box(0.5, 1.5, 0.5, { x: -1.5, z: -0.7, y: 2.2, c: '#5a5a5e' });
    b.box(0.7, 1.15, 0.1, { x: -0.4, z: 0.83, c: '#ffc46a', glow: 0.7 }).windows(3, 0.6, 2, 1, { x: -0.4, y: 0.7, z: 0.82, c: '#ffcf70', size: 0.48 }).windows(1.1, 0.5, 2, 1, { x: 2, y: 0.55, z: 0.32, c: '#ffcf70', size: 0.34 });
    b.box(0.3, 0.4, 0.3, { x: 2.7, z: 1.8, y: 0.6, c: '#ffd080', glow: 1.2 });
    ctx.mesh(b, { x, y, z }, { glow: 2.6 });
    ctx.glow({ x, y: y + 1, z: z + 1.6, color: '#ffb050', size: 4.2, power: 0.45, pulse: 0.1 });
    ctx.plume({ x: x - 1.5, y: y + 3.8, z: z - 0.7, color: '#d8d0c8', n: 12, size: [0.35, 1.5], height: 2.6, drift: [2, 0.6], alpha: 0.45 });
  }

  ctx.clouds({ y: 1.5, n: 10, reach: 62, alpha: 0.6, hole: 0.55, size: 1.1, speed: 0.6 });
  ctx.clouds({ y: 33, n: 5, reach: 80, alpha: 0.22, hole: 0.75 });
  // Odin's ravens
  ctx.birds({ x: 0, y: 36, z: -8, n: 2, r: 15, size: 1.0, color: '#14141a' });
  ctx.birds({ x: -6, y: 22, z: 4, n: 7, r: 24, size: 0.55, color: '#1c2028' });
};
export default build;
