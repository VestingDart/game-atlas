/**
 * The sound of the worlds: wind, surf, bells, a murmuring crowd. Nothing is recorded, everything is calculated while it plays.
 * Silent until `start()` is called from a click or a key press, because browsers demand that.
 */

type Hue = 'white' | 'pink' | 'brown';
type Ctx = BaseAudioContext;

/** What a layer works with. Times are seconds on the clock of the audio context. */
interface Desk {
  ctx: Ctx;
  /** dry signal of this layer */
  out: GainNode;
  /** what goes into the big room */
  wet: GainNode;
  /** other layers playing at the same time */
  with: Set<string>;
  /** a number that is always the same for a world, 0 to 1 */
  seed: number;
  /** calls fn again and again, each time a random span later */
  every(min: number, max: number, fn: (t: number) => void, first?: number): void;
  /** lets a value wander between two others */
  drift(p: AudioParam, lo: number, hi: number, min?: number, max?: number): void;
  /** endless noise through a filter; returns filter and volume */
  hiss(hue: Hue, type: BiquadFilterType, freq: number, q: number, gain: number, to?: AudioNode): { f: BiquadFilterNode; g: GainNode };
  /** endless loop of a calculated piece */
  loop(key: string, gain: number, wet?: number): GainNode;
}
/** fills left and right with samples */
type Make = (l: Float32Array, r: Float32Array, rate: number, rnd: () => number) => void;

const between = (a: number, b: number): number => a + Math.random() * (b - a);
const one = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;

/** always the same sequence for the same seed, so that a loop sounds the same every time */
function dice(seed: number): () => number {
  let a = Math.floor(seed * 1e9) | 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ single sounds

interface Tone {
  t: number;
  /** frequencies as [seconds from the start, hertz] */
  path: [number, number][];
  dur: number;
  gain: number;
  attack?: number;
  type?: OscillatorType;
  pan?: number;
  wet?: number;
}

/** One tone that glides along a path and dies away. */
function tone(d: Desk, o: Tone): void {
  const osc = d.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.path[0]![1], o.t);
  for (const [s, f] of o.path.slice(1)) osc.frequency.linearRampToValueAtTime(f, o.t + s);
  play(d, osc, o);
  osc.start(o.t);
  osc.stop(o.t + o.dur + 0.05);
}

/** Envelope, place in the room and share of the echo for any source. */
function play(d: Desk, src: AudioNode, o: { t: number; dur: number; gain: number; attack?: number; pan?: number; wet?: number }): void {
  const g = d.ctx.createGain();
  const a = o.attack ?? 0.006;
  g.gain.setValueAtTime(0, o.t);
  g.gain.linearRampToValueAtTime(o.gain, o.t + a);
  g.gain.setTargetAtTime(0, o.t + a, Math.max(0.004, (o.dur - a) / 4.6));
  const p = d.ctx.createStereoPanner();
  p.pan.value = o.pan ?? 0;
  src.connect(g).connect(p);
  p.connect(d.out);
  if (o.wet) {
    const w = d.ctx.createGain();
    w.gain.value = o.wet;
    p.connect(w).connect(d.wet);
  }
}

/** A short burst of filtered noise: thunder, a step, steam. */
function burst(d: Desk, o: { t: number; dur: number; gain: number; from: number; to: number; q?: number; hue?: Hue; type?: BiquadFilterType; attack?: number; pan?: number; wet?: number }): void {
  const s = d.ctx.createBufferSource();
  s.buffer = noise(d.ctx, o.hue ?? 'white');
  s.loop = true;
  const f = d.ctx.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.Q.value = o.q ?? 0.7;
  f.frequency.setValueAtTime(o.from, o.t);
  f.frequency.exponentialRampToValueAtTime(o.to, o.t + o.dur);
  s.connect(f);
  play(d, f, o);
  s.start(o.t, Math.random() * 4);
  s.stop(o.t + o.dur + 0.1);
}

/** Struck metal: partials that do not fit together, the high ones gone first. */
function strike(d: Desk, o: { t: number; f: number; gain: number; ring: number; partials: number[]; pan?: number; wet?: number }): void {
  o.partials.forEach((k, i) =>
    tone(d, { t: o.t, path: [[0, o.f * k]], dur: o.ring / (1 + i * 0.55), gain: (o.gain * (i === 1 ? 1 : 0.7)) / (1 + i * 0.5), attack: 0.004, pan: o.pan ?? 0, wet: o.wet ?? 1 }));
}
const BELL = [0.5, 1, 1.19, 1.5, 2, 2.52, 2.66, 3.01, 4.17];
const STEEL = [1, 1.51, 2.33, 2.87, 3.92];

// ------------------------------------------------------------------ calculated loops

/** Adds one resonating click to a loop, wrapping around its end. */
function click(b: Float32Array, at: number, rate: number, f: number, decay: number, gain: number, rnd: () => number, airy = 0): void {
  const n = Math.min(b.length, Math.floor(decay * 7 * rate));
  const p = rnd() * 6.28;
  for (let i = 0; i < n; i++) {
    const e = Math.exp(-i / (decay * rate)) * gain * Math.min(1, i / 12);
    b[(at + i) % b.length]! += e * (Math.sin((i / rate) * 6.283 * f + p) * (1 - airy) + (rnd() * 2 - 1) * airy);
  }
}

