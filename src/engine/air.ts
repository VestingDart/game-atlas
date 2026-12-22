import { Color, Matrix4, Vector3, Vector4, type IUniform, type Texture } from 'three';

/**
 * Light and atmosphere of a world. Colours are hex strings in sRGB, intensities are multipliers.
 * A world has one to three moods the player can switch between.
 */
export interface Mood {
  name: string;
  /** layers of sound, if they differ from what the world brings, see engine/sound.ts */
  sound?: string[];
  /** compass bearing the sun shines from (0 = north, 90 = east) and height above the horizon, degrees */
  sun: { from: number; height: number; color: string; power: number };
  /** ambient light from above / reflected from below */
  sky: string;
  ground: string;
  ambient?: number;
  /** what distance fades into, and its colour looking towards the sun */
  haze: string;
  hazeSun?: string;
  /** 0 = crystal clear, 1 = normal air, 3 = thick fog */
  hazeDensity?: number;
  /** units above sea level at which haze has thinned out noticeably */
  hazeHeight?: number;
  /** backdrop */
  dome: { top: string; bottom: string; stars?: number; aurora?: string; clouds?: number; cloudColor?: string; sunSize?: number };
  /**
   * Surrounding sea, sand, snow or clouds, near and far tone. `lake` gives lakes and rivers inside the world their own
   * two tones; without it they take the colours of the surroundings, which is only right when those are water.
   */
  water?: { shallow: string; deep: string; foam?: string; lake?: [string, string] };
  exposure?: number;
  bloom?: number;
  saturation?: number;
  contrast?: number;
}

/** Uniforms shared by reference between all materials of one world. */
export interface AirUniforms {
  [k: string]: IUniform;
  uSunDir: IUniform<Vector3>;
  uSunColor: IUniform<Color>;
  uSkyColor: IUniform<Color>;
  uGroundColor: IUniform<Color>;
  uHaze: IUniform<Color>;
  uHazeSun: IUniform<Color>;
  uHazeP: IUniform<Vector4>;
  uTime: IUniform<number>;
  uInk: IUniform<number>;
  uInkLine: IUniform<Color>;
  uInkBase: IUniform<Color>;
  uNoise: IUniform<Texture | null>;
  uShadowMap: IUniform<Texture | null>;
  uShadowMatrix: IUniform<Matrix4>;
  uShadowOn: IUniform<number>;
  uShadowTexel: IUniform<number>;
  uWater: IUniform<Color>;
  uWaterDeep: IUniform<Color>;
  uLake: IUniform<Color>;
  uLakeDeep: IUniform<Color>;
}

/** Things that exist once for the whole atlas. */
export const shared = {
  uTime: { value: 0 } as IUniform<number>,
  uNoise: { value: null } as IUniform<Texture | null>,
  uShadowMap: { value: null } as IUniform<Texture | null>,
  uShadowMatrix: { value: new Matrix4() } as IUniform<Matrix4>,
  uShadowTexel: { value: 1 / 2048 } as IUniform<number>,
  uInkLine: { value: new Color('#f2600c') } as IUniform<Color>,
  uInkBase: { value: new Color('#10181c') } as IUniform<Color>,
};

export function createAir(): AirUniforms {
  return {
    uSunDir: { value: new Vector3(0, 1, 0) },
    uSunColor: { value: new Color(1, 1, 1) },
    uSkyColor: { value: new Color(0.5, 0.5, 0.5) },
    uGroundColor: { value: new Color(0.2, 0.2, 0.2) },
    uHaze: { value: new Color(0, 0, 0) },
    uHazeSun: { value: new Color(0, 0, 0) },
    uHazeP: { value: new Vector4(0.004, 0.05, 40, 1) },
    uInk: { value: 0 },
    uShadowOn: { value: 0 },
    uWater: { value: new Color('#2a6470') },
    uWaterDeep: { value: new Color('#0b2230') },
    uLake: { value: new Color('#2a6470') },
    uLakeDeep: { value: new Color('#0b2230') },
    ...shared,
  };
}

