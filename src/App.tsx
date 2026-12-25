import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverOverlay, PauseOverlay } from './components/Overlays';
import { SplashScreen } from './components/SplashScreen';
import { StartMenu } from './components/StartMenu';
import { RacingEngine } from './game/RacingEngine';
import { CarId, HudSnapshot, loadSaveData, MapId, TimeOfDay, TrafficMode } from './game/types';

class GameErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Apex Alpine error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#1c2d42] p-6 text-center text-white">
          <div className="max-w-md space-y-3 rounded-xl border border-white/15 bg-slate-950/90 p-6">
            <h1 className="font-display text-2xl font-bold">Unable to load 3D Game</h1>
            <p className="text-sm text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 h-10 rounded-lg bg-amber-400 px-5 font-display text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const INITIAL_SAVE = loadSaveData();

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  speedKmh: 94,
  maxSpeedKmh: 327,
  rpmRatio: 0.45,
  gear: 3,
  nitro: 65,
  nitroActive: false,
  score: 0,
  bestScore: INITIAL_SAVE.bestScore,
  isNewRecord: false,
  distanceKm: 0,
  runCoins: 0,
  totalCoins: INITIAL_SAVE.totalCoins,
  nearMisses: 0,
  topSpeedKmh: 0,
  combo: 0,
  comboTimer: 0,
  selectedCar: INITIAL_SAVE.selectedCar,
  unlockedCars: INITIAL_SAVE.unlockedCars,
  selectedMap: INITIAL_SAVE.selectedMap,
  unlockedMaps: INITIAL_SAVE.unlockedMaps,
  selectedColorHex: INITIAL_SAVE.selectedColorHex,
  trafficMode: INITIAL_SAVE.trafficMode,
  timeOfDay: INITIAL_SAVE.timeOfDay,
  cameraMode: 'chase',
  musicEnabled: INITIAL_SAVE.musicEnabled,
  sfxEnabled: INITIAL_SAVE.sfxEnabled,
  wrongWay: false,
  toast: null,
};

function RacingApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RacingEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [contextLost, setContextLost] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    const initTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const engine = new RacingEngine(
          container,
          (snapshot) => setHud(snapshot),
          (lost) => setContextLost(lost)
        );
        engineRef.current = engine;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'WebGL could not be initialized.';
        console.error('RacingEngine init failed:', err);
        setInitError(msg);
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSplashComplete = useCallback(() => setShowSplash(false), []);
  const handleStart = useCallback(() => engineRef.current?.startRace(), []);
  const handleSelectCar = useCallback((id: CarId) => engineRef.current?.selectCar(id), []);
  const handleBuyCar = useCallback((id: CarId) => engineRef.current?.buyCar(id), []);
  const handleSelectMap = useCallback((id: MapId) => engineRef.current?.selectMap(id), []);
  const handleBuyMap = useCallback((id: MapId) => engineRef.current?.buyMap(id), []);
  const handleSelectColor = useCallback((hex: string) => engineRef.current?.setCarColor(hex), []);
  const handleSelectMode = useCallback((mode: TrafficMode) => engineRef.current?.setTrafficMode(mode), []);
  const handleSelectTimeOfDay = useCallback((tod: TimeOfDay) => engineRef.current?.setTimeOfDay(tod), []);
  const handleCycleCamera = useCallback(() => engineRef.current?.cycleCamera(), []);
  const handleToggleMusic = useCallback(() => engineRef.current?.toggleMusic(), []);
  const handleToggleSfx = useCallback(() => engineRef.current?.toggleSfx(), []);
  const handlePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleMenu = useCallback(() => engineRef.current?.returnToMenu(), []);
  const handleTouchSteer = useCallback(
    (steer: number) => engineRef.current?.setTouchSteer(steer),
    []
  );
  const handleTouchGas = useCallback(
    (active: boolean) => engineRef.current?.setTouchGas(active),
    []
  );
  const handleTouchBrake = useCallback(
    (active: boolean) => engineRef.current?.setTouchBrake(active),
    []
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1c2d42]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {initError && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(12, 18, 28, 0.94)' }}
        >
          <div className="max-w-md space-y-3 rounded-xl border border-white/15 bg-slate-900/95 p-6">
            <h2 className="font-display text-2xl font-bold text-white">3D Graphics Unavailable</h2>
            <p className="text-sm text-slate-300">
              WebGL could not start on this browser ({initError}). Please enable hardware acceleration or try a modern browser.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 h-10 rounded-lg bg-amber-400 px-5 font-display text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {contextLost && !initError && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(12, 18, 28, 0.92)' }}
        >
          <div className="max-w-sm space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">Graphics Context Interrupted</h2>
            <p className="text-sm text-slate-300">
              Your display driver reset the 3D view. Restoring automatically, or refresh the page to continue racing.
            </p>
          </div>
        </div>
      )}

      {!initError && showSplash && (
        <SplashScreen onComplete={handleSplashComplete} />
      )}

      {!initError && hud.phase === 'menu' && (
        <StartMenu
          hud={hud}
          onStart={handleStart}
          onSelectCar={handleSelectCar}
          onBuyCar={handleBuyCar}
          onSelectMap={handleSelectMap}
          onBuyMap={handleBuyMap}
          onSelectColor={handleSelectColor}
          onSelectMode={handleSelectMode}
          onSelectTimeOfDay={handleSelectTimeOfDay}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
        />
      )}

      {!initError && (hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          onCycleCamera={handleCycleCamera}
          onToggleMusic={handleToggleMusic}
          onPause={handlePause}
          onTouchSteer={handleTouchSteer}
          onTouchGas={handleTouchGas}
          onTouchBrake={handleTouchBrake}
        />
      )}

      {!initError && hud.phase === 'paused' && (
        <PauseOverlay
          onResume={handlePause}
          onRestart={handleStart}
          onMenu={handleMenu}
        />
      )}

      {!initError && hud.phase === 'gameover' && (
        <GameOverOverlay
          hud={hud}
          onRestart={handleStart}
          onMenu={handleMenu}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameErrorBoundary>
      <RacingApp />
    </GameErrorBoundary>
  );
}
