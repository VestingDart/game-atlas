import { Group } from 'three';
import { boat, bridge, castle, dragon, lighthouse, sailship, statue, windmill } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { abyss } from './abyss';

const WARM = '#ffbf6a';
const RED = '#a62a22';
const STONE = '#b4a78e';
const WOOD = '#5b4030';

const ring = (rx: number, rz: number, n: number, from = 0) => Array.from({ length: n }, (_, i) => [Math.sin(((i + from) / n) * 6.283) * rx, Math.cos(((i + from) / n) * 6.283) * rz] as const);

/** Banner pole with a crimson cloth. */
const banner = (ctx: WorldCtx, x: number, z: number, h = 1.4, y = 0) => ctx.kit(WOOD).cyl(0.03, 0.04, h, { n: 4 }).box(0.45, h * 0.45, 0.03, { c: RED, x: 0.25, y: h * 0.52, ao: 0 });

function hernand(ctx: WorldCtx): void {
  // Hernand Castle on its hill
  const y = ctx.h(-22, 5);
  const k = ctx.kit('#bdb29a');
  k.slab([[-2.9, -2.2], [2.7, -2.4], [3.1, 1.4], [0.8, 2.6], [-2.6, 1.9]], 0.6, { c: '#8a8270' });
  k.at({ y: 0.55 }, () => {
    k.add(castle({ r: 2.5, h: 0.95, towers: 7, c: '#c4b79c', roof: '#7a2e26', keep: 0.95, lights: WARM }).build());
    k.tower(0.42, 3.6, { x: -1.0, z: -0.9, c: '#c4b79c', n: 10, roof: 1.4, roofC: '#7a2e26' });
    k.windows(0.4, 1.6, 1, 3, { x: -1.0, z: -0.46, y: 1.4, c: WARM });
    k.box(1.6, 0.9, 0.8, { x: 0.9, z: -0.7, c: '#b3a68c' }).roof(1.75, 0.65, 0.98, { x: 0.9, z: -0.7, y: 0.9, c: '#8c362a' });
  });
  ctx.mesh(k, { x: -22, y: y - 0.2, z: 5, s: 1.12 }, { glow: 3 });
  if (!ctx.near) return;
  ctx.mesh(banner(ctx, 0, 0, 1.5), { x: -20.6, z: 8, y: -0.05, ground: true });
  ctx.mesh(banner(ctx, 0, 0, 1.5), { x: -23.4, z: 7.9, y: -0.05, ground: true });
  // the village below
  ctx.town({ x: -24, z: 11.2, r: 2.6, n: 34, style: 'medieval', size: 0.56, lights: WARM });
  const c = ctx.kit('#c4b79c');
  c.box(0.8, 0.9, 1.4).roof(1.5, 0.6, 1.0, { y: 0.9, c: '#7a2e26', ry: 90 }).box(0.5, 2.0, 0.5, { z: 0.85 }).spire(0.42, 0.9, 4, { z: 0.85, y: 2.0, ry: 45, c: '#7a2e26' }).windows(0.3, 0.6, 1, 2, { z: 1.11, y: 0.9, c: WARM });
  ctx.mesh(c, { x: -23.6, z: 10.6, ry: 30, ground: true, y: -0.1 }, { glow: 3 });
  ctx.mesh(bridge(2.6, { h: 0.55, w: 0.55, c: '#9a8f78' }), { x: -28.2, z: 8.2, y: 0.05, ry: 20 });
  const mill = windmill(ctx.air, { h: 1.9 });
  ctx.pose(mill.object, { x: -19.2, z: 11.5, y: ctx.h(-19.2, 11.5) - 0.05, ry: -30 });
  ctx.put(mill.object, true);
  ctx.tick(mill.tick);
}

