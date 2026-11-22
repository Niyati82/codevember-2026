import { useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getResources } from "../core/assetCache";
import { CRYSTAL } from "../config/constants";

// Draw order inside the target (all layers are transparent, depthWrite off).
const ORDER = {
  rays: 0,
  back: 1,
  body: 2,
  core: 3,
  inner: 4,
  front: 5,
  particles: 6,
};

export default function CrystalTarget({ active }) {
  const { geometries, materials, uniforms } = getResources();
  const { camera, size, gl } = useThree();

  const anchor = useRef();
  const spin = useRef();
  const inner = useRef();
  const rays = useRef();
  const core = useRef();
  const time = useRef(0);

  const half = CRYSTAL.height / 2; // the gem geometry has half-height 1

  useFrame((_, dt) => {
    if (active) time.current += Math.min(dt, 0.05);
    const t = time.current;

    // Fixed offset along the travel axis: it moves with the camera, so it can never get closer.
    anchor.current.position.set(
      0,
      camera.position.y + 1.2 + Math.sin(t * 0.6) * half * 0.03,
      camera.position.z - CRYSTAL.distance
    );

    const pulse = Math.sin(t * CRYSTAL.pulseSpeed);
    spin.current.rotation.y = t * CRYSTAL.spinSpeed;
    spin.current.scale.setScalar(half * (1 + 0.02 * pulse));
    inner.current.rotation.set(0.12 * Math.sin(t * 0.5), -t * 0.5, 0);

    // Light planes always face the camera.
    rays.current.quaternion.copy(camera.quaternion);
    core.current.quaternion.copy(camera.quaternion);

    uniforms.uTime.value = t;
    uniforms.uPulse.value = 0.94 + 0.06 * pulse;
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    uniforms.uPointScale.value =
      ((size.height * gl.getPixelRatio()) / (2 * Math.tan(fovRad / 2))) * half;
  });

  return (
    <group ref={anchor} dispose={null}>
      {/* soft halo, light rays and flare */}
      <sprite
        material={materials.halo}
        scale={[CRYSTAL.height * 2.2, CRYSTAL.height * 2.2, 1]}
        renderOrder={ORDER.rays}
      />
      <mesh
        ref={rays}
        geometry={geometries.billboard}
        material={materials.rays}
        scale={[CRYSTAL.height * 2.4, CRYSTAL.height * 2.4, 1]}
        renderOrder={ORDER.rays}
        frustumCulled={false}
      />

      {/* white-blue core, drawn inside the glass layers */}
      <mesh
        ref={core}
        geometry={geometries.billboard}
        material={materials.core}
        scale={[CRYSTAL.height * 0.75, CRYSTAL.height * 0.75, 1]}
        renderOrder={ORDER.core}
        frustumCulled={false}
      />

      {/* the gem */}
      <group ref={spin}>
        <mesh
          geometry={geometries.crystal}
          material={materials.shellBack}
          renderOrder={ORDER.back}
          frustumCulled={false}
        />
        <mesh
          geometry={geometries.crystal}
          material={materials.shellBody}
          renderOrder={ORDER.body}
          frustumCulled={false}
        />
        <group ref={inner} scale={0.52}>
          <mesh
            geometry={geometries.crystal}
            material={materials.shellInner}
            renderOrder={ORDER.inner}
            frustumCulled={false}
          />
        </group>
        <mesh
          geometry={geometries.crystal}
          material={materials.shellFront}
          renderOrder={ORDER.front}
          frustumCulled={false}
        />
        <points
          geometry={geometries.particles}
          material={materials.particles}
          renderOrder={ORDER.particles}
          frustumCulled={false}
        />
      </group>
    </group>
  );
}
