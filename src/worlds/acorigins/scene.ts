import { AdditiveBlending, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { boat, sailship, temple } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { ALEXANDRIA, FAIYUM, KROKODILOPOLIS, KYRENE, MEMPHIS, NILE, PHAROS, ROSETTA, DAMIETTA, SIWA, SPHINX, type P } from './map';
import { apis, camel, casing, colonnade, colossus, crocodile, eagle, felucca, hippo, obelisk, pharos, pylon, sobek, sphinx } from './models';

const LIGHT = '#ffb45a';
const STONE = '#d6b47e';
type V3 = [number, number, number];

/** Distance to a polyline. */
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

/** How much it is night: the sun of the second mood is far weaker. */
const night = (ctx: WorldCtx) => {
  const c = ctx.air.uSunColor.value;
  return Math.max(0, Math.min(1, (1.5 - (c.r + c.g + c.b) / 3) / 0.8));
};

const build: SceneBuilder = (ctx) => {
  const r = mulberry(77);

  // ---------------------------------------------------------------- Giza
  {
    const y = ctx.h(-5, 4) - 0.06;
    // the overview map lights from elsewhere: there the casing shines a little on its own
    const lift = ctx.near ? 0 : 0.2;
    ctx.mesh(casing(13.6, { courses: 22, lift }), { x: -1.2, y, z: -3.6 }, { glow: 1.6, gloss: 0.1 });
    ctx.mesh(casing(11, { courses: 18, lift, a: '#e2d4b2', b: '#cdbc96' }), { x: -11.6, y, z: 7.2 }, { glow: 1.6, gloss: 0.1 });
    ctx.mesh(casing(6.4, { courses: 12, lift, base: '#a8674a' }), { x: -18.6, y: ctx.h(-18.6, 15.4) - 0.06, z: 15.4 }, { glow: 1.6, gloss: 0.08 });
    for (const z of [-7.4, -3.8, -0.2]) ctx.mesh(casing(2.1, { courses: 6, door: false }), { x: 7.4, z, ground: true, y: -0.05 }, { glow: 1.4 });
    for (const x of [-21.4, -18.8, -16.2]) ctx.mesh(casing(1.7, { courses: 5, door: false }), { x, z: 20.2, ground: true, y: -0.05 }, { glow: 1.4 });

    // causeway from the middle pyramid to the valley temple beside the sphinx
    const way = ctx.kit('#cdae7c');
    way.beam([-6, y + 0.18, 9.6], [-2.4, ctx.h(-2.4, 13.6) + 0.16, 13.6], 0.7);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      for (const s of [0.55, -0.55]) way.box(0.18, 0.55, 0.18, { x: -6 + 3.6 * t - s * 0.75, z: 9.6 + 4 * t + s * 0.68, y: y + 0.1 });
    }
    ctx.mesh(way);
    ctx.mesh(colonnade(2.4, 1.8, 6, 4, 0.9), { x: -1.6, z: 14.4, ry: 40, ground: true });

    ctx.mesh(sphinx(), { x: 3.6, z: 10.6, ry: 55, s: 1.75, ground: true, y: -0.2 }, { glow: 1.2 });

    // tombs in rows
    if (ctx.near) {
      const tomb = ctx.kit('#c89c66').box(1, 0.34, 0.62, { top: 0.82 }).box(0.16, 0.2, 0.04, { z: 0.3, c: '#3d2b1c', ao: 0 });
      const items: { x: number; z: number; s: number; c: string }[] = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) items.push({ x: -14.6 + i * 1.6, z: -9 + j * 1.3, s: 0.85 + r() * 0.35, c: r() > 0.5 ? '#ffffff' : '#e0d0b8' });
      for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) items.push({ x: -12 + i * 1.5, z: 15.6 + j * 1.3, s: 0.75 + r() * 0.3, c: '#f0e4d0' });
      ctx.instances(tomb, items);
      for (const [x, z] of [[-3.6, 6.2], [6.4, 4.6], [-9, 14]] as const) ctx.fire({ x, z, size: 0.3 });
      // banners at the foot of the great one
      const flag = ctx.kit('#6b4a2c');
      flag.cyl(0.03, 0.045, 1.5, { n: 5 }).box(0.5, 0.62, 0.03, { x: 0.27, y: 0.82, c: '#1f8f8c', ao: 0 }).box(0.5, 0.1, 0.034, { x: 0.27, y: 0.82, c: '#e8b23c', ao: 0 });
      for (let i = 0; i < 5; i++) ctx.mesh(flag, { x: -5 + i * 1.9, z: 3.9, ground: true });
    }
    // light on the golden tips
    for (const [x, z, h] of [[-1.2, -3.6, 9], [-11.6, 7.2, 7.3], [-18.6, 15.4, 4.3]] as const) ctx.glow({ x, z, y: y + h, color: '#ffc85a', size: 2.6, power: 0.45, pulse: 0.25 });
  }

  // ---------------------------------------------------------------- Memphis
  {
    const [x, z] = [MEMPHIS[0] + 0.1, MEMPHIS[1] + 4.4];
    const y = ctx.h(x, z) - 0.04;
    const t = ctx.kit(STONE);
    // the great temple: pylon, court, hall
    t.at({ z: 1.5 }, (k) => k.add(pylon()));
    t.add(colonnade(2.6, 2.0, 6, 5, 1.0), { z: -0.1 });
    t.box(2.4, 1.35, 1.2, { z: -1.75, top: 0.92 }).box(2.34, 0.14, 1.16, { z: -1.75, y: 1.35, c: '#2f7f86', ao: 0 });
    t.windows(1.6, 0.3, 6, 1, { y: 0.55, z: -1.13, c: LIGHT });
    for (const s of [1, -1]) {
      t.add(obelisk(3.3), { x: s * 0.75, z: 2.6 });
      t.add(colossus(1.7), { x: s * 1.8, z: 2.3 });
    }
    ctx.mesh(t, { x, y, z, ry: -6, s: 1.25 }, { glow: 2.4, gloss: 0.08 });
    ctx.mesh(apis(), { x: x - 3.9, z: z + 0.6, ry: 28, s: 1.35, ground: true }, { glow: 2, gloss: 0.15 });
    ctx.town({ x, z: z - 0.3, r: 5.4, n: 110, style: 'egypt', size: 0.52, lights: LIGHT, area: (a, b) => (Math.abs(a - x) < 3.2 && b > z - 3.6 && b < z + 5 ? 0 : off(a, b, NILE) > 1.7 && Math.hypot(a - SPHINX[0], b - SPHINX[1]) > 4.2 && Math.hypot(a - x + 3.9, b - z - 0.6) > 1.6 ? 1 : 0) });
    if (ctx.near) {
      for (const s of [1, -1]) ctx.fire({ x: x + s * 1.4, z: z + 3.4, size: 0.35 });
      const pier = ctx.kit('#8a6238');
      pier.box(2.4, 0.1, 0.7, { y: 0.2 });
      for (let i = 0; i < 6; i++) pier.cyl(0.06, 0.06, 0.6, { x: -1 + i * 0.4, z: 0.3, y: -0.3, n: 5 });
      ctx.mesh(pier, { x: 10.2, z: z + 0.4 });
    }
  }

  // ---------------------------------------------------------------- Alexandria and the Pharos
  {
    const [x, z] = ALEXANDRIA;
    const y = ctx.h(x, z);
    const lib = ctx.kit('#e8dcc0');
    lib.add(temple({ w: 2.3, d: 1.7, h: 1.05, cols: 8, c: '#ece0c6', roof: '#b4603a', steps: 4 }));
    lib.ball(0.5, { y: 1.75, z: -0.1, half: true, c: '#2f8f94', n: 16 }).cone(0.07, 0.4, { y: 2.2, z: -0.1, c: '#e8ae32', n: 6 });
    lib.windows(1.4, 0.3, 5, 1, { y: 0.45, z: 0.6, c: LIGHT });
    ctx.mesh(lib, { x: x - 0.4, y: y - 0.05, z: z - 0.6, s: 1.4 }, { glow: 2.4 });
    // the colonnaded street down to the harbour
    const street = ctx.kit('#efe6d0');
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) street.cyl(0.07, 0.085, 0.75, { x: s * 0.42, z: i * 0.42 - 1.6, n: 7 }).box(0.2, 0.06, 0.2, { x: s * 0.42, z: i * 0.42 - 1.6, y: 0.75, ao: 0 });
    ctx.mesh(street, { x: x + 1.9, y: y - 0.03, z: z + 0.2 });
    ctx.town({ x, z, r: 4.3, n: 110, style: 'greek', pattern: 'grid', ry: 14, size: 0.55, lights: LIGHT, area: (a, b) => (Math.hypot(a - x + 0.4, b - z + 0.6) > 2.2 && Math.abs(a - x - 1.9) > 0.75 ? 1 : 0) });
    if (ctx.near) {
      ctx.mesh(obelisk(2.2), { x: x + 1.9, z: z - 2.3, ground: true });
      ctx.fire({ x: x - 1.9, z: z + 1.0, size: 0.3 });
    }

    const [px, pz] = PHAROS;
    const py = Math.max(0.3, ctx.h(px, pz)) - 0.08;
    ctx.mesh(pharos(), { x: px, y: py, z: pz, ry: 14 }, { glow: 2.2, gloss: 0.1 });
    ctx.plume({ x: px, y: py + 8.8, z: pz, color: '#ff7a22', hot: '#ffe29a', n: 14, size: [0.75, 0.2], height: 1.5, spread: 0.18, life: 1.0, alpha: 0.95, add: true, glow: 2.6, drift: [0.3, 0.1] });
    ctx.plume({ x: px, y: py + 10.4, z: pz, color: '#8a7f74', n: 16, size: [0.4, 1.6], height: 3.4, life: 7, alpha: 0.28, drift: [3.2, 0.8] });
    ctx.glow({ x: px, y: py + 8.8, z: pz, color: '#ffa03a', size: 7, power: 0.7, pulse: 0.15 });
    // at night the mirror throws its beam across the sea
    if (ctx.near) {
      const mat = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { uOn: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uOn; varying vec2 vUv; void main() { float s = 1.0 - abs(vUv.y - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.8, 0.45), s * s * (1.0 - vUv.x) * (1.0 - vUv.x) * 0.5 * uOn); }',
      });
      const geo = new PlaneGeometry(17, 1.7);
      geo.translate(8.5, 0, 0);
      const beam = new Mesh(geo, mat);
      beam.position.set(px, py + 8.7, pz);
      beam.rotation.order = 'YXZ';
      beam.rotation.x = -0.7;
      ctx.put(beam);
      ctx.tick((t) => {
        mat.uniforms.uOn!.value = night(ctx);
        beam.rotation.y = t * 0.5 + 2.4;
      });
      // harbour mole, galleys and fishing boats
      const mole = ctx.kit('#cbb288');
      mole.box(0.5, 0.45, 5.2, { y: -0.1 });
      for (let i = 0; i < 6; i++) mole.box(0.16, 0.34, 0.16, { x: 0.22, z: -2.4 + i * 0.95, y: 0.35 });
      ctx.mesh(mole, { x: px + 0.5, z: -25.4 });
      for (const [a, b, ry, s] of [[-10.6, -25.6, 60, 1.7], [-18.4, -23.8, -30, 1.5], [-9.4, -27.6, 100, 1.4]] as const) ctx.mesh(sailship({ s, masts: 1, sail: '#efe2c4', stripe: '#1f7f86', hull: '#6b4428' }), { x: a, z: b, ry, y: -0.05 });
      const ship = ctx.mesh(sailship({ s: 2.6, masts: 1, sail: '#f3e6c8', stripe: '#b8482c', hull: '#5b3822', flag: '#e8b23c' }));
      ctx.travel(ship, [[-22, 0, -34], [-4, 0, -38], [15, 0, -37], [30, 0, -33], [20, 0, -44], [-8, 0, -45]], { speed: 0.9, bob: 0.04 });
      const ship2 = ctx.mesh(sailship({ s: 2.0, masts: 1, sail: '#efe2c4', stripe: '#1f7f86', hull: '#6b4428' }));
      ctx.travel(ship2, [[-23, 0, -30], [-30, 0, -39], [-12, 0, -40], [-6, 0, -33], [-8, 0, -30], [-18, 0, -33]], { speed: 0.6, bob: 0.04, offset: 0.4 });
    }
  }

  // ---------------------------------------------------------------- Siwa
  {
    const [x, z] = [SIWA[0] - 0.4, SIWA[1] - 0.2];
    const y = ctx.h(x, z) - 0.1;
    const k = ctx.kit('#c89a64');
    // the rock of the oracle with its temple and old mud houses clinging to it
    k.rock(1.9, { c: '#b98a54', y: -0.5, seed: 11, squash: 0.95, rough: 0.3 }).rock(1.15, { c: '#c49560', x: 0.3, y: 0.55, seed: 23, rough: 0.3 });
    k.box(1.9, 0.3, 1.5, { x: 0.2, y: 1.85, c: '#d8b47c' });
    k.at({ x: 0.2, y: 2.12 }, (q) => {
      q.add(colonnade(1.3, 0.8, 5, 3, 0.55), { z: 0.15 });
      q.box(1.1, 0.95, 0.6, { z: -0.3, top: 0.9, c: '#e4c794' }).box(1.06, 0.1, 0.58, { z: -0.3, y: 0.95, c: '#2f7f86', ao: 0 }).box(0.26, 0.55, 0.05, { z: 0.01, c: '#2a1c12', ao: 0 });
    });
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.283 + r() * 0.3;
      const d = 1.35 + r() * 0.55;
      const h = 0.25 + (1.95 - d) * 0.9 + r() * 0.3;
      k.box(0.42, h, 0.4, { x: Math.sin(a) * d, z: Math.cos(a) * d, ry: (a * 180) / Math.PI, c: ['#c09260', '#d0a672', '#b28456'][i % 3], top: 0.9 });
      if (i % 2 === 0) k.windows(0.2, 0.14, 1, 1, { x: Math.sin(a) * (d + 0.23), z: Math.cos(a) * (d + 0.23), y: h * 0.5, ry: (a * 180) / Math.PI, c: LIGHT, size: 0.09 });
    }
    ctx.mesh(k, { x, y, z, s: 1.3 }, { glow: 2.6 });
    ctx.town({ x, z, r: 5, n: 48, style: 'egypt', size: 0.55, lights: LIGHT, area: (a, b) => (Math.hypot(a - x, b - z) > 3 ? 1 : 0) });
    if (ctx.near) ctx.fire({ x: x + 2.6, z: z + 1.8, size: 0.35 });
  }

  // ---------------------------------------------------------------- Faiyum and Krokodilopolis
  {
    const [x, z] = [KROKODILOPOLIS[0] + 0.6, KROKODILOPOLIS[1] + 0.4];
    ctx.mesh(sobek(), { x: x - 0.9, z: z - 0.2, ry: -8, s: 1.55, ground: true }, { glow: 2, gloss: 0.15 });
    // the arena
    const k = ctx.kit('#d3ae76');
    const oval = (a: number, b: number) => Array.from({ length: 16 }, (_, i) => [Math.sin(i * 0.3927) * a, Math.cos(i * 0.3927) * b] as const);
    k.wall(oval(1.3, 1.0), 0.62, 0.24, { closed: true, c: '#cda672', merlon: 0.1 }).wall(oval(0.9, 0.65), 0.28, 0.2, { closed: true, c: '#e0bd86', merlon: 0 });
    k.slab(oval(0.82, 0.58), 0.08, { c: '#e8cd94' });
    ctx.mesh(k, { x: x + 2, z: z + 0.6, s: 1.3, ground: true, y: -0.05 });
    ctx.town({ x, z, r: 3.4, n: 40, style: 'egypt', size: 0.52, lights: LIGHT, area: (a, b) => (Math.hypot(a - x - 2, b - z - 0.6) > 2.1 && Math.hypot(a - x + 0.9, b - z + 0.2) > 0.9 ? 1 : 0) });

    if (ctx.near) {
      const croc = crocodile();
      const swim = (path: V3[], o: number) => {
        const m = ctx.mesh(croc, { s: 1.5 });
        ctx.travel(m, path, { speed: 0.35, offset: o });
      };
      swim([[-9, 0.14, 22.4], [-5, 0.14, 22], [-4.4, 0.14, 23.4], [-8, 0.14, 24]], 0);
      swim([[-10, 0.14, 23.6], [-7, 0.14, 21.6], [-5.4, 0.14, 23.8], [-8.4, 0.14, 23.2]], 0.5);
      for (const [a, b, ry] of [[-7.4, 23.4, 40], [-6.6, 22.6, 110], [-9.4, 21.8, 200], [14.6, 36, 30]] as const) ctx.mesh(hippo(), { x: a, z: b, ry, y: 0.04, s: 1.1 });
      for (const [a, b, ry] of [[-4.4, 22.4, 80], [-10.2, 24.2, 300]] as const) ctx.mesh(boat({ s: 1.1, sail: '#efe2c4' }), { x: a, z: b, ry, y: 0.16 });
    }
  }

  // ---------------------------------------------------------------- Kyrene
  {
    const [x, z] = KYRENE;
    const y = ctx.h(x, z);
    ctx.mesh(temple({ w: 1.6, d: 2.5, h: 0.9, cols: 6, c: '#e8ddc4', roof: '#b65a38' }), { x: x - 0.6, y: y - 0.05, z: z - 0.9, ry: 20 });
    const k = ctx.kit('#d8c8a4');
    for (let i = 0; i < 4; i++) k.lathe([[1.0 + i * 0.3, 0], [1.3 + i * 0.3, 0.2 + i * 0.16]], { n: 18, sweep: 220, c: i % 2 ? '#e4d6b4' : '#c8b490' });
    k.cyl(0.95, 0.95, 0.06, { c: '#d9b878', n: 18 }).box(1.8, 0.7, 0.4, { z: 1.4, c: '#d8c8a4' });
    ctx.mesh(k, { x: x + 1.7, y: y - 0.02, z: z + 0.5, ry: 70, s: 0.9 });
    ctx.town({ x, z, r: 3.4, n: 46, style: 'greek', size: 0.52, lights: LIGHT, area: (a, b) => (Math.hypot(a - x - 1.7, b - z - 0.5) > 2 && Math.hypot(a - x + 0.6, b - z + 0.9) > 1.7 ? 1 : 0) });
  }

  // ---------------------------------------------------------------- along the Nile
  const villages: [number, number, number][] = [[15.4, 26, 1.4], [8.8, 34, 1.3], [17.8, 39, 1.2], [9.2, 9, 1.0], [14.8, 4, 1.3], [15.4, -10, 1.6], [4.4, -15, 1.7], [9.6, -23, 1.5], [-0.6, -24, 1.3], [19, -23, 1.4]];
  for (const [x, z, rr] of villages) ctx.town({ x, z, r: rr, n: Math.round(rr * 11), style: 'egypt', size: 0.55, lights: LIGHT, area: (a, b) => (ctx.mask('water', a, b) < 0.1 ? 1 : 0) });

  // feluccas
  const sailing = (line: P[], side: number, speed: number, offset: number, s: number, sail?: string) => {
    const there = line.map(([a, b]) => [a + side, 0.14, b] as V3);
    const back = [...line].reverse().map(([a, b]) => [a - side, 0.14, b] as V3);
    const m = ctx.mesh(felucca(sail), { s });
    ctx.travel(m, [...there, ...back], { speed, offset, bob: 0.02 });
  };
  sailing(NILE, 0.42, 0.9, 0.05, 1.35);
  sailing(NILE, 0.42, 0.9, 0.3, 1.2, '#d86a3c');
  if (ctx.near) {
    sailing(NILE, 0.42, 0.9, 0.55, 1.3);
    sailing(NILE, 0.42, 0.9, 0.8, 1.15, '#2a9a98');
    sailing(ROSETTA, 0.22, 0.6, 0.15, 1.0);
    sailing(ROSETTA, 0.22, 0.6, 0.65, 0.95, '#d86a3c');
    sailing(DAMIETTA, 0.22, 0.6, 0.4, 1.0);
  }

  // ---------------------------------------------------------------- desert life
  if (ctx.near) {
    const cloths = ['#b33c28', '#1f7f86', '#e8b23c', '#7a3a5a'];
    const caravan = (path: [number, number][], n: number, start: number) => {
      const pts = path.map(([a, b]) => [a, 0, b] as V3);
      for (let i = 0; i < n; i++) {
        const m = ctx.mesh(camel(cloths[i % 4]!), { s: 1.55 });
        ctx.travel(m, pts, { speed: 0.45, ground: true, offset: start - i * 0.018 });
      }
    };
    caravan([[-30, 9], [-24, 2], [-18, -6], [-19, -13], [-27, -12], [-33, -2]], 7, 0.2);
    caravan([[-19, 21], [-12, 16], [-8, 17], [-9, 30], [-18, 34], [-25, 27]], 6, 0.6);

    // flags of sand blowing off the crests
    const crests: [number, number, number][] = [];
    for (let x = -42; x < 2; x += 3.2)
      for (let z = -6; z < 46; z += 3.2) {
        let best: [number, number, number] | null = null;
        for (let i = 0; i < 9; i++) {
          const a = x + (i % 3) * 1.05;
          const b = z + Math.floor(i / 3) * 1.05;
          const h = ctx.h(a, b) - (ctx.h(a - 1.6, b - 0.7) + ctx.h(a + 1.6, b + 0.7)) / 2;
          if (!best || h > best[2]) best = [a, b, h];
        }
        if (best && best[2] > 0.2 && ctx.dry(best[0], best[1])) crests.push(best);
      }
    crests.sort((a, b) => b[2] - a[2]);
    for (const [x, z] of crests.slice(0, 22)) ctx.plume({ x, z, y: 0.05, ground: true, color: '#f3dcae', n: 14, size: [0.15, 1.0], height: 0.45, drift: [3.0, 1.4], spread: 0.5, life: 3.6, alpha: 0.4 });
    ctx.weather({ kind: 'sand', amount: 0.14, x: -24, z: 24, reach: 24, height: 5 });

    // a lost army's leftovers: broken columns and half buried heads
    const ruin = ctx.kit('#c9a06a');
    ruin.cyl(0.14, 0.17, 1.1, { n: 8 }).cyl(0.14, 0.17, 0.6, { x: 0.6, n: 8 }).cyl(0.15, 0.15, 0.9, { x: 0.2, z: 0.7, y: 0.02, rz: 90, ry: 30, n: 8 }).box(0.9, 0.18, 0.3, { x: 0.3, y: 1.1 });
    for (const [x, z, ry] of [[-21, -3, 20], [-9, 33, 140], [-28, 33, 70], [23, -12, 10], [27, 24, 200], [-44, 20, 90]] as const) ctx.mesh(ruin, { x, z, ry, ground: true, y: -0.1 });
    ctx.mesh(colossus(2.4), { x: -23, z: 30, ry: 40, ground: true, y: -0.9 });
    // lonely temple and pylon in the eastern hills
    ctx.mesh(pylon(), { x: 23.5, z: 13, ry: -55, ground: true, y: -0.15, s: 0.8 });
    ctx.mesh(obelisk(2), { x: 22.4, z: 11.8, ground: true, y: -0.1 });
  }

  // ---------------------------------------------------------------- growth
  ctx.plant('palm', { mask: 'palm', n: 5200, size: [0.42, 0.95], tint: ['#ffffff', '#d8e8b8', '#f0e8b0'], minH: 0.06 });
  ctx.plant('cypress', { mask: 'cyrene', n: 500, size: [0.4, 0.8] });
  ctx.plant('olive', { mask: 'cyrene', n: 700, size: [0.45, 0.8], seed: 3 });
  ctx.plant('reed', { n: 1100, size: [0.35, 0.6], tint: ['#c8e090', '#ffffff'], area: (x, z) => (ctx.mask('water', x + 0.7, z) > 0.5 || ctx.mask('water', x - 0.7, z) > 0.5 || ctx.mask('water', x, z + 0.7) > 0.5 ? 1 : 0) });
  ctx.plant('rock', { n: 650, size: [0.12, 0.7], tint: ['#f0c890', '#ffdcae', '#d8a878'], maxSlope: 1.6, area: (x, z) => (ctx.mask('palm', x, z) < 0.05 && Math.hypot(x + 6, z - 6) > 17 && Math.hypot(x - FAIYUM[0], z - FAIYUM[1]) > 7 ? 1 : 0) });

  // ---------------------------------------------------------------- sky
  // at night the Milky Way lies mirrored on the sea north of Egypt, and braziers ring the plateau
  if (ctx.near) {
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uNoise: ctx.air.uNoise, uTime: ctx.air.uTime, uOn: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main() { vW = position + vec3(0.0, 0.0, -90.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uOn; varying vec3 vW;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float stars(vec2 p, float cut) {
  vec2 c = floor(p), f = fract(p) - 0.5;
  float r = h(c);
  if (r < cut) return 0.0;
  return smoothstep(0.22, 0.02, length(f - (vec2(h(c + 3.1), h(c + 7.7)) - 0.5) * 0.5)) * (0.7 + 0.3 * sin(uTime * (1.0 + r * 4.0) + r * 90.0));
}
void main() {
  float outside = max(1.0 - smoothstep(-56.0, -50.0, vW.z), smoothstep(50.0, 57.0, abs(vW.x)));
  float n = texture2D(uNoise, vW.xz * 0.008).r * 0.65 + texture2D(uNoise, vW.xz * 0.031).r * 0.35;
  float d = (vW.z + 92.0 + vW.x * 0.34) / 22.0 + (n - 0.5) * 1.6;
  float band = exp(-d * d);
  float st = stars(vW.xz * 0.6, 0.965 - band * 0.09) + stars(vW.xz * 1.1 + 17.0, 0.975 - band * 0.12) * 0.6;
  vec3 c = vec3(0.85, 0.9, 1.0) * st * 1.8 + mix(vec3(0.12, 0.14, 0.36), vec3(0.34, 0.24, 0.4), n) * band * smoothstep(0.25, 0.75, n) * 1.3;
  gl_FragColor = vec4(c * outside * uOn * (1.0 - smoothstep(150.0, 235.0, length(vW.xz))), 1.0);
}`,
    });
    const geo = new PlaneGeometry(460, 300);
    geo.rotateX(-Math.PI / 2);
    const sea = new Mesh(geo, mat);
    sea.position.set(0, 1.4, -90);
    sea.renderOrder = 4;
    ctx.put(sea);
    ctx.tick(() => (mat.uniforms.uOn!.value = night(ctx)));
    for (const [x, z] of [[5.6, -8.6], [5.8, 2.6], [-8, -10.4], [-17, 3], [-6, 13.4], [-22.5, 17.5], [-15, 19]] as const) ctx.fire({ x, z, size: 0.34 });
  }
  const bird = eagle(ctx.air, 4.2);
  ctx.put(bird.object, true);
  ctx.tick(bird.tick);
  ctx.travel(bird.object, [[-12, 13, -2], [-3, 14, 10], [8, 12.5, 6], [6, 13.5, -8], [-6, 15, -11]], { speed: 2.4, bank: 0.55 });
  ctx.birds({ x: 11, y: 4, z: -4, n: 14, r: 9, color: '#f4efe2', size: 0.3 });
  ctx.birds({ x: -9, y: 3, z: -30, n: 10, r: 7, color: '#eeeae0', size: 0.3 });
};
export default build;
