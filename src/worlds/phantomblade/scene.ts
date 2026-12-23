import { Color, DoubleSide, Group, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import type { Kit } from '../../engine/kit';
import { AIR_UNIFORMS } from '../../engine/glsl';
import { mulberry } from '../../engine/noise';
import { at, Karst, type Needle } from './karst';
import { MASSIF, LUSEE, MEIGU, outside, type Massif } from './shape';
import { banner, bridge, chain, eave8, gear, house, inkBamboo, inkMaple, inkPine, lantern, BRONZE, IRON, LAMP, PAPER, RED, RIDGE, STONE, TILE, TIMBER, WIN, type P3 } from './build';

const D = Math.PI / 180;

/** The needle the temple tower stands on, the temple wall, the prison and the last mountain. */
const TOWER: Needle = { x: 0, z: -6, r: 5.7, h: 9.5, flat: true, seed: 3 };
const WAND: Needle = { x: -19, z: -20, r: 6.4, h: 21, face: 3.4, seed: 5 };
const KERKER: Needle = { x: 16, z: -27, r: 3.7, h: 17, flat: true, seed: 11 };
const SEELE: Needle = { x: 34, z: -36, r: 4.8, h: 25, flat: true, seed: 23 };

/** x, z, radius, height */
const WILD: [number, number, number, number][] = [
  [-25.5, -16, 2.6, 15], [-13, -26, 3.2, 26], [-28, -25, 2.2, 18], [-40, -30, 3, 17], [-33, -39, 4, 23], [-8, -38, 3.1, 20], [4, -43, 2.7, 25], [-3, -30, 1.9, 13],
  [40, -29, 2.4, 19], [27, -42, 2.8, 22], [45, -13, 2.5, 15], [-44, -8, 2.8, 15], [-35, -13, 1.9, 11], [9, -18, 1.5, 11.5], [-10, -15, 1.3, 7.5], [44, 3, 1.8, 10],
  [-46, 33, 1.7, 8], [-14, 34, 1.5, 5.5], [11, 31, 2.1, 6.5], [21, 37, 1.3, 8.5], [46, 38, 1.6, 5], [-44, -43, 2.2, 13], [19, -42, 1.8, 14], [-22, -43, 2, 16],
  [44, -40, 2.4, 14], [9, -31, 1.4, 9], [-45, 24, 1.3, 7], [-13, -3, 1.1, 8], [10, -1, 1.2, 9], [39, 9, 1.1, 6.5], [-30, -3, 1.6, 9.5], [7, 40, 1.2, 4.5],
];

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;
  const rnd = mulberry(77);
  const rock = new Karst();
  type Item = { x: number; y: number; z: number; ry: number; s: number; c?: string };
  const pines: Item[] = [];
  const pine = (x: number, y: number, z: number, s: number) => pines.push({ x, y: y - 0.06, z, ry: rnd() * 360, s });

  // ---- the needles
  const needle = (n: Needle, woods = true) => {
    rock.add(n, near);
    if (!near || !woods) return;
    if (!n.flat) {
      const m = Math.round(n.r * n.r * 3.5) + 7;
      for (let i = 0; i < m; i++) {
        const a = rnd() * Math.PI * 2;
        const d = Math.sqrt(rnd()) * n.r * 0.55;
        pine(n.x + Math.sin(a) * d, n.h + 0.1 + (1 - d / n.r) * n.r * 0.2, n.z + Math.cos(a) * d, 0.6 + rnd() * 1.1);
      }
    }
    // trees that cling to the ledges
    const m = Math.round(n.r * (n.h + 2) * 0.9);
    for (let i = 0; i < m; i++) {
      const a = rnd() * Math.PI * 2;
      if (n.face !== undefined && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.1 && rnd() < 0.9) continue;
      const y = 2 + rnd() ** 0.6 * (n.h - 2.5);
      const p = at(n, a, y, -0.08);
      pine(p[0], p[1], p[2], 0.4 + rnd() * rnd() * 1.3);
    }
  };
  needle(TOWER);
  needle(WAND);
  needle(KERKER);
  needle(SEELE);
  WILD.forEach(([x, z, r, h], i) => {
    if (near || h > 8) needle({ x, z, r, h, seed: i + 2, lean: [(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9] });
  });
  // fluted columns all around the inhabited tables, so that their flanks are rock and not ramps
  if (near)
    (Object.values(MASSIF) as Massif[]).forEach((m, k) => {
      const count = Math.round((m.rx + m.rz) * 1.25);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rnd() * 0.3;
        // walk outwards to the edge
        let d = 0;
        while (outside(m, m.x + Math.cos(a) * d, m.z + Math.sin(a) * d) < 0.15 && d < 20) d += 0.25;
        const r = 0.75 + rnd() * 0.9;
        const x = m.x + Math.cos(a) * d;
        const z = m.z + Math.sin(a) * d;
        needle({ x, z, r, h: m.top - 0.25 - rnd() * rnd() * 1.6, flat: true, seed: k * 40 + i }, false);
        if (rnd() < 0.5) pine(x + Math.cos(a) * 0.3, m.top - 0.9 - rnd() * 1.4, z + Math.sin(a) * 0.3, 0.4 + rnd() * 0.4);
      }
    });
  ctx.mesh(rock.build(), {}, { paint: 0.85 });

  // ---- the temple tower that runs like a clock
  const tower = ctx.kit(STONE);
  const base = TOWER.h;
  const tx = TOWER.x;
  const tz = TOWER.z;
  /** how much the tower is blown up */
  const K = 1.18;
  tower.at({}, () => {
    tower.cyl(4.9, 5.2, 0.55, { c: '#6a685f', n: 8, ry: 22.5, smooth: false });
    tower.cyl(4.4, 4.6, 0.5, { c: STONE, y: 0.55, n: 8, ry: 22.5, smooth: false });
    let y = 1.05;
    for (let i = 0; i < 7; i++) {
      const R = 3.35 - i * 0.3;
      const H = 1.95 - i * 0.09;
      const machine = i === 2 || i === 4;
      if (machine) {
        // an open deck: iron drum, bronze bands, the fire of the boiler behind slats
        tower.cyl(R * 0.72, R * 0.72, H, { c: IRON, y, n: near ? 16 : 8, ao: 0.1 });
        tower.cyl(R * 0.77, R * 0.77, 0.18, { c: BRONZE, y: y + 0.28, n: 16 }).cyl(R * 0.77, R * 0.77, 0.18, { c: BRONZE, y: y + H - 0.45, n: 16 });
        if (near)
          tower.ring(16, R * 0.73, (k, j) => {
            if (j % 2) k.box(0.13, H * 0.4, 0.06, { c: LAMP, glow: 0.9, y: y + H * 0.3, ao: 0 });
            else k.ball(0.07, { c: '#a89a7c', y: y + H * 0.5, n: 6 });
          });
        tower.ring(8, R * 0.98, (k) => k.box(0.2, H, 0.2, { c: TIMBER, y }), 22.5);
      } else {
        tower.cyl(R * 0.9, R * 0.92, H, { c: PAPER, y, n: 8, ry: 22.5, smooth: false, ao: 0.35 });
        tower.ring(8, R * 0.92, (k) => k.box(0.19, H, 0.19, { c: TIMBER, y }), 22.5);
        if (near)
          tower.ring(8, R * 0.845, (k, j) => {
            k.box(R * 0.46, H * 0.56, 0.06, { c: TIMBER, y: y + H * 0.14, ao: 0 });
            k.box(R * 0.36, H * 0.44, 0.05, { c: (i + j) % 3 ? '#1a1613' : WIN, glow: (i + j) % 3 ? 0 : 0.8, y: y + H * 0.2, z: 0.03, ao: 0 });
            for (const s of [-0.09, 0.09]) k.box(0.04, H * 0.44, 0.03, { c: TIMBER, x: s * R, y: y + H * 0.2, z: 0.07, ao: 0 });
            k.box(R * 0.6, 0.1, 0.1, { c: TIMBER, y: y + H * 0.82, ao: 0 });
          });
      }
      if (!near) tower.ring(4, R * 0.95, (k) => k.box(R * 0.3, H * 0.4, 0.06, { c: i % 2 ? WIN : LAMP, glow: 0.9, y: y + H * 0.3, ao: 0 }), 0);
      // gallery with a rail at the foot of the storey
      tower.cyl(R * 1.19, R * 1.14, 0.12, { c: '#4a4238', y: y - 0.04, n: 8, ry: 22.5, smooth: false });
      if (near && i > 0)
        for (let s = 0; s < 8; s++) {
          const a0 = (s * 45 - 22.5) * D;
          const a1 = (s * 45 + 22.5) * D;
          const p = (a: number, h: number): P3 => [Math.sin(a) * R * 1.16, y + h, Math.cos(a) * R * 1.16];
          tower.beam(p(a0, 0.45), p(a1, 0.45), 0.07, { c: TIMBER });
          for (let j = 0; j < 4; j++) {
            const q = (h: number): P3 => [p(a0, h)[0] + ((p(a1, h)[0] - p(a0, h)[0]) * j) / 4, y + h, p(a0, h)[2] + ((p(a1, h)[2] - p(a0, h)[2]) * j) / 4];
            tower.beam(q(0.08), q(0.45), 0.05, { c: TIMBER });
          }
        }
      y += H;
      const top = i === 6;
      eave8(tower, y - 0.05, R * (top ? 0.12 : 0.72), R * 1.62, top ? 2 : 0.72, near);
      if (near)
        for (let s = 0; s < 8; s += 1) {
          if ((s + i) % 2) continue;
          const a = (s * 45 - 22.5) * D;
          lantern(tower, Math.sin(a) * R * 1.62, y - 0.62, Math.cos(a) * R * 1.62, 1.05);
        }
      y += top ? 1.7 : 0.3;
    }
    // mast with rings
    tower.cyl(0.1, 0.18, 3.2, { c: IRON, y, n: 8 });
    for (let i = 0; i < 4; i++) tower.cyl(0.55 - i * 0.09, 0.55 - i * 0.09, 0.14, { c: BRONZE, y: y + 0.5 + i * 0.45, n: 12 });
    tower.ball(0.3, { c: RED, glow: 0.5, y: y + 3, n: 9 });
    // banners down the front
    for (const s of [-1, 1]) {
      tower.box(1.7, 0.09, 0.09, { c: TIMBER, x: s * 2.05, y: 6.4, z: 3.05, ao: 0 });
      tower.box(0.82, 3.5, 0.05, { c: RED, glow: 0.16, x: s * 2.25, y: 2.9, z: 3.1, ao: 0.1 });
      for (let j = 0; j < 4; j++) tower.box(0.36, 0.34, 0.03, { c: '#1a1210', x: s * 2.25, y: 3.4 + j * 0.62, z: 3.14, ao: 0 });
    }
    // steps and gate
    for (let i = 0; i < 5; i++) tower.box(2.2, 0.2, 0.34, { c: '#8a877b', y: 0.9 - i * 0.2, z: 4.4 + i * 0.3, ao: 0 });
    tower.box(1.3, 1.45, 0.1, { c: '#140f0c', y: 1.05, z: 3.03, ao: 0 });
    tower.eaves(2.6, 0.55, 1.2, { c: TILE, y: 2.5, z: 3.3 });
    // arms that carry the engines
    for (const s of [-1, 1]) {
      tower.beam([s * 2.2, 4.7, -0.6], [s * 5.6, 4.2, -0.6], 0.42, { c: IRON });
      tower.beam([s * 2.4, 2.4, -0.6], [s * 4.9, 4.2, -0.6], 0.24, { c: IRON });
      tower.at({ x: s * 5.6, y: 2.6, z: -0.6 }, () => {
        tower.lathe([[0.95, 0], [0.62, 0.55], [0.7, 0.8], [0.7, 2.1], [0.45, 2.5], [0.001, 2.65]], { c: '#4c483f', n: near ? 14 : 7, ao: 0.2 });
        tower.cyl(0.76, 0.76, 0.16, { c: BRONZE, y: 0.95 }).cyl(0.76, 0.76, 0.16, { c: BRONZE, y: 1.8 });
        tower.cyl(0.7, 0.7, 0.05, { c: LAMP, glow: 1.3, y: 0.02, ao: 0 });
      });
    }
    // chimneys
    for (const [x, z] of [[2.7, -2.2], [-2.5, -2.5]] as const) {
      tower.cyl(0.24, 0.34, 6.2, { c: '#3a3833', x, z, y: 1, n: 8 });
      tower.cyl(0.34, 0.34, 0.24, { c: BRONZE, x, z, y: 7.2, n: 8 });
      tower.cyl(0.32, 0.32, 0.2, { c: BRONZE, x, z, y: 5, n: 8 });
    }
  });
  ctx.mesh(tower, { x: tx, y: base, z: tz, s: K }, { paint: 0.7, gloss: 0.08 });
  if (near) {
    for (const [x, z] of [[2.7, -2.2], [-2.5, -2.5]] as const) ctx.plume({ x: tx + x * K, y: base + 7.5 * K, z: tz + z * K, color: '#8c877d', n: 16, size: [0.35, 1.5], height: 6, drift: [2.4, 0.4], life: 8, alpha: 0.55 });
    for (const s of [-1, 1]) ctx.plume({ x: tx + s * 5.6 * K, y: base + 2.5 * K, z: tz - 0.6 * K, color: '#e2ddd0', n: 14, size: [0.45, 1.3], height: -3.6, drift: [s * 0.7, 0.3], life: 2.6, alpha: 0.6 });
  }

  // ---- the wheels
  const wheels: [number, number, number, number, number, number, number][] = [
    // x, y, z (from the tower's foot), radius, teeth, turns, facing
    [-4.5, 5.6, 4.1, 3.4, 32, 0.16, 0],
    [-7.55, 2.4, 4.05, 1.4, 13, -0.39, 0],
    [4.4, 10.8, 3.0, 1.9, 19, -0.26, 0],
    [6.1, 8.7, 2.95, 1.05, 10, 0.49, 0],
    [5.2, 6.8, -2.8, 2.9, 28, -0.13, 90],
    [-4.4, 12, -2.2, 2, 20, 0.2, -90],
  ];
  const holders = ctx.kit(IRON);
  wheels.forEach(([x, y, z, r, teeth, speed, ry], i) => {
    const m = ctx.mesh(gear(r, teeth, near), { x: tx + x, y: base + y, z: tz + z, ry }, { paint: 0.5, gloss: 0.2 });
    ctx.tick((t) => (m.rotation.z = t * speed + i));
    holders.beam([tx + x * 0.25, base + y, tz + z * 0.25], [tx + x, base + y, tz + z - (ry ? 0 : 0.35)], 0.34);
  });
  // chains from the eaves down to the rock
  for (const [a, b] of [
    [[-2.6, 9.8, 1.4], [-5, 0.3, 2.6]],
    [[2.6, 9.8, 1.4], [5.1, 0.3, 2.4]],
    [[-2.2, 11.8, -1], [-9.6, -1.5, -7]],
    [[2.2, 11.8, -1], [8.8, 2, -11]],
  ] as [P3, P3][])
    chain(holders, [tx + a[0] * K, base + a[1] * K, tz + a[2] * K], [tx + b[0], base + b[1], tz + b[2]], { sag: 1.1, w: near ? 0.14 : 0.3, link: near ? 0.55 : 5 });
  ctx.mesh(holders, {}, { paint: 0.5 });
  if (near) {
    // pistons pumping on both sides of the gate
    for (const s of [-1, 1]) {
      const cyl = ctx.kit(IRON).cyl(0.34, 0.34, 1.5, { n: 10 }).cyl(0.4, 0.4, 0.16, { c: BRONZE, y: 1.4, n: 10 });
      ctx.mesh(cyl, { x: tx + s * 3, y: base + 1, z: tz + 4.6 });
      const rod = ctx.kit('#a2957a').cyl(0.11, 0.11, 1.5, { n: 8 }).box(0.6, 0.24, 0.34, { c: IRON, y: 1.5 });
      const m = ctx.mesh(rod, { x: tx + s * 3, y: base + 1.7, z: tz + 4.6 }, { gloss: 0.3 });
      ctx.tick((t) => (m.position.y = base + 1.85 + Math.sin(t * 1.8 + (s > 0 ? Math.PI : 0)) * 0.45));
    }
    // counterweights swinging under the engine arms
    for (const s of [-1, 1]) {
      const w = ctx.kit(IRON);
      chain(w, [0, 0, 0], [0, -3, 0], { sag: 0, link: 0.36, w: 0.09 });
      w.cyl(0.3, 0.46, 0.8, { c: '#55524a', y: -3.8, n: 8 }).cyl(0.48, 0.48, 0.12, { c: BRONZE, y: -3.55, n: 8 });
      const m = ctx.mesh(w, { x: tx + s * 4.6, y: base + 5, z: tz - 0.7 });
      ctx.tick((t) => (m.rotation.z = Math.sin(t * 0.8 + s) * 0.13));
    }
  }

  // ---- temples clinging to the great wall
  const wall = ctx.kit(TIMBER);
  const zf = WAND.z + WAND.face!;
  const gallery = (cx: number, y: number, len: number, halls: number) => {
    wall.box(len, 0.16, 1.5, { c: '#5a4c3c', x: cx, y, z: zf + 0.65, ao: 0 });
    const posts = near ? Math.round(len / 0.75) : 3;
    for (let i = 0; i <= posts; i++) {
      const x = cx - len / 2 + (i * len) / posts;
      wall.beam([x, y - 2.4 - ((i * 5) % 3) * 0.3, zf + 0.25], [x, y, zf + 1.25], 0.09);
      wall.beam([x, y - 0.1, zf - 0.5], [x, y - 0.1, zf + 1.3], 0.11);
      if (near) wall.beam([x, y + 0.1, zf + 1.36], [x, y + 0.55, zf + 1.36], 0.05);
    }
    wall.beam([cx - len / 2, y + 0.55, zf + 1.36], [cx + len / 2, y + 0.55, zf + 1.36], 0.07);
    for (let i = 0; i < halls; i++) {
      const w = (len / halls) * 0.74;
      const x = cx - len / 2 + ((i + 0.5) * len) / halls;
      house(wall, { x, y: y + 0.16, z: zf + 0.5, w, d: 0.95, h: i % 2 ? 1.25 : 0.95, near, two: i === 1 });
      if (near) lantern(wall, x + w * 0.55, y + 0.75, zf + 1.35, 0.85);
    }
  };
  gallery(-19.6, 9.4, 5.4, 3);
  gallery(-17.8, 13.4, 4.2, 2);
  gallery(-20.4, 17, 3.2, 1);
  wall.beam([-17.2, 9.6, zf + 1.5], [-16, 13.4, zf + 1.5], 0.3, { c: '#5a4c3c' }).beam([-19.6, 13.6, zf + 1.5], [-21.5, 17, zf + 1.5], 0.3, { c: '#5a4c3c' });
  ctx.mesh(wall);
  if (near) ctx.fall([[-23.4, 16, zf - 0.6], [-23.6, 12, zf + 0.4], [-23.9, 6, zf + 1.3], [-24, -0.2, zf + 1.6]], { w: 0.55, color: '#f2eee2', alpha: 0.85 });

  // ---- the mountain of imprisonment
  const jail = ctx.kit(IRON);
  jail.at({ x: KERKER.x, y: KERKER.h, z: KERKER.z }, () => {
    jail.cyl(2.4, 2.9, 2.2, { c: '#262626', n: 6, smooth: false });
    jail.cyl(2.7, 2.7, 0.3, { c: '#3d3c38', y: 2.2, n: 6, smooth: false });
    jail.ring(6, 2.5, (k) => k.spire(0.3, 1.5, 4, { c: '#1c1c1c', y: 2.4 }));
    jail.box(1.7, 3, 1.7, { c: '#2b2b2a', y: 2.4 });
    jail.eaves(2.9, 0.8, 2.9, { c: '#1b1d1f', y: 4.1 }).eaves(2.5, 1.2, 2.5, { c: '#1b1d1f', y: 5.4 });
    for (let i = 0; i < 3; i++) jail.box(0.22, 0.5, 0.05, { c: LAMP, glow: 1, x: -0.5 + i * 0.5, y: 3.2, z: 0.88, ao: 0 });
    jail.box(0.8, 1, 0.08, { c: LAMP, glow: 0.7, z: 2.68, y: 0.1, ao: 0 });
  });
  // chains wound round the rock and stretched to its neighbours
  for (const [y, tilt] of [[6, 1.4], [10.5, -1.8], [14.2, 1]] as const) {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const p = (k: number): P3 => {
        const a = (k / n) * Math.PI * 2;
        return at(KERKER, a, y + Math.sin(a) * tilt, 0.22);
      };
      chain(jail, p(i), p(i + 1), { sag: 0.12, w: near ? 0.17 : 0.3, link: near ? 0.5 : 6 });
    }
  }
  const ties: [P3, P3][] = [
    [[16, 16, -24.6], [9, 11.4, -18]],
    [[13.5, 17, -28], [4.6, 22, -42]],
    [[18.6, 17, -27], [27.5, 18, -38]],
    [[18, 14, -25.5], [26, 8, -9]],
  ];
  for (const [a, b] of ties) chain(jail, a, b, { w: near ? 0.2 : 0.32, link: near ? 0.62 : 6 });
  if (near)
    for (const [a, b] of ties.slice(0, 3))
      for (const t of [0.35, 0.68]) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const p: P3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - len * 0.4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
        chain(jail, p, [p[0], p[1] - 1.6, p[2]], { sag: 0, link: 0.3, w: 0.08 });
        jail.at({ x: p[0], y: p[1] - 2.7, z: p[2] }, () => {
          jail.cyl(0.5, 0.5, 0.1, { c: IRON, n: 8 }).cone(0.56, 0.4, { c: IRON, y: 1, n: 8 });
          jail.ring(8, 0.46, (k) => k.cyl(0.035, 0.035, 1, { c: '#6a665c', n: 4 }));
        });
      }
  ctx.mesh(jail, {}, { paint: 0.6, gloss: 0.1 });

  // ---- the last mountain: a shrine and a sword as tall as a house
  const soul = ctx.kit(STONE);
  soul.at({ x: SEELE.x, y: SEELE.h, z: SEELE.z }, () => {
    soul.at({ x: 1.4, y: -0.6, z: -0.6, rz: -9 }, () => {
      soul.extrude([[0, 0], [0.55, 1.1], [0.5, 8], [-0.5, 8], [-0.55, 1.1]], 0.22, { c: '#5b5d5c', ao: 0.1 });
      soul.extrude([[0, 0.5], [0.08, 1.3], [0.08, 7.6], [-0.08, 7.6], [-0.08, 1.3]], 0.26, { c: '#2a2c2e', ao: 0 });
      soul.box(2.5, 0.42, 0.5, { c: BRONZE, y: 8 }).cyl(0.2, 0.2, 1.7, { c: '#2a1c18', y: 8.4, n: 8 }).ball(0.34, { c: BRONZE, y: 10, n: 8 });
      soul.extrude([[-0.1, 10.3], [0.14, 10.4], [1.7, 9.3], [1.3, 9], [2.1, 8], [0.5, 9.4]], 0.05, { c: RED, glow: 0.25, ao: 0 });
    });
    soul.cyl(2.3, 2.5, 0.4, { c: STONE, x: -1.4, z: 1, n: 8 });
    house(soul, { x: -1.6, y: 0.4, z: 1, w: 2.1, d: 1.6, h: 1.3, near, two: true, lamp: true });
    for (let i = 0; i < (near ? 7 : 3); i++) banner(soul, -3.4 + i * 0.85, 0, 3 - Math.abs(i - 3) * 0.3, 2.2, -15);
  });
  // a stair that winds up to it
  const steps = near ? 130 : 14;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const a = 1.2 - t * Math.PI * 3.1;
    const y = 2 + t * (SEELE.h - 2);
    const p = at(SEELE, a, y, 0.3);
    soul.box(0.75, 0.14, near ? 0.62 : 2, { c: i % 2 ? '#c2baa6' : '#a9a290', x: p[0], y, z: p[2], ry: a / D, ao: 0 });
    if (near && i % 9 === 0) lantern(soul, ...at(SEELE, a, y + 0.3, 0.6), 0.9);
  }
  ctx.mesh(soul, {}, { paint: 0.6 });

  // ---- Weeping Creek: a tea pavilion on stilts, a moon bridge, boulders in the water
  const creek = ctx.kit(TIMBER);
  creek.at({ x: -33.5, y: ctx.h(-33.5, 27.5), z: 27.5, ry: 25 }, () => {
    house(creek, { x: 0, y: 0.9, z: 0, w: 2.2, d: 1.6, h: 1.1, near, lamp: true, stilts: 0.9, two: true });
    for (let i = 0; i < 4; i++) creek.box(0.8, 0.12, 0.3, { c: '#6a5c4a', y: 0.7 - i * 0.22, z: 1.2 + i * 0.28, ao: 0 });
  });
  {
    const by = 2.45;
    const arc = (t: number, s: number): P3 => [-31.8 + t * 4.4, by + Math.sin(t * Math.PI) * 1.1, 27.6 - t * 1.2 + s];
    for (let i = 0; i < 14; i++) {
      creek.beam(arc(i / 14, 0), arc((i + 1) / 14, 0), 0.8, { c: i % 2 ? '#8e8a7e' : '#7c786d' });
      for (const s of [-0.45, 0.45]) {
        const a = arc(i / 14, s);
        const b = arc((i + 1) / 14, s);
        creek.beam([a[0], a[1] + 0.55, a[2]], [b[0], b[1] + 0.55, b[2]], 0.09, { c: '#3a2620' });
        if (i % 3 === 0) creek.beam(a, [a[0], a[1] + 0.6, a[2]], 0.09, { c: '#3a2620' });
      }
    }
  }
  for (let i = 0; i < (near ? 34 : 6); i++) {
    const x = -34 + rnd() * 10;
    const z = 20 + rnd() * 13;
    creek.rock(0.15 + rnd() * rnd() * 0.9, { c: i % 3 ? '#77756b' : '#4c4d48', x, y: ctx.h(x, z) - 0.15, z, seed: i });
  }
  ctx.mesh(creek, {}, { flicker: 0.1 });

  // ---- a gate and a shrine inside the red wood
  const grove = ctx.kit(TIMBER);
  grove.at({ x: -20.5, y: ctx.h(-20.5, 8), z: 8 }, () => {
    house(grove, { x: 0, y: 0.5, z: -1.6, w: 2.4, d: 1.7, h: 1.3, near, two: true, lamp: true });
    grove.box(3.2, 0.5, 2.4, { c: STONE, z: -1.6 });
    for (const z of [1, 2.6, 4.2]) {
      for (const s of [-0.7, 0.7]) grove.cyl(0.09, 0.11, 1.9, { c: '#1d1815', x: s, z, n: 6 });
      grove.box(2.2, 0.14, 0.2, { c: '#1d1815', y: 1.6, z });
      grove.eaves(2.4, 0.4, 0.7, { c: TILE, y: 1.9, z });
      if (near) lantern(grove, 0, 1.05, z, 1.1);
    }
  });
  ctx.mesh(grove, {}, { flicker: 0.1 });

  // ---- village of Lu: houses round the water and a bronze bell
  const lu = ctx.kit(PAPER);
  const g = (x: number, z: number) => ctx.h(x, z);
  const homes: [number, number, number, number, number, boolean?][] = [
    [-8.8, 15.5, 1.5, 1.1, 14], [-6, 13.6, 1.3, 1, -10], [-1.2, 13.4, 1.8, 1.2, 4, true], [2.2, 14.6, 1.3, 1, 22], [5, 16.8, 1.5, 1.1, -30],
    [-9.6, 19, 1.2, 0.95, 72], [-3.6, 15.9, 1.2, 0.9, 0], [6, 20.6, 1.2, 0.9, -76], [1, 16.2, 1.1, 0.85, -6],
  ];
  for (const [x, z, w, d, ry, two] of homes) house(lu, { x, y: g(x, z) - 0.05, z, w, d, h: 0.85, ry, near, two, lamp: true });
  // stilt houses over the lake, and a jetty
  for (const [x, z, ry] of [[-5.6, 23.4, 10], [-2.6, 24.6, -4], [1.4, 23.6, -18]] as const) house(lu, { x, y: 3.25, z, w: 1.4, d: 1, h: 0.8, ry, near, lamp: true, stilts: 0.9 });
  lu.box(0.6, 0.1, 3.4, { c: '#4a4034', x: -0.4, y: 2.9, z: 20 });
  // bell tower
  lu.at({ x: -11, y: g(-11, 16.5), z: 16.5 }, () => {
    lu.box(2, 0.5, 2, { c: STONE });
    for (const a of [-1, 1]) for (const b of [-1, 1]) lu.cyl(0.09, 0.11, 3, { c: TIMBER, x: a * 0.72, z: b * 0.72, y: 0.5, n: 6 });
    lu.box(1.8, 0.14, 1.8, { c: TIMBER, y: 2 });
    lu.lathe([[0.48, 0], [0.4, 0.2], [0.34, 0.75], [0.18, 0.98], [0.001, 1.02]], { c: '#8a7c58', y: 2.3, n: 12 });
    lu.eaves(3, 0.6, 3, { c: TILE, y: 3.5 }).eaves(2.1, 0.9, 2.1, { c: TILE, y: 4.1 });
    lu.ball(0.13, { c: RIDGE, y: 5, n: 6 });
  });
  ctx.mesh(lu, {}, { flicker: 0.1 });

  // ---- Pangzhen: a walled town with a gate, behind it the walled estate
  const pang = ctx.kit(PAPER);
  const py = 4.8;
  const wallLine = (pts: [number, number][], h = 0.75) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i]!, pts[i + 1]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ry = -Math.atan2(b[1] - a[1], b[0] - a[0]) / D;
      const x = (a[0] + b[0]) / 2;
      const z = (a[1] + b[1]) / 2;
      pang.box(len + 0.2, h, 0.28, { c: PAPER, x, y: g(x, z) - 0.1, z, ry });
      pang.roof(len + 0.35, 0.22, 0.55, { c: TILE, x, y: g(x, z) - 0.1 + h, z, ry });
    }
  };
  wallLine([[10.4, 9.6], [11.4, 13.6], [15.4, 15.2]]);
  wallLine([[18.6, 15], [22.6, 13], [24.4, 8.8]]);
  pang.at({ x: 17, y: g(17, 15), z: 15 }, () => {
    for (const s of [-1, 1]) pang.box(0.8, 1.8, 1, { c: STONE, x: s * 1.2 });
    pang.box(3.3, 0.5, 1.1, { c: TIMBER, y: 1.8 });
    pang.eaves(4.3, 0.7, 2.1, { c: TILE, y: 2.3 });
    pang.box(2, 0.6, 0.7, { c: PAPER, y: 2.9 });
    pang.eaves(3, 0.75, 1.6, { c: TILE, y: 3.5 });
    for (const s of [-1, 1]) lantern(pang, s * 0.6, 1.25, 0.65, 1.2);
  });
  const town: [number, number, number, number, number, boolean?][] = [
    [12.4, 10.8, 1.3, 1, 8], [14.6, 12.2, 1.2, 0.9, -12, true], [19.6, 12.2, 1.4, 1, 6], [21.8, 10, 1.2, 0.95, -20], [13, 8, 1.4, 1, 0, true],
    [19.4, 9.4, 1.1, 0.9, 90], [14.8, 9.6, 1.1, 0.85, 90], [22.6, 7.6, 1.1, 0.9, 84],
  ];
  for (const [x, z, w, d, ry, two] of town) house(pang, { x, y: g(x, z) - 0.05, z, w, d, h: 0.85, ry, near, two, lamp: z > 10 });
  wallLine([[13.6, 6.6], [13.6, 4.4], [21, 4.4], [21, 6.6]], 1);
  house(pang, { x: 17.2, y: py, z: 5.8, w: 3, d: 1.7, h: 1.25, near, two: true, lamp: true });
  ctx.mesh(pang, {}, { flicker: 0.1 });

  // ---- Crimson Manor: an abandoned courtyard full of red cloth
  const manor = ctx.kit(PAPER);
  const my = g(-41, 12);
  manor.at({ x: -41, y: my, z: 12 }, () => {
    for (const [x, z, w, d] of [[0, -2.7, 6, 0.3], [-3, 0, 0.3, 5.6], [3, 0, 0.3, 5.6], [-2, 2.8, 2.1, 0.3], [2, 2.8, 2.1, 0.3]] as const) {
      manor.box(w, 0.9, d, { c: '#b9b09c', x, z });
      manor.roof(w > d ? w + 0.2 : d + 0.2, 0.22, 0.55, { c: TILE, x, y: 0.9, z, ry: w > d ? 0 : 90 });
    }
    house(manor, { x: 0, y: 0, z: -1.3, w: 3, d: 1.5, h: 1.15, near, two: true });
    house(manor, { x: -2, y: 0, z: 0.9, w: 1.5, d: 1, h: 0.8, ry: 90, near });
    // moon gate
    manor.hoop(0.72, 0.16, { c: TIMBER, z: 2.8, y: 0 });
    manor.roof(2, 0.4, 0.8, { c: TILE, y: 1.55, z: 2.8 });
    for (const x of [-3.2, -1.3, 1.3, 3.2]) banner(manor, x, 0, 3.2, 2.4);
    for (const x of [-0.9, 0.9]) lantern(manor, x, 0.75, 3, 1.2);
  });
  ctx.mesh(manor, {}, { flicker: 0.15 });

  // ---- the Mandate's camp
  const camp = ctx.kit(PAPER);
  const cy = 7.2;
  const tents: [number, number, number][] = [[23.6, -9.6, 1], [25.6, -11, 0.85], [28.4, -9.4, 1.15], [28.8, -6.4, 0.85], [23.4, -6.8, 0.8]];
  for (const [x, z, s] of tents) {
    camp.spire(1.05 * s, 1.35 * s, 6, { c: '#b7ad96', x, y: g(x, z) - 0.05, z });
    camp.spire(0.3 * s, 0.4 * s, 6, { c: TIMBER, x, y: g(x, z) + 1.05 * s, z });
    camp.box(0.36 * s, 0.6 * s, 0.05, { c: '#1a1512', x, y: g(x, z) - 0.05, z: z + 0.82 * s, rx: -22, ao: 0 });
  }
  const stakes = near ? 74 : 8;
  for (let i = 0; i < stakes; i++) {
    const a = (i / stakes) * Math.PI * 2;
    if (Math.abs(a - Math.PI * 0.62) < 0.28) continue;
    const x = 26 + Math.cos(a) * 4.6;
    const z = -8 + Math.sin(a) * 3.8;
    camp.spire(near ? 0.14 : 0.4, 1.1 + (i % 3) * 0.14, 4, { c: '#4a3e30', x, y: cy - 0.25, z });
  }
  camp.at({ x: 22.6, y: cy, z: -8.4 }, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) camp.beam([a * 0.7, -0.2, b * 0.7], [a * 0.45, 2.8, b * 0.45], 0.13, { c: TIMBER });
    camp.box(1.3, 0.14, 1.3, { c: '#4a3e30', y: 2.5 });
    camp.eaves(2, 0.8, 2, { c: TILE, y: 3.4 });
  });
  for (const [x, z] of [[24.8, -5], [27.8, -4.8], [30.2, -8.4], [26.4, -8], [24.2, -11.6]] as const) banner(camp, x, g(x, z), z, 2.8, -10);
  ctx.mesh(camp);
  if (near) for (const [x, z] of [[26, -7.2], [27.2, -10]] as const) ctx.fire({ x, z, y: 0.05, size: 0.45, color: '#d83818' });

  // ---- Meigu Lake: pavilion at the end of a crooked bridge
  const meigu = ctx.kit(TIMBER);
  const wy = 3.15;
  const zig: [number, number][] = [[30.4, 26.2], [31.6, 24], [30.8, 22.6], [33.4, 21]];
  for (let i = 0; i < zig.length - 1; i++) {
    const [a, b] = [zig[i]!, zig[i + 1]!];
    meigu.beam([a[0], wy + 0.12, a[1]], [b[0], wy + 0.12, b[1]], 0.5, { c: '#8e8270' });
    for (const s of [-0.28, 0.28]) meigu.beam([a[0] + s, wy + 0.55, a[1]], [b[0] + s, wy + 0.55, b[1]], 0.06, { c: '#3a2c24' });
  }
  meigu.at({ x: 34, y: wy, z: 20 }, () => {
    meigu.cyl(2, 2.1, 0.35, { c: STONE, n: 8, ry: 22.5, smooth: false });
    meigu.ring(8, 1.45, (k) => k.cyl(0.09, 0.09, 1.55, { c: '#3a2620', y: 0.35, n: 6 }), 22.5);
    eave8(meigu, 1.9, 0.5, 2.5, 0.85, near);
    eave8(meigu, 3, 0.1, 1.4, 1, near);
    meigu.cyl(0.55, 0.55, 0.5, { c: PAPER, y: 2.6, n: 8 });
    meigu.ball(0.18, { c: BRONZE, y: 4, n: 7 });
    meigu.ring(8, 2.2, (k, i) => i % 2 === 0 && lantern(k, 0, 1.25, 0, 0.9), 0);
  });
  ctx.mesh(meigu, {}, { flicker: 0.1 });

  // ---- hanging bridges and waterfalls
  const ways = ctx.kit(TIMBER);
  const spans: [P3, P3][] = [
    [[-4.6, 9.5, -3.6], [-14.4, 5.4, 4.6]],
    [[0.6, 9.5, -0.9], [-2.6, 3.1, 12.4]],
    [[5, 9.5, -4.2], [13.6, 4.9, 5.4]],
    [[-4.4, 9.5, -9], [-15.4, 9.6, -16]],
    [[21.4, 4.9, 5.2], [25.2, 7.2, -3.4]],
    [[-27.4, 5.4, 9.4], [-36.6, 5.2, 11.8]],
    [[-24.4, 5.4, 12], [-27.8, 2.7, 19]],
    [[-19.2, 2.6, 25], [-11.2, 3, 20.4]],
    [[23.4, 4.8, 13.4], [28.4, 3.5, 16.8]],
  ];
  for (const [a, b] of spans) bridge(ways, a, b, { near });
  ctx.mesh(ways);
  if (near) {
    for (const [a, b] of [
      [[-30, 2.4, 33.6], [-30.6, -0.2, 36.4]],
      [[9, 4.6, 14], [8.4, -0.2, 17.4]],
      [[-13.4, 5.2, 11.6], [-12.6, -0.2, 14.8]],
      [[2.4, 9.2, -1.6], [3.4, -0.2, 1.6]],
    ] as [P3, P3][])
      ctx.fall([a, [(a[0] + b[0]) / 2, a[1] * 0.62, b[2] - (b[2] - a[2]) * 0.25], b], { w: 0.45, color: '#f4f0e6', alpha: 0.85 });
  }

  // ---- woods
  const mat = { paint: 0.5, leaf: 0.45, sway: 0.25, side: DoubleSide };
  if (near) {
    ctx.instances(inkPine(), pines, mat, true);
    ctx.plant(inkPine(), { mask: 'kiefer', n: 1700, size: [0.4, 1.15], seed: 2 });
    ctx.plant(inkMaple(), { mask: 'ahorn', n: 850, size: [0.55, 1.6], seed: 3, tint: ['#ffffff', '#c9a8a0', '#8a5a58'] });
    ctx.plant(inkPine(), { mask: 'ahorn', n: 260, size: [0.8, 1.7], seed: 9 });
    ctx.plant(inkBamboo(), { mask: 'bambus', n: 640, size: [0.85, 1.55], seed: 4, sway: 0.4, tint: ['#ffffff', '#d8ddc8', '#a8b4a0'] });
    // one old red maple in the manor, one beside the tower
    const old: Kit = inkMaple();
    ctx.instances(old, [{ x: -39, z: 13.2, s: 1.6 }, { x: 3.4, z: -2.6, s: 2.3 }, { x: -13, z: 17.4, s: 1.7 }], { ...mat }, false);
  } else {
    const far: Item[] = [];
    for (let i = 0; i < 46; i++) {
      const a = rnd() * 6.28;
      const d = Math.sqrt(rnd()) * 6.5;
      far.push({ x: MASSIF.wald.x + Math.cos(a) * d, y: MASSIF.wald.top, z: MASSIF.wald.z + Math.sin(a) * d * 0.8, ry: 0, s: 1.7 });
    }
    ctx.instances(ctx.kit('#a8140e').crown(0.45, { n: 0, y: 0.2 }), far, {}, true);
  }

  // ---- red sun by day, red moon by night
  disk(ctx, -18, 31, -44, 6.4);
  if (near) for (const [y, s] of [[13, 9], [18, 7], [23, 5]] as const) ctx.glow({ x: tx, y, z: tz + 3, color: '#ff3a20', size: s, power: 0.1, pulse: 0.12 });

  // ---- life
  if (near) {
    // fishing boats on the lake of Lu
    for (const [i, p] of [LUSEE, MEIGU].entries()) {
      const boat = ctx.kit('#3a3128');
      boat.extrude([[-0.8, 0.22], [-0.55, 0], [0.55, 0], [0.8, 0.22]], 0.42, { ry: 90 });
      boat.cyl(0.03, 0.03, 1.1, { c: TIMBER, n: 4 }).extrude([[0, 0.3], [0.55, 0.45], [0, 1.1]], 0.02, { c: '#c9c0a8', ry: 90 });
      boat.cone(0.2, 0.18, { c: '#8a7a50', y: 0.42, z: -0.45, n: 8 });
      const m = ctx.mesh(boat, {}, { side: DoubleSide });
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length;
      const cz = p.reduce((s, q) => s + q[1], 0) / p.length;
      const y = i ? 3.12 : 2.72;
      const path: P3[] = [0, 1, 2, 3, 4].map((k) => [cx + Math.cos((k / 5) * 6.28) * (i ? 3.9 : 3.2), y, cz + Math.sin((k / 5) * 6.28) * (i ? 3 : 1.5)]);
      ctx.travel(m, path, { speed: 0.35, offset: i * 0.3 });
    }
    cranes(ctx);
    ctx.clouds({ y: 0.7, n: 34, reach: 56, hole: 0.05, size: 0.8, alpha: 0.62, color: '#f1ecdf', speed: 0.35 });
    ctx.clouds({ y: 6, n: 8, reach: 66, hole: 0.72, size: 0.85, alpha: 0.4, color: '#f1ecdf', speed: 0.55 });
    ctx.weather({ kind: 'rain', amount: 0.07, x: -29, z: 26, reach: 10, height: 14 });
    ctx.weather({ kind: 'leaves', amount: 0.14, x: -19, z: 8, y: 4, reach: 10, height: 8, color: '#c01c10', speed: 0.5, size: 0.8 });
    // the red thread that shows the way to the next bell
    const thread = ctx.kit(LAMP);
    const way: [number, number][] = [[-33, 30], [-30, 28.6], [-27, 29.4], [-23, 27], [-20, 25.6], [-11.4, 20.6], [-11.2, 18], [-9, 17.4], [-4, 15], [-0.6, 15.6], [-2.4, 12.6]];
    for (let i = 0; i < way.length - 1; i++) {
      const [a, b] = [way[i]!, way[i + 1]!];
      if (i === 4) continue;
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
      const p = (t: number): P3 => {
        const x = a[0] + (b[0] - a[0]) * t + Math.sin(t * 6.28) * 0.18;
        const z = a[1] + (b[1] - a[1]) * t;
        return [x, ctx.h(x, z) + 0.14, z];
      };
      for (let k = 0; k < n; k++) thread.beam(p(k / n), p((k + 1) / n), 0.11, { glow: 1, ao: 0 });
    }
    ctx.mesh(thread, {}, { glow: 1.6, paint: 0 });
  }
};

