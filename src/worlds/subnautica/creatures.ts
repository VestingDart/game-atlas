/** Animals and vehicles of the ocean cube. All of them are designs of our own. */
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, ShaderMaterial, Vector3, CatmullRomCurve3 } from 'three';
import type { WorldCtx } from '../../engine/world';

/**
 * "Segelaal": a long violet eel-serpent with a tall sail along its back, fan gills, lantern dots and a
 * forked ribbon tail. The body follows its course piece by piece, so it really snakes.
 */
export function sailEel(ctx: WorldCtx, course: [number, number, number][], o: { s?: number; speed?: number } = {}): void {
  const s = o.s ?? 1;
  const N = 22;
  const gap = 0.62 * s;
  const curve = new CatmullRomCurve3(course.map((p) => new Vector3(...p)), true, 'catmullrom', 0.5);
  const total = curve.getLength();
  const parts: Object3D[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const r = (i === 0 ? 0.62 : 0.66 * Math.sin(Math.PI * (0.18 + 0.8 * (1 - t))) + 0.08) * s;
    const k = ctx.kit('#3f3a92');
    if (i === 0) {
      // head: blunt snout, amber eyes, two fans of gills
      k.ball(r, { y: -r * 0.8, squash: 0.8, c: '#4a43a4', ao: 0.2 });
      k.cyl(r * 0.25, r * 0.8, r * 1.5, { rx: 90, z: r * 0.35, c: '#5a4cb0', ao: 0 });
      k.box(r * 0.9, r * 0.16, r * 0.9, { z: r * 1.05, y: -r * 0.42, rx: 12, c: '#b9a6e8', ao: 0 });
      for (const sx of [-1, 1]) {
        k.ball(r * 0.19, { x: sx * r * 0.62, y: r * 0.05, z: r * 0.75, c: '#ffc24a', glow: 1, ao: 0 });
        for (let j = 0; j < 4; j++) k.tube([[sx * r * 0.7, 0, -r * 0.1], [sx * r * (1.5 + j * 0.1), r * (0.8 - j * 0.45), -r * (0.7 + j * 0.15)]], (u) => r * 0.1 * (1 - u * 0.8), { c: '#e070c8', glow: 0.5, n: 4 });
        k.tube([[sx * r * 0.3, -r * 0.3, r * 1.3], [sx * r * 0.9, -r * 0.9, r * 1.2], [sx * r * 1.2, -r * 1.6, r * 0.4]], r * 0.05, { c: '#8fe8ff', glow: 0.8, n: 4 });
      }
    } else {
      k.lathe([[0.01, -gap], [r * 0.8, -gap * 0.55], [r, 0], [r * 0.8, gap * 0.55], [0.01, gap]], { rx: 90, n: 10, smooth: true, c: i % 3 === 0 ? '#53429e' : '#3b398c', ao: 0 });
      k.box(r * 0.5, r * 0.3, gap, { y: -r * 0.95, c: '#8d7cc8', ao: 0 });
      if (i < N - 4 && i % 2 === 1) for (const sx of [-1, 1]) k.ball(r * 0.13, { x: sx * r * 0.93, y: -r * 0.13, c: '#66ffe8', glow: 1.6, ao: 0 });
    }
    // the sail: tall in the front half, rays with webbing
    const sail = i > 1 && i < 15 ? Math.sin((Math.PI * (i - 1)) / 14) * 1.35 * s : 0;
    if (sail > 0.1) {
      k.tris([[0, r * 0.8, gap * 0.55], [0, r * 0.8 + sail, -gap * 0.35], [0, r * 0.8, -gap * 0.55], [0, r * 0.8, gap * 0.55], [0, r * 0.8, -gap * 0.55], [0, r * 0.8 + sail, -gap * 0.35]], { c: '#b04cb8', tip: '#ff9ad6', glow: 0.25, ao: 0 });
      k.beam([0, r * 0.7, gap * 0.45], [0, r * 0.85 + sail * 1.08, -gap * 0.4], 0.07 * s, { c: '#6fe8ff', glow: 0.9 });
    }
    if (i === 6 || i === 13)
      for (const sx of [-1, 1]) k.tris([[sx * r * 0.8, 0, gap], [sx * r * 2.7, -r * 0.7, -gap * 1.4], [sx * r * 0.8, -r * 0.1, -gap * 0.6], [sx * r * 0.8, 0, gap], [sx * r * 0.8, -r * 0.1, -gap * 0.6], [sx * r * 2.7, -r * 0.7, -gap * 1.4]], { c: '#7a48b0', tip: '#d884d0', glow: 0.2, ao: 0 });
    if (i === N - 1)
      for (const sy of [-1, 1]) k.tube([[0, 0, 0], [0, sy * 0.45 * s, -1.0 * s], [0, sy * 0.6 * s, -2.3 * s]], (u) => 0.12 * s * (1 - u * 0.9), { c: '#ff9ad6', glow: 0.6, n: 5 });
    const m = ctx.mesh(k, {}, { glow: 2.2, gloss: 0.35, paint: 0.6 });
    parts.push(m);
  }
  const p = new Vector3();
  const q = new Vector3();
  const place = (time: number) => {
    parts.forEach((m, i) => {
      const d = (((time * (o.speed ?? 2.2) - i * gap * 1.25) % total) + total) % total;
      curve.getPointAt(d / total, p);
      curve.getPointAt(((d + 0.3) % total) / total, q);
      const yaw = Math.atan2(q.x - p.x, q.z - p.z);
      const wag = Math.sin(time * 2.4 - i * 0.55) * 0.34 * s * (0.2 + i / N);
      m.position.set(p.x + Math.cos(yaw) * wag, p.y, p.z - Math.sin(yaw) * wag);
      m.rotation.order = 'YXZ';
      m.rotation.y = yaw + Math.cos(time * 2.4 - i * 0.55) * 0.14 * (0.2 + i / N);
      m.rotation.x = -Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
    });
  };
  place(0);
  ctx.tick(place);
}

