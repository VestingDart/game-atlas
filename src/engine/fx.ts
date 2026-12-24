import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { AirUniforms } from './air';
import { AIR_UNIFORMS, LIGHT } from './glsl';
import { mulberry } from './noise';

/** Unit quad with one instance per particle; aSeed = four random numbers 0..1. */
function quads(n: number, seed: number): InstancedBufferGeometry {
  const p = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.index = p.index;
  g.setAttribute('position', p.getAttribute('position'));
  g.setAttribute('uv', p.getAttribute('uv'));
  const r = mulberry(seed);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  return g;
}

export type WeatherKind = 'snow' | 'rain' | 'ash' | 'embers' | 'petals' | 'leaves' | 'sand' | 'fireflies' | 'bubbles' | 'spores' | 'dust';

interface WeatherSpec {
  n: number;
  size: number;
  /** units per second */
  v: [number, number, number];
  wobble: number;
  color: string;
  add?: boolean;
  stretch?: number;
  alpha: number;
  /** 0 soft dot, 1 leaf-shaped */
  leaf?: number;
  /** pulsing brightness */
  blink?: number;
  glow?: number;
}

const WEATHER: Record<WeatherKind, WeatherSpec> = {
  snow: { n: 4200, size: 0.17, v: [1.4, -2.4, 0.8], wobble: 0.8, color: '#f2f6f8', alpha: 0.8 },
  rain: { n: 2400, size: 0.09, v: [2, -34, 1], wobble: 0, color: '#b9cbd6', alpha: 0.34, stretch: 26 },
  ash: { n: 2200, size: 0.18, v: [0.9, -1.1, 0.5], wobble: 1.1, color: '#8b857d', alpha: 0.7 },
  embers: { n: 800, size: 0.17, v: [0.8, 2.2, 0.4], wobble: 1.2, color: '#ff7a22', alpha: 1, add: true, blink: 0.6, glow: 3 },
  petals: { n: 1500, size: 0.2, v: [2.6, -1.1, 1.2], wobble: 1.6, color: '#f4c4d2', alpha: 0.95, leaf: 1 },
  leaves: { n: 1100, size: 0.24, v: [3.2, -1.2, 1.4], wobble: 1.8, color: '#e2a02a', alpha: 0.95, leaf: 1 },
  sand: { n: 1700, size: 0.16, v: [13, -0.4, 5], wobble: 0.7, color: '#e2bd84', alpha: 0.4, stretch: 7 },
  fireflies: { n: 380, size: 0.32, v: [0.2, 0.08, 0.14], wobble: 2.6, color: '#ffe27a', alpha: 1, add: true, blink: 1, glow: 2.4 },
  bubbles: { n: 600, size: 0.26, v: [0.1, 2.3, 0.1], wobble: 0.6, color: '#c8f2ff', alpha: 0.55 },
  spores: { n: 1100, size: 0.17, v: [0.4, 0.35, 0.3], wobble: 1.8, color: '#c8ff9a', alpha: 0.8, add: true, blink: 0.4, glow: 1 },
  dust: { n: 700, size: 0.2, v: [0.5, 0.1, 0.3], wobble: 1.6, color: '#fff0d0', alpha: 0.4 },
};

export interface WeatherOptions {
  kind: WeatherKind;
  /** multiplies the amount, 1 = default */
  amount?: number;
  color?: string;
  size?: number;
  /** wind multiplier */
  speed?: number;
  /** box the particles live in: centre x, z, half width, height */
  x?: number;
  z?: number;
  y?: number;
  reach?: number;
  height?: number;
}

