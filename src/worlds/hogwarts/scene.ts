import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Matrix4, Mesh, Quaternion, ShaderMaterial, Vector3, type Material } from 'three';
import type { Kit } from '../../engine/kit';
import { AIR_UNIFORMS, LIGHT, SHADOW_PARS } from '../../engine/glsl';
import { solidMaterial } from '../../engine/materials';
import { dragon } from '../../engine/models';
import { mulberry } from '../../engine/noise';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { arches, along, crookedHouse, curve, DARK, GOLD, lancet, slit, SLATE, STONE, STONE2, tower, TRIM, WIN, WIN2, wing, gableRoof, WOOD, type P3 } from './build';
import { castle } from './castle';
import { BRIDGE, CASTLE, DECK_Y, FELDCROFT, GREENHOUSES, HOGSMEADE, LAKE_Y, ROCK_W, VIADUCT, type P2 } from './shape';

/** 0 on the October evening, 1 in the Christmas night. Read from the light so that it follows the mood change. */
const nightOf = (c: WorldCtx) => {
  const s = c.air.uSunColor.value;
  return Math.min(1, Math.max(0, (2.6 - (s.r + s.g)) / 1.2));
};

/** Snow settles on everything that looks up, but only in the second mood. */
function snowy<T extends Mesh>(m: T, snow: { value: number }): T {
  const mat = m.material as ShaderMaterial;
  mat.uniforms['uSnow'] = snow;
  mat.fragmentShader = mat.fragmentShader
    .replace('uniform float uGlow;', 'uniform float uGlow;\nuniform float uSnow;')
    .replace('float sh = sunShadow(vW, n);', 'alb = mix(alb, vec3(0.62, 0.7, 0.86), uSnow * smoothstep(0.22, 0.75, n.y) * step(vG, 0.02));\n  float sh = sunShadow(vW, n);');
  return m;
}

interface Env {
  c: WorldCtx;
  snow: { value: number };
  /** meshes whose windows burn brighter at night */
  lit: { u: { value: number }; day: number; dark: number }[];
}

function add(e: Env, k: Kit, at: Parameters<WorldCtx['mesh']>[1] = {}, mat: Parameters<WorldCtx['mesh']>[2] = {}, day = 1.6, dark = 3.2): Mesh {
  const m = snowy(e.c.mesh(k, at, mat), e.snow);
  e.lit.push({ u: (m.material as ShaderMaterial).uniforms['uGlow'] as { value: number }, day, dark });
  return m;
}

// ======================================================================= the rock
const ROCKC = ['#665d55', '#766a5e', '#5a534f', '#83755f', '#6d6660'];

/** A broken column of bedrock. */
function column(k: Kit, x: number, z: number, y0: number, y1: number, r: number, seed: number, near: boolean): void {
  const rnd = mulberry(seed * 77 + 5);
  const n = near ? 7 : 5;
  const rows = near ? 4 : 1;
  const rib = Array.from({ length: n }, () => 0.7 + rnd() * 0.6);
  const rings: P3[][] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const q = r * (1.35 - 0.55 * t) * (j % 2 ? 1.1 : 0.94);
    rings.push(rib.map((f, i) => {
      const a = (i / n) * Math.PI * 2 + seed;
      const g = q * f * (0.9 + rnd() * 0.2);
      return [x + Math.cos(a) * g, y0 + (y1 - y0) * t + (j && j < rows ? (rnd() - 0.5) * 0.7 : (rnd() - 0.5) * 0.3 * (j ? 1 : 0)), z - Math.sin(a) * g] as P3;
    }));
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const a = rings[j]![i]!;
      const b = rings[j]![(i + 1) % n]!;
      const c = rings[j + 1]![(i + 1) % n]!;
      const d = rings[j + 1]![i]!;
      k.tris([a, b, c, a, c, d], { c: ROCKC[Math.floor(rnd() * ROCKC.length)]!, ao: 0 });
    }
  const top = rings[rows]!;
  for (let i = 0; i < n; i++) k.tris([[x, y1 + 0.15, z], top[i]!, top[(i + 1) % n]!], { c: rnd() > 0.5 ? '#6a6440' : '#7a7060', ao: 0 });
}

function crags(e: Env): void {
  const c = e.c;
  const k = c.kit('#6d645a');
  const r = mulberry(31);
  let seed = 0;
  for (let i = 0; i < ROCK_W.length; i++) {
    const a = ROCK_W[i]!;
    const b = ROCK_W[(i + 1) % ROCK_W.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / (c.near ? 1.05 : 3)));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      const dx = x - CASTLE.x;
      const dz = z - CASTLE.z;
      const l = Math.hypot(dx, dz) || 1;
      const out = 0.15 + r() * 0.3;
      const px = x + (dx / l) * out;
      const pz = z + (dz / l) * out;
      const foot = Math.min(LAKE_Y - 0.3, c.h(px + dx / l, pz + dz / l) - 0.6);
      const top = CASTLE.top - 0.15 - (r() ** 2) * 2.6;
      column(k, px, pz, foot, top, (c.near ? 0.55 : 1.3) + r() * 0.6, seed++, c.near);
      if (top < CASTLE.top - 0.8 && c.near) {
        const bx = px + (dx / l) * 0.1;
        const bz = pz + (dz / l) * 0.1;
        k.crown(0.28 + r() * 0.22, { c: r() > 0.5 ? '#8a5a18' : '#2e421e', tip: r() > 0.5 ? '#d89c30' : '#5c7032', x: bx, y: top - 0.05, z: bz, n: 0, seed });
      }
      if (c.near && r() > 0.6) for (let q = 0; q < 2; q++) {
        const h = 0.55 + r() * 0.5;
        const tx = px + (dx / l) * (0.75 + r() * 0.4) + (r() - 0.5) * 0.6;
        const tz = pz + (dz / l) * (0.75 + r() * 0.4);
        const ty = foot + 1.3 + r() * 1.6;
        k.cone(h * 0.26, h, { c: '#1f3020', x: tx, y: ty, z: tz, n: 6 }).cone(h * 0.18, h * 0.7, { c: '#2c4228', x: tx, y: ty + h * 0.5, z: tz, n: 5 });
      }
      if (c.near && r() > 0.45) column(k, px + (dx / l) * 0.8 + (r() - 0.5), pz + (dz / l) * 0.8 + (r() - 0.5), foot, foot + 1.6 + r() * 2.6, 0.45 + r() * 0.35, seed++, true);
    }
  }
  add(e, k, {}, { paint: 1 });
}

