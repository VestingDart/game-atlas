import { AdditiveBlending, CubicBezierCurve3, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, TubeGeometry, Vector3 } from 'three';
import { boat, longship } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { AVON, CANTERBURY, JORVIK, LUNDEN, NENE, NORWAY, OUSE, RAVENSTHORPE, SEVERN, STONEHENGE, THAMES, TRENT, WALL, WINCESTRE, type P } from './map';
import { aqueduct, asgard, longhouse, minster, raven, ravenBanner, sheep, stones } from './models';

const FIRE = '#ffab4a';
type V3 = [number, number, number];

/** How much it is night: the sun of the second mood is far weaker. */
const night = (ctx: WorldCtx) => {
  const c = ctx.air.uSunColor.value;
  return Math.max(0, Math.min(1, (1.5 - (c.r + c.g + c.b) / 3) / 0.8));
};

const off = (x: number, z: number, line: P[]) => {
  let d = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i]!;
    const [bx, bz] = line[i + 1]!;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return d;
};
const RIVERS = [THAMES, OUSE, TRENT, NENE, SEVERN, AVON];
const riverNear = (x: number, z: number) => Math.min(...RIVERS.map((l) => off(x, z, l)));

const build: SceneBuilder = (ctx) => {
  const r = mulberry(99);
  const dryLand = (x: number, z: number) => ctx.dry(x, z) && ctx.mask('water', x, z) < 0.05;

  // ---------------------------------------------------------------- Ravensthorpe
  {
    const [x, z] = RAVENSTHORPE;
    const y = ctx.h(x, z) - 0.05;
    ctx.mesh(longhouse({ len: 9.6 }), { x: x - 0.6, y, z: z - 1.6, ry: -6, s: 1.12 }, { glow: 2.4, gloss: 0.05 });
    ctx.mesh(ravenBanner(5.6), { x: x - 8.0, y, z: z + 0.6, ry: 6 }, { glow: 1 });
    ctx.mesh(ravenBanner(5.2), { x: x + 5.4, y, z: z + 0.4, ry: -12 }, { glow: 1 });
    ctx.plume({ x: x - 1.4, y: y + 5.2, z: z - 1.7, color: '#b9b6ae', n: 18, size: [0.4, 1.8], height: 4, life: 7, alpha: 0.4, drift: [2.6, 0.6] });

    ctx.town({ x: x - 0.5, z: z + 1.2, r: 7.2, n: 46, style: 'norse', size: 0.78, lights: FIRE, area: (a, b) => (Math.abs(a - x + 0.6) < 6.4 && b < z + 1.9 && b > z - 4.8 ? 0 : riverNear(a, b) > 1.3 && Math.hypot(a - x, b - z - 3) > 2 ? 1 : 0) });
    for (const [a, b, s] of [[x - 4, z + 3.6, 0.5], [x + 3.4, z + 3.4, 0.55], [x + 0.2, z + 2.6, 0.7]] as const) ctx.fire({ x: a, z: b, size: s });
    // jetty on the river with the drakkar
    const jetty = ctx.kit('#7a5838');
    jetty.box(3.4, 0.14, 0.8, { y: 0.16 }).box(0.8, 0.14, 1.5, { z: -1.0, y: 0.16 });
    for (let i = 0; i < 8; i++) jetty.cyl(0.07, 0.07, 0.7, { x: -1.55 + i * 0.44, z: 0.36, y: -0.35, n: 5 });
    ctx.mesh(jetty, { x: x - 2.4, z: 10.3, y: ctx.h(x - 2.4, 11.4) - 0.04 });
    ctx.mesh(longship({ s: 2.9, sail: '#b73426', stripe: '#e6d8b8' }), { x: x - 2.4, z: 11.4, ry: 88, y: ctx.h(x - 2.4, 11.4) - 0.05 });

    if (ctx.near) {
      // palisade, open towards the river
      const pale = ctx.kit('#76553a').cyl(0.11, 0.13, 0.85, { n: 5 }).cone(0.11, 0.22, { y: 0.85, n: 5, c: '#8d6c4a' });
      const items: { x: number; z: number; s: number }[] = [];
      for (let a = 100; a < 440; a += 2.3) {
        const px = x - 0.5 + Math.sin((a * Math.PI) / 180) * 8.4;
        const pz = z - 0.3 + Math.cos((a * Math.PI) / 180) * 6.6;
        if (a % 360 < 40 || a % 360 > 320 || Math.abs((a % 360) - 250) < 6 || !dryLand(px, pz)) continue;
        items.push({ x: px, z: pz, s: 0.85 + r() * 0.3 });
      }
      ctx.instances(pale, items);
      // tents, racks and barrels
      const tent = ctx.kit('#d8c8a2');
      tent.roof(1.1, 0.7, 0.9, {}).beam([-0.62, 0, 0.45], [-0.5, 0.95, -0.15], 0.06, { c: '#4a3320' }).beam([-0.62, 0, -0.45], [-0.5, 0.95, 0.15], 0.06, { c: '#4a3320' });
      for (const [a, b, ry] of [[x + 2.6, z + 2.2, 20], [x - 5.4, z + 2.4, -30], [x + 5, z + 2.6, 75]] as const) ctx.mesh(tent, { x: a, z: b, ry, ground: true });
      for (const [a, b] of [[x - 2.6, z + 2.3], [x + 1.8, z + 4]] as const) ctx.mesh(ctx.kit('#5f4430').box(0.08, 0.6, 0.08, { x: -0.5 }).box(0.08, 0.6, 0.08, { x: 0.5 }).box(1.2, 0.07, 0.07, { y: 0.58 }).box(0.16, 0.34, 0.03, { x: -0.25, y: 0.22, c: '#b8b0a0' }).box(0.16, 0.34, 0.03, { x: 0.15, y: 0.22, c: '#a86a50' }), { x: a, z: b, ground: true });
      ctx.birds({ x, y: y + 7, z, n: 16, r: 6, color: '#141216', size: 0.34 });
    }
  }

  // ---------------------------------------------------------------- Stonehenge
  {
    const [x, z] = STONEHENGE;
    const y = ctx.h(x, z) - 0.08;
    ctx.mesh(stones(), { x, y, z, s: 1.08 });
    if (ctx.near) {
      ctx.glow({ x, y: y + 1.2, z, color: '#9fe8d0', size: 7, power: 0.16, pulse: 0.3 });
      ctx.weather({ kind: 'fireflies', amount: 0.25, x, z, reach: 6, height: 3, y: y });
    }
  }

  // ---------------------------------------------------------------- Lunden
  {
    const [x, z] = LUNDEN;
    const y = ctx.h(x, z) - 0.04;
    // Roman leftovers: wall, broken temple, amphitheatre, aqueduct
    const k = ctx.kit('#c3ab86');
    k.wall([[-3.6, 0.9], [-3.4, -2.2], [-0.6, -3.0], [2.6, -2.6], [3.6, 0.6]], 0.75, 0.3, { c: '#b7a282', merlon: 0.14 });
    for (const [a, b] of [[-3.6, 0.9], [-3.4, -2.2], [2.6, -2.6], [3.6, 0.6]] as const) k.tower(0.34, 1.2, { x: a, z: b, c: '#a8947a', n: 8 });
    for (let i = 0; i < 6; i++) k.cyl(0.11, 0.13, i % 3 === 1 ? 0.6 : 1.45, { x: -2.3 + i * 0.36, z: -1.2, c: '#e0d6bc', n: 8 });
    k.box(1.6, 0.16, 0.36, { x: -1.75, z: -1.2, y: 1.45, c: '#e0d6bc' }).box(2.3, 0.14, 1.0, { x: -1.4, z: -1.35, c: '#b7a282' });
    ctx.mesh(k, { x, y, z, s: 1.1 });
    const arena = ctx.kit('#bfa884');
    for (let i = 0; i < 3; i++) arena.lathe([[0.75 + i * 0.26, 0], [0.98 + i * 0.26, 0.22 + i * 0.2]], { n: 16, sweep: 270, c: i % 2 ? '#d0bc98' : '#a9946f' });
    arena.cyl(0.72, 0.72, 0.04, { c: '#d9c08a', n: 16 });
    ctx.mesh(arena, { x: x + 1.7, y, z: z - 0.9, ry: 120 });
    ctx.mesh(aqueduct(6, 1.7), { x: x - 7.6, z: z - 2.2, ry: -8, ground: true, y: -0.15, s: 0.9 });
    ctx.town({ x, z: z + 0.1, r: 3.6, n: 62, style: ['norse', 'medieval'], size: 0.5, lights: FIRE, area: (a, b) => (riverNear(a, b) > 1.1 && Math.hypot(a - x - 1.7, b - z + 0.9) > 1.7 && !(a < x - 0.2 && b < z - 0.6) ? 1 : 0) });
    // bridge over the Thames and Southwark
    const br = ctx.kit('#b7a282');
    br.box(0.7, 0.14, 3.2, { y: 0.34 });
    for (let i = -1; i <= 1; i++) br.box(0.86, 0.55, 0.26, { z: i * 0.85, y: -0.2, c: '#99876a' });
    for (const s of [1, -1]) br.box(0.08, 0.16, 3.2, { x: s * 0.31, y: 0.46, c: '#6a5138' });
    ctx.mesh(br, { x: x - 0.4, z: 25.6, y: ctx.h(x - 0.4, 25.6) - 0.06 });
    ctx.town({ x: x - 0.4, z: 27.8, r: 1.4, n: 9, style: 'norse', size: 0.45, lights: FIRE });
    if (ctx.near) ctx.fire({ x: x + 0.3, z: z + 0.9, size: 0.3 });
  }

  // ---------------------------------------------------------------- Jorvik
  {
    const [x, z] = JORVIK;
    const y = ctx.h(x - 1, z) - 0.05;
    const k = ctx.kit('#bba988');
    const ring: [number, number][] = [[-3.4, -2.2], [0.3, -2.7], [0.5, 2.3], [-3.2, 2.6]];
    k.wall(ring, 0.8, 0.3, { closed: true, merlon: 0.15 });
    for (const [a, b] of [...ring, [-1.5, 2.45], [-1.5, -2.45], [-3.3, 0.2]] as const) k.tower(0.36, 1.3, { x: a, z: b, c: '#a5937a', n: 8, roof: 0.45, roofC: '#5a4330' });
    ctx.mesh(k, { x, y, z });
    ctx.town({ x: x - 1.5, z, r: 2.2, n: 44, style: 'norse', pattern: 'grid', ry: 6, size: 0.5, lights: FIRE, area: (a, b) => (Math.hypot(a - x + 1.6, b - z + 0.6) > 1.1 ? 1 : 0) });
    ctx.mesh(minster({ s: 0.62, roof: '#6a5240' }), { x: x - 1.6, y, z: z - 0.6, ry: 90 }, { glow: 2 });
    const dock = ctx.kit('#7a5838');
    for (const b of [-1.4, 0.2, 1.8]) {
      dock.box(1.3, 0.12, 0.34, { x: 0.3, z: b, y: 0.12 });
      for (const a of [-0.2, 0.3, 0.85]) dock.cyl(0.05, 0.05, 0.55, { x: a, z: b, y: -0.35, n: 5 });
    }
    ctx.mesh(dock, { x: x + 0.7, z, y: ctx.h(x + 1.7, z) - 0.03 });
    for (const [b, ry] of [[-0.6, 8], [1.0, -6]] as const) ctx.mesh(longship({ s: 1.5, sail: '#b73426', stripe: '#e6d8b8' }), { x: x + 1.8, z: z + b, ry, y: ctx.h(x + 1.7, z + b) - 0.04 });
    if (ctx.near) ctx.fire({ x: x - 2.6, z: z + 1.2, size: 0.3 });
  }

  // ---------------------------------------------------------------- Wincestre and Canterbury
  {
    const [x, z] = WINCESTRE;
    const y = ctx.h(x, z) - 0.04;
    ctx.mesh(minster({ s: 0.95 }), { x: x + 0.6, y, z: z - 0.5, ry: 28 }, { glow: 2.4 });
    ctx.mesh(longhouse({ len: 5, hall: false, shingle: ['#6a7478', '#59636a'] }), { x: x - 1.3, y, z: z + 0.7, ry: 24, s: 0.42 }, { glow: 2 });
    const k = ctx.kit('#cdbd9a');
    const ringW = Array.from({ length: 10 }, (_, i) => [Math.sin(i * 0.628) * 2.8, Math.cos(i * 0.628) * 2.3] as const);
    k.wall(ringW, 0.5, 0.2, { closed: true });
    for (const [a, b] of ringW.filter((_, i) => i % 2 === 0)) k.tower(0.24, 0.9, { x: a, z: b, n: 8, roof: 0.4, roofC: '#5f6f74' });
    ctx.mesh(k, { x, y, z });
    ctx.town({ x, z, r: 2.4, n: 30, style: 'medieval', size: 0.45, lights: FIRE, area: (a, b) => (Math.hypot(a - x - 0.4, b - z + 0.2) > 1.6 ? 1 : 0) });

    const [cx, cz] = CANTERBURY;
    ctx.mesh(minster({ s: 0.85, roof: '#8a4a34' }), { x: cx, z: cz - 0.3, ry: -34, ground: true, y: -0.05 }, { glow: 2.4 });
    ctx.town({ x: cx, z: cz, r: 2.4, n: 34, style: 'medieval', size: 0.45, lights: FIRE, area: (a, b) => (Math.hypot(a - cx, b - cz + 0.3) > 1.4 ? 1 : 0) });
  }

  // ---------------------------------------------------------------- Hadrian's Wall
  {
    const k = ctx.kit('#c0b49a');
    let along = 0;
    for (let i = 0; i < WALL.length - 1; i++) {
      const [ax, az] = WALL[i]!;
      const [bx, bz] = WALL[i + 1]!;
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < len; s += 0.8, along += 0.8) {
        const px = ax + ((bx - ax) * s) / len;
        const pz = az + ((bz - az) * s) / len + 0.15;
        const qx = ax + ((bx - ax) * Math.min(len, s + 0.8)) / len;
        const qz = az + ((bz - az) * Math.min(len, s + 0.8)) / len + 0.15;
        if (!dryLand(px, pz) || !dryLand(qx, qz)) continue;
        const h = Math.min(ctx.h(px, pz), ctx.h(qx, qz));
        k.wall([[px, pz], [qx, qz]], 1.15, 0.4, { y: h - 0.3, merlon: 0.18 });
        if (Math.floor(along / 4) !== Math.floor((along - 0.8) / 4)) k.box(0.85, 1.7, 0.85, { x: px, z: pz, y: h - 0.3, c: '#a99d84' }).box(1.0, 0.16, 1.0, { x: px, z: pz, y: h + 1.4, c: '#8f846e' });
      }
    }
    // the fort in the middle
    const [fx, fz] = [-4.5, -41.3];
    const h = ctx.h(fx, fz) - 0.25;
    k.at({ x: fx, z: fz, y: h }, (q) => {
      q.wall([[-1.7, -1], [1.7, -1], [1.7, 1], [-1.7, 1]], 1.1, 0.34, { closed: true, c: '#b0a48a' });
      for (const [a, b] of [[-1.7, -1], [1.7, -1], [1.7, 1], [-1.7, 1]] as const) q.box(0.7, 1.7, 0.7, { x: a, z: b, c: '#9e927a' }).spire(0.52, 0.45, 4, { x: a, z: b, y: 1.7, ry: 45, c: '#8a4a34' });
      q.box(1.3, 0.8, 0.8, { c: '#d0c4a8' }).roof(1.45, 0.45, 0.95, { y: 0.8, c: '#8a4a34' });
    });
    ctx.mesh(k);
    if (ctx.near) for (const x of [-12, 1]) ctx.fire({ x, z: x < 0 && x < -5 ? -42 : -42.2, size: 0.4, y: 1.5 });
  }

  // ---------------------------------------------------------------- villages, sheep, ruins
  if (ctx.near) {
    const villages: [number, number, number, 'norse' | 'medieval'][] = [[-9, 12, 1.3, 'norse'], [-11, -8, 1.1, 'norse'], [17, 9, 1.3, 'medieval'], [25, -1, 1.2, 'medieval'], [-12, 34, 1.3, 'medieval'], [-30, 42, 1.0, 'norse'], [12, -10, 1.2, 'norse'], [-13, 2, 1.0, 'medieval'], [11, 33, 1.1, 'medieval'], [-8, -24, 1.0, 'norse'], [-22, 10, 1.0, 'norse'], [22, 12, 1.0, 'norse'], [10, -30, 1.0, 'norse']];
    for (const [x, z, rr, style] of villages) {
      ctx.town({ x, z, r: rr, n: Math.round(rr * 8), style, size: 0.5, lights: FIRE, area: (a, b) => (dryLand(a, b) ? 1 : 0), maxSlope: 1.2 });
      if (r() > 0.55 && dryLand(x + 1.4, z)) ctx.plume({ x, z, y: 0.7, ground: true, color: '#c8c4ba', n: 10, size: [0.2, 0.9], height: 2.2, life: 6, alpha: 0.35, drift: [1.4, 0.4] });
    }
    // flocks
    const flocks: { x: number; z: number; ry: number; s: number }[] = [];
    for (const [fx, fz, n] of [[-12, 25, 16], [-2, 34, 12], [13, 4, 12], [-4, 16, 10], [21, 26, 10], [-7, -15, 10], [13, 18, 10], [-14, 38, 8]] as const)
      for (let i = 0; i < n; i++) {
        const x = fx + (r() - 0.5) * 3.4;
        const z = fz + (r() - 0.5) * 2.6;
        if (dryLand(x, z)) flocks.push({ x, z, ry: r() * 360, s: 0.9 + r() * 0.3 });
      }
    ctx.instances(sheep(), flocks);
    // old stones and broken columns in the fields
    const ruin = ctx.kit('#c8bda0');
    ruin.cyl(0.11, 0.13, 1.0, { n: 8 }).cyl(0.11, 0.13, 0.55, { x: 0.45, n: 8 }).cyl(0.11, 0.13, 1.0, { x: 0.9, n: 8 }).box(1.2, 0.14, 0.3, { x: 0.45, y: 1.0, rz: 4 }).wall([[-0.4, -0.6], [1.3, -0.6]], 0.45, 0.16);
    for (const [x, z, ry] of [[10, 27, 20], [-10, 20, -35], [14, -6, 60], [-3, -10, 10]] as const) ctx.mesh(ruin, { x, z, ry, ground: true, y: -0.08 });
  }

  // ---------------------------------------------------------------- longships
  {
    const raid = () => longship({ s: 1.6, sail: '#b73426', stripe: '#e6d8b8' });
    const river = (line: P[], speed: number, offset: number, s = 1) => {
      // up one side and back down the other, riding the river's own level
      const up = line.slice(1).map(([a, b]) => [a, 0, b + 0.22] as V3);
      const down = [...line.slice(1)].reverse().map(([a, b]) => [a, 0, b - 0.22] as V3);
      const m = ctx.mesh(raid(), { s });
      ctx.travel(m, [...up, ...down], { speed, offset, ground: true });
    };
    river(THAMES, 0.8, 0.1, 0.8);
    river(SEVERN, 0.6, 0.45, 0.8);
    if (ctx.near) {
      river(OUSE, 0.6, 0.6, 0.75);
      river(TRENT, 0.5, 0.2, 0.7);
      river(NENE, 0.7, 0.55, 0.85);
      river(THAMES, 0.8, 0.65, 0.7);
    }
    const sea = (pts: [number, number][], speed: number, offset: number, s: number) => {
      const m = ctx.mesh(raid(), { s });
      ctx.travel(m, pts.map(([a, b]) => [a, 0, b] as V3), { speed, offset, bob: 0.06 });
    };
    sea([[39, -8], [43, 8], [39, 20], [46, 24], [48, 4], [45, -12]], 1.0, 0, 1.7);
    sea([[39, -8], [43, 8], [39, 20], [46, 24], [48, 4], [45, -12]], 1.0, 0.09, 1.45);
    sea([[36, -12], [28, -17], [22, -26], [30, -15]], 0.6, 0.3, 1.4);
    if (ctx.near) {
      sea([[-30, -8], [-38, -20], [-45, -4], [-40, 8], [-31, 4]], 0.9, 0.2, 1.5);
      sea([[-20, 47], [0, 49], [20, 40], [36, 38], [20, 48], [-4, 54]], 1.0, 0.5, 1.5);
      sea([[-30, -8], [-38, -20], [-45, -4], [-40, 8], [-31, 4]], 0.9, 0.3, 1.25);
      ctx.mesh(boat({ s: 0.8, sail: '#e6d8b8' }), { x: 30, z: 4, ry: 40 });
    }
  }

  // ---------------------------------------------------------------- Norway
  {
    const [nx, nz] = NORWAY;
    const no = ctx.block('norway', { x: nx, y: 0.05, z: nz });
    const fy = no.h(3.6, 7) - 0.03;
    no.mesh(longhouse({ len: 7, shingle: ['#6b5a3a', '#564730'] }), { x: 3.9, y: fy, z: 6.4, ry: -68, s: 0.46 }, { glow: 2.4 });
    no.town({ x: 3.8, z: 7.4, r: 2.5, n: 16, style: 'norse', size: 0.5, lights: FIRE, area: (a, b) => (Math.hypot(a - 3.9, b - 6.4) > 1.5 ? 1 : 0) });
    no.mesh(longship({ s: 1.4, sail: '#b73426', stripe: '#e6d8b8' }), { x: 0.6, z: 7.6, ry: 200 });
    const m = no.mesh(longship({ s: 1.5, sail: '#e6d8b8', stripe: '#b73426' }));
    no.travel(m, [[-1.6, 0, 16], [-1, 0, 9], [1, 0, 3], [2.2, 0, -1], [0, 0, 3], [-2, 0, 10], [-3.4, 0, 17], [-2.5, 0, 20]], { speed: 0.55, bob: 0.03 });
    if (no.near) {
      no.fire({ x: 2.6, z: 8.2, size: 0.35 });
      // falls into the fjords
      for (const [a, b, c, d] of [[-2.6, -5.4, -0.4, -2.2], [6.6, -2.4, 3.4, -1.4]] as const) no.fall([[a, no.h(a, b) - 0.1, b], [(a + c) / 2, no.h((a + c) / 2, (b + d) / 2) + 0.25, (b + d) / 2], [c, 0.05, d]], { w: 0.4 });
      no.plant('spruce', { mask: 'taiga', n: 1500, size: [0.45, 0.95] });
      no.weather({ kind: 'snow', amount: 0.14, x: 0, z: -5, reach: 12, height: 8, y: 3 });
    }
  }

  // ---------------------------------------------------------------- Asgard and the rainbow bridge
  {
    const at = new Vector3(33, 17, -33);
    const world = ctx.mesh(asgard(), { x: at.x, y: at.y, z: at.z, ry: -14, s: 1.05 }, { glow: 1.8, gloss: 0.15 });
    ctx.tick((t) => (world.position.y = at.y + Math.sin(t * 0.35) * 0.35));
    ctx.glow({ x: at.x, y: at.y + 3, z: at.z - 1, color: '#ffe6a0', size: 17, power: 0.26, pulse: 0.1 });
    // the bridge climbs from a Norwegian summit to the gate
    const curve = new CubicBezierCurve3(new Vector3(36, 8.6, -37), new Vector3(52, 19, -34), new Vector3(48, 27, -26), new Vector3(36, 17.4, -28));
    const bow = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uTime: ctx.air.uTime },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv;
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  float a = fract(vUv.y);
  float side = a < 0.5 ? a * 2.0 : (1.0 - a) * 2.0;
  vec3 c = hue(side * 0.8) * 1.25 + 0.15;
  float shine = 0.85 + 0.35 * sin(vUv.x * 40.0 - uTime * 3.0);
  gl_FragColor = vec4(c * shine, 0.82 * smoothstep(0.0, 0.06, vUv.x));
}`,
    });
    const band = new TubeGeometry(curve, 60, 0.8, 12, false);
    const bridge = new Mesh(band, bow);
    bridge.renderOrder = 6;
    ctx.put(bridge);
    if (ctx.near) {
      for (const [a, b] of [[37.6, -29.4], [28.6, -31]] as const) ctx.fall([[a, at.y + 0.2, b], [a + 0.3, at.y - 2, b + 0.5], [a + 0.4, at.y - 8, b + 0.7]], { w: 0.6, color: '#bfeeff', alpha: 0.6 });
      ctx.birds({ x: at.x, y: at.y + 6, z: at.z, n: 9, r: 8, color: '#fff2cc', size: 0.3 });
    }
  }

  // ---------------------------------------------------------------- growth
  const free = (x: number, z: number) => (Math.hypot(x - RAVENSTHORPE[0], (z - RAVENSTHORPE[1]) * 1.2) > 8.6 ? 1 : 0);
  ctx.plant('broad', { mask: 'oak', n: 3900, size: [0.45, 0.9], tint: ['#ffffff', '#d5ecb0', '#b8d69a', '#e8e6a8'], area: free });
  ctx.plant('golden', { mask: 'autumn', n: 1100, size: [0.45, 0.9] });
  ctx.plant('maple', { mask: 'autumn', n: 750, size: [0.45, 0.85], seed: 4 });
  ctx.plant('birch', { mask: 'autumn', n: 250, size: [0.45, 0.8], seed: 9 });
  // single trees and hedges give the open land its grain
  ctx.plant('broad', { n: 800, size: [0.35, 0.7], seed: 7, maxH: 2.8, area: (x, z) => free(x, z) * (Math.hypot(x - STONEHENGE[0], z - STONEHENGE[1]) > 8 && z > -30 ? 1 : 0) });
  ctx.plant('bush', { n: 2400, size: [0.3, 0.6], maxH: 3, area: (x, z) => free(x, z) * (Math.hypot(x - STONEHENGE[0], z - STONEHENGE[1]) > 6 ? 1 : 0) });
  ctx.plant('spruce', { n: 650, size: [0.4, 0.85], maxH: 4.6, minH: 1.8, area: (x, z) => (z < -8 || x < -14 ? 1 : 0) });
  ctx.plant('reed', { mask: 'fen', n: 700, size: [0.35, 0.6] });
  ctx.plant('boulder', { n: 450, size: [0.12, 0.45], minH: 2.4, maxSlope: 1.8 });

  // ---------------------------------------------------------------- weather and sky
  const big = raven(ctx.air, 4.6);
  ctx.put(big.object, true);
  ctx.tick(big.tick);
  ctx.travel(big.object, [[-9, 11, 6], [0, 12.5, 17], [13, 11, 11], [12, 13, -4], [-2, 12, -8]], { speed: 2.3, bank: 0.5 });

  if (ctx.near) {
    // banks of mist in the valleys and over the fens
    const mist: [number, number, number][] = [[-3, 12, 4], [14, 11, 5], [20, 2, 6], [13, -15, 5], [-13, 8, 4], [24, 22, 5], [-4, 39, 4], [9, -28, 4]];
    for (const [x, z, s] of mist) ctx.plume({ x, z, y: 0.35, ground: true, color: '#dfe6e2', n: 9, size: [s * 0.55, s * 0.9], height: 0.4, spread: s * 0.6, life: 24, alpha: 0.16, drift: [1.6, 0.6] });
    ctx.clouds({ y: 20, n: 6, reach: 72, hole: 0.72, alpha: 0.34 });
    ctx.weather({ kind: 'leaves', amount: 0.14, x: 0, z: 8, reach: 18, height: 6 });
    for (const [x, z] of [[-9, 13.4], [17, 10], [-11, -9], [12, -10.5], [-12, 35], [25, 0]] as const) ctx.fire({ x, z, size: 0.35 });

    // northern lights, hung behind the north coast and only there at night
    const veil = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uNoise: ctx.air.uNoise, uTime: ctx.air.uTime, uOn: { value: 0 } },
      vertexShader: `uniform float uTime; varying vec2 vUv;
