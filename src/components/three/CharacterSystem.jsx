import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { checkBinaryAssetExists, clamp01, journeyRuntime, lerp, smoothstep } from '../../state/journeyStore';
import { getFabricTextures, getFaceSkinTexture, getSkinPoreTextures } from '../../utils/pbrTextures';
import { audioEngine } from '../../audio/AudioEngine';

function createHeartGeometry(scale = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25 * scale);
  s.bezierCurveTo(0, 0.48 * scale, -0.35 * scale, 0.52 * scale, -0.38 * scale, 0.2 * scale);
  s.bezierCurveTo(-0.4 * scale, -0.08 * scale, -0.05 * scale, -0.24 * scale, 0, -0.4 * scale);
  s.bezierCurveTo(0.05 * scale, -0.24 * scale, 0.4 * scale, -0.08 * scale, 0.38 * scale, 0.2 * scale);
  s.bezierCurveTo(0.35 * scale, 0.52 * scale, 0, 0.48 * scale, 0, 0.25 * scale);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.09 * scale,
    bevelEnabled: true,
    bevelThickness: 0.04 * scale,
    bevelSize: 0.03 * scale,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export function ProposalRingBox({ openAmountRef, visibleRef }) {
  const groupRef = useRef();
  const lidRef = useRef();
  const diamondRef = useRef();
  const glowLightRef = useRef();
  const haloRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const visible = visibleRef.current;
    const openAmt = openAmountRef.current;
    if (groupRef.current) groupRef.current.visible = visible;
    if (!visible) return;

    if (lidRef.current) lidRef.current.rotation.x = -lerp(0.05, 1.85, openAmt);
    if (diamondRef.current) {
      diamondRef.current.rotation.y = t * 1.4;
      diamondRef.current.scale.setScalar((1 + Math.sin(t * 5) * 0.08) * lerp(0.5, 1.15, openAmt));
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = lerp(0, 4.6, openAmt) + Math.sin(t * 4.5) * 0.4 * openAmt;
    }
    if (haloRef.current) {
      haloRef.current.scale.setScalar(lerp(0.01, 1.25 + Math.sin(t * 3.5) * 0.14, openAmt));
      haloRef.current.material.opacity = openAmt * 0.42;
    }
  });

  return (
    <group ref={groupRef} scale={1.15}>
      <mesh castShadow>
        <boxGeometry args={[0.13, 0.055, 0.13]} />
        <meshPhysicalMaterial color="#4a0918" roughness={0.82} sheen={1.0} sheenColor="#a61c3c" />
      </mesh>
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[0.11, 0.02, 0.11]} />
        <meshStandardMaterial color="#f6ebe1" roughness={0.55} />
      </mesh>
      <group ref={lidRef} position={[0, 0.028, -0.064]}>
        <mesh position={[0, 0.018, 0.064]} castShadow>
          <boxGeometry args={[0.132, 0.036, 0.132]} />
          <meshPhysicalMaterial color="#580c1e" roughness={0.8} sheen={1.0} sheenColor="#be2349" />
        </mesh>
        <mesh position={[0, 0.002, 0.064]}>
          <boxGeometry args={[0.114, 0.008, 0.114]} />
          <meshStandardMaterial color="#fff3eb" roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, 0.045, 0]} rotation={[0.35, 0, 0]}>
        <torusGeometry args={[0.022, 0.0045, 16, 36]} />
        <meshStandardMaterial color="#eef4ff" metalness={0.98} roughness={0.06} />
      </mesh>
      <mesh ref={diamondRef} position={[0, 0.072, 0.008]}>
        <octahedronGeometry args={[0.018, 1]} />
        <meshPhysicalMaterial
          color="#ffffff"
          emissive="#fff6d6"
          emissiveIntensity={1.6}
          roughness={0.02}
          metalness={0.25}
          transparent
          opacity={0.9}
          clearcoat={1}
          envMapIntensity={2.5}
        />
      </mesh>
      <mesh ref={haloRef} position={[0, 0.08, 0.01]}>
        <sphereGeometry args={[0.16, 14, 14]} />
        <meshBasicMaterial color="#ffe4b5" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight ref={glowLightRef} position={[0, 0.11, 0.02]} color="#ffe5b4" distance={3.8} intensity={0} />
    </group>
  );
}

