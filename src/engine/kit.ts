import { BufferAttribute, BufferGeometry, Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { mulberry, tileNoise } from './noise';

export interface Part {
  /** colour, overrides the kit's current one */
  c?: string;
  x?: number;
  y?: number;
  z?: number;
  /** rotation in degrees */
  rx?: number;
  ry?: number;
  rz?: number;
  /** uniform scale */
  s?: number;
  /** 0..n, how much this part shines on its own */
  glow?: number;
  /** darkening towards the bottom, 0 = none, default 0.3. Fakes contact shadow */
  ao?: number;
  /** second colour at the upper end, blends in from the bottom */
  tip?: string;
}

type P2 = readonly [number, number];
export type P3 = readonly [number, number, number];

const D = Math.PI / 180;

/**
 * Builds one mesh out of simple parts with colours per vertex. All parts stand on y = 0 and are
 * centred in x/z unless noted. Use `at()` for nested placement.
 *
 *   const k = new Kit('#8d8270');
 *   k.box(4, 2, 3).roof(4.6, 1.6, 3.6, { c: '#5b2f22', y: 2 });
 *   k.at({ x: 5, ry: 30 }, () => k.cyl(1, 1.2, 5));
 */
export class Kit {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private glo: number[] = [];
  private stack: Matrix4[] = [new Matrix4()];
  private cur: Color;
  private m = new Matrix4();
  private q = new Quaternion();
  private e = new Euler();
  private t1 = new Vector3();
  private t2 = new Vector3();
  private t3 = new Vector3();
  private n = new Vector3();

  constructor(color = '#9a9184') {
    this.cur = new Color(color);
  }

  color(c: string): this {
    this.cur.set(c);
    return this;
  }

  /** Everything added inside fn is placed relative to p. */
  at(p: Part, fn: (k: this) => void): this {
    this.stack.push(this.stack[this.stack.length - 1]!.clone().multiply(this.local(p)));
    fn(this);
    this.stack.pop();
    return this;
  }

  /** Repeat n times around the centre at radius r, each copy facing outwards. */
  ring(n: number, r: number, fn: (k: this, i: number) => void, start = 0, sweep = 360): this {
    for (let i = 0; i < n; i++) {
      const a = start + (sweep / (sweep >= 360 ? n : Math.max(1, n - 1))) * i;
      this.at({ x: Math.sin(a * D) * r, z: Math.cos(a * D) * r, ry: a }, (k) => fn(k, i));
    }
    return this;
  }

  private local(p: Part): Matrix4 {
    this.e.set((p.rx ?? 0) * D, (p.ry ?? 0) * D, (p.rz ?? 0) * D, 'YXZ');
    this.q.setFromEuler(this.e);
    const s = p.s ?? 1;
    return new Matrix4().compose(new Vector3(p.x ?? 0, p.y ?? 0, p.z ?? 0), this.q, new Vector3(s, s, s));
  }

  /** Adds raw triangles: flat list of points, three per triangle. Normals are computed unless given. */
  tris(pts: readonly P3[], o: Part = {}, normals?: readonly P3[]): this {
    this.m.copy(this.stack[this.stack.length - 1]!).multiply(this.local(o));
    const c = o.c ? new Color(o.c) : this.cur;
    const tip = o.tip ? new Color(o.tip) : null;
    const ao = o.ao ?? 0.3;
    let lo = 1e9;
    let hi = -1e9;
    for (const p of pts) {
      lo = Math.min(lo, p[1]);
      hi = Math.max(hi, p[1]);
    }
    const span = Math.max(1e-4, hi - lo);
    for (let i = 0; i < pts.length; i += 3) {
      const a = this.t1.set(...(pts[i]! as [number, number, number])).applyMatrix4(this.m);
      const b = this.t2.set(...(pts[i + 1]! as [number, number, number])).applyMatrix4(this.m);
      const d = this.t3.set(...(pts[i + 2]! as [number, number, number])).applyMatrix4(this.m);
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const uz = b.z - a.z;
      const vx = d.x - a.x;
      const vy = d.y - a.y;
      const vz = d.z - a.z;
      const fx = uy * vz - uz * vy;
      const fy = uz * vx - ux * vz;
      const fz = ux * vy - uy * vx;
      const l = Math.hypot(fx, fy, fz) || 1;
      this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
      for (let k = 0; k < 3; k++) {
        if (normals) {
          this.n.set(...(normals[i + k]! as [number, number, number])).transformDirection(this.m);
          this.nor.push(this.n.x, this.n.y, this.n.z);
        } else this.nor.push(fx / l, fy / l, fz / l);
        const up = (pts[i + k]![1] - lo) / span;
        const f = 1 - ao * (1 - Math.min(1, up / 0.55));
        if (tip) this.col.push((c.r + (tip.r - c.r) * up) * f, (c.g + (tip.g - c.g) * up) * f, (c.b + (tip.b - c.b) * up) * f);
        else this.col.push(c.r * f, c.g * f, c.b * f);
        this.glo.push(o.glow ?? 0);
      }
    }
    return this;
  }

  /** Flat polygon given counter-clockwise as seen from outside. */
  face(pts: readonly P3[], o: Part = {}): this {
    const t: P3[] = [];
    for (let i = 1; i < pts.length - 1; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
    return this.tris(t, o);
  }

  private hull(rings: readonly (readonly P3[])[], o: Part, cap0 = true, cap1 = true): this {
    const t: P3[] = [];
    for (let r = 0; r < rings.length - 1; r++) {
      const a = rings[r]!;
      const b = rings[r + 1]!;
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        t.push(a[i]!, a[j]!, b[j]!, a[i]!, b[j]!, b[i]!);
      }
    }
    const fan = (r: readonly P3[], flip: boolean) => {
      for (let i = 1; i < r.length - 1; i++) flip ? t.push(r[0]!, r[i + 1]!, r[i]!) : t.push(r[0]!, r[i]!, r[i + 1]!);
    };
    if (cap0) fan(rings[0]!, true);
    if (cap1) fan(rings[rings.length - 1]!, false);
    return this.tris(t, o);
  }

  /** Box. `top` scales the upper face (0.8 = tapered). */
  box(w: number, h: number, d: number, o: Part & { top?: number } = {}): this {
    const k = o.top ?? 1;
    const r = (f: number, y: number): P3[] => [
      [(-w / 2) * f, y, (d / 2) * f],
      [(w / 2) * f, y, (d / 2) * f],
      [(w / 2) * f, y, (-d / 2) * f],
      [(-w / 2) * f, y, (-d / 2) * f],
    ];
    return this.hull([r(1, 0), r(k, h)], o);
  }

  /** Gabled roof, ridge along x. */
  roof(w: number, h: number, d: number, o: Part & { hip?: number } = {}): this {
    const a = w / 2;
    const b = d / 2;
    const r = a - (o.hip ?? 0) * a;
    const A: P3 = [-a, 0, b];
    const B: P3 = [a, 0, b];
    const C: P3 = [a, 0, -b];
    const E: P3 = [-a, 0, -b];
    const R: P3 = [-r, h, 0];
    const S: P3 = [r, h, 0];
    return this.tris([A, B, S, A, S, R, C, E, R, C, R, S, B, C, S, E, A, R, A, E, C, A, C, B], { ao: 0, ...o });
  }

  /** Pyramid / spire with n sides. */
  spire(r: number, h: number, n = 4, o: Part = {}): this {
    const t: P3[] = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const b = ((i + 1.5) / n) * Math.PI * 2;
      const p: P3 = [Math.sin(a) * r, 0, Math.cos(a) * r];
      const q: P3 = [Math.sin(b) * r, 0, Math.cos(b) * r];
      t.push(p, q, [0, h, 0], q, p, [0, 0, 0]);
    }
    return this.tris(t, { ao: 0.12, ...o });
  }

  /** Cylinder or truncated cone. `smooth: false` shows the facets. */
  cyl(rTop: number, rBot: number, h: number, o: Part & { n?: number; smooth?: boolean; open?: boolean } = {}): this {
    return this.lathe([[rBot, 0], [rTop, h]], o);
  }

  cone(r: number, h: number, o: Part & { n?: number; smooth?: boolean } = {}): this {
    return this.lathe([[r, 0], [0.0001, h]], o);
  }

  /** Turned shape: profile as [radius, height] from bottom to top. */
  lathe(profile: readonly P2[], o: Part & { n?: number; smooth?: boolean; open?: boolean; sweep?: number } = {}): this {
    const n = o.n ?? 14;
    const sweep = ((o.sweep ?? 360) / 360) * Math.PI * 2;
    const t: P3[] = [];
    const nn: P3[] = [];
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, y0] = profile[k]!;
      const [r1, y1] = profile[k + 1]!;
      const l = Math.hypot(r1 - r0, y1 - y0) || 1;
      const ny = (r0 - r1) / l;
      const nr = (y1 - y0) / l;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * sweep;
        const b = ((i + 1) / n) * sweep;
        const m = (a + b) / 2;
        const p = (r: number, y: number, w: number): P3 => [Math.sin(w) * r, y, Math.cos(w) * r];
        const v = (w: number): P3 => [Math.sin(w) * nr, ny, Math.cos(w) * nr];
        t.push(p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r0, y0, a), p(r1, y1, b), p(r1, y1, a));
        const sm = o.smooth ?? n > 9;
        const va = sm ? v(a) : v(m);
        const vb = sm ? v(b) : v(m);
        nn.push(va, vb, vb, va, vb, va);
      }
    }
    if (!o.open) {
      const cap = (r: number, y: number, up: boolean) => {
        if (r < 0.001) return;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * sweep;
          const b = ((i + 1) / n) * sweep;
          const p: P3 = [Math.sin(a) * r, y, Math.cos(a) * r];
          const q: P3 = [Math.sin(b) * r, y, Math.cos(b) * r];
          up ? t.push([0, y, 0], p, q) : t.push([0, y, 0], q, p);
          const v: P3 = [0, up ? 1 : -1, 0];
          nn.push(v, v, v);
        }
      };
      cap(profile[0]![0], profile[0]![1], false);
      cap(profile[profile.length - 1]![0], profile[profile.length - 1]![1], true);
    }
    return this.tris(t, o, nn);
  }

  /** Sphere, `squash` flattens it, `half` keeps the upper part (dome). */
  ball(r: number, o: Part & { n?: number; squash?: number; half?: boolean } = {}): this {
    const n = o.n ?? 16;
    const rows = Math.max(3, Math.round(n / 2));
    const p: P2[] = [];
    const from = o.half ? 0 : -Math.PI / 2;
    for (let i = 0; i <= rows; i++) {
      const a = from + ((Math.PI / 2 - from) * i) / rows;
      p.push([Math.max(0.0001, Math.cos(a) * r), Math.sin(a) * r * (o.squash ?? 1) + (o.half ? 0 : r * (o.squash ?? 1))]);
    }
    return this.lathe(p, { ...o, n, smooth: true });
  }

  /**
   * Bumpy crown of leaves with soft shading, bottom at y = 0. Give the mesh `leaf: 1` for frayed edges.
   * `n` 0 = 20, 1 = 80, 2 = 320 triangles.
   */
  crown(r: number, o: Part & { n?: 0 | 1 | 2; squash?: number; lumps?: number; seed?: number } = {}): this {
    const nz = tileNoise((o.seed ?? 1) * 7 + 3);
    const sq = o.squash ?? 0.85;
    const k = o.lumps ?? 0.34;
    const at = (d: P3): P3 => {
      const e = 1 + k * (nz(d[0] * 1.6 + 7.3, d[1] * 1.6 + d[2] * 1.1 + 11.1, 64) + 0.5 * nz(d[2] * 3.1 + 21, d[0] * 3.1 + d[1] * 2 + 31, 64));
      return [d[0] * r * e, (d[1] * e + 1) * r * sq, d[2] * r * e];
    };
    const t: P3[] = [];
    const nn: P3[] = [];
    for (const [a, b, c] of icosphere(o.n ?? 1)) {
      t.push(at(a), at(b), at(c));
      // rounded normals, tilted up a little: reads as one soft mass
      for (const v of [a, b, c]) nn.push([v[0], v[1] + 0.22, v[2]]);
    }
    return this.tris(t, { ao: 0.5, ...o }, nn);
  }

  /** Lumpy boulder. */
  rock(r: number, o: Part & { seed?: number; squash?: number; rough?: number } = {}): this {
    const nz = tileNoise((o.seed ?? 1) * 13 + 5);
    const n = 9;
    const rows = 6;
    const v = (i: number, j: number): P3 => {
      const a = (i / n) * Math.PI * 2;
      const b = -Math.PI / 2 + (Math.PI * j) / rows;
      const x = Math.cos(b) * Math.sin(a);
      const y = Math.sin(b);
      const z = Math.cos(b) * Math.cos(a);
      const k = r * (1 + (nz(x * 1.7 + 9, z * 1.7 + y * 1.3 + 9, 64) + 0.4 * nz(x * 4 + 20, z * 4 + y * 3, 64)) * (o.rough ?? 0.45));
      return [x * k, y * k * (o.squash ?? 0.8) + r * 0.35, z * k];
    };
    const t: P3[] = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const a = v(i, j);
        const b = v(i + 1, j);
        const c = v(i + 1, j + 1);
        const d = v(i, j + 1);
        if (j > 0) t.push(a, b, c);
        if (j < rows - 1 || j === 0) t.push(a, c, d);
      }
    return this.tris(t, o);
  }

  /** Extrudes a flat outline (x, y) by `d` along z, centred. */
  extrude(shape: readonly P2[], d: number, o: Part = {}): this {
    let area = 0;
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i]!;
      const b = shape[(i + 1) % shape.length]!;
      area += a[0] * b[1] - b[0] * a[1];
    }
    const s = area < 0 ? [...shape].reverse() : shape;
    const t: P3[] = [];
    for (const [a, b, c] of earcut(s)) {
      t.push([s[a]![0], s[a]![1], d / 2], [s[b]![0], s[b]![1], d / 2], [s[c]![0], s[c]![1], d / 2]);
      t.push([s[a]![0], s[a]![1], -d / 2], [s[c]![0], s[c]![1], -d / 2], [s[b]![0], s[b]![1], -d / 2]);
    }
    for (let i = 0; i < s.length; i++) {
      const p = s[i]!;
      const q = s[(i + 1) % s.length]!;
      t.push([p[0], p[1], d / 2], [p[0], p[1], -d / 2], [q[0], q[1], -d / 2], [p[0], p[1], d / 2], [q[0], q[1], -d / 2], [q[0], q[1], d / 2]);
    }
    return this.tris(t, o);
  }

  /** Extrudes a ground plan (x, z) upwards by h. */
  slab(plan: readonly P2[], h: number, o: Part = {}): this {
    let area = 0;
    for (let i = 0; i < plan.length; i++) {
      const a = plan[i]!;
      const b = plan[(i + 1) % plan.length]!;
      area += a[0] * b[1] - b[0] * a[1];
    }
    // counter-clockwise seen from above (x right, z towards the viewer)
    const s = area > 0 ? [...plan].reverse() : plan;
    const t: P3[] = [];
    for (const [a, b, c] of earcut(s.map((p) => [p[0], -p[1]] as P2))) t.push([s[a]![0], h, s[a]![1]], [s[b]![0], h, s[b]![1]], [s[c]![0], h, s[c]![1]]);
    for (let i = 0; i < s.length; i++) {
      const p = s[i]!;
      const q = s[(i + 1) % s.length]!;
      t.push([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], 0, p[1]], [q[0], h, q[1]], [p[0], h, p[1]]);
    }
    return this.tris(t, o);
  }

  /** Round pipe, rope, branch or tentacle along points. `r` may taper via a function of 0..1. */
  tube(path: readonly P3[], r: number | ((t: number) => number), o: Part & { n?: number } = {}): this {
    const n = o.n ?? 6;
    const rr = typeof r === 'number' ? () => r : r;
    const rings: P3[][] = [];
    const nrm: P3[][] = [];
    let ux = 0;
    let uy = 1;
    let uz = 0;
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)]!;
      const b = path[Math.min(path.length - 1, i + 1)]!;
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      let tz = b[2] - a[2];
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      if (i === 0 && Math.abs(ty) > 0.9) {
        ux = 1;
        uy = 0;
      }
      const dot = ux * tx + uy * ty + uz * tz;
      ux -= dot * tx;
      uy -= dot * ty;
      uz -= dot * tz;
      const m = Math.hypot(ux, uy, uz) || 1;
      ux /= m;
      uy /= m;
      uz /= m;
      const bx = ty * uz - tz * uy;
      const by = tz * ux - tx * uz;
      const bz = tx * uy - ty * ux;
      const R = Math.max(0.0001, rr(path.length > 1 ? i / (path.length - 1) : 0));
      const ring: P3[] = [];
      const nr: P3[] = [];
      for (let k = 0; k < n; k++) {
        const w = (k / n) * Math.PI * 2;
        const c = Math.cos(w);
        const s = Math.sin(w);
        const N: P3 = [ux * c + bx * s, uy * c + by * s, uz * c + bz * s];
        nr.push(N);
        ring.push([path[i]![0] + N[0] * R, path[i]![1] + N[1] * R, path[i]![2] + N[2] * R]);
      }
      rings.push(ring);
      nrm.push(nr);
    }
    const t: P3[] = [];
    const nn: P3[] = [];
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        t.push(rings[i]![k]!, rings[i]![j]!, rings[i + 1]![j]!, rings[i]![k]!, rings[i + 1]![j]!, rings[i + 1]![k]!);
        nn.push(nrm[i]![k]!, nrm[i]![j]!, nrm[i + 1]![j]!, nrm[i]![k]!, nrm[i + 1]![j]!, nrm[i + 1]![k]!);
      }
    return this.tris(t, { ao: 0, ...o }, nn);
  }

  /** Straight beam between two points. */
  beam(a: P3, b: P3, w: number, o: Part = {}): this {
    return this.tube([a, b], w / 2, { n: 4, ...o });
  }

  /** Ring, arch or gate: torus standing upright. `arc` in degrees. */
  hoop(r: number, thick: number, o: Part & { arc?: number; n?: number } = {}): this {
    const n = o.n ?? 20;
    const arc = (o.arc ?? 360) * D;
    const p: P3[] = [];
    for (let i = 0; i <= n; i++) {
      const a = -arc / 2 + Math.PI / 2 + (arc * i) / n;
      p.push([Math.cos(a) * r, Math.sin(a) * r + (arc >= Math.PI * 1.99 ? r : 0), 0]);
    }
    return this.tube(p, thick, { n: 6, ...o });
  }

  /** East Asian roof with upswept corners. */
  eaves(w: number, h: number, d: number, o: Part & { curl?: number; ridge?: number } = {}): this {
    const a = w / 2;
    const b = d / 2;
    const curl = o.curl ?? h * 0.32;
    const rid = (o.ridge ?? 0.42) * a;
    const n = 6;
    // height profile of the slope is concave
    const y = (t: number) => h * (1 - t) ** 1.7;
    const t: P3[] = [];
    const P = (u: number, v: number): P3 => {
      // u -1..1 along the edge, v 0 ridge .. 1 eave; long side faces +z
      const cornerLift = curl * Math.abs(u) ** 5 * v ** 3;
      return [u * (rid + (a - rid) * v), y(v) + cornerLift, b * v];
    };
    const Q = (u: number, v: number): P3 => {
      const cornerLift = curl * Math.abs(u) ** 5 * v ** 3;
      return [rid + (a - rid) * v, y(v) + cornerLift, -u * b * v];
    };
    for (const sgn of [1, -1])
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
          const u0 = -1 + (2 * i) / n;
          const u1 = -1 + (2 * (i + 1)) / n;
          const v0 = j / 4;
          const v1 = (j + 1) / 4;
          for (const F of [P, Q]) {
            const m = (p: P3): P3 => [p[0] * sgn, p[1], p[2] * sgn];
            const A = m(F(u0, v0));
            const B = m(F(u1, v0));
            const C = m(F(u1, v1));
            const E = m(F(u0, v1));
            t.push(E, C, B, E, B, A);
          }
        }
    // underside
    const e = 0.04 * h;
    t.push([-a, e, b], [-a, e, -b], [a, e, -b], [-a, e, b], [a, e, -b], [a, e, b]);
    return this.tris(t, { ao: 0, ...o });
  }

  /** Battlements around a closed or open ground path. */
  wall(path: readonly P2[], h: number, thick: number, o: Part & { merlon?: number; closed?: boolean } = {}): this {
    const n = path.length - (o.closed ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const a = path[i]!;
      const b = path[(i + 1) % path.length]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / D;
      this.at({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: o.y ?? 0, ry }, (k) => {
        k.box(len + thick, h, thick, { c: o.c, glow: o.glow });
        const m = o.merlon ?? thick * 0.9;
        if (m > 0) {
          const c = Math.max(1, Math.round(len / (m * 2)));
          for (let j = 0; j < c; j++) k.box(m, m * 0.9, thick * 0.4, { c: o.c, x: -len / 2 + ((j + 0.5) * len) / c, y: h, z: thick * 0.3, ao: 0 });
        }
      });
    }
    return this;
  }

  /** Round or square tower with optional battlements and roof. */
  tower(r: number, h: number, o: Part & { n?: number; roof?: number; roofC?: string; merlons?: number; flare?: number } = {}): this {
    return this.at(o, (k) => {
      const n = o.n ?? 12;
      const fl = o.flare ?? 1.18;
      k.lathe([[r * 1.12, 0], [r, h * 0.12], [r * 0.94, h * 0.84], [r * fl, h * 0.9], [r * fl, h]], { c: o.c, n, smooth: n > 8 });
      if (o.merlons) k.ring(o.merlons, r * fl * 0.88, (q) => q.box(((r * 6.28) / o.merlons!) * 0.55, r * 0.34, r * 0.26, { c: o.c, y: h, ao: 0 }));
      if (o.roof) k.cone(r * fl * 1.12, o.roof, { c: o.roofC ?? '#4a3a34', y: h, n, smooth: n > 8 });
    });
  }

  /** Small lit openings on a w x h facade facing +z. */
  windows(w: number, h: number, cols: number, rows: number, o: Part & { size?: number } = {}): this {
    const s = o.size ?? Math.min((w / cols) * 0.42, (h / rows) * 0.5);
    return this.at(o, (k) => {
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const x = -w / 2 + ((i + 0.5) * w) / cols;
          const y = ((j + 0.5) * h) / rows;
          k.tris(
            [[x - s / 2, y - s * 0.8, 0], [x + s / 2, y - s * 0.8, 0], [x + s / 2, y + s * 0.8, 0], [x - s / 2, y - s * 0.8, 0], [x + s / 2, y + s * 0.8, 0], [x - s / 2, y + s * 0.8, 0]],
            { c: o.c ?? '#ffb35c', glow: o.glow ?? 1, ao: 0 },
          );
        }
    });
  }

  /** Merges another kit's result, tinted by nothing. */
  add(g: BufferGeometry | Kit, o: Part = {}): this {
    if (g instanceof Kit) g = g.build();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const c = g.getAttribute('color') as BufferAttribute | undefined;
    const w = g.getAttribute('glow') as BufferAttribute | undefined;
    this.m.copy(this.stack[this.stack.length - 1]!).multiply(this.local(o));
    const ix = g.index;
    const count = ix ? ix.count : p.count;
    for (let k = 0; k < count; k++) {
      const i = ix ? ix.getX(k) : k;
      this.t1.fromBufferAttribute(p, i).applyMatrix4(this.m);
      this.n.fromBufferAttribute(n, i).transformDirection(this.m);
      this.pos.push(this.t1.x, this.t1.y, this.t1.z);
      this.nor.push(this.n.x, this.n.y, this.n.z);
      if (c) this.col.push(c.getX(i), c.getY(i), c.getZ(i));
      else this.col.push(this.cur.r, this.cur.g, this.cur.b);
      this.glo.push(w ? w.getX(i) : 0);
    }
    return this;
  }

  get triangles(): number {
    return this.pos.length / 9;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('glow', new BufferAttribute(new Float32Array(this.glo), 1));
    g.computeBoundingSphere();
    return g;
  }
}

