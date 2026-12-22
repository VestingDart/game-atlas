import { Group, Mesh } from 'three';
import { giantTree } from '../../engine/models';
import { solidMaterial } from '../../engine/materials';
import type { SceneBuilder } from '../../engine/world';
import { CAST } from '../../engine/shadow';
import { CONCRETE, CONCRETE2, COPPER, CYAN, LAMP, PETROL, STEEL, conveyors, furnace, gantry, hall, powerLine, ropeway, skySling, spinners, tank } from './factory';

const build: SceneBuilder = (ctx) => {
  const Y = 2.3;
  skySling(ctx);

  // ---- foundations: a grid of concrete tiles under every machine block
  {
    const tiles: { x: number; z: number; y: number; c: string }[] = [];
    const pad = (x0: number, z0: number, nx: number, nz: number, y = Y) => {
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) tiles.push({ x: x0 + i * 2, z: z0 + j * 2, y: y - 0.12, c: (i + j) % 2 ? '#ffffff' : '#e3ddd0' });
    };
    pad(-30, 22, 8, 3);
    pad(-11, 21, 7, 4);
    pad(-28, 5, 6, 3);
    pad(-13, 6, 6, 2);
    pad(-32, 11, 4, 3);
    pad(27, -32, 5, 5, 2.0);
    const t = ctx.kit(CONCRETE).box(1.94, 0.3, 1.94, { ao: 0.45 }).box(1.7, 0.02, 0.07, { c: COPPER, y: 0.3, z: 0.9, ao: 0 });
    ctx.instances(t, tiles, { paint: 0.8 }, true);
  }
  const top = Y + 0.18;

  // ---- smelting row in front, chimneys smoking
  {
    const k = furnace(ctx.kit());
    const xs = [-28.5, -25.7, -22.9, -20.1, -17.3];
    ctx.instances(k, xs.map((x) => ({ x, z: 23.6, y: top, s: 1.25 })), { glow: 3, flicker: 0.2 }, true);
    xs.forEach((x, i) => {
      if (ctx.near || i % 2 === 0) ctx.plume({ x, y: top + 3, z: 23.1, color: '#b9b2ac', n: 14, height: 4.5, size: [0.3, 1.5], alpha: 0.42, drift: [1.8, -0.4], life: 8 });
    });
  }

  // ---- constructors with turning drums and stamping presses
  {
    const at: { x: number; z: number }[] = [];
    for (const x of [-10, -6.6, -3.2, 0.2]) for (const z of [22.4, 27.2]) at.push({ x, z });
    ctx.instances(gantry(ctx.kit()), at.map((p) => ({ ...p, y: top, s: 1.15 })), { glow: 2.4 }, true);
    const drum = ctx.kit(COPPER).cyl(0.34, 0.34, 1.0, { rz: 90, x: 0.5, n: 8, smooth: false });
    for (let a = 0; a < 4; a++) drum.box(0.8, 0.12, 0.12, { c: STEEL, rx: a * 45, ao: 0 });
    spinners(ctx, drum, at.filter((_, i) => i % 2 === 0).map((p) => ({ ...p, y: top + 0.95 })), 'roll', 2.4);
    const press = ctx.kit(STEEL).box(0.9, 0.24, 0.8, { ao: 0 }).cyl(0.13, 0.13, 0.5, { c: '#c9c4ba', y: 0.24, n: 8 }).box(0.92, 0.05, 0.82, { c: CYAN, glow: 0.8, ao: 0 });
    spinners(ctx, press, at.filter((_, i) => i % 2 === 1).map((p) => ({ ...p, y: top + 0.55 })), 'press', 2.6);
  }

  // ---- halls, tanks, silos behind the sling
  {
    ctx.mesh(hall(ctx.kit(), 7, 4.4, 1.9), { x: -23, y: top, z: 7 }, { glow: 2.6 });
    ctx.mesh(hall(ctx.kit(), 5, 3.6, 1.5), { x: -9, y: top, z: 7.6 }, { glow: 2.6 });
    ctx.mesh(hall(ctx.kit(), 4.6, 3.4, 1.5), { x: -29, y: top, z: 19, ry: 90 }, { glow: 2.6 });
    const k = ctx.kit(CONCRETE);
    for (const [x, z, r, h] of [[-15.5, 6.5, 1, 3.4], [-13.2, 7.6, 0.8, 2.6], [2.5, 22.5, 1.1, 2.4], [2.8, 25.4, 0.8, 3.2], [-31.5, 15.5, 0.9, 2.8]] as const) k.at({ x, z }, (q) => tank(q, r, h));
    // containers stacked beside the works
    const cols = [COPPER, PETROL, '#8d4a3a', '#c9c2b2'];
    for (let i = 0; i < 22; i++) {
      const x = -24 + (i % 6) * 1.25;
      const z = 29.6 + (Math.floor(i / 6) % 2) * 0.75;
      k.box(1.1, 0.5, 0.62, { x, z, y: i >= 12 ? 0.5 : 0, c: cols[(i * 7) % 4] });
    }
    ctx.mesh(k, { y: top }, { paint: 0.7 });
  }

  // ---- conveyors
  conveyors(
    ctx,
    [
      [[-33, top + 0.55, 26], [-30, top + 0.55, 26], [-15, top + 0.55, 26], [-12.6, top + 0.55, 24.8], [1.5, top + 0.55, 24.8]],
      [[1.5, top + 0.55, 29.3], [-13, top + 0.55, 29.3], [-15.5, top + 0.55, 27.8], [-30, top + 0.55, 27.8], [-31.5, top + 0.55, 20]],
      [[-29, top + 0.7, 21], [-29, top + 0.9, 17], [-14, top + 0.9, 17], [-11, top + 1.0, 19.6], [1.8, top + 0.6, 19.8], [1.8, top + 0.6, 22]],
      [[-23, top + 0.6, 9.4], [-23, top + 1.0, 11], [-19, top + 0.9, 10], [-11, top + 0.7, 10], [-6, top + 0.6, 10], [-3, top + 0.6, 8]],
    ],
    Y,
  );

  // ---- elevated freight loop around the works
  {
    const loop: [number, number, number][] = [[-34, 5.4, 14], [-33, 5.4, 29], [-20, 5.4, 34], [-4, 5.4, 33.5], [5.5, 5.4, 27], [6.5, 5.4, 18], [2, 5.4, 6], [-8, 5.4, 3], [-24, 5.4, 2.5], [-32, 5.4, 5]];
    const k = ctx.kit(CONCRETE);
    const fine: [number, number, number][] = [];
    const n = loop.length;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [loop[(i + n - 1) % n]!, loop[i]!, loop[(i + 1) % n]!, loop[(i + 2) % n]!];
      for (let j = 0; j < 8; j++) {
        const t = j / 8;
        const f = (q: number) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t * t * t);
        fine.push([f(0), f(1), f(2)]);
      }
    }
    fine.push(fine[0]!);
    k.tube(fine.map(([x, y, z]) => [x, y - 0.18, z] as const), 0.28, { c: '#c4bdae', n: 4 });
    k.tube(fine.map(([x, y, z]) => [x, y + 0.02, z] as const), 0.07, { c: STEEL, n: 4 });
    for (let i = 0; i < fine.length - 1; i += 4) {
      const [x, y, z] = fine[i]!;
      if (Math.abs(z - 13.5) < 2.5) continue;
      const g = Math.max(0, ctx.h(x, z));
      k.cyl(0.18, 0.3, y - g - 0.3, { x, z, y: g, n: 6, c: CONCRETE2 }).box(0.8, 0.14, 0.8, { x, z, y: y - 0.48, c: CONCRETE });
    }
    ctx.mesh(k, {}, { paint: 0.7 });
    const loco = ctx.kit(COPPER);
    loco.box(0.82, 0.62, 2.0, { y: 0.16 }).box(0.74, 0.3, 1.3, { c: '#e2dac6', y: 0.78, z: -0.2, top: 0.8 }).box(0.7, 0.34, 0.45, { c: PETROL, y: 0.72, z: 0.75, top: 0.7 });
    loco.windows(0.55, 0.2, 2, 1, { y: 0.8, z: 0.99, c: CYAN }).box(0.5, 0.12, 0.06, { c: LAMP, y: 0.34, z: 1.02, glow: 3, ao: 0 });
    const wagon = (c: string) => ctx.kit(STEEL).box(0.8, 0.14, 1.75, { y: 0.14 }).box(0.74, 0.55, 1.6, { c, y: 0.28 }).box(0.78, 0.08, 0.1, { c: STEEL, y: 0.5, z: 0.4, ao: 0 }).box(0.78, 0.08, 0.1, { c: STEEL, y: 0.5, z: -0.4, ao: 0 });
    const cars = [loco, ...['#2f6a6e', '#8d4a3a', '#c9c2b2', '#2f6a6e', '#b87a34'].map(wagon)];
    let total = 0;
    for (let i = 1; i < fine.length; i++) total += Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![2] - fine[i - 1]![2]);
    cars.forEach((c, i) => {
      const m = ctx.mesh(c, {}, { glow: 3, paint: 0.4 });
      ctx.travel(m, loop, { speed: 4, offset: 0.55 - (i * 2.05) / total });
    });
  }

  // ---- power lines and the ropeway to the basalt steps and over to the salt terraces
  powerLine(ctx, [[3.5, 30], [9, 27.5], [15, 28], [20, 30.5], [24, 31]]);
  powerLine(ctx, [[-31, 8], [-31, 1], [-32, -5]]);
  powerLine(ctx, [[-12, 2], [-11, -10], [-2, -17], [8, -21], [18, -23], [26, -27]], 3);
  ropeway(ctx, [[-30, 5.4, 3], [-32, 8, -8], [-33, 11.5, -18], [-33.5, 12.6, -27]]);

  // ---- coal station at the lake
  {
    const x = 5;
    const z = -7.5;
    const y = Math.max(ctx.h(x, z), 1) - 0.1;
    const k = ctx.kit(CONCRETE);
    k.box(6, 0.4, 4, { c: CONCRETE2 });
    for (let i = 0; i < 3; i++) {
      k.box(1.5, 1.7, 2.6, { x: -2 + i * 2, y: 0.4, c: '#6e645c' }).roof(2.7, 0.55, 1.6, { x: -2 + i * 2, y: 2.1, ry: 90, c: PETROL });
      k.box(0.6, 0.4, 0.1, { x: -2 + i * 2, y: 0.7, z: 1.32, c: '#ff7a1f', glow: 1.8, ao: 0 });
      k.cyl(0.26, 0.38, 3.6, { x: -2 + i * 2, z: -0.8, y: 1.6, c: '#b9b2a4', n: 10 }).cyl(0.29, 0.29, 0.3, { x: -2 + i * 2, z: -0.8, y: 4.7, c: COPPER, n: 10 });
      k.tube([[-2 + i * 2, 0.7, -1.4], [-2 + i * 2, 0.9, -2.6], [-3 + i * 1.4, -0.2, -4]], 0.17, { c: PETROL, n: 7 });
    }
    k.cone(1.3, 1.2, { x: 4.2, z: 0.6, c: '#232226', n: 9 });
    ctx.mesh(k, { x, y, z, ry: 12 }, { glow: 3 });
    for (let i = 0; i < (ctx.near ? 3 : 1); i++) ctx.plume({ x: x - 2 + i * 2, y: y + 5.1, z: z - 0.8, color: '#8f8884', n: 18, height: 6, size: [0.45, 2.2], alpha: 0.5, drift: [2.6, -0.6], life: 9 });
  }

  // ---- outpost on the salt terraces
  {
    const y = 2.18;
    ctx.mesh(hall(ctx.kit(), 5.5, 3.2, 1.5), { x: 31, y, z: -31 }, { glow: 2.6 });
    const k = ctx.kit(CONCRETE);
    for (const [x, z] of [[28, -25.5], [30.6, -25.5], [33.2, -25.5]] as const) k.at({ x, z }, (q) => tank(q, 0.95, 1.7, '#ddd6c8'));
    ctx.mesh(k, { y });
    conveyors(ctx, [[[27, y + 0.55, -28.4], [36, y + 0.55, -28.4], [36, y + 0.55, -23]]], y - 0.15);
    // pumps with rocking beams
    const base = ctx.kit(STEEL).box(0.9, 0.2, 1.6).beam([0.25, 0.2, 0], [0.05, 1.15, 0], 0.12).beam([-0.25, 0.2, 0], [-0.05, 1.15, 0], 0.12);
    const arm = ctx.kit(COPPER).box(0.16, 0.16, 1.9, { y: -0.08, ao: 0 }).box(0.3, 0.45, 0.3, { c: PETROL, z: 0.95, y: -0.3, ao: 0 }).box(0.34, 0.34, 0.34, { c: CONCRETE2, z: -0.8, y: -0.17, ao: 0 });
    const spots = [[25, -20], [28.5, -18], [33, -19.5], [38, -20]] as const;
    ctx.instances(base, spots.map(([x, z]) => ({ x, z })));
    if (ctx.near)
      spots.forEach(([x, z], i) => {
        const m = ctx.mesh(arm, { x, z, y: ctx.h(x, z) + 1.2 });
        ctx.tick((t) => (m.rotation.x = Math.sin(t * 1.6 + i * 1.3) * 0.28));
      });
  }

  // ---- miners on the copper flats
  {
    const k = ctx.kit(STEEL);
    k.box(1.3, 0.3, 1.3, { c: CONCRETE2 });
    for (let i = 0; i < 4; i++) k.at({ ry: i * 90 + 45 }, (q) => q.beam([0, 0.2, 0.8], [0, 2.1, 0.22], 0.14, { c: PETROL }));
    k.box(0.7, 0.45, 0.7, { c: COPPER, y: 2.0 }).ball(0.1, { c: LAMP, y: 2.5, glow: 2.4, n: 6 });
    const spots = [[-33, -5], [-27, -3], [-22, -9], [-36, -10], [-16, -6]] as const;
    ctx.instances(k, spots.map(([x, z]) => ({ x, z })), { glow: 3 });
    const bit = ctx.kit('#c9c4ba').cone(0.24, -0.5, { n: 6, smooth: false }).cyl(0.13, 0.13, 1.6, { n: 6 });
    for (let a = 0; a < 3; a++) bit.box(0.6, 0.1, 0.08, { c: COPPER, y: 0.3 + a * 0.4, ry: a * 60 });
    spinners(ctx, bit, spots.map(([x, z]) => ({ x, z, y: ctx.h(x, z) + 0.55 })), 'yaw', 4);
    const ore = ctx.kit('#3f3c48');
    for (const [x, z] of spots) ore.rock(0.55, { x: x + 1.3, z: z + 0.5, y: ctx.h(x + 1.3, z + 0.5) - 0.1, seed: 2, c: '#3f3c48' }).rock(0.34, { x: x + 1.9, z: z - 0.1, y: ctx.h(x + 1.9, z - 0.1) - 0.05, seed: 7, c: '#b87a34' });
    ctx.mesh(ore, {});
  }

  // ---- basalt organ: hexagonal columns on the steps
  {
    const col = ctx.kit('#48505c').cyl(0.5, 0.55, 1, { n: 6, smooth: false }).cyl(0.44, 0.44, 0.04, { n: 6, smooth: false, y: 1, c: '#6d7784' });
    const list: { x: number; z: number; y: number; s: number; ry: number }[] = [];
    for (const [cx, cz, h] of [[-34, -27, 3.6], [-27, -33, 2.6], [-39, -20, 2.4], [-24, -22, 2.2], [-33.5, -16, 1.8]] as const)
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) {
          const x = cx + i * 0.9 + (j % 2) * 0.45;
          const z = cz + j * 0.8;
          const d = Math.hypot(i / 3.4, j / 2.6);
          if (d > 1) continue;
          const up = h * (1 - d * 0.75) * (0.75 + ((i * 7 + j * 13 + 40) % 5) * 0.1);
          // stacked segments keep every column the same width
          for (let s = 0; s < Math.ceil(up); s++) list.push({ x, z, y: ctx.h(x, z) - 0.6 + s * 0.98, s: 1, ry: 0 });
        }
    ctx.instances(col, list, {}, true);
    if (ctx.near) ctx.fall([[-31, ctx.h(-31, -24) + 0.3, -24], [-29.4, ctx.h(-29.4, -21.5) + 0.3, -21.5], [-28, ctx.h(-28, -19) + 0.15, -19], [-25, ctx.h(-25, -14) + 0.15, -14]], { w: 0.7 });
  }

  // ---- giant glass-leaf trees in the violet wood and lantern bulbs in the lagoon grove
  {
    const g = giantTree({ h: 7, r: 3.4, bark: '#4c3f4f', leaf: '#54367a', leafTip: '#b98ad0', leaves: 0.5, limbs: 7, seed: 12 });
    const spots = [[-6, -28, 1.1], [6, -33, 0.85], [13, -24, 0.95], [-12, -20, 0.7]] as const;
    for (const [x, z, s] of spots.slice(0, ctx.near ? 4 : 2)) {
      ctx.mesh(g.wood, { x, z, s, ground: true, y: -0.2 });
      ctx.mesh(g.crown, { x, z, s, ground: true, y: -0.2 }, { leaf: 1, thin: 0.8 });
    }
    const bulb = ctx.kit('#2f5a55');
    bulb.tube([[0, 0, 0], [0.25, 1.1, 0], [0.1, 2.1, 0.1], [0.55, 2.7, 0.15]], (t) => 0.2 - 0.12 * t, { n: 6 });
    bulb.ball(0.5, { x: 0.6, y: 1.85, z: 0.15, c: '#7ff0d0', glow: 1.3, n: 9, squash: 1.2 }).cone(0.56, 0.36, { x: 0.6, y: 2.92, z: 0.15, c: '#1f4a50', n: 9 });
    for (let a = 0; a < 5; a++) bulb.tube([[0, 0.1, 0], [Math.sin(a * 1.26) * 0.6, 0.55, Math.cos(a * 1.26) * 0.6], [Math.sin(a * 1.26) * 1.1, 0.25, Math.cos(a * 1.26) * 1.1]], (t) => 0.14 - 0.12 * t, { n: 4, c: '#3f8576' });
    const at = [[5, 31, 1.2], [8.5, 35, 0.9], [13, 32, 1.4], [11, 38, 0.8], [4, 36.5, 0.7], [15, 36.5, 1.0], [2.5, 33.5, 0.8]] as const;
    ctx.instances(bulb, at.map(([x, z, s], i) => ({ x, z, s, ry: i * 83 })), { glow: 2.2 });
  }

  // ---- arches of dark stone in the meadows
  {
    const k = ctx.kit('#55525a');
    for (const [x, z, r, ry] of [[-38, 33, 3, 35], [-25, 40, 2.2, -15], [-41, 24, 1.8, 80]] as const)
      k.at({ x, z, y: ctx.h(x, z) - 0.2, ry }, (q) => {
        for (const s of [1, -1]) for (let i = 0; i < 4; i++) q.cyl(0.34 - i * 0.03, 0.42 - i * 0.03, r * 0.42, { x: s * (r - i * i * 0.1), y: i * r * 0.36, n: 6, smooth: false, rz: s * i * 9 });
        q.tube([[-r * 0.66, r * 1.35, 0], [-r * 0.25, r * 1.72, 0.1], [r * 0.3, r * 1.68, -0.1], [r * 0.66, r * 1.35, 0]], 0.34, { n: 6, c: '#66626a' });
      });
    ctx.mesh(k, {});
  }

  // ---- the Glutkessel breathes
  ctx.plume({ x: 31, z: 32, y: ctx.h(31, 32) + 0.4, color: '#5a5254', hot: '#ff8a3a', n: 24, height: 9, size: [1, 3.6], alpha: 0.55, drift: [4, 1], life: 11 });
  ctx.glow({ x: 31, z: 32, y: ctx.h(31, 32) + 1, color: '#ff6a1f', size: 4.5, power: 0.5, pulse: 0.3 });

  // ---- yard lamps: the night shift lives on these
  {
    const post = ctx.kit(STEEL).cyl(0.04, 0.07, 1.5, { n: 5 }).box(0.26, 0.12, 0.26, { c: LAMP, y: 1.5, glow: 1.6, ao: 0 });
    const at: { x: number; z: number; y: number }[] = [];
    for (let x = -31; x <= 4; x += 3.5) for (const z of [20.6, 30.8]) at.push({ x, z, y: Y });
    for (let x = -27; x <= -1; x += 4.3) at.push({ x, z: 4.2, y: Y });
    ctx.instances(post, at, { glow: 4 }, true);
    if (ctx.near) for (const [x, z] of [[-22, 25], [-5, 25], [-28, 13.5], [-20, 7], [32, -27]] as const) ctx.glow({ x, z, y: 3.6, color: LAMP, size: 6.5, power: 0.26 });
  }

  // ---- nature
  ctx.plant('spruce', { mask: 'violet', n: 2600, size: [0.6, 1.3], tint: ['#c9a2ff', '#a986e0', '#8f78c8'] });
  ctx.plant('coral', { mask: 'teal', n: 520, size: [0.45, 1.1], tint: ['#59c6c0', '#8a7ad0', '#4f8aa0'] });
  ctx.plant('reed', { mask: 'teal', n: 700, size: [0.4, 0.8], tint: ['#7fd0c0'] });
  ctx.plant('broad', { mask: 'grove', n: 600, size: [0.5, 1.0] });
  ctx.plant('boulder', { n: 650, size: [0.15, 0.55], maxSlope: 1.2, tint: ['#cfc8d0', '#a89f9a'], area: (x, z) => (Math.hypot(x + 17, z - 19) < 20 ? 0 : 1) });
  ctx.plant('bush', { n: 900, size: [0.2, 0.45], area: (x, z) => (z > 30 && x < 2 ? 1 : x > 10 && z > -12 && z < 24 ? 1 : 0), maxSlope: 0.8 });

  // ---- sky: ribbon gliders of our own, a ringed moon, birds
  ctx.birds({ x: 26, y: 9, z: 2, n: 16, r: 8, color: '#e8e2d2' });
  {
    const body = ctx.kit('#3d8d8a');
    body.lathe([[0.02, -1], [0.34, -0.3], [0.42, 0.3], [0.05, 1.1]], { rx: 90, n: 8, smooth: true });
    for (const s of [1, -1]) {
      body.face([[s * 0.2, 0.05, 0.6], [s * 2.3, 0.35, -0.1], [s * 0.25, 0.05, -0.5]], { c: '#8a6aa8', ao: 0 });
      body.face([[s * 0.25, 0.04, -0.5], [s * 2.3, 0.34, -0.1], [s * 0.2, 0.04, 0.6]], { c: '#5f4a80', ao: 0 });
      body.tube([[s * 0.12, 0, -0.9], [s * 0.3, 0.1, -2.2], [s * 0.1, -0.1, -3.4], [s * 0.35, 0, -4.4]], (t) => 0.07 - 0.06 * t, { c: '#c78ad0', n: 4 });
      body.ball(0.09, { c: CYAN, x: s * 0.24, y: -0.05, z: 0.75, glow: 2.4, n: 6 });
    }
    const geo = body.build();
    const mat = solidMaterial(ctx.air, { glow: 2.4, thin: 0.6 });
    const paths: [number, number, number][][] = [
      [[-30, 17, -6], [-10, 19, -22], [14, 16, -14], [4, 18, 2], [-18, 16, 6]],
      [[34, 14, 8], [42, 17, 28], [24, 15, 42], [14, 13, 24]],
    ];
    paths.forEach((p, i) => {
      const o = new Group();
      const m = new Mesh(geo, mat);
      m.layers.enable(CAST);
      o.add(m);
      o.scale.setScalar(i ? 0.8 : 1.15);
      ctx.put(o);
      ctx.travel(o, p, { speed: 2.2, bank: 0.6, bob: 0.3 });
    });
  }
  const sky = { x: -52, y: 20, z: -130 };
  ctx.planet({ ...sky, r: 11, colors: ['#3b5f74', '#5c8c94', '#a8c6bc', '#d9d2c0'], bands: 1, air: '#9fd8d0', spin: 0.01, rz: 18, seed: 5 });
  if (ctx.near) {
    const ring = ctx.kit('#cbb9a2');
    for (const [r, t, c] of [[15.5, 0.32, '#c4ae93'], [17, 0.5, '#d8c8ae'], [18.8, 0.18, '#a99a8c']] as const) ring.tube(Array.from({ length: 49 }, (_, i) => [Math.sin((i / 48) * 6.283) * r, 0, Math.cos((i / 48) * 6.283) * r] as const), t, { c, n: 4 });
    ctx.mesh(ring, { ...sky, rz: 18, rx: 14 }, { paint: 0, glow: 1 });
  }
  ctx.clouds({ y: 13, n: 6, reach: 70, alpha: 0.3, hole: 0.6 });
  ctx.weather({ kind: 'dust', amount: 0.5, reach: 40, height: 10, y: 2 });
};
export default build;
