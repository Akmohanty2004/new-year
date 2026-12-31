import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getMarbleTextures } from '../../../utils/pbrTextures';
import { VolumetricMoonBeam } from '../RealisticShaders';
import { ForestFloorDetails, NaturalBranchingTrees, UndulatingTerrain, WindGrassField } from '../RealNature';

function createButterflyWingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.025, 0.05, 0.078, 0.058, 0.072, 0.014);
  s.bezierCurveTo(0.068, -0.005, 0.036, -0.008, 0.026, -0.012);
  s.bezierCurveTo(0.055, -0.02, 0.052, -0.058, 0.018, -0.054);
  s.bezierCurveTo(0.006, -0.048, 0.002, -0.024, 0, 0);
  return new THREE.ShapeGeometry(s, 8);
}

function createCuppedBlossomGeometry() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const petal = new THREE.SphereGeometry(0.055, 8, 6);
    petal.scale(0.75, 0.25, 1.35);
    petal.rotateX(0.32);
    petal.translate(0, 0, 0.055);
    petal.rotateY(ang);
    parts.push(petal);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function GlowingButterfly({ center, phase, color = '#ff9ed2' }) {
  const groupRef = useRef();
  const leftWingRef = useRef();
  const rightWingRef = useRef();
  const wingGeo = useMemo(() => createButterflyWingGeometry(), []);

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
      <mesh rotation={[Math.PI * 0.4, 0, 0]}>
        <capsuleGeometry args={[0.008, 0.045, 4, 6]} />
        <meshStandardMaterial color="#18121c" roughness={0.6} />
      </mesh>
      <mesh ref={leftWingRef} geometry={wingGeo} scale={[-1, 1, 1]} rotation={[0.45, 0, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.15} side={THREE.DoubleSide} transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <mesh ref={rightWingRef} geometry={wingGeo} rotation={[0.45, 0, 0]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.15} side={THREE.DoubleSide} transparent opacity={0.9} toneMapped={false} />
      </mesh>
    </group>
  );
}

function InstancedForestFlowers({ count = 44 }) {
  const stemRef = useRef();
  const blossomRef = useRef();
  const coreRef = useRef();
  const blossomGeo = useMemo(() => createCuppedBlossomGeometry(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const flowers = useMemo(() => {
    const palette = ['#ff85b3', '#9ed2ff', '#ffd699', '#dda6ff'];
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 11 - i * 0.72;
      const x = side * (1.55 + (i % 4) * 0.65);
      return { x, z, color: palette[i % palette.length], scale: 0.9 + (i % 3) * 0.18, rotY: i * 1.1 };
    });
  }, [count]);

  useLayoutEffect(() => {
    flowers.forEach((f, i) => {
      dummy.position.set(f.x, 0.16 * f.scale, f.z);
      dummy.rotation.set(0, f.rotY, 0);
      dummy.scale.setScalar(f.scale);
      dummy.updateMatrix();
      stemRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(f.x, 0.34 * f.scale, f.z);
      dummy.scale.setScalar(f.scale * 1.05);
      dummy.updateMatrix();
      blossomRef.current.setMatrixAt(i, dummy.matrix);
      coreRef.current.setMatrixAt(i, dummy.matrix);

      colorObj.set(f.color);
      blossomRef.current.setColorAt(i, colorObj);
    });
    stemRef.current.instanceMatrix.needsUpdate = true;
    blossomRef.current.instanceMatrix.needsUpdate = true;
    coreRef.current.instanceMatrix.needsUpdate = true;
    if (blossomRef.current.instanceColor) blossomRef.current.instanceColor.needsUpdate = true;
  }, [flowers, dummy, colorObj]);

  return (
    <group>
      <instancedMesh ref={stemRef} args={[null, null, count]}>
        <cylinderGeometry args={[0.012, 0.016, 0.32, 6]} />
        <meshStandardMaterial color="#1a4a35" roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={blossomRef} args={[blossomGeo, null, count]}>
        <meshStandardMaterial emissive="#8f365c" emissiveIntensity={0.45} roughness={0.38} />
      </instancedMesh>
      <instancedMesh ref={coreRef} args={[null, null, count]}>
        <sphereGeometry args={[0.025, 6, 6]} />
        <meshBasicMaterial color="#ffe599" toneMapped={false} />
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
    <instancedMesh ref={ref} args={[null, null, count]}>
      <cylinderGeometry args={[1, 1.08, 1, 14]} />
      <meshStandardMaterial map={stoneMaps.map} normalMap={stoneMaps.normalMap} emissive="#6489d4" emissiveIntensity={0.35} roughness={0.55} />
    </instancedMesh>
  );
}

export function Scene1Welcome({ liteMode }) {
  const stoneMaps = useMemo(() => getMarbleTextures('obsidian', 4), []);

  const treeSpecs = useMemo(
    () => [
      { x: -5.4, z: 8.5, scale: 1.1 },
      { x: 5.8, z: 7.2, scale: 1.2 },
      { x: -7.2, z: 2.5, scale: 1.32 },
      { x: 7.5, z: 1.0, scale: 1.15 },
      { x: -5.0, z: -4.2, scale: 1.08 },
      { x: 5.4, z: -5.5, scale: 1.28 },
      { x: -8.6, z: -10.5, scale: 1.42 },
      { x: 8.2, z: -11.5, scale: 1.36 },
      { x: -5.2, z: -16.2, scale: 1.18 },
      { x: 5.5, z: -17.0, scale: 1.22 },
      { x: -11.5, z: 4.0, scale: 1.45 },
      { x: 11.4, z: -2.0, scale: 1.48 },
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
    <group>
      <UndulatingTerrain zCenter={-4} width={76} length={52} />
      <WindGrassField zMin={-22} zMax={16} count={liteMode ? 450 : 750} />
      <ForestFloorDetails zMin={-22} zMax={15} />
      <NaturalBranchingTrees specs={treeSpecs} tint="forest" isSakura={false} />

      <pointLight position={[0, 5.8, 4]} color="#9ec2ff" intensity={5.4} distance={30} />
      <pointLight position={[0, 3.4, -8]} color="#ff9ec4" intensity={3.8} distance={24} />

      <VolumetricMoonBeam position={[-2.2, 6.8, 2]} rotation={[0.18, 0, -0.32]} radius={3.5} height={16} />
      <VolumetricMoonBeam position={[2.6, 7.2, -4]} rotation={[0.18, 0, -0.28]} radius={3.5} height={16} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -4]}>
        <planeGeometry args={[2.5, 36]} />
        <meshStandardMaterial map={stoneMaps.map} normalMap={stoneMaps.normalMap} emissive="#47669c" emissiveIntensity={0.24} roughness={0.58} />
      </mesh>
      {[-1.32, 1.32].map((cx, i) => (
        <mesh key={`curb-${i}`} position={[cx, 0.04, -4]}>
          <boxGeometry args={[0.14, 0.08, 36]} />
          <meshStandardMaterial map={stoneMaps.map} normalMap={stoneMaps.normalMap} roughness={0.75} />
        </mesh>
      ))}
      <InstancedSteppingStones stoneMaps={stoneMaps} />
      <InstancedForestFlowers />

      {butterflies.map((bf, i) => (
        <GlowingButterfly key={i} center={bf.center} phase={bf.phase} color={bf.color} />
      ))}
    </group>
  );
}