function GltfRiggedCharacter({ url, poseStateRef, isAshis, ringOpenRef, ringVisibleRef }) {
  const gltf = useGLTF(url);
  const cloned = useMemo(() => SkeletonUtils.clone(gltf.scene), [gltf.scene]);
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const bonesRef = useRef({});
  const restHipsYRef = useRef(null);
  const morphMeshesRef = useRef([]);
  const [fitTransform, setFitTransform] = useState({ scale: 1, offsetY: 0 });

  useEffect(() => {
    const bones = {};
    const morphMeshes = [];
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        if (obj.morphTargetDictionary && obj.morphTargetInfluences) {
          const lowerDict = {};
          Object.entries(obj.morphTargetDictionary).forEach(([k, idx]) => {
            lowerDict[k.toLowerCase()] = idx;
          });
          morphMeshes.push({ mesh: obj, lowerDict });
        }
      }
      if (obj.isBone) {
        const n = obj.name.toLowerCase().replace(/^mixamorig\d*:?/, '').replace(/[^a-z0-9]/g, '');
        bones[n] = obj;
        if (n === 'hips' && restHipsYRef.current === null) {
          restHipsYRef.current = obj.position.y;
        }
      }
    });
    bonesRef.current = bones;
    morphMeshesRef.current = morphMeshes;

    // Auto-normalize any exported GLB scale (meters or centimeters) to human height and snap feet to y=0
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetHeight = isAshis ? 1.76 : 1.63;
    const scale = size.y > 0.05 ? targetHeight / size.y : 1;
    const offsetY = -box.min.y * scale;
    setFitTransform({ scale, offsetY });

    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(cloned);
      mixerRef.current = mixer;
      gltf.animations.forEach((clip) => {
        actionsRef.current[clip.name.toLowerCase()] = mixer.clipAction(clip);
      });
    }
    return () => {
      if (mixerRef.current) mixerRef.current.stopAllAction();
    };
  }, [cloned, gltf.animations, isAshis]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const state = poseStateRef.current;
    if (mixerRef.current) mixerRef.current.update(delta);

    const b = bonesRef.current;
    const findBone = (...names) => {
      for (const name of names) {
        if (b[name]) return b[name];
      }
      return null;
    };

    const hips = findBone('hips');
    const head = findBone('head');
    const spine = findBone('spine1', 'spine2', 'spine', 'chest');
    const lArm = findBone('leftarm', 'leftupperarm');
    const rArm = findBone('rightarm', 'rightupperarm');
    const lFore = findBone('leftforearm', 'leftlowerarm');
    const rFore = findBone('rightforearm', 'rightlowerarm');
    const lUpLeg = findBone('leftupleg', 'leftthigh');
    const rUpLeg = findBone('rightupleg', 'rightthigh');
    const lLeg = findBone('leftleg', 'leftshin');
    const rLeg = findBone('rightleg', 'rightshin');

    const d = Math.min(1, delta * 9);

    if (hips && restHipsYRef.current !== null) {
      let targetHipScaleY = 1.0;
      if (state.mode === 'sit') targetHipScaleY = 0.56;
      else if (state.mode === 'kneel' && isAshis) targetHipScaleY = 0.6;
      else if (state.mode === 'walk') targetHipScaleY = 1.0 + Math.abs(Math.sin(state.walkPhase)) * 0.02;
      hips.position.y = lerp(hips.position.y, restHipsYRef.current * targetHipScaleY, d);
    }

    if (head) {
      head.rotation.y = lerp(head.rotation.y, state.lookYaw, d);
      head.rotation.x = lerp(head.rotation.x, state.lookPitch + Math.sin(t * 1.4) * 0.025, d);
    }
    if (spine) {
      const targetSpineX = state.mode === 'sit' ? -0.05 : state.mode === 'kneel' ? 0.06 : 0.02;
      spine.rotation.x = lerp(spine.rotation.x, targetSpineX, d);
    }

    if (lUpLeg && rUpLeg && lLeg && rLeg) {
      let lUpX = 0;
      let rUpX = 0;
      let lShinX = 0.03;
      let rShinX = 0.03;
      if (state.mode === 'walk') {
        const phase = state.walkPhase;
        lUpX = Math.sin(phase) * 0.36;
        rUpX = -Math.sin(phase) * 0.36;
        lShinX = Math.max(0, -Math.cos(phase)) * 0.48;
        rShinX = Math.max(0, Math.cos(phase)) * 0.48;
      } else if (state.mode === 'sit') {
        lUpX = -1.46;
        rUpX = -1.46;
        lShinX = 1.46;
        rShinX = 1.46;
      } else if (state.mode === 'kneel' && isAshis) {
        lUpX = -1.32;
        lShinX = 1.38;
        rUpX = 0.24;
        rShinX = 1.42;
      }
      lUpLeg.rotation.x = lerp(lUpLeg.rotation.x, lUpX, d);
      rUpLeg.rotation.x = lerp(rUpLeg.rotation.x, rUpX, d);
      lLeg.rotation.x = lerp(lLeg.rotation.x, lShinX, d);
      rLeg.rotation.x = lerp(rLeg.rotation.x, rShinX, d);
    }

    // Bring arms down naturally from standard T-pose (~1.18 rad) and pose per scene
    if (lArm && rArm) {
      let lArmX = 0.06;
      let rArmX = 0.06;
      let lArmZ = -1.18;
      let rArmZ = 1.18;
      let lForeZ = -0.15;
      let rForeZ = 0.15;
      let lForeX = -0.18;
      let rForeX = -0.18;

      if (state.mode === 'walk') {
        lArmX = -Math.sin(state.walkPhase) * 0.24;
        rArmX = Math.sin(state.walkPhase) * 0.24;
      } else if (state.mode === 'sit') {
        lArmX = -0.45;
        rArmX = -0.48;
        lForeX = -0.85;
        rForeX = -0.85;
      } else if (state.mode === 'kneel' && isAshis) {
        rArmX = -0.88;
        rArmZ = 1.05;
        rForeX = -0.52;
        lArmX = -0.52;
        lForeX = -0.65;
      } else if (state.mode === 'surprisedHappy' && !isAshis) {
        lArmX = -0.85;
        rArmX = -0.85;
        lArmZ = -0.92;
        rArmZ = 0.92;
        lForeX = -1.25;
        rForeX = -1.25;
      } else if (state.mode === 'hug') {
        lArmX = -0.78;
        rArmX = -0.78;
        lArmZ = -0.95;
        rArmZ = 0.95;
        lForeX = -0.75;
        rForeX = -0.75;
      } else if (state.mode === 'celebrate') {
        lArmZ = -0.75 + Math.sin(t * 2.5) * 0.08;
        rArmZ = 0.75 - Math.sin(t * 2.5) * 0.08;
        lArmX = -0.35;
        rArmX = -0.35;
      }

      lArm.rotation.x = lerp(lArm.rotation.x, lArmX, d);
      rArm.rotation.x = lerp(rArm.rotation.x, rArmX, d);
      lArm.rotation.z = lerp(lArm.rotation.z, lArmZ, d);
      rArm.rotation.z = lerp(rArm.rotation.z, rArmZ, d);
      if (lFore) {
        lFore.rotation.x = lerp(lFore.rotation.x, lForeX, d);
        lFore.rotation.z = lerp(lFore.rotation.z, lForeZ, d);
      }
      if (rFore) {
        rFore.rotation.x = lerp(rFore.rotation.x, rForeX, d);
        rFore.rotation.z = lerp(rFore.rotation.z, rForeZ, d);
      }
    }

    // Drive facial expressions & involuntary blinking via morph targets
    const blinkCycle = (t + (isAshis ? 0 : 1.7)) % 3.9;
    const blinkVal = blinkCycle > 3.74 ? Math.sin(((blinkCycle - 3.74) / 0.16) * Math.PI) : 0;

    morphMeshesRef.current.forEach(({ mesh, lowerDict }) => {
      const inf = mesh.morphTargetInfluences;
      ['mouthsmile', 'mouthsmileleft', 'mouthsmileright', 'smile'].forEach((k) => {
        if (lowerDict[k] !== undefined) inf[lowerDict[k]] = state.smile;
      });
      ['jawopen', 'mouthopen'].forEach((k) => {
        if (lowerDict[k] !== undefined) inf[lowerDict[k]] = state.surprise * 0.35;
      });
      ['eyeblinkleft', 'eyeblinkright', 'eyesclosed', 'blink'].forEach((k) => {
        if (lowerDict[k] !== undefined) inf[lowerDict[k]] = blinkVal;
      });
    });
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.36, 18]} />
        <meshBasicMaterial color="#020308" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <group position={[0, fitTransform.offsetY, 0]} scale={fitTransform.scale}>
        <primitive object={cloned} />
      </group>
      {isAshis && (
        <group position={[0.08, 0.92, 0.42]}>
          <ProposalRingBox openAmountRef={ringOpenRef} visibleRef={ringVisibleRef} />
        </group>
      )}
    </group>
  );
}

/**
 * Anatomically Contoured Human Hand (palm + thumb + tapered fingers)
 */
