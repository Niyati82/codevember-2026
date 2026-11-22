import { approach } from '../gameplay/motion'

// Ghost animation state. Pure functions: GhostRunner calls them every frame, and tests can call
// them without a browser. The ghost only READS the forward input; it never changes movement.

export function createGhostState() {
  return { run: 0, phase: 0, driftT: 0, partT: 0, t: 0 }
}

const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

// Advances the animation clocks. `forward` is the existing Up Arrow / W input.
export function stepGhost(st, dt, forward, cfg) {
  st.run = approach(st.run, forward ? 1 : 0, dt, forward ? cfg.riseTime : cfg.fallTime)
  st.phase += dt * lerp(1, cfg.runWaveSpeed, st.run)
  st.driftT += dt
  st.partT += dt * lerp(cfg.particleIdleRate, cfg.particleRunRate, st.run)
  st.t += dt
}

// Writes the current look into the shared uniform objects ({ name: { value } }).
export function applyGhostUniforms(u, st, cfg) {
  const e = smooth(st.run)
  u.uRun.value = st.run
  u.uTime.value = st.phase
  u.uDriftT.value = st.driftT
  u.uDriftAmp.value = cfg.driftAmp * lerp(1, cfg.runDriftFactor, st.run)
  u.uStretch.value = lerp(1, cfg.stretchRun, e)
  u.uBlur.value = cfg.blurRun * e
  u.uWave.value = lerp(cfg.waveAmpIdle, cfg.waveAmpRun, e)
  u.uGlow.value = 1 + cfg.runGlow * e
  u.uPartT.value = st.partT
  u.uDensity.value = lerp(0.12, 0.3, st.run)
}

// Quad size and position (screen-height units): the cut-out texture, placed so its head apex
// lands on (0, headTop) at the configured scale.
export function ghostQuad(cfg) {
  const a = cfg.art
  const unit = cfg.scale / (a.imgH / 2) // screen-height units per texture pixel
  return {
    w: a.w * unit,
    h: a.h * unit,
    cx: (a.x0 + a.w / 2 - a.apexX) * unit,
    cy: cfg.headTop - (a.y0 + a.h / 2 - a.apexY) * unit,
  }
}
