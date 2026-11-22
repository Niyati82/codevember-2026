import { getResources } from '../core/assetCache'

// One instanced draw of every neon frame. Used twice: the real frames and a
// mirrored copy under the floor that the glossy floor shows as reflection.
export default function TunnelFrames({ mirrored = false, renderOrder }) {
  const { geometries, materials } = getResources()
  return (
    <mesh
      geometry={geometries.tunnelFrame}
      material={mirrored ? materials.tunnelFrameMirror : materials.tunnelFrame}
      renderOrder={renderOrder}
      frustumCulled={false}
    />
  )
}
