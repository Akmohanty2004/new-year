import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getBarkTextures, getGroundTerrainTextures, getLeafTexture } from '../../utils/pbrTextures';

/**
 * Shared terrain elevation function: flat along the central pathway (|x| < 1.85),
 * smoothly rising into natural rolling woodland banks on either side.
 */
export function getTerrainHeight(x, z) {
  const absX = Math.abs(x);
  const pathMask = Math.max(0, Math.min(1, (absX - 1.85) / 3.8));
  const smoothMask = pathMask * pathMask * (3 - 2 * pathMask);
  const hills =
    Math.sin(x * 0.22 + z * 0.14) * 0.55 +
    Math.cos(x * 0.45 - z * 0.28) * 0.28 +
    Math.sin(z * 0.09) * 0.35;
  return smoothMask * (0.38 + hills * 0.75);
}

export function UndulatingTerrain({ zCenter = -4, width = 76, length = 54 }) {
  const terrainMaps = useMemo(() => getGroundTerrainTextures(12), []);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(width, length, 64, 48);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i) + zCenter;
      pos.setY(i, getTerrainHeight(vx, vz));
    }
    geo.computeVertexNormals();
    return geo;
  }, [zCenter, width, length]);

  return (
    <mesh geometry={geometry} position={[0, 0, zCenter]} receiveShadow>
      <meshStandardMaterial
        map={terrainMaps.map}
        normalMap={terrainMaps.normalMap}
        normalScale={[0.85, 0.85]}
        roughnessMap={terrainMaps.roughnessMap}
        roughness={0.95}
      />
    </mesh>
  );
}

/**
 * 5,000+ GPU-wind-animated individual grass blades over undulating terrain in 1 draw call.
 */
