import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { warmUpGpu } from '../core/preloader'

// Lives inside the Canvas. Once the scene's objects are mounted it uploads
// textures, compiles shaders and renders warm-up frames while the loading
// screen is still covering the canvas.
export default function SceneInitializer() {
  const { gl, scene, camera } = useThree()

  useEffect(() => {
    warmUpGpu(gl, scene, camera)
  }, [gl, scene, camera])

  return null
}
