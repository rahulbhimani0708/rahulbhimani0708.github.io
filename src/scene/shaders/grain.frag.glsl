// Final pass: subtle vignette + film grain.
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uGrain;
uniform float uVignette;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  vec2 d = vUv - 0.5;
  float v = smoothstep(0.95, 0.25, length(d * vec2(1.1, 1.0)));
  c.rgb *= mix(1.0, v, uVignette);
  c.rgb += (hash(gl_FragCoord.xy + fract(uTime) * 517.0) - 0.5) * uGrain;
  gl_FragColor = vec4(max(c.rgb, 0.0), 1.0);
}
