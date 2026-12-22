/**
 * Original machine creatures for the two machine-land worlds: a mast walker carrying turning rings,
 * a heavy tusked rammer and a four-vaned glass glider. All face +z.
 */
import { Group, Mesh, type Object3D } from 'three';
import type { AirUniforms } from '../../engine/air';
import { Kit } from '../../engine/kit';
import { solidMaterial } from '../../engine/materials';
import { CAST } from '../../engine/shadow';

export interface Machine {
  object: Group;
  tick: (t: number) => void;
}

type P3 = [number, number, number];

function mesh(air: AirUniforms, k: Kit, glow = 3, gloss = 0.25): Mesh {
  const m = new Mesh(k.build(), solidMaterial(air, { glow, gloss }));
  m.layers.enable(CAST);
  return m;
}

interface LegRig {
  /** hip joints: x, z relative to the body, phase 0..1 of the gait, knee direction */
  hips: { x: number; z: number; phase: number; knee: 1 | -1 }[];
  /** hip height above the ground */
  height: number;
  thigh: number;
  shin: number;
  /** distance a foot covers on the ground per step */
  stride: number;
  lift: number;
  /** ground speed in local units per second, must match the travel speed */
  speed: number;
  width: number;
  plate: string;
  frame: string;
  light: string;
}

/** Jointed legs that really step: feet stay put on the ground while the body moves on. */
function legs(air: AirUniforms, root: Group, o: LegRig): (t: number) => void {
  const duty = 0.72;
  const period = o.stride / (o.speed * duty);
  const w = o.width;
  const rigs = o.hips.map((h) => {
    const hip = new Group();
    hip.position.set(h.x, o.height, h.z);
    const a = new Kit(o.plate);
    a.ball(w * 1.25, { c: o.frame, y: -w * 1.25, n: 10 });
    a.box(w * 1.3, o.thigh * 0.92, w * 1.5, { c: o.plate, y: -o.thigh * 0.96, top: 1.5, ao: 0.1 });
    a.beam([w * 0.95, -w, -w * 0.6], [w * 0.7, -o.thigh, -w * 0.3], w * 0.35, { c: o.frame });
    a.ball(w * 0.22, { c: o.light, x: w * 1.3, y: -w * 0.2, glow: 1.4, n: 8, ao: 0 });
    hip.add(mesh(air, a));
    const knee = new Group();
    knee.position.y = -o.thigh;
    const b = new Kit(o.frame);
    b.ball(w * 0.82, { c: o.frame, y: -w * 0.82, n: 10 });
    b.box(w * 0.7, o.shin - w * 0.5, w * 0.8, { c: o.frame, y: -o.shin + w * 0.4, top: 1.5, ao: 0 });
    b.box(w * 1.05, o.shin * 0.55, w * 0.45, { c: o.plate, y: -o.shin * 0.8, z: w * 0.4 * h.knee, top: 1.15, ao: 0 });
    // broad three-toed foot, its sole sits at the end of the shin
    b.lathe([[w * 1.45, 0], [w * 1.2, w * 0.45], [w * 0.55, w * 0.9]], { y: -o.shin, n: 9, c: o.plate, smooth: false });
    for (const r of [0, 130, 230]) b.at({ y: -o.shin, ry: r }, (k) => k.box(w * 0.5, w * 0.35, w * 1.2, { c: o.frame, z: w * 1.45, ao: 0 }));
    knee.add(mesh(air, b));
    hip.add(knee);
    root.add(hip);
    return { hip, knee, phase: h.phase, bend: h.knee };
  });
  return (t: number) => {
    for (const r of rigs) {
      const u = (((t / period + r.phase) % 1) + 1) % 1;
      let dz: number;
      let up = 0;
      if (u < duty) dz = o.stride * (0.5 - u / duty);
      else {
        const s = (u - duty) / (1 - duty);
        dz = o.stride * (s * s * (3 - 2 * s) - 0.5);
        up = Math.sin(s * Math.PI) * o.lift;
      }
      const dy = -(o.height - up);
      const d = Math.min(o.thigh + o.shin - 0.001, Math.hypot(dz, dy));
      const base = Math.atan2(dz, -dy);
      const a1 = Math.acos(Math.max(-1, Math.min(1, (o.thigh ** 2 + d * d - o.shin ** 2) / (2 * o.thigh * d))));
      const inner = Math.acos(Math.max(-1, Math.min(1, (o.thigh ** 2 + o.shin ** 2 - d * d) / (2 * o.thigh * o.shin))));
      r.hip.rotation.x = -(base + r.bend * a1);
      r.knee.rotation.x = r.bend * (Math.PI - inner);
    }
  };
}

