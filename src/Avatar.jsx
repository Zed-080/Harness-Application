import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function makeMats(accent) {
  const body = new THREE.MeshStandardMaterial({ color: '#3a5a7a', roughness: 0.65, metalness: 0.2 });
  const joint = new THREE.MeshStandardMaterial({ color: '#4a6a8a', roughness: 0.5, metalness: 0.4 });
  const acc = new THREE.MeshStandardMaterial({
    color: accent, emissive: accent, emissiveIntensity: 1.0, roughness: 0.3, metalness: 0.6,
  });
  const prosth = new THREE.MeshStandardMaterial({
    color: '#2e5068', roughness: 0.4, metalness: 0.7, emissive: accent, emissiveIntensity: 0.4,
  });
  return { body, joint, acc, prosth };
}

function Limb({ length = 1, radius = 0.07, mat, rotation, position, children }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={mat} castShadow>
        <capsuleGeometry args={[radius, length, 6, 12]} />
      </mesh>
      {children}
    </group>
  );
}

function Sph({ r = 0.09, mat, pos }) {
  return (
    <mesh position={pos} material={mat} castShadow>
      <sphereGeometry args={[r, 12, 12]} />
    </mesh>
  );
}

export default function Avatar({ isProsthetic = false, tRef, accent, target, lerpFactor = 0.25 }) {
  const mats = useMemo(() => makeMats(accent), [accent]);
  const upperArmRef = useRef();
  const forearmRef = useRef();

  useFrame(() => {
    const t = tRef?.current ?? 0;
    const tgt = target ?? {};
    const lf = lerpFactor;
    if (upperArmRef.current) {
      upperArmRef.current.rotation.x = THREE.MathUtils.lerp(upperArmRef.current.rotation.x, t * (tgt.rUpperArmX ?? 0), lf);
      upperArmRef.current.rotation.z = THREE.MathUtils.lerp(upperArmRef.current.rotation.z, t * (tgt.rUpperArmZ ?? 0), lf);
      upperArmRef.current.rotation.y = THREE.MathUtils.lerp(upperArmRef.current.rotation.y, t * (tgt.rUpperArmY ?? 0), lf);
    }
    if (forearmRef.current) {
      forearmRef.current.rotation.x = THREE.MathUtils.lerp(forearmRef.current.rotation.x, t * (tgt.rForearmX ?? 0), lf);
    }
    if (mats.acc) {
      mats.acc.emissiveIntensity = 0.8 + t * 0.4;   // 0.8 at rest → 1.2 at peak
    }
    if (mats.prosth) {
      mats.prosth.emissiveIntensity = 0.3 + t * 0.5; // 0.3 at rest → 0.8 at peak
    }
  });

  return (
    // Shift figure down so visual centre of mass (~y=0.8) sits at world origin (y=0)
    <group position={[0, -0.8, 0]}>
      {/* Head */}
      <mesh position={[0, 1.75, 0]} material={mats.body} castShadow>
        <sphereGeometry args={[0.13, 16, 16]} />
      </mesh>
      {/* Neck */}
      <mesh position={[0, 1.57, 0]} material={mats.body} castShadow>
        <capsuleGeometry args={[0.055, 0.12, 4, 8]} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.1, 0]} material={mats.body} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.65, 0.22]} />
      </mesh>
      {/* X harness straps */}
      <mesh position={[0, 1.22, 0.12]} rotation={[0, 0, Math.PI / 4]} material={mats.acc} castShadow>
        <boxGeometry args={[0.035, 0.52, 0.013]} />
      </mesh>
      <mesh position={[0, 1.22, 0.12]} rotation={[0, 0, -Math.PI / 4]} material={mats.acc} castShadow>
        <boxGeometry args={[0.035, 0.52, 0.013]} />
      </mesh>
      {/* Pelvis */}
      <mesh position={[0, 0.74, 0]} material={mats.body} castShadow>
        <boxGeometry args={[0.38, 0.18, 0.2]} />
      </mesh>

      {/* Left arm */}
      <group position={[-0.25, 1.35, 0]}>
        <Sph r={0.085} mat={mats.joint} pos={[0, 0, 0]} />
        <group position={[0, -0.22, 0]}>
          <Limb length={0.34} radius={0.065} mat={mats.body} rotation={[0.15, 0, -0.15]}>
            <Sph r={0.07} mat={mats.joint} pos={[0, -0.2, 0]} />
            <group position={[0, -0.42, 0]}>
              <Limb length={0.28} radius={0.055} mat={mats.body}>
                <mesh position={[0, -0.22, 0]} material={mats.body} castShadow>
                  <boxGeometry args={[0.08, 0.1, 0.04]} />
                </mesh>
              </Limb>
            </group>
          </Limb>
        </group>
      </group>

      {/* Right arm */}
      <group position={[0.25, 1.35, 0]} ref={upperArmRef}>
        {isProsthetic
          ? <mesh material={mats.acc} castShadow><sphereGeometry args={[0.095, 16, 16]} /></mesh>
          : <Sph r={0.085} mat={mats.joint} pos={[0, 0, 0]} />
        }
        <group position={[0, -0.22, 0]}>
          <Limb length={0.34} radius={0.063} mat={isProsthetic ? mats.prosth : mats.body}>
            <Sph r={0.07} mat={isProsthetic ? mats.acc : mats.joint} pos={[0, -0.2, 0]} />
            <group position={[0, -0.22, 0]} ref={forearmRef}>
              <Limb length={0.28} radius={0.055} mat={isProsthetic ? mats.prosth : mats.body}>
                {isProsthetic ? (
                  <group position={[0, -0.2, 0]}>
                    <mesh material={mats.acc} castShadow><boxGeometry args={[0.06, 0.08, 0.015]} /></mesh>
                    <mesh position={[0.028, -0.058, 0]} rotation={[0, 0, 0.3]} material={mats.acc} castShadow>
                      <boxGeometry args={[0.014, 0.058, 0.012]} />
                    </mesh>
                    <mesh position={[-0.028, -0.058, 0]} rotation={[0, 0, -0.3]} material={mats.acc} castShadow>
                      <boxGeometry args={[0.014, 0.058, 0.012]} />
                    </mesh>
                  </group>
                ) : (
                  <mesh position={[0, -0.22, 0]} material={mats.body} castShadow>
                    <boxGeometry args={[0.08, 0.1, 0.04]} />
                  </mesh>
                )}
              </Limb>
            </group>
          </Limb>
        </group>
      </group>

      {/* Left leg */}
      <group position={[-0.12, 0.65, 0]}>
        <Limb length={0.38} radius={0.075} mat={mats.body} rotation={[0.04, 0, 0]}>
          <Sph r={0.08} mat={mats.joint} pos={[0, -0.22, 0]} />
          <group position={[0, -0.44, 0]}>
            <Limb length={0.34} radius={0.065} mat={mats.body}>
              <mesh position={[0.04, -0.22, 0.06]} material={mats.body} castShadow>
                <boxGeometry args={[0.1, 0.06, 0.2]} />
              </mesh>
            </Limb>
          </group>
        </Limb>
      </group>

      {/* Right leg */}
      <group position={[0.12, 0.65, 0]}>
        <Limb length={0.38} radius={0.075} mat={mats.body} rotation={[-0.04, 0, 0]}>
          <Sph r={0.08} mat={mats.joint} pos={[0, -0.22, 0]} />
          <group position={[0, -0.44, 0]}>
            <Limb length={0.34} radius={0.065} mat={mats.body}>
              <mesh position={[0.04, -0.22, 0.06]} material={mats.body} castShadow>
                <boxGeometry args={[0.1, 0.06, 0.2]} />
              </mesh>
            </Limb>
          </group>
        </Limb>
      </group>
    </group>
  );
}
