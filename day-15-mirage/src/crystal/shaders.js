// GLSL for the crystal target. Every shader ends with colorspace_fragment so
// colors match the renderer's output color space.

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x),
             mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
}
`

// ---------------- faceted glass shell ----------------
export const shellVertex = /* glsl */ `
attribute float aFacet;
attribute vec3 aBary;
varying vec3 vN;
varying vec3 vV;
varying float vFacet;
varying vec3 vBary;
varying vec3 vLocal;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - wp.xyz;
  vFacet = aFacet;
  vBary = aBary;
  vLocal = position;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

export const shellFragment = /* glsl */ `
uniform float uTime;
uniform float uPulse;
uniform float uMode;   // 0 = front glow, 1 = back glow, 2 = tinted body
uniform float uGain;
uniform float uSeed;
uniform vec3 uBlue;
uniform vec3 uCyan;
uniform vec3 uViolet;
uniform vec3 uWhite;
varying vec3 vN;
varying vec3 vV;
varying float vFacet;
varying vec3 vBary;
varying vec3 vLocal;

void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  if (!gl_FrontFacing) N = -N;

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - ndv, 2.0);
  float f = fract(vFacet + uSeed);

  // Per-facet hue: mostly electric blue, some cyan, a few violet.
  vec3 tint = mix(uBlue, uCyan, smoothstep(0.15, 0.75, f));
  tint = mix(tint, uViolet, smoothstep(0.72, 1.0, f) * 0.85);

  // Light from the core: facets nearer the center glow brighter.
  vec3 q = vLocal * vec3(1.5, 0.75, 1.5);
  float coreLight = 1.0 / (1.0 + 5.0 * dot(q, q));

  // Glossy glints from a few fixed "studio" lights; the spin makes facets flash in turn.
  vec3 R = reflect(-V, N);
  vec3 L1 = normalize(vec3( 0.6,  0.7, 0.5));
  vec3 L2 = normalize(vec3(-0.7,  0.2, 0.6));
  vec3 L3 = normalize(vec3( 0.1, -0.8, 0.5));
  float tw = 0.65 + 0.35 * sin(uTime * 1.4 + f * 37.0);
  float spec = (pow(max(dot(R, L1), 0.0), 48.0) * 1.7
              + pow(max(dot(R, L2), 0.0), 36.0) * 1.1
              + pow(max(dot(R, L3), 0.0), 60.0) * 0.9) * tw;
  spec *= 0.7 + 0.3 * sin(vLocal.y * 9.0 + f * 6.0); // streaky glass

  // Refraction-like spectral variation.
  vec3 irid = 0.5 + 0.5 * cos(6.2831853 * (vec3(0.0, 0.33, 0.67) + ndv * 0.9 + f * 0.5));

  // Luminous facet edges from barycentric coordinates.
  float eMin = min(vBary.x, min(vBary.y, vBary.z));
  float edge = 1.0 - smoothstep(0.0, 0.035, eMin);
  float edgeSoft = 1.0 - smoothstep(0.0, 0.12, eMin);

  vec3 col;
  float alpha = 1.0;

  if (uMode > 1.5) {
    // Tinted glass body: gives the gem substance so it isn't only light.
    col = mix(vec3(0.01, 0.04, 0.20), tint * 0.35, coreLight);
    alpha = 0.26 + 0.22 * fres;
  } else {
    col  = tint * (0.16 + 1.05 * coreLight) * (0.55 + 0.45 * (1.0 - ndv * 0.6));
    col += uCyan * fres * 0.65;
    col += mix(uWhite, irid, 0.4) * spec;
    col += mix(uCyan, uWhite, 0.5) * edge * 0.9 + uBlue * edgeSoft * 0.15;
    col += irid * edgeSoft * fres * 0.25;
    col += uWhite * coreLight * coreLight * 0.35;
    col *= uGain * uPulse;
  }

  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`

