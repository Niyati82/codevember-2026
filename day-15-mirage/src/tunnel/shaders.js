// GLSL for the tunnel. All shaders use exponential-squared fog toward the
// scene background and end with colorspace_fragment, like the crystal shaders.
// Every effect is driven by one shared uTravel value, so frames, walls, floor
// and reflection always move together at the same speed.

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Same noise, but repeating every py cells along y (py must be a whole number),
// so the floor texture matches up exactly when the tunnel wraps around.
float vnoiseP(vec2 p, float py){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, py), y1 = mod(i.y + 1.0, py);
  return mix(mix(hash(vec2(i.x, y0)), hash(vec2(i.x + 1.0, y0)), f.x),
             mix(hash(vec2(i.x, y1)), hash(vec2(i.x + 1.0, y1)), f.x), f.y);
}
`

// ---------------- neon frames ----------------
export const frameVertex = /* glsl */ `
attribute float aSide;
attribute vec2 aP0;
attribute vec2 aP1;
attribute vec2 aP2;
attribute vec2 aP3;
attribute vec2 aM0;
attribute vec2 aM1;
attribute vec2 aM2;
attribute vec2 aM3;
attribute float aSlot;
uniform vec4 uShapeW;   // blend weights for diamond, circle, pentagon, square (sum = 1)
uniform float uTravel;
uniform float uSpacing;
uniform float uLength;
uniform float uMargin;
uniform float uWidth;
uniform float uRadius;
uniform float uFadeStart;
varying float vSide;
varying float vFade;
varying float vNear;
varying float vDist;
varying float vSeed;
varying vec3 vRel;
varying float vWy;
void main(){
  // Distance in front of the camera. Frames rush toward the viewer as uTravel grows,
  // and wrap from just behind the camera to the far end (fully faded there).
  float d = mod(aSlot * uSpacing - uTravel + uMargin, uLength) - uMargin;
  vec2 c = aP0 * uShapeW.x + aP1 * uShapeW.y + aP2 * uShapeW.z + aP3 * uShapeW.w;
  vec2 m = aM0 * uShapeW.x + aM1 * uShapeW.y + aM2 * uShapeW.z + aM3 * uShapeW.w;
  vec3 p = vec3(c * uRadius + m * aSide * 0.5 * uWidth, -d);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vRel = wp.xyz - cameraPosition;
  vWy = wp.y;
  vDist = length(vRel);
  vSide = aSide;
  vSeed = fract(sin(aSlot * 12.9898) * 43758.5453);
  vFade = 1.0 - smoothstep(uFadeStart, uLength, d);
  vNear = smoothstep(0.0, 2.0, d) * mix(0.55, 1.0, smoothstep(2.0, 12.0, d));
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export const frameFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uCore;
uniform float uFogDensity;
uniform float uGain;
uniform float uMirror;
uniform float uFloorY;
uniform float uFloorHalf;
varying float vSide;
varying float vFade;
varying float vNear;
varying float vDist;
varying float vSeed;
varying vec3 vRel;
varying float vWy;
void main(){
  float clip = 1.0;
  if (uMirror > 0.5) {
    // Reflection: only what sits below the floor, and only where the view ray
    // actually crosses the floor strip.
    if (vWy > uFloorY || vRel.y > -0.001) discard;
    float xf = cameraPosition.x + vRel.x * ((uFloorY - cameraPosition.y) / vRel.y);
    if (abs(xf) > uFloorHalf) discard;
    clip = 1.0 - smoothstep(uFloorHalf - 0.5, uFloorHalf, abs(xf));
  } else {
    // Frames end where they meet the floor; feather the cut so the glow has no hard line.
    if (vWy < uFloorY - 0.02) discard;
    clip = smoothstep(uFloorY - 0.02, uFloorY + 0.4, vWy);
  }

  float d = abs(vSide);                                  // 0 at the ribbon center, 1 at its edge
  float core = 1.0 - smoothstep(0.10, 0.24, d);          // hot white-cyan line
  float inner = exp(-d * 7.0);                           // tight glow
  float halo = exp(-d * 3.0) * 0.05;                     // soft outer glow
  core *= mix(1.0, 0.3, uMirror);                        // reflections are softer
  halo *= mix(1.0, 2.0, uMirror);
  vec3 col = uCore * core * 1.0 + uColor * (inner * 0.42 + halo);
  col *= 1.0 - smoothstep(0.7, 1.0, d);                  // ribbon edge fades to zero

  float fog = 1.0 - exp(-pow(vDist * uFogDensity, 2.0));
  float k = vFade * vNear * (1.0 - fog) * (0.88 + 0.12 * vSeed) * uGain * clip;
  gl_FragColor = vec4(col * k, 1.0);
  #include <colorspace_fragment>
}
`

// ---------------- tunnel walls (light spill around each frame) ----------------
export const wallVertex = /* glsl */ `
attribute vec2 aP0;
attribute vec2 aP1;
attribute vec2 aP2;
attribute vec2 aP3;
uniform vec4 uShapeW;
uniform float uRadius;
varying vec3 vRel;
void main(){
  vec2 c = aP0 * uShapeW.x + aP1 * uShapeW.y + aP2 * uShapeW.z + aP3 * uShapeW.w;
  vec3 p = vec3(c * uRadius, position.z);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vRel = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export const wallFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uTravel;
uniform float uSpacing;
uniform float uFogDensity;
varying vec3 vRel;
void main(){
  float dist = length(vRel);
  float s = -vRel.z + uTravel;
  float f = mod(s, uSpacing);
  float dz = min(f, uSpacing - f);
  float band = exp(-dz * dz * 0.8);                      // light pooled around each frame
  float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  vec3 col = uColor * (0.0035 + band * 0.022) * (1.0 - fog);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

// ---------------- polished black floor ----------------
export const floorVertex = /* glsl */ `
varying vec3 vRel;
varying vec3 vWorld;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vRel = wp.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export const floorFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uBg;
uniform float uTravel;
uniform float uPanel;
uniform float uSpacing;
uniform float uLength;
uniform float uFogDensity;
uniform float uFloorHalf;
varying vec3 vRel;
varying vec3 vWorld;
${NOISE}
void main(){
  float dist = length(vRel);
  float s = -vRel.z + uTravel;               // distance along the tunnel; scrolls toward the viewer
  float x = vWorld.x;
  if (abs(x) > uFloorHalf + 0.15) discard;     // the strip is as wide as the current shape at floor level
  float edgeD = max(uFloorHalf - abs(x), 0.0); // distance to the nearest floor edge

  // Polished surface: long soft streaks along the tunnel plus sparse fine scratches.
  // The tunnel repeats every uLength, so these textures repeat every whole number of cells over it.
  const float STREAK_CELLS = 30.0;
  const float FINE_CELLS = 165.0;
  float streak = vnoiseP(vec2(x * 5.0, s * STREAK_CELLS / uLength), STREAK_CELLS);
  float fine = vnoiseP(vec2(x * 38.0, s * FINE_CELLS / uLength), FINE_CELLS);
  float scratch = pow(fine, 9.0);

  // Panel seams: across the tunnel (scrolling) and one down the middle.
  float wz = fwidth(s);
  float fs = abs(fract(s / uPanel - 0.5) - 0.5) * uPanel;
  float seamZ = (1.0 - smoothstep(0.0, wz * 1.5 + 0.012, fs)) * (1.0 - clamp(wz * 0.5, 0.0, 1.0));
  float seamX = 1.0 - smoothstep(0.0, fwidth(x) * 1.5 + 0.01, abs(x));
  float seam = max(seamZ, seamX * 0.7);

  // Light from each frame pooling on the floor where the frame meets it,
  // plus long glints running along the floor edges.
  float f = mod(s, uSpacing);
  float dz = min(f, uSpacing - f);
  float pool = exp(-dz * dz * 0.7) * exp(-edgeD * 1.1);
  float rail = exp(-edgeD * 3.5) * (0.35 + 0.65 * streak);

  // Glossy sheen: stronger at grazing angles toward the horizon.
  float graze = pow(1.0 - clamp(abs(vRel.y) / dist, 0.0, 1.0), 5.0);
  float sheen = graze * (0.5 + 0.5 * streak) * (0.4 + 0.6 * exp(-abs(x) * 0.5));

  vec3 col = vec3(0.0006, 0.0016, 0.0026);
  col += uColor * (pool * 0.10 + rail * 0.045 + sheen * 0.035 + seam * 0.03);
  col += vec3(0.02, 0.03, 0.035) * scratch * (0.25 + graze);

  float fog = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
  col = mix(col, uBg, fog);

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`
