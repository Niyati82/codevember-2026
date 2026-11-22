import Tunnel from '../tunnel/Tunnel'
import CrystalTarget from '../crystal/CrystalTarget'
import GameplayController from '../gameplay/GameplayController'
import GhostRunner from '../ghost/GhostRunner'

// Scene root: the tunnel, the vanishing-point crystal, the ghost runner, and the per-frame gameplay controller.
export default function PlaceholderScene({ active }) {
  return (
    <>
      <GameplayController active={active} />
      <Tunnel />
      <CrystalTarget active={active} />
      <GhostRunner active={active} />
    </>
  )
}