// ======================================================================= castle, boathouse, bridge
function school(e: Env): void {
  const c = e.c;
  const k = c.kit(STONE);
  castle(k, c.near);
  add(e, k, { x: CASTLE.x, y: CASTLE.top, z: CASTLE.z }, { paint: 0.75 }, 1.5, 3.0);

  // the boathouse at the foot of the rock, with the stair climbing up
  const b = c.kit(STONE2);
  b.at({ x: 3.6, z: 0.9, y: LAKE_Y - 0.1 }, () => {
    b.box(2.6, 0.45, 1.7, { c: DARK });
    b.box(2.1, 1.0, 1.25, { c: STONE, y: 0.45 });
    gableRoof(b, 2.2, 1.3, 0.95, 1.45, SLATE, c.near);
    for (const x of [-0.6, 0, 0.6]) lancet(b, x, 0.6, 0.64, 0.26, 0.6, { frame: c.near });
    if (c.near) {
      for (let i = 0; i < 7; i++) b.box(0.34, 0.08, 1.2, { c: WOOD, x: -2.6 + i * 0.37, y: 0.22, z: 0.5 });
      for (const x of [-2.6, -1.5, -0.4]) b.cyl(0.05, 0.05, 0.6, { c: WOOD, x, y: -0.1, z: 1.1, n: 5 }).box(0.11, 0.13, 0.11, { c: WIN, x, y: 0.55, z: 1.1, glow: 1.6, ao: 0 });
    }
  });
  if (c.near) {
    const flights: [P3, P3][] = [[[2.2, 1.5, 0.7], [-1.0, 3.1, 0.25]], [[-1.0, 3.1, 0.25], [1.6, 4.7, 0.05]], [[1.6, 4.7, 0.05], [-1.2, 6.5, -1.5]]];
    for (const [p, q] of flights) {
      const n = 13;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = p[0] + (q[0] - p[0]) * t;
        const y = p[1] + (q[1] - p[1]) * t;
        const z = p[2] + (q[2] - p[2]) * t + 0.55;
        b.box(0.28, 0.13, 0.6, { c: TRIM, x, y, z, ao: 0 });
        if (i % 4 === 0) b.box(0.07, 0.46, 0.07, { c: WOOD, x, y, z: z + 0.28 }).box(0.1, 0.11, 0.1, { c: WIN, x, y: y + 0.46, z: z + 0.28, glow: 1.5, ao: 0 });
      }
    }
  }
  add(e, b, {}, {});

  // the long stone bridge
  const s = c.kit(STONE);
  const deck = CASTLE.top - 0.1;
  const path = curve(BRIDGE.map((p) => [...p] as P2), 6);
  arches(s, path, deck, { w: 1.15, span: 2.8, c: '#b39d7a', c2: TRIM, pointed: true, near: c.near, ground: (x, z) => c.h(x, z) });
  // a watch tower half way and the gate on the far knoll
  const mid = along(path, cumulate(path), cumulate(path).at(-1)! * 0.5);
  for (const sgn of [1, -1]) tower(s, { x: mid[0] + sgn * 0.62, z: mid[1] + sgn * 0.74, y: 0.6, r: 0.42, h: deck + 1.2, cone: 1.6, near: c.near, n: 8, rows: 6 });
  for (const sgn of [1, -1]) tower(s, { x: -26.3 + sgn * 0.85, z: 7.2 + sgn * 0.85, y: CASTLE.top - 0.6, r: 0.62, h: 2.9, cone: 1.9, near: c.near });
  add(e, s, {}, { paint: 0.8 });
}

function cumulate(p: P2[]): number[] {
  const l = [0];
  for (let i = 1; i < p.length; i++) l.push(l[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]));
  return l;
}

