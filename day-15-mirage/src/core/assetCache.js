import * as THREE from 'three'
import { buildCrystalGeometries, buildCrystalMaterials } from '../crystal/resources'
import { buildTunnelGeometries, buildTunnelMaterials } from '../tunnel/resources'
import { buildGhostGeometries, buildGhostMaterials } from '../ghost/resources'

// Single shared cache. Everything the scene needs is built once, before the
// experience is revealed, and reused afterwards. Never disposed during a session.
const cache = {
  textures: {},
  geometries: {},
  materials: {},
  uniforms: {},
  tunnelUniforms: {},
  ghostUniforms: {},
}

function radialTexture(size, stops) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  return tex
}

export function buildTextures() {
  cache.textures.glow = radialTexture(256, [
    [0, 'rgba(255,255,255,1)'],
    [0.2, 'rgba(160,225,255,0.75)'],
    [0.55, 'rgba(40,120,255,0.18)'],
    [1, 'rgba(0,0,0,0)'],
  ])
}

export function buildGeometries() {
  buildCrystalGeometries(cache)
  buildTunnelGeometries(cache)
  buildGhostGeometries(cache)
}

export function buildMaterials() {
  buildCrystalMaterials(cache)
  buildTunnelMaterials(cache)
  buildGhostMaterials(cache)
}

export function getResources() {
  return cache
}
