import * as THREE from 'three'
import { CRYSTAL } from '../config/constants'
import { createCrystalGeometry, createParticleGeometry } from './geometry'
import {
  shellVertex, shellFragment,
  billboardVertex, coreFragment, raysFragment,
  particleVertex, particleFragment,
} from './shaders'

export function buildCrystalGeometries(cache) {
  cache.geometries.crystal = createCrystalGeometry()
  cache.geometries.particles = createParticleGeometry()
  cache.geometries.billboard = new THREE.PlaneGeometry(1, 1)
}

export function buildCrystalMaterials(cache) {
  // Uniform objects shared by reference: updating one value updates every material.
  const shared = {
    uTime: { value: 0 },
    uPulse: { value: 1 },
    uPointScale: { value: 1 },
    uBlue: { value: new THREE.Color(CRYSTAL.blue) },
    uCyan: { value: new THREE.Color(CRYSTAL.cyan) },
    uViolet: { value: new THREE.Color(CRYSTAL.violet) },
    uWhite: { value: new THREE.Color(CRYSTAL.white) },
  }
  cache.uniforms = shared

  const base = { transparent: true, depthWrite: false, toneMapped: false }

  const shell = ({ side, blending, mode, gain, seed }) =>
    new THREE.ShaderMaterial({
      ...base,
      side,
      blending,
      vertexShader: shellVertex,
      fragmentShader: shellFragment,
      uniforms: {
        ...shared,
        uMode: { value: mode },
        uGain: { value: gain },
        uSeed: { value: seed },
      },
    })

  const m = cache.materials
  m.shellBack = shell({ side: THREE.BackSide, blending: THREE.AdditiveBlending, mode: 1, gain: 0.6, seed: 0 })
  m.shellBody = shell({ side: THREE.FrontSide, blending: THREE.NormalBlending, mode: 2, gain: 1, seed: 0 })
  m.shellFront = shell({ side: THREE.FrontSide, blending: THREE.AdditiveBlending, mode: 0, gain: 1, seed: 0 })
  m.shellInner = shell({ side: THREE.FrontSide, blending: THREE.AdditiveBlending, mode: 0, gain: 0.65, seed: 0.37 })

  m.core = new THREE.ShaderMaterial({
    ...base,
    blending: THREE.AdditiveBlending,
    vertexShader: billboardVertex,
    fragmentShader: coreFragment,
    uniforms: shared,
  })
  m.rays = new THREE.ShaderMaterial({
    ...base,
    blending: THREE.AdditiveBlending,
    vertexShader: billboardVertex,
    fragmentShader: raysFragment,
    uniforms: shared,
  })
  m.particles = new THREE.ShaderMaterial({
    ...base,
    blending: THREE.AdditiveBlending,
    vertexShader: particleVertex,
    fragmentShader: particleFragment,
    uniforms: shared,
  })
  m.halo = new THREE.SpriteMaterial({
    map: cache.textures.glow,
    color: CRYSTAL.blue,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
}
