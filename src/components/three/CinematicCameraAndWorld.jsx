import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { CoupleDirector } from './CharacterSystem';
import { FallingPetals, Fireflies, FloatingHearts, StarryNightSky } from './SharedAtmosphere';
import { AtmosphericDustMotes } from './RealisticShaders';
import { Scene1Welcome } from './scenes/Scene1Welcome';
import { Scene2Journey } from './scenes/Scene2Journey';
import { Scene3Lake } from './scenes/Scene3Lake';
import { Scene4Dinner } from './scenes/Scene4Dinner';
import { Scene5Proposal } from './scenes/Scene5Proposal';
import { Scene6NewYear } from './scenes/Scene6NewYear';
import { RealisticCitySkyline } from './RealArchitecture';
import { getSceneAtProgress, journeyRuntime, lerp, smoothstep } from '../../state/journeyStore';
import { audioEngine } from '../../audio/AudioEngine';

function ProceduralHDREnvironment() {
  return (
    <Environment resolution={64} frames={1} environmentIntensity={0.68}>
      <color attach="background" args={['#080d22']} />
      <Lightformer form="circle" intensity={3.8} color="#c4dbff" scale={14} position={[12, 24, -20]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={2.4} color="#ffb5c8" scale={[35, 6, 1]} position={[0, 3, -40]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.8} color="#ffd499" scale={[18, 8, 1]} position={[-18, 5, 0]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.5} color="#7a9cf0" scale={[30, 12, 1]} position={[16, 12, 18]} target={[0, 0, 0]} />
    </Environment>
  );
}

function DynamicEnvironmentLighting() {
  const { scene } = useThree();
  const dirLightRef = useRef();
  const fogColor = useMemo(() => new THREE.Color('#091026'), []);

  const targetColors = useMemo(
    () => ({
      welcome: new THREE.Color('#091026'),
      journey: new THREE.Color('#1a0e29'),
      lake: new THREE.Color('#091830'),
      dinner: new THREE.Color('#180e24'),
      proposal: new THREE.Color('#1c0b20'),
      newyear: new THREE.Color('#0d0b24'),
    }),
    []
  );

  useFrame(({ camera }) => {
    const p = journeyRuntime.progress;
    const { scene: active } = getSceneAtProgress(p);
    const col = targetColors[active.id] || targetColors.welcome;
    fogColor.lerp(col, 0.05);
    if (scene.fog) scene.fog.color.copy(fogColor);
    if (dirLightRef.current) {
      dirLightRef.current.position.set(16, 28, camera.position.z - 22);
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#091026', 0.0052]} />
      <ambientLight intensity={0.62} color="#b4ccff" />
      <hemisphereLight args={['#c4daff', '#2e1d30', 0.78]} />
      <directionalLight
        ref={dirLightRef}
        position={[16, 28, -20]}
        intensity={1.6}
        color="#e3eeff"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0005}
        shadow-camera-near={1}
        shadow-camera-far={85}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
    </>
  );
}

function CinematicCameraRig({ onSceneChange }) {
  const { camera, size } = useThree();
  const desiredPos = useMemo(() => new THREE.Vector3(0, 2.35, 14.5), []);
  const desiredLook = useMemo(() => new THREE.Vector3(0, 1.45, -10), []);
  const smoothedLook = useMemo(() => new THREE.Vector3(0, 1.45, -10), []);
  const lastSceneIdRef = useRef('welcome');

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    journeyRuntime.clockTime = t;
    const prevP = journeyRuntime.progress;

    // Responsive FOV & pullback so portrait phones & wide desktops frame Ashis, Kirti & 2027 text cleanly
    const aspect = size.width / Math.max(1, size.height);
    const portraitMix = aspect < 1.05 ? Math.min(1, (1.05 - aspect) / 0.65) : 0;
    const targetFov = lerp(40, 62, portraitMix);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
    const mobilePullback = lerp(0, 2.2, portraitMix);

    // Silky 60fps Automatic Movie Play progression without DOM scroll thrashing
    if (journeyRuntime.entered && journeyRuntime.autoCruise) {
      const tp = journeyRuntime.targetProgress;
      const waitingProposalChoice = tp >= 0.785 && tp < 0.84 && !journeyRuntime.proposalAccepted;
      const waitingEmbraceFinish =
        journeyRuntime.proposalAccepted && tp < 0.84 && t - journeyRuntime.proposalCelebrationTime < 2.6;

      if (!waitingProposalChoice && !waitingEmbraceFinish && tp < 0.965) {
        const speed = tp < 0.14 ? 0.025 : tp < 0.68 ? 0.0145 : tp < 0.85 ? 0.0135 : 0.016;
        journeyRuntime.targetProgress = Math.min(0.965, tp + Math.min(0.05, delta) * speed);
      }
    }

    journeyRuntime.progress = lerp(journeyRuntime.progress, journeyRuntime.targetProgress, Math.min(1, delta * 5.2));
    const p = journeyRuntime.progress;
    journeyRuntime.velocity = (p - prevP) / Math.max(0.001, delta);

    const { scene, index, local } = getSceneAtProgress(p);
    journeyRuntime.activeSceneId = scene.id;
    journeyRuntime.activeSceneIndex = index;
    journeyRuntime.sceneLocal = local;

    if (scene.id !== lastSceneIdRef.current) {
      lastSceneIdRef.current = scene.id;
      audioEngine.setScene(scene.id);
      if (onSceneChange) onSceneChange(scene, index);
    }

    const px = journeyRuntime.pointerX * 0.38;
    const py = journeyRuntime.pointerY * 0.22;

    if (p < 0.14) {
      const u = smoothstep(0.0, 0.14, p);
      desiredPos.set(px * 0.6, lerp(2.35, 2.05, u) + py * 0.35, lerp(14.5, -17.5, u) + mobilePullback);
      desiredLook.set(px * 0.3, lerp(1.45, 1.3, u), lerp(-10, -28, u));
    } else if (p < 0.33) {
      const u = smoothstep(0.14, 0.33, p);
      const coupleZ = lerp(-24, -68, u);
      const orbitSide = lerp(2.8, -2.4, Math.sin(u * Math.PI * 0.75));
      desiredPos.set(orbitSide + px * 0.45, 1.78 + Math.sin(u * Math.PI) * 0.35 + py * 0.25, coupleZ + 3.9 + mobilePullback * 0.7);
      desiredLook.set(0, 1.25, coupleZ - 0.8);
    } else if (p < 0.51) {
      const u = smoothstep(0.33, 0.51, p);
      const coupleZ = lerp(-74, -120, u);
      const bridgeU = Math.max(0, Math.min(1, (coupleZ - -81) / (-113 - -81)));
      const archY = Math.sin(bridgeU * Math.PI) * 2.15 * (coupleZ <= -81 && coupleZ >= -113 ? 1 : 0);
      desiredPos.set(lerp(-2.9, 3.1, u) + px * 0.4, 2.05 + archY * 0.75 + py * 0.25, coupleZ + 4.7 + mobilePullback * 0.8);
      desiredLook.set(0, 1.2 + archY * 0.9, coupleZ - 1.5);
    } else if (p < 0.68) {
      const u = smoothstep(0.51, 0.68, p);
      const angle = lerp(-0.5, 0.5, u);
      const radius = 4.1 + mobilePullback * 0.75;
      desiredPos.set(Math.sin(angle) * radius + px * 0.35, 1.85 + py * 0.22, -152 + Math.cos(angle) * radius);
      desiredLook.set(0, 1.18, -153.2);
    } else if (p < 0.85) {
      const u = smoothstep(0.68, 0.85, p);
      if (u < 0.45) {
        const w = u / 0.45;
        const ax = lerp(-3.6, -0.45, w);
        const az = lerp(-201.5, -205, w);
        desiredPos.set(ax - 2.3, 1.68 + py * 0.2, az + 3.0 + mobilePullback * 0.7);
        desiredLook.set(lerp(ax, 0.2, w), 1.18, -205);
      } else {
        const orbitPhase = smoothstep(0.45, 1.0, u);
        const autoSpin = journeyRuntime.proposalAccepted
          ? (t - journeyRuntime.proposalCelebrationTime) * 0.28
          : 0;
        const theta = lerp(-0.45, 1.25, orbitPhase) + autoSpin;
        const r = lerp(3.6, 3.2, orbitPhase) + mobilePullback * 0.75;
        desiredPos.set(Math.sin(theta) * r + px * 0.25, 1.62 + py * 0.18, -205 + Math.cos(theta) * r);
        desiredLook.set(0.1, 1.08, -205.2);
      }
    } else {
      const u = smoothstep(0.85, 1.0, p);
      const settleOrbit = u > 0.35 ? t * 0.16 : 0;
      const theta = lerp(-0.25, 0.22, u) + Math.sin(settleOrbit) * 0.42;
      const dist = lerp(8.4, 9.4, u) + mobilePullback;
      desiredPos.set(Math.sin(theta) * dist + px * 0.4, lerp(2.25, 2.7, u) + py * 0.22, -255.2 + Math.cos(theta) * dist);
      desiredLook.set(0, lerp(2.1, 2.75, u), -261);
    }

    camera.position.lerp(desiredPos, Math.min(1, delta * 3.8));
    smoothedLook.lerp(desiredLook, Math.min(1, delta * 4.5));
    camera.lookAt(smoothedLook);
  });

  return null;
}

export function CinematicWorld({ liteMode, extraBloom, onSceneChange, onCustomModelsDetected }) {
  return (
    <>
      <ProceduralHDREnvironment />
      <DynamicEnvironmentLighting />
      <CinematicCameraRig onSceneChange={onSceneChange} />

      <StarryNightSky liteMode={liteMode} />
      <Fireflies count={liteMode ? 55 : 100} />
      <AtmosphericDustMotes count={liteMode ? 70 : 160} />
      <FallingPetals count={liteMode ? 70 : 130} />
      <FloatingHearts count={liteMode ? 12 : 20} />
      <RealisticCitySkyline />

      <Scene1Welcome liteMode={liteMode} />
      <Scene2Journey liteMode={liteMode} />
      <Scene3Lake liteMode={liteMode} />
      <Scene4Dinner />
      <Scene5Proposal liteMode={liteMode} />
      <Scene6NewYear liteMode={liteMode} />

      <CoupleDirector onCustomModelsDetected={onCustomModelsDetected} />

      {extraBloom && !liteMode && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.55} luminanceThreshold={0.9} luminanceSmoothing={0.25} mipmapBlur />
          <Vignette eskil={false} offset={0.24} darkness={0.38} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}