export function weather(air: AirUniforms, o: WeatherOptions, density: number): Mesh {
  const s = WEATHER[o.kind];
  const n = Math.max(40, Math.round(s.n * (o.amount ?? 1) * density));
  const reach = o.reach ?? 54;
  const height = o.height ?? 34;
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: s.add ? AdditiveBlending : NormalBlending,
    uniforms: {
      ...air,
      uBox: { value: new Vector3(reach * 2, height, reach * 2) },
      uOrigin: { value: new Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0) },
      uVel: { value: new Vector3(...s.v).multiplyScalar(o.speed ?? 1) },
      uSize: { value: s.size * (o.size ?? 1) },
      uWobble: { value: s.wobble },
      uStretch: { value: s.stretch ?? 1 },
      uTint: { value: new Color(o.color ?? s.color) },
      uAlpha: { value: s.alpha },
      uLeaf: { value: s.leaf ?? 0 },
      uBlink: { value: s.blink ?? 0 },
      uGlowK: { value: s.glow ?? 0 },
    },
    vertexShader: /* glsl */ `
attribute vec4 aSeed;
uniform vec3 uBox, uOrigin, uVel;
uniform float uTime, uSize, uWobble, uStretch, uLeaf;
varying vec2 vUv; varying float vA; varying float vS; varying vec3 vW;
void main() {
  vUv = uv;
  vS = aSeed.w;
  float t = uTime * (0.75 + aSeed.w * 0.5);
  vec3 q = fract(aSeed.xyz + uVel * t / uBox);
  vec3 p = (q - vec3(0.5, 0.0, 0.5)) * uBox + uOrigin;
  p.x += sin(uTime * 0.9 + aSeed.x * 40.0) * uWobble;
  p.z += cos(uTime * 0.7 + aSeed.y * 40.0) * uWobble;
  p.y += sin(uTime * 1.1 + aSeed.z * 40.0) * uWobble * 0.4;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  float edge = max(abs(q.x - 0.5), abs(q.z - 0.5)) * 2.0;
  vA = smoothstep(1.0, 0.8, edge) * smoothstep(0.0, 0.06, q.y) * smoothstep(1.0, 0.85, q.y) * smoothstep(3.0, 13.0, -mv.z);
  float sz = uSize * (0.6 + 0.8 * fract(aSeed.w * 7.3));
  // never larger than a few pixels up close, never smaller than one far away
  sz = clamp(sz, -mv.z * 0.0009, -mv.z * (uLeaf > 0.5 ? 0.0085 : uStretch > 1.0 ? 0.0016 : 0.0046));
  vec2 c = position.xy * sz;
  if (uLeaf > 0.5) {
    float a = uTime * (1.0 + aSeed.x * 2.0) + aSeed.y * 30.0;
    c = mat2(cos(a), sin(a), -sin(a), cos(a)) * (c * vec2(1.0, 0.35 + 0.6 * abs(sin(uTime * 2.0 + aSeed.z * 20.0))));
  }
  if (uStretch > 1.0) {
    vec2 d = normalize((viewMatrix * vec4(uVel, 0.0)).xy + 1e-5);
    c = d * position.y * sz * uStretch + vec2(-d.y, d.x) * position.x * sz;
  }
  mv.xy += c;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint; uniform float uAlpha, uBlink, uGlowK, uLeaf, uStretch;
varying vec2 vUv; varying float vA; varying float vS; varying vec3 vW;
void main() {
  vec2 q = vUv - 0.5;
  float d = length(uLeaf > 0.5 ? q * vec2(1.0, 1.7) : q);
  float a = uStretch > 1.0 ? smoothstep(0.5, 0.0, abs(q.x)) * smoothstep(0.5, 0.1, abs(q.y)) : (uLeaf > 0.5 ? step(d, 0.42) : smoothstep(0.5, 0.12, d));
  float bl = 1.0 - uBlink * (0.5 + 0.5 * sin(uTime * (1.5 + vS * 3.0) + vS * 50.0));
  vec3 c = uGlowK > 0.0 ? uTint * uGlowK : uTint * (0.75 + 0.45 * vS) * (uSkyColor * 1.1 + uSunColor * 0.42);
  c = throughAir(c, vW);
  gl_FragColor = vec4(c, a * vA * uAlpha * bl * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(quads(n, 77), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = `weather-${o.kind}`;
  return mesh;
}

export interface PuffOptions {
  x?: number;
  y?: number;
  z?: number;
  /** colour of the smoke / cloud */
  color?: string;
  /** colour close to the source, e.g. fire */
  hot?: string;
  n?: number;
  /** size of a puff at birth and at the end */
  size?: [number, number];
  /** distance travelled upwards */
  height?: number;
  /** sideways drift */
  drift?: [number, number];
  /** radius of the source */
  spread?: number;
  /** seconds from birth to end */
  life?: number;
  alpha?: number;
  /** adds light instead of covering, for fire and magic */
  add?: boolean;
  glow?: number;
}

/** Rising puffs: chimney smoke, volcano plumes, fire, steam, magic. */
export function plume(air: AirUniforms, o: PuffOptions): Mesh {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: o.add ? AdditiveBlending : NormalBlending,
    uniforms: {
      ...air,
      uPos: { value: new Vector3(o.x ?? 0, o.y ?? 0, o.z ?? 0) },
      uTint: { value: new Color(o.color ?? '#8d8a86') },
      uHot: { value: new Color(o.hot ?? o.color ?? '#8d8a86') },
      uS: { value: new Vector3(o.size?.[0] ?? 0.4, o.size?.[1] ?? 1.8, o.height ?? 6) },
      uD: { value: new Vector3(o.drift?.[0] ?? 1.4, o.spread ?? 0.15, o.drift?.[1] ?? 0.6) },
      uLife: { value: o.life ?? 7 },
      uAlpha: { value: o.alpha ?? 0.5 },
      uGlowK: { value: o.glow ?? 0 },
      uAdd: { value: o.add ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
attribute vec4 aSeed; uniform vec3 uPos, uS, uD; uniform float uTime, uLife;
varying vec2 vUv; varying float vT; varying float vR; varying vec3 vW;
void main() {
  float t = fract(uTime / uLife + aSeed.x);
  vT = t; vR = aSeed.y;
  vec3 p = uPos + vec3(aSeed.z - 0.5, 0.0, aSeed.w - 0.5) * 2.0 * uD.y * (1.0 + t * 2.0);
  p.y += uS.z * pow(t, 0.8);
  p.x += uD.x * t * t + sin(t * 5.0 + aSeed.x * 20.0) * uS.y * 0.12;
  p.z += uD.z * t * t + cos(t * 4.0 + aSeed.y * 20.0) * uS.y * 0.12;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  float a = aSeed.w * 6.28 + t * (aSeed.z - 0.5) * 3.0;
  vec2 c = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy;
  mv.xy += c * mix(uS.x, uS.y, pow(t, 0.7)) * length(modelMatrix[0].xyz);
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint, uHot; uniform float uAlpha, uGlowK, uAdd;
varying vec2 vUv; varying float vT; varying float vR; varying vec3 vW;
void main() {
  vec2 q = vUv - 0.5;
  float n = texture2D(uNoise, vUv * 0.42 + vR * 7.0).r;
  float d = length(q) + (n - 0.5) * 0.34;
  float a = smoothstep(0.46, 0.12, d) * smoothstep(0.0, 0.1, vT) * (1.0 - vT) * uAlpha;
  vec3 c = mix(uHot, uTint, smoothstep(0.0, 0.45, vT));
  vec3 lit = c * (uSkyColor * 1.1 + uSunColor * (0.32 + 0.5 * (0.5 - q.y)));
  c = mix(lit, c * uGlowK, clamp(uGlowK > 0.0 ? (uAdd > 0.5 ? 1.0 : 1.0 - smoothstep(0.0, 0.5, vT)) : 0.0, 0.0, 1.0));
  c = throughAir(c, vW);
  gl_FragColor = vec4(c, a * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(quads(o.n ?? 26, Math.round((o.x ?? 0) * 91 + (o.z ?? 0) * 37 + 500)), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.name = 'plume';
  return mesh;
}

export interface CloudOptions {
  /** height above the sea */
  y?: number;
  n?: number;
  reach?: number;
  size?: number;
  color?: string;
  alpha?: number;
  speed?: number;
  /** keep the middle free so that they do not hide the world, 0..1 */
  hole?: number;
}

/** Drifting cloud banks made of overlapping soft puffs, lit by the sun. */
export function cloudBank(air: AirUniforms, o: CloudOptions, density: number): Mesh {
  const groups = Math.max(3, Math.round((o.n ?? 9) * Math.max(0.6, density)));
  const per = 9;
  const n = groups * per;
  const g = quads(n, 991);
  const r = mulberry(412);
  const a = new Float32Array(n * 4);
  const reach = o.reach ?? 70;
  for (let i = 0; i < groups; i++) {
    const ang = r() * 6.283;
    const rad = reach * ((o.hole ?? 0.45) + (1 - (o.hole ?? 0.45)) * Math.sqrt(r()));
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    const cs = 0.6 + r() * 0.9;
    for (let k = 0; k < per; k++) {
      const j = (i * per + k) * 4;
      a[j] = cx + (r() - 0.5) * 17 * cs;
      a[j + 1] = (r() - 0.3) * 2.2 * cs;
      a[j + 2] = cz + (r() - 0.5) * 9 * cs;
      a[j + 3] = (0.6 + r() * 0.8) * cs;
    }
  }
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4));
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...air,
      uTint: { value: new Color(o.color ?? '#f4f1ea') },
      uY: { value: o.y ?? 17 },
      uSize: { value: 9 * (o.size ?? 1) },
      uAlpha: { value: o.alpha ?? 0.5 },
      uSpeed: { value: o.speed ?? 0.5 },
      uReach: { value: reach },
    },
    vertexShader: /* glsl */ `