// ======================================================================= viaduct and red steam train
function railway(e: Env): void {
  const c = e.c;
  const deck = DECK_Y;
  const way = curve(VIADUCT.map((p) => [...p] as P2), c.near ? 8 : 3);
  const k = c.kit('#b4aa98');
  arches(k, way, deck, { w: 1.15, span: 1.95, c: '#b0a48e', c2: '#d0c6ae', near: c.near, ground: (x, z) => c.h(x, z) });

  // tunnel mouths in both hills
  const portal = (p: P2, q: P2) => {
    const ry = (Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI;
    k.at({ x: p[0], y: deck, z: p[1], ry }, () => {
      for (const s of [1, -1]) k.box(0.45, 1.75, 0.9, { c: STONE2, x: s * 0.82, y: -0.2 });
      k.box(2.2, 0.55, 0.95, { c: STONE2, y: 1.45 }).box(2.4, 0.14, 1.1, { c: TRIM, y: 2, ao: 0 });
      k.box(1.2, 1.5, 0.1, { c: '#0c0a0a', z: -0.35, ao: 0 });
      if (c.near) {
        k.hoop(0.66, 0.12, { c: TRIM, y: 0.82, z: 0.47, arc: 180, n: 10 });
        for (let i = 0; i < 7; i++) k.rock(0.5, { c: ROCKC[i % 5]!, x: (i < 4 ? -1.45 - (i % 2) * 0.3 : 1.45 + (i % 2) * 0.3), y: -0.6 + (i % 4) * 0.55, z: -0.5, seed: i });
      }
    });
  };
  const a = way[0]!;
  const b = way[way.length - 1]!;
  portal(a, way[1]!);
  portal(b, way[way.length - 2]!);

  // rails
  if (c.near) for (let i = 0; i < way.length - 1; i++) {
    const p = way[i]!;
    const q = way[i + 1]!;
    const dx = q[0] - p[0];
    const dz = q[1] - p[1];
    const l = Math.hypot(dx, dz);
    const nx = -dz / l;
    const nz = dx / l;
    for (const s of [0.22, -0.22]) k.beam([p[0] + nx * s, deck + 0.17, p[1] + nz * s], [q[0] + nx * s, deck + 0.17, q[1] + nz * s], 0.05, { c: '#55504c' });
    for (let j = 0; j < 3; j++) k.box(0.62, 0.04, 0.12, { c: '#453628', x: p[0] + (dx * j) / 3, y: deck + 0.12, z: p[1] + (dz * j) / 3, ry: (Math.atan2(dx, dz) * 180) / Math.PI, ao: 0 });
  }
  add(e, k, {}, { paint: 0.8 });

  // ---- the train
  const RED = '#a3271f';
  const BLACKIRON = '#232226';
  const loco = c.kit(RED);
  const wheels = (kk: Kit, zs: number[], r: number) => {
    for (const z of zs) for (const s of [1, -1]) {
      kk.lathe([[r, 0], [r, 0.07]], { c: BLACKIRON, x: s * 0.27 + 0.035, y: r, z, rz: 90, n: c.near ? 10 : 5 });
      if (c.near) kk.lathe([[r * 0.35, 0], [r * 0.35, 0.02]], { c: RED, x: s * 0.33 + 0.01, y: r, z, rz: 90, n: 6 });
    }
  };
  loco.box(0.6, 0.12, 2.0, { c: BLACKIRON, y: 0.24 });
  loco.lathe([[0.26, 0], [0.26, 1.2]], { c: RED, y: 0.62, z: -0.3, rx: 90, n: c.near ? 14 : 8 });
  loco.lathe([[0.27, 0], [0.27, 0.22], [0.2, 0.28]], { c: BLACKIRON, y: 0.62, z: 0.9, rx: 90, n: c.near ? 14 : 8 });
  loco.cyl(0.11, 0.08, 0.36, { c: BLACKIRON, y: 0.84, z: 0.82, n: 8 }).ball(0.13, { c: GOLD, y: 0.78, z: 0.25, n: 8, half: true });
  loco.box(0.64, 0.66, 0.55, { c: RED, y: 0.34, z: -0.62 }).box(0.72, 0.09, 0.68, { c: BLACKIRON, y: 1.0, z: -0.62 });
  for (const s of [1, -1]) {
    slit(loco, s * 0.325, 0.66, -0.62, s * 90, 0.3, 0.24, WIN2);
    loco.box(0.04, 0.05, 1.6, { c: GOLD, x: s * 0.27, y: 0.55, z: 0.15, ao: 0 });
  }
  loco.box(0.12, 0.12, 0.08, { c: '#fff2c0', y: 0.4, z: 1.2, glow: 1.6, ao: 0 }).spire(0.26, 0.32, 4, { c: BLACKIRON, y: 0.2, z: 1.15, rx: 90 });
  // tender
  loco.box(0.62, 0.45, 0.7, { c: RED, y: 0.3, z: -1.4 }).box(0.5, 0.12, 0.55, { c: '#121214', y: 0.75, z: -1.4 });
  wheels(loco, [-0.62, -0.1, 0.34], 0.2);
  wheels(loco, [0.74, -1.22, -1.6], 0.13);

  const car = c.kit('#8e221c');
  car.box(0.6, 0.12, 1.55, { c: BLACKIRON, y: 0.2 }).box(0.66, 0.6, 1.62, { c: '#9a251e', y: 0.3 }).box(0.68, 0.06, 1.64, { c: GOLD, y: 0.46, ao: 0 });
  car.lathe([[0.36, 0], [0.36, 1.62]], { c: '#4a4448', y: 0.78, z: -0.81, rx: 90, n: 8, sweep: 360 });
  for (const s of [1, -1]) for (let i = 0; i < (c.near ? 6 : 3); i++) slit(car, s * 0.334, 0.58, -0.64 + i * (c.near ? 0.256 : 0.6), s * 90, 0.16, 0.22, WIN2);
  wheels(car, [-0.55, 0.55], 0.12);

  const track = [...way];
  const lens = cumulate(track);
  const total = lens[lens.length - 1]!;
  const units: Mesh[] = [add(e, loco, {}, { paint: 0.3, gloss: 0.3 })];
  const offsets = [0];
  for (let i = 0; i < 5; i++) {
    units.push(add(e, car, {}, { paint: 0.3, gloss: 0.3 }));
    offsets.push(2.85 + i * 1.78);
  }
  const length = offsets[offsets.length - 1]! + 1;
  const loop = total + length;
  // puffs of steam that stay behind in the air
  const puff = c.kit('#e8e4de');
  puff.crown(0.5, { c: '#e8e4de', n: c.near ? 1 : 0, lumps: 0.3, ao: 0.25, y: -0.4 });
  const N = c.near ? 26 : 8;
  const steam: InstancedMesh = c.instances(puff, Array.from({ length: N }, () => ({ x: 0, z: 0 })), { opacity: 0.6, leaf: 0.55, thin: 0.6 }, true);
  steam.frustumCulled = false;
  const M = new Matrix4();
  const Q = new Quaternion();
  const V = new Vector3();
  const S = new Vector3();
  const move = (t: number) => {
    // at the moment of the photograph the engine is two thirds across
    const head = (((t - 20) * 1.6 + total * 0.7) % loop + loop) % loop;
    units.forEach((u, i) => {
      const s = head - offsets[i]!;
      u.visible = s > 0.3 && s < total - 0.3;
      const p = along(track, lens, s);
      const f = along(track, lens, s + 0.5);
      const g = along(track, lens, s - 0.5);
      u.position.set(p[0], deck + 0.17, p[1]);
      u.rotation.y = Math.atan2(f[0] - g[0], f[1] - g[1]);
    });
    for (let i = 0; i < N; i++) {
      const age = (i + ((t * 2.2) % 1)) / N;
      const s = head + 0.8 - age * 9;
      const p = along(track, lens, Math.max(0, Math.min(total, s)));
      const on = s > 0.3 && s < total + age * 6 && head < total + age * 9;
      const size = on ? (0.28 + age * 1.25) * (1 - Math.max(0, age - 0.75) * 3.6) : 0;
      V.set(p[0] - age * age * 1.2 + Math.sin(i * 7.3) * age * 0.35, deck + 1.45 + age * 2.1 + Math.sin(i * 3.1) * age * 0.3, p[1] + Math.cos(i * 5.1) * age * 0.4);
      steam.setMatrixAt(i, M.compose(V, Q, S.setScalar(size)));
    }
    steam.instanceMatrix.needsUpdate = true;
  };
  move(20);
  c.tick(move);
}

// ======================================================================= Hogsmeade
function village(e: Env): void {
  const c = e.c;
  const { x: X, z: Z } = HOGSMEADE;
  const r = mulberry(404);
  const variants = [0, 1, 2, 3].map((v) => {
    const k = c.kit();
    crookedHouse(k, v, c.near);
    return k;
  });
  const spots: { x: number; z: number; ry: number; s: number; y: number }[][] = [[], [], [], []];
  // two rows along the winding high street, then a few behind
  const street = (u: number): P2 => [X - 5.6 + u * 11.4, Z + Math.sin(u * 5.2) * 0.9];
  let n = 0;
  for (const [off, count, s0] of [[1.0, 13, 1.02], [-1.0, 13, 1.1], [2.4, 8, 0.85], [-2.5, 9, 0.9], [-3.8, 5, 0.8]] as const) {
    for (let i = 0; i < count; i++) {
      if (!c.near && n++ % 3) continue;
      const u = (i + 0.5 + (r() - 0.5) * 0.35) / count;
      const [x, z] = street(Math.abs(off) > 2 ? 0.1 + u * 0.8 : u);
      const zz = z + off + (r() - 0.5) * 0.35;
      spots[Math.floor(r() * 4)]!.push({ x, z: zz, y: -0.04, ry: (off > 0 ? 180 : 0) + (r() - 0.5) * 28 + (off < 0 ? 0 : 0), s: s0 * (0.85 + r() * 0.35) * (c.near ? 1 : 1.3) });
    }
  }
  variants.forEach((k, i) => {
    const m = snowy(c.instances(k, spots[i]!, { glow: 1.8 }), e.snow);
    e.lit.push({ u: (m.material as ShaderMaterial).uniforms['uGlow'] as { value: number }, day: 1.6, dark: 3.4 });
  });

  // the inn with its three hanging signs' worth of windows, the tall narrow shop, the owl tower
  const k = c.kit('#cbb48c');
  k.at({ x: X + 0.6, z: Z + 2.6, y: c.h(X + 0.6, Z + 2.6) - 0.05, ry: -8 }, () => {
    k.box(2.3, 0.95, 1.4, { c: '#8d7a64' });
    k.box(2.5, 0.85, 1.55, { c: '#d2bd94', y: 0.95, rz: -2 });
    gableRoof(k, 2.6, 1.6, 1.35, 1.8, '#5a3a30', c.near);
    for (let i = 0; i < 4; i++) {
      lancet(k, -0.85 + i * 0.57, 0.2, 0.71, 0.3, 0.5, { frame: c.near });
      lancet(k, -0.85 + i * 0.57, 1.15, 0.79, 0.28, 0.48, { frame: c.near });
    }
    k.box(0.22, 1.3, 0.22, { c: '#6b554a', x: 0.8, y: 2.2, rz: -7 }).box(0.55, 0.36, 0.05, { c: GOLD, x: -1.45, y: 0.85, z: 0.75, glow: 0.35 });
  });
  k.at({ x: X - 2.4, z: Z - 0.05, y: c.h(X - 2.4, Z) - 0.05, ry: 14 }, () => {
    k.box(0.85, 1.3, 0.85, { c: '#9a8468', rz: 3 });
    k.box(1.0, 1.0, 1.0, { c: '#cbb48c', x: -0.07, y: 1.3, rz: -4 });
    k.spire(0.82, 1.9, 4, { c: '#3f4660', x: -0.01, y: 2.28, rz: 6 });
    lancet(k, 0, 0.12, 0.44, 0.45, 0.75, { frame: c.near, c: WIN2 });
    lancet(k, -0.06, 1.55, 0.5, 0.34, 0.55, { frame: c.near });
  });
  tower(k, { x: X - 6.4, z: Z - 2.6, y: c.h(X - 6.4, Z - 2.6) - 0.1, r: 0.6, h: 3.4, cone: 1.8, near: c.near, c: STONE2 });
  // the station of lamps along the street
  if (c.near) for (let i = 0; i < 12; i++) {
    const [x, z] = street((i + 0.3) / 12);
    const y = c.h(x, z);
    k.box(0.05, 0.6, 0.05, { c: DARK, x, y, z }).box(0.13, 0.15, 0.13, { c: WIN, x, y: y + 0.6, z, glow: 2, ao: 0 });
  }
  add(e, k, {}, {});
  if (c.near) {
    for (let i = 0; i < 7; i++) {
      const s = spots[i % 4]![(i * 3) % spots[i % 4]!.length]!;
      c.plume({ x: s.x, y: c.h(s.x, s.z) + 2.1, z: s.z, color: '#b9b2b0', n: 10, height: 2.6, size: [0.18, 0.8], alpha: 0.4, drift: [1, 0.3], life: 8 });
    }
    c.glow({ x: X, y: HOGSMEADE.y + 1.2, z: Z, color: '#ff9a3c', size: 7, power: 0.14 });
  }
}

// ======================================================================= greenhouses
function greenhouses(e: Env): void {
  const c = e.c;
  const { x: X, z: Z } = GREENHOUSES;
  const frame = c.kit('#d8d4bc');
  const glass = c.kit('#bfe4d2');
  const inside = c.kit('#44662c');
  const r = mulberry(12);
  for (const [dx, dz, w, ry] of [[-0.6, -1.7, 3.6, -8], [0.2, 0.5, 4.2, -8], [1.0, 2.7, 3.0, -8]] as const) {
    const y = c.h(X + dx, Z + dz) - 0.05;
    const at = { x: X + dx * 1.3, y, z: Z + dz * 1.3, ry, s: 1.3 };
    frame.at(at, () => {
      frame.box(w, 0.28, 1.45, { c: '#a8906e' });
      const n = c.near ? Math.round(w / 0.42) : 3;
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 + (i * w) / n;
        for (const s of [1, -1]) {
          frame.box(0.05, 0.72, 0.05, { c: '#d8d4bc', x, y: 0.26, z: s * 0.7 });
          frame.beam([x, 0.98, s * 0.72], [x, 1.55, 0], 0.05, { c: '#d8d4bc' });
        }
      }
      frame.box(w, 0.06, 0.07, { c: '#d8d4bc', y: 1.53 }).box(w, 0.05, 1.48, { c: '#d8d4bc', y: 0.96, ao: 0 });
      if (c.near) for (let i = 0; i < n; i += 2) frame.spire(0.05, 0.22, 4, { c: GOLD, x: -w / 2 + (i * w) / n, y: 1.55 });
      for (const x of [-w * 0.3, 0, w * 0.3]) frame.box(0.14, 0.14, 0.14, { c: WIN2, x, y: 1.15, glow: 1.6, ao: 0 });
    });
    glass.at(at, () => {
      glass.box(w - 0.03, 0.7, 1.38, { c: '#bfe4d2', y: 0.28, ao: 0 });
      glass.roof(w, 0.56, 1.46, { c: '#d4f0e0', y: 0.98 });
    });
    inside.at(at, () => {
      for (let i = 0; i < (c.near ? 14 : 3); i++) inside.crown(0.14 + r() * 0.17, { c: i % 3 ? '#3f6a2c' : '#7a8a34', tip: '#b8c862', x: -w / 2 + 0.25 + r() * (w - 0.5), y: 0.24, z: (r() - 0.5) * 0.8, n: 0, seed: i });
    });
  }
  add(e, inside, {}, {});
  add(e, frame, {}, { paint: 0.4 });
  c.mesh(glass, {}, { opacity: 0.2, gloss: 0.9, paint: 0 });
  c.glow({ x: X + 0.3, y: GREENHOUSES.y + 0.9, z: Z + 0.5, color: '#ffd880', size: 3.4, power: 0.42 });
}