/** Brings a loop to a given average loudness. */
function even(sides: Float32Array[], to: number): void {
  let sum = 0;
  for (const c of sides) for (const x of c) sum += x * x;
  const k = to / Math.sqrt(sum / (sides.length * sides[0]!.length) || 1);
  for (const c of sides) for (let i = 0; i < c.length; i++) c[i]! *= k;
}

const crackle: Make = (l, r, rate, rnd) => {
  for (let i = 0; i < 230; i++) {
    const loud = rnd() ** 5;
    const at = Math.floor(rnd() * l.length);
    const pan = rnd();
    const f = 700 + rnd() ** 2 * 4200;
    const decay = 0.0006 + rnd() * 0.0022 + loud * 0.004;
    const k = rnd;
    click(l, at, rate, f, decay, (0.05 + loud * 0.75) * (1 - pan * 0.7), k, 0.75);
    click(r, at + 9, rate, f, decay, (0.05 + loud * 0.75) * (0.3 + pan * 0.7), k, 0.75);
  }
};

const drops: Make = (l, r, rate, rnd) => {
  for (let i = 0; i < 1500; i++) {
    const pan = rnd();
    const at = Math.floor(rnd() * l.length);
    const f = 1300 + rnd() * 4800;
    const g = 0.02 + rnd() ** 4 * 0.3;
    click(pan < 0.5 ? l : r, at, rate, f, 0.0012 + rnd() * 0.0035, g, rnd, 0.35);
    click(pan < 0.5 ? r : l, at + 20, rate, f, 0.002, g * 0.35, rnd, 0.35);
  }
};

const bubbles: Make = (l, r, rate, rnd) => {
  for (let i = 0; i < 150; i++) {
    const at = Math.floor(rnd() * l.length);
    const f = 380 + rnd() ** 1.6 * 1500;
    const n = Math.floor((0.02 + rnd() * 0.06) * rate);
    const g = 0.04 + rnd() ** 3 * 0.24;
    const pan = rnd();
    let p = 0;
    for (let k = 0; k < n; k++) {
      const x = k / n;
      p += (6.283 * f * (1 + x * 0.45)) / rate;
      const s = Math.sin(p) * g * Math.sin(Math.PI * Math.min(1, x * 5) * 0.5) * (1 - x) ** 2;
      l[(at + k) % l.length]! += s * (1 - pan * 0.8);
      r[(at + k) % r.length]! += s * (0.2 + pan * 0.8);
    }
  }
};

/** Three crickets that never quite agree. */
const crickets: Make = (l, r, rate, rnd) => {
  const seconds = l.length / rate;
  for (let c = 0; c < 3; c++) {
    const f = 3900 + rnd() * 900;
    // whole number of chirps, so the loop has no seam
    const chirps = Math.round(seconds * (1.5 + rnd() * 0.9));
    const pan = c / 2;
    const g = 0.12 + rnd() * 0.1;
    for (let i = 0; i < chirps; i++) {
      if (rnd() < 0.12) continue;
      for (let pulse = 0; pulse < 3; pulse++) {
        const at = Math.floor(((i + 0.2 * rnd() * 0.2) / chirps) * l.length + pulse * 0.036 * rate);
        const n = Math.floor(0.021 * rate);
        for (let k = 0; k < n; k++) {
          const s = Math.sin((k / rate) * 6.283 * f) * Math.sin((k / n) * Math.PI) ** 2 * g;
          l[(at + k) % l.length]! += s * (1 - pan * 0.85);
          r[(at + k) % r.length]! += s * (0.15 + pan * 0.85);
        }
      }
    }
  }
};

/** Many voices at once from which no word can be made out. */
const crowd: Make = (l, r, rate, rnd) => {
  const N = l.length;
  for (let v = 0; v < 15; v++) {
    const pitch = v % 3 ? 95 + rnd() * 55 : 170 + rnd() * 80;
    const pan = rnd();
    const loud = 0.25 + rnd() * 0.75;
    const A = [0, 0];
    const B = [0, 0];
    let at = Math.floor(rnd() * N);
    let phase = 0;
    let left = N;
    while (left > 0) {
      // a syllable, sometimes a breath
      const n = Math.floor((0.09 + rnd() * 0.16) * rate);
      const quiet = rnd() < 0.22;
      const f1 = 300 + rnd() * 480;
      const f2 = 850 + rnd() * 1250;
      const tune = pitch * (0.88 + rnd() * 0.3);
      const c1 = 2 * Math.exp((-3.14 * 90) / rate) * Math.cos((6.283 * f1) / rate);
      const c2 = 2 * Math.exp((-3.14 * 130) / rate) * Math.cos((6.283 * f2) / rate);
      const d1 = -Math.exp((-6.283 * 90) / rate);
      const d2 = -Math.exp((-6.283 * 130) / rate);
      for (let i = 0; i < n; i++) {
        phase += tune / rate;
        if (phase > 1) phase -= 1;
        const x = quiet ? 0 : ((1 - phase) ** 3 - 0.25 + (rnd() - 0.5) * 0.12) * Math.sin((i / n) * Math.PI);
        const a = x + c1 * A[0]! + d1 * A[1]!;
        A[1] = A[0]!;
        A[0] = a;
        const b = x + c2 * B[0]! + d2 * B[1]!;
        B[1] = B[0]!;
        B[0] = b;
        const s = (a * 0.016 + b * 0.009) * loud * Math.min(1, left / 2000);
        l[(at + i) % N]! += s * (1 - pan * 0.75);
        r[(at + i) % N]! += s * (0.25 + pan * 0.75);
      }
      at += n;
      left -= n;
    }
  }
  even([l, r], 0.12);
};

