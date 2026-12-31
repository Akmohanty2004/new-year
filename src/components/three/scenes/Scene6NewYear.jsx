import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { audioEngine } from '../../../audio/AudioEngine';
import { createHeartGeometry } from '../CharacterSystem';
import { journeyRuntime } from '../../../state/journeyStore';
import { getMarbleTextures } from '../../../utils/pbrTextures';
import { RooftopBuildingShell } from '../RealArchitecture';

const FIREWORK_PALETTES = [
  ['#ffd966', '#fff6cc'],
  ['#ff5c93', '#ffc2d6'],
  ['#6fffe9', '#d4fff8'],
  ['#d28eff', '#f4d4ff'],
  ['#ff9e64', '#ffe8c4'],
];

/**
 * Multi-type 3D Fireworks (Heart-Shaped bursts + Spherical Chrysanthemum bursts)
 * framed behind the New Year 2027 sky with stereo-panned Web Audio SFX.
 */
function FireworksDisplay({ liteMode }) {
  const rocketCount = liteMode ? 6 : 10;
  const particlesPerRocket = liteMode ? 75 : 115;
  const totalParticles = rocketCount * particlesPerRocket;

  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const rockets = useMemo(
    () =>
      Array.from({ length: rocketCount }, (_, r) => {
        const isHeart = r % 3 === 1;
        const dirs = Array.from({ length: particlesPerRocket }, (__, p) => {
          if (isHeart) {
            const t = (p / particlesPerRocket) * Math.PI * 2;
            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            return new THREE.Vector3(hx * 0.24, hy * 0.24, ((p % 5) - 2) * 0.18);
          }
          const phi = Math.acos(1 - (2 * (p + 0.5)) / particlesPerRocket);
          const theta = Math.PI * (1 + Math.sqrt(5)) * p;
          const spd = 2.9 + (p % 5) * 0.9;
          return new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd,
            Math.sin(phi) * Math.sin(theta) * spd
          );
        });
        const xSpread = [-8.4, -4.8, -1.8, 1.8, 4.8, 8.4, -6.5, 6.5, -3.2, 3.2];
        return {
          cycleTime: 2.6 + (r % 3) * 0.42,
          offset: r * 0.44,
          originX: xSpread[r % xSpread.length],
          originZ: -266 - (r % 3) * 5,
          burstY: 6.0 + (r % 4) * 1.15,
          palette: isHeart ? ['#ff4d88', '#ffb3cc'] : FIREWORK_PALETTES[r % FIREWORK_PALETTES.length],
          dirs,
          lastPhase: -1,
          bursted: false,
          launched: false,
        };
      }),
    [rocketCount, particlesPerRocket]
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const p = journeyRuntime.progress;
    const active = p >= 0.78;
    meshRef.current.visible = active;
    if (!active) return;

    const t = clock.getElapsedTime();
    let idx = 0;

    for (let r = 0; r < rocketCount; r++) {
      const rk = rockets[r];
      const u = ((t + rk.offset) % rk.cycleTime) / rk.cycleTime;
      const pan = Math.max(-0.85, Math.min(0.85, rk.originX / 10));

      if (u < rk.lastPhase) {
        rk.launched = false;
        rk.bursted = false;
      }
      rk.lastPhase = u;

      if (u < 0.22) {
        if (!rk.launched && p >= 0.84) {
          rk.launched = true;
          audioEngine.playFireworkLaunch(pan);
        }
        const ascend = u / 0.22;
        const curY = 1.0 + ascend * (rk.burstY - 1.0);
        for (let k = 0; k < particlesPerRocket; k++) {
          if (k < 10) {
            dummy.position.set(rk.originX, curY - k * 0.2, rk.originZ);
            dummy.scale.setScalar(0.13 * (1 - k / 10));
          } else {
            dummy.scale.setScalar(0.0001);
          }
          dummy.updateMatrix();
          meshRef.current.setMatrixAt(idx, dummy.matrix);
          colorObj.set('#fff3cc').multiplyScalar(2.4);
          meshRef.current.setColorAt(idx, colorObj);
          idx++;
        }
      } else {
        if (!rk.bursted && p >= 0.84) {
          rk.bursted = true;
          audioEngine.playFireworkBurst(0.85, pan);
        }
        const bt = (u - 0.22) / 0.78;
        const drag = 1 - Math.pow(bt, 1.3) * 0.45;
        const gravity = -2.2 * bt * bt;
        const fade = Math.max(0, 1 - Math.pow(bt, 1.4));

        for (let k = 0; k < particlesPerRocket; k++) {
          const d = rk.dirs[k];
          dummy.position.set(
            rk.originX + d.x * bt * drag,
            rk.burstY + d.y * bt * drag + gravity,
            rk.originZ + d.z * bt * drag
          );
          dummy.scale.setScalar(0.16 * fade + 0.001);
          dummy.updateMatrix();
          meshRef.current.setMatrixAt(idx, dummy.matrix);
          colorObj.set(k % 2 === 0 ? rk.palette[0] : rk.palette[1]).multiplyScalar(1.9 + fade * 1.6);
          meshRef.current.setColorAt(idx, colorObj);
          idx++;
        }
      }
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, totalParticles]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Twin Stage Sparkler Fountains + Cake Topper Sparkler showering golden embers.
 */
function StageSparklerFountains({ liteMode }) {
  const count = liteMode ? 90 : 160;
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const source = i % 3; // 0 = left fountain, 1 = right fountain, 2 = cake sparkler
        return {
          originX: source === 0 ? -3.6 : source === 1 ? 3.6 : -2.35,
          originY: source === 2 ? 2.15 : 0.42,
          originZ: source === 2 ? -254.4 : -254.2,
          vx: (Math.sin(i * 12.7) * 0.5) * (source === 2 ? 0.65 : 1.1),
          vy: (source === 2 ? 1.8 : 3.2) + (i % 5) * 0.38,
          vz: (Math.cos(i * 7.3) * 0.5) * (source === 2 ? 0.65 : 1.1),
          phase: (i / count) * 1.2,
        };
      }),
    [count]
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const active = journeyRuntime.progress >= 0.8;
    ref.current.visible = active;
    if (!active) return;

    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const u = (t * 1.25 + s.phase) % 1;
      dummy.position.set(
        s.originX + s.vx * u,
        s.originY + s.vy * u - 2.6 * u * u,
        s.originZ + s.vz * u
      );
      dummy.scale.setScalar(0.048 * (1 - u * 0.75));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <sphereGeometry args={[1, 5, 5]} />
      <meshBasicMaterial color="#ffe28a" toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * Festive New Year 2027 Floating Golden Wishing Sky Lanterns
 */
