import { getResources } from '../core/assetCache'

// Faint tunnel surface so top, sides and bottom read as one continuous tube.
export default function TunnelWalls({ renderOrder }) {
  const { geometries, materials } = getResources()
  return (
    <mesh
      geometry={geometries.tunnelWall}
      material={materials.tunnelWall}
      renderOrder={renderOrder}
      frustumCulled={false}
    />
  )
}