// ======================================================================= the countryside
function countryside(e: Env): void {
  const c = e.c;
  const near = c.near;
  const k = c.kit(STONE2);
  const r = mulberry(77);
  const house = (x: number, z: number, ry: number, s: number, v: number) =>
    k.at({ x, z, y: c.h(x, z) - 0.05, ry, s }, () => crookedHouse(k, v, near));

  // Feldcroft: cottages among the fields, dry stone walls, a broken tower on the rise
  const F = FELDCROFT;
  for (const [dx, dz, ry, v] of [[-2.2, -0.6, 20, 2], [-0.4, 1.4, -30, 0], [1.8, 0.3, 40, 1], [0.6, -1.9, 0, 2], [2.8, 2.2, -10, 3], [-2.8, 1.8, 70, 0]] as const) house(F.x + dx, F.z + dz, ry, 0.95, v);
  k.at({ x: F.x - 5.4, y: c.h(F.x - 5.4, F.z - 1) - 0.2, z: F.z - 1 }, () => {
    k.lathe([[0.95, 0], [0.82, 2.2]], { c: '#8a7c68', n: 9, open: true, sweep: 260 });
    k.box(0.5, 1.1, 0.4, { c: '#8a7c68', x: -0.55, y: 1.9, z: 0.4 }).box(2.2, 1.1, 0.35, { c: '#80745f', x: 1.6, z: -0.5, ry: 14 }).box(0.6, 0.7, 0.35, { c: '#80745f', x: 2.3, y: 1.1, z: -0.68 });
    for (let i = 0; i < 6; i++) k.rock(0.2 + r() * 0.2, { c: '#776c5c', x: 0.6 + r() * 1.6, z: r() * 1.2, seed: i });
  });
  if (near) for (const [ax, az, bx, bz] of [[-4, 3.4, 0, 4.2], [0, 4.2, 4.6, 3], [4.6, 3, 4.8, -1.6], [-4, 3.4, -4.6, 0.6], [-1, -3.4, 3.4, -3]] as const) {
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const x = F.x + ax + ((bx - ax) * i) / n + (r() - 0.5) * 0.15;
      const z = F.z + az + ((bz - az) * i) / n + (r() - 0.5) * 0.15;
      k.rock(0.14 + r() * 0.07, { c: '#8d8474', x, y: c.h(x, z) - 0.06, z, seed: i });
    }
  }

  // Marunweem: a hamlet on the little lake with a jetty
  for (const [x, z, ry, v] of [[-10.5, 34.5, 60, 1], [-9, 37, 30, 2], [5.8, 31.5, -80, 0], [6, 34.5, -60, 3]] as const) house(x, z, ry, 0.85, v);
  for (const [x, z, ry, v] of [[-11.6, 30.6, 80, 3], [-12.4, 33, 95, 0], [-6.4, 37.4, 10, 1], [-1.6, 38, -10, 2], [7.4, 29.4, -50, 1]] as const) house(x, z, ry, 0.85, v);
  {
    const W = c.h(-3, 32);
    // the isle with what is left of a water castle
    k.at({ x: -1.6, y: W - 0.5, z: 31.4 }, () => {
      for (let i = 0; i < 9; i++) k.rock(0.8 + (i % 3) * 0.22, { c: i % 2 ? '#6f6a5e' : '#5c5a50', x: Math.sin(i * 0.7) * 1.35, z: Math.cos(i * 0.7) * 1.0, y: -0.25, seed: i, squash: 0.62 });
      k.cyl(1.35, 1.7, 0.75, { c: '#6b7040', n: 11, smooth: false });
      k.at({ y: 0.7 }, () => {
        k.lathe([[0.72, 0], [0.62, 1.7], [0.66, 2.3]], { c: '#8d8069', x: -0.35, z: -0.2, n: 10, open: true, sweep: 300, ry: 60 });
        for (let i = 0; i < 5; i++) k.box(0.22, 0.24, 0.2, { c: '#8d8069', x: -0.35 + Math.sin(i * 1.1) * 0.64, y: 2.25, z: -0.2 + Math.cos(i * 1.1) * 0.64, ry: i * 63 });
        k.box(1.5, 0.9, 0.24, { c: '#80745f', x: 0.75, z: -0.45, ry: 16 }).box(0.5, 0.6, 0.24, { c: '#80745f', x: 1.15, y: 0.9, z: -0.55, ry: 16 }).box(0.24, 0.55, 0.7, { c: '#80745f', x: 1.0, z: 0.35, ry: -10 });
        k.box(0.2, 0.42, 0.04, { c: WIN2, x: -0.3, y: 0.9, z: 0.44, glow: 1.4, ao: 0 });
      });
    });
    // long jetty with a boat house, from the west bank
    for (let i = 0; i < 22; i++) k.box(0.17, 0.07, 0.62, { c: i % 3 ? WOOD : '#6b5038', x: -10.6 + i * 0.2, y: W + 0.2, z: 32.6 + i * 0.03, ry: -8 });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.9, { c: DARK, x: -10.6 + i * 0.68, y: W - 0.5, z: 32.6 + i * 0.1 + s * 0.28, n: 5 });
    k.at({ x: -6.2, y: W + 0.2, z: 33.25, ry: -8 }, () => crookedHouse(k, 1, near));
    k.box(0.05, 1.1, 0.05, { c: DARK, x: -8.4, y: W + 0.2, z: 32.6 }).box(0.17, 0.2, 0.17, { c: WIN2, x: -8.4, y: W + 1.25, z: 32.6, glow: 2.2, ao: 0 });
  }

  // Manor Cape: a gaunt manor house behind iron railings
  k.at({ x: 10, y: c.h(10, 41) - 0.05, z: 41, ry: -12 }, () => {
    wing(k, { x: 0, z: 0, w: 2.6, d: 1.2, h: 1.5, roofH: 0.9, near, roof: '#343a50' });
    wing(k, { x: -1.6, z: 0.4, ry: 90, w: 1.8, d: 0.9, h: 1.3, roofH: 0.7, near, roof: '#343a50' });
    tower(k, { x: 1.6, z: 0.2, r: 0.5, h: 2.6, cone: 1.5, near, n: 8, c: '#948470' });
    if (near) for (let i = 0; i < 17; i++) k.box(0.04, 0.45, 0.04, { c: DARK, x: -2.4 + i * 0.3, z: 1.7 });
  });

  // Poidsear: fishers' huts and racks on the southwest shore
  for (const [x, z, ry, v] of [[-35.4, 27, 40, 1], [-33.4, 29.2, -20, 2], [-36, 29.6, 80, 0], [-32.6, 26.6, 10, 3]] as const) house(x, z, ry, 0.82, v);

  house(-31.4, 28.6, -40, 0.82, 0);
  if (near) {
    // boats pulled ashore, nets on racks
    for (const [x, z, ry] of [[-36.6, 27.9, 40], [-35, 31, -15], [-33.6, 31, 20]] as const) k.at({ x, y: c.h(x, z) + 0.05, z, ry, rz: 10 }, () => k.extrude([[-0.7, 0.26], [-0.48, 0], [0.48, 0], [0.75, 0.3]], 0.42, { c: '#5a4030' }));
    for (const [x, z, ry] of [[-34.6, 26, 30], [-32.4, 30.2, -60]] as const) k.at({ x, y: c.h(x, z) - 0.05, z, ry }, () => {
      for (const s of [-1, 1]) k.beam([s * 0.6, 0, -0.18], [s * 0.6, 0.85, 0], 0.05, { c: DARK }).beam([s * 0.6, 0, 0.18], [s * 0.6, 0.85, 0], 0.05, { c: DARK });
      k.beam([-0.7, 0.85, 0], [0.7, 0.85, 0], 0.05, { c: DARK });
      for (let i = 0; i < 6; i++) k.box(0.1, 0.3, 0.02, { c: i % 2 ? '#b8a888' : '#8f9a94', x: -0.5 + i * 0.2, y: 0.5 });
    });
  }

  // Clagmar: a lonely beacon on the southern cliffs
  tower(k, { x: -14, z: 43, y: c.h(-14, 43) - 0.15, r: 0.55, h: 2.2, cone: 0, near, c: '#8d806c', n: 9 });
  k.box(0.35, 0.45, 0.35, { c: '#ffb040', x: -14, y: c.h(-14, 43) + 2.1, z: 43, glow: 2, ao: 0 });
  k.at({ x: -16.5, y: c.h(-16.5, 42) - 0.05, z: 42, ry: 24 }, () => crookedHouse(k, 1, near));

  // standing stones on the hills
  for (const [x, z, n] of [[-29, 17, 8], [31, -5, 7], [8, -33, 6]] as const) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const px = x + Math.cos(a) * 1.25;
    const pz = z + Math.sin(a) * 1.25;
    k.box(0.34, 0.95 + (i % 3) * 0.2, 0.22, { c: '#8a867c', x: px, y: c.h(px, pz) - 0.15, z: pz, ry: (-a * 180) / Math.PI, rz: (r() - 0.5) * 9, top: 0.75 });
    if (near && i % 2 === 0) k.box(0.06, 0.2, 0.02, { c: '#7fe0ff', x: px - Math.cos(a) * 0.14, y: c.h(px, pz) + 0.25, z: pz - Math.sin(a) * 0.14, ry: 90 - (a * 180) / Math.PI, glow: 1.6, ao: 0 });
  }

  // North Ford: ruined arches in the bog, a poachers' camp
  k.at({ x: -0.5, y: c.h(-0.5, -37) - 0.1, z: -36.6 }, () => {
    for (const [x, h] of [[-2.2, 2.2], [-0.8, 1.6], [0.6, 2.4], [2, 0.9]] as const) k.box(0.42, h, 0.45, { c: '#76725f', x, top: 0.9 });
    k.hoop(0.7, 0.18, { c: '#76725f', x: -1.5, y: 1.5, arc: 180, n: 8 }).hoop(0.7, 0.18, { c: '#76725f', x: -0.1, y: 1.6, arc: 100, n: 6 });
  });
  k.at({ x: 2.6, y: c.h(2.6, -34.6) - 0.15, z: -34.4, ry: 35 }, () => {
    k.lathe([[1.15, 0], [1.0, 2.4], [1.05, 3.1]], { c: '#7a7560', n: 10, open: true, sweep: 250 });
    k.box(2.4, 1.3, 0.34, { c: '#716c58', x: 2, z: -0.4 }).box(0.9, 0.9, 0.34, { c: '#716c58', x: 1.3, y: 1.3, z: -0.4 });
    for (let i = 0; i < 8; i++) k.rock(0.22 + (i % 3) * 0.1, { c: '#6a6656', x: -1 + i * 0.5, z: 1.2 + (i % 2) * 0.5, seed: i });
  });
  for (const [x, z, ry] of [[-9, -37, 20], [-10, -35, -40]] as const) k.at({ x, y: c.h(x, z), z, ry }, () => k.roof(1.2, 0.75, 0.9, { c: '#6a5a40' }));
  add(e, k, {}, {});

  c.fire({ x: -8.4, z: -35.8, size: 0.4 });
  if (near) {
    c.fire({ x: -34, z: 27.6, size: 0.35 });
    for (const [x, z] of [[-4, -39], [3, -37], [-8, -41], [7, -34]] as const) c.plume({ x, z, y: c.h(x, z), color: '#8a9884', n: 10, height: 0.7, size: [0.8, 2.2], alpha: 0.14, drift: [1.4, 0.3], life: 14 });
  }

  // boats on the black lake and at the coast
  const boat = () => {
    const b = c.kit('#4a3322');
    b.extrude([[-0.72, 0.26], [-0.5, 0], [0.5, 0], [0.78, 0.3]], 0.44, { c: '#4a3322' });
    b.box(0.04, 0.6, 0.04, { c: WOOD, x: 0.45, y: 0.2 }).box(0.13, 0.16, 0.13, { c: WIN2, x: 0.45, y: 0.72, glow: 2.4, ao: 0 });
    if (c.near) for (const x of [-0.3, 0.05]) b.cone(0.13, 0.42, { c: '#1d1b28', x, y: 0.2, n: 6 }).ball(0.08, { c: '#1d1b28', x, y: 0.5, n: 6 });
    return b;
  };
  for (let i = 0; i < (near ? 6 : 0); i++) {
    const m = add(e, boat(), {}, {});
    c.tick((t) => {
      const u = t * 0.035 + i * 0.16;
      const a = u * Math.PI * 2;
      const rx = 7.5 + (i % 3) * 1.4;
      const x = -2 + Math.cos(a) * rx;
      const z = 6 + Math.sin(a) * (2.4 + (i % 2) * 1.3);
      m.position.set(x, LAKE_Y - 0.04 + Math.sin(t * 1.3 + i) * 0.03, z);
      m.rotation.y = Math.atan2(Math.sin(a) * rx, Math.cos(a) * (2.4 + (i % 2) * 1.3));
    });
  }
  for (const [x, z, ry] of [[-38, 33, 30], [-31, 36, -60], [18, 48, 80]] as const) {
    const m = add(e, boat(), { x, z, y: 0, ry, s: 1.3 }, {});
    c.tick((t) => (m.position.y = Math.sin(t * 0.9 + x) * 0.07));
  }
}

