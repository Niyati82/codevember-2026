// Shape selection as blend weights (one per shape). A new target animates the weights from
// wherever they are now, so changing shape in the middle of a morph stays continuous.

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10)

export class ShapeMorph {
  constructor(shapes, start) {
    this.shapes = shapes
    this.current = start
    this.weights = shapes.map((s) => (s === start ? 1 : 0))
    this.from = this.weights.slice()
    this.to = this.weights.slice()
    this.t = 1
  }

  setTarget(shape) {
    this.from = this.weights.slice()
    this.to = this.shapes.map((s) => (s === shape ? 1 : 0))
    this.current = shape
    this.t = 0
  }

  // Returns true while weights changed this frame (so callers only touch uniforms when needed).
  update(dt, duration) {
    if (this.t >= 1) return false
    this.t = Math.min(1, this.t + dt / Math.max(duration, 0.01))
    const e = smoother(this.t)
    for (let i = 0; i < this.weights.length; i++) {
      this.weights[i] = this.from[i] + (this.to[i] - this.from[i]) * e
    }
    return true
  }
}
