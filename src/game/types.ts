export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';
export type TrafficMode = 'oneway' | 'twoway';
export type CameraMode = 'chase' | 'high' | 'hood';
export type TimeOfDay = 'sunset' | 'night' | 'day';
export type CarId = 'apex_rs' | 'tuner_rx' | 'muscle_v8' | 'valkyrie' | 'solaris' | 'formula_x';
export type MapId = 'alpine' | 'desert' | 'neon_city' | 'arctic';

export interface CarSpec {
  id: CarId;
  name: string;
  tagline: string;
  category: string;
  primaryColor: number;
  accentColor: number;
  stripeColor: number;
  caliperColor: number;
  underglowColor: number;
  hexSwatch: string;
  topSpeedKmh: number;      // normal max speed
  nitroBonusKmh: number;    // extra speed on nitro
  acceleration: number;     // normalized accel multiplier
  handling: number;         // normalized lateral responsiveness
  nitroRate: number;        // charge multiplier
  statSpeed: number;
  statAccel: number;
  statHandling: number;
  spoilerStyle: 'gt' | 'ducktail' | 'wing' | 'drift' | 'lmp';
  costCoins: number;
}

export interface MapSpec {
  id: MapId;
  name: string;
  tagline: string;
  costCoins: number;
  accentHex: string;
  previewGradient: string;
  defaultTimeOfDay: TimeOfDay;
}

export const ROAD_WIDTH = 16.0; // 4 lanes × 4.0m
export const LANE_WIDTH = 4.0;
export const LANE_CENTERS: readonly number[] = [-6.0, -2.0, 2.0, 6.0];
export const PLAYER_MAX_X = ROAD_WIDTH / 2 - 1.15;
export const CHUNK_LENGTH = 80;
export const NUM_CHUNKS = 7;

export interface PaintOption {
  id: string;
  name: string;
  hex: string;
  color: number;
}

export const CAR_COLORS: readonly PaintOption[] = [
  { id: 'silver', name: 'Liquid Silver', hex: '#cbd5e1', color: 0xcbd5e1 },
  { id: 'crimson', name: 'Rosso Corsa', hex: '#dc2626', color: 0xdc2626 },
  { id: 'cobalt', name: 'Electric Blue', hex: '#2563eb', color: 0x2563eb },
  { id: 'cyan', name: 'Hyper Cyan', hex: '#06b6d4', color: 0x06b6d4 },
  { id: 'gold', name: 'Sunset Gold', hex: '#f59e0b', color: 0xf59e0b },
  { id: 'lime', name: 'Acid Lime', hex: '#84cc16', color: 0x84cc16 },
  { id: 'emerald', name: 'British Green', hex: '#059669', color: 0x059669 },
  { id: 'white', name: 'Pearl White', hex: '#f1f5f9', color: 0xf1f5f9 },
  { id: 'obsidian', name: 'Stealth Black', hex: '#1e2430', color: 0x1e2430 },
  { id: 'violet', name: 'Midnight Purple', hex: '#7c3aed', color: 0x7c3aed },
];