/** Eight strokes of a big engine. */
const engine: Make = (l, r, rate, rnd) => {
  const beat = l.length / 8;
  for (let b = 0; b < 8; b++) {
    for (const [off, f0, g, decay] of [[0, 150, 0.32, 0.08], [0.5, 118, 0.17, 0.06]] as const) {
      const at = Math.floor((b + off) * beat);
      let p = 0;
      let low = 0;
      const n = Math.floor(rate * 0.5);
      for (let i = 0; i < n; i++) {
        const t = i / rate;
        p += (6.283 * (f0 * 0.62 + f0 * 0.6 * Math.exp(-t * 26))) / rate;
        low += ((rnd() * 2 - 1) - low) * 0.09;
        const s = (Math.sin(p) + low * 1.6 * Math.exp(-t * 30)) * g * Math.exp(-t / decay) * Math.min(1, i / 60);
        l[(at + i) % l.length]! += s;
        r[(at + i + 40) % r.length]! += s * 0.92;
      }
    }
    // a valve somewhere off to the side
    if (b % 2) click(b % 4 === 1 ? l : r, Math.floor((b + 0.25) * beat), rate, 2100 + rnd() * 500, 0.012, 0.2, rnd, 0.6);
    // the belt runs over its rollers
    for (let i = 0; i < 6; i++) click(i % 2 ? l : r, Math.floor((b + i / 6) * beat), rate, 900 + rnd() * 260, 0.006, 0.07 + 0.04 * rnd(), rnd, 0.45);
  }
};

/** the loops with their length in seconds */
const LOOPS: Record<string, [number, Make]> = {
  crackle: [8, crackle],
  drops: [6, drops],
  bubbles: [7, bubbles],
  crickets: [9, crickets],
  crowd: [9, crowd],
  engine: [8.8, engine],
};

// ------------------------------------------------------------------ layers

