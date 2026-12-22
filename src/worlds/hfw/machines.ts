/**
 * Machine animals of the overgrown west, all drawn for this map: a mammoth of plates with solar
 * fan ears, leaf-antlered grazers, shell crawlers, sail wings and a sand serpent. All face +z.
 */
import { Group, Mesh } from 'three';
import type { AirUniforms } from '../../engine/air';
import { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import { CAST } from '../../engine/shadow';

export interface Machine {
  object: Group;
  tick: (t: number) => void;
}

type P3 = [number, number, number];

const IVORY = '#e4ddc8';
const BONE = '#cfc4a8';
const GRAPHITE = '#343a44';
const STEEL = '#69727e';
const COPPER = '#c4793a';
const TEAL = '#2f8f8a';
const EYE = '#ffb02e';
const VENT = '#5ff4ff';

function mesh(air: AirUniforms, k: Kit, glow = 3, gloss = 0.3): Mesh {
  const m = new Mesh(k.build(), solidMaterial(air, { glow, gloss, paint: 0.6 }));
  m.layers.enable(CAST);
  return m;
}

interface Hip {
  x: number;
  y: number;
  z: number;
  phase: number;
  knee: 1 | -1;
}

/** Two-jointed legs: a foot rests on the ground while the body passes over it, then swings ahead. */
function gait(root: Group, hips: Hip[], o: { thigh: number; shin: number; stride: number; lift: number; speed: number; upper: () => Mesh; lower: (bend: 1 | -1) => Mesh }) {
  const duty = 0.74;
  const period = o.stride / (o.speed * duty);
  const legs = hips.map((h) => {
    const hip = new Group();
    hip.position.set(h.x, h.y, h.z);
    hip.add(o.upper());
    const knee = new Group();
    knee.position.y = -o.thigh;
    knee.add(o.lower(h.knee));
    hip.add(knee);
    root.add(hip);
    return { hip, knee, h };
  });
  return (t: number) => {
    for (const { hip, knee, h } of legs) {
      const u = (((t / period + h.phase) % 1) + 1) % 1;
      let dz = o.stride * (0.5 - u / duty);
      let up = 0;
      if (u >= duty) {
        const s = (u - duty) / (1 - duty);
        dz = o.stride * (s * s * (3 - 2 * s) - 0.5);
        up = Math.sin(s * Math.PI) * o.lift;
      }
      const down = h.y - up;
      const d = Math.min(o.thigh + o.shin - 0.001, Math.hypot(dz, down));
      const a = Math.acos(Math.max(-1, Math.min(1, (o.thigh * o.thigh + d * d - o.shin * o.shin) / (2 * o.thigh * d))));
      const b = Math.acos(Math.max(-1, Math.min(1, (o.thigh * o.thigh + o.shin * o.shin - d * d) / (2 * o.thigh * o.shin))));
      hip.rotation.x = -(Math.atan2(dz, down) + h.knee * a);
      knee.rotation.x = h.knee * (Math.PI - b);
    }
  };
}

/**
 * The mossback: a walking hill of ivory plates. About 12.5 units tall at s = 1.
 * `speed` is the ground speed in world units, pass the same to ctx.travel.
 */
export function mossback(air: AirUniforms, o: { s?: number; speed?: number } = {}): Machine {
  const s = o.s ?? 1;
  const object = new Group();
  const step = gait(object, [
    { x: 2.3, y: 5.1, z: 2.9, phase: 0, knee: 1 },
    { x: -2.3, y: 5.1, z: 2.9, phase: 0.5, knee: 1 },
    { x: 2.1, y: 4.9, z: -3.2, phase: 0.75, knee: -1 },
    { x: -2.1, y: 4.9, z: -3.2, phase: 0.25, knee: -1 },
  ], {
    thigh: 2.7,
    shin: 2.75,
    stride: 2.6,
    lift: 0.8,
    speed: (o.speed ?? 0.5) / s,
    upper: () => {
      const k = new Kit(IVORY);
      k.ball(1.15, { c: GRAPHITE, y: -1.15, n: 12 });
      k.cyl(0.95, 0.75, 2.5, { c: STEEL, y: -2.65, n: 10, smooth: false });
      k.lathe([[1.0, 0], [1.18, 0.9], [1.05, 1.9], [0.5, 2.4]], { c: IVORY, y: -2.1, n: 8, smooth: false });
      k.lathe([[1.22, 0], [1.22, 0.18]], { c: COPPER, y: -1.55, n: 8, smooth: false });
      return mesh(air, k);
    },
    lower: (bend) => {
      const k = new Kit(IVORY);
      k.ball(0.72, { c: GRAPHITE, y: -0.72, n: 10 });
      k.cyl(0.62, 0.72, 2.2, { c: STEEL, y: -2.3, n: 10, smooth: false });
      // flaring plated foot, its sole at the end of the shin
      k.lathe([[1.15, 0], [1.02, 0.45], [0.68, 1.55], [0.72, 2.0]], { c: BONE, y: -2.75, n: 9, smooth: false });
      k.lathe([[1.2, 0], [1.18, 0.22]], { c: GRAPHITE, y: -2.75, n: 9, smooth: false });
      for (let i = -1; i <= 1; i++) k.box(0.42, 0.5, 0.4, { c: COPPER, x: i * 0.55, y: -2.75, z: 1.0 - Math.abs(i) * 0.2, top: 0.6 });
      k.box(0.18, 0.7, 0.12, { c: VENT, y: -1.5, z: 0.78 * bend, glow: 1.3, ao: 0 });
      return mesh(air, k);
    },
  });

  const body = new Group();
  const k = new Kit(IVORY);
  // dark core
  k.tube([[0, 5.6, -4.3], [0, 6.0, -2.6], [0, 6.6, 0], [0, 7.2, 2.4], [0, 7.3, 4.4]], (t) => 1.2 + Math.sin(t * Math.PI) * 1.2, { c: GRAPHITE, n: 10 });
  // overlapping armour arches, highest over the shoulders
  const arch = (z: number, y: number, r: number, w: number, c: string) => {
    for (let i = -3; i <= 3; i++) {
      const a = (i / 3) * 1.75;
      k.box(r * 0.62, 0.34, w, { c: i % 2 ? c : IVORY, x: Math.sin(a) * r, y: y + Math.cos(a) * r - 0.17, z: z - Math.abs(i) * 0.08, rz: (-a * 180) / Math.PI, ao: 0.1 });
    }
  };
  arch(-3.9, 5.5, 1.85, 1.5, BONE);
  arch(-2.5, 6.0, 2.45, 1.6, BONE);
  arch(-0.9, 6.4, 2.75, 1.8, BONE);
  arch(0.9, 6.8, 3.05, 1.8, BONE);
  arch(2.6, 7.1, 3.0, 1.7, BONE);
  arch(4.0, 7.3, 2.3, 1.2, BONE);
  // copper spine and glowing vents along the flanks
  for (let i = 0; i < 7; i++) {
    const z = -3.8 + i * 1.3;
    const y = [7.35, 8.4, 9.05, 9.55, 10.0, 10.1, 9.5][i]!;
    k.spire(0.38, 0.9, 4, { c: COPPER, y, z, rx: -30 });
  }
  for (const x of [1, -1]) {
    for (let i = 0; i < 6; i++) k.box(0.14, 0.85, 0.34, { c: VENT, x: x * (2.62 - Math.abs(i - 3) * 0.08), y: 5.7 + i * 0.16, z: -2.4 + i * 0.9, rz: x * 10, glow: 1.5, ao: 0 });
    k.tube([[x * 2.3, 5.0, -3.6], [x * 2.75, 5.1, -0.5], [x * 2.7, 5.6, 2.0], [x * 1.9, 6.2, 4.2]], 0.2, { c: COPPER, n: 6 });
  }
  // the garden on its back: moss, ferns and a blossoming tree
  for (const [x, y, z, r] of [[0.9, 9.3, -0.6, 0.85], [-1.1, 9.1, 0.2, 0.95], [0.3, 9.75, 1.6, 0.8], [-0.7, 8.6, -2.1, 0.75], [1.5, 8.7, 2.3, 0.6]] as const)
    k.crown(r, { c: '#2c5a26', tip: '#86b24a', x, y: y - r * 0.2, z, squash: 0.4, seed: Math.round(x * 7 + 20), ao: 0.2 });
  k.tube([[-0.7, 9.2, -0.4], [-0.95, 10.4, -0.7], [-0.8, 11.3, -0.6]], (t) => 0.2 - 0.1 * t, { c: '#5a3a30', n: 5 });
  k.crown(1.0, { c: '#8a1f62', tip: '#f07ac0', x: -0.8, y: 10.6, z: -0.6, squash: 0.62, seed: 4 });
  k.crown(0.65, { c: '#73227a', tip: '#d877d8', x: 0.0, y: 10.3, z: -1.4, squash: 0.65, seed: 9 });
  // vines hanging from the plates
  for (let i = 0; i < 12; i++) {
    const x = i % 2 ? 2.55 : -2.55;
    const z = -3 + i * 0.55;
    k.tube([[x, 7.4, z], [x * 1.08, 6.2, z + 0.1], [x * 1.04, 4.8 + (i % 3) * 0.5, z + 0.15]], 0.06, { c: i % 3 ? '#3f6e2c' : '#8a3f86', n: 3 });
  }
  // tail
  k.tube([[0, 6.4, -4.6], [0, 5.4, -5.7], [0, 3.6, -5.9]], (t) => 0.4 - 0.25 * t, { c: GRAPHITE, n: 6 });
  k.spire(0.45, 1.0, 6, { c: COPPER, y: 3.7, z: -5.9, rx: 180 });
  body.add(mesh(air, k));

  // head
  const head = new Group();
  head.position.set(0, 7.1, 4.6);
  const h = new Kit(IVORY);
  h.ball(1.55, { c: GRAPHITE, y: -1.35, z: 0.5, n: 14 });
  h.lathe([[1.7, 0], [1.55, 0.8], [1.0, 1.55], [0.02, 1.85]], { c: IVORY, y: 0.25, z: 0.55, n: 9, smooth: false });
  h.box(1.5, 1.9, 0.7, { c: IVORY, y: -1.1, z: 1.75, top: 1.35, rx: -8 });
  h.box(0.34, 2.0, 0.2, { c: COPPER, y: -0.75, z: 2.18, rx: -12 });
  h.box(2.9, 0.42, 0.7, { c: BONE, y: 0.55, z: 1.6, rx: 14 });
  for (const x of [1, -1]) {
    h.ball(0.42, { c: GRAPHITE, x: x * 1.02, y: -0.42, z: 1.62, n: 10 });
    h.ball(0.3, { c: EYE, x: x * 1.12, y: -0.3, z: 1.88, glow: 2.2, n: 10, ao: 0 });
    h.box(0.7, 0.9, 0.9, { c: BONE, x: x * 0.95, y: -1.75, z: 1.45, top: 1.2 });
    // the great tusks sweep down, out and up again
    const tusk: P3[] = [[x * 1.0, -1.6, 1.8], [x * 1.85, -3.3, 3.0], [x * 2.55, -3.9, 4.6], [x * 2.55, -3.2, 6.0], [x * 1.75, -1.9, 6.6], [x * 1.0, -1.2, 6.3]];
    h.tube(tusk, (t) => 0.48 * (1 - t * 0.82) + 0.04, { c: '#f2e7c6', n: 8 });
    for (const i of [1, 2]) {
      const p = tusk[i]!;
      h.ball(0.5 - i * 0.08, { c: COPPER, x: p[0], y: p[1] - 0.45 + i * 0.07, z: p[2], n: 8, squash: 0.9 });
    }
  }
  head.add(mesh(air, h));
  // ears: fans of dark solar leaves with copper ribs
  const ears = [1, -1].map((x) => {
    const g = new Group();
    g.position.set(x * 1.45, 0.3, 0.25);
    const e = new Kit(TEAL);
    for (let i = 0; i < 5; i++) {
      const a = 0.9 - i * 0.55;
      const len = 2.5 - Math.abs(i - 1.5) * 0.2;
      const tip: P3 = [x * Math.cos(a) * len, Math.sin(a) * len, -0.35];
      const l: P3 = [x * Math.cos(a + 0.28) * len * 0.78, Math.sin(a + 0.28) * len * 0.78, -0.25];
      const r: P3 = [x * Math.cos(a - 0.28) * len * 0.78, Math.sin(a - 0.28) * len * 0.78, -0.25];
      const c = i % 2 ? '#2a6f86' : TEAL;
      e.tris([[0, 0, 0], l, tip, [0, 0, 0], tip, r, [0, 0, 0], tip, l, [0, 0, 0], r, tip], { c, ao: 0, glow: 0.12 });
      e.tube([[0, 0, 0.03], tip], 0.07, { c: COPPER, n: 4 });
      e.ball(0.11, { c: VENT, x: tip[0], y: tip[1] - 0.09, z: tip[2], glow: 1.6, n: 6, ao: 0 });
    }
    g.add(mesh(air, e, 2.6, 0.5));
    head.add(g);
    return { g, x };
  });
  // trunk: a chain of rings that sways
  const links: Group[] = [];
  let parent: Group = head;
  for (let i = 0; i < 10; i++) {
    const g = new Group();
    g.position.set(0, i ? -0.58 : -1.15, i ? 0 : 2.05);
    const l = new Kit(STEEL);
    const r = 0.62 - i * 0.038;
    l.cyl(r * 0.72, r * 0.72, 0.62, { c: GRAPHITE, y: -0.6, n: 9 });
    l.cyl(r, r * 0.86, 0.4, { c: i % 3 === 1 ? COPPER : IVORY, y: -0.45, n: 9, smooth: false });
    if (i === 9) for (const x of [-0.2, 0.2]) l.spire(0.1, 0.5, 4, { c: COPPER, x, y: -0.6, rx: 180 });
    g.add(mesh(air, l));
    parent.add(g);
    parent = g;
    links.push(g);
  }
  body.add(head);
  object.add(body);
  object.scale.setScalar(s);
  return {
    object,
    tick: (t) => {
      step(t);
      body.position.y = Math.sin(t * 1.3) * 0.1;
      head.rotation.set(Math.sin(t * 0.45) * 0.07, Math.sin(t * 0.3) * 0.16, 0);
      for (const e of ears) e.g.rotation.y = e.x * (0.12 + Math.sin(t * 0.8) * 0.22);
      links.forEach((l, i) => {
        l.rotation.x = (i < 3 ? -0.1 : i > 6 ? -0.2 : 0.02) + Math.sin(t * 0.9 - i * 0.5) * 0.06;
        l.rotation.z = Math.sin(t * 0.6 - i * 0.45) * 0.07;
      });
    },
  };
}

/** A slender grazer with a fan of glowing leaves on its head, about 2.2 tall. */
export function leafhorn(air: AirUniforms, o: { s?: number; speed?: number; leaf?: string } = {}): Machine {
  const s = o.s ?? 1;
  const leaf = o.leaf ?? '#48e0c8';
  const object = new Group();
  const step = gait(object, [
    { x: 0.32, y: 1.05, z: 0.55, phase: 0, knee: 1 },
    { x: -0.32, y: 1.05, z: 0.55, phase: 0.5, knee: 1 },
    { x: 0.32, y: 1.05, z: -0.55, phase: 0.75, knee: -1 },
    { x: -0.32, y: 1.05, z: -0.55, phase: 0.25, knee: -1 },
  ], {
    thigh: 0.6,
    shin: 0.62,
    stride: 0.6,
    lift: 0.22,
    speed: (o.speed ?? 0.5) / s,
    upper: () => {
      const k = new Kit(IVORY);
      k.box(0.18, 0.6, 0.24, { c: IVORY, y: -0.6, top: 1.4, ao: 0 });
      return mesh(air, k);
    },
    lower: () => {
      const k = new Kit(GRAPHITE);
      k.box(0.11, 0.62, 0.12, { c: GRAPHITE, y: -0.62, top: 1.3, ao: 0 });
      k.box(0.2, 0.1, 0.24, { c: COPPER, y: -0.62, z: 0.04 });
      return mesh(air, k);
    },
  });
  const k = new Kit(IVORY);
  k.tube([[0, 1.1, -0.85], [0, 1.22, -0.2], [0, 1.25, 0.4], [0, 1.15, 0.8]], (t) => 0.16 + Math.sin(t * Math.PI) * 0.26, { c: GRAPHITE, n: 8 });
  for (const [z, r] of [[-0.55, 0.42], [-0.05, 0.47], [0.45, 0.45]] as const) k.lathe([[r, 0], [r * 0.75, 0.22], [0.01, 0.34]], { c: z < 0 ? BONE : IVORY, y: 1.28, z, n: 7, smooth: false, rx: -10 });
  k.tube([[0, 1.3, 0.75], [0, 1.85, 1.15], [0, 2.1, 1.25]], 0.12, { c: STEEL, n: 6 });
  k.box(0.32, 0.3, 0.6, { c: IVORY, y: 1.98, z: 1.45, top: 0.7, rx: 12 });
  for (const x of [-0.17, 0.17]) k.ball(0.07, { c: VENT, x, y: 2.1, z: 1.6, glow: 2, n: 6, ao: 0 });
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.42;
    k.beam([Math.sin(a) * 0.12, 2.25, 1.2], [Math.sin(a) * 0.72, 2.25 + Math.cos(a) * 0.6, 1.0], 0.05, { c: COPPER });
    k.ball(0.16, { c: leaf, x: Math.sin(a) * 0.82, y: 2.1 + Math.cos(a) * 0.66, z: 0.98, squash: 1.5, glow: 0.8, n: 6, ao: 0 });
  }
  object.add(mesh(air, k));
  object.scale.setScalar(s);
  return { object, tick: step };
}