function CelebrationSkyLanterns({ count = 26 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i % 2 === 0 ? -1 : 1) * (4 + (i % 7) * 2.1)) + Math.sin(i * 2.1) * 1.8,
        z: -260 - (i % 6) * 5.5,
        speed: 0.55 + (i % 5) * 0.14,
        phase: i * 1.4,
        scale: 0.25 + (i % 3) * 0.06,
      })),
    [count]
  );

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const active = journeyRuntime.progress >= 0.78;
    ref.current.visible = active;
    if (!active) return;

    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const y = 1.6 + ((t * s.speed + s.phase) % 18);
      dummy.position.set(s.x + Math.sin(t * 0.6 + s.phase) * 0.85, y, s.z);
      dummy.rotation.set(0, t * 0.35 + s.phase, Math.sin(t * 0.8 + s.phase) * 0.06);
      dummy.scale.set(s.scale, s.scale * 1.35, s.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <cylinderGeometry args={[0.9, 0.65, 1.3, 10]} />
      <meshStandardMaterial color="#ffe4a8" emissive="#ff9c42" emissiveIntensity={1.65} toneMapped={false} />
    </instancedMesh>
  );
}

function GoldenConfetti({ count = 200 }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 14,
        y: Math.random() * 11,
        z: -248 - Math.random() * 16,
        speed: 0.75 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        col: i % 3 === 0 ? '#ffcf66' : i % 3 === 1 ? '#ff85a8' : '#fff1c9',
      })),
    [count]
  );

  useFrame(({ clock }, delta) => {
    if (!meshRef.current) return;
    const active = journeyRuntime.progress >= 0.8;
    meshRef.current.visible = active;
    if (!active) return;

    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      s.y -= s.speed * delta;
      if (s.y < 0.4) s.y = 11.0;

      dummy.position.set(s.x + Math.sin(t + s.phase) * 0.4, s.y, s.z);
      dummy.rotation.set(t * 2.4 + s.phase, t * 1.9, Math.sin(t + s.phase));
      dummy.scale.set(0.08, 0.015, 0.14);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      colorObj.set(s.col);
      meshRef.current.setColorAt(i, colorObj);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial metalness={0.85} roughness={0.22} />
    </instancedMesh>
  );
}

