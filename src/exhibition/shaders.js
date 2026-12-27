import { MAX } from './cast.js';

// Units: 1 = one CSS pixel on the plane z = 0, y pointing up.
const common = /* glsl */ `
uniform float uHand, uT, uDt, uScale, uX0, uY0, uD, uTravel, uGust;
uniform vec2 uView, uStretch;
uniform vec3 uMouse;   // x, y, radius of the ring
uniform vec4 uRipple;  // x, y, radius of the wave, strength
uniform sampler2D tTarget, tSeed, tPieces;
// row 0: x, y, rotation, size; 1: heat, brightness, radius, age; 2: depth, upright rotation, half thickness
vec4 piece(float w, float row) { return texture2D(tPieces, vec2((floor(w) - 0.5) / ${MAX}.0, (row + 0.5) / 3.0)); }
const float ZF = -1000.0;
float zNear() { return uD * 0.68; }
float persp(float z) { return uD / max(uD - z, 40.0); }
float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// ABC flow: gentle eddies that neither gather nor scatter the particles
vec3 flow(vec3 p, float t) {
  vec3 a = vec3(sin(p.z + t) + cos(p.y * 1.1), sin(p.x - t * 0.8) + cos(p.z * 0.9), sin(p.y * 1.2 + t * 0.6) + cos(p.x));
  p = p.yzx * 2.3 + a * 0.6;
  vec3 b = vec3(sin(p.z - t) + cos(p.y), sin(p.x + t) + cos(p.z), sin(p.y) + cos(p.x - t));
  return a * 0.6 + b * 0.35;
}`;

export const velocity =
  common +
  /* glsl */ `
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 P = texture2D(tPos, uv), V = texture2D(tVel, uv), A = texture2D(tTarget, uv), S = texture2D(tSeed, uv);
  vec3 p = P.xyz, v = V.xyz;
  float heat = 0.0;
  vec3 f = flow(p * 0.0036 + S.xyz * 0.35, uT * 0.22);
  if (A.w > 0.5) {
    vec4 E = piece(A.w, 0.0), F = piece(A.w, 1.0);
    float c = cos(E.z), s = sin(E.z);
    vec4 G = piece(A.w, 2.0);
    float cy = cos(G.y), sy = sin(G.y);
    vec3 a = vec3(A.x * cy + A.z * sy, A.y, A.z * cy - A.x * sy);
    vec3 goal = vec3(mat2(c, s, -s, c) * a.xy * E.w + E.xy, a.z * E.w + G.x) * uScale + vec3(uX0, uY0, 0.0);
    // the piece writes itself from left to right and then holds firm
    float at = smoothstep(0.0, 0.25, F.w - (A.x / 800.0 + 0.5) * 0.3 - S.x * 0.12);
    float settled = smoothstep(0.6, 1.4, F.w);
    vec3 d = goal - p;
    float dist = length(d);
    v += (d * mix(34.0 + 40.0 * S.y, 90.0 + 70.0 * S.y, settled) + f * min(dist, 240.0) * mix(5.0, 1.5, settled)) * at * uDt;
    v += f * 7.0 * uDt;
    v *= exp(-uDt * mix(1.1, mix(9.0, 16.0, settled), at));
    heat = max(step(0.25, fract(A.w)), F.x);
  } else {
    vec3 want = f * vec3(17.0, 17.0, 12.0) + vec3(0.0, 4.0, uTravel * (0.5 + S.y));
    v += (want - v) * (1.0 - exp(-uDt * (0.9 + min(uTravel * 0.004, 4.0))));
    float home = mix(ZF * 0.7, zNear() * 0.7, S.z);
    v.z += (home - p.z) * 0.12 * uDt * step(uTravel, 1.0);
  }
  // cursor ring: pushes outwards only what lies in the band
  vec2 q = p.xy * persp(p.z) - uMouse.xy;
  float r = max(length(q), 1.0), R = uMouse.z;
  float band = smoothstep(R - 80.0, R, r) - smoothstep(R, R + 55.0, r);
  float core = exp(-r * r / 3600.0);
  v.xy += q / r * mix(band * mix(50.0, 220.0, uHand), core * 1000.0 * uHand, step(0.5, A.w)) * uDt;
  // wave
  vec2 o = p.xy - uRipple.xy;
  float ro = max(length(o), 1.0), on = exp(-pow((ro - uRipple.z) / 46.0, 2.0)) * uRipple.w;
  v += vec3(o / ro, 0.5 * S.x) * on * uDt;
  // spiral gust
  vec2 e = p.xy - vec2(uX0, uY0);
  float re = max(length(e), 1.0);
  e /= re;
  v += vec3(e * 0.75 + vec2(-e.y, e.x) * 0.65, (S.x - 0.35) * 1.3) * uGust * (0.35 + S.y);
  gl_FragColor = vec4(v, V.w + (heat - V.w) * (1.0 - exp(-uDt * 6.0)));
}`;

