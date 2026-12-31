import React, { useEffect, useMemo, useRef } from 'react';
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
import { getSceneAtProgress, journeyRuntime, lerp } from '../../state/journeyStore';
import { evaluateCameraTransform } from '../../state/cameraSpline';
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

/**
 * Compiles all scene shaders upfront once during initial load so mid-movie scene arrival never hitches.
 */
function ShaderPrewarmer() {
  const { gl, scene, camera } = useThree();
  const compiledRef = useRef(false);

  useEffect(() => {
    if (compiledRef.current) return;
    compiledRef.current = true;
    const id = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, [gl, scene, camera]);

  return null;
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
      <ambientLight intensity={0.68} color="#b4ccff" />
      <hemisphereLight args={['#c4daff', '#321e34', 0.85]} />
      <directionalLight ref={dirLightRef} position={[16, 28, -20]} intensity={1.55} color="#e3eeff" />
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
    const dt = Math.min(0.05, delta);
    const t = clock.getElapsedTime();
    journeyRuntime.clockTime = t;
    const prevP = journeyRuntime.progress;

    // Responsive FOV & pullback across desktop & portrait mobile
    const aspect = size.width / Math.max(1, size.height);
    const portraitMix = aspect < 1.05 ? Math.min(1, (1.05 - aspect) / 0.65) : 0;
    const targetFov = lerp(40, 62, portraitMix);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
    const mobilePullback = lerp(0, 2.2, portraitMix);

    if (journeyRuntime.entered && journeyRuntime.autoCruise) {
      const tp = journeyRuntime.targetProgress;
      const waitingProposalChoice = tp >= 0.785 && tp < 0.84 && !journeyRuntime.proposalAccepted;
      const waitingEmbraceFinish =
        journeyRuntime.proposalAccepted && tp < 0.84 && t - journeyRuntime.proposalCelebrationTime < 2.6;

      if (!waitingProposalChoice && !waitingEmbraceFinish && tp < 0.965) {
        const speed = tp < 0.14 ? 0.024 : tp < 0.68 ? 0.0145 : tp < 0.85 ? 0.0135 : 0.016;
        journeyRuntime.targetProgress = Math.min(0.965, tp + dt * speed);
      }
    }

    journeyRuntime.progress = lerp(journeyRuntime.progress, journeyRuntime.targetProgress, Math.min(1, dt * 6.0));
    const p = journeyRuntime.progress;
    journeyRuntime.velocity = (p - prevP) / Math.max(0.001, dt);

    const { scene, index, local } = getSceneAtProgress(p);
    journeyRuntime.activeSceneId = scene.id;
    journeyRuntime.activeSceneIndex = index;
    journeyRuntime.sceneLocal = local;

    if (scene.id !== lastSceneIdRef.current) {
      lastSceneIdRef.current = scene.id;
      audioEngine.setScene(scene.id);
      if (onSceneChange) onSceneChange(scene, index);
    }

    evaluateCameraTransform(
      p,
      t,
      journeyRuntime.proposalAccepted,
      journeyRuntime.proposalCelebrationTime,
      journeyRuntime.pointerX,
      journeyRuntime.pointerY,
      mobilePullback,
      desiredPos,
      desiredLook
    );

    const followRate = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(desiredPos, followRate);
    smoothedLook.lerp(desiredLook, 1 - Math.exp(-6.5 * dt));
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
      <ShaderPrewarmer />

      <StarryNightSky liteMode={liteMode} />
      <Fireflies count={liteMode ? 45 : 85} />
      <AtmosphericDustMotes count={liteMode ? 60 : 130} />
      <FallingPetals count={liteMode ? 60 : 110} />
      <FloatingHearts count={liteMode ? 10 : 18} />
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
