/** Shared shader code. Every surface in the atlas is lit by the same few lines. */

export const AIR_UNIFORMS = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform vec3 uGroundColor;
uniform vec3 uHaze;
uniform vec3 uHazeSun;
uniform vec4 uHazeP;      // density, height falloff, start distance, max
uniform float uTime;
uniform float uInk;       // 0 = coloured, 1 = line drawing
uniform vec3 uInkLine;
uniform vec3 uInkBase;
uniform sampler2D uNoise; // r fbm, gb gradient, a grain (tiling)
`;

export const SHADOW_PARS = /* glsl */ `
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform float uShadowOn;
uniform float uShadowTexel;

float sunShadow(vec3 wp, vec3 n) {
  if (uShadowOn < 0.01) return 1.0;
  vec4 s = uShadowMatrix * vec4(wp + n * 0.09, 1.0);
  vec3 c = s.xyz;
  if (c.x < 0.002 || c.y < 0.002 || c.x > 0.998 || c.y > 0.998 || c.z > 1.0) return 1.0;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
  float lit = 0.0;
  for (int i = 0; i < 9; i++) {
    float f = float(i);
    float q = sqrt((f + 0.5) / 9.0) * 2.3;
    float t = f * 2.3999632;
    vec2 o = r * vec2(cos(t), sin(t)) * q * uShadowTexel;
    lit += step(c.z - 0.0009, texture2D(uShadowMap, c.xy + o).r);
  }
  return mix(1.0, lit / 9.0, uShadowOn);
}
`;

export const LIGHT = /* glsl */ `
vec3 lightUp(vec3 albedo, vec3 n, float ao, float sh, float back) {
  float nl = dot(n, uSunDir);
  float sun = smoothstep(-0.12, 1.0, nl);
  sun = mix(sun * sun * (1.2 - 0.2 * sun), max(nl, 0.0), 0.45);
  float up = n.y * 0.5 + 0.5;
  vec3 amb = mix(uGroundColor, uSkyColor, up * up) * ao;
  vec3 lit = amb + uSunColor * sun * sh * mix(0.72, 1.0, ao);
  lit += uSunColor * uGroundColor * (1.0 - up) * 0.18 * ao;
  lit += uSunColor * back * smoothstep(0.1, -0.9, nl) * 0.32 * sh;
  return albedo * lit;
}

vec3 throughAir(vec3 col, vec3 wp) {
  vec3 d = wp - cameraPosition;
  float l = length(d);
  vec3 v = d / l;
  float s = max(0.0, l - uHazeP.z);
  // exponential height fog, integrated along the ray
  float k = v.y * uHazeP.y;
  float hf = exp(-max(cameraPosition.y, -20.0) * uHazeP.y);
  float integ = abs(k * s) < 1e-3 ? s : (1.0 - exp(-clamp(k * s, -40.0, 40.0))) / k;
  float f = 1.0 - exp(-uHazeP.x * hf * max(integ, 0.0));
  f = min(f, uHazeP.w);
  float toSun = pow(max(dot(v, uSunDir), 0.0), 5.0);
  return mix(col, mix(uHaze, uHazeSun, toSun), f);
}
`;

/** Contour drawing used for unexplored worlds and for the opening. */
export const INK = /* glsl */ `
float inkLine(float v, float width) {
  float w = fwidth(v);
  float d = abs(fract(v - 0.5) - 0.5) / max(w, 1e-5);
  return (1.0 - smoothstep(width - 0.6, width + 0.6, d)) * (1.0 - smoothstep(0.35, 0.8, w));
}
vec3 inkRelief(float h, vec3 n) {
  float minor = inkLine(h * 1.6, 0.55);
  float major = inkLine(h * 0.4, 1.0);
  float shade = clamp(dot(n, normalize(vec3(-0.6, 0.7, -0.5))), 0.0, 1.0);
  vec3 c = uInkBase * (0.55 + 0.9 * shade);
  return c + uInkLine * (minor * 0.3 + major * 0.85);
}
`;
