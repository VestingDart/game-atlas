import { Color, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { SceneBuilder, WorldCtx } from '../../engine/world';
import { AIR_UNIFORMS } from '../../engine/glsl';
import { solidMaterial } from '../../engine/materials';
import { mulberry } from '../../engine/noise';
import { COLS, idx, lightAt, makeLand, ROWS, S, X, Y, Y0, type Land } from './land';
import { FRONT, LAYERS, Z } from './depth';
import { blockGeometry, MATS, type Shape } from './blocks';
import { creatures } from './life';
import { decorate } from './deco';

type Cell = { x: number; y: number; z: number; c: Color };

function blocks(ctx: WorldCtx, land: Land): void {
  const sets = new Map<string, Cell[]>();
  const put = (name: string, shape: Shape, x: number, y: number, z: number, c: Color) => {
    const key = `${name}|${shape}`;
    let s = sets.get(key);
    if (!s) sets.set(key, (s = []));
    s.push({ x, y, z, c });
  };
  const rnd = mulberry(12);
  const at = (c: number, r: number) => (c < 0 || c >= COLS || r < 0 || r >= ROWS ? '' : land.solid[idx(c, r)]!);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = idx(c, r);
      const x = X(c);
      const y = Y(r);
      const m = land.solid[i]!;
      const lit = lightAt(land.lamps, x, y);
      // the deeper, the darker, unless something shines
      const depth = 1 - 0.22 * Math.min(1, Math.max(0, (land.top[c]! - y - 4) / 22));
      const v = 0.93 + rnd() * 0.14;
      if (m) {
        const col = new Color(v * (depth + lit[0] * 0.55), v * (depth + lit[1] * 0.55), v * (depth + lit[2] * 0.55));
        put(m, 'front', x, y, Z(LAYERS - 1), col);
        put(m, 'back', x, y, Z(0), new Color(v, v, v));
        const open = !at(c - 1, r) || !at(c + 1, r) || !at(c, r + 1) || (r > 0 && !at(c, r - 1));
        if (open) for (let l = 1; l < LAYERS - 1; l++) put(m, 'mid', x, y, Z(l), col);
        continue;
      }
      const w = land.wall[i]!;
      if (w && !land.lava[i]) {
        const k = 0.8 * depth;
        const col = new Color(v * (k + lit[0] * 2.2), v * (k + lit[1] * 2.2), v * (k + lit[2] * 2.2));
        put(w, 'wall', x, y, Z(1), col);
        put(w, 'back', x, y, Z(0), new Color(v, v, v));
      }
    }
  const M = new Matrix4();
  for (const [key, list] of sets) {
    const [name, shape] = key.split('|') as [string, Shape];
    const mesh = new InstancedMesh(blockGeometry(name, shape, S), solidMaterial(ctx.air, { paint: 0, glow: 1.5 }), list.length);
    list.forEach((it, n) => {
      mesh.setMatrixAt(n, M.makeTranslation(it.x, it.y, it.z));
      mesh.setColorAt(n, it.c);
    });
    ctx.put(mesh, true);
  }

  // water: one translucent mesh, the surface cells a little lower
  const liquid = (name: 'water' | 'lava', cells: boolean[]) => {
    const list: { x: number; y: number; c: number; surf: boolean }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        if (cells[idx(c, r)] && !land.solid[idx(c, r)]) list.push({ x: X(c), y: Y(r), c, surf: !cells[idx(c, r + 1)] });
    if (!list.length) return;
    const mesh = new InstancedMesh(
      blockGeometry(name, 'front', S),
      solidMaterial(ctx.air, name === 'water' ? { paint: 0, opacity: 0.6 } : { paint: 0, glow: 1.15, flicker: 0.12 }),
      list.length,
    );
    const p = new Vector3();
    const sc = new Vector3();
    const q = mesh.quaternion.clone();
    const place = (t: number) => {
      list.forEach((it, n) => {
        const wave = it.surf ? Math.sin(t * 1.6 + it.c * 0.55) * 0.09 - 0.12 : 0;
        const tall = it.surf ? 1 + wave / S : 1;
        // liquid fills the cave from its back wall to the glass of the case
        p.set(it.x, it.y - (S * (1 - tall)) / 2, (Z(1) + FRONT) / 2 - 0.04);
        sc.set(1, tall, (FRONT - Z(1) - 0.08) / S);
        mesh.setMatrixAt(n, M.compose(p, q, sc));
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(0);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    ctx.put(mesh);
    ctx.tick(place);
  };
  liquid('water', land.water);
  liquid('lava', land.lava);
}

/** For the overview: the same picture out of few big slabs. */
function coarse(ctx: WorldCtx, land: Land): void {
  const step = 3;
  const w = Math.ceil(COLS / step);
  const h = Math.ceil(ROWS / step);
  const grid: string[] = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const c = Math.min(COLS - 1, i * step + 1);
      const r = Math.min(ROWS - 1, j * step + 1);
      const n = idx(c, r);
      grid.push(land.lava[n] ? 'lava' : land.water[n] ? 'water' : land.solid[n] || land.wall[n]!);
    }
  const k = ctx.kit();
  const used = new Set<number>();
  const s = step * S;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const m = grid[j * w + i]!;
      if (!m || used.has(j * w + i)) continue;
      let a = 1;
      while (i + a < w && grid[j * w + i + a] === m && !used.has(j * w + i + a)) a++;
      let b = 1;
      const row = (q: number) => Array.from({ length: a }, (_, x) => (j + q) * w + i + x);
      while (j + b < h && row(b).every((n) => grid[n] === m && !used.has(n))) b++;
      for (let q = 0; q < b; q++) row(q).forEach((n) => used.add(n));
      const wallish = m.startsWith('w') && m !== 'water' && m !== 'wood';
      k.box(a * s, b * s, wallish ? S * 2 : S * LAYERS, {
        c: MATS[m]!.c[0]!,
        glow: m === 'lava' ? 0.9 : 0,
        x: X(0) - S / 2 + (i + a / 2) * s,
        y: Y0 + j * s,
        z: wallish ? Z(0) + S / 2 : 0,
        ao: 0,
      });
    }
  ctx.mesh(k, {}, { paint: 0 });
}

/** A very large moon behind the case; on a blood moon it turns red. */
function moon(ctx: WorldCtx): void {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...ctx.air, uBlood: { value: ctx.near ? 1 : 0 }, uR: { value: ctx.near ? 14 : 9 }, uAt: { value: new Vector3(-21, 50, -26) } },
    // wherever one looks from, it stays behind the world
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
uniform float uBlood; varying vec2 vUv;
void main() {
  // square pixels, like everything else here
  vec2 px = (floor(vUv * 44.0) + 0.5) / 44.0;
  vec2 q = (px - 0.5) * 2.0;
  float d = length(q);
  float night = (1.0 - smoothstep(0.06, 0.22, uHaze.g)) * uBlood;
  float disc = step(d, 0.8);
  float n = texture2D(uNoise, px * 0.9 + 0.13).r;
  float n2 = texture2D(uNoise, px * 2.3 + 0.57).r;
  float crater = smoothstep(0.56, 0.6, n) * 0.16 + smoothstep(0.6, 0.64, n2) * 0.1;
  float shade = 1.0 - crater - smoothstep(0.1, 0.85, dot(q, vec2(0.7, -0.55))) * 0.3 + step(0.72, d) * 0.06;
  vec3 day = vec3(0.72, 0.77, 0.82);
  vec3 blood = vec3(0.85, 0.09, 0.04);
  vec3 c = mix(day, blood, night) * shade;
  vec2 sq = (vUv - 0.5) * 2.0;
  float halo = smoothstep(1.0, 0.8, length(sq)) * (1.0 - disc) * (0.12 + night * 0.4);
  float a = max(disc * mix(0.86, 1.0, night), halo);
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(c, uHaze, 0.12), a * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  ctx.put(mesh);
}

/** The plinth of the display case: dark wood with a brass line, corner posts. */
function plinth(ctx: WorldCtx): void {
  const k = ctx.kit('#3a2a1c');
  const w = COLS * S;
  k.box(w + 3, 0.55, 9.6, { z: 0.6, y: 0.55, c: '#3c2a1a' });
  k.box(w + 3.2, 0.12, 9.8, { z: 0.6, y: 0.95, c: '#b08c44', ao: 0 });
  k.box(w + 1.4, 0.3, 6, { z: 0, y: 0.72, c: '#2a1d12', ao: 0 });
  for (const s of [-1, 1]) for (const z of [-3.6, 4.8]) {
    k.box(1.1, 1.3, 1.1, { c: '#2c1e12', x: s * (w / 2 + 1), y: 0.5, z });
    k.ball(0.38, { c: '#c8a24c', x: s * (w / 2 + 1), y: 1.75, z, n: 8 });
  }
  ctx.mesh(k, {}, { gloss: 0.15 });
}

const build: SceneBuilder = (ctx) => {
  const land = makeLand();
  plinth(ctx);
  moon(ctx);
  if (ctx.near) blocks(ctx, land);
  else coarse(ctx, land);
  decorate(ctx, land);
  creatures(ctx, land);
};

export default build;
