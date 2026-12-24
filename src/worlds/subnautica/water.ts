import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial } from 'three';
import { AIR_UNIFORMS, LIGHT } from '../../engine/glsl';
import type { WorldCtx } from '../../engine/world';

/** water surface and half width of the cube, matching bake/worlds/subnautica.ts */
export const SEA = 24;
export const HALF = 44;

const WAVE = /* glsl */ `
float wave(vec2 p) {
  return sin(p.x * 0.42 + p.y * 0.17 + uTime * 1.1) * 0.16 + sin(p.y * 0.61 - p.x * 0.23 + uTime * 0.83) * 0.12 + sin((p.x + p.y) * 1.13 - uTime * 1.6) * 0.05;
}`;

function grid(nx: number, nz: number, at: (u: number, v: number) => [number, number, number], extra: (u: number, v: number) => number): BufferGeometry {
  const pos: number[] = [];
  const ex: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      pos.push(...at(i / nx, j / nz));
      ex.push(extra(i / nx, j / nz));
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aEx', new BufferAttribute(new Float32Array(ex), 1));
  g.setIndex(idx);
  return g;
}

export function water(ctx: WorldCtx): void {
  const air = ctx.air;

  // ---- the surface: nearly clear from above, with wave lines, sun glitter and foam round the island
  {
    const n = ctx.near ? 130 : 40;
    const g = grid(n, n, (u, v) => [(u - 0.5) * HALF * 2, 0, (v - 0.5) * HALF * 2], (u, v) => ctx.h((u - 0.5) * HALF * 2, (v - 0.5) * HALF * 2));
    const m = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: NormalBlending,
      uniforms: { ...air },
      vertexShader: /* glsl */ `
uniform float uTime; attribute float aEx; varying vec3 vW; varying float vF;
${WAVE}
void main() {
  vF = aEx;
  vec3 p = position; p.y += wave(p.xz);
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uWater; uniform vec3 uWaterDeep; varying vec3 vW; varying float vF;
void main() {
  vec2 p = vW.xz;
  vec2 a = texture2D(uNoise, p * 0.028 + uTime * vec2(0.008, 0.005)).gb - 0.5;
  vec2 b = texture2D(uNoise, p * 0.083 - uTime * vec2(0.011, 0.016)).gb - 0.5;
  vec2 s = a * 0.55 + b * 0.4;
  vec3 n = normalize(vec3(s.x, 1.0, s.y));
  vec3 v = normalize(cameraPosition - vW);
  float fr = pow(max(1.0 - abs(dot(n, v)), 0.0), 3.0);
  vec3 r = reflect(-v, n);
  float sp = pow(max(dot(r, uSunDir), 0.0), 140.0) * 3.0 + pow(max(dot(r, uSunDir), 0.0), 18.0) * 0.16;
  float c1 = texture2D(uNoise, p * 0.021 + uTime * 0.004).r;
  float c2 = texture2D(uNoise, p * 0.047 - uTime * 0.006).r;
  float line = smoothstep(0.035, 0.0, abs(c1 - c2)) * 0.5;
  vec3 col = uWater * (uSkyColor * 0.9 + uSunColor * 0.45);
  col = mix(col, mix(uHaze, uSkyColor, 0.6), clamp(fr, 0.0, 1.0));
  col += uSunColor * sp + uSunColor * line * 0.45;
  float al = 0.07 + fr * 0.45 + line * 0.18 + clamp(sp, 0.0, 0.7);
  float shore = smoothstep(22.7, 23.9, vF + (c2 - 0.5) * 1.2) * smoothstep(25.2, 24.0, vF);
  float surf = shore * (0.55 + 0.45 * sin(vF * 9.0 - uTime * 2.2));
  col = mix(col, vec3(0.92, 0.97, 0.96) * (uSkyColor + uSunColor * 0.4), surf);
  al = mix(al, 0.9, surf);
  if (vF > 24.35) discard;
  gl_FragColor = vec4(throughAir(col, vW), clamp(al, 0.0, 0.95) * (1.0 - uInk));
}`,
    }));
    m.position.y = SEA;
    m.renderOrder = 2;
    ctx.put(m);
  }

  // ---- the four glass sides: seen from inside (the far ones) they are the deep, seen from outside almost clear
  const sides: [number, number, number, number][] = [
    // start x, start z, end x, end z; outward faces
    [-HALF, HALF, HALF, HALF],
    [HALF, HALF, HALF, -HALF],
    [HALF, -HALF, -HALF, -HALF],
    [-HALF, -HALF, -HALF, HALF],
  ];
  for (const [x0, z0, x1, z1] of sides) {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const floor = (u: number) => {
      const x = x0 + (x1 - x0) * u;
      const z = z0 + (z1 - z0) * u;
      return Math.min(SEA, ctx.h(x * 0.997, z * 0.997));
    };
    const g = grid(ctx.near ? 160 : 40, 1, (u, v) => [x0 + (x1 - x0) * u - cx, v ? floor(u) : SEA, z0 + (z1 - z0) * u - cz], (_u, v) => 1 - v);
    const m = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { ...air },
      vertexShader: /* glsl */ `
uniform float uTime; attribute float aEx; varying vec3 vW; varying float vTop;
${WAVE}
void main() {
  vec3 p = position;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vTop = aEx;
  if (aEx > 0.5) w.y += wave(w.xz);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uWater; uniform vec3 uWaterDeep; varying vec3 vW; varying float vTop;
void main() {
  float d = clamp((24.0 - vW.y) / 21.0, 0.0, 1.0);
  float along = vW.x + vW.z;
  vec3 col = mix(uWater, uWaterDeep, smoothstep(0.0, 0.62, pow(d, 0.8)));
  col *= uSkyColor * 0.9 + uSunColor * 0.32 * (1.0 - d * 0.7) + 0.12;
  float ray = texture2D(uNoise, vec2((along + (24.0 - vW.y) * 0.35) * 0.02 + uTime * 0.004, 0.3)).r;
  ray = smoothstep(0.5, 0.75, ray) * (1.0 - d) * (1.0 - d);
  col += uSunColor * ray * 0.16;
  float al = gl_FrontFacing ? mix(0.05, 0.4, d * d) : mix(0.55, 0.96, smoothstep(0.0, 0.7, d));
  al += ray * 0.08;
  float rim = smoothstep(0.11, 0.02, 24.0 + sin(along * 0.42 + uTime) * 0.08 - vW.y);
  col = mix(col, vec3(0.75, 0.95, 0.94) * (uSkyColor + uSunColor * 0.4), rim);
  al = mix(al, 0.55, rim);
  gl_FragColor = vec4(throughAir(col, vW), al * (1.0 - uInk));
}`,
    }));
    m.position.set(cx, 0, cz);
    m.renderOrder = 2;
    ctx.put(m);
  }

  // ---- glass edges of the cube
  {
    const k = ctx.kit('#8fe0dc');
    for (const [x, z] of [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]] as const) k.beam([x, Math.min(SEA, ctx.h(x * 0.99, z * 0.99)), z], [x, SEA, z], 0.16, { glow: 0.6, ao: 0 });
    ctx.mesh(k, {}, { glow: 0.8, opacity: 0.55, paint: 0 });
  }

  if (!ctx.near) return;

  // ---- caustics: a net of light draped over the floor, fading with depth
  {
    const n = 170;
    const s = HALF - 0.1;
    const at = (u: number, v: number): [number, number, number] => {
      const x = (u - 0.5) * 2 * s;
      const z = (v - 0.5) * 2 * s;
      return [x, ctx.h(x, z) + 0.09, z];
    };
    const g = grid(n, n, at, () => 0);
    const m = new Mesh(g, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: { ...air },
      vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
varying vec3 vW;
void main() {
  vec2 p = vW.xz;
  vec2 q = p + (texture2D(uNoise, p * 0.03 + uTime * 0.006).gb - 0.5) * 5.0;
  float a = texture2D(uNoise, q * 0.055 + uTime * vec2(0.01, 0.006)).r;
  float b = texture2D(uNoise, q * 0.063 - uTime * vec2(0.007, 0.012) + 0.4).r;
  float l = pow(smoothstep(0.07, 0.0, abs(a - b)), 1.6);
  float d = smoothstep(8.0, 22.0, vW.y) * smoothstep(23.9, 23.0, vW.y);
  gl_FragColor = vec4(uSunColor * vec3(0.55, 0.95, 0.9) * l * d * 0.13 * (1.0 - uInk), 1.0);
}`,
    }));
    m.renderOrder = 1;
    ctx.put(m);
  }

  // ---- shafts of light from the surface
  {
    const r = ctx.rnd;
    for (let i = 0; i < 16; i++) {
      const x = (r() - 0.5) * 70;
      const z = (r() - 0.5) * 64;
      const h = 9 + r() * 9;
      const g = new PlaneGeometry(1.4 + r() * 3, h);
      g.translate(0, -h / 2, 0);
      const m = new Mesh(g, new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        uniforms: { ...air, uH: { value: h }, uS: { value: r() * 20 } },
        vertexShader: /* glsl */ `
varying vec2 vUv; varying vec3 vW;
void main() {
  vUv = uv;
  vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - c));
  vec3 w = c + side * position.x * length(modelMatrix[0].xyz) + vec3(-position.y * 0.3, position.y, 0.0) * length(modelMatrix[1].xyz);
  vW = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
        fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
uniform float uS; varying vec2 vUv; varying vec3 vW;
void main() {
  float e = smoothstep(0.0, 0.4, vUv.x) * smoothstep(1.0, 0.6, vUv.x);
  float f = 0.6 + 0.4 * sin(uTime * 0.6 + uS + vUv.x * 9.0);
  float a = e * pow(max(vUv.y, 0.0), 1.7) * f * smoothstep(1.0, 0.92, vUv.y);
  gl_FragColor = vec4(uSunColor * vec3(0.5, 0.95, 0.92) * a * 0.05 * (1.0 - uInk), 1.0);
}`,
      }));
      m.position.set(x, SEA - 0.1, z);
      m.renderOrder = 3;
      ctx.put(m);
    }
  }
}
