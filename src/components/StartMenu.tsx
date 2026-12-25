import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Car,
  Check,
  Coins,
  Lock,
  Map as MapIcon,
  Moon,
  Play,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CAR_COLORS,
  CAR_SPECS,
  CarId,
  HudSnapshot,
  MAP_SPECS,
  MapId,
  TimeOfDay,
  TrafficMode,
} from '../game/types';

type MenuView = 'home' | 'garage' | 'maps';

interface StartMenuProps {
  hud: HudSnapshot;
  onStart: () => void;
  onSelectCar: (id: CarId) => void;
  onBuyCar: (id: CarId) => void;
  onSelectMap: (id: MapId) => void;
  onBuyMap: (id: MapId) => void;
  onSelectColor: (hex: string) => void;
  onSelectMode: (mode: TrafficMode) => void;
  onSelectTimeOfDay: (tod: TimeOfDay) => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

export function StartMenu({
  hud,
  onStart,
  onSelectCar,
  onBuyCar,
  onSelectMap,
  onBuyMap,
  onSelectColor,
  onSelectMode,
  onSelectTimeOfDay,
  onToggleMusic,
  onToggleSfx,
}: StartMenuProps) {
  const [view, setView] = useState<MenuView>('home');

  // Remember the last actually owned car/map so returning Home restores clean owned preview
  const lastOwnedCarRef = useRef<CarId>(
    hud.unlockedCars.includes(hud.selectedCar) ? hud.selectedCar : (hud.unlockedCars[0] ?? 'apex_rs')
  );
  const lastOwnedMapRef = useRef<MapId>(
    hud.unlockedMaps.includes(hud.selectedMap) ? hud.selectedMap : (hud.unlockedMaps[0] ?? 'alpine')
  );

  if (hud.unlockedCars.includes(hud.selectedCar)) {
    lastOwnedCarRef.current = hud.selectedCar;
  }
  if (hud.unlockedMaps.includes(hud.selectedMap)) {
    lastOwnedMapRef.current = hud.selectedMap;
  }

  const activeCar = CAR_SPECS.find((c) => c.id === hud.selectedCar) ?? CAR_SPECS[0];
  const carOwned = hud.unlockedCars.includes(activeCar.id);
  const activeMap = MAP_SPECS.find((m) => m.id === hud.selectedMap) ?? MAP_SPECS[0];
  const mapOwned = hud.unlockedMaps.includes(activeMap.id);
  const activePaint = CAR_COLORS.find((p) => p.hex === hud.selectedColorHex) ?? CAR_COLORS[0];

  const handleBackToHome = () => {
    if (!carOwned) onSelectCar(lastOwnedCarRef.current);
    if (!mapOwned) onSelectMap(lastOwnedMapRef.current);
    setView('home');
  };

  // Compact vector emblem matching the Splash Screen
  const ApexLogoMark = () => (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-slate-950/90 shadow-lg">
      <svg viewBox="0 0 80 80" className="h-7 w-7" fill="none" aria-hidden="true">
        <path d="M40 8L68 64H54L40 34L26 64H12L40 8Z" fill="#fbbf24" />
        <path d="M22 52H58L52 62H28L22 52Z" fill="#38bdf8" />
        <path d="M10 70H70" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════
  // 1) CLEAN AAA MAIN MENU (Start · Garage · Maps · Music)
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'home') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-5 sm:p-8">
        {/* Soft left gradient scrim keeping the gleaming 3D car & highway bright and unobstructed */}
        <div
          className="pointer-events-none fixed inset-y-0 left-0 w-full max-w-[460px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(6, 10, 20, 0.88) 0%, rgba(6, 10, 20, 0.56) 62%, rgba(6, 10, 20, 0) 100%)',
          }}
        />

        {/* Top Bar: Minimal Coins & Best Score */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-3 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 tabular-nums"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.78)' }}
          >
            <span>Best {hud.bestScore.toLocaleString()}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="flex items-center gap-1.5 font-display font-bold text-amber-300">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              {hud.totalCoins.toLocaleString()} Coins
            </span>
          </div>
        </div>

        {/* Center-Left Hero Title & 4 Clean Buttons */}
        <div className="relative z-10 my-6 w-full max-w-[320px] space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <ApexLogoMark />
              <div>
                <h1 className="font-display text-4xl font-bold italic leading-[0.92] tracking-tight text-white sm:text-5xl">
                  APEX <span className="text-amber-400">ALPINE</span>
                </h1>
                <p className="mt-1 font-display text-[11px] font-semibold tracking-[0.24em] text-slate-300 uppercase">
                  Car Racing Game
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onStart}
              className="flex h-14 w-full cursor-pointer items-center justify-between rounded-xl bg-amber-400 px-6 font-display text-lg font-bold tracking-wide text-slate-950 shadow-xl transition-transform hover:scale-[1.015] hover:bg-amber-300 active:scale-[0.99]"
            >
              <span>START</span>
              <Play className="h-5 w-5 fill-slate-950" />
            </button>

            <button
              type="button"
              onClick={() => setView('garage')}
              className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-white/18 px-5 font-display text-sm font-bold tracking-wider text-white uppercase transition-colors hover:border-amber-400/70 hover:bg-white/10"
              style={{ backgroundColor: 'rgba(8, 13, 24, 0.82)' }}
            >
              <span className="flex items-center gap-2.5">
                <Car className="h-4 w-4 text-amber-400" />
                Garage
              </span>
              <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                {hud.unlockedCars.length}/{CAR_SPECS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView('maps')}
              className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-white/18 px-5 font-display text-sm font-bold tracking-wider text-white uppercase transition-colors hover:border-cyan-400/70 hover:bg-white/10"
              style={{ backgroundColor: 'rgba(8, 13, 24, 0.82)' }}
            >
              <span className="flex items-center gap-2.5">
                <MapIcon className="h-4 w-4 text-cyan-400" />
                Maps
              </span>
              <span className="text-[11px] font-semibold text-slate-300 tabular-nums">
                {hud.unlockedMaps.length}/{MAP_SPECS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-white/18 px-5 font-display text-sm font-bold tracking-wider text-white uppercase transition-colors hover:border-white/40 hover:bg-white/10"
              style={{ backgroundColor: 'rgba(8, 13, 24, 0.82)' }}
            >
              <span className="flex items-center gap-2.5">
                {hud.musicEnabled ? (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                )}
                Music
              </span>
              <span
                className={`text-[11px] font-bold ${
                  hud.musicEnabled ? 'text-emerald-300' : 'text-slate-400'
                }`}
              >
                {hud.musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom quiet active loadout summary */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 text-xs font-medium text-slate-200">
          <span>{activeCar.name}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span>{activeMap.name}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span>{hud.trafficMode === 'twoway' ? '2-Way Traffic' : 'One-Way'}</span>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2) DEDICATED GARAGE VIEW (All 6 Cars · Buy · Paint · Stats)
  // ═══════════════════════════════════════════════════════════════════════
  if (view === 'garage') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-4 sm:p-6">
        <div
          className="pointer-events-none fixed inset-y-0 left-0 w-full max-w-[520px]"
          style={{
            background:
              'linear-gradient(90deg, rgba(6, 10, 20, 0.94) 0%, rgba(6, 10, 20, 0.78) 68%, rgba(6, 10, 20, 0) 100%)',
          }}
        />

        {/* Top Bar: Back + Coins */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleBackToHome}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/18 px-3.5 font-display text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-white/15"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.85)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 font-display text-xs font-bold text-amber-300 tabular-nums"
              style={{ backgroundColor: 'rgba(8, 13, 24, 0.85)' }}
            >
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              {hud.totalCoins.toLocaleString()} Coins
            </div>
            <button
              type="button"
              onClick={onToggleSfx}
              className="flex h-9 cursor-pointer items-center rounded-lg border border-white/15 px-2.5 text-[11px] font-semibold text-white hover:bg-white/15"
              style={{ backgroundColor: 'rgba(8, 13, 24, 0.85)' }}
            >
              SFX {hud.sfxEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        {/* Left Showroom Panel */}
        <div className="relative z-10 my-3 w-full max-w-[430px] space-y-3">
          <div>
            <h2 className="font-display text-3xl font-bold italic tracking-tight text-white">
              GARAGE
            </h2>
            <p className="text-xs text-slate-300">
              {activeCar.name} · <span className="text-amber-300">{activeCar.category}</span> · {activeCar.tagline}
            </p>
          </div>

          {/* Primary Action: Equip / Start / Buy Car / Need Coins */}
          {carOwned ? (
            <button
              type="button"
              onClick={onStart}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 font-display text-sm font-bold tracking-wide text-slate-950 shadow-lg hover:bg-amber-300"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Race with {activeCar.name}</span>
            </button>
          ) : hud.totalCoins >= activeCar.costCoins ? (
            <button
              type="button"
              onClick={() => onBuyCar(activeCar.id)}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-400 px-6 font-display text-sm font-bold tracking-wide text-slate-950 shadow-lg hover:bg-emerald-300"
            >
              <Coins className="h-4 w-4" />
              <span>Buy {activeCar.name} · {activeCar.costCoins} Coins</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onSelectCar(lastOwnedCarRef.current);
                onStart();
              }}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/50 px-4 font-display text-xs font-bold tracking-wide text-amber-200 hover:bg-amber-400/15"
              style={{ backgroundColor: 'rgba(18, 26, 40, 0.9)' }}
            >
              <Lock className="h-4 w-4 text-amber-400" />
              <span>Need {activeCar.costCoins - hud.totalCoins} more coins · Race to Earn</span>
            </button>
          )}

          {/* 6 Cars Grid */}
          <div className="grid max-h-[270px] grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 sm:max-h-none">
            {CAR_SPECS.map((car) => {
              const selected = car.id === hud.selectedCar;
              const owned = hud.unlockedCars.includes(car.id);
              return (
                <button
                  key={car.id}
                  type="button"
                  onClick={() => onSelectCar(car.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    selected ? 'border-amber-400 text-white' : 'border-white/14 text-slate-200 hover:border-white/35'
                  }`}
                  style={{
                    backgroundColor: selected ? 'rgba(20, 29, 46, 0.95)' : 'rgba(8, 13, 24, 0.78)',
                  }}
                >
                  <div className="mb-1 flex w-full items-center justify-between">
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-slate-200 uppercase">
                      {car.category}
                    </span>
                    {owned ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Lock className="h-3 w-3 text-amber-300" />
                    )}
                  </div>
                  <div className="flex w-full items-center gap-1.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: car.hexSwatch }} />
                    <span className="truncate font-display text-xs font-bold">{car.name}</span>
                  </div>
                  <span
                    className={`mt-0.5 text-[10px] font-semibold tabular-nums ${
                      owned ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {owned ? 'Owned' : `${car.costCoins} coins`} · {car.topSpeedKmh} km/h
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stats */}
          <div
            className="space-y-1.5 rounded-lg border border-white/12 px-3 py-2"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.8)' }}
          >
            {[
              { label: 'Top Speed', value: activeCar.statSpeed, unit: `${activeCar.topSpeedKmh} km/h` },
              { label: 'Acceleration', value: activeCar.statAccel, unit: `${activeCar.statAccel}%` },
              { label: 'Handling', value: activeCar.statHandling, unit: `${activeCar.statHandling}%` },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2.5 text-[11px]">
                <span className="w-20 text-slate-300">{row.label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full origin-left rounded-full bg-amber-400 transition-transform duration-200 ease-out"
                    style={{ transform: `scaleX(${row.value / 100})` }}
                  />
                </div>
                <span className="w-16 text-right font-display font-semibold text-white tabular-nums">
                  {row.unit}
                </span>
              </div>
            ))}
          </div>

          {/* Metallic Paint Selector */}
          <div
            className="space-y-1.5 rounded-lg border border-white/12 px-3 py-2"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.8)' }}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
              <span>Paint Color</span>
              <span className="text-white">{activePaint.name}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              {CAR_COLORS.map((paint) => {
                const active = paint.hex === hud.selectedColorHex;
                return (
                  <button
                    key={paint.id}
                    type="button"
                    title={paint.name}
                    aria-label={`Paint ${paint.name}`}
                    onClick={() => onSelectColor(paint.hex)}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 transition-transform hover:scale-110 ${
                      active ? 'scale-110 border-white' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: paint.hex }}
                  >
                    {active && (
                      <Check
                        className={`h-3.5 w-3.5 ${
                          paint.id === 'silver' || paint.id === 'gold' || paint.id === 'white' || paint.id === 'lime'
                            ? 'text-slate-950'
                            : 'text-white'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden text-xs text-slate-300 sm:block">
          Live 3D preview updates as you pick any car or paint color.
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 3) DEDICATED MAPS VIEW (4 Live-Preview Worlds · Lighting · Traffic Mode)
  // ═══════════════════════════════════════════════════════════════════════
  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto p-4 sm:p-6">
      <div
        className="pointer-events-none fixed inset-y-0 left-0 w-full max-w-[520px]"
        style={{
          background:
            'linear-gradient(90deg, rgba(6, 10, 20, 0.94) 0%, rgba(6, 10, 20, 0.76) 68%, rgba(6, 10, 20, 0) 100%)',
        }}
      />

      {/* Top Bar: Back + Coins */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleBackToHome}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-white/18 px-3.5 font-display text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-white/15"
          style={{ backgroundColor: 'rgba(8, 13, 24, 0.85)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <div
          className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 font-display text-xs font-bold text-amber-300 tabular-nums"
          style={{ backgroundColor: 'rgba(8, 13, 24, 0.85)' }}
        >
          <Coins className="h-3.5 w-3.5 text-amber-400" />
          {hud.totalCoins.toLocaleString()} Coins
        </div>
      </div>

      {/* Left Maps Panel */}
      <div className="relative z-10 my-3 w-full max-w-[430px] space-y-3">
        <div>
          <h2 className="font-display text-3xl font-bold italic tracking-tight text-white">
            MAPS
          </h2>
          <p className="text-xs text-slate-300">
            {activeMap.name} · {activeMap.tagline}
          </p>
        </div>

        {/* Primary Action: Race / Unlock Map / Need Coins */}
        {mapOwned ? (
          <button
            type="button"
            onClick={onStart}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 font-display text-sm font-bold tracking-wide text-slate-950 shadow-lg hover:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-slate-950" />
            <span>Race on {activeMap.name}</span>
          </button>
        ) : hud.totalCoins >= activeMap.costCoins ? (
          <button
            type="button"
            onClick={() => onBuyMap(activeMap.id)}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 font-display text-sm font-bold tracking-wide text-slate-950 shadow-lg hover:bg-cyan-300"
          >
            <Coins className="h-4 w-4" />
            <span>Unlock {activeMap.name} · {activeMap.costCoins} Coins</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onSelectMap(lastOwnedMapRef.current);
              onStart();
            }}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-cyan-400/50 px-4 font-display text-xs font-bold tracking-wide text-cyan-200 hover:bg-cyan-400/15"
            style={{ backgroundColor: 'rgba(12, 22, 38, 0.9)' }}
          >
            <Lock className="h-4 w-4 text-cyan-400" />
            <span>Need {activeMap.costCoins - hud.totalCoins} more coins · Race to Earn</span>
          </button>
        )}

        {/* 4 Map Cards */}
        <div className="grid grid-cols-2 gap-2">
          {MAP_SPECS.map((m) => {
            const selected = m.id === hud.selectedMap;
            const owned = hud.unlockedMaps.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMap(m.id)}
                className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                  selected ? 'border-cyan-400' : 'border-white/15 hover:border-white/40'
                }`}
                style={{ backgroundColor: 'rgba(8, 13, 24, 0.86)' }}
              >
                <div
                  className="relative flex h-16 w-full items-start justify-between p-2"
                  style={{ background: m.previewGradient }}
                >
                  <span className="rounded bg-black/45 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase">
                    {m.defaultTimeOfDay}
                  </span>
                  {owned ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 tabular-nums">
                      <Lock className="h-2.5 w-2.5" />
                      {m.costCoins}
                    </span>
                  )}
                </div>
                <div className="p-2">
                  <div className="font-display text-xs font-bold text-white">{m.name}</div>
                  <div className="mt-0.5 text-[10px] leading-tight text-slate-300">{m.tagline}</div>
                  <div
                    className={`mt-1 text-[10px] font-semibold ${
                      owned ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {owned ? (selected ? 'Selected' : 'Unlocked') : `${m.costCoins} coins`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Time of Day & Traffic Mode */}
        <div className="grid grid-cols-2 gap-2">
          <div
            className="flex items-center gap-0.5 rounded-lg border border-white/15 p-1"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.84)' }}
          >
            {(
              [
                { id: 'sunset', label: 'Sunset', Icon: Sunset },
                { id: 'night', label: 'Night', Icon: Moon },
                { id: 'day', label: 'Day', Icon: Sun },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTimeOfDay(id)}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-md py-2 text-[11px] font-semibold transition-colors ${
                  hud.timeOfDay === id ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div
            className="grid grid-cols-2 gap-0.5 rounded-lg border border-white/15 p-1"
            style={{ backgroundColor: 'rgba(8, 13, 24, 0.84)' }}
          >
            <button
              type="button"
              onClick={() => onSelectMode('oneway')}
              className={`cursor-pointer rounded-md py-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                hud.trafficMode === 'oneway' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              One-Way
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('twoway')}
              className={`cursor-pointer rounded-md py-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                hud.trafficMode === 'twoway' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              2-Way 2x
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-10 hidden text-xs text-slate-300 sm:block">
        Tap any map card to preview the full 3D environment live behind your car.
      </div>
    </div>
  );
}
