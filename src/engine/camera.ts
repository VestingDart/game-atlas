import { PerspectiveCamera, Vector3 } from 'three';

export interface View {
  /** point looked at */
  x: number;
  y: number;
  z: number;
  dist: number;
  /** degrees; 0 = looking north, 90 = looking east */
  yaw: number;
  /** degrees above the horizon */
  pitch: number;
}

export interface Limits {
  min: number;
  max: number;
  pitchMin: number;
  pitchMax: number;
  /** allowed box for the target */
  box: [number, number, number, number];
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Smooth zoom-pan path after van Wijk & Nuij: pulls back for long hops, stays low for short ones. */
function zoomPath(x0: number, z0: number, w0: number, x1: number, z1: number, w1: number): { at: (t: number) => [number, number, number]; len: number } {
  const rho = 1.15;
  const r2 = rho * rho;
  const r4 = r2 * r2;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const d2 = dx * dx + dz * dz;
  if (d2 < 1e-6) {
    const S = Math.log(w1 / w0) / rho;
    return { at: (t) => [x0 + t * dx, z0 + t * dz, w0 * Math.exp(rho * t * S)], len: Math.abs(S) };
  }
  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + r4 * d2) / (2 * w0 * r2 * d1);
  const b1 = (w1 * w1 - w0 * w0 - r4 * d2) / (2 * w1 * r2 * d1);
  const a0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const a1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (a1 - a0) / rho;
  const ch = Math.cosh(a0);
  return {
    at: (t) => {
      const s = t * S;
      const u = (w0 / (r2 * d1)) * (ch * Math.tanh(rho * s + a0) - Math.sinh(a0));
      return [x0 + u * dx, z0 + u * dz, (w0 * ch) / Math.cosh(rho * s + a0)];
    },
    len: S,
  };
}

interface Flight {
  from: View;
  to: View;
  path: ReturnType<typeof zoomPath>;
  t: number;
  dur: number;
  done?: () => void;
}

/** Owns the camera: dragging, zooming, inertia and flights. */
export class CameraRig {
  readonly cam = new PerspectiveCamera(34, 1, 1, 5000);
  view: View = { x: 0, y: 0, z: 0, dist: 520, yaw: 0, pitch: 56 };
  goal: View = { ...this.view };
  limits: Limits = { min: 95, max: 1700, pitchMin: 24, pitchMax: 84, box: [-700, -450, 700, 450] };
  /** 'map': drag moves the sheet. 'orbit': drag turns around the target */
  mode: 'map' | 'orbit' = 'map';
  /** on the map the tilt follows the zoom unless the user changed it */
  autoPitch: ((dist: number) => number) | null = null;
  /** slow turn when nobody touches anything, degrees per second */
  drift = 0;
  idle = 0;
  flight: Flight | null = null;
  enabled = true;
  /** jump instead of flying, never drift */
  calm = false;
  onTap: (x: number, y: number) => void = () => {};
  onHover: (x: number, y: number) => void = () => {};
  onZoomPastLimit: (dir: 'in' | 'out') => void = () => {};
  onTouch: () => void = () => {};
  /** ground height under a point, keeps the camera out of mountains */
  floor: ((x: number, z: number) => number) | null = null;
  private lift = 0;
  /** share of the width / height covered by panels, shifts the picture so the world stays centred */
  inset = { left: 0, right: 0, top: 0, bottom: 0 };
  private insetNow = { left: 0, right: 0, top: 0, bottom: 0 };

  private pts = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private vel = { x: 0, z: 0, yaw: 0 };
  private keys = new Set<string>();
  private past = 0;
  private tmp = new Vector3();
  private w = 1;
  private h = 1;
  private ctl = new AbortController();

