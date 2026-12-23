import { AdditiveBlending, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { Kit, mulberry } from '../../engine/kit';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
// our own shipwright, shared with the Caribbean
import { brig, type P3 } from '../acblackflag/ship';

const ICE = '#c4d6e0';
const ICE2 = '#a9c6d6';
const ICE3 = '#7fb0c4';
const WOOD = '#584030';
const STONE = '#8a8580';
const SNOW = '#d6dee2';
const WIN = '#ffb257';
const RED = '#9a2a22';

/** 0 in the pale morning, 1 in the polar night, read from the light so that it follows the mood change. */
const night = (ctx: WorldCtx) => Math.min(1, Math.max(0, (1.5 - ctx.air.uSunColor.value.r) / 0.8));

/** A faceted mass of ice: a main block, shoulders and needles. Stands in the water at y = 0. */
function berg(k: Kit, x: number, z: number, r: number, h: number, seed: number, fine: boolean): void {
  const rnd = mulberry(seed);
  k.rock(r, { c: ICE2, x, z, y: -r * 0.55, squash: 0.9, seed, rough: 0.5 });
  k.rock(r * 0.72, { c: ICE, x: x + r * 0.15, z: z - r * 0.1, y: r * 0.05, squash: (h / r) * 0.7, seed: seed + 3, rough: 0.55 });
  const n = fine ? 9 : 4;
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283;
    const d = r * (0.25 + rnd() * 0.6);
    const s = r * (0.22 + rnd() * 0.3);
    if (i % 3 === 0) k.spire(s * 0.9, h * (0.4 + rnd() * 0.55), 5, { c: i % 2 ? ICE : SNOW, x: x + Math.cos(a) * d * 0.6, z: z + Math.sin(a) * d * 0.6, y: h * 0.15, rz: (rnd() - 0.5) * 14, rx: (rnd() - 0.5) * 14 });
    else k.rock(s, { c: [ICE, ICE2, ICE3, SNOW][i % 4]!, x: x + Math.cos(a) * d * 1.25, z: z + Math.sin(a) * d * 1.25, y: -s * 0.4, squash: 1.1, seed: seed + i, rough: 0.5 });
  }
}

/** The pale turquoise foot of an iceberg shimmering just under the surface. */
function foot(ctx: WorldCtx, x: number, z: number, r: number): void {
  const k = new Kit();
  for (const [f, c] of [[1.55, '#4f9cb0'], [1.25, '#7cc4cc']] as const) {
    const pts: P3[] = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * 6.283;
      const q = r * f * (0.85 + ((i * 7) % 5) * 0.07);
      return [Math.cos(a) * q, f > 1.4 ? 0.02 : 0.04, -Math.sin(a) * q];
    });
    for (let i = 0; i < 14; i++) k.tris([[0, pts[0]![1], 0], pts[i]!, pts[(i + 1) % 14]!], { c, ao: 0 });
  }
  ctx.mesh(k, { x, z }, { opacity: 0.45, paint: 0.6 });
}

/** A little stone fort: square bastions, a blockhouse with a red flag, snow on top. */
function fort(k: Kit, r: number, h: number, snowy: boolean): void {
  const c = [[-r, -r], [r, -r], [r, r], [-r, r]] as const;
  k.slab(c, h * 0.55, { c: '#66625e' });
  k.wall(c, h * 0.45, r * 0.18, { closed: true, c: STONE, y: h * 0.55 });
  for (const [x, z] of c) {
    k.box(r * 0.5, h * 1.15, r * 0.5, { c: STONE, x, z, ry: 45, top: 0.85 });
    k.spire(r * 0.36, h * 0.45, 4, { c: snowy ? SNOW : '#4a3a34', x, z, y: h * 1.15 });
  }
  k.box(r * 0.95, h * 0.75, r * 0.7, { c: '#7a4a36', y: h * 0.55 }).roof(r * 1.1, h * 0.5, r * 0.85, { c: snowy ? SNOW : '#4c4440', y: h * 1.3 });
  k.windows(r * 0.8, h * 0.45, 4, 1, { y: h * 0.75, z: r * 0.36, c: WIN });
  k.box(r * 0.3, h * 0.5, 0.05, { c: '#241812', z: r * 1.1, y: h * 0.1, ao: 0 });
  k.beam([0, h * 1.7, 0], [0, h * 2.8, 0], 0.06, { c: WOOD });
  k.box(r * 0.65, h * 0.42, 0.03, { c: '#e4ded0', x: r * 0.35, y: h * 2.35, ao: 0 });
  k.box(r * 0.65, h * 0.1, 0.05, { c: RED, x: r * 0.35, y: h * 2.51, ao: 0 }).box(r * 0.12, h * 0.42, 0.05, { c: RED, x: r * 0.35, y: h * 2.35, ao: 0 });
}

