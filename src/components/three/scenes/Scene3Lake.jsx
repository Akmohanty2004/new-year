import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RealisticCandleFlame } from '../RealisticShaders';
import { getBarkTextures, getMarbleTextures } from '../../../utils/pbrTextures';

function FloatingCandle({ position, phase }) {
  const groupRef = useRef();
  const petalAngles = [0, 1, 2, 3, 4, 5];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.4 + phase) * 0.035;
      groupRef.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.04;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Floating Green Lily Pad */}
      <mesh rotation={[-Math.PI / 2, 0, phase]} position={[0, 0.008, 0]}>
        <circleGeometry args={[0.25, 14, 0, Math.PI * 1.85]} />
        <meshStandardMaterial color="#1d4d32" roughness={0.7} />
      </mesh>
      {/* Sculpted 6-Petal Lotus Cup */}
      {petalAngles.map((i) => {
        const ang = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.11, 0.045, Math.sin(ang) * 0.11]}
            rotation={[0.55, -ang, 0]}
            scale={[0.8, 0.35, 1.45]}
          >
            <sphereGeometry args={[0.065, 8, 6]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#f7bfd6' : '#ffd8e8'} roughness={0.45} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.052, 0.055, 0.09, 10]} />
        <meshStandardMaterial color="#fff7eb" roughness={0.4} />
      </mesh>
      <RealisticCandleFlame position={[0, 0.125, 0]} scale={1.05} phase={phase} />
    </group>
  );
}

function WishingSkyLanterns({ count = 18, zCenter = -98, spreadZ = 34 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (i % 2 === 0 ? -1 : 1) * (3.2 + (i % 6) * 2.2) + Math.sin(i * 3) * 1.4,
        z: zCenter + (i / count - 0.5) * spreadZ,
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
      <cylinderGeometry args={[0.9, 0.65, 1.3, 8]} />
      <meshStandardMaterial color="#ffe4a8" emissive="#ff9c42" emissiveIntensity={1.5} toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Single-pass GLSL Moonlight & Lantern Reflective Lake Water Shader
 * (Zero double-scene render overhead while delivering crisp moving ripples & moonlight shimmer).
 */
function FastReflectiveLakeWater() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vWorldPos;

          void main() {
            vec2 p = vWorldPos.xz;
            // Multi-octave wave normal perturbation
            float nx = cos(p.x * 2.1 + uTime * 1.15) * 0.14 + sin(p.x * 4.7 - p.y * 2.4 + uTime * 1.6) * 0.08;
            float nz = sin(p.y * 1.9 - uTime * 0.95) * 0.14 + cos(p.y * 4.1 + p.x * 2.6 - uTime * 1.4) * 0.08;
            vec3 N = normalize(vec3(nx, 1.0, nz));
            vec3 V = normalize(cameraPosition - vWorldPos);

            // Physical Schlick Fresnel sky reflection
            float fresnel = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(N, V)), 4.5);
            vec3 deepWater = vec3(0.018, 0.042, 0.095);
            vec3 nightSkyRefl = vec3(0.085, 0.14, 0.28);
            vec3 col = mix(deepWater, nightSkyRefl, clamp(fresnel * 1.25, 0.0, 1.0));

            // Sharp Blinn-Phong moonlight specular sparkle glints across ripples
            vec3 L = normalize(vec3(0.2, 0.38, -0.9));
            vec3 H = normalize(L + V);
            float spec = pow(max(0.0, dot(N, H)), 96.0);
            float softMoon = exp(-pow((p.x - 1.2 - nx * 7.5) * 0.22, 2.0));
            col += vec3(0.85, 0.92, 1.0) * (spec * 1.4 + softMoon * 0.18);

            // Warm golden reflection shimmer from the lit bridge & floating lanterns
            float bridgeGlow = exp(-max(0.0, abs(p.x) - 1.4) * 0.42) * exp(-abs(p.y + 97.0) * 0.055);
            col += vec3(0.95, 0.62, 0.28) * bridgeGlow * (0.35 + 0.45 * abs(nx) * 4.0);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    []
  );

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, -97]} material={mat}>
      <planeGeometry args={[124, 44]} />
    </mesh>
  );
}

