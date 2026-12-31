import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { getArchitecturalGlassTextures, getMarbleTextures } from '../../utils/pbrTextures';

/**
 * Multi-tiered realistic night city skyline with stepped glass curtain-wall skyscrapers,
 * penthouse setbacks, illuminated rooftop crowns, deep street canyon glow, and distant harbor bridge.
 */
export function RealisticCitySkyline() {
  const glassMaps = useMemo(() => getArchitecturalGlassTextures(2, 5), []);
  const podiumRef = useRef();
  const mainTowerRef = useRef();
  const crownTierRef = useRef();
  const spireRef = useRef();
  const beaconRef = useRef();

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const towerCount = 58;

  const towerSpecs = useMemo(() => {
    const arr = [];
    for (let i = 0; i < towerCount; i++) {
      // Arrange towers in curved skyline rings behind Dinner (-152), Proposal (-204), and New Year (-256)
      const angle = ((i / (towerCount - 1)) - 0.5) * Math.PI * 0.92;
      const ring = i % 3;
      const radius = 56 + ring * 26 + ((i * 7) % 11);
      const x = Math.sin(angle) * radius * 1.45;
      const z = -225 - Math.cos(angle) * radius;
      const h = 34 + ((i * 23) % 44) + ring * 8;
      const w = 5.5 + (i % 4) * 2.1;
      const d = 5.5 + (i % 3) * 2.0;
      arr.push({ x, z, h, w, d, hasSpire: i % 3 === 0, baseBottom: -32 });
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    towerSpecs.forEach((b, i) => {
      const podiumH = 12;
      const mainH = b.h * 0.72;
      const crownH = b.h * 0.24;

      // Stepped Podium Base
      dummy.position.set(b.x, b.baseBottom + podiumH * 0.5, b.z);
      dummy.scale.set(b.w * 1.24, podiumH, b.d * 1.24);
      dummy.updateMatrix();
      podiumRef.current.setMatrixAt(i, dummy.matrix);

      // Main Glass Curtain-Wall Shaft
      const mainY = b.baseBottom + podiumH + mainH * 0.5;
      dummy.position.set(b.x, mainY, b.z);
      dummy.scale.set(b.w, mainH, b.d);
      dummy.updateMatrix();
      mainTowerRef.current.setMatrixAt(i, dummy.matrix);

      // Setback Penthouse Crown
      const crownY = b.baseBottom + podiumH + mainH + crownH * 0.5;
      dummy.position.set(b.x, crownY, b.z);
      dummy.scale.set(b.w * 0.7, crownH, b.d * 0.7);
      dummy.updateMatrix();
      crownTierRef.current.setMatrixAt(i, dummy.matrix);

      // Architectural Roof Spire / Antenna
      const roofY = b.baseBottom + podiumH + mainH + crownH;
      if (b.hasSpire) {
        dummy.position.set(b.x, roofY + 3.2, b.z);
        dummy.scale.set(0.22, 6.4, 0.22);
      } else {
        dummy.position.set(b.x, roofY, b.z);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      spireRef.current.setMatrixAt(i, dummy.matrix);

      // Aviation Warning / Crown Beacon
      dummy.position.set(b.x, b.hasSpire ? roofY + 6.5 : roofY + 0.3, b.z);
      dummy.scale.setScalar(b.hasSpire || i % 2 === 0 ? 0.28 : 0.0001);
      dummy.updateMatrix();
      beaconRef.current.setMatrixAt(i, dummy.matrix);
    });

    podiumRef.current.instanceMatrix.needsUpdate = true;
    mainTowerRef.current.instanceMatrix.needsUpdate = true;
    crownTierRef.current.instanceMatrix.needsUpdate = true;
    spireRef.current.instanceMatrix.needsUpdate = true;
    beaconRef.current.instanceMatrix.needsUpdate = true;
  }, [towerSpecs, dummy]);

  // Iconic Illuminated Hero Skyscrapers flanking the Rooftop & Dinner Horizon
  const heroBuildings = useMemo(
    () => [
      { pos: [-22, -6, -182], w: 9, h: 48, d: 9 },
      { pos: [23, -4, -186], w: 10, h: 54, d: 9 },
      { pos: [-24, -4, -228], w: 9.5, h: 52, d: 9.5 },
      { pos: [24, -5, -230], w: 10, h: 50, d: 9.5 },
    ],
    []
  );

  return (
    <group>
      {/* Stepped Podiums */}
      <instancedMesh ref={podiumRef} args={[null, null, towerCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#11192b" roughness={0.55} metalness={0.35} />
      </instancedMesh>

      {/* Main Glass Curtain-Wall Towers */}
      <instancedMesh ref={mainTowerRef} args={[null, null, towerCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={glassMaps.map}
          emissive="#ffd499"
          emissiveMap={glassMaps.emissiveMap}
          emissiveIntensity={0.95}
          roughnessMap={glassMaps.roughnessMap}
          roughness={0.22}
          metalness={0.62}
        />
      </instancedMesh>

      {/* Architectural Setback Crowns */}
      <instancedMesh ref={crownTierRef} args={[null, null, towerCount]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={glassMaps.map}
          emissive="#ffe2b8"
          emissiveMap={glassMaps.emissiveMap}
          emissiveIntensity={1.1}
          roughness={0.2}
          metalness={0.68}
        />
      </instancedMesh>

      {/* Spires */}
      <instancedMesh ref={spireRef} args={[null, null, towerCount]}>
        <cylinderGeometry args={[0.25, 1, 1, 6]} />
        <meshStandardMaterial color="#6e809e" metalness={0.85} roughness={0.25} />
      </instancedMesh>

      {/* Roof Beacons */}
      <instancedMesh ref={beaconRef} args={[null, null, towerCount]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#ff93b0" toneMapped={false} />
      </instancedMesh>

      {/* Foreground Detailed Hero Skyscrapers with Parapets & Warm Uplight */}
      {heroBuildings.map((hb, i) => (
        <group key={i} position={hb.pos}>
          <mesh>
            <boxGeometry args={[hb.w, hb.h, hb.d]} />
            <meshStandardMaterial
              map={glassMaps.map}
              emissive="#ffd69c"
              emissiveMap={glassMaps.emissiveMap}
              emissiveIntensity={1.08}
              roughness={0.2}
              metalness={0.65}
            />
          </mesh>
          {/* Stepped Upper Crown */}
          <mesh position={[0, hb.h * 0.5 + 4, 0]}>
            <boxGeometry args={[hb.w * 0.72, 8, hb.d * 0.72]} />
            <meshStandardMaterial
              map={glassMaps.map}
              emissive="#ffe4ba"
              emissiveMap={glassMaps.emissiveMap}
              emissiveIntensity={1.18}
              roughness={0.18}
              metalness={0.7}
            />
          </mesh>
          {/* Glowing Roof Parapet Trim */}
          <mesh position={[0, hb.h * 0.5 + 8.15, 0]}>
            <boxGeometry args={[hb.w * 0.74, 0.35, hb.d * 0.74]} />
            <meshStandardMaterial color="#ffd99e" emissive="#ffb866" emissiveIntensity={1.4} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* City Street Canyon Warm Ambient Glow Plane Below Skyline */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -24, -215]}>
        <planeGeometry args={[280, 220]} />
        <meshBasicMaterial color="#1a1228" transparent opacity={0.92} />
      </mesh>
    </group>
  );
}

/**
 * Detailed Architectural Rooftop Building Structure supporting Dinner, Proposal & Celebration Terraces.
 */
export function RooftopBuildingShell({ position, width = 14, depth = 16 }) {
  const stoneMaps = useMemo(() => getMarbleTextures('obsidian', 3), []);

  return (
    <group position={position}>
      {/* Upper Building Slab & Architectural Cornice */}
      <mesh position={[0, -4.5, 0]} receiveShadow>
        <boxGeometry args={[width + 0.8, 9, depth + 0.8]} />
        <meshStandardMaterial map={stoneMaps.map} normalMap={stoneMaps.normalMap} roughness={0.62} metalness={0.22} />
      </mesh>
      {/* Architectural Perimeter Parapet Wall, Stone Columns, Sconces & Tempered Glass Balustrade */}
      {[-width * 0.5 + 0.2, width * 0.5 - 0.2].map((x, i) => (
        <group key={i} position={[x, 0.45, 0]}>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[0.28, 0.4, depth]} />
            <meshStandardMaterial map={stoneMaps.map} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[0.05, 0.75, depth - 0.6]} />
            <meshStandardMaterial color="#a8c4ff" transparent opacity={0.22} roughness={0.08} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <boxGeometry args={[0.09, 0.05, depth - 0.4]} />
            <meshStandardMaterial color="#d8b872" metalness={0.88} roughness={0.2} />
          </mesh>
          {/* Corner & Mid Architectural Pillars + Warm Wall Sconces */}
          {[-depth * 0.44, 0, depth * 0.44].map((pz, k) => (
            <group key={k} position={[0, 0.4, pz]}>
              <mesh>
                <boxGeometry args={[0.36, 1.55, 0.36]} />
                <meshStandardMaterial map={stoneMaps.map} roughness={0.52} />
              </mesh>
              <mesh position={[0, 0.85, 0]}>
                <sphereGeometry args={[0.11, 10, 10]} />
                <meshStandardMaterial color="#ffe4b5" emissive="#ffbb66" emissiveIntensity={1.6} toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