interface HouseOpts {
  x: number;
  z: number;
  r: number;
  n: number;
  size: number;
  seed: number;
  walls: string[];
  roofs: string[];
  keep?: (x: number, z: number) => boolean;
  smoke?: number;
}

/** Colonial houses with chimneys and lit windows, a few of them smoking. */
function houses(ctx: WorldCtx, o: HouseOpts): void {
  const r = mulberry(o.seed);
  const kits = o.walls.map((c, i) => {
    const k = new Kit();
    const tall = i % 2 ? 0.66 : 0.48;
    k.box(0.88, tall, 0.64, { c }).roof(1.0, 0.42, 0.8, { c: o.roofs[i % o.roofs.length]!, y: tall });
    k.box(0.12, 0.34, 0.12, { c: '#6a3a2c', x: 0.26, y: tall + 0.14 });
    for (const s of [1, -1]) k.windows(0.72, tall, 3, i % 2 ? 2 : 1, { z: s * 0.325, ry: s > 0 ? 0 : 180, c: '#ffc070', glow: 0.55, size: 0.1 });
    return k;
  });
  const lists: { x: number; z: number; y: number; ry: number; s: number }[][] = kits.map(() => []);
  const taken: [number, number][] = [];
  const n = ctx.near ? o.n : Math.round(o.n * 0.25);
  for (let i = 0; taken.length < n && i < n * 30; i++) {
    const a = r() * 6.283;
    const d = Math.sqrt(r()) * o.r;
    const x = o.x + Math.cos(a) * d;
    const z = o.z + Math.sin(a) * d;
    const s = o.size * (0.8 + r() * 0.45) * (ctx.near ? 1 : 1.5);
    if (!ctx.dry(x, z) || (o.keep && !o.keep(x, z)) || taken.some(([p, q]) => Math.hypot(p - x, q - z) < o.size * 0.95)) continue;
    taken.push([x, z]);
    lists[Math.floor(r() * kits.length)]!.push({ x, z, y: -0.04, ry: (r() > 0.5 ? 90 : 0) + (r() - 0.5) * 18, s });
  }
  kits.forEach((k, i) => lists[i]!.length && ctx.instances(k, lists[i]!, { glow: 2.2 }));
  if (ctx.near)
    taken.slice(0, o.smoke ?? 3).forEach(([x, z]) => ctx.plume({ x: x + 0.15, z, y: 0.9 * o.size + 0.1, ground: true, color: '#d8d8d6', n: 9, height: 2.6, size: [0.12, 0.6], alpha: 0.3, drift: [1.3, 0.2] }));
}

function walk(ctx: WorldCtx, x: number, z: number, ry: number): [number, number] {
  const dx = Math.sin((ry * Math.PI) / 180);
  const dz = Math.cos((ry * Math.PI) / 180);
  let d = 0;
  while (d < 12 && ctx.h(x + dx * d, z + dz * d) > 0.08) d += 0.15;
  return [x + dx * d, z + dz * d];
}

function jetty(ctx: WorldCtx, x: number, z: number, ry: number, len: number): void {
  const k = new Kit();
  for (let i = 0; i < len / 0.22; i++) k.box(0.55, 0.05, 0.2, { c: i % 2 ? '#806248' : '#6c5038', y: 0.18, z: i * 0.22 });
  for (let i = 0; i <= len; i += 0.6) for (const s of [1, -1]) k.cyl(0.045, 0.05, 0.8, { c: WOOD, x: s * 0.27, y: -0.5, z: i, n: 5 });
  ctx.mesh(k, { x, z, ry });
}

function sails(ctx: WorldCtx, o: { x: number; z: number; ry: number; L: number; sail: string; masts?: 2 | 3; fine?: boolean }): Group {
  const b = brig({ L: o.L, fine: o.fine ?? false, sail: o.sail, seam: o.sail, band: '#3a2a22', masts: o.masts });
  const g = new Group();
  g.add(ctx.mesh(b.hull, {}, { paint: 0.55, glow: 2.4 }), ctx.mesh(b.sails, {}, { side: DoubleSide, thin: 0.5, paint: 0.35 }));
  g.position.set(o.x, 0, o.z);
  g.rotation.order = 'YXZ';
  g.rotation.y = (o.ry * Math.PI) / 180;
  ctx.put(g, true);
  ctx.tick((t) => {
    g.position.y = Math.sin(t * 0.8 + o.x) * o.L * 0.006;
    g.rotation.x = Math.sin(t * 0.65 + o.z) * 0.014;
    g.rotation.z = Math.sin(t * 0.5 + o.x) * 0.022;
  });
  return g;
}