attribute vec4 aSeed; uniform float uY, uSize, uTime, uSpeed, uReach;
varying vec2 vUv; varying vec3 vW; varying float vR; varying float vF; varying float vUp; varying float vAbove;
void main() {
  vec3 p = aSeed.xyz;
  float span = uReach * 2.4;
  p.x = mod(p.x + uTime * uSpeed + span * 0.5, span) - span * 0.5;
  vF = smoothstep(span * 0.5, span * 0.36, abs(p.x));
  p.y += uY;
  vR = fract(aSeed.w * 13.7);
  vUp = aSeed.y;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  vec2 wide = position.xy * uSize * aSeed.w * vec2(1.35, 0.8);
  mv.xy += wide;
  // height of this corner above the sea, so that no cloud is cut off by it
  vAbove = w.y + wide.y * viewMatrix[1][1] + wide.x * viewMatrix[1][0];
  vF *= smoothstep(14.0, 40.0, -mv.z);
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint; uniform float uAlpha;
varying vec2 vUv; varying vec3 vW; varying float vR; varying float vF; varying float vUp; varying float vAbove;
void main() {
  vec2 q = vUv - 0.5;
  float n = texture2D(uNoise, vUv * 0.33 + vR * 5.0 + uTime * 0.0012).r;
  float n2 = texture2D(uNoise, vUv * 0.9 + vR * 9.0).r;
  float d = length(q) + (n - 0.5) * 0.42 + (n2 - 0.5) * 0.16;
  float a = smoothstep(0.42, 0.08, d) * uAlpha * vF * smoothstep(-0.1, 2.6, vAbove);
  if (a < 0.004) discard;
  float top = clamp(q.y * 1.5 + 0.5 + vUp * 0.1 + (n - 0.5) * 0.7, 0.0, 1.0);
  vec3 c = uTint * mix(uSkyColor * 0.8 + uGroundColor * 0.35, uSkyColor * 0.9 + uSunColor * 0.46, top);
  c = throughAir(c, vW);
  gl_FragColor = vec4(c, a * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = 'clouds';
  return mesh;
}

/** Soft additive ball of light. */
export function glow(air: AirUniforms, o: { x?: number; y?: number; z?: number; color?: string; size?: number; power?: number; pulse?: number }): Mesh {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...air, uTint: { value: new Color(o.color ?? '#ffb35c').multiplyScalar(o.power ?? 1) }, uSize: { value: o.size ?? 3 }, uPulse: { value: o.pulse ?? 0 } },
    vertexShader: /* glsl */ `uniform float uSize; varying vec2 vUv; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy * uSize * 2.0 * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform vec3 uTint; uniform float uPulse, uTime, uInk; varying vec2 vUv; void main() { float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.4); gl_FragColor = vec4(uTint * a * (1.0 - uPulse * (0.5 + 0.5 * sin(uTime * 2.1))) * (1.0 - uInk), a); }`,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), m);
  mesh.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh.renderOrder = 7;
  mesh.name = 'glow';
  return mesh;
}

