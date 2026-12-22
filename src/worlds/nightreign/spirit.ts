/** Things made of light: the ghost of a tree above the castle and the spectral eagles. */
import { AdditiveBlending, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import type { Kit } from '../../engine/kit';
import { AIR_UNIFORMS } from '../../engine/glsl';
import { mulberry } from '../../engine/noise';
import type { WorldCtx } from '../../engine/world';

type P3 = [number, number, number];

/** Additive, brightest at the silhouette, fading towards the foot. */
function ghost(c: WorldCtx, kit: Kit, color: string, power: number, foot: number, top: number): Mesh {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { ...c.air, uTint: { value: new Color(color).multiplyScalar(power) }, uFoot: { value: foot }, uTop: { value: top } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vY = position.y; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
${AIR_UNIFORMS}
uniform vec3 uTint; uniform float uFoot, uTop; varying vec3 vN; varying vec3 vW; varying float vY;
void main() {
  float rim = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW)));
  float rise = smoothstep(uFoot, mix(uFoot, uTop, 0.4), vY);
  float run = 0.75 + 0.25 * sin(vY * 2.1 - uTime * 1.6 + vW.x * 0.7);
  gl_FragColor = vec4(uTint * (0.3 + rim * rim * 1.4) * rise * run * (1.0 - uInk), 1.0);
}`,
  });
  const mesh = new Mesh(kit.build(), m);
  mesh.renderOrder = 8;
  mesh.name = 'ghost';
  return mesh;
}

/** Drifting motes of light that make up the foliage. */
function motes(c: WorldCtx, at: P3[], spread: number, n: number, size: number, color: string): Mesh {
  const p = new PlaneGeometry(1, 1);
  const g = new InstancedBufferGeometry();
  g.index = p.index;
  g.setAttribute('position', p.getAttribute('position'));
  g.setAttribute('uv', p.getAttribute('uv'));
  const r = mulberry(404);
  const pos = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = at[i % at.length]!;
    let x = 0;
    let y = 0;
    let z = 0;
    do {
      x = r() * 2 - 1;
      y = r() * 2 - 1;
      z = r() * 2 - 1;
    } while (x * x + y * y + z * z > 1);
    pos.set([a[0] + x * spread, a[1] + y * spread * 0.55, a[2] + z * spread, r()], i * 4);
  }
  g.setAttribute('aP', new InstancedBufferAttribute(pos, 4));
  g.instanceCount = n;
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...c.air, uTint: { value: new Color(color) }, uSize: { value: size } },
    vertexShader: /* glsl */ `
attribute vec4 aP; uniform float uTime, uSize; varying vec2 vUv; varying float vA;
void main() {
  vec3 p = aP.xyz;
  float fall = fract(aP.w * 7.0 + uTime * 0.02);
  float loose = step(0.9, aP.w);
  p.y -= loose * fall * 9.0;
  p.x += sin(uTime * 0.6 + aP.w * 30.0) * 0.18;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * uSize * (0.5 + aP.w) * length(modelMatrix[0].xyz);
  vA = (0.55 + 0.45 * sin(uTime * (0.8 + aP.w) + aP.w * 60.0)) * (1.0 - loose * fall);
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `uniform vec3 uTint; uniform float uInk; varying vec2 vUv; varying float vA; void main() { float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.7); gl_FragColor = vec4(uTint * a * vA * (1.0 - uInk), a); }`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  mesh.name = 'motes';
  return mesh;
}

