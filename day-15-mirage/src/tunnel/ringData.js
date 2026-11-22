// Pure geometry math for one neon frame: a closed ribbon around a shape outline.
// Every shape is resampled to the same number of points (K), so Stage 3 can
// morph between shapes by blending per-vertex attributes.

export const SHAPE_SAMPLES = 60 // divisible by 4 and 5 so corners land on sample points

function corners(shape) {
  switch (shape) {
    case 'diamond': // square standing on its tip, counter-clockwise from the top
      return [[0, 1], [-1, 0], [0, -1], [1, 0]]
    case 'square': {
      const a = 0.8 // a bit smaller than the diamond's reach, so the two read as similar sizes
      return [[-a, a], [-a, -a], [a, -a], [a, a]]
    }
    case 'pentagon':
      return Array.from({ length: 5 }, (_, k) => {
        const t = Math.PI / 2 + (k * 2 * Math.PI) / 5
        return [Math.cos(t), Math.sin(t)]
      })
    default:
      return null // circle
  }
}

// K points on the outline of a shape (unit circumradius), counter-clockwise.
export function sampleShape(shape, K = SHAPE_SAMPLES) {
  const c = corners(shape)
  if (!c) {
    return Array.from({ length: K }, (_, i) => {
      const t = Math.PI / 2 + (i * 2 * Math.PI) / K
      return [Math.cos(t), Math.sin(t)]
    })
  }
  const per = K / c.length
  const pts = []
  for (let e = 0; e < c.length; e++) {
    const a = c[e]
    const b = c[(e + 1) % c.length]
    for (let s = 0; s < per; s++) {
      const u = s / per
      pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
    }
  }
  return pts
}

// Ribbon vertex data. Vertex 2i is the inner side (-1), 2i+1 the outer side (+1).
// `miters` are unit-width offset directions (mitered, so corners keep full thickness).
export function buildRingData(shape, K = SHAPE_SAMPLES) {
  const P = sampleShape(shape, K)
  const positions = new Float32Array(K * 2 * 3)
  const centers = new Float32Array(K * 2 * 2) // x,y per vertex (same as positions without z)
  const miters = new Float32Array(K * 2 * 2)
  const sides = new Float32Array(K * 2)
  const indices = new Uint16Array(K * 6)

  const norm = (x, y) => {
    const l = Math.hypot(x, y) || 1
    return [x / l, y / l]
  }

  for (let i = 0; i < K; i++) {
    const prev = P[(i + K - 1) % K]
    const cur = P[i]
    const next = P[(i + 1) % K]
    const e0 = norm(cur[0] - prev[0], cur[1] - prev[1])
    const e1 = norm(next[0] - cur[0], next[1] - cur[1])
    const n0 = [e0[1], -e0[0]] // outward normals (counter-clockwise outline)
    const n1 = [e1[1], -e1[0]]
    const m = norm(n0[0] + n1[0], n0[1] + n1[1])
    const k = 1 / Math.max(m[0] * n0[0] + m[1] * n0[1], 0.3)
    const mx = m[0] * k
    const my = m[1] * k

    for (let s = 0; s < 2; s++) {
      const v = i * 2 + s
      positions.set([cur[0], cur[1], 0], v * 3)
      centers.set([cur[0], cur[1]], v * 2)
      miters.set([mx, my], v * 2)
      sides[v] = s === 0 ? -1 : 1
    }

    const j = (i + 1) % K
    const o = i * 6
    indices.set([i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2], o)
  }
  return { positions, centers, miters, sides, indices }
}

// Tunnel wall: the shape outline extruded along Z (unit radius; the shader scales it).
// Vertex 2i sits at zNear, vertex 2i+1 at zFar.
export function buildWallData(shape, zNear, zFar, K = SHAPE_SAMPLES) {
  const P = sampleShape(shape, K)
  const positions = new Float32Array(K * 2 * 3)
  const centers = new Float32Array(K * 2 * 2)
  const indices = new Uint16Array(K * 6)
  for (let i = 0; i < K; i++) {
    positions.set([P[i][0], P[i][1], zNear], i * 6)
    positions.set([P[i][0], P[i][1], zFar], i * 6 + 3)
    centers.set([P[i][0], P[i][1], P[i][0], P[i][1]], i * 4)
    const j = (i + 1) % K
    indices.set([i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2], i * 6)
  }
  return { positions, centers, indices }
}

// Half-width (unit radius) of a shape's outline where it crosses the horizontal line y = fy.
// This is how wide the floor strip must be for the frames to land exactly on its edges.
export function floorHalfWidthUnit(shape, fy, K = SHAPE_SAMPLES) {
  const P = sampleShape(shape, K)
  let best = 0
  for (let i = 0; i < K; i++) {
    const a = P[i]
    const b = P[(i + 1) % K]
    if ((a[1] - fy) * (b[1] - fy) <= 0 && a[1] !== b[1]) {
      const t = (fy - a[1]) / (b[1] - a[1])
      best = Math.max(best, Math.abs(a[0] + (b[0] - a[0]) * t))
    }
  }
  return best
}