/** A beach crawler under a domed shell that carries a salvage drum. About 1.4 tall. */
export function shellback(air: AirUniforms, o: { s?: number; speed?: number } = {}): Machine {
  const s = o.s ?? 1;
  const object = new Group();
  const hips: Hip[] = [];
  for (let i = 0; i < 3; i++) for (const x of [1, -1]) hips.push({ x: x * 0.85, y: 0.62, z: 0.65 - i * 0.65, phase: (i * 0.33 + (x > 0 ? 0 : 0.5)) % 1, knee: i === 2 ? -1 : 1 });
  const step = gait(object, hips, {
    thigh: 0.42,
    shin: 0.45,
    stride: 0.4,
    lift: 0.18,
    speed: (o.speed ?? 0.3) / s,
    upper: () => mesh(air, new Kit(STEEL).box(0.2, 0.42, 0.22, { y: -0.42 })),
    lower: () => mesh(air, new Kit(GRAPHITE).box(0.14, 0.45, 0.14, { y: -0.45, top: 1.4 })),
  });
  const k = new Kit(COPPER);
  k.lathe([[1.0, 0], [1.05, 0.12], [0.8, 0.62], [0.35, 0.95], [0.01, 1.0]], { c: TEAL, y: 0.55, n: 10, smooth: false });
  k.lathe([[1.1, 0], [1.08, 0.14]], { c: IVORY, y: 0.55, n: 10, smooth: false });
  k.cyl(0.36, 0.36, 0.85, { c: COPPER, y: 1.45, z: -0.12, rz: 90, x: 0.42, n: 10, smooth: false });
  k.box(0.55, 0.35, 0.45, { c: GRAPHITE, y: 0.6, z: 1.12 });
  for (const x of [-0.16, 0.16]) k.ball(0.09, { c: EYE, x, y: 0.72, z: 1.36, glow: 2, n: 6, ao: 0 });
  for (const x of [1, -1]) k.tube([[x * 0.45, 0.7, 1.1], [x * 0.85, 0.75, 1.55], [x * 0.45, 0.6, 1.95]], (t) => 0.13 - 0.09 * t, { c: IVORY, n: 5 });
  object.add(mesh(air, k));
  object.scale.setScalar(s);
  return { object, tick: step };
}

