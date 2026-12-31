import * as THREE from 'three';
import { clamp01, lerp, smoothstep } from './journeyStore.js';

// Continuous 3D spline keyframes spanning all 6 scenes smoothly without teleport jumps
const CAM_POS_POINTS = [
  new THREE.Vector3(0, 2.35, 14.5), // 0.00 Welcome Forest start
  new THREE.Vector3(0.4, 2.15, -4.0), // 0.08 Welcome Forest path
  new THREE.Vector3(1.8, 1.95, -18.0), // 0.14 Enter Garden
  new THREE.Vector3(2.4, 1.85, -36.0), // 0.22 Garden walk right
  new THREE.Vector3(-2.3, 1.85, -56.0), // 0.30 Garden walk left
  new THREE.Vector3(-2.6, 2.15, -73.0), // 0.36 Approach Dream Lake
  new THREE.Vector3(2.8, 3.65, -92.0), // 0.44 Over Dream Lake Bridge
  new THREE.Vector3(1.6, 2.35, -118.0), // 0.51 Leaving Lake toward Dinner
  new THREE.Vector3(-2.4, 1.92, -147.8), // 0.58 Dinner Terrace left arc
  new THREE.Vector3(2.4, 1.92, -147.8), // 0.65 Dinner Terrace right arc
  new THREE.Vector3(-4.2, 1.85, -195.0), // 0.72 Proposal rooftop aisle approach
  new THREE.Vector3(-2.6, 1.65, -202.2), // 0.78 Proposal kneel framing
  new THREE.Vector3(2.8, 1.72, -202.5), // 0.84 Proposal orbit sweep
  new THREE.Vector3(-1.8, 2.35, -245.5), // 0.90 Celebration Stage reveal
  new THREE.Vector3(0.6, 2.75, -245.0), // 1.00 New Year 2027 Finale
];

const CAM_LOOK_POINTS = [
  new THREE.Vector3(0, 1.45, -10.0),
  new THREE.Vector3(0, 1.35, -22.0),
  new THREE.Vector3(0, 1.25, -28.0),
  new THREE.Vector3(0, 1.25, -42.0),
  new THREE.Vector3(0, 1.25, -62.0),
  new THREE.Vector3(0, 1.55, -80.0),
  new THREE.Vector3(0, 2.75, -97.0),
  new THREE.Vector3(0, 1.45, -128.0),
  new THREE.Vector3(0, 1.18, -153.2),
  new THREE.Vector3(0, 1.18, -153.2),
  new THREE.Vector3(-0.8, 1.2, -203.0),
  new THREE.Vector3(0.1, 1.08, -205.2),
  new THREE.Vector3(0.1, 1.12, -205.2),
  new THREE.Vector3(0, 2.2, -260.0),
  new THREE.Vector3(0, 2.7, -261.5),
];

export const cameraPosSpline = new THREE.CatmullRomCurve3(CAM_POS_POINTS, false, 'catmullrom', 0.45);
export const cameraLookSpline = new THREE.CatmullRomCurve3(CAM_LOOK_POINTS, false, 'catmullrom', 0.45);

export function evaluateCameraTransform(
  progress,
  clockTime,
  proposalAccepted,
  proposalCelebrationTime,
  pointerX,
  pointerY,
  mobilePullback,
  outPos,
  outLook
) {
  const p = clamp01(progress);
  cameraPosSpline.getPoint(p, outPos);
  cameraLookSpline.getPoint(p, outLook);

  // Subtle smooth proposal celebration orbit & finale celebration orbit layered cleanly without jumps
  if (p >= 0.76 && p < 0.86 && proposalAccepted) {
    const orbitWeight = smoothstep(0.76, 0.8, p) * (1 - smoothstep(0.84, 0.86, p));
    const spin = Math.sin((clockTime - proposalCelebrationTime) * 0.35) * 1.4;
    outPos.x += spin * orbitWeight;
  }

  if (p >= 0.9) {
    const finaleWeight = smoothstep(0.9, 0.95, p);
    const theta = Math.sin(clockTime * 0.18) * 0.42 * finaleWeight;
    const dist = 9.4 + mobilePullback;
    const targetX = Math.sin(theta) * dist;
    const targetZ = -255.2 + Math.cos(theta) * dist;
    outPos.x = lerp(outPos.x, targetX, finaleWeight);
    outPos.z = lerp(outPos.z, targetZ, finaleWeight);
  } else {
    outPos.z += mobilePullback * 0.85;
  }

  outPos.x += pointerX * 0.32;
  outPos.y += pointerY * 0.18;
  outLook.x += pointerX * 0.14;
}
