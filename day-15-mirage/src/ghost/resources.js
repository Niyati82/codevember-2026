import * as THREE from 'three'
import { GHOST } from '../config/constants'
import { ghostVertex, ghostFragment } from './shaders'
import { ghostQuad } from './ghostState'
import artUrl from './ghost-light.png'

export function buildGhostGeometries(cache) {
  cache.geometries.ghostQuad = new THREE.PlaneGeometry(1, 1)
}

export function buildGhostMaterials(cache) {
  const q = ghostQuad(GHOST)
  // Shared by reference with the animation code. uMap is filled in by loadGhostTexture.
  const u = {
    uMap: { value: null },
    uQuad: { value: new THREE.Vector4(q.w, q.h, q.cx, q.cy) },
    uHeadTop: { value: GHOST.headTop },
    uHeadEnd: { value: GHOST.headEnd },
    uStretch: { value: 1 },
    uTime: { value: 0 },
    uDriftT: { value: 0 },
    uDriftAmp: { value: GHOST.driftAmp },
    uLag: { value: GHOST.tailLag },
    uWave: { value: GHOST.waveAmpIdle },
    uRun: { value: 0 },
    uGlow: { value: 1 },
    uBlur: { value: 0 },
    uPartT: { value: 0 },
    uDensity: { value: 0.12 },
    uCyan: { value: new THREE.Color(GHOST.cyan) },
    uBlue: { value: new THREE.Color(GHOST.blue) },
    uInner: { value: new THREE.Color(GHOST.inner) },
  }
  cache.ghostUniforms = u

  // Painted over the scene like light: no depth test (the floor must not cut the tail).
  cache.materials.ghostBody = new THREE.ShaderMaterial({
    vertexShader: ghostVertex,
    fragmentShader: ghostFragment,
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // Premultiplied "over": the ghost's light is added, and the floor behind is dimmed by the shader's alpha.
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    toneMapped: false,
  })
}

// Loads the ghost artwork. Called by the preloader, so it is ready (and uploaded to the GPU
// during warm-up) before the loading screen goes away.
export async function loadGhostTexture(cache) {
  const tex = await new THREE.TextureLoader().loadAsync(artUrl)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 4
  cache.textures.ghost = tex
  cache.ghostUniforms.uMap.value = tex
}