function camp(ctx: WorldCtx): void {
  // Howling Hill: tents, palisade and the big fire of the Greymanes
  const y = ctx.h(-30, 14);
  const k = ctx.kit(WOOD);
  for (const [x, z] of ring(1.9, 1.7, 34, 0.5)) if (!(z > 1.3 && Math.abs(x) < 0.7)) k.cyl(0.02, 0.09, 0.66, { x, z, y: -0.12, n: 5, c: '#6b4a32' });
  for (const [x, z, ry, s, c] of [[-0.9, -0.5, 30, 1, '#d8ccb0'], [0.8, -0.8, -20, 1.15, '#8f2a22'], [1.0, 0.45, 70, 0.8, '#cbbd9c'], [-1.0, 0.65, -60, 0.8, '#b9a884']] as const)
    k.at({ x, z, ry, s }, () => k.roof(0.85, 0.66, 0.8, { c }).box(0.02, 0.4, 0.3, { x: 0.43, c: '#2a1c16', ao: 0 }).beam([-0.5, 0.66, 0], [0.5, 0.66, 0], 0.04, { c: '#4a3424' }));
  k.at({ x: 0.2, z: -1.3 }, () => k.cyl(0.03, 0.04, 2.0, { n: 5 }).box(0.62, 0.9, 0.03, { c: RED, x: 0.34, y: 1.05, ao: 0 }).box(0.3, 0.3, 0.04, { c: '#d8d2c4', x: 0.34, y: 1.4, z: 0.01, rz: 45, ao: 0 }));
  ctx.mesh(k, { x: -30, y, z: 14 });
  ctx.fire({ x: -30, z: 14.1, size: 0.3 });
  if (ctx.near) {
    ctx.plume({ x: -30, z: 14.1, y: y + 0.5, color: '#b9aea0', n: 12, height: 3.6, size: [0.2, 1.1], alpha: 0.3 });
    // Calphade: the woodcutters
    const w = ctx.kit(WOOD);
    w.box(1.3, 0.55, 0.8, { c: '#7a5a3c' }).roof(1.55, 0.6, 1.05, { y: 0.55, c: '#4a3526' }).windows(0.7, 0.25, 2, 1, { y: 0.18, z: 0.41, c: WARM });
    for (let i = 0; i < 9; i++) w.tube([[1.3, 0.09 + Math.floor(i / 4) * 0.15, -0.5 + (i % 4) * 0.22 + Math.floor(i / 4) * 0.11], [2.3, 0.09 + Math.floor(i / 4) * 0.15, -0.5 + (i % 4) * 0.22 + Math.floor(i / 4) * 0.11]], 0.09, { c: '#8d6a44', n: 6 });
    w.box(0.6, 0.35, 0.5, { x: -1.3, z: 0.6, c: '#6b4c34' }).roof(0.75, 0.3, 0.66, { x: -1.3, z: 0.6, y: 0.35, c: '#4a3526' });
    ctx.mesh(w, { x: -31, z: -3, ry: 20, ground: true, y: -0.05 }, { glow: 3 });
    ctx.fire({ x: -30.4, z: -1.8, size: 0.25 });
  }
}

function pailune(ctx: WorldCtx): void {
  const y = ctx.h(-6, -33);
  const k = ctx.kit('#77767a');
  k.wall(ring(2.1, 1.7, 9, 0.5), 0.65, 0.22, { closed: true, c: '#6a6a70' });
  for (const [x, z] of ring(2.1, 1.7, 9, 0.5)) k.tower(0.26, 1.15, { x, z, c: '#6a6a70', n: 8, roof: 0.45, roofC: '#e4ebee' });
  // long hall of the Greymanes' homeland
  k.at({ z: -0.5 }, () => {
    k.box(2.1, 0.75, 1.0, { c: '#5f4536' }).roof(2.35, 1.05, 1.38, { y: 0.72, c: '#dfe7ea' }).windows(1.7, 0.35, 5, 1, { y: 0.2, z: 0.51, c: WARM });
    for (const s of [1, -1]) k.beam([s * 1.15, 1.7, 0], [s * 1.45, 2.25, 0], 0.09, { c: '#4a3526' });
    k.tower(0.34, 2.5, { x: -1.35, z: -0.3, c: '#6a6a70', n: 8, roof: 0.9, roofC: '#e4ebee' });
  });
  ctx.mesh(k, { x: -6, y: y - 0.15, z: -33, s: 1.15 }, { glow: 3 });
  ctx.town({ x: -6, z: -32.3, r: 1.7, n: 9, style: 'norse', size: 0.45, tint: ['#e2eaee', '#cdd8de'], lights: WARM });
  if (!ctx.near) return;
  ctx.fire({ x: -6, z: -31.2, size: 0.3 });
  ctx.weather({ kind: 'snow', amount: 0.8, x: -4, z: -34, reach: 32, height: 16, y: 2 });
}