/** A painted red disk that always faces the viewer. */
function disk(ctx: WorldCtx, x: number, y: number, z: number, r: number): void {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: { ...ctx.air, uR: { value: r }, uAt: { value: new Vector3(x, y, z) }, uTint: { value: new Color('#c01a10') } },
    // it hangs in the sky like the real thing: wherever one looks from, it stays behind the world
    vertexShader: /* glsl */ `uniform float uR; uniform vec3 uAt; varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 o = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float a = atan(cameraPosition.x - o.x, cameraPosition.z - o.z);
  vec3 p = vec3(uAt.x * cos(a) + uAt.z * sin(a), uAt.y, -uAt.x * sin(a) + uAt.z * cos(a));
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  mv.xy += position.xy * uR * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
uniform vec3 uTint; varying vec2 vUv;
void main() {
  vec2 q = vUv - 0.5;
  float n = texture2D(uNoise, vUv * 0.7).r;
  float n2 = texture2D(uNoise, vUv * vec2(0.3, 2.4) + 0.3).r;
  float d = length(q) * 2.0 + (n - 0.5) * 0.09;
  float a = smoothstep(0.9, 0.86, d);
  // night is when the sky is dark: the disk becomes a moon and gets a halo
  float night = 1.0 - smoothstep(0.03, 0.2, uHaze.r);
  float halo = smoothstep(1.05, 0.86, d) * (1.0 - a) * night * 0.5;
  vec3 c = uTint * (0.86 + (n2 - 0.5) * 0.45 + night * 0.12 * (n - 0.5) * 4.0);
  c = mix(c, uHaze, 0.06);
  gl_FragColor = vec4(c, max(a * 0.96, halo) * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  ctx.put(mesh);
}

/** White cranes in a loose line, beating their wings. */
function cranes(ctx: WorldCtx): void {
  const flock: [number, number, number][] = [[0, 0, 0], [-1.7, 0.3, -1.3], [1.8, -0.2, -1.5], [-3.3, 0.1, -2.8], [3.5, 0.4, -3], [-0.4, 0.8, -4]];
  const route: P3[] = [[-30, 17, 8], [-12, 19, 14], [14, 18, 6], [28, 21, -16], [8, 25, -28], [-24, 22, -16]];
  flock.forEach(([ox, oy, oz], i) => {
    const bird = new Group();
    const body = ctx.kit('#f1ede2');
    body.tube([[0, 0, -0.45], [0, 0, 0], [0, 0.1, 0.45], [0, 0.16, 0.75]], (t) => 0.13 * Math.sin(Math.PI * (0.12 + t * 0.76)), { n: 5 });
    body.cone(0.05, 0.26, { c: '#2a2a2a', y: 0.16, z: 0.75, rx: 90, n: 4 });
    body.ball(0.055, { c: RED, y: 0.16, z: 0.7, n: 5 });
    body.beam([0, -0.02, -0.4], [0, -0.05, -1.05], 0.04, { c: '#2a2a2a' });
    const trunk = ctx.mesh(body, {}, { thin: 0.5 });
    ctx.group.remove(trunk);
    bird.add(trunk);
    const wings: Mesh[] = [];
    for (const s of [1, -1]) {
      const w = ctx.kit('#f1ede2');
      w.face([[0, 0, 0.22], [s * 0.7, 0.02, 0.16], [s * 0.62, 0.02, -0.22], [0, 0, -0.16]], { ao: 0 });
      w.face([[s * 0.7, 0.02, 0.16], [s * 1.35, 0.03, -0.14], [s * 0.62, 0.02, -0.22]], { c: '#2e2e2e', ao: 0 });
      const wing = ctx.mesh(w, {}, { side: DoubleSide, thin: 0.6 });
      ctx.group.remove(wing);
      bird.add(wing);
      wings.push(wing);
    }
    const holder = new Group();
    bird.position.set(ox, oy, oz);
    bird.scale.setScalar(1.15);
    holder.add(bird);
    ctx.put(holder);
    ctx.travel(holder, route, { speed: 2.4 });
    ctx.tick((t) => wings.forEach((w, k) => (w.rotation.z = (k ? -1 : 1) * Math.sin(t * 3.2 + i * 1.7) * 0.5)));
  });
}

export default build;
