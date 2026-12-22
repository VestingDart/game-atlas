import { ClampToEdgeWrapping, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type Texture, type WebGLRenderer } from 'three';

const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DOWN = /* glsl */ `
uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
vec3 s(vec2 o) { return min(texture2D(uSrc, vUv + o * uTexel).rgb, vec3(24.0)); }
void main() {
  vec3 a = s(vec2(-2.0, 2.0)), b = s(vec2(0.0, 2.0)), c = s(vec2(2.0, 2.0));
  vec3 d = s(vec2(-2.0, 0.0)), e = s(vec2(0.0)), f = s(vec2(2.0, 0.0));
  vec3 g = s(vec2(-2.0, -2.0)), h = s(vec2(0.0, -2.0)), i = s(vec2(2.0, -2.0));
  vec3 j = s(vec2(-1.0, 1.0)), k = s(vec2(1.0, 1.0)), l = s(vec2(-1.0, -1.0)), m = s(vec2(1.0, -1.0));
  vec3 q = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
  gl_FragColor = vec4(q, 1.0);
}`;

const UP = /* glsl */ `
uniform sampler2D uSrc; uniform sampler2D uAdd; uniform vec2 uTexel; uniform float uMix; varying vec2 vUv;
void main() {
  vec2 t = uTexel;
  vec3 c = texture2D(uSrc, vUv).rgb * 4.0;
  c += (texture2D(uSrc, vUv + vec2(t.x, 0.0)).rgb + texture2D(uSrc, vUv - vec2(t.x, 0.0)).rgb + texture2D(uSrc, vUv + vec2(0.0, t.y)).rgb + texture2D(uSrc, vUv - vec2(0.0, t.y)).rgb) * 2.0;
  c += texture2D(uSrc, vUv + t).rgb + texture2D(uSrc, vUv - t).rgb + texture2D(uSrc, vUv + vec2(t.x, -t.y)).rgb + texture2D(uSrc, vUv + vec2(-t.x, t.y)).rgb;
  gl_FragColor = vec4(mix(texture2D(uAdd, vUv).rgb, c / 16.0, uMix), 1.0);
}`;

const FINAL = /* glsl */ `
uniform sampler2D uSrc; uniform sampler2D uBlur1; uniform sampler2D uBlur2; uniform sampler2D uBloom;
uniform vec2 uRes; uniform float uTilt; uniform float uFocus; uniform float uBloomK; uniform float uExposure;
uniform float uSat; uniform float uCon; uniform float uVig; uniform float uTime; uniform float uFade; uniform vec3 uFadeColor;
varying vec2 vUv;

// Hue-preserving shoulder: painted colours stay painted colours, highlights roll off softly
vec3 tone(vec3 c) {
  float p = max(c.r, max(c.g, c.b));
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off;
  p -= off;
  const float start = 0.66;
  if (p < start) return c;
  float d = 1.0 - start;
  float np = 1.0 - d * d / (p + d - start);
  c *= np / p;
  float g = 1.0 - 1.0 / (0.075 * (p - np) + 1.0);
  return mix(c, vec3(np), g);
}

void main() {
  vec3 sharp = texture2D(uSrc, vUv).rgb;
  float d = abs(vUv.y - uFocus);
  float t = smoothstep(0.17, 0.62, d) * uTilt;
  vec3 b1 = texture2D(uBlur1, vUv).rgb;
  vec3 b2 = texture2D(uBlur2, vUv).rgb;
  vec3 c = mix(sharp, b1, smoothstep(0.0, 0.5, t));
  c = mix(c, b2, smoothstep(0.45, 1.0, t));
  vec3 bl = texture2D(uBloom, vUv).rgb;
  c = c * (1.0 - 0.055 * uBloomK) + bl * 0.085 * uBloomK + max(bl - 0.85, 0.0) * 0.2 * uBloomK;
  c *= uExposure;
  c = tone(c);
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, uSat);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), (uCon - 1.0) * 1.4 + 0.16);
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  c *= 1.0 - uVig * smoothstep(0.35, 1.25, length(q));
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(0.06711056, 0.00583715))));
  c += (n - 0.5) / 180.0;
  c = mix(c, uFadeColor, uFade);
  gl_FragColor = vec4(c, 1.0);
}`;

