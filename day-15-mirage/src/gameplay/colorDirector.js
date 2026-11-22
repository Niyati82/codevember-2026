// Tunnel color: manual selection, the 5-second forward-movement cycle, and smooth fades.
// Works on plain {r,g,b} targets (THREE.Color objects qualify) so it can be tested without three.

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
export function hexToLinear(hex) {
  const n = parseInt(hex.slice(1), 16)
  return { r: toLinear(((n >> 16) & 255) / 255), g: toLinear(((n >> 8) & 255) / 255), b: toLinear((n & 255) / 255) }
}
const smooth = (t) => t * t * (3 - 2 * t)
const copy = (c) => ({ r: c.r, g: c.g, b: c.b })
const mixInto = (out, a, b, t) => {
  out.r = a.r + (b.r - a.r) * t
  out.g = a.g + (b.g - a.g) * t
  out.b = a.b + (b.b - a.b) * t
}

export class ColorDirector {
  /**
   * colors: { name: { primary: '#hex', core: '#hex' } }, order: names in cycle order,
   * out: { primary, core } objects that receive the blended colors every frame.
   */
  constructor({ colors, order, start, out }) {
    this.palette = {}
    for (const [name, c] of Object.entries(colors)) {
      this.palette[name] = { primary: hexToLinear(c.primary), core: hexToLinear(c.core) }
    }
    this.order = order
    this.out = out
    this.current = start
    this.timer = 0 // seconds of forward movement on the current color
    this.t = 1 // transition progress, 1 = finished
    this.lastAuto = null
    this.from = this.palette[start]
    this.to = this.palette[start]
    this.apply(1)
  }

  startTransition(name) {
    // Start from whatever is on screen right now, so mid-fade changes stay smooth.
    this.from = { primary: copy(this.out.primary), core: copy(this.out.core) }
    this.to = this.palette[name]
    this.current = name
    this.t = 0
  }

  apply(e) {
    mixInto(this.out.primary, this.from.primary, this.to.primary, e)
    mixInto(this.out.core, this.from.core, this.to.core, e)
  }

  /**
   * forward: is forward input held. settings: { color, autoCycle, cycleInterval, colorTransition }.
   * Returns the new color name when the cycle advanced this frame, otherwise null.
   */
  update(dt, forward, settings) {
    let advanced = null

    // A manual pick (GUI) applies immediately and restarts the timer.
    if (settings.color !== this.current) {
      this.startTransition(settings.color)
      this.timer = 0
    }
    // Toggling auto-cycle restarts the timer too.
    if (settings.autoCycle !== this.lastAuto) {
      this.lastAuto = settings.autoCycle
      this.timer = 0
    }

    if (!forward) {
      this.timer = 0 // stopped: the color stays, and the next 5 seconds start fresh
    } else if (settings.autoCycle) {
      this.timer += dt
      if (this.timer >= settings.cycleInterval) {
        this.timer = 0
        const next = this.order[(this.order.indexOf(this.current) + 1) % this.order.length]
        settings.color = next
        this.startTransition(next)
        advanced = next
      }
    }

    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / Math.max(settings.colorTransition, 0.01))
      this.apply(smooth(this.t))
    }
    return advanced
  }
}
