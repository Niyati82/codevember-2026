import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { getResources } from '../core/assetCache'
import { COLORS, COLOR_ORDER, GAMEPLAY, SHAPES, TUNNEL_LENGTH } from '../config/constants'
import { FLOOR_HALF_BY_SHAPE } from '../tunnel/shapeInfo'
import { game } from './gameState'
import { attachKeyboard } from './keyboard'
import { stepMotion } from './motion'
import { ColorDirector } from './colorDirector'
import { ShapeMorph } from './shapeMorph'

const MOTION = {
  speedUnit: GAMEPLAY.speedUnit,
  speedTimeConstant: GAMEPLAY.speedTimeConstant,
  lateralLimit: GAMEPLAY.lateralLimit,
  lateralSpeed: GAMEPLAY.lateralSpeed,
  lateralTimeConstant: GAMEPLAY.lateralTimeConstant,
  length: TUNNEL_LENGTH,
}

// The only per-frame gameplay code. It reads the shared `game` object (keys, GUI settings),
// advances speed / travel / sideways position, runs the color cycle and shape morph, and
// writes the results to uniforms and the camera. No React state is touched, so there are no
// re-renders while the tunnel runs.
export default function GameplayController({ active }) {
  const { camera } = useThree()
  const rig = useRef(null)

  if (!rig.current) {
    const u = getResources().tunnelUniforms
    rig.current = {
      u,
      color: new ColorDirector({
        colors: COLORS,
        order: COLOR_ORDER,
        start: game.settings.color,
        out: { primary: u.uColor.value, core: u.uCore.value },
      }),
      morph: new ShapeMorph(SHAPES, game.settings.shape),
    }
  }

  // Keyboard listeners live exactly as long as this component.
  useEffect(() => attachKeyboard(game.input), [])

  // Leave the camera centered if the scene unmounts.
  useEffect(() => () => { camera.position.x = 0 }, [camera])

  useFrame((_, delta) => {
    if (!active) return
    const { u, color, morph } = rig.current
    const dt = Math.min(delta, 0.05)
    const { settings, input, runtime } = game

    // Movement: the tunnel scrolls toward the camera, which can drift sideways.
    stepMotion(runtime, input, settings, dt, MOTION)
    u.uTravel.value = runtime.travel
    camera.position.x = runtime.lateral

    // Color: manual pick, 5-second forward cycle, smooth fade.
    if (color.update(dt, input.forward, settings)) game.emit('color')
    runtime.colorTimer = color.timer

    // Shape: animate the blend weights; the floor strip follows the blend.
    if (settings.shape !== morph.current) morph.setTarget(settings.shape)
    if (morph.update(dt, GAMEPLAY.shapeTransition)) {
      const w = morph.weights
      u.uShapeW.value.set(w[0], w[1], w[2], w[3])
      u.uFloorHalf.value = w[0] * FLOOR_HALF_BY_SHAPE[0] + w[1] * FLOOR_HALF_BY_SHAPE[1] + w[2] * FLOOR_HALF_BY_SHAPE[2] + w[3] * FLOOR_HALF_BY_SHAPE[3]
    }
  }, -1) // runs before the default-priority crystal update, so it sees the moved camera
}