// ======================================================================= the glade and the hippogriff
function forestLife(e: Env): void {
  const c = e.c;
  if (!c.near) return;
  const X = 21.5;
  const Z = -21.5;
  const k = c.kit('#e8eef4');
  // a unicorn drinking in a moonlit glade, a ring of pale mushrooms about it
  k.at({ x: X, y: c.h(X, Z), z: Z, ry: -55, s: 1.25 }, () => {
    for (const [lx, lz] of [[0.14, 0.32], [-0.14, 0.3], [0.14, -0.3], [-0.14, -0.32]] as const) k.beam([lx, 0, lz], [lx * 0.8, 0.55, lz * 0.9], 0.09, { glow: 0.35 });
    k.tube([[0, 0.66, -0.38], [0, 0.66, 0], [0, 0.72, 0.36]], (t) => 0.2 + Math.sin(t * 3.14) * 0.05, { n: 8, glow: 0.35 });
    k.tube([[0, 0.76, 0.32], [0, 1.1, 0.55], [0, 1.28, 0.64]], (t) => 0.14 - t * 0.06, { n: 7, glow: 0.35 });
    k.tube([[0, 1.3, 0.6], [0, 1.14, 0.92]], (t) => 0.11 - t * 0.055, { n: 7, glow: 0.35 });
    k.spire(0.03, 0.42, 5, { c: '#ffe7a0', y: 1.34, z: 0.68, rx: 38, glow: 1.6 });
    k.tube([[0, 1.32, 0.56], [0, 1.0, 0.3], [0, 0.82, 0.14]], (t) => 0.06 - t * 0.04, { c: '#bfe4ff', n: 4, glow: 0.7 });
    k.tube([[0, 0.72, -0.4], [0, 0.55, -0.7], [0, 0.18, -0.74]], (t) => 0.09 - t * 0.07, { c: '#bfe4ff', n: 5, glow: 0.7 });
  });
  for (let i = 0; i < 18; i++) {
    const a = i * 0.349;
    const x = X + Math.cos(a) * 2.2;
    const z = Z + Math.sin(a) * 1.9;
    const y = c.h(x, z);
    k.cyl(0.035, 0.05, 0.2, { c: '#cfd8d0', x, y, z, n: 5 }).ball(0.12, { c: '#80f0d0', x, y: y + 0.16, z, n: 7, half: true, squash: 0.7, glow: 1.2 });
  }
  add(e, k, {}, {}, 1.2, 1.6);
  c.glow({ x: X, y: c.h(X, Z) + 1.1, z: Z, color: '#a8e8ff', size: 2.6, power: 0.3, pulse: 0.2 });

  // a hippogriff wheeling above the trees: eagle in front, horse behind
  const g = new Group();
  const body = c.kit('#8c8278');
  body.tube([[0, 0, -0.6], [0, 0, -0.1], [0, 0.08, 0.45]], (t) => 0.24 + Math.sin(t * 3.14) * 0.07, { n: 9, c: '#857264' });
  body.tube([[0, 0.1, 0.4], [0, 0.4, 0.66], [0, 0.56, 0.78]], (t) => 0.19 - t * 0.07, { n: 8, c: '#d8d0c4' });
  body.ball(0.15, { c: '#e8e2d8', y: 0.48, z: 0.82, n: 9 }).spire(0.08, 0.3, 4, { c: '#e0a030', y: 0.6, z: 0.94, rx: 115 });
  for (const s of [1, -1]) {
    body.box(0.04, 0.05, 0.04, { c: '#ffb020', x: s * 0.13, y: 0.64, z: 0.89, glow: 1, ao: 0 });
    body.tube([[s * 0.14, -0.1, 0.3], [s * 0.16, -0.4, 0.34], [s * 0.16, -0.52, 0.52]], () => 0.045, { c: '#e0a030', n: 4 });
    body.tube([[s * 0.15, -0.05, -0.45], [s * 0.17, -0.35, -0.6], [s * 0.17, -0.55, -0.5]], (t) => 0.08 - t * 0.04, { c: '#6a5648', n: 5 });
  }
  body.tube([[0, 0.05, -0.6], [0, 0.0, -1.0], [0, -0.3, -1.25]], (t) => 0.1 - t * 0.06, { c: '#4a3a30', n: 5 });
  const skin = snowy(new Mesh(body.build(), solidMaterial(c.air, { thin: 0.6 })), e.snow);
  g.add(skin);
  const wings: Group[] = [];
  for (const s of [1, -1]) {
    const w = new Group();
    const wk = c.kit('#a89c8e');
    const root: P3 = [0, 0, 0.3];
    const tip: P3 = [s * 1.6, 0.06, 0.02];
    const feathers: P3[] = [root, [s * 0.8, 0.04, 0.34], tip, [s * 1.35, 0, -0.35], [s * 1.0, 0, -0.28], [s * 0.75, 0, -0.55], [s * 0.45, 0, -0.42], [s * 0.2, 0, -0.55], [0, 0, -0.3]];
    for (let i = 1; i < feathers.length - 1; i++) {
      const tri: P3[] = [root, feathers[i]!, feathers[i + 1]!];
      wk.tris([...tri, ...[...tri].reverse()], { c: i % 2 ? '#b8ab9a' : '#8e8072', ao: 0 });
    }
    w.add(new Mesh(wk.build(), skin.material));
    w.position.set(s * 0.18, 0.12, 0);
    g.add(w);
    wings.push(w);
  }
  g.scale.setScalar(1.7);
  c.put(g, true);
  c.tick((t) => {
    const a = (t - 20) * 0.16 + 0.6;
    g.position.set(20 + Math.cos(a) * 9, 9.5 + Math.sin(a * 2) * 0.8, -21 + Math.sin(a) * 6);
    g.rotation.y = Math.atan2(-Math.sin(a) * 9, Math.cos(a) * 6);
    const beat = Math.sin(t * 3.1) * 0.55;
    wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * beat));
  });
}

