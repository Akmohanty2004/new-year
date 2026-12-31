import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RealisticCandleFlame } from '../RealisticShaders';
import { getFabricTextures, getMarbleTextures, getSkyscraperFacadeTexture } from '../../../utils/pbrTextures';
import { journeyRuntime } from '../../../state/journeyStore';

function AnimatedCandle({ position, height = 0.24, scale = 1, phase = 0 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, height * 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.04, height, 10]} />
        <meshStandardMaterial color="#fff8ee" roughness={0.35} />
      </mesh>
      <RealisticCandleFlame position={[0, height, 0]} scale={1.0} phase={phase} />
    </group>
  );
}

function RedRose({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshPhysicalMaterial color="#c9184a" emissive="#590d22" emissiveIntensity={0.35} roughness={0.4} sheen={0.6} />
      </mesh>
    </group>
  );
}

function ElegantChair({ position, rotationY, velvetMaps }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow receiveShadow position={[0, 0.48, 0]}>
        <boxGeometry args={[0.46, 0.08, 0.46]} />
        <meshPhysicalMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.72} sheen={0.9} sheenColor="#a83b64" />
      </mesh>
      <mesh castShadow position={[0, 0.84, -0.21]}>
        <boxGeometry args={[0.44, 0.64, 0.07]} />
        <meshPhysicalMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.72} sheen={0.9} sheenColor="#a83b64" />
      </mesh>
      {[
        [-0.19, 0.24, -0.19],
        [0.19, 0.24, -0.19],
        [-0.19, 0.24, 0.19],
        [0.19, 0.24, 0.19],
      ].map(([x, y, z], i) => (
        <mesh key={i} castShadow position={[x, y, z]}>
          <cylinderGeometry args={[0.018, 0.014, 0.48, 8]} />
          <meshStandardMaterial color="#d8b467" metalness={0.9} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function HeartLightInstallation({ position }) {
  const heartGeo = useMemo(() => {
    const pts = [];
    const segs = 64;
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      pts.push(new THREE.Vector3(x * 0.13, y * 0.13 + 2.35, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 72, 0.065, 10, true);
  }, []);

  const matRef = useRef();

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.emissiveIntensity = 1.6 + Math.sin(clock.getElapsedTime() * 2.2) * 0.28;
    }
  });

  return (
    <group position={position}>
      {[-1.1, 1.1].map((x, i) => (
        <mesh key={i} position={[x, 0.35, 0]}>
          <cylinderGeometry args={[0.06, 0.1, 0.7, 10]} />
          <meshStandardMaterial color="#2a2030" metalness={0.65} roughness={0.3} />
        </mesh>
      ))}
      <mesh geometry={heartGeo}>
        <meshStandardMaterial ref={matRef} color="#ff8fb1" emissive="#ff5286" emissiveIntensity={1.65} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.5, 0.8]} color="#ff7ca8" intensity={4.0} distance={14} />
    </group>
  );
}

/**
 * Instanced 3D City Skyline Backdrop (2 draw calls total instead of 100+).
 */