function demeniss(ctx: WorldCtx): void {
  const cx = -1;
  const cz = -1;
  const y = ctx.h(cx, cz);
  const k = ctx.kit(STONE);
  const pts = ring(4.6, 4.2, 14, 0.5);
  k.wall(pts, 0.7, 0.24, { closed: true });
  pts.forEach(([x, z], i) => k.tower(0.29, i % 7 === 6 || i % 7 === 0 ? 1.7 : 1.2, { x, z, n: 9, roof: 0.45, roofC: '#4a5664' }));
  // gate to the south
  k.at({ z: 4.12 }, () => k.box(1.5, 1.25, 0.6).roof(1.65, 0.6, 0.8, { y: 1.25, c: '#4a5664' }).box(0.5, 0.75, 0.64, { c: '#2a201a', ao: 0 }));
  // the old civilisation under it all: a stepped hall with a tall spire
  k.at({ z: -0.7 }, () => {
    k.box(3.1, 0.35, 2.5, { c: '#8d826e' }).box(2.6, 0.35, 2.0, { y: 0.35, c: '#9a8f79' });
    k.at({ y: 0.7 }, () => {
      k.box(1.7, 1.2, 1.2, { c: '#cdbf9f' }).roof(1.9, 0.85, 1.45, { y: 1.2, c: '#3f4c5c' });
      k.tower(0.42, 3.0, { c: '#d6c9aa', n: 8, merlons: 6 });
      k.tower(0.27, 1.0, { y: 3.0, c: '#d6c9aa', n: 8, roof: 1.6, roofC: '#c9a04a' });
      for (const [x, z] of [[-1, 0.75], [1, 0.75], [-1, -0.75], [1, -0.75]] as const) k.tower(0.2, 2.0, { x, z, c: '#cdbf9f', n: 8, roof: 0.85, roofC: '#3f4c5c' });
      k.windows(1.3, 0.7, 4, 2, { y: 0.3, z: 0.62, c: WARM }).windows(0.3, 1.2, 1, 3, { y: 1.5, z: 0.44, c: WARM });
    });
  });
  // ancient pillars with a broken ring
  for (const s of [1, -1]) k.box(0.36, 2.3, 0.36, { x: s * 2.6, z: 1.2, top: 0.75, c: '#8d8476' }).box(0.4, 0.14, 0.4, { x: s * 2.6, z: 1.2, y: 1.7, c: '#a9ecff', glow: 1.4 });
  ctx.mesh(k, { x: cx, y: y - 0.1, z: cz }, { glow: 3 });
  ctx.town({ x: cx, z: cz + 0.4, r: 4, n: 110, style: 'medieval', size: 0.46, pattern: 'rings', lights: WARM, area: (x, z) => (Math.hypot(x - cx, (z - cz + 0.7) * 1.2) > 2.1 && Math.hypot((x - cx) / 4.2, (z - cz) / 3.8) < 1 ? 1 : 0) });
  ctx.town({ x: cx + 0.5, z: cz + 6, r: 1.6, n: 12, style: 'medieval', size: 0.45 });
  if (!ctx.near) return;
  for (const x of [-0.55, 0.55]) ctx.mesh(banner(ctx, 0, 0, 1.6), { x: cx + x * 2, z: cz + 4.8, ground: true });
  ctx.mesh(bridge(2.8, { h: 0.6, w: 0.6, c: '#9a8f78' }), { x: -8, z: -3.6, y: 0.05, ry: 8 });
  ctx.mesh(bridge(2.6, { h: 0.6, w: 0.6, c: '#9a8f78' }), { x: 1.3, z: 9, y: 0.05, ry: 75 });
}

/** A walking machine of Delesyia: brass boiler on four jointed legs. */
function walker(ctx: WorldCtx, path: [number, number, number][], offset: number): void {
  const g = new Group();
  ctx.put(g, true);
  const k = ctx.kit('#a8834a');
  k.ball(0.55, { y: 0.75, squash: 0.75, n: 12 }).box(0.55, 0.3, 0.45, { y: 1.05, z: 0.45, c: '#8a6a3c' }).box(0.34, 0.08, 0.04, { y: 1.16, z: 0.69, c: '#8ff0ff', glow: 2.5, ao: 0 });
  k.cyl(0.09, 0.11, 0.6, { y: 1.3, z: -0.25, c: '#4a4038', n: 7 }).hoop(0.34, 0.05, { y: 0.66, z: -0.55, c: '#5a4a38' });
  g.add(ctx.mesh(k, {}, { glow: 2.5, gloss: 0.25 }));
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
    const l = ctx.kit('#5a4c3c');
    l.tube([[0, 0, 0], [sx! * 0.42, 0.28, sz! * 0.22], [sx! * 0.55, -0.92, sz! * 0.34]], 0.075, { n: 5 }).ball(0.12, { x: sx! * 0.42, y: 0.18, z: sz! * 0.22, c: '#a8834a', n: 7 });
    const m = ctx.mesh(l, {});
    m.position.set(sx! * 0.3, 0.92, sz! * 0.25);
    g.add(m);
    return m;
  });
  if (ctx.near) ctx.tick((t) => legs.forEach((m, i) => (m.rotation.x = Math.sin(t * 2.6 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.22)));
  ctx.travel(g, path, { speed: 0.55, ground: true });
}

