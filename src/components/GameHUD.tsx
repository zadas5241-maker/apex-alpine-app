import { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, CircleDot, Gamepad2, Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { Speedometer } from './Speedometer';
import { SteeringWheel } from './SteeringWheel';

interface GameHUDProps {
  hud: HudSnapshot;
  onCycleCamera: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
  onTouchSteer: (steer: number) => void;
  onTouchGas: (active: boolean) => void;
  onTouchBrake: (active: boolean) => void;
}

function detectTouchOrMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse || hasTouch || window.innerWidth < 960;
}

export function GameHUD({
  hud,
  onCycleCamera,
  onToggleMusic,
  onPause,
  onTouchSteer,
  onTouchGas,
  onTouchBrake,
}: GameHUDProps) {
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => detectTouchOrMobile());
  const [steerMode, setSteerMode] = useState<'wheel' | 'arrows'>('wheel');

  // Ensure steering resets cleanly if player switches modes or hides touch controls
  useEffect(() => {
    onTouchSteer(0);
  }, [showTouchControls, steerMode, onTouchSteer]);

  // Auto-enable touch controls when rotating/resizing down into a mobile viewport
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 900) {
        setShowTouchControls(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const camLabel =
    hud.cameraMode === 'chase' ? 'Chase' : hud.cameraMode === 'high' ? 'High' : 'Hood';
  const speedLineOpacity = hud.nitroActive
    ? 0.58
    : hud.speedKmh > 195
      ? Math.min(0.4, ((hud.speedKmh - 195) / 100) * 0.4)
      : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Lightweight SVG high-speed motion streaks (zero GPU post-processing cost) */}
      {speedLineOpacity > 0.02 && (
        <svg
          className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: speedLineOpacity }}
        >
          {Array.from({ length: 18 }, (_, i) => {
            const angle = (i / 18) * Math.PI * 2 + 0.1;
            const r1 = 390 + (i % 3) * 45;
            const r2 = 690;
            const x1 = 500 + Math.cos(angle) * r1;
            const y1 = 300 + Math.sin(angle) * r1 * 0.68;
            const x2 = 500 + Math.cos(angle) * r2;
            const y2 = 300 + Math.sin(angle) * r2 * 0.72;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={hud.nitroActive ? '#7dd3fc' : '#fef3c7'}
                strokeWidth={hud.nitroActive ? 2.4 : 1.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      )}

      {/* Top Row: Minimal Unboxed Telemetry + Functional Icons */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Unboxed tabular scoring */}
        <div
          className="rounded-xl border border-white/12 px-3 py-2 sm:px-4 sm:py-2.5"
          style={{ backgroundColor: 'rgba(10, 15, 24, 0.72)' }}
        >
          <div className="flex items-baseline gap-3 sm:gap-5">
            <div>
              <div className="text-[10px] font-medium text-slate-300 sm:text-[11px]">Score</div>
              <div className="font-display text-xl font-bold leading-tight text-white tabular-nums sm:text-[28px]">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div className="border-l border-white/15 pl-3 sm:pl-4">
              <div className="text-[10px] font-medium text-slate-300 sm:text-[11px]">Distance</div>
              <div className="font-display text-base font-semibold leading-tight text-slate-100 tabular-nums sm:text-xl">
                {hud.distanceKm.toFixed(2)} km
              </div>
            </div>
            <div className="hidden border-l border-white/15 pl-4 sm:block">
              <div className="text-[11px] font-medium text-slate-300">Coins</div>
              <div className="font-display text-lg font-semibold leading-tight text-amber-400 tabular-nums sm:text-xl">
                {hud.runCoins}
              </div>
            </div>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-300 tabular-nums sm:mt-1 sm:text-[11px]">
            <span>Best {hud.bestScore.toLocaleString()}</span>
            {hud.trafficMode === 'twoway' && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300">Two-Way 2x</span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-500 sm:hidden">·</span>
            <span className="text-amber-400 sm:hidden">{hud.runCoins} coins</span>
          </div>
        </div>

        {/* Center transient reward toast */}
        <div className="flex flex-1 flex-col items-center gap-1.5 pt-0.5 sm:gap-2 sm:pt-1">
          {hud.wrongWay && (
            <div
              className="rounded-lg border border-red-400/50 px-3 py-1 font-display text-[11px] font-bold tracking-wider text-red-200 sm:px-3.5 sm:py-1.5 sm:text-xs"
              style={{ backgroundColor: 'rgba(127, 29, 29, 0.85)' }}
            >
              Oncoming Lane · Bonus 2x
            </div>
          )}
          {hud.toast && (
            <div
              key={hud.toast.id}
              className="rounded-lg border border-white/20 px-3 py-1 text-center sm:px-4 sm:py-1.5"
              style={{ backgroundColor: 'rgba(10, 15, 24, 0.86)' }}
            >
              <div className="flex items-center gap-1.5 font-display text-xs font-bold tracking-wide text-white sm:gap-2 sm:text-sm">
                <span
                  className={
                    hud.toast.tone === 'cyan'
                      ? 'text-sky-300'
                      : hud.toast.tone === 'amber'
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }
                >
                  {hud.toast.label}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="tabular-nums text-white">{hud.toast.detail}</span>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Discreet Functional Controls (including On-Screen Wheel/Pedals toggle) */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setShowTouchControls((prev) => !prev)}
            title="Show/Hide Steering Wheel & Pedals"
            aria-label={showTouchControls ? 'Hide steering wheel controls' : 'Show steering wheel controls'}
            aria-pressed={showTouchControls}
            className={`flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-400 sm:h-10 sm:px-3 ${
              showTouchControls
                ? 'border-amber-400/60 text-amber-200'
                : 'border-white/15 text-white'
            }`}
            style={{ backgroundColor: showTouchControls ? 'rgba(120, 74, 12, 0.78)' : 'rgba(10, 15, 24, 0.78)' }}
          >
            <Gamepad2 className="h-4 w-4" />
            <span className="hidden sm:inline">{showTouchControls ? 'Wheel On' : 'Wheel'}</span>
          </button>
          <button
            type="button"
            onClick={onCycleCamera}
            title="Switch Camera (C)"
            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-400 sm:h-10 sm:px-3"
            style={{ backgroundColor: 'rgba(10, 15, 24, 0.78)' }}
          >
            <Camera className="h-4 w-4 text-slate-200" />
            <span className="hidden sm:inline">{camLabel}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            title="Toggle Music (M)"
            aria-label={hud.musicEnabled ? 'Mute music' : 'Unmute music'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-400 sm:h-10 sm:w-10"
            style={{ backgroundColor: 'rgba(10, 15, 24, 0.78)' }}
          >
            {hud.musicEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Pause (P)"
            aria-label="Pause race"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber-400 sm:h-10 sm:w-10"
            style={{ backgroundColor: 'rgba(10, 15, 24, 0.78)' }}
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mobile-controls-safe flex items-end justify-between gap-3">
      <div className="flex items-end justify-between gap-3">
        {/* Left side: Either Steering Wheel / Arrows OR Desktop key guide */}
        {showTouchControls ? (
          <div className="pointer-events-auto flex flex-col items-start gap-2">
            {/* Compact Wheel / Arrows mode switcher */}
            <div
              className="flex items-center gap-1 rounded-lg border border-white/15 p-0.5 text-[11px] font-medium"
              style={{ backgroundColor: 'rgba(10, 15, 24, 0.75)' }}
            >
              <button
                type="button"
                onClick={() => setSteerMode('wheel')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                  steerMode === 'wheel'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <CircleDot className="h-3.5 w-3.5" />
                <span>Wheel</span>
              </button>
              <button
                type="button"
                onClick={() => setSteerMode('arrows')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                  steerMode === 'arrows'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <ChevronRight className="-ml-2 h-3.5 w-3.5" />
                <span>Buttons</span>
              </button>
            </div>

            {steerMode === 'wheel' ? (
              <SteeringWheel onSteerChange={onTouchSteer} />
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Steer left"
                  onPointerDown={() => onTouchSteer(-1)}
                  onPointerUp={() => onTouchSteer(0)}
                  onPointerCancel={() => onTouchSteer(0)}
                  onPointerLeave={() => onTouchSteer(0)}
                  className="flex h-16 w-16 touch-none select-none items-center justify-center rounded-xl border border-white/25 text-white active:bg-white/25"
                  style={{ backgroundColor: 'rgba(10, 15, 24, 0.78)' }}
                >
                  <ChevronLeft className="h-8 w-8" />
                </button>
                <button
                  type="button"
                  aria-label="Steer right"
                  onPointerDown={() => onTouchSteer(1)}
                  onPointerUp={() => onTouchSteer(0)}
                  onPointerCancel={() => onTouchSteer(0)}
                  onPointerLeave={() => onTouchSteer(0)}
                  className="flex h-16 w-16 touch-none select-none items-center justify-center rounded-xl border border-white/25 text-white active:bg-white/25"
                  style={{ backgroundColor: 'rgba(10, 15, 24, 0.78)' }}
                >
                  <ChevronRight className="h-8 w-8" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div
            className="hidden items-center gap-3 rounded-lg border border-white/12 px-3.5 py-2 text-xs text-slate-200 md:flex"
            style={{ backgroundColor: 'rgba(10, 15, 24, 0.64)' }}
          >
            <span>W / ↑ Gas</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>S / ↓ Brake</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>A / D Steer</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>Space / Shift NOS</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span>C Camera</span>
          </div>
        )}

        {/* Right side: Speedometer + Touch Pedals (always visible when showTouchControls is true, including landscape mobile!) */}
        <div className="flex flex-col items-end gap-2">
          <Speedometer
            speedKmh={hud.speedKmh}
            maxSpeedKmh={hud.maxSpeedKmh}
            rpmRatio={hud.rpmRatio}
            gear={hud.gear}
            nitro={hud.nitro}
            nitroActive={hud.nitroActive}
          />

          {showTouchControls && (
            <div className="pointer-events-auto flex items-end gap-2.5">
              <button
                type="button"
                aria-label="Brake"
                onPointerDown={() => onTouchBrake(true)}
                onPointerUp={() => onTouchBrake(false)}
                onPointerCancel={() => onTouchBrake(false)}
                onPointerLeave={() => onTouchBrake(false)}
                className="flex h-16 touch-none select-none items-center rounded-xl border border-red-400/55 px-5 font-display text-xs font-bold tracking-wider text-red-100 active:bg-red-500/45 sm:h-18 sm:px-6 sm:text-sm"
                style={{ backgroundColor: 'rgba(95, 20, 26, 0.86)' }}
              >
                BRAKE
              </button>
              <button
                type="button"
                aria-label="Speed accelerator"
                onPointerDown={() => onTouchGas(true)}
                onPointerUp={() => onTouchGas(false)}
                onPointerCancel={() => onTouchGas(false)}
                onPointerLeave={() => onTouchGas(false)}
                className="flex h-20 touch-none select-none items-center rounded-xl border border-emerald-400/60 px-6 font-display text-sm font-bold tracking-wider text-emerald-100 active:bg-emerald-500/50 sm:h-24 sm:px-7 sm:text-base"
                style={{ backgroundColor: 'rgba(8, 72, 54, 0.9)' }}
              >
                SPEED
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
