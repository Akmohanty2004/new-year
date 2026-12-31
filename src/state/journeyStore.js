export const SCENES = [
  {
    id: 'welcome',
    index: 0,
    title: 'Magical Welcome',
    subtitle: 'Under Starlit Branches',
    start: 0.0,
    end: 0.15,
    cameraAnchor: 0.02,
  },
  {
    id: 'journey',
    index: 1,
    title: 'Our Journey',
    subtitle: 'Blossom Garden Walk',
    start: 0.15,
    end: 0.33,
    cameraAnchor: 0.21,
  },
  {
    id: 'lake',
    index: 2,
    title: 'Romantic Dream Lake',
    subtitle: 'Moonlight on Water',
    start: 0.33,
    end: 0.51,
    cameraAnchor: 0.40,
  },
  {
    id: 'dinner',
    index: 3,
    title: 'Romantic Dinner',
    subtitle: 'Candlelight & Skyline',
    start: 0.51,
    end: 0.68,
    cameraAnchor: 0.58,
  },
  {
    id: 'proposal',
    index: 4,
    title: 'The Proposal',
    subtitle: 'Forever Begins Tonight',
    start: 0.68,
    end: 0.85,
    cameraAnchor: 0.785,
  },
  {
    id: 'newyear',
    index: 5,
    title: 'Happy New Year 2027',
    subtitle: 'Ashis ❤️ Kirti',
    start: 0.85,
    end: 1.0,
    cameraAnchor: 0.94,
  },
];

export const clamp01 = (v) => Math.max(0, Math.min(1, v));

export const lerp = (a, b, t) => a + (b - a) * t;

export const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export function getSceneAtProgress(p) {
  const clamped = clamp01(p);
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    if (clamped < s.end || i === SCENES.length - 1) {
      const local = clamp01((clamped - s.start) / Math.max(1e-5, s.end - s.start));
      return { scene: s, index: i, local };
    }
  }
  return { scene: SCENES[0], index: 0, local: 0 };
}

/**
 * Shared high-frequency mutable runtime state read inside Three.js useFrame
 * at 60-120fps without triggering React re-renders.
 */
export const journeyRuntime = {
  progress: 0,
  targetProgress: 0,
  velocity: 0,
  entered: false,
  autoCruise: false,
  proposalAccepted: false,
  proposalCelebrationTime: 0,
  clockTime: 0,
  pointerX: 0,
  pointerY: 0,
  activeSceneId: 'welcome',
  activeSceneIndex: 0,
  sceneLocal: 0,
  onFireworkLaunch: null,
  onFireworkBurst: null,
  burstPulse: 0,
  scrollLockReleaseTime: 0,
};

const listeners = new Set();

export function notifyJourneyListeners() {
  listeners.forEach((fn) => fn());
}

export function subscribeJourney(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Safely check if an optional binary asset in public/ exists (guards against
 * Vite SPA HTML fallback returning 200 text/html for missing files).
 */
export async function checkBinaryAssetExists(url, expectedMagic = null) {
  try {
    const res = await fetch(url, { method: 'GET', headers: expectedMagic ? { Range: 'bytes=0-15' } : {} });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/json')) return false;
    if (expectedMagic === 'glb') {
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 4) return false;
      const magic = new TextDecoder().decode(new Uint8Array(buf, 0, 4));
      return magic === 'glTF';
    }
    return true;
  } catch {
    return false;
  }
}