export interface MachineOptions {
  /** overall size, 1 = the walker stands about 13 units tall */
  s?: number;
  plate?: string;
  frame?: string;
  light?: string;
  /** ground speed in world units per second, pass the same to ctx.travel */
  speed?: number;
}

/** The ring bearer: a surveying colossus on four stilts with an armillary lantern for a head. */
export function ringBearer(air: AirUniforms, o: MachineOptions = {}): Machine {
  const s = o.s ?? 1;
  const plate = o.plate ?? '#d8ccb2';
  const frame = o.frame ?? '#3b3a3d';
  const light = o.light ?? '#4fc8ff';
  const object = new Group();
  const root = new Group();
  object.add(root);
  const step = legs(air, root, {
    hips: [
      { x: 1.25, z: 1.75, phase: 0, knee: -1 },
      { x: -1.25, z: 1.75, phase: 0.5, knee: -1 },
      { x: 1.25, z: -1.75, phase: 0.75, knee: 1 },
      { x: -1.25, z: -1.75, phase: 0.25, knee: 1 },
    ],
    height: 5.6,
    thigh: 3.1,
    shin: 3.2,
    stride: 2.2,
    lift: 0.9,
    speed: (o.speed ?? 0.5) / s,
    width: 0.36,
    plate,
    frame,
    light,
  });

  const body = new Group();
  const k = new Kit(plate);
  // keel shaped hull of overlapping shells
  k.tube([[0, 5.7, -3], [0, 5.9, -1.8], [0, 6.05, 0], [0, 6.1, 1.6], [0, 6.2, 2.7]], (t) => 0.3 + Math.sin(t * Math.PI) * 0.75, { c: frame, n: 9 });
  for (let i = 0; i < 5; i++) {
    const z = -2 + i * 1.0;
    const r = 1.2 - Math.abs(i - 2) * 0.13;
    k.lathe([[r, 0], [r * 0.86, r * 0.45], [r * 0.45, r * 0.72], [0.01, r * 0.8]], { c: i % 2 ? plate : '#c3b294', z, y: 6.15, n: 8, smooth: false, rx: -14 });
  }
  k.box(2.7, 0.5, 4.4, { c: frame, y: 5.35, top: 0.85 });
  for (const x of [1.36, -1.36]) for (let i = 0; i < 5; i++) k.box(0.1, 0.16, 0.34, { c: light, x, y: 5.6, z: -1.6 + i * 0.8, glow: 1.3, ao: 0 });
  // tail counterweight
  k.tube([[0, 5.8, -2.8], [0, 5.5, -4], [0, 4.7, -4.8]], (t) => 0.28 - 0.16 * t, { c: frame, n: 6 });
  k.lathe([[0.05, 0], [0.45, 0.45], [0.05, 0.9]], { c: plate, z: -4.85, y: 3.95, n: 8, smooth: false });
  // neck: a ribbed curve leaning forward
  const neck: P3[] = [[0, 6.3, 2.2], [0, 7.6, 3.2], [0, 9.2, 3.5], [0, 10.7, 3.3], [0, 11.7, 3.4]];
  k.tube(neck, (t) => 0.5 - 0.22 * t, { c: frame, n: 8 });
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11;
    const f = u * (neck.length - 1);
    const a = neck[Math.floor(f)]!;
    const b = neck[Math.ceil(f)]!;
    const v = f - Math.floor(f);
    const tilt = (Math.atan2(b[2] - a[2], b[1] - a[1]) * 180) / Math.PI;
    k.cyl(0.54 - 0.24 * u, 0.62 - 0.25 * u, 0.24, { c: i % 3 === 2 ? '#c3b294' : plate, y: a[1] + (b[1] - a[1]) * v - 0.12, z: a[2] + (b[2] - a[2]) * v, rx: tilt, n: 9, smooth: false });
  }
  body.add(mesh(air, k));
  root.add(body);

  // the head: a glowing core inside three rings that turn against each other
  const head = new Group();
  head.position.set(0, 12.5, 3.45);
  const core = new Kit(light);
  core.ball(0.46, { c: light, y: -0.46, glow: 1.5, n: 12, ao: 0 });
  core.spire(0.2, 0.9, 6, { c: frame, y: 0.35 }).lathe([[0.16, 0], [0.5, 0.55]], { c: frame, y: -1.0, n: 8, smooth: false });
  head.add(mesh(air, core, 2.6));
  const rings = [1.55, 1.2, 0.86].map((r, i) => {
    const g = new Group();
    const q = new Kit(i === 1 ? '#b98f4e' : plate);
    q.at({ y: -r }, (kk) => kk.hoop(r, 0.11, { n: 30 }));
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2 + i * 0.5;
      q.ball(0.13, { c: light, x: Math.cos(a) * r, y: Math.sin(a) * r - 0.13, glow: 1.6, n: 8, ao: 0 });
    }
    g.add(mesh(air, q, 2.6, 0.4));
    head.add(g);
    return g;
  });
  root.add(head);
  object.scale.setScalar(s);
  return {
    object,
    tick: (t) => {
      step(t);
      head.position.y = 12.5 + Math.sin(t * 0.7) * 0.12;
      rings[0]!.rotation.set(0.25, t * 0.4, 0.1);
      rings[1]!.rotation.set(t * 0.55, t * 0.2, 0.9);
      rings[2]!.rotation.set(1.2, -t * 0.7, t * 0.45);
    },
  };
}