function SculptedHand({ skinMat, isLeft, scale = 1 }) {
  const thumbX = isLeft ? 0.022 : -0.022;
  return (
    <group scale={scale}>
      {/* Palm */}
      <mesh castShadow scale={[0.85, 1.15, 0.45]}>
        <sphereGeometry args={[0.028, 10, 10]} />
        <primitive object={skinMat} attach="material" />
      </mesh>
      {/* Thumb */}
      <mesh position={[thumbX, -0.012, 0.012]} rotation={[0.3, 0, isLeft ? -0.55 : 0.55]}>
        <capsuleGeometry args={[0.007, 0.024, 4, 6]} />
        <primitive object={skinMat} attach="material" />
      </mesh>
      {/* Four Natural Fingers */}
      {[-0.014, -0.005, 0.005, 0.014].map((fx, i) => (
        <mesh key={i} position={[fx, -0.044 + Math.abs(i - 1.5) * 0.004, 0.004]} rotation={[0.12, 0, 0]}>
          <capsuleGeometry args={[0.0052, 0.032 - Math.abs(i - 1.5) * 0.004, 4, 6]} />
          <primitive object={skinMat} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Sculpted Anatomical Stand-In Human Character with contoured limbs (calves, forearms, jaw/chin),
 * painted face/stubble shading texture, ears, articulated hands, dress shoes/heels,
 * smooth flowing hair tubes, blinking, breathing, and natural poses.
 */
function ArticulatedHumanCharacter({ isAshis, poseStateRef, ringOpenRef, ringVisibleRef }) {
  const rootRef = useRef();
  const hipsRef = useRef();
  const spineRef = useRef();
  const chestRef = useRef();
  const headRef = useRef();
  const leftArmRef = useRef();
  const leftForeArmRef = useRef();
  const rightArmRef = useRef();
  const rightForeArmRef = useRef();
  const leftThighRef = useRef();
  const leftShinRef = useRef();
  const rightThighRef = useRef();
  const rightShinRef = useRef();
  const smileRef = useRef();
  const browLeftRef = useRef();
  const browRightRef = useRef();
  const hairBackRef = useRef();
  const hairLeftRef = useRef();
  const hairRightRef = useRef();
  const skirtRef = useRef();
  const eyelidLeftRef = useRef();
  const eyelidRightRef = useRef();

  const skinMaps = useMemo(() => getSkinPoreTextures(), []);
  const faceSkinTex = useMemo(() => getFaceSkinTexture(isAshis), [isAshis]);
  const jacketMaps = useMemo(
    () => (isAshis ? getFabricTextures('#1b253d', null, 4, 4) : getFabricTextures('#15151f', null, 4, 4)),
    [isAshis]
  );
  const dressMaps = useMemo(
    () => (!isAshis ? getFabricTextures('#e6dfd6', '#272630', 5, 3) : getFabricTextures('#151b2b', null, 3, 4)),
    [isAshis]
  );

  // Sculpted anatomical Lathe geometries
  const geos = useMemo(() => {
    // Anatomically tapered torso (waist -> ribcage -> shoulders)
    const torsoPts = isAshis
      ? [
          new THREE.Vector2(0.12, 0.0),
          new THREE.Vector2(0.114, 0.09),
          new THREE.Vector2(0.132, 0.2),
          new THREE.Vector2(0.156, 0.31),
          new THREE.Vector2(0.145, 0.36),
        ]
      : [
          new THREE.Vector2(0.11, 0.0),
          new THREE.Vector2(0.088, 0.1),
          new THREE.Vector2(0.115, 0.22),
          new THREE.Vector2(0.125, 0.3),
          new THREE.Vector2(0.11, 0.35),
        ];
    const torsoGeo = new THREE.LatheGeometry(torsoPts, 24);

    // Sculpted human head/jawline profile (chin taper at bottom, cranium dome at top)
    const headPts = [
      new THREE.Vector2(0.0, -0.122),
      new THREE.Vector2(0.044, -0.11),
      new THREE.Vector2(0.078, -0.068),
      new THREE.Vector2(0.098, -0.01),
      new THREE.Vector2(0.105, 0.04),
      new THREE.Vector2(0.092, 0.095),
      new THREE.Vector2(0.052, 0.125),
      new THREE.Vector2(0.0, 0.132),
    ];
    const headGeo = new THREE.LatheGeometry(headPts, 28);
    // Slightly flatten front-back vs side-side for natural human skull proportions
    headGeo.scale(0.92, 1.0, 1.02);

    // Tapered thigh & calf-shin geometries (anatomical muscle curve, not pipe cylinders!)
    const thighPts = isAshis
      ? [
          new THREE.Vector2(0.048, -0.2),
          new THREE.Vector2(0.058, -0.06),
          new THREE.Vector2(0.07, 0.12),
          new THREE.Vector2(0.068, 0.2),
        ]
      : [
          new THREE.Vector2(0.04, -0.2),
          new THREE.Vector2(0.049, -0.06),
          new THREE.Vector2(0.06, 0.12),
          new THREE.Vector2(0.058, 0.2),
        ];
    const thighGeo = new THREE.LatheGeometry(thighPts, 16);

    const shinPts = isAshis
      ? [
          new THREE.Vector2(0.036, -0.2),
          new THREE.Vector2(0.042, -0.08),
          new THREE.Vector2(0.054, 0.06),
          new THREE.Vector2(0.048, 0.2),
        ]
      : [
          new THREE.Vector2(0.028, -0.2),
          new THREE.Vector2(0.034, -0.08),
          new THREE.Vector2(0.044, 0.06),
          new THREE.Vector2(0.038, 0.2),
        ];
    const shinGeo = new THREE.LatheGeometry(shinPts, 16);

    const foreArmPts = isAshis
      ? [
          new THREE.Vector2(0.025, -0.12),
          new THREE.Vector2(0.032, -0.02),
          new THREE.Vector2(0.039, 0.08),
          new THREE.Vector2(0.036, 0.12),
        ]
      : [
          new THREE.Vector2(0.02, -0.12),
          new THREE.Vector2(0.026, -0.02),
          new THREE.Vector2(0.031, 0.08),
          new THREE.Vector2(0.029, 0.12),
        ];
    const foreArmGeo = new THREE.LatheGeometry(foreArmPts, 14);

    let skirtGeo = null;
    if (!isAshis) {
      const sPts = [
        new THREE.Vector2(0.24, -0.45),
        new THREE.Vector2(0.19, -0.24),
        new THREE.Vector2(0.142, -0.06),
        new THREE.Vector2(0.118, 0.02),
      ];
      skirtGeo = new THREE.LatheGeometry(sPts, 28);
    }

    // Smooth curved hair strand geometry for Kirti
    let hairStrandGeo = null;
    if (!isAshis) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.04, 0),
        new THREE.Vector3(0, -0.1, -0.02),
        new THREE.Vector3(0.015, -0.26, -0.03),
        new THREE.Vector3(0.005, -0.4, -0.01),
      ]);
      hairStrandGeo = new THREE.TubeGeometry(curve, 16, 0.025, 8, false);
    }

    return { torsoGeo, headGeo, thighGeo, shinGeo, foreArmGeo, skirtGeo, hairStrandGeo };
  }, [isAshis]);

  const palette = useMemo(
    () =>
      isAshis
        ? {
            skin: '#c7906c',
            hair: '#141419',
            shirt: '#dde8e4',
            shoes: '#1a1210',
            accent: '#e2bd6d',
          }
        : {
            skin: '#d19d7a',
            hair: '#100f15',
            shoes: '#2a1820',
          },
    [isAshis]
  );

  const skinMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.skin,
        normalMap: skinMaps.normalMap,
        normalScale: new THREE.Vector2(0.25, 0.25),
        roughnessMap: skinMaps.roughnessMap,
        roughness: 0.52,
        metalness: 0.04,
      }),
    [palette.skin, skinMaps]
  );

  const hairMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: palette.hair,
        roughness: 0.36,
        metalness: 0.14,
      }),
    [palette.hair]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const s = poseStateRef.current;

    const mode = s.mode;
    const phase = s.walkPhase;
    const breath = Math.sin(t * 2.1 + (isAshis ? 0 : 1.2)) * 0.012;
    const windGust = Math.sin(t * 1.55 + (isAshis ? 0 : 0.7)) * 0.035 + Math.cos(t * 2.6) * 0.015;

    let hipsY = isAshis ? 0.94 : 0.89;
    let spineX = 0.02 + breath * 0.5;
    let headY = s.lookYaw;
    let headX = s.lookPitch + breath;

    let lThighX = 0;
    let rThighX = 0;
    let lShinX = 0.04;
    let rShinX = 0.04;

    let lArmX = 0.08;
    let rArmX = 0.08;
    let lArmZ = isAshis ? 0.13 : 0.11;
    let rArmZ = isAshis ? -0.13 : -0.11;
    let lForeX = -0.22;
    let rForeX = -0.22;

    if (mode === 'walk') {
      const stride = Math.sin(phase);
      const liftL = Math.max(0, -Math.cos(phase));
      const liftR = Math.max(0, Math.cos(phase));
      hipsY += Math.abs(Math.sin(phase)) * 0.024;
      lThighX = stride * 0.4;
      rThighX = -stride * 0.4;
      lShinX = 0.08 + liftL * 0.5;
      rShinX = 0.08 + liftR * 0.5;
      lArmX = -stride * 0.26 + 0.08;
      rArmX = stride * 0.26 + 0.08;
      lForeX = -0.3 - Math.max(0, -stride) * 0.22;
      rForeX = -0.3 - Math.max(0, stride) * 0.22;
      spineX = 0.04;
    } else if (mode === 'sit') {
      hipsY = 0.52;
      lThighX = -1.48;
      rThighX = -1.48;
      lShinX = 1.48;
      rShinX = 1.48;
      spineX = -0.05 + Math.sin(t * 1.1) * 0.02;
      const g = Math.sin(t * 1.8 + (isAshis ? 0 : 1.7));
      lArmX = -0.58 + g * 0.12;
      rArmX = -0.62 - g * 0.14;
      lArmZ = 0.18;
      rArmZ = -0.18;
      lForeX = -0.95 + g * 0.18;
      rForeX = -0.92 - g * 0.2;
    } else if (mode === 'kneel' && isAshis) {
      hipsY = 0.56;
      lThighX = -1.35;
      lShinX = 1.42;
      rThighX = 0.28;
      rShinX = 1.38;
      spineX = 0.08;
      rArmX = -0.95;
      rArmZ = -0.12;
      rForeX = -0.58;
      lArmX = -0.65;
      lArmZ = 0.18;
      lForeX = -0.72;
    } else if (mode === 'surprisedHappy' && !isAshis) {
      lArmX = -0.92;
      rArmX = -0.92;
      lArmZ = 0.26;
      rArmZ = -0.26;
      lForeX = -1.45;
      rForeX = -1.45;
      headX -= 0.06;
      spineX = -0.04;
    } else if (mode === 'hug') {
      spineX = 0.08;
      lArmX = -0.82;
      rArmX = -0.82;
      lArmZ = -0.16;
      rArmZ = 0.16;
      lForeX = -0.85;
      rForeX = -0.85;
    } else if (mode === 'celebrate') {
      const sway = Math.sin(t * 2.2 + (isAshis ? 0 : 0.8)) * 0.06;
      if (isAshis) {
        lArmX = -0.45 + sway;
        lArmZ = 0.35;
        lForeX = -0.8;
        rArmX = -0.2;
        rArmZ = -0.24;
      } else {
        rArmX = -0.52 - sway;
        rArmZ = -0.34;
        rForeX = -0.85;
        lArmX = -0.2;
        lArmZ = 0.24;
      }
      headX = -0.1;
    }

    const d = 0.14;
    if (hipsRef.current) hipsRef.current.position.y = lerp(hipsRef.current.position.y, hipsY, d);
    if (spineRef.current) spineRef.current.rotation.x = lerp(spineRef.current.rotation.x, spineX, d);
    if (chestRef.current) {
      chestRef.current.rotation.y = lerp(chestRef.current.rotation.y, s.chestYaw || 0, d);
      const bScale = 1 + Math.sin(t * 1.6 + (isAshis ? 0 : 0.9)) * 0.012;
      chestRef.current.scale.set(bScale, 1, bScale);
    }
    if (headRef.current) {
      headRef.current.rotation.y = lerp(headRef.current.rotation.y, headY, d);
      headRef.current.rotation.x = lerp(headRef.current.rotation.x, headX, d);
    }
    if (leftThighRef.current) leftThighRef.current.rotation.x = lerp(leftThighRef.current.rotation.x, lThighX, d);
    if (rightThighRef.current) rightThighRef.current.rotation.x = lerp(rightThighRef.current.rotation.x, rThighX, d);
    if (leftShinRef.current) leftShinRef.current.rotation.x = lerp(leftShinRef.current.rotation.x, lShinX, d);
    if (rightShinRef.current) rightShinRef.current.rotation.x = lerp(rightShinRef.current.rotation.x, rShinX, d);

    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = lerp(leftArmRef.current.rotation.x, lArmX, d);
      leftArmRef.current.rotation.z = lerp(leftArmRef.current.rotation.z, lArmZ, d);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = lerp(rightArmRef.current.rotation.x, rArmX, d);
      rightArmRef.current.rotation.z = lerp(rightArmRef.current.rotation.z, rArmZ, d);
    }
    if (leftForeArmRef.current) leftForeArmRef.current.rotation.x = lerp(leftForeArmRef.current.rotation.x, lForeX, d);
    if (rightForeArmRef.current) rightForeArmRef.current.rotation.x = lerp(rightForeArmRef.current.rotation.x, rForeX, d);

    if (hairBackRef.current) {
      hairBackRef.current.rotation.x = 0.08 + Math.abs(windGust) * 1.4 + (mode === 'walk' ? 0.08 : 0);
      hairBackRef.current.rotation.z = windGust * 0.9;
    }
    if (hairLeftRef.current) hairLeftRef.current.rotation.z = 0.06 + windGust * 0.85;
    if (hairRightRef.current) hairRightRef.current.rotation.z = -0.06 + windGust * 0.85;
    if (skirtRef.current) {
      skirtRef.current.rotation.z = windGust * 0.55;
      skirtRef.current.rotation.x = (mode === 'walk' ? 0.05 : 0) + Math.abs(windGust) * 0.4;
    }

    if (smileRef.current) {
      smileRef.current.scale.set(1 + s.smile * 0.26, 1 + s.smile * 0.35 + s.surprise * 0.5, 1);
    }
    if (browLeftRef.current && browRightRef.current) {
      const lift = s.surprise * 0.01 + s.smile * 0.004;
      browLeftRef.current.position.y = 0.044 + lift;
      browRightRef.current.position.y = 0.044 + lift;
    }

    const blinkCycle = (t + (isAshis ? 0 : 1.7)) % 3.9;
    const isBlinking = blinkCycle > 3.74;
    const blinkScaleY = isBlinking ? Math.sin(((blinkCycle - 3.74) / 0.16) * Math.PI) : 0.04;
    if (eyelidLeftRef.current && eyelidRightRef.current) {
      eyelidLeftRef.current.scale.y = Math.max(0.04, blinkScaleY);
      eyelidRightRef.current.scale.y = Math.max(0.04, blinkScaleY);
    }
  });

  const scaleFactor = isAshis ? 1.04 : 0.95;

  return (
    <group ref={rootRef} scale={scaleFactor}>
      {/* Fast Grounded Contact Shadow Disc (replaces heavy 3D shadow-map pass) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.36, 18]} />
        <meshBasicMaterial color="#020308" transparent opacity={0.42} depthWrite={false} />
      </mesh>
      <group ref={hipsRef} position={[0, isAshis ? 0.94 : 0.89, 0]}>
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[isAshis ? 0.125 : 0.118, 0.09, 10, 20]} />
          <meshStandardMaterial map={dressMaps.map} normalMap={dressMaps.normalMap} normalScale={[0.4, 0.4]} roughness={0.72} />
        </mesh>

        {!isAshis && geos.skirtGeo && (
          <mesh ref={skirtRef} geometry={geos.skirtGeo} position={[0, -0.02, 0]}>
            <meshStandardMaterial
              map={dressMaps.map}
              normalMap={dressMaps.normalMap}
              normalScale={[0.45, 0.45]}
              roughness={0.65}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        <group ref={spineRef} position={[0, 0.08, 0]}>
          <mesh geometry={geos.torsoGeo}>
            <meshStandardMaterial
              map={isAshis ? jacketMaps.map : dressMaps.map}
              normalMap={isAshis ? jacketMaps.normalMap : dressMaps.normalMap}
              normalScale={[0.4, 0.4]}
              roughness={0.62}
            />
          </mesh>

          <group ref={chestRef} position={[0, 0.32, 0]}>
            <mesh position={[0, 0.04, 0]}>
              <capsuleGeometry args={[isAshis ? 0.155 : 0.126, isAshis ? 0.14 : 0.11, 10, 22]} />
              <meshStandardMaterial map={jacketMaps.map} normalMap={jacketMaps.normalMap} roughness={0.56} />
            </mesh>
            {isAshis ? (
              <mesh position={[0, 0.05, 0.125]}>
                <coneGeometry args={[0.065, 0.18, 4]} />
                <meshStandardMaterial color={palette.shirt} roughness={0.52} />
              </mesh>
            ) : (
              <mesh position={[0, 0.02, 0.115]} rotation={[0.15, 0, 0]}>
                <torusGeometry args={[0.055, 0.012, 8, 20, Math.PI]} />
                <meshStandardMaterial color="#12121a" roughness={0.6} />
              </mesh>
            )}

            {/* Neck with subtle shoulder trapezius flare */}
            <mesh castShadow position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.045, 0.064, 0.14, 18]} />
              <primitive object={skinMaterial} attach="material" />
            </mesh>

            {/* Anatomically Contoured Head with Painted Skin/Blush/Stubble Shading */}
            <group ref={headRef} position={[0, 0.295, 0.01]}>
              <mesh geometry={geos.headGeo} rotation={[0, -Math.PI * 0.5, 0]}>
                <meshStandardMaterial
                  map={faceSkinTex}
                  normalMap={skinMaps.normalMap}
                  normalScale={[0.25, 0.25]}
                  roughnessMap={skinMaps.roughnessMap}
                  roughness={0.5}
                  metalness={0.04}
                />
              </mesh>

              {/* Sculpted Ears */}
              {[-1, 1].map((side) => (
                <mesh key={`ear-${side}`} position={[side * 0.095, 0.005, -0.005]} rotation={[0, side * 0.25, 0]} scale={[0.45, 1, 0.65]}>
                  <sphereGeometry args={[0.022, 10, 10]} />
                  <primitive object={skinMaterial} attach="material" />
                </mesh>
              ))}

              {/* Sculpted Nose Bridge & Tip */}
              <mesh position={[0, -0.006, 0.104]} rotation={[0.28, 0, 0]}>
                <capsuleGeometry args={[0.0095, 0.032, 6, 10]} />
                <primitive object={skinMaterial} attach="material" />
              </mesh>
              <mesh position={[0, -0.024, 0.108]}>
                <sphereGeometry args={[0.012, 10, 10]} />
                <primitive object={skinMaterial} attach="material" />
              </mesh>

              {/* Realistic Eyes with Cornea Gloss & Blinking Eyelids */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.034, 0.02, 0.092]}>
                  <mesh scale={[1.15, 0.72, 0.6]}>
                    <sphereGeometry args={[0.0135, 14, 14]} />
                    <meshPhysicalMaterial color="#f6f3ee" roughness={0.08} clearcoat={1} />
                  </mesh>
                  <mesh position={[0, 0, 0.0065]}>
                    <sphereGeometry args={[0.008, 14, 14]} />
                    <meshPhysicalMaterial color="#24150d" roughness={0.05} clearcoat={1} />
                  </mesh>
                  <mesh position={[0.0028, 0.0028, 0.0132]}>
                    <sphereGeometry args={[0.002, 6, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                  <mesh
                    ref={side < 0 ? eyelidLeftRef : eyelidRightRef}
                    position={[0, 0.004, 0.0085]}
                    scale={[1.25, 0.04, 0.75]}
                  >
                    <sphereGeometry args={[0.0135, 10, 10]} />
                    <primitive object={skinMaterial} attach="material" />
                  </mesh>
                </group>
              ))}

              {/* Curved Eyebrows */}
              <mesh ref={browLeftRef} position={[-0.034, 0.044, 0.094]} rotation={[0, 0.12, 0.08]}>
                <capsuleGeometry args={[0.0028, 0.024, 4, 8]} />
                <meshStandardMaterial color={palette.hair} roughness={0.85} />
              </mesh>
              <mesh ref={browRightRef} position={[0.034, 0.044, 0.094]} rotation={[0, -0.12, -0.08]}>
                <capsuleGeometry args={[0.0028, 0.024, 4, 8]} />
                <meshStandardMaterial color={palette.hair} roughness={0.85} />
              </mesh>

              {/* Soft Sculpted Lips */}
              <mesh ref={smileRef} position={[0, -0.05, 0.092]} rotation={[0.1, 0, Math.PI]}>
                <torusGeometry args={[0.017, 0.0045, 8, 16, Math.PI * 0.88]} />
                <meshStandardMaterial color={isAshis ? '#8a4a42' : '#a8444c'} roughness={0.32} />
              </mesh>

              {/* Layered Hair */}
              {isAshis ? (
                <group>
                  <mesh castShadow position={[0, 0.056, -0.01]} rotation={[-0.16, 0, 0]} scale={[1.01, 0.88, 1.04]}>
                    <sphereGeometry args={[0.11, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
                    <meshPhysicalMaterial color={palette.hair} roughness={0.46} clearcoat={0.2} />
                  </mesh>
                  {[-0.028, 0, 0.03].map((hx, idx) => (
                    <mesh
                      key={idx}
                      castShadow
                      position={[hx, 0.112, 0.032]}
                      rotation={[-0.45, 0.12 * (idx - 1), -0.15]}
                      scale={[0.8, 0.45, 0.9]}
                    >
                      <sphereGeometry args={[0.054, 12, 12]} />
                      <meshPhysicalMaterial color={palette.hair} roughness={0.46} clearcoat={0.22} />
                    </mesh>
                  ))}
                  {/* Neat Mustache */}
                  <mesh position={[0, -0.036, 0.098]} rotation={[0, 0, Math.PI]}>
                    <torusGeometry args={[0.018, 0.0038, 6, 14, Math.PI * 0.85]} />
                    <meshStandardMaterial color="#1a181c" roughness={0.85} />
                  </mesh>
                </group>
              ) : (
                <group>
                  <mesh castShadow position={[0, 0.05, -0.012]} scale={[1.02, 0.95, 1.04]}>
                    <sphereGeometry args={[0.112, 24, 22, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
                    <meshPhysicalMaterial color={palette.hair} roughness={0.36} clearcoat={0.28} />
                  </mesh>
                  {/* Smooth Curved Tube Hair Strands + Silver Stud Earrings */}
                  <group ref={hairLeftRef} position={[-0.092, 0.02, -0.005]}>
                    {geos.hairStrandGeo && (
                      <>
                        <mesh geometry={geos.hairStrandGeo} castShadow>
                          <meshPhysicalMaterial color={palette.hair} roughness={0.35} clearcoat={0.28} />
                        </mesh>
                        <mesh geometry={geos.hairStrandGeo} position={[0.01, -0.01, -0.025]} castShadow>
                          <meshPhysicalMaterial color={palette.hair} roughness={0.35} clearcoat={0.28} />
                        </mesh>
                      </>
                    )}
                    <mesh position={[-0.008, -0.028, 0.015]}>
                      <sphereGeometry args={[0.0075, 10, 10]} />
                      <meshStandardMaterial color="#eef4ff" metalness={0.96} roughness={0.08} />
                    </mesh>
                  </group>
                  <group ref={hairRightRef} position={[0.092, 0.02, -0.005]}>
                    {geos.hairStrandGeo && (
                      <>
                        <mesh geometry={geos.hairStrandGeo} castShadow scale={[-1, 1, 1]}>
                          <meshPhysicalMaterial color={palette.hair} roughness={0.35} clearcoat={0.28} />
                        </mesh>
                        <mesh geometry={geos.hairStrandGeo} position={[-0.01, -0.01, -0.025]} castShadow scale={[-1, 1, 1]}>
                          <meshPhysicalMaterial color={palette.hair} roughness={0.35} clearcoat={0.28} />
                        </mesh>
                      </>
                    )}
                    <mesh position={[0.008, -0.028, 0.015]}>
                      <sphereGeometry args={[0.0075, 10, 10]} />
                      <meshStandardMaterial color="#eef4ff" metalness={0.96} roughness={0.08} />
                    </mesh>
                  </group>
                  <group ref={hairBackRef} position={[0, 0.01, -0.082]}>
                    {[-0.045, -0.015, 0.015, 0.045].map((hx, k) => (
                      <mesh key={k} geometry={geos.hairStrandGeo} position={[hx, 0, 0]} castShadow>
                        <meshPhysicalMaterial color={palette.hair} roughness={0.35} clearcoat={0.28} />
                      </mesh>
                    ))}
                  </group>
                </group>
              )}
            </group>

            {/* Left Arm + Sculpted Forearm + Articulated Human Hand */}
            <group ref={leftArmRef} position={[isAshis ? -0.205 : -0.165, 0.06, 0]}>
              <mesh castShadow position={[0, -0.13, 0]}>
                <capsuleGeometry args={[isAshis ? 0.044 : 0.034, 0.22, 8, 14]} />
                <meshStandardMaterial map={jacketMaps.map} normalMap={jacketMaps.normalMap} roughness={0.62} />
              </mesh>
              <group ref={leftForeArmRef} position={[0, -0.27, 0]}>
                <mesh geometry={geos.foreArmGeo} castShadow position={[0, -0.12, 0]}>
                  <primitive object={skinMaterial} attach="material" />
                </mesh>
                <group position={[0, -0.25, 0.005]}>
                  <SculptedHand skinMat={skinMaterial} isLeft={true} scale={isAshis ? 1 : 0.88} />
                </group>
              </group>
            </group>

            {/* Right Arm + Watch + Sculpted Forearm + Articulated Human Hand + Ring Box */}
            <group ref={rightArmRef} position={[isAshis ? 0.205 : 0.165, 0.06, 0]}>
              <mesh castShadow position={[0, -0.13, 0]}>
                <capsuleGeometry args={[isAshis ? 0.044 : 0.034, 0.22, 8, 14]} />
                <meshStandardMaterial map={jacketMaps.map} normalMap={jacketMaps.normalMap} roughness={0.62} />
              </mesh>
              <group ref={rightForeArmRef} position={[0, -0.27, 0]}>
                <mesh geometry={geos.foreArmGeo} castShadow position={[0, -0.12, 0]}>
                  <primitive object={skinMaterial} attach="material" />
                </mesh>
                {isAshis && (
                  <mesh position={[0, -0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.028, 0.006, 8, 18]} />
                    <meshStandardMaterial color={palette.accent} metalness={0.94} roughness={0.16} />
                  </mesh>
                )}
                <group position={[0, -0.25, 0.005]}>
                  <SculptedHand skinMat={skinMaterial} isLeft={false} scale={isAshis ? 1 : 0.88} />
                </group>
                {isAshis && (
                  <group position={[-0.04, -0.27, 0.06]} rotation={[0.25, -0.2, 0]}>
                    <ProposalRingBox openAmountRef={ringOpenRef} visibleRef={ringVisibleRef} />
                  </group>
                )}
              </group>
            </group>
          </group>
        </group>

        {/* Left & Right Contoured Thighs, Calves & Dress Shoes */}
        <group ref={leftThighRef} position={[-0.092, -0.05, 0]}>
          <mesh geometry={geos.thighGeo} castShadow position={[0, -0.2, 0]}>
            <meshStandardMaterial color={isAshis ? '#ffffff' : palette.skin} map={isAshis ? dressMaps.map : null} roughness={0.6} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.42, 0]}>
            <mesh geometry={geos.shinGeo} castShadow position={[0, -0.2, 0]}>
              <meshStandardMaterial color={isAshis ? '#ffffff' : palette.skin} map={isAshis ? dressMaps.map : null} roughness={0.55} />
            </mesh>
            <group position={[0, -0.42, 0.04]}>
              <mesh castShadow scale={[0.9, 0.62, 1.85]}>
                <sphereGeometry args={[0.044, 12, 12]} />
                <meshStandardMaterial color={palette.shoes} roughness={0.28} metalness={0.2} />
              </mesh>
              <mesh castShadow position={[0, -0.015, -0.048]}>
                <boxGeometry args={[0.05, 0.03, 0.05]} />
                <meshStandardMaterial color={palette.shoes} roughness={0.3} />
              </mesh>
            </group>
          </group>
        </group>

        <group ref={rightThighRef} position={[0.092, -0.05, 0]}>
          <mesh geometry={geos.thighGeo} castShadow position={[0, -0.2, 0]}>
            <meshStandardMaterial color={isAshis ? '#ffffff' : palette.skin} map={isAshis ? dressMaps.map : null} roughness={0.6} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.42, 0]}>
            <mesh geometry={geos.shinGeo} castShadow position={[0, -0.2, 0]}>
              <meshStandardMaterial color={isAshis ? '#ffffff' : palette.skin} map={isAshis ? dressMaps.map : null} roughness={0.55} />
            </mesh>
            <group position={[0, -0.42, 0.04]}>
              <mesh castShadow scale={[0.9, 0.62, 1.85]}>
                <sphereGeometry args={[0.044, 12, 12]} />
                <meshStandardMaterial color={palette.shoes} roughness={0.28} metalness={0.2} />
              </mesh>
              <mesh castShadow position={[0, -0.015, -0.048]}>
                <boxGeometry args={[0.05, 0.03, 0.05]} />
                <meshStandardMaterial color={palette.shoes} roughness={0.3} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export function CoupleDirector({ onCustomModelsDetected }) {
  const ashisGroupRef = useRef();
  const kirtiGroupRef = useRef();
  const coupleLightRef = useRef();
  const [hasAshisGlb, setHasAshisGlb] = useState(false);
  const [hasKirtiGlb, setHasKirtiGlb] = useState(false);

  const ashisPoseRef = useRef({
    mode: 'walk',
    walkPhase: 0,
    lookYaw: 0.25,
    lookPitch: 0,
    chestYaw: 0,
    smile: 0.8,
    surprise: 0,
  });
  const kirtiPoseRef = useRef({
    mode: 'walk',
    walkPhase: 0,
    lookYaw: -0.25,
    lookPitch: 0,
    chestYaw: 0,
    smile: 0.85,
    surprise: 0,
  });

  const ringOpenRef = useRef(0);
  const ringVisibleRef = useRef(false);
  const walkAccumulatorRef = useRef(0);
  const lastStepHalfRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetch('/models/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then(async (manifest) => {
        if (!active || !manifest) return;
        const [a, k] = await Promise.all([
          manifest.ashis ? checkBinaryAssetExists('/models/ashis.glb', 'glb') : false,
          manifest.kirti ? checkBinaryAssetExists('/models/kirti.glb', 'glb') : false,
        ]);
        if (!active) return;
        setHasAshisGlb(a);
        setHasKirtiGlb(k);
        if (onCustomModelsDetected) onCustomModelsDetected({ ashis: a, kirti: k });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [onCustomModelsDetected]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const p = journeyRuntime.progress;
    const vel = Math.abs(journeyRuntime.velocity);
    const acceptTime = journeyRuntime.proposalAccepted ? t - journeyRuntime.proposalCelebrationTime : 0;

    const isWalkingScene = p >= 0.13 && p < 0.51;
    const walkSpeed = isWalkingScene ? Math.max(2.6, Math.min(8.5, 2.2 + vel * 95)) : 3.0;
    walkAccumulatorRef.current += delta * walkSpeed;

    const curStepHalf = Math.floor(walkAccumulatorRef.current / Math.PI);
    const activeModeIsWalk = isWalkingScene || (p >= 0.68 && p < 0.75);
    if (activeModeIsWalk && curStepHalf !== lastStepHalfRef.current) {
      lastStepHalfRef.current = curStepHalf;
      const surface = p < 0.33 ? 'earth' : p < 0.51 ? 'wood' : 'stone';
      audioEngine.playFootstep(surface);
    }

    const visibleCouple = p >= 0.1;
    if (ashisGroupRef.current) ashisGroupRef.current.visible = visibleCouple;
    if (kirtiGroupRef.current) kirtiGroupRef.current.visible = visibleCouple;
    if (!visibleCouple) return;

    let ax = -0.36;
    let ay = 0;
    let az = -26;
    let aRotY = Math.PI;

    let kx = 0.36;
    let ky = 0;
    let kz = -26;
    let kRotY = Math.PI;

    ringVisibleRef.current = false;
    ringOpenRef.current = 0;

    if (p < 0.33) {
      const local = smoothstep(0.14, 0.325, p);
      const z = lerp(-24, -68, local);
      const sway = Math.sin(local * Math.PI * 2) * 0.4;
      ax = -0.36 + sway;
      kx = 0.36 + sway;
      az = z;
      kz = z + 0.08;
      aRotY = Math.PI + 0.15;
      kRotY = Math.PI - 0.15;

      const glance = Math.sin(t * 0.85) * 0.25 + 0.25;
      ashisPoseRef.current = {
        mode: 'walk',
        walkPhase: walkAccumulatorRef.current,
        lookYaw: glance,
        lookPitch: 0,
        chestYaw: 0.08,
        smile: 0.9,
        surprise: 0,
      };
      kirtiPoseRef.current = {
        mode: 'walk',
        walkPhase: walkAccumulatorRef.current + 0.2,
        lookYaw: -glance,
        lookPitch: 0,
        chestYaw: -0.08,
        smile: 0.95,
        surprise: 0,
      };
    } else if (p < 0.51) {
      const local = smoothstep(0.33, 0.505, p);
      const z = lerp(-74, -120, local);
      const bridgeU = clamp01((z - -81) / (-113 - -81));
      const archY = Math.sin(bridgeU * Math.PI) * 2.15 * (z <= -81 && z >= -113 ? 1 : 0);

      ax = -0.34;
      kx = 0.34;
      ay = archY;
      ky = archY;
      az = z;
      kz = z + 0.05;
      aRotY = Math.PI + 0.1;
      kRotY = Math.PI - 0.1;

      const glance = 0.22 + Math.sin(t * 0.9) * 0.2;
      ashisPoseRef.current = {
        mode: 'walk',
        walkPhase: walkAccumulatorRef.current,
        lookYaw: glance,
        lookPitch: 0.04,
        chestYaw: 0.06,
        smile: 0.85,
        surprise: 0,
      };
      kirtiPoseRef.current = {
        mode: 'walk',
        walkPhase: walkAccumulatorRef.current + 0.25,
        lookYaw: -glance,
        lookPitch: 0.04,
        chestYaw: -0.06,
        smile: 0.92,
        surprise: 0,
      };
    } else if (p < 0.68) {
      const walkToTable = smoothstep(0.51, 0.545, p);
      ay = lerp(0, 0.14, walkToTable);
      ky = lerp(0, 0.14, walkToTable);
      ax = lerp(-0.34, -0.92, walkToTable);
      kx = lerp(0.34, 0.92, walkToTable);
      az = lerp(-120, -152, walkToTable);
      kz = lerp(-120, -152, walkToTable);
      aRotY = lerp(Math.PI, Math.PI * 0.5, walkToTable);
      kRotY = lerp(Math.PI, -Math.PI * 0.5, walkToTable);
      const isSeated = walkToTable >= 0.9;

      ashisPoseRef.current = {
        mode: isSeated ? 'sit' : 'walk',
        walkPhase: walkAccumulatorRef.current,
        lookYaw: isSeated ? Math.sin(t * 0.7) * 0.08 : 0.15,
        lookPitch: 0.04,
        chestYaw: 0,
        smile: 0.92,
        surprise: 0,
      };
      kirtiPoseRef.current = {
        mode: isSeated ? 'sit' : 'walk',
        walkPhase: walkAccumulatorRef.current + 0.2,
        lookYaw: isSeated ? -Math.sin(t * 0.7) * 0.08 : -0.15,
        lookPitch: 0.04,
        chestYaw: 0,
        smile: 0.96,
        surprise: 0,
      };
    } else if (p < 0.85) {
      const enterRooftop = smoothstep(0.68, 0.715, p);
      const local = smoothstep(0.715, 0.825, p);
      const walkApproach = smoothstep(0.0, 0.44, local);
      const kneelPhase = smoothstep(0.46, 0.7, local);
      const ringOpen = smoothstep(0.62, 0.86, local);

      if (enterRooftop < 0.99) {
        kx = lerp(0.92, 0.65, enterRooftop);
        ky = lerp(0.14, 0.22, enterRooftop);
        kz = lerp(-152, -205, enterRooftop);
        kRotY = lerp(-Math.PI * 0.5, -Math.PI * 0.5 + 0.15, enterRooftop);

        ax = lerp(-0.92, -3.6, enterRooftop);
        ay = lerp(0.14, 0.22, enterRooftop);
        az = lerp(-152, -201.5, enterRooftop);
        aRotY = lerp(Math.PI * 0.5, Math.PI, enterRooftop);

        ashisPoseRef.current = {
          mode: 'walk',
          walkPhase: walkAccumulatorRef.current,
          lookYaw: 0.1,
          lookPitch: 0,
          chestYaw: 0,
          smile: 0.85,
          surprise: 0,
        };
        kirtiPoseRef.current = {
          mode: 'walk',
          walkPhase: walkAccumulatorRef.current + 0.2,
          lookYaw: -0.1,
          lookPitch: 0,
          chestYaw: 0,
          smile: 0.88,
          surprise: 0,
        };
      } else {
        kx = 0.65;
        ky = 0.22;
        kz = -205;
        kRotY = -Math.PI * 0.5 + 0.15;

        ax = lerp(-3.6, -0.45, walkApproach);
        ay = 0.22;
        az = lerp(-201.5, -205, walkApproach);
        aRotY = Math.PI * 0.5 - 0.1;

        if (journeyRuntime.proposalAccepted) {
          const rise = smoothstep(0, 1.4, acceptTime);
          const embrace = smoothstep(1.4, 3.2, acceptTime);
          ax = lerp(-0.45, 0.08, rise);
          kx = lerp(0.65, 0.48, rise);
          aRotY = lerp(Math.PI * 0.5 - 0.1, Math.PI * 0.45, embrace);
          kRotY = lerp(-Math.PI * 0.5 + 0.15, -Math.PI * 0.45, embrace);
          ashisPoseRef.current = {
            mode: embrace > 0.35 ? 'hug' : rise > 0.45 ? 'celebrate' : 'kneel',
            walkPhase: 0,
            lookYaw: 0.08,
            lookPitch: -0.02,
            chestYaw: 0,
            smile: 1.0,
            surprise: 0,
          };
          kirtiPoseRef.current = {
            mode: embrace > 0.35 ? 'hug' : rise > 0.45 ? 'celebrate' : 'surprisedHappy',
            walkPhase: 0,
            lookYaw: -0.08,
            lookPitch: -0.02,
            chestYaw: 0,
            smile: 1.0,
            surprise: 0.15,
          };
          ringVisibleRef.current = rise < 0.65;
          ringOpenRef.current = 1;
        } else if (walkApproach < 0.98) {
          ashisPoseRef.current = {
            mode: 'walk',
            walkPhase: walkApproach * Math.PI * 6,
            lookYaw: 0,
            lookPitch: 0,
            chestYaw: 0,
            smile: 0.75,
            surprise: 0,
          };
          kirtiPoseRef.current = {
            mode: 'standWait',
            walkPhase: 0,
            lookYaw: -0.12,
            lookPitch: 0,
            chestYaw: 0,
            smile: 0.8,
            surprise: 0,
          };
        } else {
          ashisPoseRef.current = {
            mode: kneelPhase > 0.2 ? 'kneel' : 'standWait',
            walkPhase: 0,
            lookYaw: 0,
            lookPitch: -0.22 * kneelPhase,
            chestYaw: 0,
            smile: 0.95,
            surprise: 0,
          };
          kirtiPoseRef.current = {
            mode: ringOpen > 0.25 ? 'surprisedHappy' : 'standWait',
            walkPhase: 0,
            lookYaw: 0,
            lookPitch: 0.14 * kneelPhase,
            chestYaw: 0,
            smile: 1.0,
            surprise: ringOpen,
          };
          ringVisibleRef.current = kneelPhase > 0.35;
          ringOpenRef.current = ringOpen;
        }
      }
    } else {
      const walkToStage = smoothstep(0.85, 0.89, p);
      ax = lerp(-0.25, -0.32, walkToStage);
      kx = lerp(0.35, 0.32, walkToStage);
      ay = lerp(0.22, 0.35, walkToStage);
      ky = ay;
      az = lerp(-205, -255.2, walkToStage);
      kz = az;
      aRotY = lerp(Math.PI, 0.2, smoothstep(0.75, 1.0, walkToStage));
      kRotY = lerp(Math.PI, -0.2, smoothstep(0.75, 1.0, walkToStage));
      const arrivedStage = walkToStage >= 0.94;

      ashisPoseRef.current = {
        mode: arrivedStage ? 'celebrate' : 'walk',
        walkPhase: walkAccumulatorRef.current,
        lookYaw: 0.12,
        lookPitch: arrivedStage ? -0.12 : 0,
        chestYaw: 0,
        smile: 1.0,
        surprise: 0,
      };
      kirtiPoseRef.current = {
        mode: arrivedStage ? 'celebrate' : 'walk',
        walkPhase: walkAccumulatorRef.current + 0.2,
        lookYaw: -0.12,
        lookPitch: arrivedStage ? -0.12 : 0,
        chestYaw: 0,
        smile: 1.0,
        surprise: 0,
      };
    }

    if (ashisGroupRef.current) {
      const rate = 1 - Math.exp(-8.5 * delta);
      ashisGroupRef.current.position.set(
        lerp(ashisGroupRef.current.position.x, ax, rate),
        lerp(ashisGroupRef.current.position.y, ay, rate),
        lerp(ashisGroupRef.current.position.z, az, rate)
      );
      ashisGroupRef.current.rotation.y = lerp(ashisGroupRef.current.rotation.y, aRotY, rate);
    }
    if (kirtiGroupRef.current) {
      const rate = 1 - Math.exp(-8.5 * delta);
      kirtiGroupRef.current.position.set(
        lerp(kirtiGroupRef.current.position.x, kx, rate),
        lerp(kirtiGroupRef.current.position.y, ky, rate),
        lerp(kirtiGroupRef.current.position.z, kz, rate)
      );
      kirtiGroupRef.current.rotation.y = lerp(kirtiGroupRef.current.rotation.y, kRotY, rate);
    }
    if (coupleLightRef.current) {
      coupleLightRef.current.position.set((ax + kx) * 0.5, (ay + ky) * 0.5 + 2.1, (az + kz) * 0.5 + 2.4);
    }
  });

  return (
    <group>
      <pointLight ref={coupleLightRef} color="#ffe8d6" intensity={4.6} distance={10} />
      <group ref={ashisGroupRef} position={[-0.36, 0, -24]}>
        {hasAshisGlb ? (
          <GltfRiggedCharacter
            url="/models/ashis.glb"
            poseStateRef={ashisPoseRef}
            isAshis={true}
            ringOpenRef={ringOpenRef}
            ringVisibleRef={ringVisibleRef}
          />
        ) : (
          <ArticulatedHumanCharacter
            isAshis={true}
            poseStateRef={ashisPoseRef}
            ringOpenRef={ringOpenRef}
            ringVisibleRef={ringVisibleRef}
          />
        )}
      </group>
      <group ref={kirtiGroupRef} position={[0.36, 0, -24]}>
        {hasKirtiGlb ? (
          <GltfRiggedCharacter
            url="/models/kirti.glb"
            poseStateRef={kirtiPoseRef}
            isAshis={false}
            ringOpenRef={ringOpenRef}
            ringVisibleRef={ringVisibleRef}
          />
        ) : (
          <ArticulatedHumanCharacter
            isAshis={false}
            poseStateRef={kirtiPoseRef}
            ringOpenRef={ringOpenRef}
            ringVisibleRef={ringVisibleRef}
          />
        )}
      </group>
    </group>
  );
}

export { createHeartGeometry };
