import React, { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { createHeartGeometry } from './CharacterSystem';
import { journeyRuntime } from '../../state/journeyStore';

/**
 * Rich Romantic Night Sky Dome + 2,600 Twinkling Stars + Luminous Full Moon
 */
export function StarryNightSky({ liteMode }) {
  const starPointsRef = useRef();
  const moonRef = useRef();
  const skyDomeRef = useRef();
  const count = liteMode ? 1100 : 2600;

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color('#04081a') },
          uMid: { value: new THREE.Color('#111d42') },
          uHorizon: { value: new THREE.Color('#2d193c') },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(vWorldPos.y, 0.0, 1.0);
            vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, h));
            col = mix(col, uTop, smoothstep(0.22, 0.78, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );

  const { positions, colors, sizes } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const sz = new Float32Array(count);

    const c1 = new THREE.Color('#fff4e0');
    const c2 = new THREE.Color('#bfd8ff');
    const c3 = new THREE.Color('#ffd0e0');

    for (let i = 0; i < count; i++) {
      const r = 130 + Math.random() * 100;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.88 + 0.08);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi) + 8;
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 130;

      const pick = Math.random();
      const base = pick < 0.55 ? c1 : pick < 0.85 ? c2 : c3;
      col[i * 3] = base.r;
      col[i * 3 + 1] = base.g;
      col[i * 3 + 2] = base.b;
      sz[i] = 0.8 + Math.random() * 2.1;
    }
    return { positions: pos, colors: col, sizes: sz };
  }, [count]);

  const starMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
          attribute float aSize;
          varying vec3 vColor;
          varying float vPhase;
          void main() {
            vColor = color;
            vPhase = position.x * 0.17 + position.z * 0.23;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (250.0 / max(1.0, -mv.z));
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vColor;
          varying float vPhase;
          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            float dist = length(d);
            if (dist > 0.5) discard;
            float glow = pow(1.0 - dist * 2.0, 2.1);
            float twinkle = 0.6 + 0.4 * sin(uTime * 2.2 + vPhase);
            gl_FragColor = vec4(vColor * 1.45, glow * twinkle);
          }
        `,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useFrame(({ camera, clock }) => {
    starMat.uniforms.uTime.value = clock.getElapsedTime();
    if (starPointsRef.current) starPointsRef.current.position.z = camera.position.z * 0.35;
    if (skyDomeRef.current) skyDomeRef.current.position.z = camera.position.z;
    if (moonRef.current) moonRef.current.position.z = camera.position.z - 145;
  });

  return (
    <group>
      <mesh ref={skyDomeRef} material={skyMat}>
        <sphereGeometry args={[280, 24, 16]} />
      </mesh>

      <points ref={starPointsRef} material={starMat}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
          <bufferAttribute attach="attributes-color" count={count} array={colors} itemSize={3} />
          <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
        </bufferGeometry>
      </points>

      <group ref={moonRef} position={[22, 44, -145]}>
        <mesh>
          <sphereGeometry args={[7.2, 28, 28]} />
          <meshBasicMaterial color="#fff9ed" />
        </mesh>
        <mesh>
          <sphereGeometry args={[12.5, 20, 20]} />
          <meshBasicMaterial color="#cfe0ff" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[23, 20, 20]} />
          <meshBasicMaterial color="#6f94d8" transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

export function Fireflies({ count = 130, zMin = -135, zMax = 18, color = '#ffd97a' }) {
  const meshRef = useRef();
  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 24,
        y: 0.45 + Math.random() * 4.2,
        z: zMin + Math.random() * (zMax - zMin),
        speed: 0.45 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        scale: 0.028 + Math.random() * 0.032,
      });
    }
    return arr;
  }, [count, zMin, zMax]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const active = journeyRuntime.progress < 0.56;
    meshRef.current.visible = active;
    if (!active) return;

    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      dummy.position.set(
        s.x + Math.sin(t * s.speed + s.phase) * 0.85,
        s.y + Math.sin(t * (s.speed * 1.3) + s.phase * 2) * 0.42,
        s.z + Math.cos(t * s.speed * 0.8 + s.phase) * 0.85
      );
      const blink = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.8 + s.phase * 3), 2);
      dummy.scale.setScalar(s.scale * blink);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
}

export function FallingPetals({ count = 180 }) {
  const meshRef = useRef();
  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 22,
        y: Math.random() * 13,
        zOffset: (Math.random() - 0.5) * 30,
        fallSpeed: 0.65 + Math.random() * 0.7,
        swaySpeed: 0.8 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        isSakura: Math.random() > 0.45,
      });
    }
    return arr;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, clock }, delta) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    const p = journeyRuntime.progress;
    const activeFactor = p < 0.12 ? 0.25 : 1.0;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      s.y -= s.fallSpeed * delta;
      if (s.y < 0.05) s.y = 12 + Math.random() * 2;

      const x = camera.position.x + s.x + Math.sin(t * s.swaySpeed + s.phase) * 1.4;
      const z = camera.position.z - 8 + s.zOffset + Math.cos(t * 0.7 + s.phase) * 1.1;

      dummy.position.set(x, s.y, z);
      dummy.rotation.set(t * 1.4 + s.phase, t * 0.9 + s.phase, Math.sin(t + s.phase));
      const sc = (i < count * activeFactor ? 1 : 0.001) * (p > 0.68 ? 1.15 : 0.95);
      dummy.scale.set(0.08 * sc, 0.014 * sc, 0.11 * sc);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      color.set(p > 0.5 ? (s.isSakura ? '#e6426c' : '#ff7b9c') : s.isSakura ? '#ffc7dc' : '#f88dad');
      meshRef.current.setColorAt(i, color);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshStandardMaterial roughness={0.65} emissive="#7d1f3a" emissiveIntensity={0.32} />
    </instancedMesh>
  );
}

export function FloatingHearts({ count = 34 }) {
  const meshRef = useRef();
  const heartGeo = useMemo(() => createHeartGeometry(0.45), []);
  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 18,
        y: 0.6 + Math.random() * 5.2,
        zOffset: (Math.random() - 0.5) * 26,
        speed: 0.35 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        scale: 0.34 + Math.random() * 0.38,
      });
    }
    return arr;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ camera, clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    const boost = journeyRuntime.proposalAccepted ? 1.5 : 1.0;

    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const rise = ((t * s.speed + s.phase) % 6.2) + 0.35;
      dummy.position.set(
        camera.position.x + s.x + Math.sin(t * 0.9 + s.phase) * 0.6,
        rise,
        camera.position.z - 9 + s.zOffset
      );
      dummy.rotation.y = t * 0.85 + s.phase;
      dummy.rotation.z = Math.sin(t * 1.4 + s.phase) * 0.14;
      dummy.scale.setScalar(s.scale * boost * Math.sin(Math.min(1, rise / 6.5) * Math.PI));
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[heartGeo, null, count]}>
      <meshStandardMaterial
        color="#ff5c8d"
        emissive="#ff477e"
        emissiveIntensity={1.35}
        roughness={0.25}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

export function CoupleMemoryFrame({ position = [0, 2, -45], rotation = [0, 0, 0], scale = 1 }) {
  const photoTex = useLoader(THREE.TextureLoader, '/images/couple-photo.jpg');
  const frameRef = useRef();

  useMemo(() => {
    photoTex.colorSpace = THREE.SRGBColorSpace;
  }, [photoTex]);

  useFrame(({ clock }) => {
    if (frameRef.current) {
      frameRef.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.2) * 0.08;
    }
  });

  return (
    <group ref={frameRef} position={position} rotation={rotation} scale={scale}>
      <mesh castShadow>
        <boxGeometry args={[2.18, 1.66, 0.09]} />
        <meshStandardMaterial color="#e8c376" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[1.98, 1.46]} />
        <meshStandardMaterial map={photoTex} roughness={0.35} emissive="#ffffff" emissiveMap={photoTex} emissiveIntensity={0.28} />
      </mesh>
    </group>
  );
}
