import { SHAPES, TUNNEL } from '../config/constants'
import { floorHalfWidthUnit } from './ringData'

// Floor-strip half-width (world units) for each shape, in SHAPES order. The floor shader
// uses the weighted blend of these while shapes morph, so the floor always meets the frames.
export const FLOOR_HALF_BY_SHAPE = SHAPES.map(
  (shape) => floorHalfWidthUnit(shape, TUNNEL.floorY / TUNNEL.radius) * TUNNEL.radius
)
export const FLOOR_HALF_MAX = Math.max(...FLOOR_HALF_BY_SHAPE)
