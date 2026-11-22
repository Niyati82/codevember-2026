// Forward speed and sideways movement. Pure functions, so they can be tested without a browser.

// Exponential approach: moves `current` toward `target`, frame-rate independent.
export function approach(current, target, dt, tau) {
  if (tau <= 0) return target
  return target + (current - target) * Math.exp(-dt / tau)
}

/**
 * Advances speed, travel and lateral position by dt seconds.
 * Speed never drops below the idle speed while the app runs, so the tunnel keeps moving.
 * cfg: { speedUnit, speedTimeConstant, lateralLimit, lateralSpeed, lateralTimeConstant, length }
 */
export function stepMotion(runtime, input, settings, dt, cfg) {
  const target = input.forward ? settings.activeSpeed : settings.idleSpeed
  runtime.speed = approach(runtime.speed, target, dt, cfg.speedTimeConstant)
  runtime.travel = (runtime.travel + runtime.speed * cfg.speedUnit * dt) % cfg.length

  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  runtime.lateralVel = approach(runtime.lateralVel, dir * cfg.lateralSpeed, dt, cfg.lateralTimeConstant)
  runtime.lateral += runtime.lateralVel * dt
  if (runtime.lateral > cfg.lateralLimit) {
    runtime.lateral = cfg.lateralLimit
    runtime.lateralVel = 0
  } else if (runtime.lateral < -cfg.lateralLimit) {
    runtime.lateral = -cfg.lateralLimit
    runtime.lateralVel = 0
  }
}
