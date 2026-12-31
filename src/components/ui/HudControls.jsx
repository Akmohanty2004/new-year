import React from 'react';
import { Volume2, VolumeX, Play, Pause, Sparkles, Monitor } from 'lucide-react';

/**
 * Minimal unobtrusive top-right cinema controls (no bottom website bar clutter).
 */
export function HudControls({
  entered,
  musicEnabled,
  volume,
  autoCruise,
  liteMode,
  extraBloom,
  onToggleMusic,
  onChangeVolume,
  onToggleAutoCruise,
  onToggleLiteMode,
  onToggleExtraBloom,
}) {
  return (
    <header
      className={`pointer-events-none fixed right-0 top-0 z-30 flex items-center justify-end gap-1.5 px-3 pb-2 pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] transition-opacity duration-500 sm:gap-2 sm:px-6 sm:py-4 ${
        entered ? 'opacity-70 hover:opacity-100 focus-within:opacity-100 sm:opacity-45' : 'opacity-90'
      }`}
    >
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {entered && (
          <button
            onClick={onToggleAutoCruise}
            title={autoCruise ? 'Pause Movie' : 'Auto-Play Movie'}
            className="glass-panel flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-medium text-rose-100 transition hover:border-rose-300/40 sm:px-3"
          >
            {autoCruise ? <Pause className="h-3.5 w-3.5 text-amber-300" /> : <Play className="h-3.5 w-3.5 text-rose-300" />}
          </button>
        )}

        <div className="glass-panel flex min-h-[34px] items-center gap-2 rounded-full px-2.5 py-1.5 sm:px-3">
          <button
            onClick={onToggleMusic}
            title={musicEnabled ? 'Mute Audio' : 'Play Audio'}
            className="flex min-h-[22px] min-w-[22px] items-center justify-center text-xs text-amber-100 transition hover:text-white"
          >
            {musicEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-rose-300/75" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={volume}
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
            aria-label="Audio volume"
            className="hidden h-1 w-11 cursor-pointer accent-rose-400 min-[380px]:block sm:w-14"
          />
        </div>

        <button
          onClick={onToggleExtraBloom}
          title={extraBloom ? 'Bloom ON (Click for Ultra-Smooth 60fps)' : 'Ultra-Smooth 60fps (Click for Extra Glow)'}
          className={`glass-panel flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full p-2 text-xs transition hover:border-amber-200/40 ${
            extraBloom ? 'text-amber-300' : 'text-slate-300'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
        </button>

        <button
          onClick={onToggleLiteMode}
          title={liteMode ? 'Switch to Full 3D Detail' : 'Switch to Lite Performance'}
          className="glass-panel flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full p-2 text-xs text-slate-200 transition hover:border-amber-200/40"
        >
          <Monitor className={`h-3.5 w-3.5 ${liteMode ? 'text-sky-300' : 'text-emerald-300'}`} />
        </button>
      </div>
    </header>
  );
}