// ======================================================================= forest, dragon, lights
function wild(e: Env): void {
  const c = e.c;
  const near = c.near;
  if (near) {
    // ancient twisted trees and things with eyes in the Forbidden Forest
    const k = c.kit('#2a211e');
    const r = mulberry(13);
    for (const [x, z] of [[17, -17], [26, -20], [21, -27], [29, -26], [15, -24]] as const) {
      const y = c.h(x, z) - 0.1;
      k.tube([[x, y, z], [x + 0.2, y + 1.1, z], [x - 0.15, y + 2.2, z + 0.1], [x + 0.25, y + 3.1, z]], (t) => 0.42 - t * 0.3, { c: '#2a211e', n: 6 });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + r();
        const h = y + 1.6 + i * 0.26;
        k.tube([[x, h, z], [x + Math.cos(a) * 0.9, h + 0.55, z + Math.sin(a) * 0.9], [x + Math.cos(a + 0.3) * 1.7, h + 0.4, z + Math.sin(a + 0.3) * 1.7]], (t) => 0.13 - t * 0.11, { c: '#332825', n: 4 });
      }
    }
    for (let i = 0; i < 11; i++) {
      const x = 14 + r() * 18;
      const z = -29 + r() * 15;
      const y = c.h(x, z) + 1.0 + r() * 0.4;
      for (const s of [0, 0.16]) k.box(0.07, 0.05, 0.05, { c: i % 3 ? '#b8ff70' : '#ff5a3a', x: x + s, y, z, glow: 2.4, ao: 0 });
    }
    add(e, k, {}, {});
    for (const [x, z] of [[18, -18], [25, -25], [28, -17], [15, -28]] as const) {
      c.plume({ x, z, y: c.h(x, z) + 0.4, color: '#6a8090', n: 12, height: 1.0, size: [1, 2.6], alpha: 0.16, drift: [1.2, 0.4], life: 16 });
      c.glow({ x: x + 1, y: c.h(x, z) + 1.6, z, color: '#60d8b0', size: 1.3, power: 0.14, pulse: 0.5 });
    }
  }

  forestLife(e);

  // the dragon circling over the northern peaks
  const d = dragon(c.air, { s: 10, c: '#2a2224', belly: '#8a5a3a', wing: '#6e2e24', glow: '#ff9a30', beat: 0.34 });
  c.put(d.object, true);
  c.tick((t) => {
    d.tick(t);
    const a = (t - 20) * 0.07 + 2.6;
    d.object.position.set(8 + Math.cos(a) * 26, 19.5 + Math.sin(a * 2) * 1.4, -24 + Math.sin(a) * 9);
    d.object.rotation.y = Math.atan2(-Math.sin(a) * 26, Math.cos(a) * 9);
  });

  // broom riders with lanterns around the towers
  if (near) {
    const N = 9;
    const rider = c.kit('#3a2c22');
    rider.beam([0, 0, -0.55], [0, 0.05, 0.45], 0.06, { c: '#7a5a34' });
    rider.spire(0.13, 0.42, 5, { c: '#c49a55', y: 0, z: -0.45, rx: -90 });
    rider.tube([[0, 0.05, -0.06], [0, 0.34, 0.1]], (t) => 0.15 - t * 0.07, { c: '#23233a', n: 6 });
    rider.ball(0.095, { c: '#d9b99a', y: 0.33, z: 0.12, n: 8 }).cone(0.1, 0.22, { c: '#1d1c30', y: 0.46, z: 0.1, n: 6 });
    rider.tris([[0, 0.3, 0], [-0.18, 0.05, -0.55], [0.18, 0.1, -0.55], [0, 0.3, 0], [0.18, 0.1, -0.55], [-0.18, 0.05, -0.55]], { c: '#7a2430', ao: 0 });
    rider.ball(0.075, { c: '#ffe29a', y: -0.14, z: 0.42, n: 6, glow: 2.6, ao: 0 });
    const riders = c.instances(rider, Array.from({ length: N }, () => ({ x: 0, z: 0 })), { glow: 2.4, noHaze: false }, true);
    riders.frustumCulled = false;
    const spark = c.kit('#ffd47a');
    spark.ball(0.07, { c: '#ffd47a', n: 5, glow: 1, ao: 0, y: -0.07 });
    const P = 16;
    const trail = c.instances(spark, Array.from({ length: N * P }, () => ({ x: 0, z: 0 })), { glow: 3.4, noHaze: true }, true);
    trail.frustumCulled = false;
    const M = new Matrix4();
    const Q = new Quaternion();
    const V = new Vector3();
    const W = new Vector3();
    const S = new Vector3();
    const Z = new Vector3(0, 0, 1);
    const orbit = (i: number, t: number, out: Vector3) => {
      const cx = [2, 8.4, -4.6, 1, 4.6][i % 5]!;
      const cz = [-8, -9.6, -9.6, -5, -3][i % 5]!;
      const rad = [6.4, 2.6, 3.0, 11.5, 7.5][i % 5]! + (i > 4 ? 1.3 : 0);
      const dir = i % 2 ? 1 : -1;
      const a = t * dir * (1.9 / rad + 0.06) + i * 2.4;
      return out.set(cx + Math.cos(a) * rad, [18.6, 19.6, 15.4, 12.4, 14][i % 5]! + Math.sin(a * 2 + i) * 0.8 + (i > 4 ? 1.6 : 0), cz + Math.sin(a) * rad * 0.62);
    };
    const move = (t: number) => {
      for (let i = 0; i < N; i++) {
        orbit(i, t, V);
        orbit(i, t + 0.1, W).sub(V).normalize();
        riders.setMatrixAt(i, M.compose(V, Q.setFromUnitVectors(Z, W), S.setScalar(1.1)));
        for (let j = 0; j < P; j++) {
          orbit(i, t - 0.09 - j * 0.085, V);
          trail.setMatrixAt(i * P + j, M.compose(V, Q.identity(), S.setScalar(0.9 * (1 - j / P))));
        }
      }
      riders.instanceMatrix.needsUpdate = true;
      trail.instanceMatrix.needsUpdate = true;
    };
    move(20);
    c.tick(move);
  }
}

