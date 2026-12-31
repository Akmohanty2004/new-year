import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Physically-inspired animated candle flame shader with blue-white hot core,
 * warm amber body, wind flicker displacement, and subtle radial glow.
 */
export function RealisticCandleFlame({ position = [0, 0, 0], scale = 1, phase = 0 }) {
  const matRef = useRef();

  const shaderMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: phase },
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float tipFactor = pow(max(0.0, uv.y), 1.6);
            float swayX = sin(uTime * 11.0 + uPhase) * 0.012 + cos(uTime * 17.5 + uPhase) * 0.006;
            float swayZ = cos(uTime * 9.3 + uPhase) * 0.01;
            pos.x += swayX * tipFactor;
            pos.z += swayZ * tipFactor;
            pos.y *= 0.92 + sin(uTime * 14.0 + uPhase) * 0.1;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            float y = vUv.y;
            vec3 innerBlue = vec3(0.45, 0.72, 1.6);
            vec3 hotCore = vec3(2.8, 2.3, 1.4);
            vec3 outerAmber = vec3(2.4, 0.95, 0.25);
            vec3 col = mix(innerBlue, hotCore, smoothstep(0.04, 0.28, y));
            col = mix(col, outerAmber, smoothstep(0.4, 0.92, y));
            float alpha = smoothstep(0.0, 0.15, y) * smoothstep(1.0, 0.25, y);
            gl_FragColor = vec4(col, alpha * 0.95);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [phase]
  );

  useFrame(({ clock }) => {
    shaderMat.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <group position={position} scale={scale}>
      <mesh ref={matRef} position={[0, 0.045, 0]} material={shaderMat}>
        <coneGeometry args={[0.022, 0.095, 12, 8]} />
      </mesh>
      <mesh position={[0, 0.045, 0]}>
        <sphereGeometry args={[0.048, 10, 10]} />
        <meshBasicMaterial
          color="#ffb85c"
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Soft Volumetric-Style Moonlight Shaft with Fresnel & vertical gradient falloff
 */
export function VolumetricMoonBeam({ position, rotation, radius = 3.4, height = 16 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#a9c9ff') },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.52, vUv.y);
            float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.9);
            gl_FragColor = vec4(uColor, vFade * fresnel * 0.14);
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <coneGeometry args={[radius, height, 24, 1, true]} />
    </mesh>
  );
}

/**
 * Atmospheric Floating Dust Motes catching moonlight and warm fairy lights across the world.
 */
export function AtmosphericDustMotes({ count = 380 }) {
  const pointsRef = useRef();

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = 0.3 + Math.random() * 6.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
      ph[i] = Math.random() * Math.PI * 2;
    }
    return { positions: pos, phases: ph };
  }, [count]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uCamZ: { value: 0 },
        },
        vertexShader: `
          attribute float aPhase;
          uniform float uTime;
          uniform float uCamZ;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            p.x += sin(uTime * 0.35 + aPhase) * 0.8;
            p.y += cos(uTime * 0.28 + aPhase * 1.4) * 0.45;
            p.z = uCamZ - 10.0 + mod(position.z + uTime * 0.4 + 16.0, 32.0) - 16.0;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vAlpha = 0.25 + 0.25 * sin(uTime * 1.4 + aPhase * 3.0);
            gl_PointSize = 11.0 / max(1.0, -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float soft = pow(1.0 - d * 2.0, 2.2);
            gl_FragColor = vec4(1.0, 0.94, 0.85, soft * vAlpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  useFrame(({ camera, clock }) => {
    mat.uniforms.uTime.value = clock.getElapsedTime();
    mat.uniforms.uCamZ.value = camera.position.z;
  });

  return (
    <points ref={pointsRef} material={mat}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aPhase" count={count} array={phases} itemSize={1} />
      </bufferGeometry>
    </points>
  );
}
