// Soft round point with a brighter core, additive.
varying vec3 vColor;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float a = smoothstep(1.0, 0.0, d);
  a = a * (0.35 + 0.65 * a);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