// ======================================================================= trees
function woods(e: Env): void {
  const c = e.c;
  const near = c.near;
  const snow = (m: InstancedMesh | null) => m && snowy(m, e.snow);
  snow(c.plant('spruce', { mask: 'deep', n: 1700, size: [0.9, 2.1], maxSlope: 2, tint: ['#98b0a8', '#b0c0b0', '#8098a0'] }));
  snow(c.plant('spruce', { mask: 'pine', n: 1500, size: [0.6, 1.35], maxSlope: 2, tint: ['#d8e0c0', '#c0d0b8', '#ffffff'] }));
  snow(c.plant('autumnbirch', { mask: 'gold', n: 800, size: [0.6, 1.1], maxSlope: 1.8, tint: ['#ffffff', '#f0d0a0'] }));
  snow(c.plant('golden', { mask: 'gold', n: 800, size: [0.55, 1.05], maxSlope: 1.8, seed: 2, tint: ['#ffffff', '#e8b080', '#d8c890'] }));
  snow(c.plant('maple', { mask: 'gold', n: 160, size: [0.6, 1], maxSlope: 1.8, seed: 3 }));
  if (!near) return;
  const away = (x: number, z: number) => (Math.hypot(x / 1.15, z + 5) < 13 || Math.hypot(x - HOGSMEADE.x, z - HOGSMEADE.z) < 6.5 || Math.hypot(x - 19, z + 3) < 4 ? 0 : 1);
  snow(c.plant('bush', { n: 1500, size: [0.25, 0.6], maxSlope: 1.6, minH: 1.2, area: away, tint: ['#e8a0b0', '#d89060', '#d0b060', '#b87890'] }));
  snow(c.plant('boulder', { n: 420, size: [0.2, 0.75], maxSlope: 2.8, minH: 0.2, area: away, tint: ['#d0c8c0'] }));
  snow(c.plant('reed', { n: 260, size: [0.4, 0.8], minH: 0.9, maxH: 1.9, area: (x, z) => (Math.hypot(x + 2, (z - 6) * 1.6) < 24 && Math.hypot(x / 1.15, z + 5) > 12 ? 1 : 0) }));
}