export function WindGrassField({ zMin = -72, zMax = 16, count = 4800 }) {
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  const bladeGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.028, 0.34, 3, 3);
    geo.translate(0, 0.17, 0);
    return geo;
  }, []);

  const windMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.78,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    mat.userData.uTime = { value: 0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = mat.userData.uTime;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hFrac = clamp(position.y / 0.34, 0.0, 1.0);
          vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float gust = sin(uTime * 1.9 + instPos.x * 0.45 + instPos.z * 0.35) * 0.11
                     + cos(uTime * 3.3 + instPos.x * 1.1) * 0.04;
          transformed.x += gust * hFrac * hFrac;
          transformed.z += gust * 0.55 * hFrac * hFrac;`
        );
    };
    return mat;
  }, []);

  useLayoutEffect(() => {
    let placed = 0;
    let seed = 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    while (placed < count) {
      const side = rand() > 0.5 ? 1 : -1;
      const x = side * (1.75 + rand() * 16.5);
      const z = zMin + rand() * (zMax - zMin);
      const y = getTerrainHeight(x, z);
      const hScale = 0.65 + rand() * 0.95;

      dummy.position.set(x, y - 0.02, z);
      dummy.rotation.set((rand() - 0.5) * 0.18, rand() * Math.PI * 2, (rand() - 0.5) * 0.18);
      dummy.scale.set(0.85 + rand() * 0.4, hScale, 0.85 + rand() * 0.4);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(placed, dummy.matrix);

      const g = 0.28 + rand() * 0.22;
      colorObj.setRGB(g * 0.45, g * 1.05, g * 0.52);
      meshRef.current.setColorAt(placed, colorObj);
      placed++;
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [count, zMin, zMax, dummy, colorObj]);

  useFrame(({ clock }) => {
    windMat.userData.uTime.value = clock.getElapsedTime();
  });

  return <instancedMesh ref={meshRef} args={[bladeGeo, windMat, count]} receiveShadow />;
}

/**
 * Generates unique branching natural trees (flared roots, curved trunks, primary & secondary limbs)
 * plus thousands of individual alpha-masked leaf/blossom cards swaying with GPU wind turbulence.
 */
export function NaturalBranchingTrees({ specs, tint = 'forest', isSakura = false }) {
  const barkMaps = useMemo(() => getBarkTextures(tint, 2, 4), [tint]);
  const leafTex = useMemo(() => getLeafTexture(isSakura), [isSakura]);
  const leavesRef = useRef();

  const { mergedWoodGeo, leafPlacements } = useMemo(() => {
    const woodGeos = [];
    const leaves = [];

    const addLimb = (start, end, rBottom, rTop, radialSegs = 7) => {
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      if (len < 0.05) return;
      const cyl = new THREE.CylinderGeometry(rTop, rBottom, len, radialSegs, 1);
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
      cyl.applyMatrix4(mat);
      woodGeos.push(cyl);
    };

    specs.forEach((sp, idx) => {
      let s = (idx + 1) * 9301 + 49297;
      const rnd = () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };

      const baseY = getTerrainHeight(sp.x, sp.z) - 0.12;
      const base = new THREE.Vector3(sp.x, baseY, sp.z);
      const sc = sp.scale || 1;

      // Flared roots anchoring into soil
      for (let r = 0; r < 4; r++) {
        const ang = (r / 4) * Math.PI * 2 + rnd() * 0.6;
        const rootStart = base.clone().add(new THREE.Vector3(Math.cos(ang) * 0.55 * sc, -0.05, Math.sin(ang) * 0.55 * sc));
        const rootEnd = base.clone().add(new THREE.Vector3(Math.cos(ang) * 0.12 * sc, 0.72 * sc, Math.sin(ang) * 0.12 * sc));
        addLimb(rootStart, rootEnd, 0.11 * sc, 0.17 * sc, 6);
      }

      // Multi-segment organic curved trunk
      const leanX = (rnd() - 0.5) * 0.6 * sc;
      const leanZ = (rnd() - 0.5) * 0.6 * sc;
      const trunkMid = base.clone().add(new THREE.Vector3(leanX * 0.4, 1.9 * sc, leanZ * 0.4));
      const trunkTop = base.clone().add(new THREE.Vector3(leanX, 3.6 * sc, leanZ));
      addLimb(base, trunkMid, 0.28 * sc, 0.21 * sc, 9);
      addLimb(trunkMid, trunkTop, 0.21 * sc, 0.14 * sc, 8);

      // 5 unique primary boughs & 15 secondary branches
      const boughCount = 5;
      for (let b = 0; b < boughCount; b++) {
        const yaw = (b / boughCount) * Math.PI * 2 + rnd() * 0.7;
        const bStart = trunkMid.clone().lerp(trunkTop, 0.45 + rnd() * 0.55);
        const reach = (1.6 + rnd() * 1.1) * sc;
        const rise = (1.1 + rnd() * 1.1) * sc;
        const bEnd = bStart.clone().add(new THREE.Vector3(Math.cos(yaw) * reach, rise, Math.sin(yaw) * reach));
        addLimb(bStart, bEnd, 0.11 * sc, 0.055 * sc, 6);

        for (let tw = 0; tw < 3; tw++) {
          const tYaw = yaw + (tw - 1) * 0.75 + (rnd() - 0.5) * 0.4;
          const tStart = bStart.clone().lerp(bEnd, 0.4 + tw * 0.25);
          const tReach = (0.85 + rnd() * 0.65) * sc;
          const tEnd = tStart.clone().add(new THREE.Vector3(Math.cos(tYaw) * tReach, (0.45 + rnd() * 0.7) * sc, Math.sin(tYaw) * tReach));
          addLimb(tStart, tEnd, 0.05 * sc, 0.02 * sc, 5);

          // Leaf cluster cards around each twig tip
          const cardCount = isSakura ? 11 : 10;
          for (let lf = 0; lf < cardCount; lf++) {
            const p = tStart.clone().lerp(tEnd, 0.45 + rnd() * 0.65);
            p.x += (rnd() - 0.5) * 0.95 * sc;
            p.y += (rnd() - 0.4) * 0.75 * sc;
            p.z += (rnd() - 0.5) * 0.95 * sc;
            leaves.push({
              pos: p,
              rot: new THREE.Euler(rnd() * Math.PI, rnd() * Math.PI * 2, rnd() * Math.PI),
              scale: (0.45 + rnd() * 0.42) * sc,
              tint: 0.78 + rnd() * 0.35,
            });
          }
        }
      }
    });

    const merged = mergeGeometries(woodGeos, false);
    woodGeos.forEach((g) => g.dispose());
    return { mergedWoodGeo: merged, leafPlacements: leaves };
  }, [specs, isSakura]);

  const leafCardGeo = useMemo(() => {
    const g1 = new THREE.PlaneGeometry(1, 1);
    const g2 = new THREE.PlaneGeometry(1, 1);
    g2.rotateY(Math.PI * 0.45);
    g2.rotateX(0.35);
    const merged = mergeGeometries([g1, g2], false);
    g1.dispose();
    g2.dispose();
    return merged;
  }, []);

  const leafWindMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: isSakura ? 0.55 : 0.72,
      emissive: isSakura ? new THREE.Color('#6b1f40') : new THREE.Color('#0c1f16'),
      emissiveIntensity: isSakura ? 0.36 : 0.25,
    });
    mat.userData.uTime = { value: 0 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = mat.userData.uTime;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float flutter = sin(uTime * 2.4 + ip.x * 1.1 + ip.z * 0.9) * 0.09
                        + cos(uTime * 4.1 + ip.y * 1.7) * 0.04;
          transformed.x += flutter;
          transformed.y += flutter * 0.5;`
        );
    };
    return mat;
  }, [leafTex, isSakura]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    if (!leavesRef.current) return;
    leafPlacements.forEach((lf, i) => {
      dummy.position.copy(lf.pos);
      dummy.rotation.copy(lf.rot);
      dummy.scale.setScalar(lf.scale);
      dummy.updateMatrix();
      leavesRef.current.setMatrixAt(i, dummy.matrix);
      colorObj.setRGB(lf.tint, lf.tint, lf.tint);
      leavesRef.current.setColorAt(i, colorObj);
    });
    leavesRef.current.instanceMatrix.needsUpdate = true;
    if (leavesRef.current.instanceColor) leavesRef.current.instanceColor.needsUpdate = true;
  }, [leafPlacements, dummy, colorObj]);

  useFrame(({ clock }) => {
    leafWindMat.userData.uTime.value = clock.getElapsedTime();
  });

  return (
    <group>
      <mesh geometry={mergedWoodGeo} castShadow receiveShadow>
        <meshStandardMaterial map={barkMaps.map} normalMap={barkMaps.normalMap} normalScale={[1.15, 1.15]} roughness={0.94} />
      </mesh>
      <instancedMesh ref={leavesRef} args={[leafCardGeo, leafWindMat, leafPlacements.length]} castShadow />
    </group>
  );
}