/** A gliding machine with ribbed solar sails, wingspan about 7. */
export function sailwing(air: AirUniforms, o: { s?: number; sail?: string } = {}): Machine {
  const sail = o.sail ?? '#2f8f8a';
  const object = new Group();
  const k = new Kit(IVORY);
  k.tube([[0, 0, -1.6], [0, 0.05, -0.6], [0, 0.1, 0.4], [0, 0.35, 1.1], [0, 0.45, 1.5]], (t) => [0.04, 0.2, 0.34, 0.18, 0.14][Math.round(t * 4)]!, { c: IVORY, n: 7 });
  k.box(0.28, 0.24, 0.55, { c: BONE, y: 0.34, z: 1.7, top: 0.6 });
  k.spire(0.1, 1.0, 4, { c: COPPER, y: 0.5, z: 1.5, rx: -70 });
  k.ball(0.09, { c: EYE, y: 0.4, z: 2.0, glow: 2, n: 8, ao: 0 });
  k.tube([[0, 0, -1.6], [0, -0.1, -2.6], [0, 0.1, -3.4]], 0.05, { c: GRAPHITE, n: 4 });
  k.tris([[0, 0.1, -3.4], [0.5, 0.1, -4], [0, 0.1, -3.8], [0, 0.1, -3.4], [0, 0.1, -3.8], [-0.5, 0.1, -4], [0, 0.1, -3.4], [0, 0.1, -3.8], [0.5, 0.1, -4], [0, 0.1, -3.4], [-0.5, 0.1, -4], [0, 0.1, -3.8]], { c: sail, ao: 0 });
  object.add(mesh(air, k));
  const wings = [1, -1].map((x) => {
    const g = new Group();
    g.position.set(x * 0.2, 0.15, 0.2);
    const w = new Kit(sail);
    const root: P3 = [0, 0, 0.45];
    const elbow: P3 = [x * 1.5, 0.3, 0.75];
    const tip: P3 = [x * 3.6, 0.25, -0.35];
    const back: P3[] = [[x * 2.7, 0.1, -0.75], [x * 1.85, 0.05, -0.85], [x * 1.0, 0, -0.95], [0, 0, -0.65]];
    const rim: P3[] = [elbow, tip, ...back];
    for (let i = 0; i < rim.length - 1; i++) w.tris([root, rim[i]!, rim[i + 1]!, root, rim[i + 1]!, rim[i]!], { c: i % 2 ? sail : '#2b6d8c', ao: 0, glow: 0.14 });
    w.tube([root, elbow, tip], 0.08, { c: IVORY, n: 5 });
    for (const p of back.slice(0, 3)) w.tube([elbow, p], 0.035, { c: COPPER, n: 3 });
    w.ball(0.09, { c: VENT, x: tip[0], y: tip[1] - 0.07, z: tip[2], glow: 2, n: 6, ao: 0 });
    g.add(mesh(air, w, 2.4, 0.5));
    object.add(g);
    return { g, x };
  });
  object.scale.setScalar(o.s ?? 1);
  return {
    object,
    tick: (t) => {
      for (const w of wings) w.g.rotation.z = w.x * (0.1 + Math.sin(t * 1.7) * 0.3);
    },
  };
}

