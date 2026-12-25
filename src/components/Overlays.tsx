import { Home, Play, RotateCcw } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function PauseOverlay({ onResume, onRestart, onMenu }: PauseOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(8, 12, 20, 0.62)' }}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-white/15 p-6 text-center"
        style={{ backgroundColor: 'rgba(12, 18, 30, 0.94)' }}
      >
        <h2 className="font-display text-3xl font-bold text-white">Paused</h2>
        <p className="mt-1.5 text-sm text-slate-300">Take a breather before jumping back on the highway.</p>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-400 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Resume Race</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 font-display text-sm font-semibold text-white transition-colors hover:bg-white/12"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/10 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onMenu: () => void;
}

export function GameOverOverlay({ hud, onRestart, onMenu }: GameOverOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(8, 12, 20, 0.56)' }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-white/15 p-7"
        style={{ backgroundColor: 'rgba(11, 16, 28, 0.94)' }}
      >
        <div className="text-center">
          <div className="text-xs font-medium text-amber-300">
            {hud.isNewRecord ? 'New Personal Record' : 'Run Complete'}
          </div>
          <h2 className="mt-1 font-display text-4xl font-bold italic tracking-tight text-white">
            Race Finished
          </h2>
          <div className="mt-3 font-display text-5xl font-bold text-white tabular-nums">
            {hud.score.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-300 tabular-nums">
            Best {hud.bestScore.toLocaleString()}
          </div>
        </div>

        {/* Clean hairline stat grid */}
        <div className="mt-6 grid grid-cols-2 gap-y-4 border-y border-white/12 py-4">
          <div className="px-2">
            <div className="text-[11px] text-slate-300">Distance</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {hud.distanceKm.toFixed(2)} km
            </div>
          </div>
          <div className="border-l border-white/12 px-4">
            <div className="text-[11px] text-slate-300">Top Speed</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {hud.topSpeedKmh} km/h
            </div>
          </div>
          <div className="px-2">
            <div className="text-[11px] text-slate-300">Coins Collected</div>
            <div className="font-display text-xl font-bold text-amber-400 tabular-nums">
              +{hud.runCoins}
            </div>
          </div>
          <div className="border-l border-white/12 px-4">
            <div className="text-[11px] text-slate-300">Near Misses</div>
            <div className="font-display text-xl font-bold text-sky-300 tabular-nums">
              {hud.nearMisses}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 font-display text-sm font-bold tracking-wide text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex h-12 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 font-display text-sm font-semibold text-white transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Home className="h-4 w-4" />
            <span>Garage</span>
          </button>
        </div>

        <div className="mt-3 text-center text-[11px] text-slate-400">
          Press Enter or Space to race again
        </div>
      </div>
    </div>
  );
}
