import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CoupleMemoryFrame } from '../SharedAtmosphere';
import { journeyRuntime, smoothstep } from '../../../state/journeyStore';
import { getBarkTextures, getMarbleTextures } from '../../../utils/pbrTextures';

function CherryBlossomTree({ position, scale = 1, rotY = 0, barkMaps, phase = 0 }) {
  const canopyRef = useRef();
  const clusters = useMemo(
    () => [
      [0, 4.1, 0, 1.5],
      [-1.05, 3.6, 0.55, 1.15],
      [1.1, 3.75, -0.45, 1.2],
      [0.3, 4.75, 0.55, 1.1],
      [-0.65, 4.5, -0.65, 1.05],
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!canopyRef.current) return;
    canopyRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.95 + phase) * 0.022;
  });

  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.18, 0.34, 3.4, 10]} />
        <meshStandardMaterial map={barkMaps.map} normalMap={barkMaps.normalMap} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[-0.48, 3.0, 0.2]} rotation={[0.25, 0, 0.55]}>
        <cylinderGeometry args={[0.08, 0.14, 1.5, 8]} />
        <meshStandardMaterial map={barkMaps.map} normalMap={barkMaps.normalMap} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0.48, 3.1, -0.15]} rotation={[-0.2, 0, -0.52]}>
        <cylinderGeometry args={[0.08, 0.14, 1.5, 8]} />
        <meshStandardMaterial map={barkMaps.map} normalMap={barkMaps.normalMap} roughness={0.9} />
      </mesh>

      {/* Smooth layered blossom clouds instead of angular low-poly rocks */}
      <group ref={canopyRef}>
        {clusters.map(([x, y, z, r], i) => (
          <mesh key={i} castShadow position={[x, y, z]} scale={[1.22, 0.72, 1.22]}>
            <sphereGeometry args={[r, 16, 12]} />
            <meshPhysicalMaterial
              color={i % 2 === 0 ? '#ffb7d5' : '#ffd6e8'}
              emissive="#8c2e57"
              emissiveIntensity={0.3}
              roughness={0.72}
              sheen={0.6}
              sheenColor="#ffe6f0"
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function OrnateFountain({ position, marbleMaps }) {
  const dropletsRef = useRef();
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
    if (!dropletsRef.current) return;
    const t = clock.getElapsedTime();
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
  });

  return (
    <group position={position}>
      <mesh receiveShadow castShadow position={[0, 0.3, 0]}>
        <cylinderGeometry args={[2.1, 2.3, 0.6, 28]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.56, 0]}>
        <circleGeometry args={[1.95, 28]} />
        <meshPhysicalMaterial color="#4fa8e8" emissive="#1e5c8c" emissiveIntensity={0.45} roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh castShadow position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.25, 0.42, 1.4, 16]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.32} />
      </mesh>
      <mesh castShadow position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.92, 0.32, 0.32, 24]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.32} />
      </mesh>
      <mesh castShadow position={[0, 2.05, 0]}>
        <sphereGeometry args={[0.2, 14, 14]} />
        <meshStandardMaterial map={marbleMaps.map} roughness={0.28} />
      </mesh>

      <instancedMesh ref={dropletsRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshStandardMaterial color="#d2ecff" emissive="#8fd0ff" emissiveIntensity={1.2} transparent opacity={0.85} toneMapped={false} />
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
      matRef.current.emissiveIntensity = 0.25 + wake * 2.1;
    }
    if (cageRef.current) {
      cageRef.current.rotation.z = Math.sin(t * 1.4 + index) * 0.03;
    }
  });

  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 1.8, 10]} />
        <meshStandardMaterial color="#2a2433" roughness={0.55} metalness={0.45} />
      </mesh>
      <group ref={cageRef} position={[0, 1.95, 0]}>
        <mesh>
          <cylinderGeometry args={[0.16, 0.14, 0.36, 10]} />
          <meshStandardMaterial ref={matRef} color="#ffdfb3" emissive="#ffaa4c" emissiveIntensity={1.8} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <coneGeometry args={[0.25, 0.18, 10]} />
          <meshStandardMaterial color="#1d1824" metalness={0.55} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

function InstancedBloomingFlowers({ count = 42 }) {
  const ref = useRef();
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
      };
    });
  }, [count]);

  useFrame(() => {
    if (!ref.current) return;
    const p = journeyRuntime.progress;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const bloom = smoothstep(0.13 + s.delay * 0.08, 0.24 + s.delay * 0.08, p);
      const sc = 0.04 + bloom * 0.11;
      dummy.position.set(s.x, 0.26, s.z);
      dummy.scale.set(sc, sc * 0.65, sc);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(s.color);
      ref.current.setColorAt(i, colorObj);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial emissive="#8f294d" emissiveIntensity={0.45} roughness={0.38} />
    </instancedMesh>
  );
}

export function Scene2Journey() {
  const groupRef = useRef();
  const barkMaps = useMemo(() => getBarkTextures('cherry', 2, 3), []);
  const carraraMaps = useMemo(() => getMarbleTextures('carrara', 2), []);
  const pathMaps = useMemo(() => getMarbleTextures('obsidian', 6), []);

  useFrame(() => {
    if (groupRef.current) {
      const p = journeyRuntime.progress;
      groupRef.current.visible = p >= 0.05 && p <= 0.44;
    }
  });

  const cherryTrees = useMemo(
    () => [
      { pos: [-5.4, 0, -28], scale: 1.05, rotY: 0.3, phase: 0.1 },
      { pos: [5.5, 0, -32], scale: 1.15, rotY: 1.4, phase: 1.2 },
      { pos: [-6.0, 0, -39], scale: 1.25, rotY: 2.2, phase: 2.3 },
      { pos: [6.2, 0, -44], scale: 1.1, rotY: 0.7, phase: 0.6 },
      { pos: [-5.6, 0, -52], scale: 1.2, rotY: 1.8, phase: 1.7 },
      { pos: [5.7, 0, -57], scale: 1.25, rotY: 2.9, phase: 2.6 },
      { pos: [-5.2, 0, -65], scale: 1.1, rotY: 0.9, phase: 1.1 },
      { pos: [5.3, 0, -67], scale: 1.15, rotY: 2.1, phase: 2.0 },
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
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -46]} receiveShadow>
        <planeGeometry args={[72, 56]} />
        <meshStandardMaterial color="#10221e" normalMap={barkMaps.normalMap} normalScale={[0.2, 0.2]} roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -46]} receiveShadow>
        <planeGeometry args={[3.2, 54]} />
        <meshStandardMaterial map={pathMaps.map} normalMap={pathMaps.normalMap} roughness={0.52} />
      </mesh>

      <pointLight position={[0, 6, -38]} color="#ffb8d9" intensity={5.4} distance={30} />
      <pointLight position={[0, 6, -58]} color="#ffd5b8" intensity={5.4} distance={30} />

      {cherryTrees.map((tr, i) => (
        <CherryBlossomTree key={i} position={tr.pos} scale={tr.scale} rotY={tr.rotY} barkMaps={barkMaps} phase={tr.phase} />
      ))}
      <OrnateFountain position={[4.7, 0, -47]} marbleMaps={carraraMaps} />
      {lanterns.map((pos, i) => (
        <GardenLantern key={i} position={pos} index={i} />
      ))}
      <InstancedBloomingFlowers />
      <CoupleMemoryFrame position={[-4.1, 2.25, -47]} rotation={[0, 0.45, 0]} scale={1.1} />
    </group>
  );
}
