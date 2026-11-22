import { buildTextures, buildGeometries, buildMaterials, getResources } from './assetCache'
import { loadGhostTexture } from '../ghost/resources'

// Weighted task list. Progress = completed weight / total weight, so the bar
// reflects work that has actually finished.
export const TASKS = [
  { id: 'context', label: 'Checking graphics support', weight: 1 },
  { id: 'textures', label: 'Building textures', weight: 3 },
  { id: 'geometries', label: 'Building geometry', weight: 2 },
  { id: 'materials', label: 'Creating materials', weight: 2 },
  { id: 'ghost-art', label: 'Loading ghost', weight: 3 },
  { id: 'gpu-textures', label: 'Uploading textures', weight: 2 },
  { id: 'shaders', label: 'Compiling shaders', weight: 6 },
  { id: 'warmup', label: 'Warming up', weight: 2 },
]
const TOTAL = TASKS.reduce((s, t) => s + t.weight, 0)

// ---- tiny external store (no extra dependency) ----
let state = { completed: {}, progress: 0, label: TASKS[0].label, ready: false, error: null }
const listeners = new Set()

function set(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export const loadingStore = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getSnapshot: () => state,
}

function complete(id) {
  if (state.completed[id]) return
  const completed = { ...state.completed, [id]: true }
  const done = TASKS.filter((t) => completed[t.id]).reduce((s, t) => s + t.weight, 0)
  const next = TASKS.find((t) => !completed[t.id])
  set({
    completed,
    progress: done / TOTAL,
    label: next ? next.label : 'Ready',
    ready: done === TOTAL,
  })
}

function fail(error) {
  console.error('[Glossy] preload failed:', error)
  set({ error: error instanceof Error ? error.message : String(error) })
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()))

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

// Phase A: CPU-side resources. Memoized, so React StrictMode double-invocation is safe.
let cpuPromise = null
export function preloadResources() {
  if (!cpuPromise) {
    cpuPromise = (async () => {
      try {
        if (!webglAvailable()) {
          throw new Error('WebGL is not available. Try a different browser or device.')
        }
        complete('context')
        await nextFrame()

        buildTextures()
        complete('textures')
        await nextFrame()

        buildGeometries()
        complete('geometries')
        await nextFrame()

        buildMaterials()
        complete('materials')
        await nextFrame()

        await loadGhostTexture(getResources())
        complete('ghost-art')
        await nextFrame()
      } catch (err) {
        fail(err)
        throw err
      }
    })()
  }
  return cpuPromise
}

// Phase B: GPU warm-up, run once the renderer and scene exist. Memoized per renderer.
const gpuPromises = new WeakMap()
export function warmUpGpu(gl, scene, camera) {
  if (!gpuPromises.has(gl)) {
    gpuPromises.set(
      gl,
      (async () => {
        try {
          Object.values(getResources().textures).forEach((tex) => gl.initTexture(tex))
          complete('gpu-textures')
          await nextFrame()

          if (gl.compileAsync) await gl.compileAsync(scene, camera)
          else gl.compile(scene, camera)
          complete('shaders')

          // Let a couple of real frames render so first-draw costs happen behind the overlay.
          await nextFrame()
          await nextFrame()
          complete('warmup')
        } catch (err) {
          fail(err)
        }
      })()
    )
  }
  return gpuPromises.get(gl)
}
