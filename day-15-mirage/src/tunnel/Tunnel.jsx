import { TUNNEL } from '../config/constants'
import TunnelFrames from './TunnelFrames'
import TunnelFloor from './TunnelFloor'
import TunnelWalls from './TunnelWalls'

// The camera stays at the tunnel axis; the tunnel scrolls toward it. One shared `uTravel`
// uniform (advanced by GameplayController) drives frames, walls, reflection and floor, so
// there is no per-object CPU work. Shape and color are uniforms too, so they change live.
export default function Tunnel() {
  // Draw order: floor (opaque) -> walls -> reflection -> frames -> crystal layers (orders >= 0).
  return (
    <group dispose={null}>
      <TunnelFloor />
      <TunnelWalls renderOrder={-11} />
      <group position={[0, 2 * TUNNEL.floorY, 0]} scale={[1, -1, 1]}>
        <TunnelFrames mirrored renderOrder={-10} />
      </group>
      <TunnelFrames renderOrder={-9} />
    </group>
  )
}