export const position =
  common +
  /* glsl */ `
void main() {
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 P = texture2D(tPos, uv), V = texture2D(tVel, uv), A = texture2D(tTarget, uv), S = texture2D(tSeed, uv);
  vec3 p = P.xyz + V.xyz * uDt;
  float held = step(0.5, A.w);
  if (held < 0.5) {
    // the screen changed size: the dust spreads over the new one
    p.xy *= uStretch;
    // whoever passes the camera is born again far away, somewhere else
    if (p.z > zNear()) {
      p.z = ZF;
      p.xy = (vec2(chance(uv + uT), chance(uv.yx - uT)) - 0.5) * uView * 1.15 / persp(ZF);
    }
    vec2 lim = (uView * 0.5 + 50.0) / persp(p.z);
    p.xy = mix(p.xy, p.xy - sign(p.xy) * lim * 2.0, step(lim, abs(p.xy)) * step(uTravel, 1.0));
  }
  gl_FragColor = vec4(p, P.w + (held - P.w) * (1.0 - exp(-uDt * mix(0.9, 3.5, held))));
}`;

export const vertex =
  common +
  /* glsl */ `
uniform sampler2D tPos, tVel;
uniform float uDpr, uDust, uHush;
uniform vec4 uQuiet; // centre and half size of the box kept clear of loose dust
attribute vec2 ref;
varying vec3 vColor;
varying float vSide, vStretch, vAlpha;
varying vec2 vDir;
void main() {
  vec4 P = texture2D(tPos, ref), V = texture2D(tVel, ref), S = texture2D(tSeed, ref);
  vec3 p = P.xyz;
  vec4 A = texture2D(tTarget, ref);
  vec4 F = A.w > 0.5 ? piece(A.w, 1.0) : vec4(0.0, 1.0, 2.4, 0.0);
  float pres = clamp(P.w, 0.0, 1.0), k = persp(p.z);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  float r = length(p.xy * k - uMouse.xy), R = uMouse.z;
  float band = smoothstep(R - 80.0, R, r) - smoothstep(R, R + 55.0, r);
  float close = smoothstep(140.0, 440.0, p.z) * (1.0 - pres);
  float dust = (1.35 + S.y * S.y * 2.5) * k * (1.0 + close * 1.15 + band * 0.7);
  // the halo needs room around the core so sculptures radiate light
  float side = mix(dust, F.z * (0.85 + S.y * 0.5), pres) * 1.6;
  // the speed seen on screen stretches the particle into a capsule
  vec2 vt = k * (V.xy + p.xy * V.z / max(uD - p.z, 40.0));
  float speed = length(vt);
  vDir = speed > 1.0 ? vt / speed : vec2(1.0, 0.0);
  vStretch = min(speed * 0.022, 70.0) * smoothstep(20.0, 160.0, speed);
  vSide = side;
  float visible = max(pres, step(S.w, uDust));
  vec2 beyond = abs(p.xy * k - uQuiet.xy) - uQuiet.zw;
  float quiet = 1.0 - smoothstep(0.0, 36.0, max(beyond.x, beyond.y));
  visible *= mix(1.0 - quiet * uHush, 1.0, pres);
  gl_PointSize = visible < 0.02 ? 0.0 : (side + vStretch) * uDpr;
  float twinkle = 0.76 + 0.24 * sin(uT * (0.7 + S.x * 2.2) + S.z * 40.0);
  vec3 dusty = mix(vec3(0.45, 0.48, 0.58), vec3(0.8, 0.62, 0.38), step(0.82, S.x));
  vec3 pale = mix(vec3(0.76, 0.8, 0.9), vec3(1.0, 0.95, 0.85), S.z);
  vec3 heat = mix(vec3(2.0, 0.16, 0.04), vec3(2.8, 0.38, 0.1), S.z * S.z);
  vColor = mix(dusty * (1.0 + band * 0.7), mix(pale, heat, V.w), pres);
  // organic shimmer across particles gives sculptural grain and life
  vColor *= mix(1.0, 0.52 + 1.15 * S.w * S.w, pres);
  // the far side of a piece with volume is dimmer
  float thick = A.w > 0.5 ? piece(A.w, 2.0).z * uScale : 0.0;
  if (thick > 0.0) vColor *= mix(1.0, mix(0.14, 1.25, smoothstep(-thick, thick, p.z)), pres);
  float far = smoothstep(ZF, ZF * 0.55, p.z);
  float nearFade = 1.0 - smoothstep(220.0, 460.0, p.z) * 0.82;
  vAlpha = visible * twinkle * mix(0.62 * far * nearFade, 0.92 * F.y, pres) * side / (side + vStretch * 0.55);
}`;

export const fragment = /* glsl */ `
varying vec3 vColor;
varying float vSide, vStretch, vAlpha;
varying vec2 vDir;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * vec2(1.0, -1.0) * (vSide + vStretch);
  p = vec2(dot(p, vDir), dot(p, vec2(-vDir.y, vDir.x)));
  p.x -= clamp(p.x, -vStretch * 0.5, vStretch * 0.5);
  float r = 2.0 * length(p) / vSide;
  if (r > 1.0) discard;
  // bright optical core with soft atmospheric airglow
  float core = exp(-r * r * 10.5), halo = 0.28 * exp(-r * 3.4) * (1.0 - r);
  vec3 color = mix(vColor, vec3(dot(vColor, vec3(0.38, 0.42, 0.2))), core * 0.25);
  gl_FragColor = vec4(color * (core + halo) * 1.25 * vAlpha, 1.0);
}`;