function GlowingBridge({ woodMaps }) {
  const steps = useMemo(() => {
    const arr = [];
    const total = 28;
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
    const leftBeamPts = [];
    const rightBeamPts = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const z = -81 + (-113 - -81) * u;
      const y = Math.sin(u * Math.PI) * 2.15;
      leftPts.push(new THREE.Vector3(-1.28, y + 0.92, z));
      rightPts.push(new THREE.Vector3(1.28, y + 0.92, z));
      leftBeamPts.push(new THREE.Vector3(-1.22, y - 0.12, z));
      rightBeamPts.push(new THREE.Vector3(1.22, y - 0.12, z));
    }
    return {
      rails: [
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 40, 0.036, 8, false),
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 40, 0.036, 8, false),
      ],
      beams: [
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftBeamPts), 40, 0.08, 8, false),
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightBeamPts), 40, 0.08, 8, false),
      ],
    };
  }, []);

  return (
    <group>
      {steps.map((s) => (
        <group key={s.idx} position={[0, s.y, s.z]} rotation={[s.slope, 0, 0]}>
          <mesh>
            <boxGeometry args={[2.7, 0.12, 1.12]} />
            <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.62} />
          </mesh>
        </group>
      ))}

      {railGeometries.beams.map((geo, k) => (
        <mesh key={`beam-${k}`} geometry={geo}>
          <meshStandardMaterial map={woodMaps.map} normalMap={woodMaps.normalMap} roughness={0.72} />
        </mesh>
      ))}

      {railGeometries.rails.map((geo, k) => (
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
                <mesh>
                  <cylinderGeometry args={[0.045, 0.055, 1.0, 8]} />
                  <meshStandardMaterial color="#2a1d1a" roughness={0.5} />
                </mesh>
                <mesh position={[0, 0.54, 0]}>
                  <sphereGeometry args={[0.085, 8, 8]} />
                  <meshStandardMaterial color="#fff0d4" emissive="#ffbb66" emissiveIntensity={2.0} toneMapped={false} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

      <pointLight position={[0, 3.8, -97]} color="#ffc78a" intensity={6.5} distance={26} />
    </group>
  );
}

function LakeMistWisps() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float d = length(vUv - vec2(0.5)) * 2.0;
            float fade = smoothstep(1.0, 0.0, d);
            float wave = 0.65 + 0.35 * sin(vUv.x * 6.28 + uTime * 0.4);
            gl_FragColor = vec4(0.58, 0.72, 0.94, fade * fade * 0.09 * wave);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useFrame(({ clock }) => {
    mat.uniforms.uTime.value = clock.getElapsedTime();
  });

  const positions = [
    [-7, 0.15, -86],
    [8, 0.15, -94],
    [-6, 0.15, -104],
    [7, 0.15, -110],
  ];

  return (
    <group>
      {positions.map((pos, i) => (
        <mesh key={i} position={pos} rotation={[-Math.PI / 2, 0, i * 0.6]} material={mat}>
          <planeGeometry args={[14, 14]} />
        </mesh>
      ))}
    </group>
  );
}

export function Scene3Lake({ liteMode }) {
  const woodMaps = useMemo(() => getBarkTextures('forest', 1, 1), []);
  const shoreMaps = useMemo(() => getMarbleTextures('obsidian', 4), []);

  const floatingCandles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 20; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.6 + ((i * 7) % 12));
      const z = -78 - ((i * 11) % 36);
      arr.push({ pos: [x, 0.02, z], phase: i * 0.7 });
    }
    return arr;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -76.5]}>
        <planeGeometry args={[56, 9]} />
        <meshStandardMaterial map={shoreMaps.map} normalMap={shoreMaps.normalMap} roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -118.5]}>
        <planeGeometry args={[56, 11]} />
        <meshStandardMaterial map={shoreMaps.map} normalMap={shoreMaps.normalMap} roughness={0.85} />
      </mesh>

      <FastReflectiveLakeWater />
      <LakeMistWisps />
      <GlowingBridge woodMaps={woodMaps} />
      <WishingSkyLanterns count={liteMode ? 10 : 18} zCenter={-98} spreadZ={34} />

      {floatingCandles.map((c, i) => (
        <FloatingCandle key={i} position={c.pos} phase={c.phase} />
      ))}
    </group>
  );
}