// ---------------- white-blue core with electric veins ----------------
export const billboardVertex = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const coreFragment = /* glsl */ `
uniform float uTime;
uniform float uPulse;
uniform vec3 uBlue;
uniform vec3 uCyan;
uniform vec3 uWhite;
varying vec2 vUv;
${NOISE}
void main(){
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float a = atan(p.y, p.x);

  float n  = vnoise(p * 5.0 + vec2(uTime * 0.2, -uTime * 0.15));
  float n2 = vnoise(p * 11.0 - uTime * 0.1);

  float glow  = exp(-r * r * 7.0);
  float hot   = exp(-r * r * 70.0);
  float spike = pow(abs(sin(a * 7.0 + n * 5.0)), 16.0) * exp(-r * 2.6); // radial veins
  float web   = pow(1.0 - abs(n2 * 2.0 - 1.0), 8.0) * exp(-r * 2.2);    // electric web

  vec3 col = uBlue * glow * 1.2
           + uCyan * (spike * 1.1 + web * 0.9)
           + uWhite * hot * 2.2
           + uWhite * exp(-r * r * 400.0) * 3.0;
  col *= uPulse;

  float mask = 1.0 - smoothstep(0.8, 1.0, r);
  gl_FragColor = vec4(col * mask, 1.0);
  #include <colorspace_fragment>
}
`

// ---------------- light rays, flare and spectral streaks ----------------
export const raysFragment = /* glsl */ `
uniform float uTime;
uniform float uPulse;
uniform vec3 uBlue;
uniform vec3 uCyan;
uniform vec3 uWhite;
varying vec2 vUv;

vec3 spectrum(float t){ return 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + t)); }

float streak(vec2 p, float ang, float s0, float s1, float w){
  vec2 d = vec2(cos(ang), sin(ang));
  float al = dot(p, d);
  float pe = dot(p, vec2(-d.y, d.x));
  float m = smoothstep(s0, s0 + 0.1, al) * (1.0 - smoothstep(s1 - 0.2, s1, al));
  return exp(-abs(pe) * w) * m;
}

void main(){
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float a = atan(p.y, p.x);

  float beamV = exp(-abs(p.x) * 120.0) * exp(-abs(p.y) * 1.25);  // vertical beam
  float beamH = exp(-abs(p.y) * 100.0) * exp(-abs(p.x) * 0.9);   // horizontal flare
  float haze  = exp(-r * r * 8.0) * 0.45;
  float fan   = (pow(abs(sin(a * 5.0 + 1.1)), 70.0) * 0.32
               + pow(abs(sin(a * 3.0 + 0.4)), 110.0) * 0.26) * exp(-r * 1.7);
  fan *= 0.8 + 0.2 * sin(uTime * 0.7 + a * 3.0);

  vec3 col = uCyan * beamV * 0.85
           + mix(uBlue, uWhite, 0.45) * beamH * 1.1
           + uBlue * (haze + fan);

  float s1 = streak(p,  0.62, 0.30, 0.95, 70.0);
  float s2 = streak(p,  3.70, 0.30, 0.85, 70.0);
  float s3 = streak(p, -0.18, 0.35, 0.75, 90.0);
  col += spectrum(r * 1.2 + 0.05) * (s1 * 0.55 + s2 * 0.4 + s3 * 0.35);

  col *= uPulse;
  float edge = smoothstep(1.0, 0.72, abs(p.x)) * smoothstep(1.0, 0.72, abs(p.y));
  gl_FragColor = vec4(col * edge, 1.0);
  #include <colorspace_fragment>
}
`

// ---------------- twinkling particles ----------------
export const particleVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute float aSpeed;
uniform float uTime;
uniform float uPointScale;
varying float vA;
void main(){
  vec3 p = position + vec3(
    sin(uTime * aSpeed * 0.7 + aPhase * 6.2831),
    cos(uTime * aSpeed * 0.5 + aPhase * 8.0),
    sin(uTime * aSpeed * 0.6 + aPhase * 4.0)) * 0.025;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(aSize * uPointScale / -mv.z, 1.5);
  float tw = 0.5 + 0.5 * sin(uTime * aSpeed * 2.0 + aPhase * 6.2831);
  vA = 0.35 + 0.65 * tw * tw;
}
`

export const particleFragment = /* glsl */ `
uniform vec3 uCyan;
uniform vec3 uWhite;
varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d);
  a *= a;
  gl_FragColor = vec4(mix(uCyan, uWhite, 0.6) * a * vA * 1.8, 1.0);
  #include <colorspace_fragment>
}
`