void main() { vUv = uv; vec3 p = position; p.z += sin(p.x * 0.09 + uTime * 0.16) * 6.0 + sin(p.x * 0.23 - uTime * 0.1) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uOn; varying vec2 vUv;
void main() {
  float ray = texture2D(uNoise, vec2(vUv.x * 5.0 + uTime * 0.006, 0.3)).r;
  float fine = texture2D(uNoise, vec2(vUv.x * 19.0 - uTime * 0.011, 0.7)).r;
  float fall = smoothstep(0.0, 0.08, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 1.6);
  float ends = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
  float a = fall * ends * smoothstep(0.3, 0.75, ray) * (0.45 + fine);
  vec3 c = mix(vec3(0.15, 1.0, 0.55), vec3(0.55, 0.3, 0.9), smoothstep(0.1, 0.75, vUv.y));
  gl_FragColor = vec4(c * a * uOn * 1.3, 1.0);
}`,
    });
    for (const [z, y, w] of [[-56, 2, 150], [-78, 5, 190]] as const) {
      const g = new PlaneGeometry(w, 24, 90, 1);
      g.translate(0, 12, 0);
      const sheet = new Mesh(g, veil);
      sheet.position.set(-4, y, z);
      sheet.renderOrder = 7;
      ctx.put(sheet);
    }
    ctx.tick(() => (veil.uniforms.uOn!.value = night(ctx)));
  }
};
export default build;
