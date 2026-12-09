// One particle system, many shapes. Blends aFrom -> aTo with a per-particle delay (aSeed),
// adds simplex drift, then per-shape behaviour keyed on meta.x (see src/scene/kinds.ts).

uniform float uTime;
uniform float uMorph;
uniform float uSize;
uniform float uPixelRatio;
uniform float uDrift;
uniform float uAlpha;
uniform vec2 uRes;        // CSS px
uniform vec2 uPointer;    // CSS px, origin top-left
uniform float uPointerOn;
uniform float uPointerR;  // CSS px
uniform float uFocal;     // CSS px per world unit at distance 1
uniform vec4 uLayer;      // network layer brightness
uniform mat3 uStateRot;   // Bloch state vector rotation (+Y -> state)
uniform float uGate;      // circuit progress 0..1
uniform vec4 uWireHi;     // hover highlight per wire 0..3
uniform vec4 uReveal;     // constellation line reveal per card
uniform vec4 uNodeHi;
uniform vec3 uRingAxis[4];
uniform vec4 uRingAngle;
uniform vec4 uRingHi;
uniform float uBurst;
uniform float uParallax;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColHeat;
uniform float uHue;
uniform float uHeat;
uniform float uDim;
uniform float uRecede;
uniform float uNameGain;
uniform float uFieldGain; // fewer px per particle on small screens → dimmer field

attribute vec3 aFrom;
attribute vec3 aTo;
attribute vec4 aFromMeta;
attribute vec4 aToMeta;
attribute float aSeed;

varying vec3 vColor;
varying float vAlpha;

// Simplex 3D noise (Ashima Arts / Stefan Gustavson, MIT).
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float pick(vec4 v, float i) { return i < 0.5 ? v.x : (i < 1.5 ? v.y : (i < 2.5 ? v.z : v.w)); }
float pick4(vec4 v, float i) { return i > 3.5 ? 0.0 : pick(v, i); }

vec3 ringAxis(float i) {
  return i < 0.5 ? uRingAxis[0] : (i < 1.5 ? uRingAxis[1] : (i < 2.5 ? uRingAxis[2] : uRingAxis[3]));
}

vec3 rotAxis(vec3 p, vec3 k, float a) {
  float c = cos(a);
  float s = sin(a);
  return p * c + cross(k, p) * s + k * dot(k, p) * (1.0 - c);
}