function delesyia(ctx: WorldCtx): void {
  const y = ctx.h(30, -3);
  const k = ctx.kit('#cbbfa6');
  // the great works: a domed engine hall with a turning gear tower
  k.box(2.6, 0.9, 1.6, { z: -0.8 }).ball(0.9, { x: -0.5, z: -0.8, y: 0.9, half: true, c: '#4f8a82', n: 14 }).spire(0.07, 0.7, 6, { x: -0.5, z: -0.8, y: 1.7, c: '#d9b25a' });
  k.windows(2.2, 0.5, 6, 1, { y: 0.22, z: 0.01, c: WARM });
  k.tower(0.42, 2.7, { x: 1.25, z: -0.8, n: 8, roof: 0.7, roofC: '#4f8a82' });
  for (const [x, h] of [[-1.9, 2.0], [-2.35, 1.6]] as const) k.cyl(0.14, 0.2, h, { x, z: -1.1, c: '#8c5a46', n: 8 }).cyl(0.18, 0.18, 0.12, { x, z: -1.1, y: h, c: '#4a3c38', n: 8 });
  ctx.mesh(k, { x: 30, y: y - 0.08, z: -3.2 }, { glow: 3 });
  const gear = ctx.kit('#c9a04a');
  gear.hoop(0.72, 0.1, { y: -0.72, n: 24 });
  for (let i = 0; i < 12; i++) gear.at({ rz: i * 30 }, () => gear.box(0.16, 0.22, 0.14, { y: 0.74 }));
  for (let i = 0; i < 4; i++) gear.at({ rz: i * 45 }, () => gear.box(1.4, 0.08, 0.08, { y: -0.04 }));
  const g = ctx.mesh(gear, { x: 31.25, y: y + 1.9, z: -3.52 }, { gloss: 0.35 });
  if (ctx.near) ctx.tick((t) => (g.rotation.z = t * 0.4));
  ctx.town({ x: 30, z: -2, r: 3.6, n: 52, style: ['italian', 'victorian'], size: 0.48, lights: WARM, area: (x, z) => (z > -2.6 || x < 27.8 ? 1 : 0) });
  ctx.mesh(lighthouse({ h: 2.6, c: '#e2d8c0', band: RED }), { x: 36.5, z: -7.5, ground: true, y: -0.1 }, { glow: 3 });
  if (!ctx.near) return;
  for (const x of [28.1, 27.65]) ctx.plume({ x, z: -4.3, y: y + 2.0, color: '#d8d2c8', n: 14, height: 4, size: [0.25, 1.3], alpha: 0.4, drift: [2, 0.4] });
  for (const [x, z] of [[25, -8], [26.5, 2.5]] as const) {
    const mill = windmill(ctx.air, { h: 2.2, sail: '#d9c9a0', blades: 6 });
    ctx.pose(mill.object, { x, z, y: ctx.h(x, z) - 0.05, ry: -20 });
    ctx.put(mill.object, true);
    ctx.tick(mill.tick);
  }
  walker(ctx, [[25, 0, -2], [23, 0, -7], [28, 0, -9], [27, 0, -5.5]], 0);
  walker(ctx, [[34, 0, 2], [29, 0, 4], [23, 0, 2.5], [27, 0, 0.5]], 0.4);
}

