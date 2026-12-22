import { BufferAttribute, BufferGeometry, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, RedFormat, ShaderMaterial, UnsignedByteType, Vector2, type IUniform } from 'three';

/** The printed sheet the worlds lie on. */
export interface Sheet {
  /** north-west corner */
  x: number;
  z: number;
  w: number;
  h: number;
  /** side of a square of the search grid */
  cell: number;
}

/** Lettering that lies on the water like on an old chart. */
export interface ChartText {
  text: string;
  /** css font without the size, e.g. "italic 400 $ Grenze"; $ marks where the size goes */
  font: string;
  /** size in map units */
  size: number;
  /** two points for a straight line, three for a bent one (quadratic) */
  path: [number, number][];
  /** 'spread' lets the letters out over the whole path, as on old maps */
  align?: 'start' | 'middle' | 'spread';
  /** extra space between letters in em, ignored when spread */
  spacing?: number;
  color?: string;
  alpha?: number;
  /** camera distances between which it can be read */
  from?: number;
  to?: number;
}

const VERT = /* glsl */ `
attribute vec4 tint;
attribute vec2 range;
uniform float uDist;
varying vec2 vUv;
varying vec4 vC;
varying vec2 vP;
void main() {
  vUv = uv;
  vP = position.xz;
  vC = tint;
  vC.a *= smoothstep(range.x * 0.7, range.x, uDist) * (1.0 - smoothstep(range.y, range.y * 1.35, uDist));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D uGlyphs;
uniform float uFade;
uniform float uDraw;
uniform vec2 uFrom;
varying vec2 vUv;
varying vec4 vC;
varying vec2 vP;
void main() {
  float a = texture2D(uGlyphs, vUv, -0.6).r;
  float r = distance(vP, uFrom);
  float front = clamp(uDraw * 0.16, 3.0, 90.0);
  a *= vC.a * uFade * smoothstep(uDraw - front * 0.45, uDraw - front * 1.9, r);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vC.rgb, a);
}`;

interface Glyph {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  /** box around the pen position, in em */
  l: number;
  t: number;
  r: number;
  b: number;
}

const PX = 168;
const PAD = 7;
const SIDE = 2048;

/** Rasterises every letter that occurs once into a single-channel texture. */
class GlyphAtlas {
  readonly glyphs = new Map<string, Glyph>();
  private c = document.createElement('canvas');
  private g: CanvasRenderingContext2D;
  private x = 16;
  private y = 2;
  private row = 12;

  constructor() {
    this.c.width = this.c.height = SIDE;
    this.g = this.c.getContext('2d', { willReadFrequently: true })!;
    this.g.fillStyle = '#fff';
    this.g.textBaseline = 'alphabetic';
    // one solid patch for lines and shapes
    this.g.fillRect(0, 0, 12, 12);
  }

  private face(font: string): void {
    const f = font.replace('$', `${PX}px`);
    if (this.g.font !== f) this.g.font = f;
  }

  add(font: string, ch: string): Glyph {
    const key = font + ch;
    const have = this.glyphs.get(key);
    if (have) return have;
    this.face(font);
    const m = this.g.measureText(ch);
    const l = Math.ceil(m.actualBoundingBoxLeft) + PAD;
    const r = Math.ceil(m.actualBoundingBoxRight) + PAD;
    const t = Math.ceil(m.actualBoundingBoxAscent) + PAD;
    const b = Math.ceil(m.actualBoundingBoxDescent) + PAD;
    const w = Math.max(1, l + r);
    const h = Math.max(1, t + b);
    if (this.x + w > SIDE) {
      this.x = 2;
      this.y += this.row + 2;
      this.row = 0;
    }
    this.g.fillText(ch, this.x + l, this.y + t);
    const gl = { u0: this.x / SIDE, v0: this.y / SIDE, u1: (this.x + w) / SIDE, v1: (this.y + h) / SIDE, l: l / PX, r: r / PX, t: t / PX, b: b / PX };
    this.glyphs.set(key, gl);
    this.x += w + 2;
    this.row = Math.max(this.row, h);
    return gl;
  }