// Per-shape behaviour. Returns the live position; writes brightness b and whiten w.
vec3 resolve(vec3 p, vec4 m, out float b, out float w) {
  float kind = m.x;
  float g = m.y;
  float t = m.z;
  float e = m.w;
  b = 1.0;
  w = 0.0;
  if (kind < 0.5) { // FIELD: vertical parallax, wrapped
    p.y = mod(p.y + uParallax * (0.3 + 0.7 * t) + e, 2.0 * e) - e;
    b = (0.55 + 0.9 * t) * uFieldGain;
  } else if (kind < 1.5) { // HUB
    float lit = pick(uLayer, g);
    b = 0.45 + 0.9 * lit;
    w = 0.3 * lit;
  } else if (kind < 2.5) { // EDGE: pulses travel layer to layer
    float lit = pick(uLayer, g);
    float cyc = fract(uTime * 0.11 + e) * 4.0 - g;
    float pulse = (cyc > 0.0 && cyc < 1.0) ? smoothstep(0.08, 0.0, abs(t - cyc)) : 0.0;
    b = 0.2 + 0.3 * lit + pulse * (0.35 + 1.1 * lit);
    w = pulse * 0.45;
  } else if (kind < 3.5) { // SPHERE (0 surface, 1 great circle, 2 pole)
    b = g > 1.5 ? 1.3 : (g > 0.5 ? 0.8 : 0.42);
  } else if (kind < 4.5) { // AXIS
    b = 0.55;
  } else if (kind < 5.5) { // VECTOR
    p = uStateRot * p;
    b = 0.5 + 0.5 * t;
    w = 0.3 * t;
  } else if (kind < 6.5) { // WIRE
    float hi = pick4(uWireHi, g);
    float run = (uGate > 0.001 && uGate < 0.999) ? smoothstep(0.045, 0.0, abs(t - uGate)) : 0.0;
    b = 0.32 + 0.9 * hi + 1.3 * run;
    w = 0.45 * run + 0.2 * hi;
  } else if (kind < 7.5) { // GATE: lights once the run passes its column
    float lit = smoothstep(t - 0.01, t + 0.03, uGate);
    float hi = pick4(uWireHi, g);
    b = 0.38 + 0.85 * lit + 0.6 * hi;
    w = 0.3 * lit;
  } else if (kind < 8.5) { // CENTRE
    b = 0.7;
    w = 0.35;
  } else if (kind < 9.5) { // NODE
    float lit = smoothstep(0.85, 1.0, pick(uReveal, g));
    b = 0.3 + 0.8 * lit + 0.5 * pick(uNodeHi, g);
    w = 0.2 * lit;
  } else if (kind < 10.5) { // LINE: hidden at the centre until revealed
    float v = clamp((pick(uReveal, g) * 1.04 - t) * 12.0, 0.0, 1.0);
    p *= v;
    b = (0.42 + 0.4 * pick(uNodeHi, g)) * v;
  } else if (kind < 11.5) { // RING
    p = rotAxis(p, ringAxis(g), pick(uRingAngle, g));
    float hi = pick(uRingHi, g);
    b = 0.5 + 0.75 * hi;
    w = 0.25 * hi;
  } else if (kind < 12.5) { // CORE
    b = 0.45;
  } else if (kind < 13.5) { // POINT: burst outward on form success
    p += normalize(p + 1e-5) * uBurst * (1.2 + aSeed * 3.8);
    b = 0.14 + 0.6 * uBurst;
    w = 0.25;
  } else if (kind < 14.5) { // NAME: gain keeps small / dense names from saturating into a slab
    b = uNameGain;
  } else { // CLOUD
    b = 0.45;
  }
  return p;
}

void main() {
  float bA;
  float wA;
  float bB;
  float wB;
  vec3 A = resolve(aFrom, aFromMeta, bA, wA);
  vec3 B = resolve(aTo, aToMeta, bB, wB);

  // Delayed per particle so points arrive in a wave; 0 and 1 stay exact.
  float k = clamp(uMorph * 1.4 - aSeed * 0.4, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 pos = mix(A, B, k);

  float mid = sin(k * 3.14159265);
  vec3 q = pos * 0.22 + vec3(0.0, 0.0, uTime * 0.07);
  pos += vec3(snoise(q), snoise(q + 17.3), snoise(q - 9.1)) * (uDrift + mid * 0.55);
  pos.z -= uRecede * 2.5;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);

  if (uPointerOn > 0.5) {
    vec4 clip = projectionMatrix * mv;
    vec2 ndc = clip.xy / clip.w;
    vec2 px = vec2((ndc.x * 0.5 + 0.5) * uRes.x, (0.5 - ndc.y * 0.5) * uRes.y);
    vec2 d = px - uPointer;
    float dist = length(d);
    if (dist < uPointerR) {
      float f = 1.0 - dist / uPointerR;
      f *= f;
      vec2 dir = d / max(dist, 0.001);
      mv.xy += vec2(dir.x, -dir.y) * f * uPointerR * 0.4 * (-mv.z / uFocal);
    }
  }

  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * uPixelRatio * (0.55 + 0.9 * aSeed) / -mv.z, 1.0, 48.0);

  vec3 col = mix(uColA, uColB, clamp(uHue + (aSeed - 0.5) * 0.25, 0.0, 1.0));
  col = mix(col, uColHeat, uHeat);
  col = mix(col, vec3(1.0), clamp(mix(wA, wB, k), 0.0, 1.0) * 0.7);
  vColor = col;
  vAlpha = mix(bA, bB, k) * uDim * uAlpha;
}