const LAYERS: Record<string, (d: Desk) => void> = {
  wind(d) {
    const low = d.hiss('pink', 'lowpass', 420, 0.4, 0.15);
    const mid = d.hiss('pink', 'bandpass', 520, 1.5, 0.2);
    const top = d.hiss('pink', 'bandpass', 1250, 8, 0.02);
    d.drift(low.g.gain, 0.06, 0.24, 2.5, 6);
    d.drift(mid.g.gain, 0.05, 0.3, 1.8, 5);
    d.drift(mid.f.frequency, 300, 820, 1.8, 5);
    d.drift(top.g.gain, 0, 0.06, 3, 7);
    d.drift(top.f.frequency, 900, 1700, 2, 5);
  },

  blizzard(d) {
    const body = d.hiss('pink', 'bandpass', 640, 0.9, 0.5);
    const howl = d.hiss('pink', 'bandpass', 900, 7, 0.14);
    const snow = d.hiss('white', 'highpass', 2600, 0.5, 0.03);
    d.drift(body.g.gain, 0.22, 0.62, 1.2, 3.4);
    d.drift(body.f.frequency, 420, 1150, 1.2, 3.4);
    d.drift(howl.g.gain, 0.03, 0.26, 1.5, 4);
    d.drift(howl.f.frequency, 520, 1350, 1.5, 4);
    d.drift(snow.g.gain, 0.012, 0.055, 0.6, 1.8);
  },

  desert(d) {
    const sand = d.hiss('white', 'bandpass', 3300, 0.6, 0.02);
    const far = d.hiss('pink', 'bandpass', 240, 0.7, 0.12);
    d.drift(sand.g.gain, 0.004, 0.045, 1.6, 5);
    d.drift(sand.f.frequency, 2400, 4600, 2, 6);
    d.drift(far.g.gain, 0.06, 0.2, 3, 8);
  },

  sea(d) {
    const deep = d.hiss('brown', 'lowpass', 260, 0.4, 0.2);
    d.drift(deep.g.gain, 0.12, 0.26, 3, 7);
    // three trains of waves that overtake each other
    for (let i = 0; i < 3; i++) {
      const pan = d.ctx.createStereoPanner();
      pan.pan.value = (i - 1) * 0.55;
      pan.connect(d.out);
      const swell = d.hiss('pink', 'lowpass', 420, 0.3, 0, pan);
      const foam = d.hiss('white', 'highpass', 2300, 0.4, 0, pan);
      d.every(7, 12, (t) => {
        const up = between(2, 3.4);
        const big = between(0.22, 0.5);
        swell.g.gain.setTargetAtTime(big, t, up / 3);
        swell.g.gain.setTargetAtTime(0.05, t + up, 1.5);
        swell.f.frequency.setTargetAtTime(1500, t + up * 0.4, up / 3);
        swell.f.frequency.setTargetAtTime(420, t + up, 1.3);
        foam.g.gain.setTargetAtTime(big * 0.075, t + up * 0.75, 0.35);
        foam.g.gain.setTargetAtTime(0, t + up + 0.5, 1.3);
      }, i * 3);
    }
  },

  stream(d) {
    const body = d.hiss('pink', 'bandpass', 1050, 0.6, 0.13);
    const spray = d.hiss('white', 'bandpass', 3900, 0.8, 0.013);
    d.drift(body.g.gain, 0.09, 0.17, 1, 3);
    d.drift(spray.g.gain, 0.008, 0.02, 1, 3);
    d.loop('bubbles', 0.42, 0.12);
  },

  rain(d) {
    const sheet = d.hiss('white', 'bandpass', 2900, 0.35, 0.05);
    const ground = d.hiss('pink', 'lowpass', 700, 0.4, 0.09);
    d.drift(sheet.g.gain, 0.035, 0.07, 3, 8);
    d.drift(ground.g.gain, 0.06, 0.12, 3, 8);
    d.loop('drops', 0.4, 0.06);
  },

  storm(d) {
    d.every(13, 34, (t) => {
      const pan = between(-0.6, 0.6);
      const near = Math.random();
      if (near > 0.6) burst(d, { t, dur: 0.5, gain: 0.35, from: 2600, to: 300, pan, wet: 0.7 });
      // rolling on: several blows, each lower than the last
      for (let i = 0; i < 5; i++) burst(d, { t: t + 0.12 + i * between(0.4, 0.9), dur: between(1.6, 3.2), gain: between(0.5, 0.95) / (1 + i * 0.4), from: 190 - i * 18, to: 48, hue: 'brown', attack: 0.09, pan: pan * (1 - i * 0.15), wet: 0.6 });
    }, 4);
  },

  birds(d) {
    // the same few species for as long as one stays
    const kinds = Array.from({ length: 4 }, () => ({
      f: between(2300, 4900),
      notes: Math.round(between(2, 8)),
      len: between(0.05, 0.15),
      gap: between(0.03, 0.11),
      bend: between(0.72, 1.36),
      trill: Math.random() < 0.4,
    }));
    d.every(1.3, 6.5, (t0) => {
      const k = one(kinds);
      const far = Math.random();
      const pan = between(-0.9, 0.9);
      let t = t0;
      for (let i = 0; i < k.notes; i++) {
        const f = k.f * (k.trill ? 1 + (i % 2) * 0.14 : 1 + (i / k.notes - 0.5) * 0.12) * between(0.985, 1.015);
        const o = { t, dur: k.len * 1.5, attack: k.len * 0.25, pan, wet: 0.35 + far * 0.6 };
        tone(d, { ...o, path: [[0, f], [k.len, f * k.bend]], gain: 0.045 * (1 - far * 0.75) });
        tone(d, { ...o, path: [[0, f * 2], [k.len, f * 2 * k.bend]], gain: 0.006 * (1 - far) });
        t += k.len + k.gap;
      }
    }, 0.6);
    if (d.with.has('sea')) {
      d.every(9, 24, (t0) => {
        const pan = between(-0.8, 0.8);
        const n = Math.round(between(2, 6));
        const f = between(950, 1250);
        let t = t0;
        for (let i = 0; i < n; i++) {
          const len = 0.3 + (i === 0 ? 0.25 : 0);
          for (const [k, g] of [[1, 0.03], [2, 0.022], [3, 0.012]] as const)
            tone(d, { t, dur: len * 1.25, attack: 0.05, pan, wet: 0.7, gain: g * (1 - i * 0.12), path: [[0, f * 0.82 * k], [len * 0.35, f * 1.25 * k], [len, f * 0.78 * k]] });
          t += len + between(0.05, 0.12);
        }
      }, 5);
    }
  },

  insects(d) {
    d.loop('crickets', 0.11, 0.05);
    const heat = d.hiss('white', 'bandpass', 6200, 5, 0.012);
    d.drift(heat.g.gain, 0.002, 0.02, 2, 6);
  },

  night(d) {
    d.loop('crickets', 0.13, 0.08);
    d.every(17, 44, (t) => {
      const pan = between(-0.7, 0.7);
      const f = between(340, 420);
      for (const [s, len] of [[0, 0.5], [0.95, 0.22], [1.3, 0.75]] as const)
        tone(d, { t: t + s, dur: len * 1.3, attack: 0.07, gain: 0.055, pan, wet: 1, path: [[0, f * 0.96], [len * 0.4, f], [len, f * 0.9]] });
    }, 6);
  },

  fire(d) {
    const breath = d.hiss('brown', 'bandpass', 130, 0.7, 0.4);
    const air = d.hiss('white', 'highpass', 3800, 0.4, 0.004);
    d.drift(breath.g.gain, 0.2, 0.6, 0.4, 1.4);
    d.drift(air.g.gain, 0.001, 0.008, 0.4, 1.4);
    d.loop('crackle', 0.3, 0.05);
  },

  bells(d) {
    const f = [98, 110, 123.5, 146.8, 164.8][Math.floor(d.seed * 5)]!;
    d.every(19, 42, (t) => {
      const n = Math.round(between(1, 3.4));
      const pan = between(-0.5, 0.5);
      for (let i = 0; i < n; i++) strike(d, { t: t + i * 2.7 + between(0, 0.05), f: f * 2, gain: 0.05 * between(0.7, 1), ring: 9, partials: BELL, pan, wet: 1.1 });
    }, 3.5);
  },

  choir(d) {
    const root = 73.4 * [1, 1.122, 0.891][Math.floor(d.seed * 3)]!;
    const chords = [[1, 1.5, 2, 2.378], [0.794, 1.189, 2, 2.378], [0.891, 1.335, 1.782, 2.245], [0.749, 1.498, 1.888, 2.245], [0.667, 1.335, 2, 3]];
    let at = 0;
    d.every(13, 17, (t) => {
      const chord = chords[at++ % chords.length]!;
      const mouth = d.ctx.createGain();
      mouth.gain.value = 1;
      // the vowel, somewhere between o and a
      for (const [f, q, g] of [[540, 4, 1], [980, 7, 0.5], [2500, 9, 0.16]] as const) {
        const b = d.ctx.createBiquadFilter();
        b.type = 'bandpass';
        b.Q.value = q;
        b.frequency.setValueAtTime(f * 0.8, t);
        b.frequency.linearRampToValueAtTime(f * 1.12, t + 8);
        const v = d.ctx.createGain();
        v.gain.value = g;
        mouth.connect(b).connect(v);
        play(d, v, { t, dur: 26, attack: 5.5, gain: 0.2, wet: 1.4 });
      }
      for (const n of chord)
        for (const off of [-0.004, 0.0015, 0.0055]) {
          const o = d.ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = root * 2 * n * (1 + off);
          const g = d.ctx.createGain();
          g.gain.value = 0.05;
          o.connect(g).connect(mouth);
          o.start(t);
          o.stop(t + 27);
        }
    }, 0.2);
  },

  cave(d) {
    const deep = d.hiss('brown', 'lowpass', 140, 0.5, 0.2);
    d.drift(deep.g.gain, 0.12, 0.26, 4, 9);
    d.every(0.8, 4.6, (t) => {
      const f = between(820, 2300);
      tone(d, { t, dur: between(0.06, 0.14), attack: 0.002, gain: between(0.02, 0.075), pan: between(-0.8, 0.8), wet: 1.8, path: [[0, f], [0.03, f * 1.25]] });
    });
  },

  city(d) {
    const people = d.loop('crowd', 0.5, 0.3);
    d.drift(people.gain, 0.32, 0.6, 3, 8);
    d.every(16, 38, (t) => {
      const pan = between(-0.8, 0.8);
      // a smith, or a horse on the cobbles
      if (Math.random() < 0.5) {
        const n = Math.round(between(3, 7));
        const f = between(900, 1300);
        for (let i = 0; i < n; i++) strike(d, { t: t + i * 0.52 + (i % 2) * 0.06, f, gain: 0.014 * (i % 2 ? 0.55 : 1), ring: 0.5, partials: STEEL, pan, wet: 1 });
      } else {
        for (let i = 0; i < 22; i++) {
          const s = i * 0.155 + (i % 4 === 3 ? 0.03 : 0);
          burst(d, { t: t + s, dur: 0.045, gain: 0.09 * Math.sin((i / 21) * Math.PI) + 0.01, from: i % 2 ? 1250 : 850, to: 500, q: 5, type: 'bandpass', pan: pan * (1 - i / 11), wet: 0.4 });
        }
      }
    }, 5);
  },

  machine(d) {
    d.loop('engine', 0.24, 0.22);
    const hum = d.ctx.createBiquadFilter();
    hum.type = 'lowpass';
    hum.frequency.value = 420;
    hum.connect(d.out);
    for (const [f, g] of [[55, 0.014], [55.4, 0.014], [110.3, 0.016], [165.2, 0.01], [220.7, 0.006]] as const) {
      const o = d.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const v = d.ctx.createGain();
      v.gain.value = g;
      o.connect(v).connect(hum);
      o.start();
    }
    d.every(6, 15, (t) => burst(d, { t, dur: between(0.7, 1.7), gain: 0.028, from: 3200, to: 5200, type: 'highpass', attack: 0.12, pan: between(-0.8, 0.8), wet: 0.5 }), 2);
  },

  battle(d) {
    if (d.with.has('space') || d.with.has('machine')) {
      d.every(3.5, 11, (t) => {
        const pan = between(-0.8, 0.8);
        burst(d, { t, dur: between(1.4, 2.8), gain: between(0.05, 0.14), from: 420, to: 42, hue: 'brown', attack: 0.02, pan, wet: 0.8 });
        tone(d, { t, dur: 1.1, gain: 0.045, pan, wet: 0.5, path: [[0, 78], [0.5, 34]] });
      }, 2);
      d.every(5, 14, (t) => {
        const pan = between(-0.9, 0.9);
        const gap = between(0.075, 0.13);
        const n = Math.round(between(4, 11));
        for (let i = 0; i < n; i++) burst(d, { t: t + i * gap, dur: 0.12, gain: 0.016, from: 1500, to: 420, q: 1.6, type: 'bandpass', pan, wet: 1.3 });
      }, 4);
      return;
    }
    // steel on steel, a long way off
    d.every(6, 17, (t) => {
      const pan = between(-0.8, 0.8);
      const n = Math.round(between(3, 8));
      let s = 0;
      for (let i = 0; i < n; i++) {
        strike(d, { t: t + s, f: between(1500, 2300), gain: 0.011, ring: between(0.25, 0.7), partials: STEEL, pan, wet: 1.6 });
        s += between(0.16, 0.5);
      }
    }, 3);
  },

  firework(d) {
    d.every(2.2, 7, (t) => {
      const pan = between(-0.7, 0.7);
      const far = between(0.35, 1);
      tone(d, { t, dur: 0.9, attack: 0.3, gain: 0.012 * far, pan, wet: 0.5, path: [[0, 700], [0.85, between(1500, 2300)]] });
      burst(d, { t: t + 1, dur: 1.3, gain: 0.32 * far, from: 420, to: 60, hue: 'brown', attack: 0.004, pan, wet: 0.8 });
      burst(d, { t: t + 1, dur: 0.09, gain: 0.1 * far, from: 2400, to: 500, pan, wet: 0.8 });
      const n = Math.round(between(10, 34));
      for (let i = 0; i < n; i++) burst(d, { t: t + 1.5 + Math.random() ** 1.5 * 1.5, dur: 0.02, gain: 0.05 * far * Math.random(), from: 5200, to: 2600, q: 2, type: 'bandpass', attack: 0.001, pan: Math.max(-1, Math.min(1, pan + between(-0.25, 0.25))), wet: 0.5 });
    }, 0.8);
  },

  underwater(d) {
    const deep = d.hiss('brown', 'lowpass', 320, 0.6, 0.6);
    const wash = d.hiss('pink', 'bandpass', 480, 1.2, 0.05);
    d.drift(deep.f.frequency, 200, 520, 3, 8);
    d.drift(deep.g.gain, 0.35, 0.7, 3, 8);
    d.drift(wash.g.gain, 0.03, 0.14, 2, 6);
    d.every(4, 11, (t) => {
      const pan = between(-0.8, 0.8);
      const n = Math.round(between(5, 15));
      for (let i = 0; i < n; i++) {
        const f = between(240, 620);
        tone(d, { t: t + i * between(0.05, 0.12), dur: 0.12, attack: 0.012, gain: 0.03, pan, wet: 0.8, path: [[0, f], [0.09, f * 1.7]] });
      }
    });
    // something large that calls
    d.every(16, 36, (t) => {
      const f = between(120, 210);
      const pan = between(-0.7, 0.7);
      const path: [number, number][] = [[0, f], [1.1, f * 1.55], [2.1, f * 1.3], [3.8, f * 0.72]];
      tone(d, { t, dur: 4.4, attack: 0.8, gain: 0.07, type: 'triangle', pan, wet: 1.6, path });
      tone(d, { t: t + 0.08, dur: 4.2, attack: 0.9, gain: 0.02, pan, wet: 1.6, path: path.map(([s, h]) => [s, h * 2.01]) });
    }, 5);
  },

  space(d) {
    const f = d.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 2;
    f.frequency.value = 300;
    f.connect(d.out);
    const w = d.ctx.createGain();
    w.gain.value = 0.7;
    f.connect(w).connect(d.wet);
    d.drift(f.frequency, 160, 720, 5, 12);
    for (const [hz, g] of [[55, 0.09], [55.3, 0.09], [82.4, 0.065], [110.2, 0.05], [165, 0.028]] as const) {
      const o = d.ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz;
      const v = d.ctx.createGain();
      v.gain.value = g;
      o.connect(v).connect(f);
      o.start();
    }
    d.every(5, 13, (t) => {
      const hz = one([659.3, 740, 987.8, 1108.7, 1318.5]);
      tone(d, { t, dur: 6, attack: 1.8, gain: 0.012, pan: between(-0.9, 0.9), wet: 2, path: [[0, hz], [6, hz * 1.003]] });
    });
  },

  /** wood and rope, only on the chart */
  ship(d) {
    d.every(9, 23, (t) => {
      const pan = between(-0.6, 0.6);
      const n = Math.round(between(9, 20));
      const f = between(420, 760);
      let s = 0;
      for (let i = 0; i < n; i++) {
        burst(d, { t: t + s, dur: 0.03, gain: 0.045 * Math.sin(((i + 0.5) / n) * Math.PI), from: f * between(0.95, 1.05), to: f * 0.9, q: 9, type: 'bandpass', pan, wet: 0.5 });
        s += 0.028 + 0.05 * Math.abs(i / n - 0.45);
      }
    }, 6);
  },
};
LAYERS.waves = LAYERS.sea!;
LAYERS.forge = (d) => (LAYERS.fire!(d), LAYERS.city!(d));

