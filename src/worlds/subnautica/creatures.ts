/** Animals and vehicles of the ocean cube, all of them our own miniatures. */
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, ShaderMaterial, Vector3, CatmullRomCurve3 } from 'three';
import type { WorldCtx } from '../../engine/world';

/**
 * The leviathan that circles the wreck: a long pale body with red bands, fins along the tail and four
 * hooked mandibles. The body follows its course piece by piece, so it really snakes.
 */
export function leviathan(ctx: WorldCtx, course: [number, number, number][], o: { s?: number; speed?: number } = {}): void {
  const s = o.s ?? 1;
  const N = 34;
  const gap = 0.42 * s;
  const curve = new CatmullRomCurve3(course.map((p) => new Vector3(...p)), true, 'catmullrom', 0.5);
  const total = curve.getLength();
  const parts: Object3D[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const r = (i === 0 ? 0.74 : 0.72 * (1 - t) ** 0.75 + 0.08) * s;
    const k = ctx.kit('#cfc9be');
    if (i === 0) {
      k.ball(r, { y: -r * 0.8, squash: 0.8, c: '#d8d2c6', ao: 0.2 });
      k.cyl(r * 0.42, r * 0.86, r * 1.3, { rx: 90, z: r * 0.3, c: '#d8d2c6', ao: 0 });
      k.ball(r * 0.4, { z: r * 1.45, y: -r * 0.3, c: '#5a1a18', ao: 0, n: 10 });
      k.box(r * 0.7, r * 0.3, r * 1.5, { y: r * 0.45, z: r * 0.1, c: '#a8372c', ao: 0, top: 0.5 });
      for (const sx of [-1, 1]) {
        k.ball(r * 0.17, { x: sx * r * 0.72, y: -r * 0.02, z: r * 0.75, c: '#ffd24a', glow: 1.4, ao: 0, n: 8 });
        // two hooked mandibles on each side
        for (const sy of [-1, 1])
          k.tube([[sx * r * 0.6, sy * r * 0.35, r * 0.7], [sx * r * 1.7, sy * r * 0.95, r * 1.35], [sx * r * 1.5, sy * r * 0.9, r * 2.6], [sx * r * 0.6, sy * r * 0.35, r * 3.1]], (u) => r * 0.17 * (1 - u * 0.85), { c: '#c4423a', tip: '#f0e0cc', n: 6 });
      }
    } else {
      k.lathe([[0.01, -gap], [r * 0.82, -gap * 0.55], [r, 0], [r * 0.82, gap * 0.55], [0.01, gap]], { rx: 90, n: 12, smooth: true, c: ['#b9ada0', '#b3a496', '#a8958a', '#9c8078'][Math.min(3, Math.floor(t * 4.5))]!, ao: 0 });
      k.box(r * 1.0, r * 0.3, gap * 1.9, { y: -r * 1.0, c: '#e6dccb', ao: 0 });
      k.box(r * 0.9, r * 0.34, gap * 1.9, { y: r * 0.72, c: '#7c231e', ao: 0, top: 0.4 });
      k.spire(r * 0.26, r * 0.75, 4, { y: r * 0.9, rx: -28, c: '#a8372c' });
    }
    if (i === 5 || i === 12 || i === 21)
      for (const sx of [-1, 1]) k.tris([[sx * r * 0.8, 0, gap], [sx * r * 2.9, -r * 0.5, -gap * 1.5], [sx * r * 0.8, -r * 0.1, -gap * 0.6], [sx * r * 0.8, 0, gap], [sx * r * 0.8, -r * 0.1, -gap * 0.6], [sx * r * 2.9, -r * 0.5, -gap * 1.5]], { c: '#a8372c', tip: '#d8877c', ao: 0 });
    if (i === N - 1) k.tris([[0, 0.1, 0.4 * s], [0, 1.0 * s, -1.6 * s], [0, 0, -1.1 * s], [0, 0.1, 0.4 * s], [0, 0, -1.1 * s], [0, 1.0 * s, -1.6 * s], [0, -0.1, 0.4 * s], [0, 0, -1.1 * s], [0, -0.9 * s, -1.5 * s], [0, -0.1, 0.4 * s], [0, -0.9 * s, -1.5 * s], [0, 0, -1.1 * s]], { c: '#a8372c', tip: '#e08a7c', ao: 0 });
    parts.push(ctx.mesh(k, {}, { glow: 2, gloss: 0.35, paint: 0.6 }));
  }
  const p = new Vector3();
  const q = new Vector3();
  const place = (time: number) => {
    parts.forEach((m, i) => {
      const d = (((time * (o.speed ?? 2.2) - i * gap * 1.25) % total) + total) % total;
      curve.getPointAt(d / total, p);
      curve.getPointAt(((d + 0.3) % total) / total, q);
      const yaw = Math.atan2(q.x - p.x, q.z - p.z);
      const wag = Math.sin(time * 2.1 - i * 0.34) * 0.42 * s * (0.15 + i / N);
      m.position.set(p.x + Math.cos(yaw) * wag, p.y, p.z - Math.sin(yaw) * wag);
      m.rotation.order = 'YXZ';
      m.rotation.y = yaw + Math.cos(time * 2.1 - i * 0.34) * 0.16 * (0.15 + i / N);
      m.rotation.x = -Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
    });
  };
  place(0);
  ctx.tick(place);
}

