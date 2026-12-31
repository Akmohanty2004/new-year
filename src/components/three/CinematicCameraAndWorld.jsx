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
    <Environment resolution={64} frames={1} environmentIntensity={0.48}>
      <color attach="background" args={['#050817']} />
      {/* Cool Moonlight Key Reflection */}
      <Lightformer form="circle" intensity={4.2} color="#9ec2ff" scale={14} position={[12, 24, -20]} target={[0, 0, 0]} />
      {/* Warm Tungsten Horizon Bounce */}
      <Lightformer form="rect" intensity={2.1} color="#ffa882" scale={[35, 5, 1]} position={[0, 2.5, -40]} target={[0, 0, 0]} />
      {/* Deep Indigo Sky Fill */}
      <Lightformer form="rect" intensity={1.1} color="#4d6fd4" scale={[30, 12, 1]} position={[16, 12, 18]} target={[0, 0, 0]} />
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
      welcome: new THREE.Color('#050918'),
      journey: new THREE.Color('#10081c'),
      lake: new THREE.Color('#051022'),
      dinner: new THREE.Color('#0f0818'),
      proposal: new THREE.Color('#120718'),
      newyear: new THREE.Color('#08061a'),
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
      <fogExp2 attach="fog" args={['#050918', 0.0056]} />
      {/* Balanced Hollywood night contrast: deep shadow floor + strong moonlight/tungsten key */}
      <ambientLight intensity={0.32} color="#8ba8ea" />
      <hemisphereLight args={['#a4c4ff', '#22121f', 0.52]} />
      <directionalLight ref={dirLightRef} position={[16, 28, -20]} intensity={1.75} color="#cfe2ff" />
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

    // Responsive FOV & portrait pullback across desktop, tablet, and portrait/landscape phones
    const aspect = size.width / Math.max(1, size.height);
    const portraitMix = aspect < 1.05 ? Math.min(1, (1.05 - aspect) / 0.6) : 0;
    const isShortLandscape = size.height < 480 && aspect > 1.3;
    const targetFov = isShortLandscape ? 46 : lerp(41, 60, portraitMix);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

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
      portraitMix,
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
