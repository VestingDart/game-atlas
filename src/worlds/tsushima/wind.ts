import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial } from 'three';
import { AIR_UNIFORMS, LIGHT } from '../../engine/glsl';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];

/**
 * The guiding wind: thin white strokes that run over the island like a brush, each with a curl somewhere on its way.
 * They always face the camera and light up only where the gust is passing.
 */
export function wind(ctx: WorldCtx, paths: { via: readonly (readonly [number, number])[]; up?: number; curl?: number; phase?: number }[]): void {
  if (!ctx.near) return;
  const pos: number[] = [];
  const dir: number[] = [];
  const data: number[] = [];
  const ix: number[] = [];
  paths.forEach((path, pi) => {
    const n = 150;
    const pts: P3[] = [];
    const via = path.via;
    let hh = 0;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (via.length - 1);
      const j = Math.min(via.length - 2, Math.floor(t));
      const f = t - j;
      const g = (a: number): number => {
        const p = (q: number) => via[Math.max(0, Math.min(via.length - 1, q))]![a as 0 | 1];
        return 0.5 * (2 * p(j) + (p(j + 1) - p(j - 1)) * f + (2 * p(j - 1) - 5 * p(j) + 4 * p(j + 1) - p(j + 2)) * f * f + (3 * p(j) - p(j - 1) - 3 * p(j + 1) + p(j + 2)) * f * f * f);
      };
      const x = g(0);
      const z = g(1);
      const ground = Math.max(0.2, ctx.h(x, z));
      hh = i ? hh + (ground - hh) * 0.12 : ground;
      pts.push([x, Math.max(hh, ground) + (path.up ?? 1.4) + Math.sin(i * 0.09 + pi * 2) * 0.35, z]);
    }
    // one loop, drawn in the plane of flight
    const at = Math.round(n * (path.curl ?? 0.6));
    const r = 1.1 + (pi % 3) * 0.35;
    const a = pts[at]!;
    const b = pts[at + 2]!;
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
    const loop: P3[] = [];
    for (let i = 1; i < 34; i++) {
      const w = (i / 34) * Math.PI * 2;
      const rr = r * (1 - 0.25 * (i / 34));
      loop.push([a[0] + dx * Math.sin(w) * rr, a[1] + (1 - Math.cos(w)) * rr, a[2] + dz * Math.sin(w) * rr]);
    }
    pts.splice(at + 1, 0, ...loop);
    const base = pos.length / 3;
    pts.forEach((p, i) => {
      const q = pts[Math.min(pts.length - 1, i + 1)]!;
      const o = pts[Math.max(0, i - 1)]!;
      for (const s of [-1, 1]) {
        pos.push(...p);
        dir.push(q[0] - o[0], q[1] - o[1], q[2] - o[2]);
        data.push(i / (pts.length - 1), s, path.phase ?? (pi * 0.37) % 1);
      }
      if (i) ix.push(base + i * 2 - 2, base + i * 2 - 1, base + i * 2, base + i * 2 - 1, base + i * 2 + 1, base + i * 2);
    });
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aDir', new BufferAttribute(new Float32Array(dir), 3));
  g.setAttribute('aData', new BufferAttribute(new Float32Array(data), 3));
  g.setIndex(ix);
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { ...ctx.air, uTint: { value: new Color('#ffffff') } },
    vertexShader: /* glsl */ `
attribute vec3 aDir; attribute vec3 aData; varying vec3 vData; varying vec3 vW;
void main() {
  vData = aData;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 v = viewMatrix * w;
  vec3 d = (viewMatrix * modelMatrix * vec4(aDir, 0.0)).xyz;
  float scale = length((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vec2 n = normalize(vec2(-d.y, d.x) + 1e-5);
  float swell = sin(aData.x * 3.14159);
  v.xy += n * aData.y * scale * (0.012 + 0.03 * swell) * (0.35 + 0.014 * -v.z / scale);
  gl_Position = projectionMatrix * v;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint; varying vec3 vData; varying vec3 vW;
void main() {
  float run = fract(uTime * 0.055 + vData.z);
  float s = run * 1.55 - vData.x;
  float a = smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.16, 0.5, s));
  a *= 1.0 - pow(abs(vData.y), 2.0) * 0.7;
  a *= smoothstep(0.0, 0.05, vData.x) * smoothstep(1.0, 0.94, vData.x);
  vec3 c = uTint * (uSkyColor * 0.5 + uSunColor * 0.55 + 0.25);
  gl_FragColor = vec4(throughAir(c, vW), a * 0.85 * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  mesh.name = 'wind';
  ctx.put(mesh, false);
}
