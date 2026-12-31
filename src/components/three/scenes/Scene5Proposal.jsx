import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { journeyRuntime } from '../../../state/journeyStore';
import { RealisticCandleFlame } from '../RealisticShaders';
import { getFabricTextures, getMarbleTextures } from '../../../utils/pbrTextures';
import { RooftopBuildingShell } from '../RealArchitecture';

function createArchRoseGeometry() {
  const parts = [];
  const center = new THREE.SphereGeometry(0.48, 8, 6);
  parts.push(center);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const p = new THREE.SphereGeometry(0.55, 7, 5);
    p.scale(0.85, 1.05, 0.35);
    p.translate(0, 0, 0.42);
    p.rotateY(ang);
    parts.push(p);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function ProposalRoseArch({ position }) {
  const roseInstancedRef = useRef();
  const leafInstancedRef = useRef();
  const roseGeo = useMemo(() => createArchRoseGeometry(), []);
  const total = 56;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const palette = ['#c9184a', '#ff4d6d', '#e63968'];
    for (let i = 0; i < total; i++) {
      const u = i / (total - 1);
      const angle = u * Math.PI;
      const rx = Math.cos(angle) * 2.55;
      const ry = Math.sin(angle) * 2.85 + 1.05;
      const x = i < 7 ? -2.55 : i > total - 8 ? 2.55 : rx;
      const y = i < 7 ? (i / 7) * 1.05 : i > total - 8 ? ((total - 1 - i) / 7) * 1.05 : ry;
      const jx = Math.sin(i * 3.7) * 0.12;
      const jz = Math.cos(i * 4.3) * 0.14;
      const sc = 0.14 + (i % 4) * 0.024;
      dummy.position.set(x + jx, y, jz);
      dummy.rotation.set(i * 0.5, i * 0.8, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      roseInstancedRef.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(palette[i % 3]);
      roseInstancedRef.current.setColorAt(i, colorObj);

      dummy.position.set(x + jx * 1.2, y - 0.04, jz - 0.04);
      dummy.rotation.set(0.4, i * 1.1, 0.3);
      dummy.scale.set(0.18, 0.04, 0.28);
      dummy.updateMatrix();
      leafInstancedRef.current.setMatrixAt(i, dummy.matrix);
    }
    roseInstancedRef.current.instanceMatrix.needsUpdate = true;
    leafInstancedRef.current.instanceMatrix.needsUpdate = true;
    if (roseInstancedRef.current.instanceColor) roseInstancedRef.current.instanceColor.needsUpdate = true;
  }, [dummy, colorObj]);

  return (
    <group position={position}>
      {/* Weighted Brass & Stone Arch Base Plinths */}
      {[-2.55, 2.55].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          <mesh position={[0, 0.09, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 0.18, 12]} />
            <meshStandardMaterial color="#d8b467" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.06, 0.07, 1.05, 10]} />
            <meshStandardMaterial color="#1f3b2c" roughness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.05, 0]}>
        <torusGeometry args={[2.55, 0.08, 10, 40, Math.PI]} />
        <meshStandardMaterial color="#1b3626" roughness={0.8} />
      </mesh>
      <instancedMesh ref={leafInstancedRef} args={[null, null, total]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial color="#1f4d32" roughness={0.68} />
      </instancedMesh>
      <instancedMesh ref={roseInstancedRef} args={[roseGeo, null, total]}>
        <meshStandardMaterial emissive="#5c0a22" emissiveIntensity={0.28} roughness={0.42} />
      </instancedMesh>
    </group>
  );
}

function FairyLightsCanopy({ count = 1200, centerZ = -204.5 }) {
  const pointsRef = useRef();

  // Physical timber-and-steel rooftop pergola posts + catenary support cables
  const cableGeometries = useMemo(() => {
    const arr = [];
    for (let stringIdx = 0; stringIdx < 10; stringIdx++) {
      const z = centerZ - 6 + stringIdx * 1.35;
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const x = -6.5 + t * 13;
        const sag = -Math.sin(t * Math.PI) * 1.15;
        pts.push(new THREE.Vector3(x, 4.6 + sag, z));
      }
      arr.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.012, 5, false));
    }
    return arr;
  }, [centerZ]);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const warmGold = new THREE.Color('#ffd996');
    const softRose = new THREE.Color('#ffb8cc');

    for (let i = 0; i < count; i++) {
      if (i < count * 0.45) {
        const stringIdx = i % 10;
        const t = ((i / 10) % (count * 0.045)) / (count * 0.045);
        const x = -6.5 + t * 13;
        const sag = -Math.sin(t * Math.PI) * 1.15;
        const z = centerZ - 6 + stringIdx * 1.35;
        pos[i * 3] = x;
        pos[i * 3 + 1] = 4.6 + sag + (Math.random() - 0.5) * 0.12;
        pos[i * 3 + 2] = z;
      } else {
        const row = (i % 40) / 40;
        pos[i * 3] = (row - 0.5) * 14 + (Math.random() - 0.5) * 0.4;
        pos[i * 3 + 1] = 0.5 + Math.random() * 5.2;
        pos[i * 3 + 2] = centerZ - 4.2 + (Math.random() - 0.5) * 1.8;
      }
      const c = i % 5 === 0 ? softRose : warmGold;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [count, centerZ]);

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uBoost: { value: 1 } },
        vertexShader: `
          varying vec3 vColor;
          varying float vPhase;
          void main() {
            vColor = color;
            vPhase = position.x * 1.7 + position.y * 2.3 + position.z * 0.9;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = 19.0 / max(1.0, -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uBoost;
          varying vec3 vColor;
          varying float vPhase;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float glow = pow(1.0 - d * 2.0, 2.0);
            float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + vPhase);
            gl_FragColor = vec4(vColor * 1.5 * uBoost, glow * twinkle);
          }
        `,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useFrame(({ clock }) => {
    shaderMat.uniforms.uTime.value = clock.getElapsedTime();
    shaderMat.uniforms.uBoost.value = journeyRuntime.proposalAccepted ? 1.5 : 1.0;
  });

  return (
    <group>
      {/* Physical Pergola Posts & Catenary String Cables */}
      {[-6.5, 6.5].map((px, i) =>
        [-210.5, -204.5, -198.5].map((pz, j) => (
          <mesh key={`post-${i}-${j}`} position={[px, 2.4, pz]}>
            <cylinderGeometry args={[0.07, 0.09, 4.6, 8]} />
            <meshStandardMaterial color="#1e1a24" metalness={0.5} roughness={0.45} />
          </mesh>
        ))
      )}
      {[-6.5, 6.5].map((px, i) => (
        <mesh key={`beam-${i}`} position={[px, 4.62, centerZ]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 12.6, 8]} />
          <meshStandardMaterial color="#1e1a24" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}
      {cableGeometries.map((geo, k) => (
        <mesh key={`cable-${k}`} geometry={geo}>
          <meshStandardMaterial color="#16141a" roughness={0.7} />
        </mesh>
      ))}
      <points ref={pointsRef} material={shaderMat}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
        </bufferGeometry>
      </points>
    </group>
  );
}

