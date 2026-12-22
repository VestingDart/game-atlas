import { castle, dragon, giantTree, windmill } from '../../engine/models';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { erdtree } from './erdtree';
import { caelid, farumAzula, forge, gransax, rayaLucaria, stormveil, volcanoManor } from './landmarks';
import { grazers, turtle } from './life';

const LIGHT = '#ffbf5a';

/** Leyndell: two walled terraces of pale stone and gilt domes in the shade of the tree. */
function leyndell(ctx: WorldCtx): void {
  const cx = 1.5;
  const cz = -13.5;
  const y = ctx.h(cx, cz);
  const k = ctx.kit('#a8966c');
  const arc = (r: number, a0: number, a1: number, n: number) => Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [Math.sin(a) * r, Math.cos(a) * r] as const;
  });
  k.wall(arc(6.8, 0, 360, 28).slice(0, -1), 1.0, 0.36, { closed: true, c: '#9c8a62', merlon: 0.14 });
  arc(6.8, 0, 360, 14).slice(0, -1).forEach(([x, z], i) => {
    k.tower(0.36, i % 2 ? 1.5 : 2.0, { x, z, c: '#a8966c', n: 9, merlons: 6 });
    if (i % 2 === 0) k.ball(0.36, { x, z, y: 2.0, half: true, c: '#c99524', squash: 1.25, glow: 0.12, n: 10 });
  });
  // the gate
  k.at({ z: 6.8 }, () => {
    k.box(1.9, 2.0, 0.8, { c: '#a8966c' }).box(0.7, 1.15, 0.86, { c: '#2b2012', ao: 0 });
    for (const s of [-1, 1]) k.tower(0.42, 2.7, { x: s * 1.1, n: 10 }).ball(0.44, { x: s * 1.1, y: 2.7, half: true, squash: 1.5, c: '#d29d28', glow: 0.15, n: 10 });
  });
  // inner terrace
  k.at({ z: -0.6 }, () => {
    k.slab(arc(4.3, -125, 125, 16), 0.9, { c: '#8d7c58' });
    k.wall(arc(4.25, -125, 125, 16), 1.35, 0.18, { c: '#b09d72', merlon: 0.1 });
    for (let i = 0; i < 12; i++) k.box(0.7, 0.07, 0.28, { y: i * 0.072, z: 5.6 - i * 0.12, c: '#c0ad80' });
  });
  ctx.mesh(k, { x: cx, y: y - 0.1, z: cz }, { glow: 2 });

  const h = ctx.kit('#c4b58e');
  const rnd = ctx.rnd;
  const house = (x: number, z: number, y0: number, s: number) => {
    const tall = 0.45 + rnd() * 0.5;
    h.at({ x, y: y0, z, ry: (Math.atan2(x, z) * 180) / Math.PI, s }, () => {
      h.box(0.62, tall, 0.5, { c: rnd() > 0.5 ? '#c4b58e' : '#ad9c75' });
      h.roof(0.72, 0.3, 0.6, { y: tall, c: rnd() > 0.7 ? '#b9861f' : '#6f6552' });
      h.windows(0.4, tall * 0.5, 2, 1, { y: tall * 0.25, z: 0.26, c: LIGHT, size: 0.08 });
    });
  };
  for (let i = 0; i < 120; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 4.6 + rnd() * 1.7;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (Math.abs(x) < 0.8 && z > 0) continue;
    house(x, z, 0, 0.82);
  }
  for (let i = 0; i < 46; i++) {
    const a = ((rnd() - 0.5) * 220 * Math.PI) / 180;
    const r = 2.9 + rnd() * 1.0;
    house(Math.sin(a) * r, Math.cos(a) * r - 0.6, 0.9, 0.78);
  }
  // great domed halls
  for (const [x, z, s, y0] of [[-3.0, 1.7, 1, 0.9], [3.2, 1.5, 0.9, 0.9], [-4.9, -2.4, 0.75, 0], [5.1, -2.2, 0.8, 0], [0, 3.35, 0.7, 0.9]] as const) {
    h.at({ x, z, y: y0, s }, () => {
      h.cyl(0.85, 0.95, 1.1, { n: 12, c: '#c9ba92' }).cyl(0.62, 0.7, 0.6, { y: 1.1, n: 12, c: '#b5a47c' });
      h.ball(0.66, { y: 1.7, half: true, squash: 1.1, c: '#d5a12c', glow: 0.2 }).spire(0.08, 0.8, 6, { y: 2.35, c: '#ffcc55', glow: 0.7 });
      h.windows(0.9, 0.5, 5, 1, { y: 0.35, z: 0.93, c: LIGHT, size: 0.09 });
    });
  }
  ctx.mesh(h, { x: cx, y: y - 0.05, z: cz }, { glow: 3, gloss: 0.1 });
}