/** Everything a mood means, resolved to numbers so that two moods can be mixed. */
export interface AirState {
  sunDir: Vector3;
  sun: Color;
  sky: Color;
  ground: Color;
  haze: Color;
  hazeSun: Color;
  hazeP: Vector4;
  water: Color;
  waterDeep: Color;
  lake: Color;
  lakeDeep: Color;
  foam: Color;
  domeTop: Color;
  domeBottom: Color;
  aurora: Color;
  cloud: Color;
  stars: number;
  auroraOn: number;
  clouds: number;
  sunSize: number;
  exposure: number;
  bloom: number;
  saturation: number;
  contrast: number;
}

export function sunVector(from: number, height: number, out = new Vector3()): Vector3 {
  const a = (from * Math.PI) / 180;
  const h = (height * Math.PI) / 180;
  return out.set(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}

export function resolveMood(m: Mood): AirState {
  const amb = m.ambient ?? 1;
  const c = (s: string, k = 1) => new Color(s).multiplyScalar(k);
  return {
    sunDir: sunVector(m.sun.from, m.sun.height),
    sun: c(m.sun.color, m.sun.power),
    sky: c(m.sky, amb),
    ground: c(m.ground, amb),
    haze: c(m.haze),
    hazeSun: c(m.hazeSun ?? m.haze),
    hazeP: new Vector4(0.0042 * (m.hazeDensity ?? 1), 1 / (m.hazeHeight ?? 26), 55, 1),
    water: c(m.water?.shallow ?? '#3c7f86'),
    waterDeep: c(m.water?.deep ?? '#0e2c3a'),
    lake: c(m.water?.lake?.[0] ?? m.water?.shallow ?? '#3c7f86'),
    lakeDeep: c(m.water?.lake?.[1] ?? m.water?.deep ?? '#0e2c3a'),
    foam: c(m.water?.foam ?? '#dfe8e4'),
    domeTop: c(m.dome.top),
    domeBottom: c(m.dome.bottom),
    aurora: c(m.dome.aurora ?? '#000000'),
    cloud: c(m.dome.cloudColor ?? '#ffffff'),
    stars: m.dome.stars ?? 0,
    auroraOn: m.dome.aurora ? 1 : 0,
    clouds: m.dome.clouds ?? 0,
    sunSize: m.dome.sunSize ?? 1,
    exposure: m.exposure ?? 1,
    bloom: m.bloom ?? 1,
    saturation: m.saturation ?? 1,
    contrast: m.contrast ?? 1,
  };
}

export function mixAir(a: AirState, b: AirState, t: number, out: AirState): AirState {
  if (t <= 0) t = 0;
  if (t >= 1) t = 1;
  out.sunDir.copy(a.sunDir).lerp(b.sunDir, t).normalize();
  for (const k of ['sun', 'sky', 'ground', 'haze', 'hazeSun', 'water', 'waterDeep', 'lake', 'lakeDeep', 'foam', 'domeTop', 'domeBottom', 'aurora', 'cloud'] as const) out[k].copy(a[k]).lerp(b[k], t);
  out.hazeP.copy(a.hazeP).lerp(b.hazeP, t);
  for (const k of ['stars', 'auroraOn', 'clouds', 'sunSize', 'exposure', 'bloom', 'saturation', 'contrast'] as const) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

export function cloneAir(a: AirState): AirState {
  const o = { ...a } as AirState;
  for (const k of Object.keys(a) as (keyof AirState)[]) {
    const v = a[k];
    if (typeof v === 'object') (o as unknown as Record<string, unknown>)[k] = (v as Color).clone();
  }
  return o;
}

export function applyAir(u: AirUniforms, s: AirState): void {
  u.uSunDir.value.copy(s.sunDir);
  u.uSunColor.value.copy(s.sun);
  u.uSkyColor.value.copy(s.sky);
  u.uGroundColor.value.copy(s.ground);
  u.uHaze.value.copy(s.haze);
  u.uHazeSun.value.copy(s.hazeSun);
  u.uHazeP.value.copy(s.hazeP);
  u.uWater.value.copy(s.water);
  u.uWaterDeep.value.copy(s.waterDeep);
  u.uLake.value.copy(s.lake);
  u.uLakeDeep.value.copy(s.lakeDeep);
}