/** Vertical shaft of light, fading upwards. */
export function beam(air: AirUniforms, o: { x?: number; y?: number; z?: number; color?: string; height?: number; r?: number; power?: number }): Mesh {
  const g = new BufferGeometry();
  const n = 20;
  const p: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    p.push(Math.sin(a), 0, Math.cos(a), Math.sin(a), 1, Math.cos(a));
    if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { ...air, uTint: { value: new Color(o.color ?? '#ffd88a').multiplyScalar(o.power ?? 1) } },
    vertexShader: /* glsl */ `varying float vY; varying vec3 vN; varying vec3 vV; void main() { vY = position.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uTint; uniform float uInk; varying float vY; varying vec3 vN; varying vec3 vV; void main() { float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.8); gl_FragColor = vec4(uTint * f * pow(max(1.0 - vY, 0.0), 1.6) * (1.0 - uInk), 1.0); }`,
  });
  const mesh = new Mesh(g, m);
  mesh.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh.scale.set(o.r ?? 0.6, o.height ?? 30, o.r ?? 0.6);
  mesh.renderOrder = 7;
  mesh.name = 'beam';
  return mesh;
}

/** Circling birds. Wing beat happens on the GPU. */
export function flock(air: AirUniforms, o: { x?: number; y?: number; z?: number; n?: number; r?: number; size?: number; speed?: number; color?: string }): Mesh {
  const n = o.n ?? 14;
  const g = new InstancedBufferGeometry();
  // two triangles, wings meet in the middle
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0.35, -1, 0, -0.1, 0, 0, -0.25, 0, 0, 0.35, 0, 0, -0.25, 1, 0, -0.1]), 3));
  const r = mulberry(33 + n);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...air, uC: { value: new Vector3(o.x ?? 0, o.y ?? 10, o.z ?? 0) }, uP: { value: new Vector3(o.r ?? 12, o.size ?? 0.5, o.speed ?? 0.25) }, uTint: { value: new Color(o.color ?? '#e8e6e0') } },
    vertexShader: /* glsl */ `
attribute vec4 aSeed; uniform vec3 uC, uP; uniform float uTime; varying vec3 vW; varying float vF;
void main() {
  float t = uTime * uP.z * (0.8 + aSeed.x * 0.4) + floor(aSeed.y * 3.0) * 2.1 + aSeed.y * 0.9;
  float rad = uP.x * (0.6 + 0.5 * aSeed.z + 0.2 * sin(t * 0.7 + aSeed.w * 9.0));
  vec3 c = uC + vec3(cos(t) * rad, (aSeed.w - 0.5) * 4.0 + sin(t * 1.7 + aSeed.x * 7.0) * 0.8, sin(t) * rad * 0.8);
  vec3 f = normalize(vec3(-sin(t), 0.0, cos(t) * 0.8));
  vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), f));
  float flap = sin(uTime * 7.0 * (0.8 + aSeed.x * 0.5) + aSeed.y * 30.0) * 0.55 + 0.12;
  vec3 p = position * uP.y;
  p.y += abs(position.x) * flap * uP.y;
  vec4 w = modelMatrix * vec4(c + s * p.x + vec3(0.0, p.y, 0.0) + f * p.z, 1.0);
  vW = w.xyz; vF = flap;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint; varying vec3 vW; varying float vF;
void main() { vec3 c = uTint * (uSkyColor + uSunColor * (0.4 + 0.3 * vF)); gl_FragColor = vec4(mix(throughAir(c, vW), uInkLine, uInk), 1.0); }`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.name = 'flock';
  return mesh;
}

