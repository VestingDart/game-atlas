import { Color, DoubleSide, FrontSide, ShaderMaterial, type Side, type Texture } from 'three';
import type { AirUniforms } from './air';
import { AIR_UNIFORMS, INK, LIGHT, SHADOW_PARS } from './glsl';

const TERRAIN_VERT = /* glsl */ `
varying vec3 vW;
varying vec2 vUv2;
varying float vH;
varying vec3 vN;
void main() {
  vUv2 = position.xz / 100.0 + 0.5;
  vH = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const TERRAIN_FRAG = /* glsl */ `
${AIR_UNIFORMS}
${SHADOW_PARS}
${LIGHT}
${INK}
uniform sampler2D uColor;
uniform sampler2D uRelief;
uniform vec3 uLake;
uniform vec3 uLakeDeep;
uniform float uDetail;
uniform float uGlow;
uniform vec3 uGlowTint;
varying vec3 vW;
varying vec2 vUv2;
varying float vH;
varying vec3 vN;

float tile(vec2 uv, vec2 o) { return texture2D(uRelief, clamp(uv, 0.0015, 0.9985) * 0.5 + o * 0.5).r; }

void main() {
  vec4 tex = texture2D(uColor, vUv2);
  float glow = (1.0 - tex.a) * uGlow;
  vec3 alb = tex.rgb;
  vec3 v = normalize(cameraPosition - vW);
  float dist = distance(cameraPosition, vW);
#ifdef FAR
  vec3 n = normalize(vN);
  float ao = 1.0;
  float water = 0.0;
#else
  vec2 nn = vec2(tile(vUv2, vec2(0.0)), tile(vUv2, vec2(1.0, 0.0))) * 2.0 - 1.0;
  vec3 n = normalize(vec3(nn.x, sqrt(max(0.02, 1.0 - dot(nn, nn))), nn.y));
  float ao = tile(vUv2, vec2(0.0, 1.0));
  ao = mix(ao * ao, ao, 0.7);
  float water = smoothstep(0.35, 0.65, tile(vUv2, vec2(1.0, 1.0)));
  // close-up detail so that the ground does not turn to mush
  float near = smoothstep(120.0, 24.0, dist) * uDetail;
  if (near > 0.01) {
    float steep = smoothstep(0.12, 0.5, 1.0 - n.y);
    // on cliffs the pattern hangs down the wall, elsewhere it lies on the ground
    vec2 side = abs(n.x) > abs(n.z) ? vec2(vUv2.y, vH * 0.0085) : vec2(vUv2.x, vH * 0.0085);
    vec4 d1 = mix(texture2D(uNoise, vUv2 * 23.0), texture2D(uNoise, side * vec2(31.0, 23.0)), steep);
    vec4 d2 = mix(texture2D(uNoise, vUv2 * 67.0 + 0.3), texture2D(uNoise, side * vec2(97.0, 61.0) + 0.3), steep);
    vec4 d3 = texture2D(uNoise, vUv2 * 173.0 + 0.6);
    vec2 g = (d1.gb - 0.5) * 0.5 + (d2.gb - 0.5) * 0.85 + (d3.gb - 0.5) * 0.5;
    n = normalize(n + vec3(g.x, 0.0, g.y) * near * (0.5 + steep * 1.1) * (1.0 - water));
    float t = (d1.r - 0.5) * 0.5 + (d2.r - 0.5) * 0.8 + (d3.r - 0.5) * 0.45;
    alb *= 1.0 + t * near * (1.0 - water);
    alb = mix(alb, alb * alb * 1.6 + alb * 0.3, clamp(-t * 0.9, 0.0, 0.5) * near);
  }
#endif
  float sh = sunShadow(vW, normalize(vN));
  vec3 col = lightUp(alb, n, ao, sh, 0.0);
#ifndef FAR
  if (water > 0.01) {
    vec2 w1 = texture2D(uNoise, vW.xz * 0.16 + uTime * vec2(0.012, 0.007)).gb - 0.5;
    vec2 w2 = texture2D(uNoise, vW.xz * 0.43 - uTime * vec2(0.009, 0.016)).gb - 0.5;
    vec3 wn = normalize(vec3((w1.x + w2.x) * 0.3, 1.0, (w1.y + w2.y) * 0.3));
    float fr = 0.05 + 0.95 * pow(clamp(1.0 - dot(wn, v), 0.0, 1.0), 4.0);
    vec3 r = reflect(-v, wn);
    float spec = pow(max(dot(r, uSunDir), 0.0), 180.0) * 5.0 + pow(max(dot(r, uSunDir), 0.0), 24.0) * 0.25;
    vec3 body = mix(uLakeDeep, uLake, 0.42 + w1.x * 0.8) * (uSkyColor * 0.9 + uSunColor * 0.35 * max(uSunDir.y, 0.1) * sh);
    vec3 wc = mix(body, mix(uHaze, uSkyColor, 0.55), fr * 0.75) + uSunColor * spec * sh;
    col = mix(col, wc, water);
  }
#endif
  col += tex.rgb * tex.rgb * glow * uGlowTint * 3.2;
  col = throughAir(col, vW);
  if (uInk > 0.001) col = mix(col, inkRelief(vH, n), uInk);
  gl_FragColor = vec4(col, 1.0);
}`;

export function terrainMaterial(air: AirUniforms, color: Texture, relief: Texture | null): ShaderMaterial {
  const m = new ShaderMaterial({
    vertexShader: TERRAIN_VERT,
    fragmentShader: TERRAIN_FRAG,
    uniforms: {
      ...air,
      uColor: { value: color },
      uRelief: { value: relief },
      uDetail: { value: 1 },
      uGlow: { value: 1 },
      uGlowTint: { value: new Color(1, 1, 1) },
    },
    defines: relief ? {} : { FAR: '' },
  });
  return m;
}

/** Vertical faces of a cut block: layers of rock like in a geological section. */
const WALL_FRAG = /* glsl */ `
${AIR_UNIFORMS}
${SHADOW_PARS}
${LIGHT}
uniform vec3 uStrata[4];
uniform vec3 uRim;
varying vec3 vW;
varying vec3 vL;
varying vec3 vN;
varying float vD;
void main() {
  vec3 n = normalize(vN);
  // coordinates that run on without a seam from one wall piece to the next
  float along = vL.x * 0.83 + vL.z * 0.71 + (vL.x - vL.z) * 0.13;
  float w = texture2D(uNoise, vec2(along * 0.0065, vL.y * 0.013)).r;
  float w2 = texture2D(uNoise, vec2(along * 0.031, vL.y * 0.083 + 0.3)).r;
  float w3 = texture2D(uNoise, vec2(along * 0.13, vL.y * 0.21 + 0.6)).r;
  float y = vL.y + (w - 0.5) * 6.5 + sin(along * 0.05) * 0.9 + (w3 - 0.5) * 0.5;
  float k = y * 0.62;
  float band = floor(k);
  float f = fract(k);
  float id = fract(sin(band * 91.7) * 4375.5);
  vec3 a = mix(uStrata[0], uStrata[1], step(0.3, id));
  a = mix(a, uStrata[2], step(0.62, id));
  a = mix(a, uStrata[3], step(0.86, id));
  float seam = smoothstep(0.0, 0.07, f) * smoothstep(1.0, 0.9, f);
  float fine = sin(y * 9.0 + w2 * 5.0) * 0.5 + 0.5;
  a *= mix(0.58, 1.0, seam) * (0.86 + 0.2 * fine) * (0.62 + 0.76 * w2) * (0.8 + 0.4 * w3);
  vec2 g = texture2D(uNoise, vec2(along * 0.07, vL.y * 0.16)).gb - 0.5;
  n = normalize(n + vec3(-n.z, 0.0, n.x) * g.x * 0.9 + vec3(0.0, g.y * 0.9, 0.0));
  // the topsoil is a dark lip
  a = mix(a, uRim, smoothstep(0.75, 0.25, vD));
  float deep = exp(-max(vD, 0.0) * 0.085);
  vec3 col = lightUp(a, n, 0.35 + 0.65 * deep, sunShadow(vW, n), 0.0) * (0.25 + 0.75 * deep);
  col = throughAir(col, vW);
  col = mix(col, uInkBase * (0.6 + 0.4 * deep) + uInkLine * smoothstep(0.09, 0.03, abs(vD)) , uInk);
  gl_FragColor = vec4(col, 1.0);
}`;

const WALL_VERT = /* glsl */ `
attribute float aDepth;
varying vec3 vW;
varying vec3 vL;
varying vec3 vN;
varying float vD;
void main() {
  vD = aDepth;
  vL = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export function wallMaterial(air: AirUniforms, strata: string[], rim: string): ShaderMaterial {
  const s = [0, 1, 2, 3].map((i) => new Color(strata[i % strata.length]!));
  return new ShaderMaterial({
    vertexShader: WALL_VERT,
    fragmentShader: WALL_FRAG,
    side: DoubleSide,
    uniforms: { ...air, uStrata: { value: s }, uRim: { value: new Color(rim) } },
  });
}

export interface SolidOptions {
  /** how strongly parts marked with `glow` shine */
  glow?: number;
  /** 0..1: glowing parts flicker like fire */
  flicker?: number;
  /** bends the upper parts in the wind, units at 1 unit height */
  sway?: number;
  /** light shining through, for leaves and cloth */
  thin?: number;
  /** glossy highlight for metal, ice, wet stone */
  gloss?: number;
  side?: Side;
  /** < 1 makes it see-through */
  opacity?: number;
  /** light runs through the haze unchanged (for lamps, holograms) */
  noHaze?: boolean;
  /** 0..1 leafy surface: mottled, with frayed edges. For crowns, hedges, moss, fur */
  leaf?: number;
  /** 0..1 brushwork on the surface, default 1. Lower it for clean metal, glass, plastic */
  paint?: number;
}

const SOLID_VERT = /* glsl */ `
attribute vec3 color;
attribute float glow;
uniform float uTime;
uniform float uSway;
varying vec3 vW;
varying vec3 vN;
varying vec3 vC;
varying vec3 vP;
varying vec3 vO;
varying float vG;
varying float vId;
void main() {
  vec3 p = position;
  mat4 m = modelMatrix;
  vC = color;
  vId = 0.0;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  vId = fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.17);
#endif
#ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
#endif
  vec4 w = m * vec4(p, 1.0);
  if (uSway > 0.0) {
    float h = p.y * length(m[1].xyz);
    float a = uTime * 1.3 + w.x * 0.21 + w.z * 0.17;
    w.xz += vec2(sin(a) + 0.5 * sin(a * 2.3 + 1.0), cos(a * 0.8) * 0.5) * uSway * h * h * 0.09;
  }
  vW = w.xyz;
  vP = position * length(m[0].xyz) + vId * 17.0;
  vO = normal;
  vN = normalize(mat3(m) * normal);
  vG = glow;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SOLID_FRAG = /* glsl */ `
${AIR_UNIFORMS}
${SHADOW_PARS}
${LIGHT}
uniform float uGlow;
uniform float uFlicker;
uniform float uThin;
uniform float uGloss;
uniform float uOpacity;
uniform float uNoHaze;
uniform float uLeaf;
uniform float uPaint;
varying vec3 vW;
varying vec3 vN;
varying vec3 vC;
varying vec3 vP;
varying vec3 vO;
varying float vG;
varying float vId;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(cameraPosition - vW);
  vec3 alb = vC;
  if (uLeaf > 0.0) {
    vec3 q = vW * 1.35 + vId * 7.0;
    vec4 a = texture2D(uNoise, q.xy + q.z * 0.61);
    vec4 b = texture2D(uNoise, q.zy * 2.3 + q.x * 0.47 + 0.4);
    float t = a.r * 0.6 + b.r * 0.4;
    if (t + abs(dot(n, v)) * 0.95 < 0.4 + 0.22 * uLeaf) discard;
    vec3 k = vec3(a.g - 0.5, b.g - 0.5, a.b - 0.5);
    n = normalize(n + k * 1.25 * uLeaf);
    alb *= mix(1.0, 0.45 + t * 1.15, uLeaf);
    alb = mix(alb, alb * vec3(1.18, 1.1, 0.72), clamp((t - 0.5) * 1.6, 0.0, 0.6) * uLeaf);
  } else if (uPaint > 0.0) {
    // brushwork: broad blotches, streaks running down the walls, fine grain
    vec3 o = abs(vO);
    bool flatTop = o.y > 0.6;
    vec2 q = flatTop ? vP.xz : (o.x > o.z ? vP.zy : vP.xy);
    vec4 a = texture2D(uNoise, q * 0.23 + 0.1);
    vec4 b = texture2D(uNoise, q * (flatTop ? vec2(1.3) : vec2(1.7, 0.6)) + 0.5);
    vec4 d = texture2D(uNoise, q * 4.1 + 0.7);
    float t = (a.r - 0.5) * 0.7 + (b.r - 0.5) * 0.95 + (d.r - 0.5) * 0.7;
    alb *= max(0.2, 1.0 + t * uPaint * 0.95);
    alb = mix(alb, alb * vec3(1.06, 1.0, 0.9), clamp(t * 1.4, 0.0, 0.7) * uPaint);
    alb = mix(alb, alb * vec3(0.8, 0.88, 1.0), clamp(-t * 1.4, 0.0, 0.7) * uPaint);
    n = normalize(n + (vec3(b.g, d.g, b.b) - 0.5) * 0.42 * uPaint);
  }
  float sh = sunShadow(vW, n);
  vec3 col = lightUp(alb, n, 1.0, sh, uThin);
  if (uGloss > 0.0) {
    vec3 h = normalize(v + uSunDir);
    float fr = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.0);
    col += uSunColor * pow(max(dot(n, h), 0.0), 60.0) * uGloss * sh + mix(uSkyColor, uHaze, 0.5) * fr * uGloss * 0.6;
  }
  float fl = 1.0 - uFlicker * (0.35 + 0.35 * sin(uTime * 9.0 + vId * 40.0 + vW.x) * sin(uTime * 5.3 + vW.z * 1.7));
  col += vC * vG * uGlow * fl * (1.0 - uInk * 0.7);
  vec3 aired = throughAir(col, vW);
  col = mix(aired, col, uNoHaze);
  if (uInk > 0.001) {
    float rim = pow(max(1.0 - abs(dot(n, v)), 0.0), 1.6);
    col = mix(col, uInkBase * (0.7 + 0.8 * max(n.y, 0.0)) + uInkLine * rim * 0.55, uInk);
  }
  gl_FragColor = vec4(col, uOpacity);
}`;

export function solidMaterial(air: AirUniforms, o: SolidOptions = {}): ShaderMaterial {
  const op = o.opacity ?? 1;
  return new ShaderMaterial({
    vertexShader: SOLID_VERT,
    fragmentShader: SOLID_FRAG,
    side: o.side ?? FrontSide,
    transparent: op < 1,
    depthWrite: op >= 1,
    uniforms: {
      ...air,
      uGlow: { value: o.glow ?? 2.2 },
      uFlicker: { value: o.flicker ?? 0 },
      uSway: { value: o.sway ?? 0 },
      uThin: { value: o.thin ?? 0 },
      uGloss: { value: o.gloss ?? 0 },
      uOpacity: { value: op },
      uNoHaze: { value: o.noHaze ? 1 : 0 },
      uLeaf: { value: o.leaf ?? 0 },
      uPaint: { value: o.paint ?? 1 },
    },
  });
}
