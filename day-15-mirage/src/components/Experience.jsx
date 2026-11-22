import { Canvas } from '@react-three/fiber'
import { THEME, EYE_Y } from '../config/constants'
import SceneInitializer from './SceneInitializer'
import PlaceholderScene from './PlaceholderScene'

export default function Experience({ resourcesReady, active }) {
  return (
    <div className="experience">
      <Canvas
        dpr={[1, 2]}
        // React Three Fiber points a new camera at (0,0,0) unless a rotation is given. The camera
        // now sits at the tunnel axis, so that default would tilt it straight up. An explicit
        // rotation switches that off, and onCreated makes the forward direction explicit.
        camera={{ position: [0, EYE_Y, 0], rotation: [0, 0, 0], fov: 70, near: 0.1, far: 600 }}
        onCreated={({ camera }) => camera.lookAt(0, EYE_Y, -100)}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[THEME.sceneBackground]} />
        {resourcesReady && (
          <>
            <PlaceholderScene active={active} />
            <SceneInitializer />
          </>
        )}
      </Canvas>
    </div>
  )
}
