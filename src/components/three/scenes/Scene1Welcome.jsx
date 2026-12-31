import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getBarkTextures, getMarbleTextures } from '../../../utils/pbrTextures';
import { VolumetricMoonBeam } from '../RealisticShaders';
import { journeyRuntime } from '../../../state/journeyStore';

function ForestTree({ position, scale = 1, rotY = 0, barkMaps, phase = 0 }) {
  const crownRef = useRef();

  useFrame(({ clock }) => {
    if (!crownRef.current) return;
    const t = clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 0.9 + phase) * 0.022;
  });

  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow position={[0, 2.4, 0]}>
        <cylinderGeometry args={[0.16, 0.36, 4.8, 10]} />
        <meshStandardMaterial map={barkMaps.map} normalMap={barkMaps.normalMap} roughness={0.94} />
      </mesh>
      <group ref={crownRef}>
        <mesh castShadow position={[0, 5.2, 0]}>
          <coneGeometry args={[2.15, 3.6, 12]} />
          <meshStandardMaterial color="#0d262b" roughness={0.88} />
        </mesh>
        <mesh castShadow position={[0, 7.1, 0]}>
          <coneGeometry args={[1.62, 3.1, 12]} />
          <meshStandardMaterial color="#113138" roughness={0.86} />
        </mesh>
        <mesh castShadow position={[0, 8.7, 0]}>
          <coneGeometry args={[1.05, 2.4, 10]} />
          <meshStandardMaterial color="#163e46" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}