/**
 * Natural ground stones, leafy shrubs, and fallen leaves scattered realistically along terrain edges.
 */
export function ForestFloorDetails({ zMin = -70, zMax = 14 }) {
  const stonesRef = useRef();
  const fallenRef = useRef();
  const stoneCount = 38;
  const fallenCount = 160;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    let seed = 43;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < stoneCount; i++) {
      const side = rnd() > 0.5 ? 1 : -1;
      const x = side * (1.8 + rnd() * 10.5);
      const z = zMin + rnd() * (zMax - zMin);
      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y + 0.04, z);
      dummy.rotation.set(rnd() * 0.5, rnd() * Math.PI * 2, rnd() * 0.5);
      dummy.scale.set(0.22 + rnd() * 0.42, 0.14 + rnd() * 0.22, 0.2 + rnd() * 0.36);
      dummy.updateMatrix();
      stonesRef.current.setMatrixAt(i, dummy.matrix);
    }
    stonesRef.current.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < fallenCount; i++) {
      const x = (rnd() - 0.5) * 20;
      const z = zMin + rnd() * (zMax - zMin);
      const y = getTerrainHeight(x, z) + 0.02;
      dummy.position.set(x, y, z);
      dummy.rotation.set(-Math.PI / 2 + (rnd() - 0.5) * 0.2, rnd() * Math.PI * 2, 0);
      dummy.scale.set(0.09 + rnd() * 0.08, 0.13 + rnd() * 0.08, 1);
      dummy.updateMatrix();
      fallenRef.current.setMatrixAt(i, dummy.matrix);
      const warm = rnd();
      colorObj.setRGB(0.42 + warm * 0.35, 0.25 + warm * 0.18, 0.16 + warm * 0.12);
      fallenRef.current.setColorAt(i, colorObj);
    }
    fallenRef.current.instanceMatrix.needsUpdate = true;
    if (fallenRef.current.instanceColor) fallenRef.current.instanceColor.needsUpdate = true;
  }, [zMin, zMax, dummy, colorObj]);

  return (
    <group>
      <instancedMesh ref={stonesRef} args={[null, null, stoneCount]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#3c424e" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={fallenRef} args={[null, null, fallenCount]} receiveShadow>
        <circleGeometry args={[0.5, 5]} />
        <meshStandardMaterial roughness={0.88} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}
