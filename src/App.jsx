import React, { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react';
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

export default function App() {
  const scrollTrackRef = useRef(null);
  const scrollTriggerRef = useRef(null);

  const [webglSupported] = useState(() => checkWebGLSupport());
  const [liteMode, setLiteMode] = useState(() => window.innerWidth < 768);
  const [entered, setEntered] = useState(false);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [sceneLocal, setSceneLocal] = useState(0);
  const [progressDisplay, setProgressDisplay] = useState(0);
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

  // Lock body scroll before entry; keep manual scrollbar synced cleanly when paused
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

    // If user actively scrolls mouse wheel during auto-play, hand control smoothly to manual scroll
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
    window.addEventListener('wheel', onUserWheel, { passive: true });
    window.addEventListener('touchmove', onUserWheel, { passive: true });

    return () => {
      trigger.kill();
      scrollTriggerRef.current = null;
      window.removeEventListener('wheel', onUserWheel);
      window.removeEventListener('touchmove', onUserWheel);
    };
  }, [entered]);

  // Lightweight HUD synchronization (~12 Hz)
  useEffect(() => {
    if (!entered) return;
    const timer = setInterval(() => {
      const p = journeyRuntime.progress;
      const { index, local } = getSceneAtProgress(p);
      setActiveSceneIndex((prev) => (prev !== index ? index : prev));
      setSceneLocal(local);
      setProgressDisplay(p);
    }, 85);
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
    const resumeCruise = true;
    journeyRuntime.autoCruise = false;
    setAutoCruise(false);

    gsap.to(journeyRuntime, {
      targetProgress: target.cameraAnchor,
      duration: 1.4,
      ease: 'power2.inOut',
      onComplete: () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (maxScroll > 0) window.scrollTo(0, maxScroll * target.cameraAnchor);
        journeyRuntime.autoCruise = resumeCruise;
        setAutoCruise(resumeCruise);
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

  const fallbackUi = (
    <FallbackExperience musicEnabled={musicEnabled} onToggleMusic={handleToggleMusic} />
  );

  if (!webglSupported) {
    return fallbackUi;
  }

  const activeScene = SCENES[activeSceneIndex] || SCENES[0];

  return (
    <div className="relative bg-[#040611] text-white">
      <LoadingScreen />

      {/* Fixed Fullscreen 3D Canvas */}
      <div className="fixed inset-0 z-0 h-screen w-screen">
        <CanvasErrorBoundary fallback={fallbackUi}>
          <Canvas
            shadows
            dpr={liteMode ? [1, 1.1] : [1, 1.5]}
            camera={{ position: [0, 2.35, 14.5], fov: 46, near: 0.1, far: 420 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: liteMode ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping,
              toneMappingExposure: 1.12,
            }}
          >
            <Suspense fallback={null}>
              <CinematicWorld liteMode={liteMode} onSceneChange={handleSceneChange} />
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      {/* Subtle Cinematic Vignette Gradient */}
      <div className="pointer-events-none fixed inset-0 z-10 bg-gradient-to-b from-black/25 via-transparent to-black/35" />

      {/* Interactive Story Text & Buttons */}
      <StoryOverlays
        entered={entered}
        activeScene={activeScene}
        sceneLocal={sceneLocal}
        proposalAccepted={proposalAccepted}
        proposalReplyLabel={proposalReplyLabel}
        onEnterWorld={handleEnterWorld}
        onAcceptProposal={handleAcceptProposal}
        onJumpToScene={handleJumpToScene}
      />

      {/* Audio, Quality & Chapter Controls */}
      <HudControls
        entered={entered}
        activeSceneIndex={activeSceneIndex}
        progressDisplay={progressDisplay}
        musicEnabled={musicEnabled}
        volume={volume}
        autoCruise={autoCruise}
        liteMode={liteMode}
        onToggleMusic={handleToggleMusic}
        onChangeVolume={handleChangeVolume}
        onToggleAutoCruise={handleToggleAutoCruise}
        onToggleLiteMode={() => setLiteMode((prev) => !prev)}
        onJumpToScene={handleJumpToScene}
      />

      {/* Scrollable GSAP Narrative Timeline Track */}
      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className="pointer-events-none relative z-0 w-full"
        style={{ height: entered ? '950vh' : '100vh' }}
      />
    </div>
  );
}