/** Flat ray-shaped research boat with a glass dome, side fins with mint running lights and two headlights. */
export function rayBoat(ctx: WorldCtx, s = 1): Group {
  const g = new Group();
  const k = ctx.kit('#d8e4e0');
  k.ball(1, { y: -0.5, squash: 0.42, c: '#d9e6e2', ao: 0.25 });
  for (const sx of [-1, 1]) {
    k.tris([[sx * 0.7, 0, 0.5], [sx * 2.4, -0.1, -0.7], [sx * 0.6, 0, -0.7], [sx * 0.7, 0, 0.5], [sx * 0.6, 0, -0.7], [sx * 2.4, -0.1, -0.7]], { c: '#2e8c92', ao: 0 });
    k.beam([sx * 0.7, 0.02, 0.5], [sx * 2.4, -0.08, -0.7], 0.14, { c: '#d9e6e2' });
    k.ball(0.11, { x: sx * 2.4, y: -0.2, z: -0.7, c: '#66ffd0', glow: 2, ao: 0 });
    k.cyl(0.24, 0.2, 0.8, { x: sx * 0.55, y: -0.12, z: -1.2, rx: 90, c: '#30484e' });
    k.ball(0.14, { x: sx * 0.55, y: -0.28, z: -1.26, c: '#8ff0ff', glow: 2, ao: 0 });
    k.ball(0.16, { x: sx * 0.4, y: -0.3, z: 0.86, c: '#fff2b8', glow: 2.5, ao: 0 });
  }
  k.ball(0.46, { y: 0.08, z: 0.3, half: true, c: '#4fc8e0', glow: 0.45, squash: 0.85 });
  k.hoop(0.47, 0.05, { y: -0.36, z: 0.3, rx: 90, c: '#2a3c42' });
  k.box(0.12, 0.5, 0.7, { y: 0.2, z: -0.65, c: '#e0785a', top: 0.6 });
  const body = ctx.mesh(k, {}, { glow: 2.4, gloss: 0.5, paint: 0.4 });
  g.add(body);
  // two cones of light ahead of the boat
  for (const sx of [-1, 1]) {
    const len = 7;
    const cone = new ConeGeometry(1.25, len, 20, 1, true);
    cone.translate(0, -len / 2, 0);
    cone.rotateX(-Math.PI / 2 + 0.16);
    const m = new Mesh(cone, new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uInk: ctx.air.uInk },
      vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV; void main() { vZ = position.z; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uInk; varying float vZ; varying vec3 vN; varying vec3 vV; void main() { float a = pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * pow(clamp(1.0 - vZ / 7.0, 0.0, 1.0), 1.4); gl_FragColor = vec4(vec3(1.0, 0.95, 0.72) * a * 0.3 * (1.0 - uInk), 1.0); }`,
    }));
    m.position.set(sx * 0.4, -0.14, 0.9);
    m.renderOrder = 4;
    g.add(m);
  }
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