function FloatingBalloon({ position, color, phase }) {
  const ref = useRef();
  const ribbonGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.39, 0),
      new THREE.Vector3(0.05, -0.68, 0.02),
      new THREE.Vector3(-0.04, -1.02, -0.02),
      new THREE.Vector3(0.03, -1.45, 0.01),
    ]);
    return new THREE.TubeGeometry(curve, 16, 0.005, 5, false);
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime();
      ref.current.position.y = position[1] + Math.sin(t * 1.4 + phase) * 0.18;
      ref.current.rotation.z = Math.sin(t * 1.1 + phase) * 0.06;
    }
  });

  return (
    <group ref={ref} position={position}>
      <mesh scale={[1, 1.22, 1]}>
        <sphereGeometry args={[0.32, 18, 18]} />
        <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.32} roughness={0.14} metalness={0.25} clearcoat={1} />
      </mesh>
      {/* Balloon Knot Collar */}
      <mesh position={[0, -0.39, 0]}>
        <coneGeometry args={[0.028, 0.04, 8]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {/* Gently Curved Silk Ribbon */}
      <mesh geometry={ribbonGeo}>
        <meshStandardMaterial color="#e8d6a8" metalness={0.65} roughness={0.3} />
      </mesh>
    </group>
  );
}

function GlowingBalloons({ isPortrait }) {
  const balloons = useMemo(
    () => [
      { pos: [isPortrait ? -2.4 : -4.4, 2.5, -254.2], color: '#f7d694', phase: 0.2 },
      { pos: [isPortrait ? -2.0 : -3.9, 3.1, -254.8], color: '#ff8fb1', phase: 1.4 },
      { pos: [isPortrait ? 2.4 : 4.4, 2.6, -254.2], color: '#ff8fb1', phase: 0.8 },
      { pos: [isPortrait ? 2.0 : 4.8, 3.2, -254.9], color: '#f7d694', phase: 1.9 },
    ],
    [isPortrait]
  );

  return (
    <group>
      {balloons.map((b, i) => (
        <FloatingBalloon key={i} position={b.pos} color={b.color} phase={b.phase} />
      ))}
    </group>
  );
}

function FluteBubbles({ fluteCenterX }) {
  const ref = useRef();
  const count = 24;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < count; i++) {
      const fluteX = i % 2 === 0 ? -0.12 : 0.12;
      const u = (t * 0.75 + i * 0.17) % 1;
      dummy.position.set(
        fluteCenterX + fluteX + Math.sin(t * 4 + i) * 0.012,
        1.25 + 0.16 + u * 0.14,
        -254.4 + Math.cos(t * 3 + i) * 0.012
      );
      dummy.scale.setScalar(0.004 * (1 - u * 0.4));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <sphereGeometry args={[1, 5, 5]} />
      <meshBasicMaterial color="#fff3b0" toneMapped={false} />
    </instancedMesh>
  );
}

