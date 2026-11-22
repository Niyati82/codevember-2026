import { getResources } from '../core/assetCache'
import { TUNNEL } from '../config/constants'
import { FLOOR_NEAR, FLOOR_LENGTH } from './resources'

// Polished floor strip inside the tunnel. Seams, scratches, light pools and
// reflections are all computed in its shader and scroll with the tunnel.
export default function TunnelFloor() {
  const { geometries, materials } = getResources()
  return (
    <mesh
      geometry={geometries.floor}
      material={materials.floor}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, TUNNEL.floorY, FLOOR_NEAR - FLOOR_LENGTH / 2]}
      frustumCulled={false}
    />
  )
}