export const CAR_SPECS: readonly CarSpec[] = [
  {
    id: 'apex_rs',
    name: 'Corsa GTB V8',
    category: 'Exotic',
    tagline: 'Italian mid-engine exotic',
    primaryColor: 0xdc2626,
    accentColor: 0x0f141d,
    stripeColor: 0xf8fafc,
    caliperColor: 0xfacc15,
    underglowColor: 0x38bdf8,
    hexSwatch: '#dc2626',
    topSpeedKmh: 252,
    nitroBonusKmh: 82,
    acceleration: 0.96,
    handling: 1.0,
    nitroRate: 1.0,
    statSpeed: 74,
    statAccel: 76,
    statHandling: 82,
    spoilerStyle: 'wing',
    costCoins: 0,
  },
  {
    id: 'tuner_rx',
    name: 'Kaze RX-7 GT',
    category: 'JDM Drift',
    tagline: 'Widebody twin-turbo drifter',
    primaryColor: 0x06b6d4,
    accentColor: 0x111318,
    stripeColor: 0xf59e0b,
    caliperColor: 0xf97316,
    underglowColor: 0x22d3ee,
    hexSwatch: '#06b6d4',
    topSpeedKmh: 266,
    nitroBonusKmh: 92,
    acceleration: 1.05,
    handling: 1.14,
    nitroRate: 1.1,
    statSpeed: 80,
    statAccel: 84,
    statHandling: 94,
    spoilerStyle: 'drift',
    costCoins: 90,
  },
  {
    id: 'muscle_v8',
    name: 'Titan SRT V8',
    category: 'Muscle',
    tagline: 'Supercharged blower beast',
    primaryColor: 0x1e2430,
    accentColor: 0x111827,
    stripeColor: 0xdc2626,
    caliperColor: 0xef4444,
    underglowColor: 0xf97316,
    hexSwatch: '#ef4444',
    topSpeedKmh: 274,
    nitroBonusKmh: 98,
    acceleration: 1.15,
    handling: 0.95,
    nitroRate: 1.15,
    statSpeed: 85,
    statAccel: 92,
    statHandling: 78,
    spoilerStyle: 'ducktail',
    costCoins: 180,
  },
  {
    id: 'valkyrie',
    name: 'Veloce V12',
    category: 'Hypercar',
    tagline: 'V12 track-bred Ferrari icon',
    primaryColor: 0xf59e0b,
    accentColor: 0x111318,
    stripeColor: 0xf8fafc,
    caliperColor: 0xfacc15,
    underglowColor: 0xff3b30,
    hexSwatch: '#f59e0b',
    topSpeedKmh: 286,
    nitroBonusKmh: 102,
    acceleration: 1.18,
    handling: 1.12,
    nitroRate: 1.2,
    statSpeed: 91,
    statAccel: 93,
    statHandling: 92,
    spoilerStyle: 'gt',
    costCoins: 280,
  },
  {
    id: 'solaris',
    name: 'Chiron W16',
    category: 'Hypercar',
    tagline: 'Quad-turbo speed king',
    primaryColor: 0x2563eb,
    accentColor: 0x0f172a,
    stripeColor: 0xe2e8f0,
    caliperColor: 0x06b6d4,
    underglowColor: 0x3b82f6,
    hexSwatch: '#2563eb',
    topSpeedKmh: 304,
    nitroBonusKmh: 112,
    acceleration: 1.24,
    handling: 1.16,
    nitroRate: 1.28,
    statSpeed: 97,
    statAccel: 96,
    statHandling: 95,
    spoilerStyle: 'ducktail',
    costCoins: 420,
  },
  {
    id: 'formula_x',
    name: 'Apex Valkyr X',
    category: 'Prototype',
    tagline: 'Le Mans shark-fin hyper-jet',
    primaryColor: 0x7c3aed,
    accentColor: 0x090d16,
    stripeColor: 0x22d3ee,
    caliperColor: 0x22d3ee,
    underglowColor: 0xa855f7,
    hexSwatch: '#a855f7',
    topSpeedKmh: 322,
    nitroBonusKmh: 125,
    acceleration: 1.32,
    handling: 1.24,
    nitroRate: 1.36,
    statSpeed: 100,
    statAccel: 100,
    statHandling: 100,
    spoilerStyle: 'lmp',
    costCoins: 600,
  },
];

export const MAP_SPECS: readonly MapSpec[] = [
  {
    id: 'alpine',
    name: 'Alpine Pass',
    tagline: 'Green mountains & pine highway',
    costCoins: 0,
    accentHex: '#22c55e',
    previewGradient: 'linear-gradient(135deg, #1b4332 0%, #2d6a4f 45%, #d97706 100%)',
    defaultTimeOfDay: 'sunset',
  },
  {
    id: 'desert',
    name: 'Red Rock Canyon',
    tagline: 'Sandstone mesas & desert highway',
    costCoins: 120,
    accentHex: '#f97316',
    previewGradient: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 50%, #fbbf24 100%)',
    defaultTimeOfDay: 'sunset',
  },
  {
    id: 'neon_city',
    name: 'Neon Cyber City',
    tagline: 'Skyscrapers & glowing night express',
    costCoins: 250,
    accentHex: '#06b6d4',
    previewGradient: 'linear-gradient(135deg, #090d24 0%, #1e1b4b 50%, #0891b2 100%)',
    defaultTimeOfDay: 'night',
  },
  {
    id: 'arctic',
    name: 'Arctic Glacier',
    tagline: 'Snow peaks, ice road & snowfall',
    costCoins: 400,
    accentHex: '#7dd3fc',
    previewGradient: 'linear-gradient(135deg, #0f2942 0%, #3b82f6 52%, #e0f2fe 100%)',
    defaultTimeOfDay: 'day',
  },
];