/** A segmented serpent reared up out of a coil, swaying, with a glowing hood. About 6 tall. */
export function dunecoil(air: AirUniforms, o: { s?: number } = {}): Machine {
  const object = new Group();
  const k = new Kit(STEEL);
  const n = 26;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const a = u * Math.PI * 3.6;
    const r = 2.4 - u * 1.2;
    k.ball(0.34 + u * 0.3, { c: i % 3 ? STEEL : COPPER, x: Math.cos(a) * r, y: 0.05 + u * 0.7, z: Math.sin(a) * r, squash: 0.75, n: 8 });
  }
  object.add(mesh(air, k));
  const links: Group[] = [];
  let parent = object;
  for (let i = 0; i < 9; i++) {
    const g = new Group();
    g.position.y = i ? 0.55 : 0.6;
    const l = new Kit(STEEL);
    const r = 0.56 - i * 0.022;
    l.cyl(r * 0.8, r, 0.62, { c: i % 2 ? STEEL : GRAPHITE, n: 9, smooth: false });
    l.box(r * 1.2, 0.34, 0.2, { c: IVORY, y: 0.14, z: r * 0.82 });
    l.spire(0.14, 0.5, 4, { c: COPPER, y: 0.3, z: -r, rx: -75 });
    if (i === 8) {
      l.box(0.8, 0.62, 1.2, { c: IVORY, y: 0.5, z: 0.35, top: 0.6, rx: 8 });
      for (const x of [1, -1]) {
        l.ball(0.13, { c: '#ff3b5c', x: x * 0.34, y: 0.82, z: 0.85, glow: 2.4, n: 8, ao: 0 });
        l.tris([[x * 0.3, 0.2, 0], [x * 1.7, 1.0, -0.4], [x * 0.3, 1.3, 0.1], [x * 0.3, 0.2, 0], [x * 0.3, 1.3, 0.1], [x * 1.7, 1.0, -0.4]], { c: '#b0406a', ao: 0, glow: 0.3 });
        l.spire(0.09, 0.45, 4, { c: '#f2e7c6', x: x * 0.25, y: 0.5, z: 0.9, rx: 180 });
      }
    }
    g.add(mesh(air, l));
    parent.add(g);
    parent = g;
    links.push(g);
  }
  object.scale.setScalar(o.s ?? 1);
  return {
    object,
    tick: (t) => {
      links.forEach((l, i) => {
        l.rotation.x = (i < 3 ? -0.12 : i > 5 ? 0.22 : 0.03) + Math.sin(t * 1.1 - i * 0.6) * 0.05;
        l.rotation.z = Math.sin(t * 0.8 - i * 0.55) * 0.12;
      });
    },
  };
}