function LuxuryCakeAndFlutes({ obsidianMaps, isPortrait }) {
  const cakeX = isPortrait ? -1.48 : -2.35;
  const fluteX = isPortrait ? 1.48 : 2.35;

  return (
    <group>
      {/* 3-Tier New Year 2027 Cake */}
      <group position={[cakeX, 0.35, -254.4]} scale={isPortrait ? 0.85 : 1}>
        <mesh castShadow position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.36, 0.42, 0.9, 20]} />
          <meshStandardMaterial map={obsidianMaps.map} normalMap={obsidianMaps.normalMap} roughness={0.55} />
        </mesh>
        <mesh castShadow position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.42, 0.44, 0.3, 24]} />
          <meshPhysicalMaterial color="#fff6ee" roughness={0.42} sheen={0.4} />
        </mesh>
        <mesh castShadow position={[0, 1.33, 0]}>
          <cylinderGeometry args={[0.3, 0.32, 0.26, 24]} />
          <meshPhysicalMaterial color="#ffeef2" roughness={0.42} sheen={0.4} />
        </mesh>
        <mesh castShadow position={[0, 1.57, 0]}>
          <cylinderGeometry args={[0.19, 0.2, 0.22, 24]} />
          <meshPhysicalMaterial color="#fff6ee" roughness={0.42} sheen={0.4} />
        </mesh>
        {[0.92, 1.21, 1.47].map((y, idx) => {
          const r = 0.43 - idx * 0.12;
          return (
            <group key={idx} position={[0, y, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r, 0.012, 8, 24]} />
                <meshStandardMaterial color="#e8c36e" metalness={0.94} roughness={0.14} />
              </mesh>
              {/* Decorative Red Sugar Roses along Tier Rim */}
              {[0, 1, 2, 3].map((k) => {
                const a = (k / 4) * Math.PI * 2 + idx * 0.4;
                return (
                  <mesh key={k} position={[Math.cos(a) * r, 0.02, Math.sin(a) * r]}>
                    <sphereGeometry args={[0.026, 8, 8]} />
                    <meshStandardMaterial color="#c9184a" roughness={0.45} />
                  </mesh>
                );
              })}
            </group>
          );
        })}
        <Text position={[0, 1.82, 0]} fontSize={0.16} color="#ffe08a" anchorX="center" anchorY="middle">
          2027
        </Text>
      </group>

      {/* Non-Alcoholic Sparkling Flutes */}
      <group position={[fluteX, 0.35, -254.4]} scale={isPortrait ? 0.85 : 1}>
        <mesh castShadow position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.32, 0.38, 0.9, 20]} />
          <meshStandardMaterial map={obsidianMaps.map} normalMap={obsidianMaps.normalMap} roughness={0.55} />
        </mesh>
        {[-0.12, 0.12].map((x, idx) => (
          <group key={idx} position={[x, 0.9, 0]}>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.008, 0.04, 0.16, 10]} />
              <meshPhysicalMaterial color="#eef5ff" transparent opacity={0.48} roughness={0.05} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[0.042, 0.018, 0.19, 14]} />
              <meshPhysicalMaterial color="#fff8e0" transparent opacity={0.42} roughness={0.05} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.23, 0]}>
              <cylinderGeometry args={[0.036, 0.016, 0.14, 12]} />
              <meshStandardMaterial color="#ffd56b" emissive="#ffae33" emissiveIntensity={0.45} transparent opacity={0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Festive New Year Gift Boxes */}
      {[
        [isPortrait ? -2.05 : -3.2, 0.52, -253.8, 0.35, '#9e1c3f'],
        [isPortrait ? 2.05 : 3.15, 0.5, -253.7, 0.32, '#d8b467'],
      ].map(([x, y, z, s, col], i) => (
        <group key={i} position={[x, y, z]} rotation={[0, i * 0.5, 0]}>
          <mesh castShadow>
            <boxGeometry args={[s, s, s]} />
            <meshStandardMaterial color={col} roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh>
            <boxGeometry args={[s * 1.03, s * 0.22, s * 1.03]} />
            <meshStandardMaterial color="#ffe49e" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Scene6NewYear({ liteMode }) {
  const size = useThree((s) => s.size);
  const isPortrait = size.width / Math.max(1, size.height) < 0.95;
  const obsidianMaps = useMemo(() => getMarbleTextures('obsidian', 3), []);
  const heartGeo = useMemo(() => createHeartGeometry(0.92), []);
  const centerHeartRef = useRef();

  useFrame(({ clock }) => {
    if (centerHeartRef.current) {
      const t = clock.getElapsedTime();
      centerHeartRef.current.rotation.y = Math.sin(t * 1.2) * 0.35;
      centerHeartRef.current.scale.setScalar(1 + Math.sin(t * 3.8) * 0.08);
    }
  });

  const fluteCenterX = isPortrait ? 1.48 : 2.35;

  return (
    <group>
      <RooftopBuildingShell position={[0, 0.05, -256]} width={16.5} depth={17} />

      <mesh position={[0, 0.14, -234]} receiveShadow>
        <boxGeometry args={[4.5, 0.2, 22]} />
        <meshStandardMaterial map={obsidianMaps.map} normalMap={obsidianMaps.normalMap} roughness={0.72} />
      </mesh>

      <group position={[0, 0, -256]}>
        <mesh receiveShadow position={[0, 0.18, 0]}>
          <cylinderGeometry args={[6.4, 6.8, 0.36, 40]} />
          <meshStandardMaterial map={obsidianMaps.map} normalMap={obsidianMaps.normalMap} roughness={0.82} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[6.35, 0.05, 10, 56]} />
          <meshStandardMaterial color="#ffe29a" emissive="#ffb84d" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* Illuminated Golden New Year Celebration Arch */}
      <mesh position={[0, 0.35, -261.2]}>
        <torusGeometry args={[isPortrait ? 4.3 : 5.8, 0.09, 10, 48, Math.PI]} />
        <meshStandardMaterial color="#ffe099" emissive="#ffaa4c" emissiveIntensity={1.4} toneMapped={false} />
      </mesh>

      {/* Responsive Giant 3D Typography */}
      <group position={[0, isPortrait ? 5.15 : 4.9, -262.5]} scale={isPortrait ? 0.64 : 1}>
        <Text
          position={[0, isPortrait ? 1.55 : 1.32, 0]}
          fontSize={isPortrait ? 0.88 : 1.0}
          maxWidth={isPortrait ? 7.5 : 18}
          textAlign="center"
          letterSpacing={0.08}
          color="#ffebc2"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.025}
          outlineColor="#ff9e6d"
        >
          {isPortrait ? 'HAPPY NEW YEAR\n2027' : 'HAPPY NEW YEAR 2027'}
        </Text>

        <group position={[0, 0.05, 0]}>
          <Text position={[-1.3, 0, 0]} fontSize={0.72} color="#fff1f5" anchorX="right" anchorY="middle">
            Ashis
          </Text>
          <mesh ref={centerHeartRef} geometry={heartGeo} position={[0, 0.04, 0]}>
            <meshStandardMaterial color="#ff4d79" emissive="#ff2a62" emissiveIntensity={1.8} toneMapped={false} />
          </mesh>
          <Text position={[1.3, 0, 0]} fontSize={0.72} color="#fff1f5" anchorX="left" anchorY="middle">
            Kirti
          </Text>
        </group>

        <Text
          position={[0, -0.96, 0]}
          fontSize={0.34}
          maxWidth={isPortrait ? 7.2 : 16}
          textAlign="center"
          color="#f5dce8"
          anchorX="center"
          anchorY="middle"
        >
          365 New Days, 365 New Reasons to Love You.
        </Text>
      </group>

      <LuxuryCakeAndFlutes obsidianMaps={obsidianMaps} isPortrait={isPortrait} />
      <FluteBubbles fluteCenterX={fluteCenterX} />
      <GlowingBalloons isPortrait={isPortrait} />
      <StageSparklerFountains liteMode={liteMode} />
      <CelebrationSkyLanterns count={liteMode ? 14 : 26} />
      <GoldenConfetti count={liteMode ? 100 : 200} />
      <FireworksDisplay liteMode={liteMode} />

      <pointLight position={[0, 3.2, -250.2]} color="#ffe6d4" intensity={4.5} distance={16} />
    </group>
  );
}