function GlowingButterfly({ center, phase, color = '#ff9ed2' }) {
  const groupRef = useRef();
  const leftWingRef = useRef();
  const rightWingRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flap = Math.sin(t * 14 + phase) * 0.72;
    if (leftWingRef.current) leftWingRef.current.rotation.y = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.y = -flap;
    if (groupRef.current) {
      groupRef.current.position.set(
        center[0] + Math.sin(t * 0.9 + phase) * 0.75,
        center[1] + Math.sin(t * 1.7 + phase * 2) * 0.28,
        center[2] + Math.cos(t * 0.8 + phase) * 0.75
      );
      groupRef.current.rotation.y = t * 0.8 + phase;
    }
  });

  return (
    <group ref={groupRef} position={center}>
      <mesh>
        <capsuleGeometry args={[0.012, 0.05, 4, 6]} />
        <meshStandardMaterial color="#201824" />
      </mesh>
      <mesh ref={leftWingRef} position={[-0.04, 0, 0]} rotation={[0.35, 0, 0]}>
        <circleGeometry args={[0.055, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.5}
          side={THREE.DoubleSide}
          transparent
          opacity={0.92}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={rightWingRef} position={[0.04, 0, 0]} rotation={[0.35, 0, 0]}>
        <circleGeometry args={[0.055, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.5}
          side={THREE.DoubleSide}
          transparent
          opacity={0.92}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function InstancedForestFlowers({ count = 44 }) {
  const stemRef = useRef();
  const blossomRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const flowers = useMemo(() => {
    const palette = ['#ff85b3', '#9ed2ff', '#ffd699', '#dda6ff'];
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 11 - i * 0.72;
      const x = side * (1.55 + (i % 4) * 0.65);
      return { x, z, color: palette[i % palette.length], scale: 0.9 + (i % 3) * 0.18 };
    });
  }, [count]);

  useLayoutEffect(() => {
    flowers.forEach((f, i) => {
      dummy.position.set(f.x, 0.16 * f.scale, f.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      stemRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(f.x, 0.34 * f.scale, f.z);
      dummy.scale.set(0.11 * f.scale, 0.06 * f.scale, 0.11 * f.scale);
      dummy.updateMatrix();
      blossomRef.current.setMatrixAt(i, dummy.matrix);

      colorObj.set(f.color);
      blossomRef.current.setColorAt(i, colorObj);
    });
    stemRef.current.instanceMatrix.needsUpdate = true;
    blossomRef.current.instanceMatrix.needsUpdate = true;
    if (blossomRef.current.instanceColor) blossomRef.current.instanceColor.needsUpdate = true;
  }, [flowers, dummy, colorObj]);

  return (
    <group>
      <instancedMesh ref={stemRef} args={[null, null, count]}>
        <cylinderGeometry args={[0.012, 0.016, 0.32, 6]} />
        <meshStandardMaterial color="#1a4a35" roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={blossomRef} args={[null, null, count]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial emissive="#ffa6c9" emissiveIntensity={0.85} roughness={0.35} />
      </instancedMesh>
    </group>
  );
}

function InstancedSteppingStones({ stoneMaps }) {
  const ref = useRef();
  const count = 24;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    for (let i = 0; i < count; i++) {
      const z = 12 - i * 1.4;
      const x = Math.sin(i * 0.42) * 0.7;
      const sc = 0.48 + (i % 3) * 0.06;
      dummy.position.set(x, 0.03, z);
      dummy.scale.set(sc, 0.06, sc);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(i % 2 === 0 ? '#85b2ff' : '#ffb0cc');
      ref.current.setColorAt(i, colorObj);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [dummy, colorObj]);

  return (
    <instancedMesh ref={ref} args={[null, null, count]} receiveShadow>
      <cylinderGeometry args={[1, 1.08, 1, 14]} />
      <meshStandardMaterial
        map={stoneMaps.map}
        normalMap={stoneMaps.normalMap}
        emissive="#6489d4"
        emissiveIntensity={0.55}
        roughness={0.42}
      />
    </instancedMesh>
  );
}

export function Scene1Welcome() {
  const groupRef = useRef();
  const barkMaps = useMemo(() => getBarkTextures('forest', 2, 3), []);
  const stoneMaps = useMemo(() => getMarbleTextures('obsidian', 4), []);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.visible = journeyRuntime.progress < 0.25;
    }
  });

  const trees = useMemo(
    () => [
      { pos: [-5.8, 0, 8], scale: 1.15, rotY: 0.4, phase: 0.2 },
      { pos: [6.2, 0, 7], scale: 1.25, rotY: 1.2, phase: 1.1 },
      { pos: [-7.4, 0, 2], scale: 1.35, rotY: 2.1, phase: 2.0 },
      { pos: [7.6, 0, 1], scale: 1.18, rotY: 0.8, phase: 2.9 },
      { pos: [-5.2, 0, -4], scale: 1.1, rotY: 1.7, phase: 0.7 },
      { pos: [5.5, 0, -5], scale: 1.3, rotY: 2.8, phase: 1.8 },
      { pos: [-8.5, 0, -10], scale: 1.45, rotY: 0.2, phase: 2.4 },
      { pos: [8.4, 0, -11], scale: 1.4, rotY: 1.9, phase: 0.5 },
      { pos: [-5.4, 0, -16], scale: 1.2, rotY: 2.5, phase: 1.4 },
      { pos: [5.6, 0, -17], scale: 1.22, rotY: 0.6, phase: 2.2 },
    ],
    []
  );

  const butterflies = useMemo(
    () => [
      { center: [-1.8, 1.3, 4], phase: 0.2, color: '#ff94c8' },
      { center: [2.1, 1.5, 2], phase: 1.4, color: '#9ed2ff' },
      { center: [-2.4, 1.2, -4], phase: 2.8, color: '#ffd98a' },
      { center: [1.9, 1.6, -8], phase: 4.1, color: '#e2a3ff' },
      { center: [-1.6, 1.4, -13], phase: 5.2, color: '#ff94c8' },
    ],
    []
  );

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} receiveShadow>
        <planeGeometry args={[72, 52]} />
        <meshStandardMaterial color="#0b1a1f" normalMap={barkMaps.normalMap} normalScale={[0.25, 0.25]} roughness={0.92} />
      </mesh>

      <pointLight position={[0, 5.5, 4]} color="#88b2ff" intensity={5.4} distance={28} />
      <pointLight position={[0, 3.2, -8]} color="#ff9ec4" intensity={4.0} distance={24} />

      <VolumetricMoonBeam position={[-2.2, 6.8, 2]} rotation={[0.18, 0, -0.32]} radius={3.5} height={16} />
      <VolumetricMoonBeam position={[2.6, 7.2, -4]} rotation={[0.18, 0, -0.28]} radius={3.5} height={16} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -4]} receiveShadow>
        <planeGeometry args={[2.5, 36]} />
        <meshStandardMaterial
          map={stoneMaps.map}
          normalMap={stoneMaps.normalMap}
          emissive="#4e6fb0"
          emissiveIntensity={0.4}
          roughness={0.5}
        />
      </mesh>
      <InstancedSteppingStones stoneMaps={stoneMaps} />
      <InstancedForestFlowers />

      {trees.map((tr, i) => (
        <ForestTree key={i} position={tr.pos} scale={tr.scale} rotY={tr.rotY} barkMaps={barkMaps} phase={tr.phase} />
      ))}
      {butterflies.map((bf, i) => (
        <GlowingButterfly key={i} center={bf.center} phase={bf.phase} color={bf.color} />
      ))}
    </group>
  );
}