/** Curtains of northern light behind the fjords, only in the polar night. */
function aurora(ctx: WorldCtx): void {
  const curtains = [
    { x: -12, z: -52, w: 84, y: 8, h: 17, c: [0.12, 1.0, 0.55], p: 0.0, k: 0.75 },
    { x: 18, z: -60, w: 80, y: 11, h: 20, c: [0.2, 0.75, 1.0], p: 2.1, k: 0.5 },
    { x: 4, z: -44, w: 62, y: 9, h: 11, c: [0.25, 1.0, 0.65], p: 4.3, k: 0.45 },
  ];
  const meshes: Mesh[] = curtains.map((o) => {
    const g = new PlaneGeometry(o.w, o.h, 80, 1);
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uTime: ctx.air.uTime, uInk: ctx.air.uInk, uOn: { value: 0 }, uC: { value: o.c }, uP: { value: o.p }, uK: { value: o.k } },
      vertexShader: /* glsl */ `uniform float uTime, uP; varying vec2 vUv; void main() { vUv = uv; vec3 p = position; float a = uv.x * 11.0 + uP; p.z += sin(a + uTime * 0.21) * 4.0 + sin(a * 2.3 - uTime * 0.33) * 1.8; p.y += sin(a * 0.7 + uTime * 0.17) * 2.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: /* glsl */ `uniform float uTime, uP, uOn, uK, uInk; uniform vec3 uC; varying vec2 vUv; void main() {
  float x = vUv.x * 40.0 + uP * 3.0;
  float rays = 0.45 + 0.3 * sin(x * 1.7 + sin(x * 0.37 + uTime * 0.4) * 3.0) + 0.25 * sin(x * 4.3 - uTime * 0.7);
  float v = smoothstep(0.0, 0.14, vUv.y) * pow(max(1.0 - vUv.y, 0.0), 1.6);
  float ends = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
  vec3 c = mix(uC, vec3(0.55, 0.25, 0.9), smoothstep(0.35, 0.95, vUv.y));
  gl_FragColor = vec4(c * v * ends * max(rays, 0.0) * uK * 1.6 * uOn * (1.0 - uInk), 1.0);
}`,
    });
    const mesh = new Mesh(g, m);
    mesh.position.set(o.x, o.y + o.h / 2, o.z);
    mesh.renderOrder = 3;
    return ctx.put(mesh);
  });
  ctx.tick(() => {
    const n = night(ctx);
    for (const m of meshes) {
      m.visible = n > 0.02;
      (m.material as ShaderMaterial).uniforms.uOn!.value = n;
    }
  });
}

const HERO = { x: -0.5, z: 25, ry: 112, L: 14.5 };
const BERG = { x: 19.5, z: 10 };

const build: SceneBuilder = (ctx) => {
  const near = ctx.near;
  const hd: [number, number] = [Math.sin((HERO.ry * Math.PI) / 180), Math.cos((HERO.ry * Math.PI) / 180)];

  // ---- the hero: our red-sailed sloop of war, ramming its way through the ice
  {
    const g = sails(ctx, { ...HERO, sail: '#a8342a', masts: 3, fine: near });
    const L = HERO.L;
    // the ram: an iron beak with ribs and spikes at the waterline
    const k = new Kit();
    const iron = '#3c4248';
    const tip: P3 = [0, L * 0.012, L * 0.68];
    const b: [P3, P3, P3] = [[0, L * 0.085, L * 0.47], [L * 0.07, -L * 0.02, L * 0.38], [-L * 0.07, -L * 0.02, L * 0.38]];
    k.face([b[0], b[1], tip], { c: iron, ao: 0 }).face([b[2], b[0], tip], { c: '#4c545c', ao: 0 }).face([b[1], b[2], tip], { c: iron, ao: 0 });
    for (const s of [1, -1]) {
      k.beam([s * L * 0.012, L * 0.07, L * 0.5], tip, L * 0.012, { c: '#c2974a' });
      for (let i = 0; i < 4; i++) {
        const z = L * (0.4 - i * 0.055);
        const x = s * L * (0.072 + i * 0.012);
        k.box(L * 0.014, L * 0.07, L * 0.02, { c: iron, x: x * 0.97, y: -L * 0.01, z });
        k.spire(L * 0.012, L * 0.045, 4, { c: '#9aa4ac', x, y: L * 0.025, z, rz: -s * 90 });
      }
      // long red pennants at the trucks
    }
    for (const [z, h] of [[0.25, 0.77], [-0.02, 0.9], [-0.3, 0.69]] as const) {
      const y = L * h;
      k.tris([[0, y + L * 0.035, z * L], [0, y, z * L], [L * 0.015, y + L * 0.01, z * L - L * 0.19]], { c: RED, ao: 0 });
      k.tris([[0, y + L * 0.035, z * L], [L * 0.015, y + L * 0.01, z * L - L * 0.19], [0, y, z * L]], { c: RED, ao: 0 });
    }
    // ensign at the stern: a red cross on white
    k.beam([0, L * 0.14, -L * 0.45], [0, L * 0.34, -L * 0.58], L * 0.008, { c: WOOD });
    k.box(L * 0.006, L * 0.1, L * 0.16, { c: '#e8e2d4', y: L * 0.23, z: -L * 0.65, ao: 0 });
    k.box(L * 0.009, L * 0.024, L * 0.162, { c: '#b02a22', y: L * 0.268, z: -L * 0.65, ao: 0 }).box(L * 0.009, L * 0.1, L * 0.026, { c: '#b02a22', y: L * 0.23, z: -L * 0.65, ao: 0 });
    g.add(ctx.mesh(k, {}, { gloss: 0.35, side: DoubleSide }));

    // broken slabs thrown up at the bow
    const bx = HERO.x + hd[0] * L * 0.62;
    const bz = HERO.z + hd[1] * L * 0.62;
    const s = new Kit();
    const r = mulberry(8);
    for (let i = 0; i < (near ? 26 : 8); i++) {
      const side = i % 2 ? 1 : -1;
      const back = r() * 4.5;
      const out = 0.5 + r() * 1.2 + back * 0.45;
      const x = bx - hd[0] * back + hd[1] * side * out;
      const z = bz - hd[1] * back - hd[0] * side * out;
      s.box(0.5 + r() * 1.1, 0.2 + r() * 0.15, 0.4 + r() * 0.8, { c: i % 3 ? ICE : ICE2, x, y: -0.05 + r() * 0.35, z, rx: (r() - 0.5) * 55, ry: r() * 180, rz: (r() - 0.5) * 55 });
    }
    ctx.mesh(s, {}, { gloss: 0.3 });
    if (near) {
      ctx.plume({ x: bx, z: bz, color: '#eef6fa', n: 22, height: 1.6, size: [0.3, 1.4], alpha: 0.6, life: 1.8, spread: 0.7, drift: [-0.8, 0.3] });
      // the open lane astern
      const t: P3[] = [];
      for (let i = 0; i < 90; i++) {
        const f = i / 90;
        const x = HERO.x - hd[0] * (L * 0.45 + f * 14) + (r() - 0.5) * (1.6 + f * 3);
        const z = HERO.z - hd[1] * (L * 0.45 + f * 14) + (r() - 0.5) * (1.6 + f * 3);
        const q = 0.35 * (1 - f * 0.7);
        t.push([x - q, 0.05, z], [x + q * 0.3, 0.05, z + q * 0.8], [x + q, 0.05, z - q * 0.4]);
      }
      const w = new Kit();
      w.tris(t, { c: '#d4eaf0', ao: 0 });
      ctx.mesh(w, {}, { opacity: 0.6, side: DoubleSide });
    }
  }

  // ---- the great iceberg with its arch, and the others
  {
    const k = new Kit();
    const { x, z } = BERG;
    const r = mulberry(31);
    // the arch spans west to east, seen from the front
    const R = 5.8;
    const steps = near ? 17 : 10;
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI * (i / steps);
      const s = 2.15 - Math.sin(a) * 0.6 + (i < 3 ? 0.7 : 0) + r() * 0.35;
      const px = x - Math.cos(a) * R;
      const py = Math.sin(a) ** 0.8 * 11.5 - s * 0.6;
      k.rock(s, { c: [ICE, ICE2, ICE, SNOW][i % 4]!, x: px, y: py, z: z + (r() - 0.5) * 0.8, squash: 1, seed: i + 40, rough: 0.55 });
      if (near && i > 4 && i < steps - 4) for (let j = 0; j < 2; j++) k.spire(0.13, 0.7 + r() * 1.1, 4, { c: '#d4ecf4', x: px + (r() - 0.5) * 1.4, y: py - 0.1, z: z + (r() - 0.5), rx: 180 });
      if (i % 3 === 1) k.spire(s * 0.55, 1.4 + r() * 2.2, 5, { c: SNOW, x: px, y: py + s * 0.8, z, rz: (r() - 0.5) * 30 });
    }
    berg(k, x + R + 1.6, z - 0.6, 3.4, 9, 5, near);
    berg(k, x - R - 0.6, z + 0.6, 2.3, 4, 9, near);
    ctx.mesh(k, {}, { gloss: 0.35, paint: 0.8 });
    foot(ctx, x + R + 1.6, z - 0.6, 3.6);
    foot(ctx, x - R - 0.3, z + 0.4, 2.8);
    const others: [number, number, number, number, number][] = [[-36, -18, 4, 11, 71], [36, -27, 3.2, 8, 83], [-4, -5, 1.9, 4.5, 90], [-12, 39, 1.5, 3, 95], [44, -3, 2.2, 5, 99], [22, -21, 1.6, 3.6, 101]];
    for (const [bx, bz, br, bh, seed] of others) {
      const b = new Kit();
      berg(b, bx, bz, br, bh, seed, near);
      ctx.mesh(b, {}, { gloss: 0.3, paint: 0.8 });
      foot(ctx, bx, bz, br * 1.05);
    }
  }

  // ---- pack ice
  {
    const floe = (seed: number, side: string) => {
      const r = mulberry(seed);
      const pts = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 11) * 6.283;
        const q = 0.45 + r() * 0.85;
        return [Math.cos(a) * q * 1.2, Math.sin(a) * q * 0.8] as const;
      });
      const k = new Kit();
      k.slab(pts, 0.14, { c: side, ao: 0 });
      k.slab(pts.map(([x, z]) => [x * 0.86, z * 0.86] as const), 0.04, { c: '#cfdde4', y: 0.14, ao: 0 });
      if (seed % 2) k.rock(0.25, { c: ICE, x: 0.2, y: 0.05, squash: 0.8, seed });
      return k;
    };
    const r = mulberry(12);
    const kits = [floe(1, ICE2), floe(2, ICE3), floe(3, ICE2), floe(4, ICE)];
    const lists: { x: number; z: number; y: number; ry: number; s: number }[][] = kits.map(() => []);
    const placed: [number, number, number][] = [];
    const want = near ? 620 : 90;
    for (let i = 0; placed.length < want && i < want * 25; i++) {
      const x = (r() - 0.5) * 112;
      const z = -50 + r() * 96;
      // thick in the north, loose towards the south
      const patch = Math.sin(x * 0.23 + Math.sin(z * 0.17) * 2) + Math.sin(z * 0.29 - x * 0.11);
      const dense = z < -8 ? 0.9 : Math.hypot(x - 5, z - 21) < 20 ? 0.8 : 0.22;
      if (r() > dense * (0.55 + 0.3 * patch)) continue;
      const s = (0.3 + r() ** 2.2 * 1.5) * (near ? 1 : 1.9);
      if (ctx.h(x, z) > -0.5 || ctx.h(x + s, z) > -0.3 || ctx.h(x - s, z) > -0.3 || ctx.h(x, z + s) > -0.3) continue;
      // keep the ship, its lane and the arch clear
      const along = (x - HERO.x) * hd[0] + (z - HERO.z) * hd[1];
      const off = Math.abs((x - HERO.x) * hd[1] - (z - HERO.z) * hd[0]);
      if (along < HERO.L * 0.66 && along > -22 && off < 2.4 + s + (along < -7 ? (-along - 7) * 0.08 : 0)) continue;
      if (Math.abs(x - BERG.x) < 4 && Math.abs(z - BERG.z) < 7) continue;
      if (placed.some(([px, pz, ps]) => Math.hypot(px - x, pz - z) < (ps + s) * 0.9)) continue;
      placed.push([x, z, s]);
      lists[Math.floor(r() * 4)]!.push({ x, z, y: -0.05, ry: r() * 360, s });
    }
    kits.forEach((k, i) => lists[i]!.length && ctx.instances(k, lists[i]!, { gloss: 0.25, paint: 0.6 }, true));
  }

  // ---- New York and Fort Arsenal
  {
    const x = -16.5;
    const z = 29;
    const c = new Kit();
    c.box(1.0, 1.0, 1.7, { c: '#a4563e' }).roof(1.85, 0.62, 1.16, { c: '#5a5e66', y: 1.0, ry: 90 });
    c.box(0.62, 1.7, 0.62, { c: '#b06046', z: 1.05 }).box(0.44, 0.45, 0.44, { c: '#e4dcc8', y: 1.7, z: 1.05 }).spire(0.3, 1.5, 8, { c: '#6c8478', y: 2.15, z: 1.05 });
    c.windows(0.4, 0.4, 1, 1, { y: 1.15, z: 1.37, c: WIN, size: 0.16 });
    c.windows(1.4, 0.55, 4, 1, { x: 0.51, y: 0.2, ry: 90, c: WIN, size: 0.13 });
    ctx.mesh(c, { x: x - 0.2, z: z - 1.2, ry: 14, s: 1.15, ground: true, y: -0.05 }, { glow: 2.2 });
    houses(ctx, { x, z, r: 3.3, n: 70, size: 0.56, seed: 3, walls: ['#a4563e', '#b9a888', '#8e4632', '#d0c6b0', '#6f7c84'], roofs: ['#4c5058', '#6a3428', '#5a4438'], keep: (px, pz) => Math.hypot(px - x + 0.2, pz - z + 1.2) > 1.5 && pz < 32.2, smoke: 6 });
    const f = new Kit();
    fort(f, 1.15, 0.85, false);
    ctx.mesh(f, { x: -17.8, z: 34.1, ry: -12, ground: true, y: -0.1 }, { glow: 2.2 });
    const [jx, jz] = walk(ctx, -15.5, 30.5, 80);
    jetty(ctx, jx - 0.3, jz, 82, 2.4);
    if (near) {
      sails(ctx, { x: jx + 3.2, z: jz + 2.2, ry: 200, L: 3.4, sail: '#d8ceb8' });
      sails(ctx, { x: -10.5, z: 35, ry: 140, L: 2.8, sail: '#cdbfa2' });
    }
  }

  // ---- the river valley: Albany, Sleepy Hollow, forts and canoes
  {
    houses(ctx, { x: -19, z: -1, r: 2.7, n: 24, size: 0.74, seed: 7, walls: ['#8a5a3c', '#c4b698', '#74503a'], roofs: [SNOW, '#54504e', '#6a3428'], smoke: 4 });
    const ch = new Kit();
    ch.box(0.8, 0.8, 1.3, { c: '#c8bea6' }).roof(1.45, 0.5, 0.95, { c: '#54504e', y: 0.8, ry: 90 }).box(0.45, 1.5, 0.45, { c: '#d4cab2', z: 0.75 }).spire(0.34, 0.9, 4, { c: '#4a4644', y: 1.5, z: 0.75, ry: 45 });
    ch.windows(0.3, 0.3, 1, 1, { y: 0.95, z: 0.98, c: WIN, size: 0.14 });
    ctx.mesh(ch, { x: -18, z: -2.2, s: 1.5, ground: true, y: -0.05 }, { glow: 2 });

    houses(ctx, { x: -18, z: 18, r: 2.6, n: 12, size: 0.8, seed: 9, walls: ['#7a5438', '#98724e', '#c4b698'], roofs: ['#4e3a2a', '#6a3428'], smoke: 4 });
    const barn = new Kit();
    barn.box(1.2, 0.6, 0.8, { c: '#8c3224' }).roof(1.35, 0.6, 1.0, { c: '#46342a', y: 0.6 }).box(0.34, 0.42, 0.03, { c: '#2a1c14', z: 0.41, ao: 0 });
    ctx.mesh(barn, { x: -16.3, z: 16.4, ry: 25, s: 1.25, ground: true, y: -0.05 });

    for (const [x, z, ry] of [[-24.6, 4.5, 20], [-18.4, 24.5, -25]] as const) {
      const f = new Kit();
      fort(f, 0.85, 0.75, false);
      ctx.mesh(f, { x, z, ry, ground: true, y: -0.05 }, { glow: 2.2 });
    }
    // canoes on the river
    const canoe = () => {
      const k = new Kit();
      k.tube([[0, 0.14, -0.75], [0, 0.04, -0.4], [0, 0.03, 0.4], [0, 0.14, 0.75]], (t) => 0.02 + 0.13 * Math.sin(Math.PI * t), { c: '#8a5a30', n: 6 });
      for (const [z, c] of [[-0.3, '#6a2c22'], [0.3, '#3a4a5a']] as const) {
        k.cone(0.11, 0.32, { c, z, y: 0.1, n: 6 }).ball(0.07, { c: '#c0906c', z, y: 0.38, n: 6 });
        k.beam([0.08, 0.3, z], [0.36, 0.02, z + 0.12], 0.025, { c: WOOD });
      }
      return k;
    };
    if (near)
      for (const o of [0, 0.34, 0.67]) {
        const m = ctx.mesh(canoe(), {});
        m.scale.setScalar(1.15);
        const path = [[-21, -3], [-24, 4], [-20, 11], [-23, 19], [-20.5, 26], [-23, 32]].map(([x, z]) => [x!, Math.max(0.06, ctx.h(x!, z!) + 0.04), z!] as [number, number, number]);
        ctx.travel(m, [...path, ...[...path].reverse().map(([x, y, z]) => [x + 0.5, y, z] as [number, number, number])], { speed: 0.55, offset: o });
      }
    ctx.plume({ x: -24.6, z: 4.5, y: 1.4, ground: true, color: '#4a4440', n: 14, height: 4, size: [0.3, 1.4], alpha: 0.5 });
  }

  // ---- the homestead on the coast
  {
    const x = 27;
    const z = 21;
    const k = new Kit();
    k.box(2.0, 0.2, 1.2, { c: STONE }).box(1.8, 1.05, 0.95, { c: '#9a4a36', y: 0.2 }).roof(2.1, 0.75, 1.2, { c: '#4a4c54', y: 1.25 });
    for (const s of [-1, 1]) k.box(0.18, 0.65, 0.18, { c: '#7a3a2c', x: s * 0.72, y: 1.55 });
    k.roof(0.8, 0.35, 0.45, { c: '#4a4c54', y: 1.15, z: 0.62 });
    for (const s of [-1, 1]) k.cyl(0.045, 0.045, 0.95, { c: '#e4dcc8', x: s * 0.3, y: 0.2, z: 0.76, n: 8 });
    k.windows(1.65, 0.9, 5, 2, { y: 0.28, z: 0.49, c: WIN, size: 0.14 });
    ctx.mesh(k, { x, z, ry: 14, s: 1.45, ground: true, y: -0.06 }, { glow: 2.2 });
    houses(ctx, { x: 28, z: 22.5, r: 3, n: 9, size: 0.55, seed: 14, walls: ['#8a6a4a', '#c4b698'], roofs: ['#4e3a2a', '#4c5058'], keep: (px, pz) => Math.hypot(px - x, pz - z) > 1.9, smoke: 3 });
    const [jx, jz] = walk(ctx, 26, 21, -70);
    jetty(ctx, jx + 0.3, jz, -72, 2.4);
    if (near) sails(ctx, { x: jx - 3, z: jz + 2, ry: -20, L: 3.8, sail: '#e2d8c0' });
  }

  // ---- lighthouse, fort in the snow, fishing village on Anticosti
  {
    const l = new Kit();
    l.rock(1.3, { c: '#5a5c5e', y: -0.5, squash: 0.8, seed: 6 });
    l.lathe([[0.55, 0.6], [0.36, 2.9]], { c: '#d6d0c2', n: 10 }).lathe([[0.49, 1.35], [0.445, 1.85]], { c: RED, n: 10, open: true });
    l.cyl(0.5, 0.5, 0.1, { c: '#3a3c40', y: 2.9, n: 10 }).cyl(0.27, 0.27, 0.45, { c: '#ffd98a', y: 3.0, glow: 1.4, n: 8 }).cone(0.4, 0.42, { c: RED, y: 3.45, n: 8 });
    const lx = 16.6;
    const lz = -11.8;
    const top = Math.max(0, ctx.h(lx, lz) - 0.8);
    ctx.mesh(l, { x: lx, z: lz, y: top, s: 1.25 }, { glow: 3 });
    ctx.glow({ x: lx, y: top + 4, z: lz, color: '#ffcf7a', size: 3, power: 0.55, pulse: 0.6 });
    const beamKit = new Kit();
    beamKit.cyl(0.55, 0.06, 9, { c: '#ffe2a8', glow: 1, n: 8, open: true, ao: 0 });
    const sweep = ctx.mesh(beamKit, { x: lx, z: lz, y: top + 4 }, { opacity: 0.13, noHaze: true, glow: 2 });
    sweep.rotation.order = 'YXZ';
    ctx.tick((t) => {
      sweep.rotation.set(Math.PI / 2, t * 0.6, 0);
      sweep.visible = night(ctx) > 0.5;
    });

    const f = new Kit();
    fort(f, 1.55, 1.1, true);
    ctx.mesh(f, { x: 0, z: -34.6, ry: 10, ground: true, y: -0.15 }, { glow: 2.4 });
    houses(ctx, { x: 5, z: -16, r: 1.9, n: 10, size: 0.62, seed: 17, walls: ['#7a4a32', '#8c3a2a', '#5c6a74'], roofs: [SNOW], smoke: 4 });
    if (near) {
      jetty(ctx, ...walk(ctx, 5, -16, 10), 10, 1.8);
      for (const [fx, fz] of [[0.8, -32.4], [5.6, -15], [-18.4, -1.2]] as const) ctx.fire({ x: fx, z: fz, size: 0.3 });
    }
  }

  // ---- a ship the ice has kept
  {
    const b = brig({ L: 5.6, fine: false, sail: '#c9c4b4', band: '#59483c' });
    const g = new Group();
    g.add(ctx.mesh(b.hull, {}, { paint: 0.7, glow: 0 }));
    const k = new Kit();
    const r = mulberry(55);
    // icicles along the yards, snow on deck and ice heaped round the hull
    for (const z of [1.12, -0.78]) {
      k.box(2.5, 0.09, 0.1, { c: SNOW, y: 2.0, z, ry: 16 });
      for (let i = 0; i < 9; i++) k.spire(0.05, 0.2 + r() * 0.45, 4, { c: '#cfeaf4', x: -1.1 + i * 0.27, y: 2.02, z: z - (-1.1 + i * 0.27) * 0.29, rx: 180 });
    }
    k.box(0.8, 0.12, 2.8, { c: SNOW, y: 0.5 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      k.rock(0.4 + r() * 0.45, { c: i % 2 ? ICE : ICE2, x: Math.cos(a) * 1.25, y: -0.35, z: Math.sin(a) * 3.1, seed: i + 60 });
    }
    g.add(ctx.mesh(k, {}, { gloss: 0.3 }));
    g.position.set(-22, -0.2, -18);
    g.rotation.set(0.1, 1.1, 0.26, 'YXZ');
    ctx.put(g, true);
  }

  // ---- narwhals and great auks
  if (near) {
    const narwhal = () => {
      const k = new Kit();
      k.tube([[0, -0.05, -1.3], [0, 0.05, -0.8], [0, 0.12, 0], [0, 0.14, 0.7], [0, 0.1, 1.05]], (t) => 0.06 + 0.3 * Math.sin(Math.PI * (0.08 + t * 0.78)), { c: '#7c8c98', n: 9 });
      k.tube([[0, 0.16, 1.05], [0, 0.45, 2.3]], (t) => 0.06 * (1 - t) + 0.01, { c: '#f0e6cc', n: 6 });
      for (const s of [1, -1]) {
        const fl: P3[] = [[0, -0.05, -1.25], [s * 0.55, -0.02, -1.65], [s * 0.3, -0.03, -1.7], [0, -0.05, -1.5]];
        k.face(fl, { c: '#5a6a76', ao: 0 }).face([...fl].reverse(), { c: '#5a6a76', ao: 0 });
        k.ball(0.04, { c: '#10161c', x: s * 0.24, y: 0.16, z: 0.82, n: 5 });
      }
      for (let i = 0; i < 12; i++) k.ball(0.05, { c: '#4c5a66', x: ((i % 3) - 1) * 0.14, y: 0.36 - Math.abs((i % 3) - 1) * 0.07, z: -0.5 + i * 0.1, n: 5, squash: 0.4 });
      return ctx.mesh(k, {}, { gloss: 0.5 });
    };
    for (const [x, z, ry, o] of [[-3.5, 33.5, 100, 0], [-5.5, 36.5, 108, 1.6], [-0.5, 37.5, 92, 3.1], [12, -2, 250, 4.2]] as const) {
      const m = narwhal();
      m.position.set(x, 0, z);
      m.scale.setScalar(1.35);
      m.rotation.order = 'YXZ';
      ctx.tick((t) => {
        m.position.y = -0.15 + Math.sin(t * 0.8 + o) * 0.22;
        m.rotation.set(-Math.cos(t * 0.8 + o) * 0.2 - 0.12, (ry * Math.PI) / 180, 0);
      });
      ctx.plume({ x, z, color: '#eef8fa', n: 10, height: 0.4, size: [0.4, 1.2], alpha: 0.4, life: 2.6, spread: 0.7, drift: [0, 0] });
    }
    const slab = new Kit();
    slab.cyl(1.7, 1.9, 0.32, { c: ICE, n: 8, smooth: false });
    ctx.mesh(slab, { x: 11.5, z: 32.5, y: -0.1 }, { gloss: 0.25 });
    const auk = new Kit();
    auk.lathe([[0.02, 0], [0.13, 0.12], [0.12, 0.3], [0.06, 0.42]], { c: '#1c2026', n: 8 }).ball(0.09, { c: '#1c2026', y: 0.38, n: 7 });
    auk.ball(0.085, { c: '#eef0ea', y: 0.08, z: 0.06, n: 8, squash: 1.4 }).spire(0.028, 0.13, 4, { c: '#3a3026', y: 0.46, z: 0.07, rx: 90 });
    ctx.instances(auk, [[0, 0], [0.5, 0.3], [-0.6, 0.4], [0.2, -0.6], [-0.3, -0.2], [0.8, -0.3], [-0.9, -0.3]].map(([dx, dz], i) => ({ x: 11.5 + dx!, z: 32.5 + dz!, y: 0.2, ry: i * 53, s: 1.15 })), {}, true);
  }

  aurora(ctx);

  // ---- forests, stones, weather
  ctx.plant('maple', { mask: 'autumn', n: 1700, size: [0.55, 1.0], tint: ['#ffffff', '#e8b090', '#d89878'], maxH: 4.5 });
  ctx.plant('golden', { mask: 'autumn', n: 800, size: [0.5, 0.95], tint: ['#e8c890', '#d8a870'], maxH: 4.5, seed: 2 });
  ctx.plant('spruce', { mask: 'autumn', n: 700, size: [0.55, 1.15], maxH: 6, seed: 3 });
  ctx.plant('spruce', { mask: 'dark', n: 1500, size: [0.55, 1.1], tint: ['#ffffff', '#c8d8c8'] });
  ctx.plant('snowpine', { mask: 'snow', n: 1400, size: [0.5, 1.1] });
  ctx.plant('boulder', { n: 260, size: [0.2, 0.6], maxSlope: 1.3, tint: ['#c8d0d8', '#98a0a8'] });
  ctx.weather({ kind: 'snow', amount: 0.55, reach: 50, height: 24 });
  ctx.clouds({ y: 7, n: 9, reach: 165, hole: 0.82, size: 2.1, alpha: 0.6, speed: 0.3, color: '#e8ecf0' });
  ctx.birds({ x: 8, y: 16, z: 18, n: 11, r: 9, size: 0.4 });
  ctx.birds({ x: -8, y: 6, z: 38, n: 9, r: 4, size: 0.28 });
};
export default build;
