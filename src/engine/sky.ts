import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry } from 'three';
import type { AirState, AirUniforms } from './air';
import { AIR_UNIFORMS } from './glsl';

const FRAG = /* glsl */ `
${AIR_UNIFORMS}
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uAurora;
uniform vec3 uCloud;
uniform float uStars;
uniform float uAuroraOn;
uniform float uClouds;
uniform float uSunSize;
uniform float uWorldMix;
uniform float uVoid;     // 1 = open space, there is no ground
uniform vec3 uAbyss;
varying vec3 vD;

float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }

float starField(vec3 d, float scale, float cut) {
  vec3 p = d * scale;
  vec3 c = floor(p);
  vec3 f = fract(p) - 0.5;
  float r = h31(c);
  if (r < cut) return 0.0;
  vec3 o = vec3(h31(c + 3.1), h31(c + 7.7), h31(c + 1.9)) * 0.6 - 0.3;
  float tw = 0.75 + 0.25 * sin(uTime * (1.0 + r * 3.0) + r * 60.0);
  return smoothstep(0.13, 0.0, length(f - o)) * tw * (r - cut) / (1.0 - cut);
}

void main() {
  vec3 r = normalize(vD);
  float s = max(dot(r, uSunDir), 0.0);
  if (uVoid > 0.5) {
    float cloud = texture2D(uNoise, r.xy * 0.7 + r.z * 0.43).r * 0.6 + texture2D(uNoise, r.zy * 1.9 + r.x * 0.7).r * 0.4;
    float band = exp(-pow(dot(r, normalize(vec3(0.35, 0.8, 0.45))) * 2.1 + (cloud - 0.5) * 1.1, 2.0));
    vec3 c = mix(uBottom, uTop, smoothstep(-0.9, 0.5, r.y));
    c += uHaze * band * cloud * cloud * 1.3;
    float st = starField(r, 95.0, 0.955) * 1.2 + starField(r, 170.0, 0.965) * 0.7 + starField(r, 300.0, 0.96) * 0.35;
    c += vec3(0.9, 0.93, 1.0) * st * 2.0 * uStars * (0.55 + band);
    c += uSunColor * smoothstep(1.0 - 0.0011 * uSunSize, 1.0 - 0.0006 * uSunSize, s) * 3.0 * step(0.01, uSunSize);
    c += uHazeSun * (pow(s, 6.0) * 0.12 + pow(s, 60.0) * 0.5) * uSunSize;
    gl_FragColor = vec4(mix(uAbyss * 0.35, c, uWorldMix), 1.0);
    return;
  }
  // the camera mostly looks down, so everything interesting is squeezed towards the horizon
  vec3 d = normalize(vec3(r.x, r.y > 0.0 ? r.y * 3.2 : r.y, r.z));
  float y = max(d.y, 0.0);
  vec3 c = mix(uBottom, uTop, pow(smoothstep(0.0, 0.85, y), 0.62));
  c = mix(uHaze, c, smoothstep(-0.02, 0.16, d.y));
  float low = smoothstep(0.5, 0.0, uSunDir.y);
  c += uHazeSun * (pow(s, 5.0) * 0.32 * (0.4 + low) + pow(s, 40.0) * 0.4) * uSunSize;
  c += uSunColor * smoothstep(1.0 - 0.0011 * uSunSize, 1.0 - 0.0006 * uSunSize, s) * 3.0 * step(0.01, uSunSize);
  if (uStars > 0.0) {
    float st = starField(r, 95.0, 0.965) * 1.2 + starField(r, 170.0, 0.975) * 0.6;
    float band = exp(-pow(dot(d, normalize(vec3(0.4, 0.5, 0.75))) * 3.2, 2.0));
    float mw = texture2D(uNoise, d.xz * 1.3 + d.y).r * band;
    c += (vec3(0.86, 0.92, 1.0) * st * 2.2 + vec3(0.28, 0.33, 0.45) * mw * mw * 0.7) * uStars * smoothstep(0.02, 0.3, d.y);
  }
  if (uAuroraOn > 0.0 && d.y > 0.03) {
    vec2 p = d.xz / (d.y + 0.22);
    float acc = 0.0;
    for (int i = 0; i < 7; i++) {
      float k = float(i) * 0.09;
      vec2 q = p * (0.62 + k);
      float w = texture2D(uNoise, q * 0.085 + vec2(uTime * 0.0013, 0.0)).r;
      float r = 1.0 - abs(w - 0.5) * 9.0;
      float fine = texture2D(uNoise, q * vec2(0.9, 0.22) + uTime * 0.004).r;
      acc += max(r, 0.0) * (0.45 + fine * 0.9) * exp(-float(i) * 0.33);
    }
    vec3 a = mix(uAurora, uAurora.brg * 0.8 + 0.05, smoothstep(0.2, 0.85, d.y));
    c += a * acc * 0.55 * uAuroraOn * smoothstep(0.03, 0.18, d.y);
  }
  if (uClouds > 0.0 && d.y > 0.0) {
    vec2 p = d.xz / (d.y + 0.16);
    float n1 = texture2D(uNoise, p * 0.055 + uTime * vec2(0.0009, 0.0004)).r;
    float n2 = texture2D(uNoise, p * 0.17 + uTime * vec2(0.0016, 0.0002)).r;
    float n = n1 * 0.7 + n2 * 0.34;
    float cv = smoothstep(0.72 - uClouds * 0.42, 0.92 - uClouds * 0.2, n);
    float lit = smoothstep(0.9, 0.45, n);
    vec3 cc = uCloud * (uSkyColor * 0.9 + uSunColor * 0.3 * lit) + uHazeSun * pow(s, 4.0) * 0.5 * lit;
    c = mix(c, cc, cv * smoothstep(0.0, 0.22, d.y) * 0.9);
  }
  c = mix(uAbyss * 0.35, c, uWorldMix);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Sky {
  readonly mesh: Mesh<SphereGeometry, ShaderMaterial>;
  constructor(air: AirUniforms) {
    const mat = new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; gl_Position.z = gl_Position.w * 0.99999; }`,
      fragmentShader: FRAG,
      uniforms: {
        ...air,
        uTop: { value: new Color() },
        uBottom: { value: new Color() },
        uAurora: { value: new Color() },
        uCloud: { value: new Color() },
        uStars: { value: 0 },
        uAuroraOn: { value: 0 },
        uClouds: { value: 0 },
        uSunSize: { value: 1 },
        uWorldMix: { value: 0 },
        uVoid: { value: 0 },
        uAbyss: { value: new Color('#070b0d') },
      },
    });
    this.mesh = new Mesh(new SphereGeometry(10, 48, 24), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.mesh.name = 'sky';
  }
  apply(a: AirState): void {
    const u = this.mesh.material.uniforms;
    (u.uTop!.value as Color).copy(a.domeTop);
    (u.uBottom!.value as Color).copy(a.domeBottom);
    (u.uAurora!.value as Color).copy(a.aurora);
    (u.uCloud!.value as Color).copy(a.cloud);
    u.uStars!.value = a.stars;
    u.uAuroraOn!.value = a.auroraOn;
    u.uClouds!.value = a.clouds;
    u.uSunSize!.value = a.sunSize;
  }
}
