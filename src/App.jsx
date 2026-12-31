import React, { Component, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CinematicWorld } from './components/three/CinematicCameraAndWorld';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { StoryOverlays } from './components/ui/StoryOverlays';
import { HudControls } from './components/ui/HudControls';
import { FallbackExperience } from './components/ui/FallbackExperience';
import { getSceneAtProgress, journeyRuntime, SCENES } from './state/journeyStore';
import { audioEngine } from './audio/AudioEngine';

gsap.registerPlugin(ScrollTrigger);

function checkWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const MemoizedCanvas = memo(function MemoizedCanvas({ liteMode, extraBloom, onSceneChange }) {
  return (
    <Canvas
      dpr={liteMode ? 1 : [1, 1.25]}
      camera={{ position: [0, 2.35, 14.5], fov: 40, near: 0.1, far: 420 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: extraBloom && !liteMode ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
    >
      <Suspense fallback={null}>
        <CinematicWorld liteMode={liteMode} extraBloom={extraBloom} onSceneChange={onSceneChange} />
      </Suspense>
    </Canvas>
  );
});

export default function App() {
  const scrollTrackRef = useRef(null);
  const scrollTriggerRef = useRef(null);

  const [webglSupported] = useState(() => checkWebGLSupport());
  const [liteMode, setLiteMode] = useState(() => window.innerWidth < 768);
  const [extraBloom, setExtraBloom] = useState(false);
  const [entered, setEntered] = useState(false);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [lakeSecondQuote, setLakeSecondQuote] = useState(false);
  const [proposalReady, setProposalReady] = useState(false);
  const [proposalAccepted, setProposalAccepted] = useState(false);
  const [proposalReplyLabel, setProposalReplyLabel] = useState('');
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [autoCruise, setAutoCruise] = useState(false);

  // Sync pointer parallax
  useEffect(() => {
    const onMove = (e) => {
      journeyRuntime.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      journeyRuntime.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Lock body scroll before entry
  useEffect(() => {
    if (!entered) {
      window.scrollTo(0, 0);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [entered]);

  // GSAP ScrollTrigger binding for manual scroll navigation
  useEffect(() => {
    if (!entered || !scrollTrackRef.current) return;

    const trigger = ScrollTrigger.create({
      trigger: scrollTrackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.7,
      onUpdate: (self) => {
        if (!journeyRuntime.autoCruise) {
          journeyRuntime.targetProgress = self.progress;
        }
      },
    });
    scrollTriggerRef.current = trigger;

    let touchStartY = 0;
    const onTouchStart = (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };
    const onUserWheel = () => {
      if (journeyRuntime.autoCruise) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) {
          window.scrollTo(0, maxScroll * journeyRuntime.targetProgress);
        }
        journeyRuntime.autoCruise = false;
        setAutoCruise(false);
      }
    };
    const onTouchMove = (e) => {
      if (!journeyRuntime.autoCruise || !e.touches || e.touches.length === 0) return;
      if (Math.abs(e.touches[0].clientY - touchStartY) > 28) {
        onUserWheel();
      }
    };
    window.addEventListener('wheel', onUserWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      trigger.kill();
      scrollTriggerRef.current = null;
      window.removeEventListener('wheel', onUserWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [entered]);

  // Zero-chatter milestone check: only updates React state when scene or caption boolean threshold flips
  useEffect(() => {
    if (!entered) return;
    const timer = setInterval(() => {
      const p = journeyRuntime.progress;
      const { scene, index, local } = getSceneAtProgress(p);
      setActiveSceneIndex((prev) => (prev !== index ? index : prev));

      if (scene.id === 'lake') {
        const nextQuote = local >= 0.52;
        setLakeSecondQuote((prev) => (prev !== nextQuote ? nextQuote : prev));
      }
      if (scene.id === 'proposal') {
        const nextReady = local >= 0.45;
        setProposalReady((prev) => (prev !== nextReady ? nextReady : prev));
      }
    }, 200);
    return () => clearInterval(timer);
  }, [entered]);

  const handleEnterWorld = useCallback(() => {
    journeyRuntime.entered = true;
    journeyRuntime.autoCruise = true;
    journeyRuntime.targetProgress = 0.01;
    setEntered(true);
    setAutoCruise(true);
    audioEngine.start();
    setMusicEnabled(true);
  }, []);

  const handleJumpToScene = useCallback((sceneIdx) => {
    const target = SCENES[sceneIdx];
    if (!target) return;
    journeyRuntime.autoCruise = false;
    setAutoCruise(false);

    gsap.to(journeyRuntime, {
      targetProgress: target.cameraAnchor,
      duration: 1.4,
      ease: 'power2.inOut',
      onComplete: () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) window.scrollTo(0, maxScroll * target.cameraAnchor);
        journeyRuntime.autoCruise = true;
        setAutoCruise(true);
      },
    });
  }, []);

  const handleToggleAutoCruise = useCallback(() => {
    setAutoCruise((prev) => {
      const next = !prev;
      if (!next) {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) window.scrollTo(0, maxScroll * journeyRuntime.targetProgress);
      }
      journeyRuntime.autoCruise = next;
      return next;
    });
  }, []);

  const handleAcceptProposal = useCallback((label) => {
    journeyRuntime.proposalAccepted = true;
    journeyRuntime.proposalCelebrationTime = journeyRuntime.clockTime;
    journeyRuntime.autoCruise = true;
    setAutoCruise(true);
    setProposalAccepted(true);
    setProposalReplyLabel(label);
    audioEngine.playProposalSparkle();
  }, []);

  const handleToggleMusic = useCallback(() => {
    const next = audioEngine.toggle();
    setMusicEnabled(next);
  }, []);

  const handleChangeVolume = useCallback((val) => {
    setVolume(val);
    audioEngine.setVolume(val);
  }, []);

  const handleSceneChange = useCallback((scene, index) => {
    setActiveSceneIndex(index);
  }, []);

  const fallbackUi = <FallbackExperience musicEnabled={musicEnabled} onToggleMusic={handleToggleMusic} />;

  if (!webglSupported) {
    return fallbackUi;
  }

  const activeScene = SCENES[activeSceneIndex] || SCENES[0];

  return (
    <div className="relative bg-[#040611] text-white">
      <LoadingScreen />

      <div className="fixed inset-0 z-0 h-[100dvh] w-screen">
        <CanvasErrorBoundary fallback={fallbackUi}>
          <MemoizedCanvas liteMode={liteMode} extraBloom={extraBloom} onSceneChange={handleSceneChange} />
        </CanvasErrorBoundary>
      </div>

      {/* Zero-cost CSS cinema vignette & warm-cool grading edge */}
      <div
        className="pointer-events-none fixed inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 58%, rgba(3, 5, 14, 0.52) 100%)',
        }}
      />

      <StoryOverlays
        entered={entered}
        activeScene={activeScene}
        lakeSecondQuote={lakeSecondQuote}
        proposalReady={proposalReady}
        proposalAccepted={proposalAccepted}
        proposalReplyLabel={proposalReplyLabel}
        onEnterWorld={handleEnterWorld}
        onAcceptProposal={handleAcceptProposal}
        onJumpToScene={handleJumpToScene}
      />

      <HudControls
        entered={entered}
        musicEnabled={musicEnabled}
        volume={volume}
        autoCruise={autoCruise}
        liteMode={liteMode}
        extraBloom={extraBloom}
        onToggleMusic={handleToggleMusic}
        onChangeVolume={handleChangeVolume}
        onToggleAutoCruise={handleToggleAutoCruise}
        onToggleLiteMode={() => setLiteMode((prev) => !prev)}
        onToggleExtraBloom={() => setExtraBloom((prev) => !prev)}
      />

      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className="pointer-events-none relative z-0 w-full"
        style={{ height: entered ? '950vh' : '100vh' }}
      />
    </div>
  );
}
