import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RealisticCandleFlame } from '../RealisticShaders';
import { getFabricTextures, getMarbleTextures } from '../../../utils/pbrTextures';
import { RooftopBuildingShell } from '../RealArchitecture';
import { journeyRuntime } from '../../../state/journeyStore';

function AnimatedCandle({ position, height = 0.24, scale = 1, phase = 0 }) {
  return (
    <group position={position} scale={scale}>
      {/* Brass Saucer Holder */}
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.068, 0.055, 0.024, 14]} />
        <meshStandardMaterial color="#d8b467" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, height * 0.5 + 0.018, 0]}>
        <cylinderGeometry args={[0.036, 0.04, height, 10]} />
        <meshStandardMaterial color="#fff8ee" roughness={0.35} />
      </mesh>
      {/* Clear Glass Hurricane Votive */}
      <mesh position={[0, height * 0.5 + 0.06, 0]}>
        <cylinderGeometry args={[0.058, 0.055, height + 0.12, 14, 1, true]} />
        <meshStandardMaterial color="#fff7eb" transparent opacity={0.2} roughness={0.08} metalness={0.2} side={THREE.DoubleSide} />
      </mesh>
      <RealisticCandleFlame position={[0, height + 0.02, 0]} scale={1.0} phase={phase} />
    </group>
  );
}

function RedRose({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {/* Green Calyx & Leaves */}
      <mesh position={[0, -0.025, 0]}>
        <coneGeometry args={[0.04, 0.04, 6]} />
        <meshStandardMaterial color="#1f4d31" roughness={0.7} />
      </mesh>
      {/* Spiral Overlapping Rose Petals */}
      <mesh position={[0, 0.015, 0]}>
        <sphereGeometry args={[0.032, 10, 10]} />
        <meshStandardMaterial color="#9e0e32" roughness={0.42} />
      </mesh>
      {[0, 1, 2, 3, 4].map((idx) => {
        const ang = (idx / 5) * Math.PI * 2;
        return (
          <mesh
            key={idx}
            position={[Math.cos(ang) * 0.024, 0.012, Math.sin(ang) * 0.024]}
            rotation={[0.42, -ang, 0]}
            scale={[0.9, 1.15, 0.35]}
          >
            <sphereGeometry args={[0.032, 8, 8]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#c9184a' : '#e62e5c'} roughness={0.38} />
          </mesh>
        );
      })}
    </group>
  );
}

function ElegantChair({ position, rotationY, velvetMaps }) {
  const backrestGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.21, 0);
    s.lineTo(-0.21, 0.44);
    s.absarc(0, 0.44, 0.21, Math.PI, 0, true);
    s.lineTo(0.21, 0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Rounded Velvet Cushion */}
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.08, 20]} />
        <meshStandardMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.76} />
      </mesh>
      {/* Arched Beveled Velvet Backrest */}
      <mesh geometry={backrestGeo} position={[0, 0.84, -0.21]}>
        <meshStandardMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.76} />
      </mesh>
      {[
        [-0.17, 0.24, -0.17],
        [0.17, 0.24, -0.17],
        [-0.17, 0.24, 0.17],
        [0.17, 0.24, 0.17],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.02, 0.012, 0.48, 8]} />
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

export function Scene4Dinner() {
  const marbleMaps = useMemo(() => getMarbleTextures('obsidian', 3), []);
  const silkMaps = useMemo(() => getFabricTextures('#f6ede3', null, 4, 4), []);
  const velvetMaps = useMemo(() => getFabricTextures('#461427', null, 3, 3), []);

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
    <group>
      <RooftopBuildingShell position={[0, 0, -152]} width={12.6} depth={15.2} />

      <mesh position={[0, 0.07, -152]} receiveShadow>
        <boxGeometry args={[12.5, 0.14, 15]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.42} metalness={0.16} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -135]} receiveShadow>
        <planeGeometry args={[3.4, 24]} />
        <meshStandardMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.82} />
      </mesh>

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
              <meshStandardMaterial color="#ffffff" roughness={0.14} metalness={0.05} />
            </mesh>
            <mesh position={[0, 0.008, 0]}>
              <torusGeometry args={[0.135, 0.005, 6, 18]} />
              <meshStandardMaterial color="#e0bd6d" metalness={0.92} roughness={0.16} />
            </mesh>
            {/* Folded Linen Napkin + Silver Cutlery */}
            <mesh position={[0, 0.018, 0]} rotation={[0, 0.25, 0]}>
              <boxGeometry args={[0.075, 0.012, 0.11]} />
              <meshStandardMaterial color="#8c1836" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.006, 0.17]}>
              <boxGeometry args={[0.012, 0.004, 0.13]} />
              <meshStandardMaterial color="#dfe6f0" metalness={0.94} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0.006, -0.17]}>
              <boxGeometry args={[0.014, 0.004, 0.13]} />
              <meshStandardMaterial color="#dfe6f0" metalness={0.94} roughness={0.14} />
            </mesh>
            <group position={[k === 0 ? 0.1 : -0.1, 0, 0.16]}>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.006, 0.032, 0.1, 8]} />
                <meshPhysicalMaterial color="#eef5ff" transparent opacity={0.48} roughness={0.05} clearcoat={1} />
              </mesh>
              <mesh position={[0, 0.13, 0]}>
                <cylinderGeometry args={[0.04, 0.024, 0.09, 12]} />
                <meshPhysicalMaterial color="#ffe8ed" transparent opacity={0.42} roughness={0.05} clearcoat={1} />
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
