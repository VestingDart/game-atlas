import type { SceneBuilder } from '../../engine/world';
import { BONE, CORAL, DARK, LAMP, MUSTARD, RUST, TEAL, blueGate, colossus, dam, deepTown, drones, resort, roundBlock, spaceport } from './things';

const build: SceneBuilder = (ctx) => {
  colossus(ctx, -1, 1);
  deepTown(ctx);
  dam(ctx, 31, -10.6, 7.4, 6.7);
  spaceport(ctx, -2, -30);
  blueGate(ctx, -38.5, -5, 62);
  resort(ctx, -21.5, 29.5, -48);

  // ---- old church of the city, up to its door in sand
  {
    const k = ctx.kit('#c9a884');
    k.box(3.2, 3.4, 5.4, { c: '#cfae88' }).roof(3.7, 1.5, 5.8, { y: 3.4, c: '#a8553a' });
    k.box(1.0, 1.0, 0.1, { z: 2.72, y: 2.2, c: '#3a2f28' }).cyl(0.55, 0.55, 0.12, { rx: 90, z: 2.72, y: 2.9, c: '#8fb8b0', n: 12 });
    k.at({ x: 2.5, z: -1.8 }, (q) => {
      q.box(1.7, 9.4, 1.7, { c: '#bf9a74' });
      for (const y of [3.2, 6.2, 9.2]) q.box(1.95, 0.24, 1.95, { y, c: '#e0c8a4' });
      for (let i = 0; i < 4; i++) q.at({ ry: i * 90 }, () => q.box(0.7, 1.3, 0.08, { y: 7.2, z: 0.86, c: '#2e2722' }));
      q.spire(1.35, 2.1, 4, { y: 9.4, c: '#a8553a', ry: 45 }).beam([0, 11.3, 0], [0, 12.4, 0], 0.08, { c: DARK }).beam([-0.3, 12, 0], [0.3, 12, 0], 0.08, { c: DARK });
    });
    ctx.mesh(k, { x: 7, z: 19.5, y: -1.2, ry: 24, rz: 2.5, ground: true });
  }

  // ---- mountain village under the gate
  {
    const k = ctx.kit('#d8c3a0');
    for (const [x, z, w, d, h, ry] of [[-31, -9, 1.7, 2.2, 1.6, 20], [-28.4, -7.6, 1.5, 1.7, 1.3, 65], [-31.6, 1.6, 1.8, 2.3, 1.7, -30], [-29, 3.4, 1.4, 1.8, 1.4, 10], [-34, 3.6, 1.6, 2.0, 1.5, 50], [-26.4, -4.4, 1.3, 1.6, 1.3, 80], [-34, -12, 1.5, 1.9, 1.5, 35]] as const)
      k.at({ x, z, y: ctx.h(x, z) - 0.3, ry }, (q) => q.box(w, h + 0.3, d, { c: ['#d8c3a0', '#c9ab86', '#e0d2b8'][Math.floor(h * 10) % 3] }).roof(w * 1.16, w * 0.5, d * 1.1, { y: h + 0.3, c: '#a8553a' }).windows(w * 0.7, h * 0.4, 2, 1, { y: 0.8, z: d / 2 + 0.03, c: h > 1.45 ? LAMP : '#3a3530', glow: h > 1.45 ? 1.2 : 0 }));
    ctx.mesh(k, {}, { glow: 2.4 });
  }

  // ---- the half-buried town: rounded blocks, sunk and leaning
  {
    const kinds = [
      roundBlock(ctx.kit(), 3, 2.2, 4, CORAL),
      roundBlock(ctx.kit(), 2.4, 2.4, 3, MUSTARD),
      roundBlock(ctx.kit(), 4, 2, 2, TEAL),
      roundBlock(ctx.kit(), 2, 1.8, 6, RUST),
    ];
    const spots: [number, number, number, number, number, number][] = [
      // x, z, kind, turn, sink, lean
      [-13, -3, 0, 12, 0.5, 0], [-9, -9, 1, -25, 0.3, 0], [-3, -11, 3, 8, 0.6, 5], [5, -10, 0, 30, 0.9, -6], [11, -5, 2, -15, 0.4, 0],
      [13, 3, 1, 20, 1.1, 9], [-15, 5, 2, 75, 0.9, -8], [-11, 13, 1, 5, 0.6, 0], [8, 12, 0, -30, 1.4, 11], [-3, 15, 2, 4, 0.7, 0],
      [15, -11, 3, 40, 0.3, 0], [-17, -11, 1, 60, 1.2, 12], [3, 20, 1, -10, 0.8, -7], [-9, 21, 0, 22, 1.5, 0], [17, 10, 2, 100, 0.8, 0],
    ];
    const geos = kinds.map((k) => k.build());
    spots.forEach(([x, z, i, ry, sink, lean], n) => {
      if (!ctx.near && n % 2) return;
      ctx.mesh(geos[i]!, { x, z, ry, rz: lean, y: -sink, s: 1.05, ground: true }, { glow: 2.4 });
    });
    const k = ctx.kit('#b3a48a');
    for (let i = 0; i < 90; i++) {
      const a = ctx.rnd() * 6.283;
      const d = 4 + ctx.rnd() * 17;
      const x = Math.sin(a) * d;
      const z = 3 + Math.cos(a) * d * 0.8;
      const s = 0.25 + ctx.rnd() * 0.6;
      k.box(s * 1.6, s * 0.4, s, { x, z, y: ctx.h(x, z) - 0.08, ry: ctx.rnd() * 180, rz: (ctx.rnd() - 0.5) * 36, c: ['#b3a48a', '#8d7f6b', CORAL, '#c9bb9f'][i % 9 === 0 ? 2 : i % 2 ? 0 : 1] });
    }
    if (ctx.near) ctx.mesh(k, {});
  }

  // ---- broken elevated line across the city
  {
    const k = ctx.kit('#c4b59a');
    const deck = (from: number, to: number) => {
      for (let x = from; x < to; x += 4) {
        const z = 9 + Math.sin(x * 0.07) * 4;
        const z2 = 9 + Math.sin((x + 4) * 0.07) * 4;
        k.beam([x, 13.2, z], [x + 4, 13.2, z2], 0.9, { c: '#c4b59a' });
        k.beam([x, 13.62, z], [x + 4, 13.62, z2], 0.16, { c: CORAL });
      }
      for (let x = from; x <= to; x += 4) {
        const z = 9 + Math.sin(x * 0.07) * 4;
        const g = ctx.h(x, z) - 0.3;
        k.cyl(0.32, 0.55, 12.9 - g, { x, z, y: g, n: 7, c: '#a8997f' }).box(1.3, 0.4, 1.3, { x, z, y: 12.6, c: '#c4b59a' });
      }
    };
    deck(-38, -14);
    deck(14, 18);
    // fallen span
    k.beam([-14, 13.2, 9 + Math.sin(-14 * 0.07) * 4], [-9.5, 10, 8.4], 0.9).beam([10, 10, 14], [14, 13.2, 9 + Math.sin(1) * 4], 0.9);
    k.at({ x: -27, y: 13.7, z: 9 + Math.sin(-27 * 0.07) * 4, ry: 90 }, (q) => {
      for (let i = 0; i < 3; i++) q.box(1.1, 0.9, 2.5, { c: BONE, z: i * 2.65, top: 0.8 }).box(1.14, 0.18, 2.52, { c: MUSTARD, z: i * 2.65, y: 0.18 }).windows(1.9, 0.26, 5, 1, { x: 0.53, ry: 90, z: i * 2.65, y: 0.48, c: LAMP });
    });
    ctx.mesh(k, {}, { glow: 2.2 });
  }

  // ---- Stella Montis: domes and wings on the snow mountain
  {
    const x = -31;
    const z = -30;
    const k = ctx.kit(BONE);
    k.cyl(3, 3.4, 2.2, { n: 18 }).cyl(3.1, 3.1, 0.3, { c: CORAL, y: 1.5, n: 18 });
    k.ball(2.7, { y: 2.2, half: true, n: 18, c: '#e3dac6' });
    k.at({ y: 3.2, ry: 40, rx: -38 }, (q) => q.cyl(0.55, 0.7, 4, { c: DARK, n: 10 }).cyl(0.72, 0.72, 0.4, { c: MUSTARD, y: 3.6, n: 10 }));
    k.windows(2.4, 0.5, 6, 1, { y: 0.6, z: 3.32, c: LAMP });
    k.at({ x: 4.2, y: -1.4, z: 1.6, ry: -20 }, (q) => q.box(5, 2.2, 2.4, { c: '#d8d2c4' }).box(5.2, 0.24, 2.6, { y: 2.2, c: CORAL }).windows(4.4, 0.5, 9, 1, { y: 1.1, z: 1.22, c: '#a8e0ff' }));
    k.at({ x: -4, y: -1.6, z: 1.8, ry: 28 }, (q) => q.box(4, 2.2, 2.4, { c: '#d8d2c4' }).box(4.2, 0.24, 2.6, { y: 2.2, c: MUSTARD }).windows(3.4, 0.5, 7, 1, { y: 1.1, z: 1.22, c: '#a8e0ff' }));
    k.beam([-1.2, 5, -1.2], [-1.2, 8.6, -1.2], 0.1, { c: DARK }).ball(0.16, { x: -1.2, y: 8.5, z: -1.2, c: '#ff4a32', glow: 3, n: 6 });
    ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.4 }, { glow: 2.4 });
  }

  // ---- tracking dishes beside the launch site, slowly turning
  {
    const foot = ctx.kit('#a8997f').cyl(0.5, 0.9, 2.2, { n: 7 }).box(1.6, 0.4, 1.6, { c: DARK });
    const dish = ctx.kit(BONE);
    dish.at({ rx: 52 }, (q) => {
      q.lathe([[0.2, 0], [1.3, 0.3], [2.4, 1.0]], { n: 18, c: BONE, open: true });
      q.lathe([[2.4, 0.98], [1.3, 0.26], [0.2, -0.05]], { n: 18, c: '#8d8272', open: true });
      q.hoop(0.01, 0.01).tube(Array.from({ length: 19 }, (_, i) => [Math.sin((i / 18) * 6.283) * 2.4, 1, Math.cos((i / 18) * 6.283) * 2.4] as const), 0.09, { c: CORAL, n: 5 });
      for (let a = 0; a < 3; a++) q.beam([Math.sin(a * 2.09) * 2.3, 1, Math.cos(a * 2.09) * 2.3], [0, 2.4, 0], 0.07, { c: DARK });
      q.ball(0.22, { c: '#ff5a3c', y: 2.2, glow: 3, n: 6 });
    });
    const spots = [[8, -21], [-14, -22], [9, -39]] as const;
    ctx.instances(foot, spots.map(([x, z]) => ({ x, z, s: 1.1 })));
    const geo = dish.build();
    spots.slice(0, ctx.near ? 3 : 2).forEach(([x, z], i) => {
      const m = ctx.mesh(geo, { x, z, y: ctx.h(x, z) + 2.5, ry: i * 57 }, { glow: 3 });
      ctx.tick((t) => (m.rotation.y = i + t * 0.07 * (i % 2 ? 1 : -1)));
    });
  }

  // ---- turbines on the shore of the reservoir
  {
    const spots = [[13.6, -20], [45, -26], [45.4, -9]] as const;
    const mast = ctx.kit(BONE);
    for (const [x, z] of spots) {
      const g = ctx.h(x, z) - 0.2;
      mast.cyl(0.18, 0.4, 7.5, { x, z, y: g, n: 8 }).box(0.6, 0.5, 1.1, { x, z, y: g + 7.4, c: TEAL });
    }
    ctx.mesh(mast, {});
    const blade = ctx.kit(BONE);
    for (let a = 0; a < 3; a++) blade.at({ rz: a * 120 }, (q) => q.box(0.34, 3.2, 0.08, { top: 0.35, ao: 0 }).box(0.3, 0.45, 0.1, { y: 2.6, c: CORAL, ao: 0 }));
    const geo = blade.build();
    spots.forEach(([x, z], i) => {
      const m = ctx.mesh(geo, { x, z: z + 0.65, y: ctx.h(x, z) + 7.45 });
      ctx.tick((t) => (m.rotation.z = t * (1.1 + i * 0.13) + i));
    });
  }

  // ---- freighter aground in the bay
  {
    const x = -32.5;
    const z = 19.5;
    const k = ctx.kit(RUST);
    k.extrude([[-7, 1.9], [-5.6, 0], [4.6, 0], [6.2, 2.4]], 3, { c: RUST });
    k.box(12.4, 0.5, 3.1, { y: 1.9, x: -0.4, c: DARK });
    k.box(11.8, 0.28, 3.12, { y: 1.45, x: -0.3, c: MUSTARD });
    k.box(2.6, 1.6, 2.2, { x: -4.6, y: 2.4, c: BONE }).box(2, 0.9, 1.8, { x: -4.6, y: 4, c: BONE }).windows(1.6, 0.4, 5, 1, { x: -4.6, y: 4.2, z: 0.92, c: LAMP });
    k.cyl(0.5, 0.6, 1.8, { x: -5.2, y: 4.8, c: CORAL, n: 10 });
    for (let i = 0; i < 4; i++) k.box(1.6, 0.8, 1.9, { x: -2 + i * 1.9, y: 2.4, c: [TEAL, CORAL, '#8d7f6b', MUSTARD][i], ry: (i % 2) * 8 });
    k.beam([3, 2.4, 0], [3.4, 6.5, 0], 0.22, { c: DARK }).beam([3.4, 6.5, 0], [6.8, 3.4, 0.4], 0.12, { c: DARK });
    ctx.mesh(k, { x, z, y: ctx.h(x, z) - 0.9, ry: 24, rz: 7, rx: -5 }, { glow: 2.4 });
  }

  // ---- hydroponic domes at the edge of the swamp
  {
    const ribs = ctx.kit(BONE);
    const glass = ctx.kit('#bfeadf');
    for (const [x, z, r] of [[15.5, 24, 2.8], [19.5, 20, 1.9], [13, 29.5, 1.6]] as const) {
      const y = ctx.h(x, z) - 0.15;
      glass.ball(r, { x, z, y, half: true, n: 20 });
      ribs.cyl(r * 1.06, r * 1.08, 0.35, { x, z, y, n: 20, c: '#a8997f' });
      for (let a = 0; a < 6; a++) ribs.tube(Array.from({ length: 9 }, (_, i) => [x + Math.cos((a * Math.PI) / 6) * Math.cos((i / 8) * Math.PI) * r, y + Math.sin((i / 8) * Math.PI) * r, z + Math.sin((a * Math.PI) / 6) * Math.cos((i / 8) * Math.PI) * r] as const), 0.05, { c: BONE, n: 4 });
      for (let i = 0; i < 9; i++) ribs.crown(r * 0.2, { x: x + Math.sin(i * 2.4) * r * 0.55, z: z + Math.cos(i * 2.4) * r * 0.55, y: y + 0.2, c: i % 4 ? '#4f7a3a' : '#7fa046', n: 1 });
      ribs.ball(0.14, { x, z, y: y + r * 0.6, c: LAMP, glow: 2.4, n: 6 });
    }
    ctx.mesh(ribs, {}, { glow: 2.4 });
    ctx.mesh(glass, {}, { opacity: 0.25, gloss: 0.9, paint: 0 });
  }

  // ---- escape hatches with signal light on the surface
  for (const [x, z] of [[-3, 33], [10, -15], [-22, -12]] as const) {
    const y = ctx.h(x, z) - 0.1;
    const k = ctx.kit(TEAL);
    k.cyl(1.5, 1.7, 0.4, { n: 8, smooth: false, c: '#a8997f' }).box(1.4, 1.5, 1.4, { y: 0.4, top: 0.85 }).box(1.5, 0.22, 1.5, { y: 1.5, c: CORAL }).box(0.7, 0.9, 0.1, { y: 0.45, z: 0.68, c: LAMP, glow: 1.4 });
    ctx.mesh(k, { x, z, y }, { glow: 2.4 });
    ctx.beam({ x, z, y: 1.8, color: '#7fe8c8', height: 14, r: 0.28, power: 0.45 });
  }

  // ---- water towers and power pylons at the far edges
  {
    const k = ctx.kit(BONE);
    for (const [x, z] of [[8.5, 31], [12, 34.5]] as const) {
      const y = ctx.h(x, z) - 0.2;
      for (let a = 0; a < 4; a++) k.beam([x + Math.sin(a * 1.57 + 0.78) * 1.3, y, z + Math.cos(a * 1.57 + 0.78) * 1.3], [x, y + 4.6, z], 0.2, { c: DARK });
      k.lathe([[0.3, 3.6], [1.7, 4.6], [1.8, 5.8], [0.9, 6.5], [0.05, 6.6]], { x, z, y, n: 14 }).cyl(1.82, 1.82, 0.3, { x, z, y: y + 4.9, c: CORAL, n: 14 });
    }
    const line: [number, number][] = [[-34, -15], [-26, -17], [-17, -18], [-7, -19], [3, -18], [12.5, -14.5]];
    line.forEach(([x, z], i) => {
      const y = ctx.h(x, z) - 0.2;
      for (const s of [1, -1]) k.beam([x + s * 0.6, y, z], [x, y + 4, z], 0.1, { c: RUST });
      k.beam([x, y + 3.6, z - 0.9], [x, y + 3.6, z + 0.9], 0.1, { c: RUST });
      const n = line[i + 1];
      if (n) {
        const y2 = ctx.h(n[0], n[1]) - 0.2;
        for (const s of [0.8, -0.8]) k.tube(Array.from({ length: 9 }, (_, j) => [x + ((n[0] - x) * j) / 8, y + 3.6 + ((y2 - y) * j) / 8 - Math.sin((j / 8) * Math.PI) * 0.9, z + s + ((n[1] - z) * j) / 8] as const), 0.025, { c: DARK, n: 3 });
      }
    });
    ctx.mesh(k, {});
  }

  // ---- parasols and boats on the beach
  {
    const p = ctx.kit(BONE).cyl(0.03, 0.03, 0.9, { n: 4, c: '#8d7f6b' });
    for (let i = 0; i < 8; i++) p.at({ ry: i * 45, y: 0.78 }, (q) => q.face([[0, 0.3, 0], [-0.26, 0, 0.62], [0.26, 0, 0.62]], { c: i % 2 ? CORAL : BONE }));
    const list: { x: number; z: number; ry: number; s: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const x = -29 + ctx.rnd() * 9;
      const z = 19 + ctx.rnd() * 14;
      if (ctx.dry(x, z) && ctx.h(x, z) < 9.6) list.push({ x, z, ry: ctx.rnd() * 90, s: 1.1 });
    }
    ctx.instances(p, list.slice(0, 22), {}, true);
    const boat = ctx.kit(TEAL).extrude([[-1.1, 0.5], [-0.8, 0], [0.8, 0], [1.2, 0.6]], 0.8, { c: TEAL }).box(0.7, 0.4, 0.6, { x: -0.3, y: 0.5, c: BONE });
    ctx.instances(boat, [{ x: -36, z: 28, y: 8.3, ry: 20 }, { x: -31, z: 30, y: 8.3, ry: -50 }, { x: -39.5, z: 22, y: 8.3, ry: 80 }], {}, true);
  }

  // ---- drones on patrol
  drones(ctx, [
    { path: [[-16, 24, 12], [-6, 25, -12], [12, 23, -8], [16, 22, 14], [0, 21, 20]], speed: 3.2, s: 1.15 },
    { path: [[-30, 18, 24], [-36, 19, -2], [-22, 17, -12], [-18, 18, 14]], speed: 2.6 },
    { path: [[22, 18, -24], [36, 19, -8], [30, 17, 14], [18, 18, 2]], speed: 2.8 },
    ...(ctx.near ? [{ path: [[-8, 17, -30], [14, 19, -36], [8, 17, -20]] as [number, number, number][], speed: 2.2, s: 0.85 }] : []),
  ]);

  // ---- growth
  ctx.plant('olive', { mask: 'scrub', n: 700, size: [0.6, 1.2], tint: ['#e8d8a8', '#c8c490'] });
  ctx.plant('cypress', { mask: 'scrub', n: 260, size: [0.9, 1.7], seed: 3 });
  ctx.plant('birch', { mask: 'oasis', n: 340, size: [0.7, 1.5], tint: ['#d8e0a8', '#b8c880'] });
  ctx.plant('jungle', { mask: 'oasis', n: 260, size: [0.6, 1.3] });
  ctx.plant('reed', { mask: 'oasis', n: 1100, size: [0.3, 0.75], seed: 9 });
  ctx.plant('palm', { n: 46, size: [0.9, 1.6], area: (x, z) => (Math.hypot(x + 21, z - 29) < 9 ? 1 : 0), maxSlope: 0.6 });
  ctx.plant('dead', { n: 240, size: [0.5, 1.2], maxSlope: 0.7, area: (x, z) => (Math.hypot(x, z - 3) < 24 ? 0.5 : 0.15) });
  ctx.plant('boulder', { n: 600, size: [0.15, 0.6], maxSlope: 1.3, tint: ['#f0c89a', '#c99a72'] });
  ctx.plant('bush', { n: 500, size: [0.15, 0.35], tint: ['#d8c480', '#b0a860'], maxSlope: 0.7 });

  ctx.birds({ x: -30, y: 22, z: -28, n: 9, r: 7, color: '#3a3230' });
  ctx.weather({ kind: 'sand', amount: 0.5, reach: 46, height: 9, y: 9 });
  ctx.clouds({ y: 27, n: 5, reach: 70, alpha: 0.28, hole: 0.55, color: '#f3e2c4' });
};
export default build;
