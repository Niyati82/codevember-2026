import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { getResources } from '../core/assetCache'
import { GHOST } from '../config/constants'
import { game } from '../gameplay/gameState'
import { createGhostState, stepGhost, applyGhostUniforms, ghostQuad } from './ghostState'

// Draw after the crystal layers (orders 0-6).
const RENDER_ORDER = 20
const QUAD = ghostQuad(GHOST)

// A translucent spectral ghost painted in the tunnel foreground, leading body toward the crystal,
// tail flowing back toward the viewer. It only READS the existing forward input to decide how hard
// to "run"; it never touches movement, speed, the camera or the tunnel.
export default function GhostRunner({ active }) {
  const { geometries, materials, ghostUniforms: u } = getResources()
  const { camera } = useThree()
  const mesh = useRef()
  const st = useRef(createGhostState())

  useFrame((_, delta) => {
    if (!active) return
    const s = st.current
    stepGhost(s, Math.min(delta, 0.05), game.input.forward, GHOST)
    applyGhostUniforms(u, s, GHOST)

    // The quad sits in front of the camera and is sized from the field of view, so the ghost keeps
    // the same place and scale on screen at any window size.
    const unit = GHOST.distance * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)
    const m = mesh.current
    m.position.set(camera.position.x, camera.position.y, camera.position.z - GHOST.distance)
    m.scale.set(QUAD.w * unit, QUAD.h * unit, 1)
    m.quaternion.copy(camera.quaternion)
    // Re-center on the quad's region (offset is in screen-height units, along the camera's axes).
    m.translateX(QUAD.cx * unit)
    m.translateY(QUAD.cy * unit)
  })

  return (
    <mesh
      ref={mesh}
      geometry={geometries.ghostQuad}
      material={materials.ghostBody}
      renderOrder={RENDER_ORDER}
      frustumCulled={false}
    />
  )
}
