import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { RealisticCandleFlame } from '../RealisticShaders';
import { getBarkTextures, getMarbleTextures } from '../../../utils/pbrTextures';
import { journeyRuntime } from '../../../state/journeyStore';

function FloatingCandle({ position, phase }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.4 + phase) * 0.035;
      groupRef.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.04;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.19, 0.14, 0.04, 12]} />
        <meshPhysicalMaterial color="#f5b8d0" roughness={0.45} sheen={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 10]} />
        <meshStandardMaterial color="#fff7eb" roughness={0.4} />
      </mesh>
      <RealisticCandleFlame position={[0, 0.13, 0]} scale={1.05} phase={phase} />
    </group>
  );
}

function WishingSkyLanterns({ count = 24, zCenter = -98, spreadZ = 34 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i % 2 === 0 ? -1 : 1) * (3 + (i % 6) * 2.4)) + Math.sin(i * 3) * 1.5,
        z: zCenter + ((i / count) - 0.5) * spreadZ,
        speed: 0.45 + (i % 5) * 0.12,
        phase: i * 1.37,
        scale: 0.22 + (i % 3) * 0.06,
      })),
    [count, zCenter, spreadZ]
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const y = 1.4 + ((t * s.speed + s.phase) % 16);
      dummy.position.set(s.x + Math.sin(t * 0.5 + s.phase) * 0.8, y, s.z);
      dummy.rotation.set(0, t * 0.3 + s.phase, Math.sin(t * 0.7 + s.phase) * 0.06);
      dummy.scale.set(s.scale, s.scale * 1.35, s.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <cylinderGeometry args={[0.9, 0.65, 1.3, 10]} />
      <meshStandardMaterial color="#ffe4a8" emissive="#ff9c42" emissiveIntensity={1.6} toneMapped={false} />
    </instancedMesh>
  );
}

function GlowingBridge({ woodMaps }) {
  const steps = useMemo(() => {
    const arr = [];
    const total = 32;
    const zStart = -81;
    const zEnd = -113;
    for (let i = 0; i <= total; i++) {
      const u = i / total;
      const z = zStart + (zEnd - zStart) * u;
      const y = Math.sin(u * Math.PI) * 2.15;
      const slope = Math.cos(u * Math.PI) * 0.21;
      arr.push({ z, y, slope, u, idx: i });
    }
    return arr;
  }, []);

  const railGeometries = useMemo(() => {
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= 32; i++) {
      const u = i / 32;
      const z = -81 + (-113 - -81) * u;
      const y = Math.sin(u * Math.PI) * 2.15 + 0.92;
      leftPts.push(new THREE.Vector3(-1.28, y, z));
      rightPts.push(new THREE.Vector3(1.28, y, z));
    }
    return [
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 48, 0.036, 8, false),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 48, 0.036, 8, false),
    ];
  }, []);

  return (
    <group>
      {steps.map((s) => (
        <group key={s.idx} position={[0, s.y, s.z]} rotation={[s.slope, 0, 0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[2.7, 0.12, 0.98]} />
            <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.62} />
          </mesh>
        </group>
      ))}

      {railGeometries.map((geo, k) => (
        <mesh key={k} geometry={geo}>
          <meshStandardMaterial color="#ffe4b5" emissive="#ffba6b" emissiveIntensity={1.55} toneMapped={false} />
        </mesh>
      ))}

      {steps
        .filter((_, idx) => idx % 4 === 0)
        .map((s) => (
          <group key={`post-${s.idx}`} position={[0, s.y, s.z]}>
            {[-1.28, 1.28].map((xSide, k) => (
              <group key={k} position={[xSide, 0.5, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.045, 0.055, 1.0, 8]} />
                  <meshStandardMaterial color="#2a1d1a" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.54, 0]}>
                  <sphereGeometry args={[0.085, 10, 10]} />
                  <meshStandardMaterial color="#fff0d4" emissive="#ffbb66" emissiveIntensity={2.0} toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

      <pointLight position={[0, 3.8, -97]} color="#ffc78a" intensity={7} distance={26} />
    </group>
  );
}

export function Scene3Lake({ liteMode }) {
  const groupRef = useRef();
  const woodMaps = useMemo(() => getBarkTextures('forest', 1, 1), []);
  const shoreMaps = useMemo(() => getMarbleTextures('obsidian', 4), []);

  const waterNormalTex = useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const u = (x / size) * Math.PI * 2;
        const v = (y / size) * Math.PI * 2;
        const nx = Math.sin(u * 6 + Math.cos(v * 4)) * 0.6 + Math.cos(u * 11 - v * 7) * 0.4;
        const ny = Math.cos(v * 5 + Math.sin(u * 5)) * 0.6 + Math.sin(v * 13 + u * 8) * 0.4;
        img.data[idx] = Math.floor((nx * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
        img.data[idx + 2] = 255;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }, []);

  useFrame((_, delta) => {
    waterNormalTex.offset.x += delta * 0.015;
    waterNormalTex.offset.y += delta * 0.01;
    if (groupRef.current) {
      const p = journeyRuntime.progress;
      groupRef.current.visible = p >= 0.22 && p <= 0.62;
    }
  });

  const floatingCandles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.6 + ((i * 7) % 12));
      const z = -78 - ((i * 11) % 36);
      arr.push({ pos: [x, 0.02, z], phase: i * 0.7 });
    }
    return arr;
  }, []);

  return (
    <group ref={groupRef}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -76.5]} receiveShadow>
        <planeGeometry args={[56, 9]} />
        <meshStandardMaterial map={shoreMaps.map} normalMap={shoreMaps.normalMap} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -118.5]} receiveShadow>
        <planeGeometry args={[56, 11]} />
        <meshStandardMaterial map={shoreMaps.map} normalMap={shoreMaps.normalMap} roughness={0.85} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -97]} receiveShadow>
        <planeGeometry args={[124, 44]} />
        {liteMode ? (
          <meshStandardMaterial
            color="#0b1a30"
            metalness={0.85}
            roughness={0.18}
            normalMap={waterNormalTex}
            normalScale={[0.3, 0.3]}
            envMapIntensity={1.6}
          />
        ) : (
          <MeshReflectorMaterial
            blur={[40, 15]}
            resolution={256}
            mixBlur={0.65}
            mixStrength={1.6}
            roughness={0.14}
            depthScale={1.0}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#0a1628"
            metalness={0.86}
            normalMap={waterNormalTex}
            normalScale={[0.24, 0.24]}
            mirror={0.78}
          />
        )}
      </mesh>

      <GlowingBridge woodMaps={woodMaps} />
      <WishingSkyLanterns count={liteMode ? 12 : 22} zCenter={-98} spreadZ={34} />

      {floatingCandles.map((c, i) => (
        <FloatingCandle key={i} position={c.pos} phase={c.phase} />
      ))}
    </group>
  );
}
