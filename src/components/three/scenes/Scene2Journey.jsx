import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CoupleMemoryFrame } from '../SharedAtmosphere';
import { journeyRuntime, smoothstep } from '../../../state/journeyStore';
import { getMarbleTextures } from '../../../utils/pbrTextures';
import { ForestFloorDetails, NaturalBranchingTrees, UndulatingTerrain, WindGrassField } from '../RealNature';

function createGardenBlossomGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.5, 8, 6);
    petal.scale(0.75, 0.28, 1.35);
    petal.rotateX(0.32);
    petal.translate(0, 0, 0.55);
    petal.rotateY(ang);
    parts.push(petal);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function OrnateFountain({ position, marbleMaps }) {
  const dropletsRef = useRef();
  const rippleRef = useRef();
  const count = 90;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 * 3,
        speed: 0.7 + (i % 5) * 0.14,
        phase: (i / count) * 1.0,
        radius: 0.45 + (i % 4) * 0.24,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (dropletsRef.current) {
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const u = (t * s.speed + s.phase) % 1;
        const r = u * s.radius;
        const y = 2.05 + Math.sin(u * Math.PI) * 1.18 - u * 0.9;
        dummy.position.set(Math.cos(s.angle) * r, y, Math.sin(s.angle) * r);
        dummy.scale.setScalar(0.032 * (1 - u * 0.45));
        dummy.updateMatrix();
        dropletsRef.current.setMatrixAt(i, dummy.matrix);
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (rippleRef.current) {
      const rPhase = (t * 0.65) % 1;
      rippleRef.current.scale.setScalar(0.4 + rPhase * 1.45);
      rippleRef.current.material.opacity = (1 - rPhase) * 0.38;
    }
  });

  return (
    <group position={position}>
      {/* Carved Marble Plinth & Basin */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[2.1, 2.35, 0.6, 28]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.61, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.1, 0.08, 8, 28]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.32} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.56, 0]}>
        <circleGeometry args={[1.95, 28]} />
        <meshStandardMaterial color="#2b6e9e" emissive="#124066" emissiveIntensity={0.45} roughness={0.08} metalness={0.35} />
      </mesh>
      {/* Expanding Water Ripple Ring */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.57, 0]}>
        <ringGeometry args={[0.85, 0.94, 28]} />
        <meshBasicMaterial color="#9ad6ff" transparent opacity={0.35} depthWrite={false} />
      </mesh>

      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.25, 0.42, 1.4, 16]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.92, 0.32, 0.32, 24]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.2, 14, 14]} />
        <meshStandardMaterial map={marbleMaps.map} roughness={0.28} />
      </mesh>

      <instancedMesh ref={dropletsRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshStandardMaterial color="#d2ecff" emissive="#8fd0ff" emissiveIntensity={1.1} transparent opacity={0.85} toneMapped={false} />
      </instancedMesh>
      <pointLight position={[0, 1.4, 0]} color="#7ac9ff" intensity={3.2} distance={10} />
    </group>
  );
}

function GardenLantern({ position, index }) {
  const matRef = useRef();
  const cageRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (matRef.current) {
      const wake = smoothstep(0.11, 0.22, journeyRuntime.progress);
      matRef.current.emissiveIntensity = 0.3 + wake * 1.9;
    }
    if (cageRef.current) {
      cageRef.current.rotation.z = Math.sin(t * 1.4 + index) * 0.03;
    }
  });

  return (
    <group position={position}>
      {/* Stone Plinth Base */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.28, 0.2, 0.28]} />
        <meshStandardMaterial color="#2a2433" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.055, 0.085, 1.65, 10]} />
        <meshStandardMaterial color="#221d2b" roughness={0.5} metalness={0.55} />
      </mesh>
      <group ref={cageRef} position={[0, 1.95, 0]}>
        {/* Brass Top & Bottom Collars */}
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.17, 0.14, 0.05, 8]} />
          <meshStandardMaterial color="#d8b467" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.15, 0.13, 0.34, 8]} />
          <meshStandardMaterial ref={matRef} color="#ffdfb3" emissive="#ffaa4c" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        {/* Pagoda Tiered Roof Eaves */}
        <mesh position={[0, 0.21, 0]}>
          <coneGeometry args={[0.26, 0.14, 8]} />
          <meshStandardMaterial color="#1a1521" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#d8b467" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