function ProposalHeartExplosion() {
  const meshRef = useRef();
  const count = 80;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const theta = (i / count) * Math.PI * 2 * 5;
        const speed = 1.4 + (i % 5) * 0.65;
        return {
          vx: Math.cos(theta) * speed,
          vy: 1.5 + (i % 7) * 0.55,
          vz: Math.sin(theta) * speed,
          rotSpeed: 1 + (i % 3),
        };
      }),
    []
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    if (!journeyRuntime.proposalAccepted) {
      meshRef.current.visible = false;
      return;
    }
    meshRef.current.visible = true;
    const elapsed = clock.getElapsedTime() - journeyRuntime.proposalCelebrationTime;
    const cycle = elapsed % 5.5;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const life = Math.max(0, cycle - (i % 10) * 0.06);
      dummy.position.set(s.vx * life * 0.75, 0.9 + s.vy * life - 0.35 * life * life, -205 + s.vz * life * 0.75);
      const fade = Math.max(0, 1 - life / 4.2);
      dummy.rotation.set(life * s.rotSpeed, life * 1.4, 0);
      dummy.scale.setScalar(0.11 * fade);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#ff5c8a" emissive="#ff3377" emissiveIntensity={2.0} toneMapped={false} />
    </instancedMesh>
  );
}

export function Scene5Proposal({ liteMode }) {
  const marbleMaps = useMemo(() => getMarbleTextures('obsidian', 3), []);
  const velvetMaps = useMemo(() => getFabricTextures('#6e1129', null, 2, 6), []);

  const candleRing = useMemo(() => {
    const arr = [];
    const total = 18;
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * Math.PI * 2;
      if (Math.cos(ang) < -0.82 && Math.abs(Math.sin(ang)) < 0.4) continue;
      arr.push({
        x: Math.cos(ang) * 2.55,
        z: -204.5 + Math.sin(ang) * 2.55,
        h: 0.18 + (i % 3) * 0.1,
        phase: i * 0.5,
      });
    }
    return arr;
  }, []);

  return (
    <group>
      <RooftopBuildingShell position={[0, 0.1, -204.5]} width={15.2} depth={16.2} />

      <mesh position={[0, 0.08, -184]} receiveShadow>
        <boxGeometry args={[4.2, 0.16, 16]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.48} />
      </mesh>

      <mesh position={[0, 0.11, -204.5]} receiveShadow>
        <boxGeometry args={[15, 0.22, 16]} />
        <meshStandardMaterial map={marbleMaps.map} normalMap={marbleMaps.normalMap} roughness={0.45} metalness={0.14} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.6, 0.23, -203.2]} rotation-z={0.28}>
        <planeGeometry args={[1.45, 7.5]} />
        <meshPhysicalMaterial map={velvetMaps.map} normalMap={velvetMaps.normalMap} roughness={0.84} sheen={0.8} />
      </mesh>

      <ProposalRoseArch position={[0.1, 0.22, -206.8]} />

      {candleRing.map((c, i) => (
        <group key={i} position={[c.x, 0.22, c.z]}>
          <mesh position={[0, c.h * 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.052, c.h, 8]} />
            <meshStandardMaterial color="#fff6e9" roughness={0.38} />
          </mesh>
          <RealisticCandleFlame position={[0, c.h, 0]} scale={0.95} phase={c.phase} />
        </group>
      ))}

      <pointLight position={[-1.2, 2.8, -202.2]} color="#ffd5b8" intensity={5.4} distance={16} />
      <pointLight position={[0, 2.4, -206.4]} color="#ff7ca3" intensity={4.0} distance={14} />

      <FairyLightsCanopy count={liteMode ? 550 : 1200} centerZ={-204.5} />
      <ProposalHeartExplosion />
    </group>
  );
}