  constructor(private el: HTMLElement) {
    const o = { signal: this.ctl.signal };
    el.addEventListener('pointerdown', this.down, o);
    el.addEventListener('pointermove', this.move, o);
    el.addEventListener('pointerup', this.up, o);
    el.addEventListener('pointercancel', this.up, o);
    el.addEventListener('wheel', this.wheel, { ...o, passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    addEventListener('keydown', (e) => this.key(e, true), o);
    addEventListener('keyup', (e) => this.key(e, false), o);
    addEventListener('blur', () => this.keys.clear(), o);
  }

  dispose(): void {
    this.ctl.abort();
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  private touchNow(): void {
    this.idle = 0;
    this.onTouch();
  }

  private down = (e: PointerEvent) => {
    if (!this.enabled) return;
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.moved = this.pts.size > 1 ? 99 : 0;
    this.vel.x = this.vel.z = this.vel.yaw = 0;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic events have no capture */
    }
    this.touchNow();
  };

  private move = (e: PointerEvent) => {
    const p = this.pts.get(e.pointerId);
    if (!p) {
      this.onHover(e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (this.pts.size === 2) {
      const [a, b] = [...this.pts.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d0 = Math.hypot(a.x - b.x, a.y - b.y);
      const an0 = Math.atan2(a.y - b.y, a.x - b.x);
      p.x = e.clientX;
      p.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y);
      const an1 = Math.atan2(a.y - b.y, a.x - b.x);
      this.zoom(d0 / Math.max(1, d1), (a.x + b.x) / 2, (a.y + b.y) / 2);
      if (this.mode === 'orbit') this.goal.yaw -= wrap(((an1 - an0) * 180) / Math.PI);
      this.pan(dx / 2, dy / 2);
      this.touchNow();
      return;
    }
    p.x = e.clientX;
    p.y = e.clientY;
    this.moved += Math.abs(dx) + Math.abs(dy);
    if (this.moved < 5) return;
    this.flight = null;
    const alt = e.buttons === 2 || e.shiftKey;
    if ((this.mode === 'orbit') !== alt) {
      this.goal.yaw -= dx * 0.28;
      this.vel.yaw = this.vel.yaw * 0.5 - dx * 0.28 * 30;
      this.goal.pitch = clamp(this.goal.pitch + dy * 0.2, this.limits.pitchMin, this.limits.pitchMax);
      if (this.mode === 'map') this.autoPitch = null;
    } else this.pan(dx, dy);
    this.touchNow();
  };

  private up = (e: PointerEvent) => {
    const had = this.pts.delete(e.pointerId);
    if (had && this.moved < 5 && this.enabled) this.onTap(e.clientX, e.clientY);
    if (this.pts.size) this.moved = 99;
  };

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (!this.enabled) return;
    const step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.zoom(Math.exp(clamp(step, -160, 160) * 0.0016), e.clientX, e.clientY);
    this.touchNow();
  };

  private key(e: KeyboardEvent, on: boolean): void {
    const t = e.target as HTMLElement | null;
    if (on && (!this.enabled || (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
    const k = e.key.toLowerCase();
    if (!['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', '+', '-'].includes(k) || e.ctrlKey || e.metaKey) return;
    if (on) this.keys.add(k);
    else this.keys.delete(k);
  }

  private perPixel(): number {
    return (2 * Math.tan((this.cam.fov * Math.PI) / 360) * this.goal.dist) / this.h;
  }

  private pan(dx: number, dy: number): void {
    const k = this.perPixel();
    const a = (this.goal.yaw * Math.PI) / 180;
    const fx = -dx * k;
    const fz = (-dy * k) / Math.max(0.35, Math.sin((this.goal.pitch * Math.PI) / 180));
    const mx = fx * Math.cos(a) - fz * Math.sin(a);
    const mz = fx * Math.sin(a) + fz * Math.cos(a);
    this.shift(mx, mz);
    this.vel.x = this.vel.x * 0.4 + mx * 24;
    this.vel.z = this.vel.z * 0.4 + mz * 24;
  }

  private shift(x: number, z: number): void {
    const b = this.limits.box;
    this.goal.x = clamp(this.goal.x + x, b[0], b[2]);
    this.goal.z = clamp(this.goal.z + z, b[1], b[3]);
  }

  zoom(f: number, sx?: number, sy?: number): void {
    this.flight = null;
    const g = this.goal;
    const want = g.dist * f;
    const next = clamp(want, this.limits.min, this.limits.max);
    if (this.mode === 'map' && sx !== undefined && sy !== undefined && next !== g.dist) {
      // keep the point under the cursor in place
      const p = this.ground(sx, sy);
      if (p) {
        const k = 1 - next / g.dist;
        this.shift((p.x - g.x) * k, (p.z - g.z) * k);
      }
    }
    if (want !== next) {
      this.past += Math.log(want / next);
      if (Math.abs(this.past) > 0.42) {
        this.onZoomPastLimit(this.past > 0 ? 'out' : 'in');
        this.past = 0;
      }
    } else this.past = 0;
    g.dist = next;
  }

  /** Intersection of a screen point with sea level. */
  ground(sx: number, sy: number, y = 0): Vector3 | null {
    const r = this.el.getBoundingClientRect();
    const v = this.tmp.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1, 0.5).unproject(this.cam);
    v.sub(this.cam.position).normalize();
    if (v.y >= -0.01) return null;
    const t = (y - this.cam.position.y) / v.y;
    return new Vector3().copy(this.cam.position).addScaledVector(v, t);
  }

  fly(to: Partial<View>, o: { dur?: number; done?: () => void } = {}): void {
    if (this.calm) {
      this.jump(to);
      o.done?.();
      return;
    }
    const from = { ...this.view };
    const end = { ...this.goal, ...to };
    end.yaw = from.yaw + wrap(end.yaw - from.yaw);
    const path = zoomPath(from.x, from.z, from.dist, end.x, end.z, end.dist);
    const dur = o.dur ?? clamp(1.05 + path.len * 0.62, 1.1, 3.6);
    this.vel.x = this.vel.z = this.vel.yaw = 0;
    this.flight = { from, to: end, path, t: 0, dur, done: o.done };
  }

  jump(to: Partial<View>): void {
    this.flight = null;
    Object.assign(this.goal, to);
    Object.assign(this.view, this.goal);
  }

  update(dt: number): void {
    const { view: v, goal: g } = this;
    this.idle += dt;
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.dur);
      const k = ease(f.t);
      const [x, z, d] = f.path.at(k);
      v.x = x;
      v.z = z;
      v.dist = d;
      v.y = f.from.y + (f.to.y - f.from.y) * k;
      v.yaw = f.from.yaw + (f.to.yaw - f.from.yaw) * k;
      v.pitch = f.from.pitch + (f.to.pitch - f.from.pitch) * k;
      Object.assign(g, v);
      if (f.t >= 1) {
        this.flight = null;
        f.done?.();
      }
    } else {
      if (!this.pts.size) {
        const fr = Math.exp(-dt * 5);
        if (Math.abs(this.vel.x) + Math.abs(this.vel.z) > 0.01) this.shift(this.vel.x * dt, this.vel.z * dt);
        g.yaw += this.vel.yaw * dt;
        this.vel.x *= fr;
        this.vel.z *= fr;
        this.vel.yaw *= fr;
        if (this.drift && !this.calm && this.idle > 3) g.yaw += this.drift * dt * clamp((this.idle - 3) / 3, 0, 1);
      }
      this.keyboard(dt);
      if (this.autoPitch) g.pitch = this.autoPitch(g.dist);
      const k = 1 - Math.exp(-dt * 9);
      v.x += (g.x - v.x) * k;
      v.y += (g.y - v.y) * k;
      v.z += (g.z - v.z) * k;
      v.dist *= (g.dist / v.dist) ** k;
      v.yaw += (g.yaw - v.yaw) * k;
      v.pitch += (g.pitch - v.pitch) * k;
    }
    this.place(dt);
  }

  private keyboard(dt: number): void {
    if (!this.keys.size || !this.enabled) return;
    const s = this.keys;
    const on = (...k: string[]) => (k.some((q) => s.has(q)) ? 1 : 0);
    const lr = on('arrowright', 'd') - on('arrowleft', 'a');
    const ud = on('arrowdown', 's') - on('arrowup', 'w');
    const z = on('-') - on('+');
    if (this.mode === 'map') this.pan(-lr * dt * 760, -ud * dt * 760);
    else {
      this.goal.yaw += lr * dt * 60;
      this.goal.pitch = clamp(this.goal.pitch - ud * dt * 32, this.limits.pitchMin, this.limits.pitchMax);
    }
    if (z) this.zoom(Math.exp(z * dt * 1.4));
    this.touchNow();
  }

  private place(dt: number): void {
    const { view: v, cam } = this;
    const a = (v.yaw * Math.PI) / 180;
    const p = (v.pitch * Math.PI) / 180;
    const c = Math.cos(p);
    cam.position.set(v.x - Math.sin(a) * c * v.dist, v.y + Math.sin(p) * v.dist, v.z + Math.cos(a) * c * v.dist);
    if (this.floor) {
      const need = Math.max(0, this.floor(cam.position.x, cam.position.z) + v.dist * 0.035 + 0.5 - cam.position.y);
      this.lift += (need - this.lift) * (dt > 0 ? 1 - Math.exp(-dt * (need > this.lift ? 14 : 3)) : 1);
      cam.position.y += this.lift;
    } else this.lift = 0;
    cam.up.set(0, 1, 0);
    cam.lookAt(v.x, v.y, v.z);
    const k = 1 - Math.exp(-dt * 6);
    for (const s of ['left', 'right', 'top', 'bottom'] as const) this.insetNow[s] += (this.inset[s] - this.insetNow[s]) * k;
    const i = this.insetNow;
    const ox = ((i.right - i.left) / 2) * this.w;
    const oy = ((i.bottom - i.top) / 2) * this.h;
    if (Math.abs(ox) + Math.abs(oy) > 0.5) cam.setViewOffset(this.w, this.h, ox, oy, this.w, this.h);
    else if (cam.view) cam.clearViewOffset();
    cam.near = Math.max(0.5, v.dist * 0.02);
    cam.far = Math.max(3200, v.dist * 6);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  /** Skip the easing of panel insets, for still pictures. */
  settle(): void {
    Object.assign(this.insetNow, this.inset);
    this.place(0);
  }
}