/** The rammer: a low, broad war beast with curved tusks and two turbine drums on its back. About 3.4 tall. */
export function rammer(air: AirUniforms, o: MachineOptions = {}): Machine {
  const s = o.s ?? 1;
  const plate = o.plate ?? '#8c4a2c';
  const frame = o.frame ?? '#2f2d30';
  const light = o.light ?? '#ff5a28';
  const object = new Group();
  const step = legs(air, object, {
    hips: [
      { x: 1.05, z: 1.0, phase: 0, knee: 1 },
      { x: -1.05, z: 1.0, phase: 0.5, knee: 1 },
      { x: 0.95, z: -1.25, phase: 0.75, knee: -1 },
      { x: -0.95, z: -1.25, phase: 0.25, knee: -1 },
    ],
    height: 1.7,
    thigh: 1.0,
    shin: 1.05,
    stride: 0.9,
    lift: 0.4,
    speed: (o.speed ?? 0.6) / s,
    width: 0.26,
    plate,
    frame,
    light,
  });
  const k = new Kit(plate);
  k.box(1.7, 0.9, 3, { c: frame, y: 1.4, top: 0.8 });
  // humped armour, highest over the shoulders
  for (let i = 0; i < 4; i++) {
    const r = [0.72, 0.92, 1.12, 0.95][i]!;
    k.lathe([[r, 0], [r * 0.9, r * 0.45], [r * 0.5, r * 0.78], [0.01, r * 0.85]], { c: i % 2 ? plate : '#a35a33', y: 2.0, z: -1.25 + i * 0.75, n: 7, smooth: false, rx: 10 });
    k.spire(0.14, 0.6, 4, { c: '#d9cbb0', y: 2.0 + r * 0.75, z: -1.35 + i * 0.75, rx: -35 });
  }
  for (const x of [1.05, -1.05]) {
    k.cyl(0.44, 0.44, 1.3, { c: '#6c6a68', x, y: 2.35, z: -1.45, rx: 90, n: 10, smooth: false });
    k.cyl(0.3, 0.3, 0.06, { c: light, x, y: 2.35, z: -1.5, rx: 90, n: 10, glow: 1.2 });
  }
  // wedge head, held low
  k.box(1.1, 0.85, 1.1, { c: plate, y: 1.35, z: 2.1, top: 0.65, rx: 12 });
  k.box(0.7, 0.4, 0.6, { c: frame, y: 1.15, z: 2.75 });
  for (const sx of [1, -1]) {
    k.box(0.1, 0.12, 0.34, { c: light, x: sx * 0.5, y: 1.8, z: 2.45, glow: 1.8, ao: 0 });
    k.tube([[sx * 0.45, 1.35, 2.4], [sx * 1.0, 1.0, 3.0], [sx * 1.05, 1.25, 3.7], [sx * 0.75, 1.85, 3.95]], (t) => 0.19 * (1 - t * 0.85), { c: '#e2d6bc', n: 6 });
  }
  k.tube([[0, 1.9, -1.5], [0, 2.2, -2.4], [0, 1.9, -3.1]], (t) => 0.22 - 0.16 * t, { c: frame });
  object.add(mesh(air, k));
  object.scale.setScalar(s);
  return { object, tick: step };
}

