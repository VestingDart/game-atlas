/** Karst needles: fluted limestone columns, shaded like dry brush strokes. All of them end up in one mesh. */
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { mulberry } from '../../engine/noise';

export interface Needle {
  x: number;
  z: number;
  r: number;
  /** height of the top */
  h: number;
  y0?: number;
  /** flat top to build on */
  flat?: boolean;
  /** a sheer planar face looking south, this far from the axis */
  face?: number;
  seed?: number;
  lean?: [number, number];
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number, y: number) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = (x - i) ** 2 * (3 - 2 * (x - i));
  const v = (y - j) ** 2 * (3 - 2 * (y - j));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return (a + (b - a) * v) * 2 - 1;
};

const TONES = ['#232627', '#3e4241', '#64655f', '#8e8b80', '#bab5a5'].map((c) => new Color(c));
const MIST = new Color('#bdb8a8');
const MOSS = new Color('#262d24');

/** Surface of a needle: distance from its axis in direction `a` (0 = south) at height y. */
export function radius(n: Needle, a: number, y: number): number {
  const y0 = n.y0 ?? -2.5;
  const t = Math.min(1, Math.max(0, (y - y0) / (n.h - y0)));
  const prof: [number, number][] = n.flat
    ? [[0, 1.3], [0.3, 1.04], [0.62, 0.92], [0.86, 1.02], [0.96, 1.04], [1, 0.96]]
    : [[0, 1.34], [0.22, 1.02], [0.55, 0.86], [0.78, 0.94], [0.9, 0.82], [0.96, 0.68], [1, 0.46]];
  let p = prof[prof.length - 1]![1];
  for (let i = 1; i < prof.length; i++)
    if (t <= prof[i]![0]) {
      const [t0, r0] = prof[i - 1]!;
      const [t1, r1] = prof[i]!;
      p = r0 + ((r1 - r0) * (t - t0)) / (t1 - t0);
      break;
    }
  const s = (n.seed ?? 1) * 7.13 + n.x * 0.37 + n.z * 0.91;
  const cx = Math.cos(a);
  const sx = Math.sin(a);
  // broad lobes, narrow vertical clefts, horizontal beds
  const lobes = noise(cx * 1.4 + s, sx * 1.4 + y * 0.12) * 0.24;
  const cleft = Math.pow(1 - Math.abs(noise(cx * 3.6 + s, sx * 3.6 + y * 0.05)), 5) * 0.22;
  const bed = (hash(Math.floor(y * 0.75 + noise(a * 1.3, s) * 0.8), s) - 0.5) * 0.13;
  let r = n.r * p * (1 + lobes - cleft + bed);
  if (n.face !== undefined) {
    const d = Math.atan2(sx, cx);
    if (Math.abs(d) < 1.25) r = Math.min(r, (n.face + noise(sx * 5 + s, y * 0.5) * 0.18) / Math.cos(d));
  }
  return r;
}

export function at(n: Needle, a: number, y: number, out = 0): [number, number, number] {
  const r = radius(n, a, y) + out;
  const y0 = n.y0 ?? -2.5;
  const t = Math.max(0, (y - y0) / (n.h - y0));
  return [n.x + Math.sin(a) * r + (n.lean?.[0] ?? 0) * t, y, n.z + Math.cos(a) * r + (n.lean?.[1] ?? 0) * t];
}

export class Karst {
  private pos: number[] = [];
  private col: number[] = [];
  private nor: number[] = [];
  private c = new Color();
  private r = mulberry(91);