export function DistantCitySkyline() {
  const facadeMaps = useMemo(() => getSkyscraperFacadeTexture(), []);
  const buildingsRef = useRef();
  const beaconsRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 64;

  useLayoutEffect(() => {
    for (let i = 0; i < count; i++) {
      const x = -115 + i * 3.6 + ((i % 3) - 1) * 0.9;
      const z = -312 - (i % 5) * 9;
      const h = 16 + ((i * 19) % 38);
      const w = 2.6 + (i % 4) * 0.85;
      const d = 2.8 + (i % 3) * 0.9;
      dummy.position.set(x, h * 0.5 - 6, z);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      buildingsRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, h - 5.65, z);
      dummy.scale.setScalar(i % 4 === 0 ? 0.22 : 0.0001);
      dummy.updateMatrix();
      beaconsRef.current.setMatrixAt(i, dummy.matrix);
    }
    buildingsRef.current.instanceMatrix.needsUpdate = true;
    beaconsRef.current.instanceMatrix.needsUpdate = true;
  }, [dummy]);

  return (
    <group>
      <instancedMesh ref={buildingsRef} args={[null, null, count]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={facadeMaps.map}
          emissive="#ffd699"
          emissiveMap={facadeMaps.emissiveMap}
          emissiveIntensity={0.95}
          roughness={0.38}
          metalness={0.28}
        />
      </instancedMesh>
      <instancedMesh ref={beaconsRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ff92b0" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export function Scene4Dinner() {
  const groupRef = useRef();
  const marbleMaps = useMemo(() => getMarbleTextures('obsidian', 3), []);
  const silkMaps = useMemo(() => getFabricTextures('#f6ede3', null, 4, 4), []);
  const velvetMaps = useMemo(() => getFabricTextures('#461427', null, 3, 3), []);

  useFrame(() => {
    if (groupRef.current) {
      const p = journeyRuntime.progress;
      groupRef.current.visible = p >= 0.4 && p <= 0.78;
    }
  });

  const perimeterCandles = useMemo(
    () => [
      [-2.8, 0.14, -148.5],
      [2.8, 0.14, -148.5],
      [-3.4, 0.14, -152.2],
      [3.4, 0.14, -152.2],
      [-2.6, 0.14, -155.4],
      [2.6, 0.14, -155.4],
    ],
    []
  );

  return (
    <group ref={groupRef}>
      <mesh position={[0, 0.07, -152]} receiveShadow>
        <boxGeometry args={[12.5, 0.14, 15]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.42} metalness={0.16} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -135]} receiveShadow>
        <planeGeometry args={[3.4, 24]} />
        <meshStandardMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.82} />
      </mesh>

      {[-5.9, 5.9].map((x, idx) => (
        <group key={idx} position={[x, 0.65, -152]}>
          <mesh>
            <boxGeometry args={[0.06, 0.9, 14.5]} />
            <meshPhysicalMaterial color="#b4c8ff" transparent opacity={0.18} roughness={0.04} />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <boxGeometry args={[0.09, 0.05, 14.5]} />
            <meshStandardMaterial color="#d8b467" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      ))}

      <group position={[0, 0.14, -152]}>
        <mesh castShadow position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.09, 0.28, 0.76, 16]} />
          <meshStandardMaterial color="#d8b467" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.77, 0]}>
          <cylinderGeometry args={[0.76, 0.76, 0.05, 28]} />
          <meshPhysicalMaterial map={silkMaps.map} normalMap={silkMaps.normalMap} roughness={0.55} sheen={0.7} />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.77, 0.86, 0.42, 28, 1, true]} />
          <meshPhysicalMaterial map={silkMaps.map} normalMap={silkMaps.normalMap} roughness={0.68} sheen={0.75} side={THREE.DoubleSide} />
        </mesh>

        {[-0.44, 0.44].map((x, k) => (
          <group key={k} position={[x, 0.805, 0]}>
            <mesh>
              <cylinderGeometry args={[0.14, 0.12, 0.02, 18]} />
              <meshPhysicalMaterial color="#ffffff" roughness={0.1} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.008, 0]}>
              <torusGeometry args={[0.135, 0.005, 6, 18]} />
              <meshStandardMaterial color="#e0bd6d" metalness={0.92} roughness={0.16} />
            </mesh>
            <group position={[k === 0 ? 0.1 : -0.1, 0, 0.16]}>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.006, 0.032, 0.1, 8]} />
                <meshPhysicalMaterial color="#ffffff" transmission={0.85} roughness={0.04} />
              </mesh>
              <mesh position={[0, 0.13, 0]}>
                <cylinderGeometry args={[0.04, 0.024, 0.09, 12]} />
                <meshPhysicalMaterial color="#ffe8ed" transmission={0.82} roughness={0.04} />
              </mesh>
            </group>
          </group>
        ))}

        <group position={[0, 0.8, 0]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.055, 0.042, 0.18, 12]} />
            <meshStandardMaterial color="#d8b467" metalness={0.92} roughness={0.18} />
          </mesh>
          <RedRose position={[0, 0.22, 0]} scale={1.15} />
          <RedRose position={[-0.07, 0.2, 0.05]} scale={0.95} />
          <RedRose position={[0.07, 0.2, -0.05]} scale={0.95} />
          <RedRose position={[0.05, 0.21, 0.06]} scale={0.9} />
          <RedRose position={[-0.05, 0.21, -0.06]} scale={0.9} />
        </group>

        <AnimatedCandle position={[-0.14, 0.8, -0.22]} height={0.18} phase={0.4} />
        <AnimatedCandle position={[0.14, 0.8, 0.22]} height={0.18} phase={2.1} />
        <pointLight position={[0, 1.45, 0]} color="#ffbe78" intensity={5.0} distance={11} />
      </group>

      <ElegantChair position={[-0.92, 0.14, -152]} rotationY={Math.PI * 0.5} velvetMaps={velvetMaps} />
      <ElegantChair position={[0.92, 0.14, -152]} rotationY={-Math.PI * 0.5} velvetMaps={velvetMaps} />

      {perimeterCandles.map((pos, i) => (
        <AnimatedCandle key={i} position={pos} height={0.32} scale={1.25} phase={i * 1.1} />
      ))}

      <HeartLightInstallation position={[0, 0.14, -156.8]} />
    </group>
  );
}