const ico = new Map<number, [P3, P3, P3][]>();
function icosphere(level: number): [P3, P3, P3][] {
  const known = ico.get(level);
  if (known) return known;
  const unit = (v: P3): P3 => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  let out: [P3, P3, P3][];
  if (level === 0) {
    const t = (1 + Math.sqrt(5)) / 2;
    const v = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as P3[]).map(unit);
    const f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
    out = [];
    for (let i = 0; i < f.length; i += 3) out.push([v[f[i]!]!, v[f[i + 1]!]!, v[f[i + 2]!]!]);
  } else {
    out = [];
    const mid = (a: P3, b: P3) => unit([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    for (const [a, b, c] of icosphere(level - 1)) {
      const x = mid(a, b);
      const y = mid(b, c);
      const z = mid(c, a);
      out.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
    }
  }
  ico.set(level, out);
  return out;
}

/** Ear clipping for small counter-clockwise outlines. */
function earcut(s: readonly P2[]): [number, number, number][] {
  const ix = s.map((_, i) => i);
  const out: [number, number, number][] = [];
  const cr = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (ix.length > 3 && guard++ < 2000) {
    let cut = false;
    for (let i = 0; i < ix.length; i++) {
      const a = ix[(i + ix.length - 1) % ix.length]!;
      const b = ix[i]!;
      const c = ix[(i + 1) % ix.length]!;
      if (cr(s[a]!, s[b]!, s[c]!) <= 1e-9) continue;
      let ok = true;
      for (const p of ix) {
        if (p === a || p === b || p === c) continue;
        if (cr(s[a]!, s[b]!, s[p]!) >= 0 && cr(s[b]!, s[c]!, s[p]!) >= 0 && cr(s[c]!, s[a]!, s[p]!) >= 0) {
          ok = false;
          break;
        }
      }
      if (ok) {
        out.push([a, b, c]);
        ix.splice(i, 1);
        cut = true;
        break;
      }
    }
    if (!cut) break;
  }
  if (ix.length === 3) out.push([ix[0]!, ix[1]!, ix[2]!]);
  return out;
}

export { mulberry };