// ======================================================================= Christmas: a white blanket over the ground
function blanket(e: Env): void {
  const c = e.c;
  if (!c.near) return;
  const N = 220;
  const pos = new Float32Array((N + 1) * (N + 1) * 3);
  const ok = new Uint8Array((N + 1) * (N + 1));
  const dryness = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const x = -46.5 + (93 * i) / N;
      const z = -46.5 + (94 * j) / N;
      const q = j * (N + 1) + i;
      const h = c.h(x, z);
      pos.set([x, h + 0.07, z], q * 3);
      dryness[q] = Math.max(0, 1 - c.mask('water', x, z) * 2.2) * Math.min(1, Math.max(0, (h - 0.05) * 3)) * Math.min(1, Math.max(0, (2.1 - c.slope(x, z)) * 1.6));
      ok[q] = dryness[q]! > 0.01 ? 1 : 0;
    }
  const ix: number[] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i;
      const b = a + 1;
      const d = a + N + 1;
      const f = d + 1;
      if (ok[a] || ok[b] || ok[d] || ok[f]) ix.push(a, d, b, b, d, f);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aDry', new BufferAttribute(dryness, 1));
  g.setIndex(ix);
  g.computeVertexNormals();
  const uSnow = e.snow;
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    uniforms: { ...c.air, uSnow },
    vertexShader: `attribute float aDry; varying float vDry; varying vec3 vW; varying vec3 vN; void main() { vDry = aDry; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
${AIR_UNIFORMS}
${SHADOW_PARS}
${LIGHT}
uniform float uSnow;
varying vec3 vW; varying vec3 vN; varying float vDry;
void main() {
  vec3 n = normalize(vN);
  float a1 = texture2D(uNoise, vW.xz * 0.09).r;
  float a2 = texture2D(uNoise, vW.xz * 0.43).r;
  float cover = smoothstep(0.34, 0.56, a1 * 0.6 + a2 * 0.4 + (n.y - 0.8) * 0.9);
  vec3 alb = mix(vec3(0.38, 0.47, 0.66), vec3(0.72, 0.79, 0.94), a2);
  vec3 col = lightUp(alb, n, 1.0, sunShadow(vW, n), 0.0);
  col = throughAir(col, vW);
  gl_FragColor = vec4(col, uSnow * smoothstep(0.1, 0.8, vDry + (a2 - 0.5) * 0.5) * (0.35 + 0.6 * cover) * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(g, m as Material);
  mesh.renderOrder = 1;
  c.put(mesh);
  c.tick(() => (mesh.visible = uSnow.value > 0.01));
}

// ======================================================================= Christmas trees and fairy lights
function christmas(e: Env): void {
  const c = e.c;
  if (!c.near) return;
  const k = c.kit('#1c3a26');
  const r = mulberry(1224);
  const tree = (x: number, y: number, z: number, h: number) => {
    k.cyl(h * 0.04, h * 0.05, h * 0.2, { c: WOOD, x, y, z, n: 5 });
    for (let i = 0; i < 3; i++) k.cone(h * (0.34 - i * 0.075), h * 0.42, { c: ['#1c3a26', '#234630', '#2a5238'][i]!, x, y: y + h * (0.14 + i * 0.24), z, n: 9 });
    for (let i = 0; i < 46; i++) {
      const t = r();
      const a = r() * 6.28;
      const q = h * 0.3 * (1 - t) + h * 0.03;
      k.box(h * 0.035, h * 0.035, h * 0.035, { c: ['#ffd070', '#ff6a50', '#ffe9b0', '#70d8ff'][i % 4]!, x: x + Math.cos(a) * q, y: y + h * (0.18 + t * 0.7), z: z + Math.sin(a) * q, glow: 1.3, ao: 0 });
    }
    k.ball(h * 0.05, { c: '#fff0b0', x, y: y + h * 0.95, z, n: 6, glow: 2, ao: 0 });
  };
  const xs: [number, number, number][] = [[HOGSMEADE.x + 2.6, HOGSMEADE.z + 0.2, 2.3], [-3.6, 1.6, 1.3], [FELDCROFT.x + 0.4, FELDCROFT.z - 0.2, 1.4]];
  for (const [x, z, h] of xs) tree(x, c.h(x, z) - 0.02, z, h);
  tree(CASTLE.x - 3.4, CASTLE.top, CASTLE.z + 1.6, 2.4);
  // lanterns along the bridge and candles floating before the great hall
  for (const p of curve(BRIDGE.map((q) => [...q] as P2), 5)) k.box(0.13, 0.16, 0.13, { c: WIN2, x: p[0], y: CASTLE.top + 0.55, z: p[1] + 0.62, glow: 1.8, ao: 0 });
  for (let i = 0; i < 70; i++) k.box(0.045, 0.16, 0.045, { c: '#ffd890', x: CASTLE.x + 0.8 + r() * 8, y: CASTLE.top + 4.6 + r() * 2.2, z: CASTLE.z + 4.1 + r() * 1.2, glow: 2.2, ao: 0 });
  const m = add(e, k, {}, {}, 2, 2.6);
  const halos = xs.map(([x, z]) => c.glow({ x, y: c.h(x, z) + 1.2, z, color: '#ffb860', size: 2.4, power: 0.22 }));
  c.tick(() => {
    const on = nightOf(c) > 0.5;
    m.visible = on;
    for (const h of halos) h.visible = on;
  });
}

// =======================================================================
const build: SceneBuilder = (ctx) => {
  const e: Env = { c: ctx, snow: { value: 0 }, lit: [] };
  crags(e);
  school(e);
  railway(e);
  village(e);
  greenhouses(e);
  countryside(e);
  wild(e);
  woods(e);
  blanket(e);
  christmas(e);

  const extra = new Group();
  ctx.put(extra);
  if (ctx.near) {
    ctx.weather({ kind: 'leaves', amount: 0.22, color: '#d8862a', size: 0.7, reach: 40, height: 20 });
    const snowfall = ctx.weather({ kind: 'snow', amount: 0.9, size: 1.1, reach: 52, height: 30 });
    ctx.birds({ x: -8, y: 17, z: -12, n: 9, r: 10, size: 0.35, color: '#161418' });
    ctx.birds({ x: 26, y: 11, z: 14, n: 6, r: 7, size: 0.35, color: '#e8e4dc' });
    ctx.clouds({ y: 24, n: 5, reach: 66, size: 0.65, alpha: 0.24, hole: 0.92, color: '#f4d8b8' });
    // warm halo about the castle at night
    const halos = [ctx.glow({ x: 4.6, y: 9.5, z: -0.5, color: '#ffa840', size: 6, power: 0.16 }), ctx.glow({ x: 1, y: 14, z: -6, color: '#ffb45a', size: 8, power: 0.1 })];
    ctx.tick(() => {
      const n = nightOf(ctx);
      e.snow.value = n;
      if (snowfall) snowfall.visible = n > 0.5;
      for (const h of halos) h.visible = n > 0.3;
    });
  }
  ctx.tick(() => {
    const n = nightOf(ctx);
    for (const l of e.lit) l.u.value = l.day + (l.dark - l.day) * n;
  });
};

export default build;
