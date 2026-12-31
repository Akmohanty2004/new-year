import React from 'react';
import { Volume2, VolumeX, Play, Pause, Sparkles, Monitor } from 'lucide-react';
import { SCENES } from '../../state/journeyStore';

export function HudControls({
  entered,
  activeSceneIndex,
  progressDisplay,
  musicEnabled,
  volume,
  autoCruise,
  liteMode,
  onToggleMusic,
  onChangeVolume,
  onToggleAutoCruise,
  onToggleLiteMode,
  onJumpToScene,
}) {
  return (
    <>
      {/* Top Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3 sm:px-7 sm:py-4">
        <div className="pointer-events-auto glass-panel flex items-center gap-2.5 rounded-full px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_10px_#fb7185]" />
          <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-amber-100 sm:text-xs">
            ASHIS ❤️ KIRTI · 2027
          </span>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          {entered && (
            <button
              onClick={onToggleAutoCruise}
              title={autoCruise ? 'Pause Guided Movie' : 'Auto-Play Movie'}
              className="glass-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-rose-100 transition hover:border-rose-300/40"
            >
              {autoCruise ? <Pause className="h-3.5 w-3.5 text-amber-300" /> : <Play className="h-3.5 w-3.5 text-rose-300" />}
              <span className="hidden sm:inline">{autoCruise ? 'Pause Movie' : 'Play Movie'}</span>
            </button>
          )}

          {/* Music ON/OFF + Volume Slider */}
          <div className="glass-panel flex items-center gap-2 rounded-full px-3 py-1.5">
            <button
              onClick={onToggleMusic}
              title={musicEnabled ? 'Mute Music' : 'Play Music'}
              className="flex items-center gap-1.5 text-xs font-medium text-amber-100 transition hover:text-white"
            >
              {musicEnabled ? (
                <Volume2 className="h-4 w-4 text-amber-300" />
              ) : (
                <VolumeX className="h-4 w-4 text-rose-300/75" />
              )}
              <span className="hidden md:inline">{musicEnabled ? 'Music ON' : 'Music OFF'}</span>
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              aria-label="Music volume"
              className="h-1 w-16 cursor-pointer accent-rose-400 sm:w-20"
            />
          </div>

          <button
            onClick={onToggleLiteMode}
            title="Switch between Cinematic Quality and Lite Performance"
            className="glass-panel flex items-center gap-1.5 rounded-full px-3 py-2 text-xs text-slate-200 transition hover:border-amber-200/40"
          >
            {liteMode ? <Monitor className="h-3.5 w-3.5 text-sky-300" /> : <Sparkles className="h-3.5 w-3.5 text-amber-300" />}
            <span className="hidden lg:inline">{liteMode ? 'Lite 3D' : 'Cinematic'}</span>
          </button>
        </div>
      </header>

      {/* Bottom Chapter Timeline */}
      {entered && (
        <nav
          aria-label="Story Chapters"
          className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-4"
        >
          <div className="pointer-events-auto glass-panel flex items-center gap-1.5 rounded-full px-3 py-1.5 sm:gap-2.5 sm:px-4">
            {SCENES.map((sc, idx) => {
              const active = idx === activeSceneIndex;
              return (
                <button
                  key={sc.id}
                  onClick={() => onJumpToScene(idx)}
                  title={sc.title}
                  className={`group flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition ${
                    active
                      ? 'bg-gradient-to-r from-rose-500/80 to-amber-400/75 font-semibold text-white shadow-[0_0_15px_rgba(244,114,182,0.45)]'
                      : 'text-rose-100/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? 'bg-white' : idx < activeSceneIndex ? 'bg-amber-300/80' : 'bg-white/30'
                    }`}
                  />
                  <span className={active ? 'inline' : 'hidden md:inline'}>{sc.title}</span>
                </button>
              );
            })}
          </div>
          <div className="h-0.5 w-44 overflow-hidden rounded-full bg-white/15 sm:w-64">
            <div
              className="h-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-150"
              style={{ width: `${Math.round(progressDisplay * 100)}%` }}
            />
          </div>
        </nav>
      )}
    </>
  );
}
