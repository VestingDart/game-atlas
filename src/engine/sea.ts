import { ClampToEdgeWrapping, Color, DataTexture, DataUtils, HalfFloatType, LinearFilter, Mesh, PlaneGeometry, RedFormat, RGFormat, ShaderMaterial, Vector2, Vector4 } from 'three';
import type { AirUniforms } from './air';
import { AIR_UNIFORMS, LIGHT, SHADOW_PARS } from './glsl';
import type { Grid } from './terrain';

/** What surrounds a world once you are inside it. */
export type Surround = 'sea' | 'chart' | 'sand' | 'snow' | 'clouds' | 'void';
const KIND: Record<Surround, number> = { chart: 0, sea: 1, sand: 2, snow: 3, clouds: 4, void: 5 };

const FRAG = /* glsl */ `
${AIR_UNIFORMS}
${SHADOW_PARS}
${LIGHT}
uniform sampler2D uBathy;
uniform vec4 uBathyRect;   // centre x, z, width, depth
uniform sampler2D uDepth;
uniform vec4 uDepthRect;   // centre x, z, size, on
uniform vec3 uWater;
uniform vec3 uWaterDeep;
uniform vec3 uFoam;
uniform vec3 uDomeTop;
uniform vec3 uDomeBottom;
uniform vec3 uLine;
uniform vec3 uGrid;
uniform vec3 uAbyss;
uniform vec3 uShoal;
uniform vec2 uCentre;
uniform vec4 uSheet;       // printed area: x0, z0, x1, z1
uniform float uWorldMix;
uniform float uReach;
uniform float uKind;
uniform float uDraw;
uniform vec2 uFrom;
uniform vec4 uLight0;      // hover: x, z, radius, strength
varying vec3 vW;

float isoline(float v, float width, float dense) {
  float w = fwidth(v);
  float d = abs(fract(v - 0.5) - 0.5) / max(w, 1e-5);
  // from far away a chart shows fewer lines, not thinner ones
  return (1.0 - smoothstep(width - 0.55, width + 0.55, d)) * (1.0 - smoothstep(dense * 0.4, dense, w));
}

vec3 chart(vec2 p, float dist) {
  vec2 uv = (p - uBathyRect.xy) / uBathyRect.zw + 0.5;
  float d = 200.0;
  float k = 0.8;
  if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) {
    vec4 b = texture2D(uBathy, uv);
    d = b.r;
    k = b.g;
  }
  float swell = texture2D(uNoise, p * 0.0042 + uTime * 0.0011).r - 0.5;
  float fine = texture2D(uNoise, p * 0.019 - uTime * 0.0017).r - 0.5;
  float dd = max(0.0, d + (swell * 15.0 + fine * 1.5) * smoothstep(0.0, 18.0, d));
  // spacing grows with depth, as on a printed chart
  float v = pow(dd, 0.62) * 0.92 * min(k, 1.5) - uTime * 0.012;
  float fade = exp(-dd * 0.055);
  float l = isoline(v, 0.62, 0.34) * (0.035 + 0.3 * fade);
  float bold = isoline(v * 0.2, 0.95, 0.75) * (0.065 + 0.16 * fade);
  // the hours: one bright ring after the other, none round a world never entered, seven beyond 400 hours
  float rings = 7.0 * pow(clamp((k - 0.9) / 1.5, 0.0, 1.0), 2.0);
  float q = pow(dd, 0.8) * 0.36;
  float ring = isoline(q - uTime * 0.008, 1.0, 0.8) * smoothstep(rings + 0.9, rings + 0.1, q) * mix(1.05, 0.5, clamp(q / max(rings, 1.0), 0.0, 1.0));
  bold = max(bold, ring);
  // nothing is printed beyond the neatline
  vec2 in0 = step(uSheet.xy, p) * step(p, uSheet.zw);
  float sheet = in0.x * in0.y;
  l *= sheet;
  bold *= sheet;
  vec3 c = mix(uAbyss * mix(0.55, 1.0, sheet), uShoal, exp(-dd * 0.075) * 0.9);
  c += uShoal * 0.35 * fine * exp(-dd * 0.03);
  float out0 = distance(p, uFrom);
  float front = clamp(uDraw * 0.16, 3.0, 90.0);
  float reveal = smoothstep(uDraw - front * 0.7, uDraw - front * 2.2, out0);
  float edge = smoothstep(uDraw, uDraw - front * 0.2, out0) * smoothstep(uDraw - front, uDraw - front * 0.22, out0);
  c += uLine * (l + bold) * 0.62 * reveal + uLine * edge * (l + 0.2) * 1.2;
  vec2 g = (p - uSheet.xy) / 100.0;
  vec2 gw = fwidth(g);
  vec2 gd = abs(fract(g - 0.5) - 0.5) / gw;
  float gl = max(1.0 - smoothstep(0.2, 1.1, gd.x), 1.0 - smoothstep(0.2, 1.1, gd.y));
  c += uGrid * gl * 0.5 * sheet * smoothstep(3.0, 12.0, dd) * reveal;
  float hv = smoothstep(uLight0.z, 0.0, distance(p, uLight0.xy)) * uLight0.w;
  c += uLine * hv * (0.035 + l * 0.5);
  return c;
}

vec3 water(vec3 wp, vec3 v, float dist) {
  vec2 p = wp.xz;
  vec2 uv = (p - uDepthRect.xy) / uDepthRect.z + 0.5;
  float h = -7.0;
  if (uDepthRect.w > 0.5 && uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) {
    float e = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
    h = mix(-7.0, texture2D(uDepth, uv).r, smoothstep(0.0, 0.05, e));
  }
  float depth = max(0.0, -h);
  float calm = smoothstep(240.0, 50.0, dist);
  vec4 t0 = texture2D(uNoise, p * 0.0071 + uTime * vec2(0.0013, -0.0008));
  vec4 t1 = texture2D(uNoise, p * 0.021 + uTime * vec2(0.0042, 0.0025));
  vec4 t2 = texture2D(uNoise, p * 0.067 - uTime * vec2(0.0061, 0.0083));
  vec4 t3 = texture2D(uNoise, p * 0.21 + uTime * vec2(0.013, -0.011));
  vec2 g = (t1.gb - 0.5) * 0.3 + (t2.gb - 0.5) * 0.3 + (t3.gb - 0.5) * 0.26 * calm;
  g *= mix(0.55, 1.0, smoothstep(0.0, 2.5, depth));
  vec3 n = normalize(vec3(g.x, 1.0, g.y));
  float fr = 0.025 + 0.975 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 5.0);
  vec3 r = reflect(-v, n);
  r.y = abs(r.y);
  vec3 sky = mix(uDomeBottom, uDomeTop, smoothstep(0.0, 0.7, r.y));
  float rs = max(dot(r, uSunDir), 0.0);
  vec3 glint = uSunColor * (pow(rs, 520.0) * 7.0 + pow(rs, 36.0) * 0.22);
  float sh = sunShadow(wp, vec3(0.0, 1.0, 0.0));
  // colour: bright sandbanks, then a quick drop into the deep, patchy like real sea floor
  float bank = exp(-max(0.0, depth + (t1.r - 0.5) * 1.6 * smoothstep(0.1, 1.2, depth)) * 0.72);
  vec3 lit = uSkyColor * 0.7 + uSunColor * (0.14 + 0.4 * max(uSunDir.y, 0.0)) * mix(0.55, 1.0, sh);
  vec3 body = mix(uWaterDeep * (0.8 + 0.5 * t0.r), uWater, bank);
  body = mix(body, uWater * 1.5 + 0.05, smoothstep(0.55, 0.95, bank) * 0.55) * lit;
  body += uWater * uSunColor * max(0.0, g.x + g.y) * 0.3 * sh;
  vec3 c = mix(body, sky, clamp(fr, 0.0, 1.0) * 0.82) + glint * sh;
  // surf: a few thin lines rolling towards the beach
  float brk = t2.r * 0.6 + t3.r * 0.4;
  float roll = fract(depth * 2.3 + uTime * 0.09 + t1.r * 1.4);
  float line = smoothstep(0.0, 0.1, roll) * smoothstep(0.34, 0.1, roll);
  float f = line * smoothstep(0.95, 0.2, depth) * smoothstep(0.4, 0.62, brk) * 0.8;
  f = max(f, smoothstep(0.2, 0.07, depth + (brk - 0.5) * 0.22) * 0.75);
  vec3 foam = uFoam * (uSkyColor * 0.75 + uSunColor * 0.5 * sh);
  return mix(c, foam, clamp(f, 0.0, 0.85));
}

vec3 dust(vec3 wp, vec3 v, float dist, float snow) {
  vec2 p = wp.xz;
  vec2 big = texture2D(uNoise, p * 0.0035).gb - 0.5;
  float n0 = texture2D(uNoise, p * 0.0035).r;
  float rip = sin((p.x * 0.8 + p.y * 0.55 + n0 * 46.0) * mix(0.55, 0.22, snow));
  vec2 g = big * 0.9 + vec2(0.8, 0.55) * cos((p.x * 0.8 + p.y * 0.55 + n0 * 46.0) * mix(0.55, 0.22, snow)) * 0.17;
  g += (texture2D(uNoise, p * 0.045).gb - 0.5) * 0.4;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 a = mix(uWaterDeep, uWater, clamp(0.55 + (n0 - 0.5) * 1.1 + rip * 0.12, 0.0, 1.0));
  // drifting veils close to the ground
  float veil = smoothstep(0.5, 0.75, texture2D(uNoise, p * 0.012 + uTime * vec2(0.012, 0.007)).r + texture2D(uNoise, p * 0.04 + uTime * vec2(0.03, 0.017)).r - 0.42);
  vec3 c = lightUp(a, n, 1.0, sunShadow(wp, n), 0.0);
  return mix(c, uHaze, veil * 0.28);
}

/** Top of the bank, 0 to 1. Asked many times per pixel, so only three octaves. */
float billow(vec2 p) {
  float a = texture2D(uNoise, p * 0.0031 + uTime * vec2(0.0009, 0.0003)).r;
  float b = texture2D(uNoise, p * 0.0102 + uTime * vec2(0.0016, 0.0009) + 0.3).r;
  float c = texture2D(uNoise, p * 0.029 - uTime * vec2(0.0011, 0.0017) + 0.6).r;
  return clamp(a * 0.62 + (1.0 - abs(b * 2.0 - 1.0) * 1.35) * 0.28 + (1.0 - abs(c * 2.0 - 1.0) * 1.2) * 0.13 - 0.06, 0.0, 1.0);
}

vec3 cloudSea(vec3 wp, vec3 v, float dist) {
  // the bank is thick: the view walks into it and is slowed down bit by bit, close by more softly than from afar
  float thick = 12.0 * smoothstep(620.0, 160.0, dist);
  float firm = mix(3.5, 8.5, smoothstep(24.0, 90.0, dist));
  vec2 slide = -v.xz / max(v.y, 0.2) * thick;
  float grain = 0.2 + 0.6 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 p = wp.xz;
  float clear = 1.0;
  float t = 0.0;
  float h = 0.0;
  for (int i = 0; i < STEPS; i++) {
    float at = (float(i) + grain) / float(STEPS);
    float top = billow(p + slide * at);
    float a = clamp((at + top - 1.0) * firm, 0.0, 1.0) * clear;
    t += a * at;
    h += a * top;
    clear -= a;
    if (clear < 0.02) break;
  }
  p += slide * (t + clear);
  // billows seen from the sun: brighter on its side, darker behind the next one
  vec2 s = normalize(uSunDir.xz + 1e-4);
  float near = h - billow(p + s * 2.2);
  float wide = h - billow(p + s * 11.0);
  float wisp = texture2D(uNoise, p * 0.081 + uTime * 0.0027).r * 0.65 + texture2D(uNoise, p * 0.23 - uTime * 0.004).r * 0.35 - 0.5;
  float lit = smoothstep(0.0, 1.0, 0.5 + near * 2.4 + wide * 1.5 + wisp * 0.3);
  float top = smoothstep(0.3, 0.66, h + wisp * 0.1);
  vec3 alb = mix(uWaterDeep, uWater, clamp(top * 0.8 + 0.3 * lit, 0.0, 1.0));
  vec3 c = alb * (uSkyColor * (0.42 + 0.45 * top) + uSunColor * lit * (0.22 + 0.32 * max(uSunDir.y, 0.0)));
  // thin edges glow against the light
  float against = pow(max(dot(-v, uSunDir), 0.0), 5.0);
  return c + uSunColor * uWater * against * (0.12 + 0.3 * (1.0 - top)) * lit;
}

void main() {
  vec3 dv = cameraPosition - vW;
  float dist = length(dv);
  vec3 v = dv / dist;
  float r = length(vW.xz - uCentre);
  float m = uWorldMix <= 0.0 ? 0.0 : uWorldMix >= 1.0 ? 1.0 : smoothstep(uReach, uReach * 0.72, r + (texture2D(uNoise, vW.xz * 0.02).r - 0.5) * 30.0);
  // open space has no floor: the chart dissolves and leaves the stars
  if (uKind > 4.5 && m > 0.004 && m >= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  vec3 c = vec3(0.0);
  if (m < 1.0 || uKind < 0.5) {
    c = chart(vW.xz, dist);
    float far = smoothstep(900.0, 3200.0, dist);
    c = mix(c, uAbyss * 0.35, far);
  }
  if (m > 0.0 && uKind > 0.5 && uKind < 4.5) {
    vec3 w;
    if (uKind < 1.5) w = water(vW, v, dist);
    else if (uKind < 2.5) w = dust(vW, v, dist, 0.0);
    else if (uKind < 3.5) w = dust(vW, v, dist, 1.0);
    else w = cloudSea(vW, v, dist);
    w = throughAir(w, vW);
    float rim = (m > 0.0 && m < 1.0) ? smoothstep(0.0, 0.35, m) * smoothstep(1.0, 0.65, m) : 0.0;
    c = mix(c, w, m) + uLine * rim * 0.55;
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export class Sea {
  readonly mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  private blank: DataTexture;
  private depth: DataTexture | null = null;

  /** steps: how finely the view feels its way into a bank of clouds */
  constructor(air: AirUniforms, steps = 14) {
    this.blank = half(new Float32Array([200, 0.8]), 1, 1, 2);
    const mat = new ShaderMaterial({
      vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: FRAG,
      defines: { STEPS: steps },
      uniforms: {
        ...air,
        uBathy: { value: this.blank },
        uBathyRect: { value: new Vector4(0, 0, 1, 1) },
        uDepth: { value: this.blank },
        uDepthRect: { value: new Vector4(0, 0, 100, 0) },
        uFoam: { value: new Color('#e8efec') },
        uDomeTop: { value: new Color() },
        uDomeBottom: { value: new Color() },
        uLine: { value: new Color('#f2600c') },
        uGrid: { value: new Color('#20333b') },
        uAbyss: { value: new Color('#070b0d') },
        uShoal: { value: new Color('#17323b') },
        uCentre: { value: { x: 0, y: 0 } },
        uSheet: { value: new Vector4(-1e4, -1e4, 1e4, 1e4) },
        uWorldMix: { value: 0 },
        uReach: { value: 0 },
        uKind: { value: 1 },
        uDraw: { value: 4000 },
        uFrom: { value: new Vector2() },
        uLight0: { value: new Vector4(0, 0, 90, 0) },
      },
    });
    const g = new PlaneGeometry(6000, 6000, 1, 1);
    g.rotateX(-Math.PI / 2);
    this.mesh = new Mesh(g, mat);
    this.mesh.name = 'sea';
    this.mesh.frustumCulled = false;
  }

  /** Distance to the nearest coast and steepness of the sea floor, interleaved, for the depth lines of the chart. */
  setBathymetry(d: Float32Array, w: number, h: number, rect: Vector4): void {
    const u = this.mesh.material.uniforms;
    const old = u.uBathy!.value as DataTexture;
    u.uBathy!.value = half(d, w, h, 2);
    u.uBathyRect!.value = rect;
    if (old !== this.blank) old.dispose();
  }

  get isVoid(): boolean {
    return this.mesh.material.uniforms.uKind!.value === KIND.void;
  }

  /** Sea floor of the world that is currently open, drives surf and shallows. */
  setWorld(kind: Surround, x: number, z: number, grid: Grid | null, s = 1): void {
    const u = this.mesh.material.uniforms;
    u.uKind!.value = KIND[kind];
    u.uCentre!.value = { x, y: z };
    this.depth?.dispose();
    this.depth = null;
    if (grid && (kind === 'sea' || kind === 'chart')) {
      // where a cut block ends, the sea is deep right away
      const h = grid.cut ? grid.h.map((v, i) => (grid.s[i]! > 0 ? v : -7)) : grid.h;
      this.depth = half(h, grid.g, grid.g);
      u.uDepth!.value = this.depth;
      (u.uDepthRect!.value as Vector4).set(x, z, 100 * s, 1);
    } else (u.uDepthRect!.value as Vector4).set(x, z, 100 * s, 0);
  }
}

function half(src: Float32Array, w: number, h: number, channels: 1 | 2 = 1): DataTexture {
  const d = new Uint16Array(w * h * channels);
  for (let i = 0; i < d.length; i++) d[i] = DataUtils.toHalfFloat(src[i]!);
  const t = new DataTexture(d, w, h, channels === 2 ? RGFormat : RedFormat, HalfFloatType);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