/** Two cones of light ahead of a vehicle. */
function beams(ctx: WorldCtx, g: Group, spread: number, y: number, z: number, len: number): void {
  for (const sx of [-1, 1]) {
    const cone = new ConeGeometry(len * 0.18, len, 20, 1, true);
    cone.translate(0, -len / 2, 0);
    cone.rotateX(-Math.PI / 2 + 0.16);
    const m = new Mesh(cone, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uInk: ctx.air.uInk, uLen: { value: len } },
      vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main() { vZ = position.z; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uInk; uniform float uLen; varying float vZ; varying vec3 vN; varying vec3 vV; void main() { float a = pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * pow(clamp(1.0 - vZ / uLen, 0.0, 1.0), 1.4); gl_FragColor = vec4(vec3(1.0, 0.95, 0.72) * a * 0.3 * (1.0 - uInk), 1.0); }`,
    }));
    m.position.set(sx * spread, y, z);
    m.renderOrder = 4;
    g.add(m);
  }
}

/** The small bubble sub: glass sphere, yellow shell, two drives. */
export function seamoth(ctx: WorldCtx, s = 1): Group {
  const g = new Group();
  const k = ctx.kit('#e9e4d4');
  k.ball(0.82, { y: -0.82, z: 0.25, c: '#58c8e8', glow: 0.35, n: 18 });
  k.ball(0.5, { y: -0.7, z: 0.1, c: '#1c3038', n: 10 });
  k.hoop(0.84, 0.09, { y: -0.84, z: 0.22, rx: 0, c: '#e9e4d4', n: 24 }).hoop(0.84, 0.08, { y: -0.84, z: 0.22, ry: 90, c: '#e9e4d4', n: 24, arc: 180 });
  k.ball(0.86, { y: -0.72, z: -0.5, squash: 0.8, c: '#f0b429', n: 14 });
  for (const sx of [-1, 1]) {
    k.cyl(0.3, 0.24, 1.2, { x: sx * 0.92, y: -0.12, z: -1.1, rx: 90, c: '#e9e4d4', n: 12 }).ball(0.2, { x: sx * 0.92, y: -0.32, z: -1.14, c: '#8ff0ff', glow: 2, ao: 0, n: 8 });
    k.beam([sx * 0.4, -0.1, -0.4], [sx * 0.95, -0.1, -0.5], 0.26, { c: '#3a4a50' });
    k.ball(0.14, { x: sx * 0.5, y: -0.72, z: 0.82, c: '#fff2b8', glow: 2.5, ao: 0, n: 8 });
  }
  g.add(ctx.mesh(k, {}, { glow: 2.4, gloss: 0.6, paint: 0.3 }));
  beams(ctx, g, 0.5, -0.6, 0.9, 7);
  g.scale.setScalar(s);
  return ctx.put(g);
}

/** The big submarine: long hull, glass nose, conning tower, two rows of lights. */
export function cyclops(ctx: WorldCtx, s = 1): Group {
  const g = new Group();
  const k = ctx.kit('#cfd8d8');
  k.lathe([[0.3, -4.6], [0.9, -4.1], [1.35, -2.6], [1.5, 0], [1.45, 2.2], [1.25, 3.4]], { rx: 90, n: 20, smooth: true, c: '#cfd8d8', ao: 0 });
  k.lathe([[1.52, -1.2], [1.54, 0.2]], { rx: 90, n: 20, c: '#e07a24', open: true, ao: 0 });
  k.ball(1.28, { y: -1.28, z: 3.3, c: '#4fc0dc', glow: 0.4, n: 20 });
  for (const a of [0, 60, 120]) k.hoop(1.3, 0.07, { y: -1.3, z: 3.3, ry: 90, rz: 0, rx: a, c: '#3a464c', n: 24 });
  k.box(1.1, 0.9, 2.4, { y: 1.3, z: -0.4, c: '#aab6b8', top: 0.8 }).cyl(0.05, 0.05, 1.1, { y: 2.2, z: -0.9, c: '#3a464c' });
  for (const sx of [-1, 1]) {
    k.box(1.9, 0.16, 1.1, { x: sx * 1.8, y: -0.1, z: -2.8, c: '#e07a24' });
    k.cyl(0.42, 0.36, 1.5, { x: sx * 2.6, y: 0, z: -3.6, rx: 90, c: '#3a464c', n: 12 }).ball(0.26, { x: sx * 2.6, y: -0.26, z: -3.66, c: '#8ff0ff', glow: 1.8, ao: 0, n: 8 });
    for (let i = 0; i < 7; i++) k.box(0.08, 0.16, 0.3, { x: sx * 1.47, y: 0.1, z: -2 + i * 0.7, c: '#ffe8b0', glow: 1.4, ao: 0 });
  }
  k.box(0.16, 1.5, 1.2, { y: 0.8, z: -3.7, c: '#e07a24', top: 0.6 });
  g.add(ctx.mesh(k, {}, { glow: 2.4, gloss: 0.5, paint: 0.4 }));
  beams(ctx, g, 0.8, -0.5, 4.2, 10);
  g.scale.setScalar(s);
  return ctx.put(g);
}

/** A school of small fish turning round a point, each with a little swing of its own. */
export function school(ctx: WorldCtx, o: { x: number; y: number; z: number; r: number; n: number; c: string; belly: string; s?: number; speed?: number }): void {
  const k = ctx.kit(o.c);
  k.lathe([[0.01, -0.3], [0.09, -0.12], [0.12, 0.08], [0.07, 0.24], [0.01, 0.32]], { rx: 90, n: 7, ao: 0, glow: 0.18 });
  k.tris([[0, 0, -0.24], [0, 0.16, -0.46], [0, -0.16, -0.46], [0, 0, -0.24], [0, -0.16, -0.46], [0, 0.16, -0.46]], { c: o.belly, ao: 0, glow: 0.35 });
  const mesh: InstancedMesh = ctx.instances(k, Array.from({ length: o.n }, () => ({ x: o.x, z: o.z, y: o.y })), { gloss: 0.6, paint: 0, glow: 2 }, true);
  mesh.frustumCulled = false;
  const r = ctx.rnd;
  const seeds = Array.from({ length: o.n }, () => ({ a: r() * 1.5, rr: 0.7 + r() * 0.6, y: (r() - 0.5) * 1.8, p: r() * 6.28, s: (o.s ?? 1) * (0.7 + r() * 0.6) }));
  const M = new Matrix4();
  const Q = new Quaternion();
  const V = new Vector3();
  const S = new Vector3();
  const UP = new Vector3(0, 1, 0);
  const move = (t: number) => {
    seeds.forEach((f, i) => {
      const a = t * (o.speed ?? 0.35) + f.a;
      const rad = o.r * f.rr + Math.sin(t * 0.9 + f.p) * 0.3;
      V.set(o.x + Math.cos(a) * rad, o.y + f.y + Math.sin(t * 1.3 + f.p) * 0.25, o.z + Math.sin(a) * rad * 0.75);
      Q.setFromAxisAngle(UP, Math.atan2(-Math.sin(a), Math.cos(a) * 0.75) + Math.sin(t * 7 + f.p) * 0.12);
      S.setScalar(f.s);
      mesh.setMatrixAt(i, M.compose(V, Q, S));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  move(0);
  ctx.tick(move);
}

/** Slowly pulsing drifters with trailing threads. */
export function jellies(ctx: WorldCtx, spots: [number, number, number, number][], color: string): void {
  for (const [x, y, z, s] of spots) {
    const k = ctx.kit(color);
    k.ball(0.5, { half: true, squash: 0.85, glow: 0.9, ao: 0 });
    k.cyl(0.5, 0.34, 0.12, { y: -0.1, glow: 1.6, n: 14, ao: 0 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      k.tube([[Math.sin(a) * 0.3, -0.05, Math.cos(a) * 0.3], [Math.sin(a + 0.4) * 0.42, -0.6, Math.cos(a + 0.4) * 0.42], [Math.sin(a) * 0.28, -1.25, Math.cos(a) * 0.28]], (u) => 0.035 * (1 - u * 0.7), { glow: 1.2, n: 4 });
    }
    const m = ctx.mesh(k, { x, y, z, s }, { glow: 1.6, opacity: 0.75, paint: 0 });
    ctx.tick((t) => {
      const w = Math.sin(t * 1.7 + x);
      m.position.y = y + Math.sin(t * 0.5 + z) * 0.6;
      m.scale.set(s * (1 - w * 0.08), s * (1 + w * 0.12), s * (1 - w * 0.08));
    });
  }
}