const build: SceneBuilder = (ctx) => {
  erdtree(ctx, 1.5, ctx.h(1.5, -15.5), -15.5);
  leyndell(ctx);
  gransax(ctx, 9.6, -8.6);
  stormveil(ctx, -16, 15.2);
  rayaLucaria(ctx, -24.3, -3.4);
  volcanoManor(ctx, -34.6, -14.6);
  forge(ctx, 23, -30);
  caelid(ctx);
  farumAzula(ctx, 45, 13.5, -6);
  turtle(ctx);

  // ---- Schloss Rotmähne: red banners and the fires of the festival
  {
    const x = 33;
    const z = 30;
    const y = ctx.h(x, z);
    ctx.mesh(castle({ r: 2.2, h: 1.15, towers: 7, c: '#8a6a52', roof: '#57221a', keep: 1.25, lights: LIGHT }), { x, y: y - 0.15, z, ry: 20 }, { glow: 3 });
    const b = ctx.kit('#a8231a');
    b.ring(6, 2.4, (k) => k.cyl(0.04, 0.05, 2.3, { c: '#3a2a20', n: 5 }).box(0.62, 0.85, 0.04, { x: 0.33, y: 1.4, c: '#a8231a', glow: 0.18, ao: 0 }));
    ctx.mesh(b, { x, y: y - 0.1, z }, { glow: 2, thin: 0.6 });
    ctx.fire({ x: x - 2.9, z: z - 1.4, size: 0.55 });
    ctx.fire({ x: x + 1.2, z: z + 3.0, size: 0.55 });
  }

  // ---- Divine towers and their long bridges over the inner sea
  const tower = (x: number, z: number, land: [number, number]) => {
    const base = -3;
    const k = ctx.kit('#77705f');
    k.cyl(1.0, 1.7, 7, { y: base, n: 10, smooth: false, c: '#5f584b' }).cyl(0.78, 1.0, 7.6, { y: base + 7, n: 10, smooth: false });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.box(0.28, 8.4, 0.34, { x: Math.sin(a) * 0.95, z: Math.cos(a) * 0.95, y: base + 6, ry: (a * 180) / Math.PI, top: 0.7, c: '#857d6a' });
    }
    k.cyl(1.5, 1.05, 0.5, { y: base + 14.6, n: 10, c: '#8a8270' });
    k.ring(8, 1.2, (q) => q.box(0.16, 0.9, 0.16, { y: base + 15.1 }));
    k.cyl(1.35, 1.35, 0.2, { y: base + 16, n: 10 }).cone(1.15, 1.6, { y: base + 16.2, n: 10, c: '#4a4438' });
    k.ball(0.22, { y: base + 17.9, c: '#ffca5a', glow: 1, n: 8 });
    ctx.mesh(k, { x, z }, { glow: 2.6 });
    // bridge with arches to the shore
    const dx = land[0] - x;
    const dz = land[1] - z;
    const len = Math.hypot(dx, dz);
    const deck = Math.max(2.4, ctx.h(...land) + 0.3);
    const b = ctx.kit('#8a8270');
    b.box(0.6, 0.22, len, { y: deck, z: len / 2 });
    for (const s of [-1, 1]) b.box(0.08, 0.16, len, { x: s * 0.28, y: deck + 0.22, z: len / 2 });
    for (let d = 1.6; d < len - 0.6; d += 1.5) b.box(0.42, deck + 2.6, 0.36, { y: -2.6, z: d, top: 0.8, c: '#6d6658' }).hoop(0.62, 0.09, { x: 0, y: deck - 0.66, z: d + 0.75, arc: 180, ry: 90, c: '#7d7564' });
    ctx.mesh(b, { x, z, ry: (Math.atan2(dx, dz) * 180) / Math.PI });
  };
  tower(-4.5, 7.5, [-10.5, 10]);
  tower(27, -3.5, [28, 5.5]);

  // ---- Miquellas Haligbaum on its island
  {
    const x = -3;
    const z = -45.5;
    const y = ctx.h(x, z);
    const tree = giantTree({ h: 9, r: 4.6, bark: '#b3a488', leaf: '#5e5a34', leafTip: '#b4a86a', seed: 9, glow: 0.12, limbs: ctx.near ? 9 : 6, leaves: ctx.near ? 0.9 : 0.4 });
    ctx.mesh(tree.wood, { x, y: y - 0.2, z }, { glow: 1 });
    ctx.mesh(tree.crown, { x, y: y - 0.2, z }, { glow: 0.6, leaf: 1 });
    ctx.glow({ x, y: y + 7, z, size: 7, color: '#e8dc9a', power: 0.14 });
    const k = ctx.kit('#cfc4a4');
    k.ring(9, 2.7, (q, i) => q.tower(0.22, 0.8 + (i % 3) * 0.35, { n: 8, roof: 0.45, roofC: '#b08a3a' }), 0, 360);
    ctx.mesh(k, { x, y: y - 0.3, z });
  }

  // ---- ruins: Liurnia's drowned halls, the church in Limgrave
  {
    const k = ctx.kit('#8d948c');
    const col = (x: number, z: number, h: number) => k.cyl(0.13, 0.17, h, { x, z, n: 7, y: -0.3 }).box(0.42, 0.12, 0.42, { x, z, y: h - 0.3 });
    for (const [x, z, ry] of [[-31, 6, 15], [-36, 0, -30], [-19, 6.5, 60], [-28, 10.5, 0], [-37, -5, 40], [-16.5, 1.5, -15]] as const) {
      k.at({ x, z, y: Math.max(0, ctx.h(x, z)), ry }, () => {
        for (let i = 0; i < 4; i++) col(i * 0.65 - 1, 0, 0.7 + ((i * 7) % 4) * 0.32);
        k.hoop(0.62, 0.11, { x: 1.9, y: 0.5, arc: 180 }).box(0.26, 1.2, 0.3, { x: 1.28, y: -0.3 }).box(0.26, 0.9, 0.3, { x: 2.52, y: -0.3 });
        col(-1.2, 1.1, 0.55);
      });
    }
    // the causeway to the academy
    for (let i = 0; i < 11; i++) if (i !== 4 && i !== 7) k.box(0.55, 0.5, 0.95, { x: -23.6 + Math.sin(i * 0.5) * 0.4, z: -1.2 + i * 1.05, y: -0.15, c: '#7c827a' });
    ctx.mesh(k, {});
    if (ctx.near) for (const [x, z] of [[-33, 7], [-25, 9], [-17, 3], [-36, -3], [-27, 2]] as const) ctx.plume({ x, z, y: 0.3, color: '#a9c2c4', n: 12, size: [2.2, 3.4], height: 0.7, spread: 2.6, life: 16, alpha: 0.2, drift: [1.5, 0.3] });

    const c = ctx.kit('#9a9478');
    c.box(0.18, 1.3, 2.2, { x: -0.7 }).box(0.18, 0.9, 1.4, { x: 0.7, z: -0.4 }).extrude([[-0.8, 0], [0.8, 0], [0.8, 1.2], [0, 1.95], [-0.8, 1.2]], 0.18, { z: -1.1 });
    c.box(0.3, 0.45, 0.06, { y: 0.55, z: -0.99, c: LIGHT, glow: 0.9 });
    ctx.mesh(c, { x: -3.2, z: 27.5, ry: 25, ground: true, y: -0.1 }, { glow: 2.5 });
    ctx.fire({ x: -3, z: 28.2, size: 0.28, color: '#ffcf4a' });
  }

  // ---- Weeping peninsula: Castle Morne at the southern cliff
  ctx.mesh(castle({ r: 1.2, h: 0.7, towers: 5, c: '#7d7a6c', roof: '#3c4238', keep: 0.9, lights: LIGHT }), { x: -12, z: 44, ground: true, y: -0.1 }, { glow: 3 });

  // ---- villages and windmills of Altus
  for (const [x, z, ry] of [[-10, -23, 140], [-12.5, -25, 165], [-8, -25.5, 120]] as const) {
    const m = windmill(ctx.air, { h: 2.4, c: '#b7a279', roof: '#6b4a1e', sail: '#d8c48e', speed: 0.5 });
    ctx.pose(m.object, { x, z, ry, ground: true });
    ctx.put(m.object, true);
    ctx.tick(m.tick);
  }
  ctx.town({ x: -10.5, z: -23, r: 2.6, n: 14, style: 'medieval', size: 0.55, lights: LIGHT });
  ctx.town({ x: -13, z: 27, r: 1.4, n: 7, style: 'medieval', size: 0.5, lights: LIGHT });

  // ---- golden points of grace show the way
  {
    const spots: [number, number][] = [[-6, 24], [-14, 17.5], [6, 20], [-20, 9], [-22, -12], [-14, -10], [10, -27], [20, 24], [-9, 36], [29, -30]];
    const k = ctx.kit('#ffcc4d');
    k.spire(0.07, 0.7, 4, { glow: 1, y: 0.05 }).ball(0.1, { glow: 1, n: 8 });
    ctx.instances(k, spots.map(([x, z]) => ({ x, z })), { glow: 4, flicker: 0.3, noHaze: true });
    if (ctx.near) for (const [x, z] of spots) ctx.glow({ x, z, y: 0.3, ground: true, size: 1.1, color: '#ffbe3a', power: 0.55, pulse: 0.3 });
  }

  grazers(ctx);

  // ---- growth
  ctx.plant('broad', { mask: 'green', n: 2600, size: [0.45, 1.0], tint: ['#ffffff', '#dfe6b0', '#b9c98e'] });
  ctx.plant('golden', { mask: 'gold', n: 2200, size: [0.45, 1.05], tint: ['#ffffff', '#ffd890', '#e0b060'] });
  ctx.plant('spruce', { mask: 'marsh', n: 700, size: [0.4, 0.85], tint: ['#cfe4e4'] });
  ctx.plant('bush', { n: 900, size: [0.3, 0.7], area: (x, z) => (z > 13 && x < 12 ? 0.8 : 0), tint: ['#ffffff', '#d8d890'] });
  ctx.plant('dead', { n: 420, size: [0.6, 1.5], area: (x, z) => (x > 15 && z > 4 ? 1 : 0), tint: ['#b0756a', '#8a5a52'] });
  ctx.plant('snowpine', { n: 500, size: [0.4, 0.85], maxSlope: 0.8, area: (x, z) => (x > 13 && z < -20 && ctx.h(x, z) < 11 && Math.hypot(x - 23, z + 30) > 3.5 ? 1 : 0) });
  ctx.plant('boulder', { n: 500, size: [0.15, 0.55], maxSlope: 1.3, area: (x, z) => (Math.hypot(x - 1.5, z + 13.5) > 8 ? 1 : 0), tint: ['#ffffff', '#c9bca4'] });
  ctx.plant('reed', { n: 900, size: [0.4, 0.75], area: (x, z) => (x < -13 && z > -8 && z < 13 ? 1 : 0), tint: ['#b7d0c4'] });

  ctx.clouds({ y: 3.2, n: 5, reach: 58, size: 0.7, alpha: 0.34, hole: 0.72, color: '#e8dfc8' });
  ctx.clouds({ y: 21, n: 6, reach: 72, size: 0.9, alpha: 0.32, hole: 0.55, color: '#f0d9a8' });
  // clouds lie in the pit at the heart of the land
  if (ctx.near) for (const [x, z] of [[-2, 3], [8, 5], [16, -4], [4, 10], [30, -5], [42, -6]] as const) ctx.plume({ x, z, y: 0.4, color: '#d9d3c2', n: 12, size: [4, 6.5], height: 0.7, spread: 3, life: 26, alpha: 0.2, drift: [2, 0.4] });
  ctx.birds({ x: -15, y: 11, z: 16, n: 16, r: 6, color: '#35322e' });

  // ---- Agheel circles over the lake
  const d = dragon(ctx.air, { s: 4.6, c: '#4a3a30', wing: '#6a3a28', glow: '#ff7a1a' });
  ctx.put(d.object, true);
  ctx.tick(d.tick);
  ctx.travel(d.object, [[-32, 9, 4], [-22, 10.5, 16], [-8, 9, 22], [-10, 11, 9], [-20, 12, 2], [-33, 10, -6]], { speed: 2.8, bank: 0.5 });
};
export default build;