function desertLand(ctx: WorldCtx): void {
  const SAND = '#c88a5c';
  // a toppled giant and the colonnade of a forgotten city
  const k = ctx.kit(SAND);
  k.box(4.4, 0.3, 3.0, { c: '#a86a46' }).box(3.6, 0.3, 2.3, { y: 0.3, c: '#b87850' });
  for (let i = 0; i < 5; i++)
    for (const s of [1, -1]) {
      const h = [2.2, 1.4, 2.2, 0.7, 1.8][(i + (s > 0 ? 2 : 0)) % 5]!;
      k.cyl(0.17, 0.21, h, { x: -1.4 + i * 0.7, z: s * 0.85, y: 0.6, n: 8, c: '#d29a6a' });
      if (h > 1.7) k.box(0.48, 0.16, 0.48, { x: -1.4 + i * 0.7, z: s * 0.85, y: 0.6 + h });
    }
  k.box(1.9, 0.26, 0.45, { x: -0.7, z: -0.85, y: 2.95 });
  k.at({ x: 3.2, z: -0.4, ry: -20 }, () => k.box(0.5, 2.6, 0.55, { x: -0.85 }).box(0.5, 2.6, 0.55, { x: 0.85 }).box(2.5, 0.5, 0.65, { y: 2.6 }).box(1.2, 0.4, 0.5, { y: 3.1, c: '#b87850' }));
  ctx.mesh(k, { x: 5, z: 31, ry: 12, ground: true, y: -0.2 });
  ctx.mesh(statue({ h: 4.2, c: '#bd8058', base: '#8e5538', sword: true }), { x: 1.3, z: 27.6, ry: 25, rz: 9, ground: true, y: -0.9 });
  // Varnia: mud brick, awnings, palms around a well
  ctx.town({ x: -8, z: 34, r: 2.8, n: 36, style: 'arab', size: 0.54, lights: WARM, area: (x, z) => (Math.hypot(x + 8, z - 34) > 0.9 ? 1 : 0) });
  const v = ctx.kit('#d8b488');
  v.cyl(0.55, 0.6, 0.25, { n: 10 }).cyl(0.4, 0.4, 0.05, { y: 0.24, c: '#3f8a96', n: 10 });
  v.tower(0.3, 2.3, { x: -1.0, z: -1.0, n: 8, merlons: 5 }).ball(0.3, { x: -1.0, z: -1.0, y: 2.3, half: true, c: '#8f2a22', n: 10 });
  for (const [x, z, c] of [[0.9, 0.5, '#a62a22'], [-0.7, 0.9, '#d9a03c'], [0.5, -0.9, '#2f6a78']] as const) v.box(0.8, 0.05, 0.55, { x, z, y: 0.5, rz: 8, c }).cyl(0.02, 0.02, 0.5, { x: x - 0.35, z, n: 4, c: WOOD }).cyl(0.02, 0.02, 0.5, { x: x + 0.35, z, n: 4, c: WOOD });
  ctx.mesh(v, { x: -8, z: 34, ground: true, y: -0.04 });
  // bones and scattered ruins in the sand
  const b = ctx.kit('#e2d4ba');
  for (let i = 0; i < 6; i++) b.hoop(0.55 - Math.abs(i - 2) * 0.07, 0.05, { arc: 220, z: i * 0.34, y: -0.1 });
  b.tube([[0, 0.05, -0.4], [0, 0.6, 0.7], [0, 0.02, 2.3]], 0.07).rock(0.36, { z: -0.75, squash: 0.65 });
  ctx.mesh(b, { x: -6, z: 25, ry: 55, ground: true, s: 1.2 });
  if (!ctx.near) return;
  const r = ctx.kit('#b87850');
  r.cyl(0.14, 0.18, 1.2, { n: 7 }).cyl(0.14, 0.18, 0.6, { x: 0.55, z: 0.3, n: 7 }).box(0.9, 0.2, 0.24, { x: -0.6, z: 0.5, ry: 30 });
  for (const [x, z, ry] of [[-14, 26, 20], [12, 38, 80], [-26, 37, 10], [28, 29, 130], [-2, 23, 60]] as const) ctx.mesh(r, { x, z, ry, ground: true, y: -0.1 });
  // on top of the big table mountain: a watch fire
  ctx.mesh(ctx.kit('#a86a46').tower(0.4, 1.3, { n: 8, merlons: 6 }), { x: 17, z: 30, ground: true, y: -0.1 });
  ctx.fire({ x: 17, z: 30, y: 1.4, size: 0.35 });
  ctx.weather({ kind: 'sand', amount: 0.7, x: 0, z: 33, reach: 32, height: 5, y: 1.5 });
  for (const [x, z] of [[-13, 31], [9, 34], [23, 27]] as const) ctx.plume({ x, z, ground: true, color: '#d9855a', n: 9, height: 1.6, size: [0.5, 2.4], drift: [5, 1.5], alpha: 0.28 });
  ctx.plant('palm', { n: 40, size: [0.9, 1.5], area: (x, z) => (Math.hypot(x + 8, z - 34) < 4.4 && Math.hypot(x + 8, z - 34) > 1.2 ? 1 : 0) });
  ctx.plant('cactus', { n: 260, size: [0.5, 0.9], area: (x, z) => (z > 21 && Math.hypot(x - 5, z - 31) > 4 ? 1 : 0), maxSlope: 0.6 });
  ctx.plant('dead', { n: 240, size: [0.4, 0.9], area: (x, z) => (z > 13 && Math.hypot(x - 5, z - 31) > 4 ? 1 : 0) });
}