/** The glass glider: a long dragonfly of steel with four thin light-catching vanes. */
export function glassGlider(air: AirUniforms, o: MachineOptions & { vane?: string } = {}): Machine {
  const plate = o.plate ?? '#cdbfa4';
  const frame = o.frame ?? '#36363c';
  const light = o.light ?? '#57d6ff';
  const vane = o.vane ?? '#d99a3c';
  const object = new Group();
  const k = new Kit(plate);
  k.tube([[0, 0, -2.4], [0, 0.02, -1.5], [0, 0, -0.5], [0, 0.04, 0.35], [0, 0.1, 0.8]], (t) => [0.03, 0.08, 0.15, 0.26, 0.14][Math.round(t * 4)]!, { c: frame, n: 7 });
  k.lathe([[0.3, 0], [0.24, 0.16], [0.02, 0.3]], { c: plate, y: 0.1, z: 0.2, n: 7, smooth: false });
  k.box(0.26, 0.18, 0.42, { c: plate, y: 0.02, z: 0.98, top: 0.6 });
  k.ball(0.07, { c: light, y: 0.04, z: 1.22, glow: 2, n: 8, ao: 0 });
  for (let i = 0; i < 5; i++) k.box(0.12, 0.05, 0.14, { c: plate, y: 0.08 - i * 0.008, z: -0.75 - i * 0.34, ao: 0 });
  for (const s of [1, -1]) k.tris([[0, 0, -2.3], [s * 0.34, 0.02, -2.75], [0, 0, -2.6], [0, 0, -2.6], [s * 0.34, 0.02, -2.75], [0, 0, -2.3]], { c: vane, ao: 0 });
  object.add(mesh(air, k));
  const wings = [0, 1, 2, 3].map((i) => {
    const s = i % 2 ? -1 : 1;
    const back = i > 1;
    const g = new Group();
    g.position.set(s * 0.14, 0.12, back ? -0.15 : 0.4);
    const w = new Kit(vane);
    const len = back ? 1.7 : 2.15;
    const sweep = back ? -0.75 : -0.15;
    const tip: P3 = [s * len, 0.05, sweep];
    const a: P3 = [0, 0, 0.14];
    const b: P3 = [s * len * 0.55, 0.03, sweep * 0.5 + 0.3];
    const c: P3 = [s * len * 0.5, 0, sweep * 0.55 - 0.3];
    const d: P3 = [0, 0, -0.14];
    for (const tri of [[a, b, c], [a, c, d], [b, tip, c]] as P3[][]) w.tris([...tri, ...[...tri].reverse()], { ao: 0, glow: 0.22 });
    w.tube([a, b, tip], 0.028, { c: frame, n: 4 });
    w.ball(0.055, { c: light, x: tip[0], y: tip[1] - 0.05, z: tip[2], glow: 2, n: 6, ao: 0 });
    const m = mesh(air, w, 2.4, 0.5);
    g.add(m);
    object.add(g);
    return { g, s, back };
  });
  object.scale.setScalar(o.s ?? 1);
  return {
    object: object as Group & Object3D,
    tick: (t) => {
      for (const w of wings) w.g.rotation.z = w.s * (0.08 + Math.sin(t * 2.3 - (w.back ? 1.2 : 0)) * 0.28);
    },
  };
}