export const backdropV = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
export const backdropF = /* glsl */ `
varying vec2 vUv;
uniform vec3 uColorA, uColorB;
uniform vec2 uView, uEye;
uniform float uT;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
float cloud(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main() {
  vec2 p = (vUv - 0.5) * vec2(uView.x / uView.y, 1.0) * 1.7 + uEye * 0.05;
  float t = uT * 0.025;
  float w = cloud(p + vec2(t, -t * 0.6));
  float a = cloud(p * 1.1 + w * 1.6 + vec2(-t, t)), b = cloud(p * 0.9 - w * 1.4 + vec2(4.0 + t, 2.0));
  // black is really black: the colour only shows in a few wisps, never as a veil over everything
  float wisp = smoothstep(0.42, 0.88, a), other = smoothstep(0.5, 0.92, b);
  vec3 c = uColorA * wisp * wisp * 0.9 + uColorB * other * other * 0.8;
  c *= 1.0 - 0.55 * smoothstep(0.35, 0.95, length(vUv - vec2(0.5, 0.58)));
  // the grain follows the light, so it hides the bands in the wisps and leaves the black alone
  gl_FragColor = vec4(c * (0.88 + 0.24 * h(gl_FragCoord.xy + fract(uT))), 1.0);
}`;

// ---------- threads ----------
// Each end reads its particle's position from the simulation texture itself: threads
// follow the flight at no cost to the processor, and vanish when stretched too far.
export const threadV =
  common +
  /* glsl */ `
uniform sampler2D tPos, tVel;
attribute vec2 ref, pair;
varying vec3 vColor;
void main() {
  vec4 P = texture2D(tPos, ref), Q = texture2D(tPos, pair);
  vec4 A = texture2D(tTarget, ref), B = texture2D(tTarget, pair);
  vec3 p = P.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  float natural = max(distance(A.xyz, B.xyz) * uScale, 1.0);
  float whole = 1.0 - smoothstep(1.5, 3.5, distance(p, Q.xyz) / natural);
  float thick = piece(max(A.w, 1.0), 2.0).z * uScale;
  float front = thick > 0.0 ? mix(0.1, 1.0, smoothstep(-thick, thick, p.z)) : 1.0;
  float heat = texture2D(tVel, ref).w;
  vColor = mix(vec3(0.42, 0.44, 0.5), vec3(1.6, 0.2, 0.06), heat) * whole * front * min(P.w, Q.w) * 0.34 * step(0.5, A.w);
}`;
export const threadF = /* glsl */ `
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`;

// ---------- developing ----------
// Last pass: travel trails, exposure and colour. The curve 1 - exp(-x) squeezes
// strong light instead of cutting it, so the heart of each piece keeps colour and detail.
export const developing = {
  uniforms: {
    tDiffuse: { value: null },
    uTravel: { value: 0 },
    uAspect: { value: 1 },
    uT: { value: 0 },
  },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTravel, uAspect, uT;
varying vec2 vUv;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 d = vUv - 0.5;
  float r = length(d * vec2(uAspect, 1.0));
  vec3 c;
  if (uTravel > 0.01) {
    // a blur out of the centre; red and blue come apart at the edges
    c = vec3(0.0);
    float sum = 0.0, jitter = h(gl_FragCoord.xy) / 9.0, split = 0.02 * uTravel * r;
    for (int i = 0; i < 9; i++) {
      float t = float(i) / 9.0 + jitter, e = 1.0 - uTravel * (0.04 + 0.3 * r) * t, w = 1.0 - 0.6 * t;
      vec4 g = texture2D(tDiffuse, 0.5 + d * e);
      c += vec3(texture2D(tDiffuse, 0.5 + d * e * (1.0 + split)).r, g.g, texture2D(tDiffuse, 0.5 + d * e * (1.0 - split)).b) * w;
      sum += w;
    }
    c *= mix(1.0, 1.5, uTravel) / sum;
    c += vec3(0.17, 0.17, 0.2) * exp(-r * r * 26.0) * uTravel * 0.5;
  } else c = texture2D(tDiffuse, vUv).rgb;
  // a toe: what is almost black goes to black, like a pixel that is off
  float lit = dot(c, vec3(0.21, 0.72, 0.07));
  c *= lit / (lit + 0.0022);
  c = 1.0 - exp(-c * 1.05);
  c = max(mix(vec3(dot(c, vec3(0.21, 0.72, 0.07))), c, 1.22), 0.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  gl_FragColor = vec4(c + (h(gl_FragCoord.xy + fract(uT)) - 0.5) / 255.0, 1.0);
}`,
};
