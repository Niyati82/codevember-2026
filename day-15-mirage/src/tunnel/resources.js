import * as THREE from 'three'
import { COLORS, GAMEPLAY, SHAPES, THEME, TUNNEL, TUNNEL_LENGTH } from '../config/constants'
import { FLOOR_HALF_BY_SHAPE, FLOOR_HALF_MAX } from './shapeInfo'
import { createFrameGeometry, createWallGeometry } from './frameGeometry'

export const FLOOR_NEAR = 6
export const FLOOR_LENGTH = 300 // long enough that fog hides its far end
import {
  frameVertex, frameFragment,
  wallVertex, wallFragment,
  floorVertex, floorFragment,
} from './shaders'

export function buildTunnelGeometries(cache) {
  cache.geometries.tunnelFrame = createFrameGeometry(SHAPES, TUNNEL.frameCount)
  cache.geometries.tunnelWall = createWallGeometry(SHAPES, 6, -(TUNNEL_LENGTH + 10))
  // Floor strip: wide enough for the widest shape; the floor shader trims it to the current shape.
  cache.geometries.floor = new THREE.PlaneGeometry((FLOOR_HALF_MAX + 0.3) * 2, FLOOR_LENGTH)
}

export function buildTunnelMaterials(cache) {
  const start = SHAPES.indexOf(GAMEPLAY.startShape)
  const palette = COLORS[GAMEPLAY.startColor] // the gameplay controller fades these as colors change

  // Uniforms shared by reference across frames, walls, mirror and floor.
  const shared = {
    uTravel: { value: 0 },
    uSpacing: { value: TUNNEL.spacing },
    uLength: { value: TUNNEL_LENGTH },
    uMargin: { value: 2 },
    uWidth: { value: TUNNEL.ribbonWidth },
    uRadius: { value: TUNNEL.radius },
    uFadeStart: { value: TUNNEL_LENGTH * 0.7 }, // frames stay solid for most of the tunnel
    uFogDensity: { value: TUNNEL.fogDensity },
    uPanel: { value: TUNNEL.panelLength },
    uFloorY: { value: TUNNEL.floorY },
    uFloorHalf: { value: FLOOR_HALF_BY_SHAPE[start] },
    uShapeW: { value: new THREE.Vector4(...SHAPES.map((_, i) => (i === start ? 1 : 0))) },
    uColor: { value: new THREE.Color(palette.primary) },
    uCore: { value: new THREE.Color(palette.core) },
    uBg: { value: new THREE.Color(THEME.sceneBackground) },
  }
  cache.tunnelUniforms = shared

  const frame = (mirror) =>
    new THREE.ShaderMaterial({
      vertexShader: frameVertex,
      fragmentShader: frameFragment,
      uniforms: { ...shared, uGain: { value: mirror ? 0.1 : 1 }, uMirror: { value: mirror ? 1 : 0 } },
      transparent: true,
      depthWrite: false,
      depthTest: !mirror, // the reflection lives below the floor, so it skips the depth test
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    })

  cache.materials.tunnelFrame = frame(false)
  cache.materials.tunnelFrameMirror = frame(true)
  cache.materials.tunnelWall = new THREE.ShaderMaterial({
    vertexShader: wallVertex,
    fragmentShader: wallFragment,
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  })
  cache.materials.floor = new THREE.ShaderMaterial({
    vertexShader: floorVertex,
    fragmentShader: floorFragment,
    uniforms: shared,
    toneMapped: false,
  })
}
