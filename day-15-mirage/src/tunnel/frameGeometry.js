import * as THREE from 'three'
import { buildRingData, buildWallData } from './ringData'

// One neon frame, drawn `count` times with a single instanced draw call.
// Every shape is stored as its own attribute set (aP0..aP3 centerline, aM0..aM3 miter, one per
// shape in SHAPES order). The vertex shader blends them with the uShapeW weights, so switching
// or morphing shapes only changes a uniform: no geometry is rebuilt or re-uploaded.
export function createFrameGeometry(shapes, count) {
  const rings = shapes.map((s) => buildRingData(s))
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(rings[0].positions, 3)) // placeholder; the shader uses aP*
  rings.forEach((r, i) => {
    g.setAttribute(`aP${i}`, new THREE.BufferAttribute(r.centers, 2))
    g.setAttribute(`aM${i}`, new THREE.BufferAttribute(r.miters, 2))
  })
  g.setAttribute('aSide', new THREE.BufferAttribute(rings[0].sides, 1))
  g.setIndex(new THREE.BufferAttribute(rings[0].indices, 1))

  const slots = new Float32Array(count)
  for (let i = 0; i < count; i++) slots[i] = i
  g.setAttribute('aSlot', new THREE.InstancedBufferAttribute(slots, 1))

  g.instanceCount = count
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4) // shaders move the vertices
  return g
}

// Faint tunnel surface the frames sit on; its shader adds a light spill around each frame.
// Same idea: one outline attribute (aP0..aP3) per shape, blended in the vertex shader.
export function createWallGeometry(shapes, zNear, zFar) {
  const walls = shapes.map((s) => buildWallData(s, zNear, zFar))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(walls[0].positions, 3)) // z is used by the shader
  walls.forEach((w, i) => g.setAttribute(`aP${i}`, new THREE.BufferAttribute(w.centers, 2)))
  g.setIndex(new THREE.BufferAttribute(walls[0].indices, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4)
  return g
}