export class Post {
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: Mesh;
  private hdr!: WebGLRenderTarget;
  private mips: WebGLRenderTarget[] = [];
  private ups: WebGLRenderTarget[] = [];
  private down: ShaderMaterial;
  private up: ShaderMaterial;
  readonly final: ShaderMaterial;
  private size = new Vector2();
  tilt = 1;
  /** full effects or the cheap path for weak devices */
  rich = true;

  constructor(private r: WebGLRenderer, private samples = 4) {
    const mk = (f: string, u: Record<string, { value: unknown }>) => new ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = mk(DOWN, { uSrc: { value: null }, uTexel: { value: new Vector2() }, uFirst: { value: 0 } });
    this.up = mk(UP, { uSrc: { value: null }, uAdd: { value: null }, uTexel: { value: new Vector2() }, uMix: { value: 0.62 } });
    this.final = mk(FINAL, {
      uSrc: { value: null },
      uBlur1: { value: null },
      uBlur2: { value: null },
      uBloom: { value: null },
      uRes: { value: new Vector2(1, 1) },
      uTilt: { value: 0 },
      uFocus: { value: 0.47 },
      uBloomK: { value: 1 },
      uExposure: { value: 1 },
      uSat: { value: 1 },
      uCon: { value: 1 },
      uVig: { value: 0.42 },
      uTime: { value: 0 },
      uFade: { value: 0 },
      uFadeColor: { value: { r: 0.027, g: 0.043, b: 0.05 } },
    });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.final);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  setSize(w: number, h: number): void {
    this.size.set(w, h);
    this.dispose();
    const opt = { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false } as const;
    this.hdr = new WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: this.samples });
    this.mips = [];
    this.ups = [];
    let a = w;
    let b = h;
    for (let i = 0; i < 6; i++) {
      a = Math.max(2, a >> 1);
      b = Math.max(2, b >> 1);
      this.mips.push(new WebGLRenderTarget(a, b, opt));
      if (i < 5) this.ups.push(new WebGLRenderTarget(a, b, opt));
    }
    (this.final.uniforms.uRes!.value as Vector2).set(w, h);
  }

  /** The cheap path, for machines that do not even keep up with a small picture. */
  plain(): void {
    if (!this.rich && !this.samples) return;
    this.rich = false;
    this.samples = 0;
    this.setSize(this.size.x, this.size.y);
  }

  private pass(m: ShaderMaterial, to: WebGLRenderTarget | null): void {
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.cam);
  }

  render(scene: Scene, camera: Camera, output: WebGLRenderTarget | null = null): void {
    const { r } = this;
    r.setRenderTarget(this.hdr);
    r.clear();
    r.render(scene, camera);
    const f = this.final.uniforms;
    if (this.rich) {
      let src: Texture = this.hdr.texture;
      let sw = this.size.x;
      let sh = this.size.y;
      for (const m of this.mips) {
        this.down.uniforms.uSrc!.value = src;
        (this.down.uniforms.uTexel!.value as Vector2).set(1 / sw, 1 / sh);
        this.pass(this.down, m);
        src = m.texture;
        sw = m.width;
        sh = m.height;
      }
      let last = this.mips[5]!;
      for (let i = 4; i >= 0; i--) {
        this.up.uniforms.uSrc!.value = last.texture;
        this.up.uniforms.uAdd!.value = this.mips[i]!.texture;
        (this.up.uniforms.uTexel!.value as Vector2).set(1 / last.width, 1 / last.height);
        this.pass(this.up, this.ups[i]!);
        last = this.ups[i]!;
      }
      f.uBlur1!.value = this.mips[0]!.texture;
      f.uBlur2!.value = this.mips[1]!.texture;
      f.uBloom!.value = this.ups[0]!.texture;
      f.uTilt!.value = this.tilt;
    } else {
      f.uBlur1!.value = f.uBlur2!.value = f.uBloom!.value = this.hdr.texture;
      f.uTilt!.value = 0;
    }
    f.uSrc!.value = this.hdr.texture;
    this.pass(this.final, output);
    r.setRenderTarget(null);
  }

  dispose(): void {
    this.hdr?.dispose();
    for (const m of [...this.mips, ...this.ups]) m.dispose();
  }
}