const VALID_CAR_IDS: readonly CarId[] = CAR_SPECS.map((c) => c.id);
const VALID_MAP_IDS: readonly MapId[] = MAP_SPECS.map((m) => m.id);

export function getCarSpec(id: CarId): CarSpec {
  return CAR_SPECS.find((c) => c.id === id) ?? CAR_SPECS[0];
}

export function getMapSpec(id: MapId): MapSpec {
  return MAP_SPECS.find((m) => m.id === id) ?? MAP_SPECS[0];
}

export interface ToastEvent {
  id: number;
  label: string;
  detail: string;
  tone: 'amber' | 'cyan' | 'emerald' | 'red';
}

export interface HudSnapshot {
  phase: GamePhase;
  speedKmh: number;
  maxSpeedKmh: number;
  rpmRatio: number; // 0..1
  gear: number;     // 1..6
  nitro: number;    // 0..100
  nitroActive: boolean;
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  distanceKm: number;
  runCoins: number;
  totalCoins: number;
  nearMisses: number;
  topSpeedKmh: number;
  combo: number;
  comboTimer: number; // 0..1
  selectedCar: CarId;
  unlockedCars: CarId[];
  selectedMap: MapId;
  unlockedMaps: MapId[];
  selectedColorHex: string;
  trafficMode: TrafficMode;
  timeOfDay: TimeOfDay;
  cameraMode: CameraMode;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  wrongWay: boolean;
  toast: ToastEvent | null;
}

export interface PersistedData {
  bestScore: number;
  totalCoins: number;
  selectedCar: CarId;
  unlockedCars: CarId[];
  selectedMap: MapId;
  unlockedMaps: MapId[];
  selectedColorHex: string;
  trafficMode: TrafficMode;
  timeOfDay: TimeOfDay;
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

const STORAGE_KEY = 'apex_alpine_save_v1';

export function loadSaveData(): PersistedData {
  const defaults: PersistedData = {
    bestScore: 0,
    totalCoins: 0,
    selectedCar: 'apex_rs',
    unlockedCars: ['apex_rs'],
    selectedMap: 'alpine',
    unlockedMaps: ['alpine'],
    selectedColorHex: '#dc2626',
    trafficMode: 'oneway',
    timeOfDay: 'sunset',
    musicEnabled: true,
    sfxEnabled: true,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedData>;

    const validCars: CarId[] = Array.isArray(parsed.unlockedCars)
      ? parsed.unlockedCars.filter((c): c is CarId => VALID_CAR_IDS.includes(c as CarId))
      : ['apex_rs'];
    if (!validCars.includes('apex_rs')) validCars.unshift('apex_rs');

    const selCar: CarId = VALID_CAR_IDS.includes(parsed.selectedCar as CarId)
      ? (parsed.selectedCar as CarId)
      : 'apex_rs';

    const validMaps: MapId[] = Array.isArray(parsed.unlockedMaps)
      ? parsed.unlockedMaps.filter((m): m is MapId => VALID_MAP_IDS.includes(m as MapId))
      : ['alpine'];
    if (!validMaps.includes('alpine')) validMaps.unshift('alpine');

    const selMap: MapId = VALID_MAP_IDS.includes(parsed.selectedMap as MapId)
      ? (parsed.selectedMap as MapId)
      : 'alpine';

    const validColor =
      typeof parsed.selectedColorHex === 'string' && CAR_COLORS.some((c) => c.hex === parsed.selectedColorHex)
        ? parsed.selectedColorHex
        : defaults.selectedColorHex;

    return {
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0 ? Math.floor(parsed.totalCoins) : 0,
      selectedCar: validCars.includes(selCar) ? selCar : 'apex_rs',
      unlockedCars: validCars,
      selectedMap: validMaps.includes(selMap) ? selMap : 'alpine',
      unlockedMaps: validMaps,
      selectedColorHex: validColor,
      trafficMode: parsed.trafficMode === 'twoway' ? 'twoway' : 'oneway',
      timeOfDay: parsed.timeOfDay === 'night' || parsed.timeOfDay === 'day' ? parsed.timeOfDay : 'sunset',
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
    };
  } catch {
    return defaults;
  }
}

export function writeSaveData(data: PersistedData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}
