// Hand-rolled GLSL ES 1.00 shaders (compatible with both WebGL2 and WebGL1).

export const VERTEX_SHADER = `
precision highp float;

attribute vec3 a_posA;
attribute vec3 a_posB;
attribute vec3 a_seed;

uniform float u_time;
uniform float u_morph;
uniform float u_dpr;
uniform vec2 u_res;
uniform vec2 u_rot;
uniform vec2 u_offset;
uniform float u_scale;
uniform vec2 u_mouse;
uniform float u_mouse_active;
uniform vec2 u_pulse_pos;
uniform float u_pulse_age;
uniform float u_scroll_vel;
uniform float u_scatter;
uniform float u_reduced;

varying float v_depth;
varying float v_excite;
varying float v_lum;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Fast smooth 3D trig curl displacement for organic fluid drift
vec3 curlField(vec3 p, float t) {
  return vec3(
    sin(p.y * 2.1 + t * 0.65) + cos(p.z * 1.7 - t * 0.45),
    cos(p.z * 2.0 + t * 0.55) + sin(p.x * 1.8 + t * 0.4),
    sin(p.x * 2.2 - t * 0.6) + cos(p.y * 1.9 + t * 0.5)
  ) * 0.032;
}

void main() {
  // Staggered per-particle morph timing for wave-like physical transition
  float delay = a_seed.x * 0.34;
  float m = clamp((u_morph - delay) / 0.66, 0.0, 1.0);
  float ease = m * m * (3.0 - 2.0 * m);

  vec3 pos = mix(a_posA, a_posB, ease);

  // Mid-flight sculptural swirl arc during morph
  float arc = sin(ease * 3.14159265) * (1.0 - u_reduced);
  vec3 swirlDir = normalize(cross(pos + vec3(0.01, 0.02, 0.03), vec3(0.0, 1.0, 0.25)));
  pos += swirlDir * arc * (0.28 + a_seed.x * 0.32);

  // Gentle organic breathing drift
  if (u_reduced < 0.5) {
    pos += curlField(pos + a_seed.x * 3.14, u_time);
  }

  // Secret Spacebar scatter / magnetic burst
  if (u_scatter > 0.001 && u_reduced < 0.5) {
    vec3 outDir = normalize(pos + vec3(a_seed.x - 0.5, a_seed.y - 1.0, a_seed.z - 0.5) * 0.5);
    pos += outDir * u_scatter * (0.65 + a_seed.z * 1.1);
  }

  // Scroll inertia stretch along Z
  pos.z *= 1.0 + clamp(abs(u_scroll_vel) * 0.25, 0.0, 0.55) * (1.0 - u_reduced);

  // Model rotation (auto + drag + pointer parallax)
  pos.xz = rot2(u_rot.x) * pos.xz;
  pos.yz = rot2(u_rot.y) * pos.yz;

  // Perspective projection
  float camZ = 4.6;
  float zDist = camZ - pos.z;
  float persp = 2.45 / max(1.1, zDist);
  float aspect = u_res.x / max(1.0, u_res.y);

  vec2 ndc = vec2(pos.x * persp * u_scale / aspect, pos.y * persp * u_scale) + u_offset;

  // 3D-feel cursor ferrofluid repulsion & tangential swirl in aspect-corrected space
  float excite = 0.0;
  if (u_mouse_active > 0.01 && u_reduced < 0.5) {
    vec2 diff = vec2((ndc.x - u_mouse.x) * aspect, ndc.y - u_mouse.y);
    float d = length(diff);
    float influence = exp(-d * d * 7.8) * u_mouse_active;
    vec2 dir = diff / max(0.001, d);
    vec2 tang = vec2(-dir.y, dir.x);
    vec2 push = (dir * 0.085 + tang * 0.045) * influence;
    ndc += vec2(push.x / aspect, push.y);
    excite += influence;
  }

  // Expanding click shockwave ripple
  if (u_pulse_age < 1.6 && u_reduced < 0.5) {
    vec2 pDiff = vec2((ndc.x - u_pulse_pos.x) * aspect, ndc.y - u_pulse_pos.y);
    float pd = length(pDiff);
    float radius = u_pulse_age * 1.45;
    float ring = exp(-pow((pd - radius) * 9.0, 2.0)) * max(0.0, 1.0 - u_pulse_age / 1.6);
    vec2 pDir = pDiff / max(0.001, pd);
    ndc += vec2(pDir.x / aspect, pDir.y) * ring * 0.055;
    excite += ring * 1.2;
  }

  gl_Position = vec4(ndc, clamp(-pos.z * 0.15, -0.95, 0.95), 1.0);

  // Depth [0 = far, 1 = near]
  float depth = clamp((pos.z + 1.8) / 3.6, 0.0, 1.0);
  v_depth = depth;
  v_excite = clamp(excite, 0.0, 1.2);
  v_lum = a_seed.z;

  // Depth-of-field point sizing
  float focalDist = abs(pos.z - 0.35);
  float size = (1.15 + depth * 2.15 + focalDist * 0.75 + v_excite * 1.55) * a_seed.y * u_dpr;
  gl_PointSize = clamp(size, 1.0, 11.0 * u_dpr);
}
`;

export const FRAGMENT_SHADER = `
precision mediump float;

varying float v_depth;
varying float v_excite;
varying float v_lum;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv);
  if (dist > 0.5) discard;

  // Crisp core on focal plane, gentle bokeh softness on near/far particles
  float sharpness = mix(0.06, 0.34, v_depth);
  float disc = smoothstep(0.5, sharpness, dist);

  // Refined mineral palette: warm alabaster ivory + cool silver-celadon excitation
  vec3 ivory = vec3(0.945, 0.937, 0.910);
  vec3 silverMist = vec3(0.815, 0.895, 0.865);
  vec3 col = mix(ivory, silverMist, clamp(v_excite * 0.85, 0.0, 1.0));

  float alpha = disc * (0.11 + v_depth * 0.62) * (0.55 + v_lum * 0.45);
  alpha = clamp(alpha + v_excite * disc * 0.38, 0.0, 0.94);

  gl_FragColor = vec4(col, alpha);
}
`;