/** how much of each layer the mix takes; found by measuring, so that no world is louder than the others */
const LEVEL: Record<string, number> = {
  wind: 1, blizzard: 0.62, desert: 1.4, sea: 0.5, stream: 0.9, rain: 1.35, storm: 1.4, birds: 3, insects: 2, night: 2, fire: 1.35,
  bells: 2.6, choir: 11, cave: 1.6, city: 0.75, machine: 1.7, battle: 5.5, underwater: 0.6, space: 0.45, ship: 40, firework: 2.6,
};

// ------------------------------------------------------------------ material shared by everything

const kept = new WeakMap<Ctx, Map<string, AudioBuffer>>();
function buffer(ctx: Ctx, key: string, seconds: number, rate: number, make: Make): AudioBuffer {
  let all = kept.get(ctx);
  if (!all) kept.set(ctx, (all = new Map()));
  let b = all.get(key);
  if (!b) {
    b = ctx.createBuffer(2, Math.floor(seconds * rate), rate);
    make(b.getChannelData(0), b.getChannelData(1), rate, dice(0.37 + key.length * 0.11));
    all.set(key, b);
  }
  return b;
}

const piece = (ctx: Ctx, key: string): AudioBuffer => buffer(ctx, key, LOOPS[key]![0], 32000, LOOPS[key]![1]);