/** A weeping tree of light: braided trunk, arching boughs that hang down at the ends. */
export function ghostTree(c: WorldCtx, o: { x: number; y: number; z: number }): void {
  const near = c.near;
  const k = c.kit('#ffffff');
  const r = mulberry(12);
  const H = 17;
  for (let s = 0; s < 3; s++) {
    const p: P3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const a = s * 2.09 + t * 4.2;
      const q = 1.5 * (1 - t) ** 1.5 + 0.25;
      p.push([Math.cos(a) * q, t * H * 0.66, Math.sin(a) * q]);
    }
    k.tube(p, (t) => 0.62 - 0.36 * t, { n: near ? 8 : 4 });
  }
  const tips: P3[] = [];
  const boughs = near ? 26 : 8;
  for (let i = 0; i < boughs; i++) {
    const a = i * 2.4 + r() * 0.5;
    const y0 = H * (0.36 + 0.3 * r());
    const l = 4 + r() * 7.5;
    const up = 2 + r() * 6 * (1 - l / 15);
    const at = (t: number, bend = 0): P3 => [Math.cos(a + bend * t) * l * t, y0 + up * Math.sin(Math.PI * 0.82 * t) * 1.15, Math.sin(a + bend * t) * l * t];
    const bend = (r() - 0.5) * 0.9;
    const path: P3[] = [];
    for (let j = 0; j <= 7; j++) path.push(at(j / 7, bend));
    k.tube(path, (t) => 0.28 * (1 - t) + 0.03, { n: near ? 6 : 3 });
    tips.push(at(0.62, bend), at(1, bend));
    if (near)
      for (let q = 0; q < 3; q++) {
        const from = at(0.4 + q * 0.2, bend);
        const b = a + (q - 1) * 0.9 + r() * 0.4;
        const e: P3 = [from[0] + Math.cos(b) * 2.2, from[1] + 0.4 - r() * 2.4, from[2] + Math.sin(b) * 2.2];
        k.tube([from, [(from[0] + e[0]) / 2, from[1] + 0.9, (from[2] + e[2]) / 2], e], (t) => 0.09 * (1 - t) + 0.015, { n: 4 });
        tips.push(e);
      }
  }
  tips.push([0, H * 0.86, 0], [1.5, H * 0.8, -1], [-1.6, H * 0.78, 1]);
  const wood = ghost(c, k, '#ffcf78', 0.34, 0, H);
  wood.position.set(o.x, o.y, o.z);
  c.put(wood);
  const leaves = motes(c, tips, 3, near ? 7000 : 300, near ? 0.44 : 1, '#6a5030');
  leaves.position.set(o.x, o.y, o.z);
  c.put(leaves);
  c.glow({ x: o.x, y: o.y + H * 0.7, z: o.z, color: '#ffc466', size: 10, power: 0.13, pulse: 0.15 });
}

/** A spectral eagle that circles with slow wing beats. */
export function eagle(c: WorldCtx, o: { s: number; r: number; y: number; speed: number; phase: number }): void {
  const bird = new Group();
  const body = c.kit('#ffffff');
  body.tube([[0, 0, -0.9], [0, 0.05, -0.2], [0, 0.08, 0.45], [0, 0.18, 0.8]], (t) => 0.06 + Math.sin(t * 3) * 0.2, { n: 8 });
  body.ball(0.15, { z: 0.85, y: 0.06, n: 8 }).spire(0.07, 0.3, 4, { z: 0.95, y: 0.2, rx: 100 });
  for (let i = -2; i <= 2; i++) body.tris([[i * 0.05, 0, -0.8], [i * 0.3 + 0.11, -0.02, -1.75], [i * 0.3 - 0.11, -0.02, -1.75]], { ao: 0 });
  bird.add(ghost(c, body, '#7fc8ff', 0.75, -3, -1));
  const wings = [1, -1].map((side) => {
    const w = c.kit('#ffffff');
    // coverts, then long separate primaries like fingers
    w.tris([[0, 0, 0.45], [side * 1.5, 0.05, 0.35], [side * 1.4, 0, -0.5], [0, 0, 0.45], [side * 1.4, 0, -0.5], [0, 0, -0.45]], { ao: 0 });
    for (let i = 0; i < 7; i++) {
      const f = i / 6;
      const bx = side * (1.35 + 0.1 * (1 - f));
      const bz = 0.35 - f * 0.85;
      const tx = side * (3 - f * 1.1);
      const tz = 0.25 - f * 1.55;
      w.tris([[bx, 0.02, bz + 0.09], [tx, 0.1 - f * 0.08, tz], [bx, 0.02, bz - 0.09]], { ao: 0 });
    }
    w.tube([[0, 0.02, 0.45], [side * 1, 0.12, 0.52], [side * 1.7, 0.08, 0.34]], 0.07, { n: 5 });
    const m = ghost(c, w, '#7fc8ff', 0.6, -3, -1);
    bird.add(m);
    return m;
  });
  bird.scale.setScalar(o.s);
  c.put(bird);
  const move = (t: number) => {
    const a = t * o.speed + o.phase;
    bird.position.set(Math.cos(a) * o.r, o.y + Math.sin(a * 2.3) * 1.2, Math.sin(a) * o.r * 0.82);
    bird.rotation.set(0, Math.atan2(-Math.sin(a), Math.cos(a) * 0.82), 0);
    bird.rotation.order = 'YXZ';
    bird.rotation.z = 0.22;
    const flap = Math.sin(t * 1.7 + o.phase * 3) * 0.42 + 0.08;
    wings[0]!.rotation.z = flap;
    wings[1]!.rotation.z = -flap;
  };
  move(3);
  c.tick(move);
}