/** Ribbon of falling or flowing light-catching water, or lava, along points from top to bottom. */
export function fall(air: AirUniforms, path: readonly (readonly [number, number, number])[], o: { w?: number; color?: string; speed?: number; glow?: number; alpha?: number } = {}): Mesh {
  const w = (o.w ?? 0.6) / 2;
  const p: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  let l = 0;
  path.forEach((q, i) => {
    const a = path[Math.max(0, i - 1)]!;
    const b = path[Math.min(path.length - 1, i + 1)]!;
    let dx = b[0] - a[0];
    let dz = b[2] - a[2];
    const d = Math.hypot(dx, dz) || 1;
    dx /= d;
    dz /= d;
    if (i) l += Math.hypot(q[0] - path[i - 1]![0], q[1] - path[i - 1]![1], q[2] - path[i - 1]![2]);
    const k = w * (1 + 0.5 * (i / path.length));
    p.push(q[0] - dz * k, q[1], q[2] + dx * k, q[0] + dz * k, q[1], q[2] - dx * k);
    uv.push(0, l, 1, l);
    if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(ix);
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { ...air, uTint: { value: new Color(o.color ?? '#e6f1f2') }, uSpeed: { value: o.speed ?? 2.2 }, uGlowK: { value: o.glow ?? 0 }, uAlpha: { value: o.alpha ?? 0.9 }, uLen: { value: l } },
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
uniform vec3 uTint; uniform float uSpeed, uGlowK, uAlpha, uLen; varying vec2 vUv; varying vec3 vW;
void main() {
  float n = texture2D(uNoise, vec2(vUv.x * 0.35, vUv.y * 0.045 - uTime * uSpeed * 0.06)).r;
  float n2 = texture2D(uNoise, vec2(vUv.x * 0.9 + 0.4, vUv.y * 0.11 - uTime * uSpeed * 0.14)).r;
  float s = n * 0.6 + n2 * 0.5;
  float e = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
  float a = smoothstep(0.3, 0.62, s) * e * smoothstep(0.0, 0.3, vUv.y) * uAlpha;
  vec3 c = uGlowK > 0.0 ? uTint * uGlowK * (0.5 + s) : uTint * (uSkyColor + uSunColor * 0.6) * (0.7 + s * 0.6);
  gl_FragColor = vec4(throughAir(c, vW), a * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.renderOrder = 3;
  mesh.name = 'fall';
  return mesh;
}

export interface PlanetOptions {
  r?: number;
  /** two to four surface tones, low to high */
  colors: string[];
  /** oceans below this level, 0..1; 0 = none */
  sea?: number;
  seaColor?: string;
  clouds?: number;
  cloudColor?: string;
  /** thin rim of air */
  air?: string;
  /** horizontal bands instead of continents (gas giants) */
  bands?: number;
  /** glowing cracks or city lights on the night side */
  lights?: string;
  lightsAmount?: number;
  scale?: number;
  seed?: number;
  spin?: number;
  ice?: number;
}

/** Small painted planet with day and night side. */
export function planet(air: AirUniforms, o: PlanetOptions): Mesh {
  const c = [0, 1, 2, 3].map((i) => new Color(o.colors[Math.min(o.colors.length - 1, i)]!));
  const m = new ShaderMaterial({
    uniforms: {
      ...air,
      uC: { value: c },
      uSea: { value: new Color(o.seaColor ?? '#17405c') },
      uSeaL: { value: o.sea ?? 0 },
      uCl: { value: o.clouds ?? 0 },
      uClC: { value: new Color(o.cloudColor ?? '#ffffff') },
      uAirC: { value: new Color(o.air ?? '#6fa8c8') },
      uAirOn: { value: o.air ? 1 : 0.25 },
      uBands: { value: o.bands ?? 0 },
      uLi: { value: new Color(o.lights ?? '#000000') },
      uLiA: { value: o.lights ? (o.lightsAmount ?? 0.5) : 0 },
      uScale: { value: o.scale ?? 1 },
      uSeed: { value: o.seed ?? 1 },
      uIce: { value: o.ice ?? 0 },
    },
    vertexShader: /* glsl */ `varying vec3 vL; varying vec3 vN; varying vec3 vW; void main() { vL = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
uniform vec3 uC[4]; uniform vec3 uSea, uClC, uAirC, uLi; uniform float uSeaL, uCl, uAirOn, uBands, uLiA, uScale, uSeed, uIce;
varying vec3 vL; varying vec3 vN; varying vec3 vW;
vec4 tri(vec3 p, float s) {
  vec3 w = pow(abs(vL), vec3(4.0)); w /= w.x + w.y + w.z;
  return texture2D(uNoise, p.yz * s + uSeed) * w.x + texture2D(uNoise, p.zx * s + uSeed * 1.7) * w.y + texture2D(uNoise, p.xy * s + uSeed * 2.3) * w.z;
}
void main() {
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  vec4 a = tri(vL, 0.32 * uScale); vec4 b = tri(vL + (a.rgb - 0.5) * 0.3, 0.9 * uScale); vec4 d = tri(vL, 2.6 * uScale);
  float h = a.r * 0.55 + b.r * 0.32 + d.r * 0.16;
  if (uBands > 0.0) h = 0.5 + 0.42 * sin(vL.y * uBands + (a.r - 0.5) * 5.0 + (b.r - 0.5) * 2.0) + (d.r - 0.5) * 0.12;
  float t = clamp((h - 0.32) / 0.4, 0.0, 1.0) * 3.0;
  vec3 c = mix(uC[0], uC[1], clamp(t, 0.0, 1.0)); c = mix(c, uC[2], clamp(t - 1.0, 0.0, 1.0)); c = mix(c, uC[3], clamp(t - 2.0, 0.0, 1.0));
  float sea = smoothstep(uSeaL + 0.012, uSeaL - 0.012, h) * step(0.001, uSeaL);
  c = mix(c, uSea * (0.8 + 0.4 * smoothstep(uSeaL - 0.12, uSeaL, h)), sea);
  c = mix(c, vec3(0.9, 0.95, 1.0), smoothstep(1.0 - uIce, 1.02 - uIce * 0.8, abs(vL.y) + (b.r - 0.5) * 0.25) * step(0.001, uIce));
  vec3 bump = (b.rgb - 0.5) * 0.5 + (d.rgb - 0.5) * 0.35;
  vec3 nn = normalize(n + (bump - dot(bump, n) * n) * (1.0 - sea * 0.8));
  float day = smoothstep(-0.12, 0.65, dot(nn, uSunDir));
  float cl = smoothstep(0.62 - uCl * 0.3, 0.75 - uCl * 0.2, tri(vL + vec3(uTime * 0.002, 0.0, 0.0), 0.55 * uScale).r * 0.65 + d.r * 0.35) * step(0.001, uCl);
  c = mix(c, uClC, cl * 0.9);
  vec3 col = c * (uSkyColor * 0.3 + uSunColor * day * 0.95);
  vec3 h2 = normalize(v + uSunDir);
  col += uSunColor * sea * (1.0 - cl) * pow(max(dot(n, h2), 0.0), 50.0) * 0.6;
  float li = smoothstep(0.62, 0.74, d.r * 0.5 + b.r * 0.5) * (1.0 - sea) * uLiA;
  col += uLi * li * (0.25 + (1.0 - day)) * 2.2;
  float rim = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.6);
  col += uAirC * rim * (0.15 + day) * uAirOn * 1.4;
  col = mix(col, uInkBase + uInkLine * (pow(rim, 0.6) * 0.5 + (1.0 - smoothstep(0.02, 0.07, abs(fract(h * 14.0) - 0.5))) * 0.35), uInk);
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new Mesh(new SphereGeometry(o.r ?? 5, 56, 36), m);
  mesh.name = 'planet';
  return mesh;
}