/** Hot air balloon with red and cream gores. */
function balloon(ctx: WorldCtx): void {
  const k = ctx.kit('#e6d8b8');
  const profile: [number, number][] = [[0.22, 0.75], [0.7, 1.25], [1.02, 1.9], [0.92, 2.45], [0.55, 2.82], [0.02, 2.98]];
  for (let i = 0; i < 12; i++) k.lathe(profile, { n: 1, sweep: 30, ry: i * 30, open: true, smooth: false, c: i % 2 ? '#e6d8b8' : '#a62a22' });
  k.box(0.42, 0.3, 0.42, { c: '#7a5634' });
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) k.beam([x * 0.19, 0.28, z * 0.19], [x * 0.16, 0.8, z * 0.16], 0.025, { c: WOOD });
  k.ball(0.08, { y: 0.55, c: '#ffb45a', glow: 2.5, n: 8 });
  const m = ctx.mesh(k, {}, { glow: 2.5 });
  ctx.travel(m, [[-30, 12, -2], [-20, 13, 14], [-8, 11.5, 18], [-14, 14, 0]], { speed: 0.5, bob: 0.25 });
}

const build: SceneBuilder = (ctx) => {
  hernand(ctx);
  camp(ctx);
  pailune(ctx);
  demeniss(ctx);
  delesyia(ctx);
  desertLand(ctx);
  abyss(ctx);
  balloon(ctx);

  // the dragon between the islands and the desert
  const d = dragon(ctx.air, { s: 5.2, c: '#2e1615', wing: '#8a261c', glow: '#ff7a2a' });
  ctx.put(d.object, true);
  ctx.tick(d.tick);
  ctx.travel(d.object, [[-18, 15, 22], [2, 17, 30], [24, 14, 20], [30, 19, 0], [14, 23, 6], [-6, 18, 12]], { speed: 3.2, bank: 0.5 });

  const ship = ctx.mesh(sailship({ s: 2.4 }), {});
  ctx.travel(ship, [[44, 0, -14], [47, 0, 0], [46, 0, 20], [49, 0, 8]], { speed: 0.4, bob: 0.04 });
  if (ctx.near) {
    ctx.mesh(sailship({ s: 1.7 }), { x: 39, z: -9.5, ry: 200 });
    for (const [x, z, ry] of [[37, -2, 40], [38.5, 1, 110]] as const) ctx.mesh(boat({ s: 1.2, sail: '#c9b48a' }), { x, z, ry });
    ctx.clouds({ y: 10, n: 6, reach: 22, size: 0.5, alpha: 0.3, hole: 0.3 });
    ctx.clouds({ y: 24, n: 6, reach: 70, alpha: 0.35, hole: 0.5 });
    ctx.birds({ x: -20, y: 9, z: 0, n: 12 });
    ctx.birds({ x: 8, y: 21, z: -10, n: 9, r: 9, color: '#e8e4da' });
  }

  ctx.plant('broad', { mask: 'broad', n: 5200, size: [0.45, 0.95], tint: ['#ffffff', '#d9e4b8', '#f0e0a8'] });
  ctx.plant('spruce', { mask: 'broad', n: 1300, size: [0.5, 0.95], area: (x) => (x < -26 ? 1 : 0) });
  ctx.plant('snowpine', { mask: 'snowpine', n: 3000, size: [0.45, 0.95] });
  ctx.plant('cypress', { n: 130, size: [0.6, 1], area: (x, z) => (x > 21 && z > -9 && z < 6 && Math.hypot(x - 30, z + 3) > 4 ? 1 : 0) });
  ctx.plant('boulder', { n: 380, size: [0.15, 0.55], maxSlope: 1.2, tint: ['#ffffff', '#c9a48a'] });
};
export default build;
