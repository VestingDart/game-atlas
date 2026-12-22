/** The night that closes in: a standing wall of rain and blue light with storm heads along its rim. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, NormalBlending, PlaneGeometry, ShaderMaterial } from 'three';
import { AIR_UNIFORMS, LIGHT } from '../../engine/glsl';
import { mulberry } from '../../engine/noise';
import type { WorldCtx } from '../../engine/world';

export const HEIGHT = 21;

/** How much of the wall one sees: the far side is closed, the near side only a veil. */
const FACING = /* glsl */ `
float nearSide(vec3 wp, vec3 centre) {
  vec2 out_ = normalize(wp.xz - centre.xz);
  vec2 eye = normalize(cameraPosition.xz - wp.xz);
  return smoothstep(-0.5, 0.2, dot(out_, eye));
}
`;

function ribbon(c: WorldCtx, r: number, seg: number): BufferGeometry {
  const pos: number[] = [];
  const ang: number[] = [];
  const ground: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const g = Math.max(0, c.h(x, z));
    pos.push(x, -1, z, x, HEIGHT, z);
    ang.push(i / seg, i / seg);
    ground.push(g, g);
    if (i < seg) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aAng', new BufferAttribute(new Float32Array(ang), 1));
  g.setAttribute('aGround', new BufferAttribute(new Float32Array(ground), 1));
  g.setIndex(ix);
  return g;
}

const VERT = /* glsl */ `
attribute float aAng; attribute float aGround;
varying float vA; varying float vG; varying vec3 vW; varying vec3 vC;
void main() {
  vA = aAng; vG = aGround;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vC = modelMatrix[3].xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** `light` adds the glowing rain on top of the dark body. */
function wall(c: WorldCtx, r: number, light: boolean): Mesh {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: light ? AdditiveBlending : NormalBlending,
    uniforms: { ...c.air },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${FACING}
varying float vA; varying float vG; varying vec3 vW; varying vec3 vC;
void main() {
  float t = uTime;
  float y = vW.y - vC.y;
  float up = y - vG;
  // slow billows that turn around the island
  float b1 = texture2D(uNoise, vec2(vA * 5.0 + t * 0.012, y * 0.022 - t * 0.010)).r;
  float b2 = texture2D(uNoise, vec2(vA * 11.0 - t * 0.019, y * 0.05 + t * 0.006) + 0.37).r;
  float billow = b1 * 0.65 + b2 * 0.35;
  // rain, slanting and fast
  float s1 = texture2D(uNoise, vec2(vA * 90.0 + y * 0.045, y * 0.018 + t * 0.55)).a;
  float s2 = texture2D(uNoise, vec2(vA * 47.0 + y * 0.03, y * 0.011 + t * 0.34) + 0.6).r;
  float rain = smoothstep(0.55, 0.95, s1) * smoothstep(0.3, 0.75, s2);
  float front = nearSide(vW, vC);
  float topEdge = 1.0 - smoothstep(0.55, 1.0, y / ${HEIGHT.toFixed(1)} + (billow - 0.5) * 0.9);
  float base = exp(-max(up, 0.0) * 0.75);
  // the burning seam where the night touches the ground
  float seam = exp(-abs(up - 0.35 - (b2 - 0.5) * 1.6) * 2.6);
  // forked light running through the wall
  float zig = texture2D(uNoise, vec2(vA * 23.0, y * 0.09 + floor(t * 2.3) * 0.173)).r;
  float cell = floor(vA * 14.0);
  float when = fract(sin(cell * 91.7 + floor(t * 1.6) * 37.3) * 4375.5);
  float flash = step(0.86, when) * (0.5 + 0.5 * sin(t * 31.0 + cell));
  float fork = smoothstep(0.035, 0.0, abs(fract(vA * 14.0) - 0.5 - (zig - 0.5) * 1.5)) * flash * step(0.0, up);
${
  light
    ? `
  float veil = mix(1.0, 0.2, front);
  vec3 col = vec3(0.20, 0.36, 1.0) * rain * (0.55 + base) * 0.9 * topEdge * veil;
  // standing shafts of cold light that drift along the wall
  float shaft = texture2D(uNoise, vec2(vA * 34.0 + t * 0.014 + (b1 - 0.5) * 0.5, y * 0.004 + 0.21)).r;
  float shaft2 = texture2D(uNoise, vec2(vA * 71.0 - t * 0.022, y * 0.006 + 0.73)).r;
  float columns = smoothstep(0.52, 0.8, shaft) * 0.7 + smoothstep(0.6, 0.85, shaft2) * 0.45;
  col += vec3(0.22, 0.34, 1.0) * columns * topEdge * (0.35 + 0.65 * exp(-max(up, 0.0) * 0.16)) * mix(1.0, 0.07, front);
  // a ragged bright crest halfway up
  float crest = exp(-abs(y - ${(HEIGHT * 0.62).toFixed(2)} - (billow - 0.5) * 11.0) * 0.7);
  col += vec3(0.30, 0.26, 0.90) * crest * 0.45 * mix(1.0, 0.0, front);
  col += vec3(0.30, 0.50, 1.0) * seam * (1.3 + 0.5 * sin(t * 1.3 + vA * 80.0));
  col += vec3(0.42, 0.22, 0.95) * base * smoothstep(0.35, 0.75, billow) * 0.7 * mix(1.0, 0.35, front);
  col += vec3(0.75, 0.85, 1.0) * fork * topEdge * 2.6 * mix(1.0, 0.25, front);
  col += vec3(0.25, 0.35, 0.95) * flash * 0.22 * topEdge * billow * mix(1.0, 0.1, front);
  gl_FragColor = vec4(col * (1.0 - uInk), 1.0);`
    : `
  vec3 deep = vec3(0.018, 0.022, 0.085);
  vec3 mid = vec3(0.10, 0.11, 0.36);
  vec3 pale = vec3(0.34, 0.42, 0.86);
  vec3 col = mix(deep, mid, smoothstep(0.32, 0.6, billow));
  col = mix(col, pale, smoothstep(0.58, 0.78, billow) * 0.8);
  col = mix(col, vec3(0.22, 0.30, 0.86), base * 0.75);
  col += vec3(0.10, 0.14, 0.34) * rain;
  float back = (0.9 + 0.1 * billow) * topEdge;
  float veil = (0.06 + 0.5 * base + 0.22 * rain) * topEdge;
  float a = mix(back, veil, front);
  gl_FragColor = vec4(col, a * (1.0 - uInk * 0.8));`
}
}`,
  });
  const mesh = new Mesh(ribbon(c, r, c.near ? 220 : 72), m);
  mesh.renderOrder = light ? 5 : 4;
  mesh.name = light ? 'storm-light' : 'storm';
  return mesh;
}

