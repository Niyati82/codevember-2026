import * as THREE from 'three'

// Small seeded PRNG so the crystal looks identical on every load.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Tall symmetrical gem, half-height = 1. 48 flat triangular facets:
// apex -> crown ring -> girdle ring -> mirrored pavilion.
// A girdle corner points at +Z so a central ridge faces the viewer and
// the left/right girdle points form the silhouette (as in the reference).
export function createCrystalGeometry() {
  const H = 1
  const R = 0.56 // half-width / half-height, taken from the reference
  const ring = (even, odd, y) =>
    Array.from({ length: 8 }, (_, k) => {
      const a = (k * Math.PI) / 4
      const r = k % 2 === 0 ? even : odd
      return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
    })

  const apex = new THREE.Vector3(0, H, 0)
  const crown = ring(R * 0.54, R * 0.5, 0.42)
  const girdle = ring(R, R * 0.82, 0)

  const rand = mulberry32(7)
  const tris = [] // upper half: [a, b, c, facetValue]
  const push = (a, b, c) => tris.push([a, b, c, rand()])

  for (let k = 0; k < 8; k++) {
    const j = (k + 1) % 8
    push(apex, crown[k], crown[j])
    push(crown[k], girdle[k], girdle[j])
    push(crown[k], girdle[j], crown[j])
  }

  const positions = []
  const normals = []
  const facets = []
  const bary = []
  const BARY = [1, 0, 0, 0, 1, 0, 0, 0, 1]

  const emit = (a, b, c, f) => {
    const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a))
    const centroid = a.clone().add(b).add(c).divideScalar(3)
    if (n.dot(centroid) < 0) {
      // Wind counter-clockwise as seen from outside, so FrontSide = outside.
      ;[b, c] = [c, b]
      n.negate()
    }
    n.normalize()
    ;[a, b, c].forEach((v) => {
      positions.push(v.x, v.y, v.z)
      normals.push(n.x, n.y, n.z)
      facets.push(f)
    })
    bary.push(...BARY)
  }

  const mirror = (v) => new THREE.Vector3(v.x, -v.y, v.z)
  tris.forEach(([a, b, c, f]) => {
    emit(a.clone(), b.clone(), c.clone(), f)
    emit(mirror(a), mirror(b), mirror(c), f) // same facet value keeps the gem symmetrical
  })

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute('aFacet', new THREE.Float32BufferAttribute(facets, 1))
  geo.setAttribute('aBary', new THREE.Float32BufferAttribute(bary, 3))
  geo.computeBoundingSphere()
  return geo
}

// Tiny twinkling particles: most inside the gem, a few drifting just outside.
export function createParticleGeometry(inside = 40, outside = 20) {
  const rand = mulberry32(21)
  const count = inside + outside
  const pos = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const phase = new Float32Array(count)
  const speed = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    const isInside = i < inside
    let x, y, z
    if (isInside) {
      y = (rand() * 2 - 1) * 0.78
      const maxR = 0.56 * (1 - Math.abs(y)) * 0.8
      const ang = rand() * Math.PI * 2
      const rad = Math.sqrt(rand()) * maxR
      x = Math.cos(ang) * rad
      z = Math.sin(ang) * rad
    } else {
      const ang = rand() * Math.PI * 2
      const rad = 0.7 + rand() * 0.7
      x = Math.cos(ang) * rad
      z = Math.sin(ang) * rad * 0.6
      y = (rand() * 2 - 1) * 1.1
    }
    pos.set([x, y, z], i * 3)
    size[i] = isInside ? 0.03 + rand() * 0.05 : 0.02 + rand() * 0.035
    phase[i] = rand()
    speed[i] = 0.5 + rand() * 1.2
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2)
  return geo
}