function noise(ctx: Ctx, hue: Hue): AudioBuffer {
  return buffer(ctx, hue, 6, ctx.sampleRate, (l, r, rate, rnd) => {
    const fade = Math.floor(rate * 0.4);
    for (const c of [l, r]) {
      const long = new Float32Array(c.length + fade);
      let b0 = 0, b1 = 0, b2 = 0, low = 0;
      for (let i = 0; i < long.length; i++) {
        const w = rnd() * 2 - 1;
        if (hue === 'white') long[i] = w * 0.5;
        else if (hue === 'pink') {
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          long[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16;
        } else {
          low = (low + 0.02 * w) / 1.02;
          long[i] = low * 3.4;
        }
      }
      // the end runs into the beginning
      for (let i = 0; i < c.length; i++) {
        const k = Math.min(1, i / fade);
        c[i] = long[i]! * Math.sqrt(k) + (i < fade ? long[c.length + i]! * Math.sqrt(1 - k) : 0);
      }
    }
  });
}

/** The echo of a wide valley. */
function valley(ctx: Ctx): AudioBuffer {
  return buffer(ctx, 'valley', 3.4, ctx.sampleRate, (l, r, rate, rnd) => {
    const gap = Math.floor(0.021 * rate);
    for (const c of [l, r]) {
      let low = 0;
      for (let i = gap; i < c.length; i++) {
        const t = (i - gap) / rate;
        // the longer it lasts, the darker it gets
        low += ((rnd() * 2 - 1) - low) * Math.max(0.06, 0.75 * Math.exp(-t * 1.5));
        c[i] = low * Math.exp(-t * 1.75) * Math.min(1, t / 0.012);
      }
    }
  });
}

// ------------------------------------------------------------------ a mixture that plays

interface Task {
  next: number;
  min: number;
  max: number;
  fn: (t: number) => void;
}

/** The layers of one place, already connected and running. */
export class Bed {
  readonly names: string[];
  private dry: GainNode;
  private wet: GainNode;
  private tasks: Task[] = [];
  private sources: AudioScheduledSourceNode[] = [];

  constructor(ctx: Ctx, names: string[], seed: number, dry: AudioNode, room: AudioNode) {
    this.names = names;
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.dry.gain.value = this.wet.gain.value = 0;
    this.dry.connect(dry);
    this.wet.connect(room);
    const list = new Set(names.filter((n) => LAYERS[n]));
    // the more layers, the less of each
    const share = 1 / Math.sqrt(Math.max(1, list.size) * 0.7);
    for (const name of list) {
      const level = share * (LEVEL[name] ?? 1);
      const out = ctx.createGain();
      out.gain.value = level;
      out.connect(this.dry);
      const wet = ctx.createGain();
      wet.gain.value = level;
      wet.connect(this.wet);
      const own = this;
      const source = (b: AudioBuffer, at: number): AudioBufferSourceNode => {
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.start(0, at * b.duration);
        own.sources.push(s);
        return s;
      };
      const d: Desk = {
        ctx, out, wet, with: list, seed,
        every: (min, max, fn, first = between(0, min)) => void own.tasks.push({ next: ctx.currentTime + first, min, max, fn }),
        drift: (p, lo, hi, min = 2, max = 6) => {
          p.value = between(lo, hi);
          own.tasks.push({ next: ctx.currentTime, min, max, fn: (t) => void p.setTargetAtTime(between(lo, hi), t, between(min, max) / 3) });
        },
        hiss: (hue, type, freq, q, gain, to = out) => {
          const f = ctx.createBiquadFilter();
          f.type = type;
          f.frequency.value = freq;
          f.Q.value = q;
          const g = ctx.createGain();
          g.gain.value = gain;
          source(noise(ctx, hue), Math.random()).connect(f).connect(g).connect(to);
          return { f, g };
        },
        loop: (key, gain, wetPart = 0) => {
          const g = ctx.createGain();
          g.gain.value = gain;
          source(piece(ctx, key), Math.random()).connect(g).connect(out);
          if (wetPart) {
            const w = ctx.createGain();
            w.gain.value = wetPart;
            g.connect(w).connect(wet);
          }
          return g;
        },
      };
      LAYERS[name]!(d);
    }
  }

  /** Plans everything that happens until the given time. */
  plan(until: number): void {
    for (const k of this.tasks)
      while (k.next < until) {
        k.fn(k.next);
        k.next += between(k.min, k.max);
      }
  }

  fade(to: number, seconds: number, now: number): void {
    for (const g of [this.dry.gain, this.wet.gain]) {
      g.cancelScheduledValues(now);
      g.setTargetAtTime(to, now, seconds / 3.5);
    }
  }

  end(): void {
    this.tasks = [];
    for (const s of this.sources) s.stop();
    this.dry.disconnect();
    this.wet.disconnect();
  }
}

/** Everything behind the mixture: the big room and a guard against peaks. */
export function outlet(ctx: Ctx, to: AudioNode): { dry: AudioNode; room: AudioNode } {
  const guard = ctx.createDynamicsCompressor();
  guard.threshold.value = -16;
  guard.ratio.value = 4;
  guard.attack.value = 0.01;
  guard.release.value = 0.3;
  const loud = ctx.createGain();
  loud.gain.value = 1.7;
  guard.connect(loud).connect(to);
  // nothing below what a good loudspeaker plays anyway
  const floor = ctx.createBiquadFilter();
  floor.type = 'highpass';
  floor.frequency.value = 48;
  floor.connect(guard);
  const echo = ctx.createConvolver();
  echo.normalize = true;
  echo.buffer = valley(ctx);
  const back = ctx.createGain();
  back.gain.value = 0.9;
  echo.connect(back).connect(floor);
  return { dry: floor, room: echo };
}

export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ports: { dry: AudioNode; room: AudioNode } | null = null;
  private bed: Bed | null = null;
  private wish: { names: string[]; seed: number } | null = null;
  private clock = 0;
  private level = 1;

  get on(): boolean {
    return !!this.ctx;
  }

  /** Has to be called from a click or a key press. */
  start(): void {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext({ latencyHint: 'playback' });
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.level;
    this.master.connect(ctx.destination);
    this.ports = outlet(ctx, this.master);
    void ctx.resume();
    this.clock = window.setInterval(() => {
      if (document.hidden) {
        if (ctx.state === 'running') void ctx.suspend();
        return;
      }
      if (ctx.state === 'suspended') void ctx.resume();
      this.bed?.plan(ctx.currentTime + 1.6);
    }, 500);
    if (this.wish) this.set(this.wish.names, this.wish.seed);
    // the loops are calculated one by one in quiet moments, so that no flight stutters later on
    const keys = Object.keys(LOOPS);
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 300));
    const warm = (): void => {
      const key = keys.pop();
      if (!key || this.ctx !== ctx) return;
      piece(ctx, key);
      idle(warm);
    };
    idle(warm);
  }

  stop(): void {
    const { ctx, master } = this;
    if (!ctx || !master) return;
    clearInterval(this.clock);
    this.ctx = this.master = this.ports = null;
    this.bed = null;
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => void ctx.close(), 900);
  }

  /** Blends over to another place. */
  play(names: string[], id: string): void {
    let h = 7;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
    this.wish = { names, seed: h / 9973 };
    this.set(names, h / 9973);
  }

  private set(names: string[], seed: number): void {
    const { ctx, ports } = this;
    if (!ctx || !ports) return;
    const old = this.bed;
    if (old && old.names.join() === names.join()) return;
    const now = ctx.currentTime;
    if (old) {
      old.fade(0, 2.4, now);
      setTimeout(() => old.end(), 4200);
    }
    this.bed = new Bed(ctx, names, seed, ports.dry, ports.room);
    this.bed.plan(now + 1.6);
    this.bed.fade(1, 3.6, now);
  }

  /** Quieter while something else is being read. */
  duck(to: number): void {
    this.level = to;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(to, this.ctx.currentTime, 0.4);
  }

  /** The moment a world is discovered: a big drum and what it leaves behind. */
  arrive(): void {
    const { ctx, ports } = this;
    if (!ctx || !ports) return;
    const t = ctx.currentTime + 0.05;
    const d = { ctx, out: ports.dry, wet: ports.room } as unknown as Desk;
    tone(d, { t, dur: 1.5, attack: 0.004, gain: 0.5, wet: 0.5, path: [[0, 104], [0.09, 62], [0.8, 44]] });
    burst(d, { t, dur: 0.16, gain: 0.22, from: 1500, to: 180, hue: 'pink', wet: 0.7 });
    for (const [f, late] of [[146.8, 0], [220, 0.12], [293.7, 0.28], [440, 0.5]] as const)
      tone(d, { t: t + late, dur: 5.2, attack: 1.1, gain: 0.05, type: 'triangle', wet: 1.6, path: [[0, f], [5, f * 1.002]] });
  }
}

/**
 * Which layers belong to a world in a certain light. A mood can bring its own; otherwise crickets take over from the birds at
 * night, unless it freezes, and rain falls where the name of the mood says so.
 */
export function layersOf(sound: string[], mood?: { name: string; sound?: string[]; sun: { power: number }; dome: { stars?: number } }): string[] {
  if (mood?.sound) return mood.sound;
  const list = new Set(sound.map((s) => (s === 'waves' ? 'sea' : s)));
  if (!mood) return [...list];
  const name = mood.name;
  const cold = list.has('blizzard') || /winter|polar|schnee|weihnacht|kalt/i.test(name);
  const dark = (mood.dome.stars ?? 0) > 0.25 || mood.sun.power < 1.3;
  const wet = /regen|sturm|gewitter/i.test(name) && !/nach dem regen/i.test(name);
  if (dark || cold || wet) list.delete('birds');
  if (!dark || cold || wet) list.delete('night');
  else if (sound.includes('birds') && !list.has('sea')) list.add('night');
  if (wet) list.add('rain');
  else if (!sound.includes('rain') || (!dark && sound.includes('birds'))) list.delete('rain');
  if (wet && /sturm|gewitter/i.test(name)) list.add('storm');
  return [...list];
}