/** Heavy storm heads riding the rim of the wall, turning slowly. */
function heads(c: WorldCtx, r: number, n: number): Mesh {
  const p = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.index = p.index;
  g.setAttribute('position', p.getAttribute('position'));
  g.setAttribute('uv', p.getAttribute('uv'));
  const rnd = mulberry(77);
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([(i + rnd() * 0.7) / n, rnd(), rnd(), rnd()], i * 4);
  g.setAttribute('aSeed', new InstancedBufferAttribute(a, 4));
  g.instanceCount = n;
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...c.air, uR: { value: r }, uBig: { value: c.near ? 1 : 1.5 } },
    vertexShader: /* glsl */ `
attribute vec4 aSeed; uniform float uTime, uR, uBig;
varying vec2 vUv; varying float vR; varying float vF; varying float vK;
${FACING}
void main() {
  float a = aSeed.x * 6.2831853 + uTime * 0.018;
  float rad = uR + (aSeed.y - 0.35) * 3.2;
  vec3 p = vec3(cos(a) * rad, ${(HEIGHT * 0.78).toFixed(2)} + aSeed.z * aSeed.z * 5.0, sin(a) * rad);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vF = nearSide(w.xyz, modelMatrix[3].xyz);
  vec4 mv = viewMatrix * w;
  mv.xy += position.xy * (4.0 + aSeed.w * 4.5) * uBig * vec2(1.45, 0.82) * length(modelMatrix[0].xyz);
  vF = max(vF, 1.0 - smoothstep(10.0, 34.0, -mv.z));
  vUv = uv; vR = aSeed.w; vK = aSeed.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
${LIGHT}
varying vec2 vUv; varying float vR; varying float vF; varying float vK;
void main() {
  vec2 q = vUv - 0.5;
  float n = texture2D(uNoise, vUv * 0.36 + vR * 5.0 + uTime * 0.004).r;
  float n2 = texture2D(uNoise, vUv * 0.95 + vR * 9.0 - uTime * 0.006).r;
  float d = length(q) + (n - 0.5) * 0.5 + (n2 - 0.5) * 0.2;
  float a = smoothstep(0.44, 0.1, d) * mix(0.66, 0.03, vF);
  if (a < 0.004) discard;
  float low = clamp(0.5 - q.y * 1.7 + (n - 0.5), 0.0, 1.0);
  vec3 col = mix(vec3(0.028, 0.03, 0.085), vec3(0.16, 0.17, 0.42), clamp(q.y * 1.6 + 0.45 + (n2 - 0.5), 0.0, 1.0));
  col += vec3(0.12, 0.18, 0.6) * low * low * (0.6 + 0.4 * sin(uTime * 0.9 + vR * 40.0));
  gl_FragColor = vec4(col, a * (1.0 - uInk));
}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.name = 'storm-heads';
  return mesh;
}

/** The ring, breathing slowly tighter and wider. */
export function storm(c: WorldCtx, r: number): void {
  const all = [c.put(wall(c, r, false)), c.put(wall(c, r - 0.35, true)), c.put(heads(c, r, c.near ? 190 : 70))];
  c.tick((t) => {
    const s = 1 + 0.018 * Math.sin(t * 0.23);
    for (const m of all) m.scale.set(s, 1, s);
  });
}