  add(n: Needle, near: boolean): void {
    const y0 = n.y0 ?? -2.5;
    const sides = near ? Math.min(46, Math.round(16 + n.r * 6)) : 8;
    const rows = near ? Math.min(48, Math.max(8, Math.round((n.h - y0) * 1.7))) : 5;
    const s = (n.seed ?? 1) * 3.7 + n.x;
    const P: [number, number, number][][] = [];
    for (let j = 0; j <= rows; j++) {
      const y = y0 + ((n.h - y0) * j) / rows;
      const ring: [number, number, number][] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const jag = j === rows && !n.flat ? noise(a * 3 + s, 1) * n.r * 0.25 : 0;
        const p = at(n, a, y);
        p[1] += jag;
        ring.push(p);
      }
      P.push(ring);
    }
    // one colour per grid point, so that the strokes run softly from facet to facet
    const C: Color[][] = [];
    for (let j = 0; j <= rows; j++) {
      const y = y0 + ((n.h - y0) * j) / rows;
      const t = (y - y0) / (n.h - y0);
      const row: Color[] = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const u = Math.sin(a / 2) * n.r * 4;
        const streak = noise(u * 1.5 + s, y * 0.09) * 0.75 + noise(u * 3.4 + s, y * 0.2) * 0.35;
        const bed = hash(Math.floor(y * 0.9 + noise(u * 0.4, s) * 1.2), s) - 0.5;
        const dry = noise(u * 0.5 - s, y * 0.22);
        let v = 0.66 + streak * 0.42 + bed * 0.1 + dry * 0.18;
        v -= Math.max(0, t - 0.8) * 1.2;
        this.tone(v);
        // moss on the ledges and under the crown
        const ledge = radius(n, a, y - 0.5) - radius(n, a, y + 0.5);
        if (ledge > 0.16 * Math.min(2, n.r * 0.5) || (t > 0.88 && noise(u, y) > -0.3)) this.c.lerp(MOSS, 0.65);
        this.c.lerp(MIST, Math.min(1, Math.max(0, (4.2 - y) / 5)) * 0.85);
        row.push(this.c.clone());
      }
      C.push(row);
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides;
        this.quad([P[j]![i]!, P[j]![k]!, P[j + 1]![k]!, P[j + 1]![i]!], [C[j]![i]!, C[j]![k]!, C[j + 1]![k]!, C[j + 1]![i]!], [n.x, n.z]);
      }
    const top = P[rows]!;
    const mid: [number, number, number] = [n.x + (n.lean?.[0] ?? 0), n.h + (n.flat ? 0 : n.r * 0.3), n.z + (n.lean?.[1] ?? 0)];
    for (let i = 0; i < sides; i++) {
      this.c.set(n.flat ? '#5e6055' : '#343c2f');
      this.c.multiplyScalar(0.85 + this.r() * 0.3);
      this.tri(mid, top[i]!, top[(i + 1) % sides]!);
    }
  }

  private tone(v: number): void {
    const f = Math.min(0.999, Math.max(0, v)) * (TONES.length - 1);
    const i = Math.floor(f);
    this.c.copy(TONES[i]!).lerp(TONES[i + 1]!, f - i);
  }

  private quad(p: [number, number, number][], c: Color[], axis: [number, number]): void {
    for (const ids of [[0, 1, 2], [0, 2, 3]]) this.tri(p[ids[0]!]!, p[ids[1]!]!, p[ids[2]!]!, ids.map((i) => c[i]!), axis);
  }

  /** With `axis` the facet normal is bent towards the round of the column, which softens the edges. */
  private tri(a: [number, number, number], b: [number, number, number], c: [number, number, number], cols?: Color[], axis?: [number, number]): void {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    [a, b, c].forEach((p, i) => {
      let x = nx;
      let y = ny;
      let z = nz;
      if (axis) {
        const d = Math.hypot(p[0] - axis[0], p[2] - axis[1]) || 1;
        x = nx * 0.55 + ((p[0] - axis[0]) / d) * 0.45;
        z = nz * 0.55 + ((p[2] - axis[1]) / d) * 0.45;
        const m = Math.hypot(x, y, z) || 1;
        x /= m;
        y /= m;
        z /= m;
      }
      const col = cols?.[i] ?? this.c;
      this.pos.push(...p);
      this.nor.push(x, y, z);
      this.col.push(col.r, col.g, col.b);
    });
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('glow', new BufferAttribute(new Float32Array(this.pos.length / 3), 1));
    g.computeBoundingSphere();
    return g;
  }
}
