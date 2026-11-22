import { DRIFT } from './ghostMath'

// The ghost is the reference artwork's own light (ghost-light.png: the ghost cut out of the tunnel
// image, background removed), drawn additively on a camera-facing quad, so it stays see-through and
// the floor shows through the veils. This shader only animates it. Space: p = (x, y) in screen-height
// units, origin at screen center, y up; sy = distance below the head's apex.
// Output goes through colorspace_fragment like the other shaders.

const f = (n) => n.toFixed(4)

export const ghostVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const ghostFragment = /* glsl */ `
uniform sampler2D uMap;   // the ghost's light (sRGB)
uniform vec4 uQuad;       // width, height, center x, center y of the quad (screen-height units)
uniform float uHeadTop;   // apex of the head
uniform float uHeadEnd;   // head length (never stretched)
uniform float uStretch;   // tail stretch while running
uniform float uTime;      // flow clock (runs faster while running)
uniform float uDriftT;    // drift clock
uniform float uDriftAmp;  // head sway
uniform float uLag;       // tail delay behind the head's drift
uniform float uWave;      // sideways wave amplitude along the tail
uniform float uRun;       // 0 idle .. 1 running
uniform float uGlow;
uniform float uBlur;      // motion smear along the tail
uniform float uPartT;     // particle flow clock
uniform float uDensity;   // particle density
uniform vec3 uCyan;
uniform vec3 uBlue;
uniform vec3 uInner;
varying vec2 vUv;

float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), fr = fract(p);
  fr = fr * fr * (3.0 - 2.0 * fr);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), fr.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), fr.x), fr.y);
}
float drift(float t){ return ${f(DRIFT.a1)} * sin(t * ${f(DRIFT.f1)}) + ${f(DRIFT.a2)} * sin(t * ${f(DRIFT.f2)} + ${f(DRIFT.p2)}); }

// A tiny twinkling point in a scrolling grid cell.
float sparkle(vec2 p, float scale, float flow, float seedOff){
  vec2 g = vec2(p.x, p.y + uPartT * flow) * scale;
  vec2 id = floor(g);
  vec2 fc = fract(g) - 0.5;
  float h = h21(id + seedOff);
  vec2 off = (vec2(h21(id + 7.1 + seedOff), h21(id + 13.3 + seedOff)) - 0.5) * 0.6;
  float keep = step(1.0 - uDensity, h);
  float tw = 0.5 + 0.5 * sin(uTime * 2.0 + h * 40.0);
  return keep * smoothstep(0.13, 0.0, length(fc - off)) * tw;
}

// The artwork at screen position q (zero outside the texture).
vec3 art(vec2 q){
  vec2 uv = (q - uQuad.zw) / uQuad.xy + 0.5;
  vec2 e = min(uv, 1.0 - uv);
  float edge = smoothstep(0.0, 0.02, e.x) * smoothstep(0.0, 0.02, e.y);
  return texture(uMap, uv).rgb * edge;
}

void main(){
  vec2 p = (vUv - 0.5) * uQuad.xy + uQuad.zw;
  float sy = uHeadTop - p.y;                       // distance below the apex
  float sp = max(sy, 0.0);
  float tail = max(sp - uHeadEnd, 0.0);            // distance below the head
  float w = smoothstep(0.0, 0.5, tail);            // 0 at the head .. 1 down the tail

  // Backward mapping: where in the artwork does this pixel come from?
  vec2 q = p;
  float syTex = min(sp, uHeadEnd) + tail / uStretch;            // a longer tail samples less of it
  q.y = sy > 0.0 ? uHeadTop - syTex : p.y;
  q.x -= uDriftAmp * drift(uDriftT - sp * uLag);                // head sways, tail follows a moment later
  q.x -= uWave * w * sin(sp * 9.0 - uTime * 1.5 + 0.7 * sin(sp * 4.0 - uTime * 0.8));
  q.y -= uWave * 0.4 * w * sin(sp * 7.0 - uTime * 1.2 + 1.3);
  vec2 flowDir = normalize(vec2(-0.32, -1.0));                   // the tail runs down and to the left
  vec2 rip = vec2(vnoise(p * 6.0 + flowDir * uTime * 0.35), vnoise(p * 6.0 + vec2(5.2, 1.3) + flowDir * uTime * 0.35)) - 0.5;
  q += rip * 0.035 * w * (0.6 + 0.4 * uRun);                    // slow flowing ripple

  // Light motion smear along the tail while running (five taps, no effect when idle).
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = -2; i <= 2; i++) {
    float k = float(i);
    float wt = exp(-k * k * 0.5);
    acc += wt * art(q + flowDir * k * uBlur * w);
    wsum += wt;
  }
  vec3 col = acc / wsum;

  // Energy flowing down the tail, a little stronger while running.
  col *= 1.0 + 0.15 * sin(sp * 12.0 - uTime * 2.4) * w * (0.5 + 0.5 * uRun) + 0.03 * sin(uTime * 1.3);
  col *= uGlow;

  // A few extra particles drifting back along the tail, only where the artwork has light.
  vec2 uvq = (q - uQuad.zw) / uQuad.xy + 0.5;
  float near = smoothstep(0.04, 0.30, textureLod(uMap, uvq, 5.0).b) * smoothstep(0.0, 0.1, sy);
  if (near > 0.02) {
    float s1 = sparkle(p, 22.0, 0.35, 0.0);
    float s2 = sparkle(p, 38.0, 0.60, 5.0);
    float s3 = sparkle(p, 70.0, 0.9, 9.0);
    col += mix(uCyan, uBlue, smoothstep(0.0, 0.6, tail)) * (s1 * 0.7 + s2 * 0.5 + s3 * 0.4) * near * (0.5 + 0.8 * uRun);
    // faint speed streaks along the tail (running only)
    vec2 perp = vec2(-flowDir.y, flowDir.x);
    float n = vnoise(vec2(dot(p, perp) * 55.0, dot(p, flowDir) * 3.0 + uPartT * 6.0));
    col += uInner * smoothstep(0.84, 1.0, n) * near * w * uRun * uRun * 0.18;
  }

  // Soft limiter that keeps the hue (no wash-out to white).
  float mx = max(col.r, max(col.g, col.b));
  float lim = mx > 0.85 ? 0.85 + 0.15 * (1.0 - exp(-(mx - 0.85) * 6.0)) : mx;
  col *= lim / max(mx, 1e-4);
  // Dim the floor a little right behind the ghost (like the near-black floor in the reference), so the
  // veils keep their contrast. The floor's lines still show through. (Premultiplied: rgb is light, a is dimming.)
  vec2 ee = min(uvq, 1.0 - uvq);
  float back = smoothstep(0.02, 0.22, textureLod(uMap, uvq, 4.0).b) * 0.4 * smoothstep(0.0, 0.03, ee.x) * smoothstep(0.0, 0.03, ee.y);
  gl_FragColor = vec4(col, back);
  #include <colorspace_fragment>
}
`