function InstancedBloomingFlowers({ count = 42 }) {
  const ref = useRef();
  const stemRef = useRef();
  const blossomGeo = useMemo(() => createGardenBlossomGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const seeds = useMemo(() => {
    const palette = ['#ff6f9c', '#ffb3cc', '#ff4f7e', '#ffe0eb'];
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      return {
        x: side * (1.7 + (i % 3) * 0.45),
        z: -24 - i * 1.1,
        color: palette[i % palette.length],
        delay: (i % 10) * 0.1,
        rotY: i * 1.3,
      };
    });
  }, [count]);

  useFrame(() => {
    if (!ref.current || !stemRef.current) return;
    const p = journeyRuntime.progress;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const bloom = smoothstep(0.13 + s.delay * 0.08, 0.24 + s.delay * 0.08, p);
      const sc = 0.04 + bloom * 0.12;
      dummy.position.set(s.x, 0.13, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stemRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, 0.27, s.z);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(s.color);
      ref.current.setColorAt(i, colorObj);
    }
    stemRef.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={stemRef} args={[null, null, count]}>
        <cylinderGeometry args={[0.012, 0.016, 0.26, 6]} />
        <meshStandardMaterial color="#1a4d35" roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={ref} args={[blossomGeo, null, count]}>
        <meshStandardMaterial emissive="#8f294d" emissiveIntensity={0.42} roughness={0.38} />
      </instancedMesh>
    </group>
  );
}

export function Scene2Journey({ liteMode }) {
  const size = useThree((s) => s.size);
  const isPortrait = size.width / Math.max(1, size.height) < 0.95;
  const carraraMaps = useMemo(() => getMarbleTextures('carrara', 2), []);
  const pathMaps = useMemo(() => getMarbleTextures('obsidian', 6), []);

  const sakuraSpecs = useMemo(
    () => [
      { x: -5.2, z: -28, scale: 1.08 },
      { x: 5.5, z: -32, scale: 1.16 },
      { x: -6.0, z: -39, scale: 1.25 },
      { x: 6.2, z: -44, scale: 1.12 },
      { x: -5.6, z: -52, scale: 1.22 },
      { x: 5.7, z: -57, scale: 1.25 },
      { x: -5.2, z: -65, scale: 1.14 },
      { x: 5.3, z: -67, scale: 1.18 },
      { x: -9.5, z: -36, scale: 1.32 },
      { x: 9.6, z: -52, scale: 1.35 },
    ],
    []
  );

  const lanterns = useMemo(
    () => [
      [-2.1, 0, -26],
      [2.1, 0, -31],
      [-2.1, 0, -37],
      [2.1, 0, -43],
      [-2.1, 0, -50],
      [2.1, 0, -56],
      [-2.1, 0, -63],
      [2.1, 0, -68],
    ],
    []
  );

  return (
    <group>
      <UndulatingTerrain zCenter={-46} width={76} length={56} />
      <WindGrassField zMin={-72} zMax={-22} count={liteMode ? 450 : 750} />
      <ForestFloorDetails zMin={-70} zMax={-22} />
      <NaturalBranchingTrees specs={sakuraSpecs} tint="cherry" isSakura={true} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -46]}>
        <planeGeometry args={[3.2, 54]} />
        <meshStandardMaterial map={pathMaps.map} normalMap={pathMaps.normalMap} roughness={0.52} />
      </mesh>
      {[-1.66, 1.66].map((cx, i) => (
        <mesh key={`gcurb-${i}`} position={[cx, 0.05, -46]}>
          <boxGeometry args={[0.16, 0.1, 54]} />
          <meshStandardMaterial map={carraraMaps.map} normalMap={carraraMaps.normalMap} roughness={0.62} />
        </mesh>
      ))}

      <pointLight position={[0, 6, -38]} color="#ffb8d9" intensity={5.2} distance={30} />
      <pointLight position={[0, 6, -58]} color="#ffd5b8" intensity={5.2} distance={30} />

      <OrnateFountain position={[isPortrait ? 3.15 : 4.7, 0, -47]} marbleMaps={carraraMaps} />
      {lanterns.map((pos, i) => (
        <GardenLantern key={i} position={pos} index={i} />
      ))}
      <InstancedBloomingFlowers />
      <CoupleMemoryFrame position={[isPortrait ? -2.45 : -4.1, 2.15, -47]} rotation={[0, 0.45, 0]} scale={isPortrait ? 0.85 : 1.1} />
    </group>
  );
}