  /** Pen positions of the letters in em, kerning included. */
  advances(font: string, text: string): number[] {
    this.face(font);
    const out = [0];
    for (let i = 1; i <= text.length; i++) out.push(this.g.measureText(text.slice(0, i)).width / PX);
    return out;
  }

  texture(aniso: number): DataTexture {
    const rows = Math.min(SIDE, 2 ** Math.ceil(Math.log2(this.y + this.row + 4)));
    const src = this.g.getImageData(0, 0, SIDE, rows).data;
    const d = new Uint8Array(SIDE * rows);
    for (let i = 0; i < d.length; i++) d[i] = src[i * 4 + 3]!;
    for (const g of this.glyphs.values()) {
      g.v0 *= SIDE / rows;
      g.v1 *= SIDE / rows;
    }
    this.solidV = (6 / rows) as number;
    const t = new DataTexture(d, SIDE, rows, RedFormat, UnsignedByteType);
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    this.c.width = this.c.height = 1;
    return t;
  }
  solidV = 0;
}

type P = [number, number];

/**
 * Everything printed on the water: names of the seas, the frame with its search grid, the compass rose and
 * its rhumb lines. One mesh, one draw call.
 */
export class ChartInk {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private pos: number[] = [];
  private uv: number[] = [];
  private tint: number[] = [];
  private range: number[] = [];
  private index: number[] = [];
  private col = new Color();

  constructor(sheet: Sheet, texts: ChartText[], rose: { x: number; z: number; r: number }, o: { aniso: number; letters: string; numbers: string }) {
    const atlas = new GlyphAtlas();
    const all = [...texts, ...labels(sheet, o.letters), ...roseLetters(rose, o.numbers)];
    for (const t of all) for (const ch of t.text) if (ch !== ' ') atlas.add(t.font, ch);
    const placed = all.map((t) => ({ t, adv: atlas.advances(t.font, t.text) }));
    const tex = atlas.texture(o.aniso);
    this.solid = [6 / SIDE, atlas.solidV];
    this.rhumbs(sheet, rose);
    this.frame(sheet);
    this.rose(rose);
    for (const { t, adv } of placed) this.write(t, adv, atlas);

    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('tint', new BufferAttribute(new Float32Array(this.tint), 4));
    g.setAttribute('range', new BufferAttribute(new Float32Array(this.range), 2));
    g.setIndex(this.pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(this.index), 1) : new BufferAttribute(new Uint16Array(this.index), 1));
    const mat = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: { uGlyphs: { value: tex }, uFade: { value: 1 }, uDist: { value: 600 }, uDraw: { value: 1e5 }, uFrom: { value: new Vector2() } },
    });
    this.mesh = new Mesh(g, mat);
    this.mesh.name = 'chart-ink';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.pos = this.uv = this.tint = this.range = this.index = [];
  }

  update(dist: number, fade: number, draw: number): void {
    const u = this.mesh.material.uniforms as Record<'uDist' | 'uFade' | 'uDraw', IUniform<number>>;
    u.uDist.value = dist;
    u.uFade.value = fade;
    u.uDraw.value = draw;
    this.mesh.visible = fade > 0.003;
  }

  // --------------------------------------------------------------- drawing

  private solid: P = [0, 0];
  private pen = { r: 1, g: 1, b: 1, a: 1, from: 0, to: 1e5 };

  private ink(color: string, alpha: number, from = 0, to = 1e5): this {
    this.col.set(color);
    this.pen = { r: this.col.r, g: this.col.g, b: this.col.b, a: alpha, from, to };
    return this;
  }

  private vertex(x: number, z: number, u: number, v: number, a = this.pen.a): number {
    this.pos.push(x, 0.14, z);
    this.uv.push(u, v);
    this.tint.push(this.pen.r, this.pen.g, this.pen.b, a);
    this.range.push(this.pen.from, this.pen.to);
    return this.pos.length / 3 - 1;
  }

  /** Filled polygon, convex. */
  private poly(pts: P[]): void {
    const [u, v] = this.solid;
    const first = this.vertex(pts[0]![0], pts[0]![1], u, v);
    for (let i = 1; i < pts.length; i++) this.vertex(pts[i]![0], pts[i]![1], u, v);
    // both windings look the same from above, so keep them facing up
    const area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length]![1] - pts[(i + 1) % pts.length]![0] * p[1], 0);
    for (let i = 1; i < pts.length - 1; i++) this.index.push(first, first + (area > 0 ? i + 1 : i), first + (area > 0 ? i : i + 1));
  }

  private line(a: P, b: P, width: number, fade: [number, number] = [1, 1]): void {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = ((a[1] - b[1]) / d) * width * 0.5;
    const nz = ((b[0] - a[0]) / d) * width * 0.5;
    const [u, v] = this.solid;
    const i = this.vertex(a[0] + nx, a[1] + nz, u, v, this.pen.a * fade[0]);
    this.vertex(b[0] + nx, b[1] + nz, u, v, this.pen.a * fade[1]);
    this.vertex(b[0] - nx, b[1] - nz, u, v, this.pen.a * fade[1]);
    this.vertex(a[0] - nx, a[1] - nz, u, v, this.pen.a * fade[0]);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  private ring(c: P, r: number, width: number, n = 96): void {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = ((i + 1.02) / n) * Math.PI * 2;
      this.line([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r], width);
    }
  }

  private box(x0: number, z0: number, x1: number, z1: number, width: number): void {
    const h = width / 2;
    this.line([x0 - h, z0], [x1 + h, z0], width);
    this.line([x1, z0 - h], [x1, z1 + h], width);
    this.line([x1 + h, z1], [x0 - h, z1], width);
    this.line([x0, z1 + h], [x0, z0 - h], width);
  }

  // --------------------------------------------------------------- parts

  /** Neatline, zebra scale and heavy border, as around an admiralty chart. */
  private frame(s: Sheet): void {
    const x0 = s.x;
    const z0 = s.z;
    const x1 = s.x + s.w;
    const z1 = s.z + s.h;
    this.ink(BONE, 0.62).box(x0, z0, x1, z1, 0.9);
    this.ink(BONE, 0.42).box(x0 - 6, z0 - 6, x1 + 6, z1 + 6, 0.7);
    this.ink(BONE, 0.62).box(x0 - 12, z0 - 12, x1 + 12, z1 + 12, 0.9);
    this.ink(SIGNAL, 0.95).box(x0 - 45, z0 - 45, x1 + 45, z1 + 45, 3.4);
    this.ink(SIGNAL, 0.6).box(x0 - 51, z0 - 51, x1 + 51, z1 + 51, 0.9);
    // alternating blocks, half a cell long
    const step = s.cell / 4;
    this.ink(BONE, 0.72);
    const bar = (a: number, b: number, k: number, along: 'x' | 'z', at: number, out: number) => {
      const lo = k % 2 ? 0 : 6;
      const p = at + out * lo;
      const q = at + out * (lo + 6);
      if (along === 'x') this.poly([[a, p], [b, p], [b, q], [a, q]]);
      else this.poly([[p, a], [q, a], [q, b], [p, b]]);
    };
    for (let i = 0; i < s.w / step; i++) {
      bar(x0 + i * step, x0 + (i + 1) * step, i, 'x', z0, -1);
      bar(x0 + i * step, x0 + (i + 1) * step, i + 1, 'x', z1, 1);
    }
    for (let i = 0; i < s.h / step; i++) {
      bar(z0 + i * step, z0 + (i + 1) * step, i, 'z', x0, -1);
      bar(z0 + i * step, z0 + (i + 1) * step, i + 1, 'z', x1, 1);
    }
    // ticks where the search grid meets the border
    this.ink(BONE, 0.7);
    for (let i = 0; i <= s.w / s.cell; i++) for (const [z, o] of [[z0, -1], [z1, 1]] as const) this.line([x0 + i * s.cell, z + o * 12], [x0 + i * s.cell, z + o * 43], 0.8);
    for (let i = 0; i <= s.h / s.cell; i++) for (const [x, o] of [[x0, -1], [x1, 1]] as const) this.line([x + o * 12, z0 + i * s.cell], [x + o * 43, z0 + i * s.cell], 0.8);
  }

  /** 32 courses radiating from the rose to the edge of the sheet. */
  private rhumbs(s: Sheet, c: { x: number; z: number; r: number }): void {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const dx = Math.sin(a);
      const dz = -Math.cos(a);
      const tx = dx > 1e-6 ? (s.x + s.w - c.x) / dx : dx < -1e-6 ? (s.x - c.x) / dx : 1e9;
      const tz = dz > 1e-6 ? (s.z + s.h - c.z) / dz : dz < -1e-6 ? (s.z - c.z) / dz : 1e9;
      const t = Math.min(tx, tz);
      const main = i % 4 === 0;
      this.ink(BONE, main ? 0.2 : i % 2 ? 0.075 : 0.12, 150);
      const k = c.r * (main ? 1.42 : 1.12);
      this.line([c.x + dx * k, c.z + dz * k], [c.x + dx * t, c.z + dz * t], main ? 0.75 : 0.6, [1, 0.55]);
    }
  }

  private rose(c: { x: number; z: number; r: number }): void {
    const at = (deg: number, r: number): P => {
      const a = (deg * Math.PI) / 180;
      return [c.x + Math.sin(a) * r * c.r, c.z - Math.cos(a) * r * c.r];
    };
    const o: P = [c.x, c.z];
    // the sea floor behind the rose stays dark so that it can be read
    this.ink('#070b0d', 0.72).poly(Array.from({ length: 48 }, (_, i) => at((i * 360) / 48, 1.02)));
    this.ink(BONE, 0.75).ring(o, c.r, 0.9);
    this.ink(BONE, 0.45).ring(o, c.r * 0.9, 0.6);
    for (let i = 0; i < 72; i++) this.line(at(i * 5, i % 6 ? 0.95 : 0.9), at(i * 5, 1), i % 2 ? 0.4 : 0.7);
    const star = (deg: number, len: number, wide: number, light: string, a: number, b: number) => {
      const side = 180 / (wide > 0.19 ? 4 : wide > 0.13 ? 8 : 16);
      const l = at(deg - side, wide);
      const r = at(deg + side, wide);
      const t = at(deg, len);
      this.ink(light, a).poly([o, l, t]);
      this.ink('#0b1114', 1).poly([o, t, r]);
      this.ink(light, b);
      this.line(o, r, 0.5);
      this.line(r, t, 0.6);
      this.line(t, o, 0.5);
    };
    for (let i = 0; i < 8; i++) star(22.5 + i * 45, 0.56, 0.12, BONE, 0.42, 0.42);
    for (let i = 0; i < 4; i++) star(45 + i * 90, 0.72, 0.17, BONE, 0.62, 0.62);
    for (let i = 0; i < 4; i++) star(i * 90, i ? 0.88 : 1.16, 0.22, i ? BONE : SIGNAL, 0.92, 0.92);
    this.ink('#0b1114', 1).poly(Array.from({ length: 24 }, (_, i) => at(i * 15, 0.055)));
    this.ink(SIGNAL, 1).ring(o, c.r * 0.055, 0.8, 24);
  }

  private write(t: ChartText, adv: number[], atlas: GlyphAtlas): void {
    const n = t.text.length;
    const p = t.path;
    const at = (k: number): P => {
      if (p.length === 2) return [p[0]![0] + (p[1]![0] - p[0]![0]) * k, p[0]![1] + (p[1]![1] - p[0]![1]) * k];
      const q = 1 - k;
      return [q * q * p[0]![0] + 2 * q * k * p[1]![0] + k * k * p[2]![0], q * q * p[0]![1] + 2 * q * k * p[1]![1] + k * k * p[2]![1]];
    };
    const N = 240;
    const len = [0];
    for (let i = 1; i <= N; i++) {
      const a = at((i - 1) / N);
      const b = at(i / N);
      len.push(len[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
    const total = len[N]!;
    const natural = adv[n]! * t.size;
    const gap = t.align === 'spread' ? (n > 1 ? (total - natural) / (n - 1) : 0) : (t.spacing ?? 0) * t.size;
    const width = natural + gap * (n - 1);
    const start = t.align === 'middle' ? (total - width) / 2 : 0;
    const find = (s: number): [P, P] => {
      const q = Math.min(total, Math.max(0, s));
      let i = 1;
      while (i < N && len[i]! < q) i++;
      const f = (i - 1 + (q - len[i - 1]!) / Math.max(1e-6, len[i]! - len[i - 1]!)) / N;
      const a = at(Math.max(0, f - 0.004));
      const b = at(Math.min(1, f + 0.004));
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const m = at(f);
      const over = s - q;
      return [[m[0] + ((b[0] - a[0]) / d) * over, m[1] + ((b[1] - a[1]) / d) * over], [(b[0] - a[0]) / d, (b[1] - a[1]) / d]];
    };
    this.ink(t.color ?? BONE, t.alpha ?? 0.5, t.from ?? 0, t.to ?? 1e5);
    for (let i = 0; i < n; i++) {
      const ch = t.text[i]!;
      if (ch === ' ') continue;
      const g = atlas.add(t.font, ch);
      const w = (adv[i + 1]! - adv[i]!) * t.size;
      const pen = start + adv[i]! * t.size + gap * i;
      const [c, d] = find(pen + w / 2);
      // text direction d, its right-hand normal points to the bottom of the letters
      const put = (x: number, y: number, u: number, v: number) => this.vertex(c[0] + d[0] * x - d[1] * y, c[1] + d[1] * x + d[0] * y, u, v);
      const x0 = -g.l * t.size - w / 2;
      const x1 = g.r * t.size - w / 2;
      const y0 = -g.t * t.size;
      const y1 = g.b * t.size;
      const k = put(x0, y0, g.u0, g.v0);
      put(x0, y1, g.u0, g.v1);
      put(x1, y1, g.u1, g.v1);
      put(x1, y0, g.u1, g.v0);
      this.index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
}

const BONE = '#e6e0d3';
const SIGNAL = '#f2600c';

/** Letters of the columns; there is no J, as on printed maps, because it is easily taken for an I. */
export const COLUMNS = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';

/** Square of the search grid a point lies in, e.g. "F 4". */
export function gridRef(s: Sheet, x: number, z: number): string {
  const c = Math.min(s.w / s.cell - 1, Math.max(0, Math.floor((x - s.x) / s.cell)));
  const r = Math.min(s.h / s.cell - 1, Math.max(0, Math.floor((z - s.z) / s.cell)));
  return `${COLUMNS[c]} ${r + 1}`;
}

function labels(s: Sheet, font: string): ChartText[] {
  const out: ChartText[] = [];
  const size = 25;
  const put = (text: string, x: number, z: number) =>
    out.push({ text, font, size, path: [[x - 40, z + size * 0.33], [x + 40, z + size * 0.33]], align: 'middle', alpha: 0.9 });
  for (let i = 0; i < s.w / s.cell; i++) for (const z of [s.z - 28, s.z + s.h + 28]) put(COLUMNS[i]!, s.x + (i + 0.5) * s.cell, z);
  for (let i = 0; i < s.h / s.cell; i++) for (const x of [s.x - 28, s.x + s.w + 28]) put(String(i + 1), x, s.z + (i + 0.5) * s.cell);
  return out;
}

function roseLetters(c: { x: number; z: number; r: number }, font: string): ChartText[] {
  const size = c.r * 0.27;
  return (['O', 'S', 'W'] as const).map((text, i) => {
    const a = ((i + 1) * Math.PI) / 2;
    const x = c.x + Math.sin(a) * c.r * 1.17;
    const z = c.z - Math.cos(a) * c.r * 1.17 + size * 0.32;
    return { text, font, size, path: [[x - 30, z], [x + 30, z]], align: 'middle', alpha: 0.85 } as ChartText;
  });
}
