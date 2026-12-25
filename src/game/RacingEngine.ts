import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RacingAudio } from './audio';
import {
  buildPlayerSupercar,
  buildTrafficVehicle,
  PlayerCarRig,
  TRAFFIC_PALETTES,
  TrafficCarRig,
  TrafficKind,
} from './carBuilder';
import { AlpineEnvironment, createAlpineEnvironment } from './environment';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  CameraMode,
  CAR_COLORS,
  CarId,
  GamePhase,
  getCarSpec,
  getMapSpec,
  HudSnapshot,
  LANE_CENTERS,
  loadSaveData,
  MapId,
  PLAYER_MAX_X,
  TimeOfDay,
  ToastEvent,
  TrafficMode,
  writeSaveData,
} from './types';

interface ActiveTraffic {
  rig: TrafficCarRig;
  lane: number;
  x: number;
  z: number;
  speedMs: number;
  oncoming: boolean;
  nearMissed: boolean;
}

interface ActiveCoin {
  mesh: THREE.Group;
  x: number;
  z: number;
  phase: number;
}

interface ActiveNitro {
  mesh: THREE.Group;
  x: number;
  z: number;
  phase: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

// Module-scope reusable scratch objects (zero GC in render loop)
const _camTarget = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const MAX_PARTICLES = 90;
const ATMOS_COUNT = 220;

interface AtmosStreak {
  x: number;
  y: number;
  z: number;
  speedMul: number;
}

export class RacingEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextLost?: (lost: boolean) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTexturePack;
  private env: AlpineEnvironment;
  private audio: RacingAudio;

  private playerRig: PlayerCarRig;
  private trafficPool: ActiveTraffic[] = [];
  private activeCoins: ActiveCoin[] = [];
  private activeNitros: ActiveNitro[] = [];
  private coinGeo: THREE.CylinderGeometry;
  private coinFaceMat: THREE.MeshStandardMaterial;
  private coinRimMat: THREE.MeshStandardMaterial;
  private nitroCanGeo: THREE.CylinderGeometry;
  private nitroMat: THREE.MeshStandardMaterial;
  private nitroRingGeo: THREE.TorusGeometry;

  private envMapTexture: THREE.Texture | null = null;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private atmosLines: THREE.LineSegments;
  private atmosMat: THREE.LineBasicMaterial;
  private atmosPosArray: Float32Array;
  private atmosStreaks: AtmosStreak[] = [];

  // Game state
  private phase: GamePhase = 'menu';
  private selectedCar: CarId;
  private unlockedCars: CarId[];
  private selectedMap: MapId;
  private unlockedMaps: MapId[];
  private selectedColorHex: string;
  private trafficMode: TrafficMode;
  private timeOfDay: TimeOfDay;
  private cameraMode: CameraMode = 'chase';
  private musicEnabled: boolean;
  private sfxEnabled: boolean;
  private bestScore: number;
  private totalCoins: number;
  private backfireTimer = 0;
  private driftSmokeAccum = 0;

  // Dynamic run values
  private playerX = 0;
  private lateralVel = 0;
  private speedMs = 28; // m/s (1 m/s = 3.6 km/h)
  private distanceM = 0;
  private score = 0;
  private runCoins = 0;
  private nearMisses = 0;
  private topSpeedKmh = 0;
  private nitro = 65;
  private nitroActive = false;
  private combo = 0;
  private comboTimer = 0; // seconds remaining
  private isNewRecord = false;
  private crashTimer = 0;
  private shakeIntensity = 0;
  private currentSteer = 0;
  private currentBodyRoll = 0;
  private currentBodyPitch = 0;
  private wheelSpin = 0;

  private trafficSpawnTimer = 0;
  private coinSpawnTimer = 0;
  private nitroSpawnTimer = 0;
  private toast: ToastEvent | null = null;
  private toastTimer = 0;
  private toastIdCounter = 1;

  // Input flags
  private keys = new Set<string>();
  private touchSteer = 0; // -1, 0, +1
  private touchGas = false;
  private touchBrake = false;
  private touchNitro = false;

  // Loop management
  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  // Listeners bound for clean removal
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;
  private boundUnlockAudio: () => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost?: (lost: boolean) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;

    const save = loadSaveData();
    this.bestScore = save.bestScore;
    this.totalCoins = save.totalCoins;
    this.selectedCar = save.selectedCar;
    this.unlockedCars = [...save.unlockedCars];
    this.selectedMap = save.selectedMap;
    this.unlockedMaps = [...save.unlockedMaps];
    this.selectedColorHex = save.selectedColorHex;
    this.trafficMode = save.trafficMode;
    this.timeOfDay = save.timeOfDay;
    this.musicEnabled = save.musicEnabled;
    this.sfxEnabled = save.sfxEnabled;

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) strictly for rendering cost
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'default',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#70aee0');

    // Dynamic NFS sky & highway light-strip PMREM reflection map for clearcoat paint, rims & glass
    this.applyEnvironment(this.timeOfDay);

    this.camera = new THREE.PerspectiveCamera(61, width / height, 0.25, 620);
    this.camera.position.set(4.8, 2.2, 6.2);

    this.textures = createProceduralTextures(this.renderer);
    this.env = createAlpineEnvironment(
      this.scene,
      this.textures,
      this.trafficMode === 'twoway',
      this.timeOfDay,
      this.selectedMap
    );
    this.audio = new RacingAudio();
    this.audio.setMusicEnabled(this.musicEnabled);
    this.audio.setSfxEnabled(this.sfxEnabled);

    // Player NFS widebody supercar
    this.playerRig = this.createPlayerRig(this.selectedCar, this.selectedColorHex);
    this.scene.add(this.playerRig.root);

    // Shared collectible geometries/materials
    this.coinGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.16, 20);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinFaceMat = new THREE.MeshStandardMaterial({
      map: this.textures.coinFace,
      metalness: 0.9,
      roughness: 0.18,
      emissive: 0x704b04,
      emissiveIntensity: 0.35,
    });
    this.coinRimMat = new THREE.MeshStandardMaterial({
      color: 0xf4c236,
      metalness: 0.94,
      roughness: 0.2,
    });

    this.nitroCanGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.05, 14);
    this.nitroMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 1.25,
      metalness: 0.5,
      roughness: 0.2,
    });
    this.nitroRingGeo = new THREE.TorusGeometry(0.62, 0.06, 8, 20);

    // Pooled instanced particle system
    const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(1, 1, 1),
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.particleMesh.instanceColor!.needsUpdate = true;

    // Atmospheric rain / sunlit speed streaks (single draw call LineSegments)
    this.atmosPosArray = new Float32Array(ATMOS_COUNT * 2 * 3);
    for (let i = 0; i < ATMOS_COUNT; i++) {
      this.atmosStreaks.push({
        x: (Math.random() - 0.5) * 44,
        y: 0.4 + Math.random() * 16,
        z: -95 + Math.random() * 112,
        speedMul: 0.8 + Math.random() * 0.55,
      });
    }
    const atmosGeo = new THREE.BufferGeometry();
    atmosGeo.setAttribute('position', new THREE.BufferAttribute(this.atmosPosArray, 3));
    this.atmosMat = new THREE.LineBasicMaterial({
      color: this.getAtmosphereColor(this.timeOfDay),
      transparent: true,
      opacity: this.getAtmosphereOpacity(this.timeOfDay),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.atmosLines = new THREE.LineSegments(atmosGeo, this.atmosMat);
    this.atmosLines.frustumCulled = false;
    this.scene.add(this.atmosLines);

    // Seed gentle decorative menu traffic so the highway feels alive behind the start screen
    this.seedAmbientShowroom();

    // Bind window/canvas events
    this.boundResize = this.handleResize.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.onContextLost?.(true);
    };
    this.boundContextRestored = () => {
      this.onContextLost?.(false);
    };
    this.boundUnlockAudio = () => {
      this.audio.unlock();
    };
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('pointerdown', this.boundUnlockAudio, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.boundContextRestored);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.emitHud();
    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
  }

  private seedAmbientShowroom(): void {
    this.clearDynamicEntities();
    // Place two scenic traffic cars far ahead in side lanes
    this.spawnTrafficInLane(0, -68);
    this.spawnTrafficInLane(3, -120);
    // And a nice curving line of gleaming coins down the highway
    for (let i = 0; i < 4; i++) {
      this.spawnCoin(LANE_CENTERS[1], -32 - i * 8);
    }
  }

  private createPlayerRig(carId: CarId, colorHex: string): PlayerCarRig {
    const colorNum = parseInt(colorHex.replace('#', ''), 16);
    return buildPlayerSupercar(
      getCarSpec(carId),
      {
        contactShadow: this.textures.contactShadow,
        headlightBeam: this.textures.headlightBeam,
        underglow: this.textures.underglowTex,
        carbonFiber: this.textures.carbonFiber,
      },
      this.timeOfDay,
      Number.isFinite(colorNum) ? colorNum : undefined
    );
  }

  public startRace(): void {
    // Never launch a locked car or locked map; fall back to first owned
    if (!this.unlockedCars.includes(this.selectedCar)) {
      this.selectedCar = this.unlockedCars[0] ?? 'apex_rs';
      this.rebuildPlayerRig();
    }
    if (!this.unlockedMaps.includes(this.selectedMap)) {
      this.selectedMap = this.unlockedMaps[0] ?? 'alpine';
      this.env.setMap(this.selectedMap);
      this.applyEnvironment(this.timeOfDay);
      this.atmosMat.color.setHex(this.getAtmosphereColor(this.timeOfDay));
    }
    this.audio.unlock();
    this.clearDynamicEntities();

    this.phase = 'playing';
    this.playerX = 2.0;
    this.lateralVel = 0;
    this.speedMs = 0;
    this.distanceM = 0;
    this.score = 0;
    this.runCoins = 0;
    this.nearMisses = 0;
    this.topSpeedKmh = 0;
    this.nitro = 60;
    this.nitroActive = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.isNewRecord = false;
    this.crashTimer = 0;
    this.shakeIntensity = 0;
    this.currentSteer = 0;
    this.currentBodyRoll = 0;
    this.currentBodyPitch = 0;
    this.playerRig.root.position.set(this.playerX, 0, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    this.playerRig.bodyGroup.rotation.set(0, 0, 0);

    // Friendly initial waves far enough ahead to react comfortably once launched
    this.spawnTrafficInLane(0, -78);
    this.spawnTrafficInLane(2, -118);
    this.spawnCoinArc(2, -52, 5);
    this.trafficSpawnTimer = 1.2;
    this.coinSpawnTimer = 2.2;
    this.nitroSpawnTimer = 10;
    this.toast = { id: this.toastIdCounter++, label: 'Hold W / ↑ or SPEED', detail: 'Launch', tone: 'emerald' };
    this.toastTimer = 2.6;

    this.audio.setEngineActive(true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.setEngineActive(false);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.audio.setEngineActive(true);
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.nitroActive = false;
    this.audio.setEngineActive(false);
    this.playerX = 0;
    this.lateralVel = 0;
    this.speedMs = 26;
    this.currentBodyRoll = 0;
    this.currentBodyPitch = 0;
    this.playerRig.root.position.set(0, 0, 0);
    this.playerRig.root.rotation.set(0, 0, 0);
    this.playerRig.bodyGroup.rotation.set(0, 0, 0);
    this.playerRig.nitroFlames.forEach((f) => (f.visible = false));
    this.playerRig.nitroInnerFlames.forEach((f) => (f.visible = false));
    this.playerRig.backfireMeshes.forEach((f) => (f.visible = false));
    this.playerRig.nitroLight.intensity = 0;
    // Revert preview to first owned car/map if user left garage on a locked item
    if (!this.unlockedCars.includes(this.selectedCar)) {
      this.selectedCar = this.unlockedCars[0] ?? 'apex_rs';
      this.rebuildPlayerRig();
    }
    if (!this.unlockedMaps.includes(this.selectedMap)) {
      this.selectedMap = this.unlockedMaps[0] ?? 'alpine';
      this.env.setMap(this.selectedMap);
      this.applyEnvironment(this.timeOfDay);
      this.atmosMat.color.setHex(this.getAtmosphereColor(this.timeOfDay));
    }
    this.seedAmbientShowroom();
    this.emitHud();
  }

  private rebuildPlayerRig(): void {
    this.scene.remove(this.playerRig.root);
    this.playerRig.dispose();
    this.playerRig = this.createPlayerRig(this.selectedCar, this.selectedColorHex);
    this.playerRig.root.position.set(this.playerX, 0, 0);
    this.scene.add(this.playerRig.root);
  }

  public selectCar(carId: CarId): void {
    if (this.selectedCar === carId) return;
    this.selectedCar = carId;
    if (this.unlockedCars.includes(carId)) {
      this.persist();
    }
    this.rebuildPlayerRig();
    this.emitHud();
  }

  public buyCar(carId: CarId): void {
    const spec = getCarSpec(carId);
    if (this.unlockedCars.includes(carId)) {
      this.selectCar(carId);
      return;
    }
    if (this.totalCoins < spec.costCoins) return;
    this.audio.unlock();
    this.totalCoins -= spec.costCoins;
    this.unlockedCars = [...this.unlockedCars, carId];
    this.selectedCar = carId;
    this.rebuildPlayerRig();
    this.audio.playCoin(7);
    this.spawnBurst(0, 1.1, 0, 26, 0xfbbf24, 9.5);
    this.persist();
    this.emitHud();
  }

  public selectMap(mapId: MapId): void {
    if (this.selectedMap === mapId) return;
    this.selectedMap = mapId;
    const spec = getMapSpec(mapId);
    this.timeOfDay = spec.defaultTimeOfDay;
    this.env.setMap(mapId);
    this.env.setTimeOfDay(this.timeOfDay);
    this.playerRig.setTimeOfDay(this.timeOfDay);
    this.applyEnvironment(this.timeOfDay);
    this.atmosMat.color.setHex(this.getAtmosphereColor(this.timeOfDay));
    this.atmosMat.opacity = this.getAtmosphereOpacity(this.timeOfDay);
    if (this.unlockedMaps.includes(mapId)) {
      this.persist();
    }
    this.emitHud();
  }

  public buyMap(mapId: MapId): void {
    const spec = getMapSpec(mapId);
    if (this.unlockedMaps.includes(mapId)) {
      this.selectMap(mapId);
      return;
    }
    if (this.totalCoins < spec.costCoins) return;
    this.audio.unlock();
    this.totalCoins -= spec.costCoins;
    this.unlockedMaps = [...this.unlockedMaps, mapId];
    this.selectedMap = mapId;
    this.timeOfDay = spec.defaultTimeOfDay;
    this.env.setMap(mapId);
    this.env.setTimeOfDay(this.timeOfDay);
    this.playerRig.setTimeOfDay(this.timeOfDay);
    this.applyEnvironment(this.timeOfDay);
    this.atmosMat.color.setHex(this.getAtmosphereColor(this.timeOfDay));
    this.atmosMat.opacity = this.getAtmosphereOpacity(this.timeOfDay);
    this.audio.playCoin(8);
    this.spawnBurst(0, 1.4, -2, 30, 0x22d3ee, 10.5);
    this.persist();
    this.emitHud();
  }

  public setCarColor(hex: string): void {
    if (!CAR_COLORS.some((c) => c.hex === hex)) return;
    this.selectedColorHex = hex;
    const colorNum = parseInt(hex.replace('#', ''), 16);
    if (Number.isFinite(colorNum)) {
      this.playerRig.setPaintColor(colorNum);
    }
    this.persist();
    this.emitHud();
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    if (this.timeOfDay === tod) return;
    this.timeOfDay = tod;
    this.env.setTimeOfDay(tod);
    this.playerRig.setTimeOfDay(tod);
    this.applyEnvironment(tod);
    this.atmosMat.color.setHex(this.getAtmosphereColor(tod));
    this.atmosMat.opacity = this.getAtmosphereOpacity(tod);
    this.persist();
    this.emitHud();
  }

  private getAtmosphereColor(tod: TimeOfDay): number {
    if (this.selectedMap === 'arctic') return 0xe8f6ff;
    if (this.selectedMap === 'neon_city') return 0x67e8f9;
    if (this.selectedMap === 'desert') return 0xffcc88;
    if (tod === 'night') return 0x9bd2ff;
    if (tod === 'sunset') return 0xffcf94;
    return 0xeef6ff;
  }

  private getAtmosphereOpacity(tod: TimeOfDay): number {
    if (this.selectedMap === 'arctic') return 0.62;
    if (this.selectedMap === 'neon_city') return 0.52;
    if (this.selectedMap === 'desert') return 0.28;
    if (tod === 'night') return 0.44;
    if (tod === 'sunset') return 0.22;
    return 0.14;
  }

  private applyEnvironment(tod: TimeOfDay): void {
    let nextTex: THREE.Texture | null = null;
    try {
      nextTex = this.buildNfsEnvTexture(tod);
    } catch {
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        nextTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        pmrem.dispose();
      } catch {
        nextTex = null;
      }
    }
    if (nextTex) {
      if (this.envMapTexture) {
        this.envMapTexture.dispose();
      }
      this.envMapTexture = nextTex;
      this.scene.environment = nextTex;
    }
  }

  private buildNfsEnvTexture(tod: TimeOfDay): THREE.Texture {
    const envScene = new THREE.Scene();
    const disposables: Array<{ dispose: () => void }> = [];

    const addPanel = (
      w: number,
      h: number,
      color: number,
      pos: [number, number, number],
      rot: [number, number, number]
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
      disposables.push(geo, mat);
    };

    if (this.selectedMap === 'neon_city') {
      envScene.background = new THREE.Color('#0c0824');
      addPanel(60, 18, 0x1e1045, [0, 14, 0], [Math.PI / 2, 0, 0]);
      addPanel(46, 8, 0x06b6d4, [0, 3, -24], [0, 0, 0]);
      addPanel(1.6, 48, 0x22d3ee, [-6.5, 10, 0], [Math.PI / 2, 0, 0]);
      addPanel(1.6, 48, 0xf472b6, [6.5, 10, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.6, 40, 0xec4899, [-13, 3.2, 0], [0, Math.PI / 2, 0]);
      addPanel(2.6, 40, 0x22d3ee, [13, 3.2, 0], [0, -Math.PI / 2, 0]);
      addPanel(32, 38, 0x070a14, [0, -5, 0], [-Math.PI / 2, 0, 0]);
    } else if (this.selectedMap === 'desert') {
      envScene.background = new THREE.Color('#7a3520');
      addPanel(60, 20, 0xc2410c, [0, 14, 0], [Math.PI / 2, 0, 0]);
      addPanel(50, 10, 0xf59e0b, [0, 3.5, -24], [0, 0, 0]);
      addPanel(2.0, 46, 0xffe4b5, [-6.5, 10.5, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.0, 46, 0xffd28a, [6.5, 10.5, 0], [Math.PI / 2, 0, 0]);
      addPanel(3.2, 42, 0xd97706, [-14, 2.5, 0], [0, Math.PI / 2, 0]);
      addPanel(3.2, 42, 0xb45309, [14, 2.5, 0], [0, -Math.PI / 2, 0]);
      addPanel(38, 40, 0x3b1f14, [0, -5, 0], [-Math.PI / 2, 0, 0]);
    } else if (this.selectedMap === 'arctic') {
      envScene.background = new THREE.Color('#9ec5e6');
      addPanel(60, 24, 0xe8f5ff, [0, 15, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.8, 48, 0xffffff, [-7, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.8, 48, 0xdbf0ff, [7, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(3.5, 40, 0x38bdf8, [-15, 1.5, 0], [0, Math.PI / 2, 0]);
      addPanel(3.5, 40, 0x7dd3fc, [15, 1.5, 0], [0, -Math.PI / 2, 0]);
      addPanel(40, 42, 0x6286a6, [0, -5, 0], [-Math.PI / 2, 0, 0]);
    } else if (tod === 'night') {
      envScene.background = new THREE.Color('#0c1730');
      addPanel(60, 18, 0x162b54, [0, 14, 0], [Math.PI / 2, 0, 0]);
      addPanel(46, 8, 0x264d8c, [0, 3, -24], [0, 0, 0]);
      addPanel(1.4, 48, 0xdceeff, [-5.5, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(1.4, 48, 0xdceeff, [5.5, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(0.9, 44, 0x7dd3fc, [0, 12, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.4, 40, 0xff8a3d, [-13, 3.2, 0], [0, Math.PI / 2, 0]);
      addPanel(2.4, 40, 0x38bdf8, [13, 3.2, 0], [0, -Math.PI / 2, 0]);
      addPanel(32, 38, 0x0b1220, [0, -5, 0], [-Math.PI / 2, 0, 0]);
      addPanel(2.2, 26, 0xff2a36, [0, -4.4, 6], [-Math.PI / 2, 0, 0]);
    } else if (tod === 'sunset') {
      envScene.background = new THREE.Color('#4a3560');
      addPanel(60, 20, 0x5c3e75, [0, 14, 0], [Math.PI / 2, 0, 0]);
      addPanel(50, 10, 0xff7b42, [0, 3.5, -24], [0, 0, 0]);
      const sunGeo = new THREE.CircleGeometry(5.5, 24);
      const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
      const sun = new THREE.Mesh(sunGeo, sunMat);
      sun.position.set(-4, 4.5, -22);
      envScene.add(sun);
      disposables.push(sunGeo, sunMat);
      addPanel(1.8, 46, 0xffd5a6, [-6.5, 10.5, 0], [Math.PI / 2, 0, 0]);
      addPanel(1.8, 46, 0xffe6cc, [6.5, 10.5, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.5, 42, 0xff9a5c, [-14, 2.5, 0], [0, Math.PI / 2, 0]);
      addPanel(2.5, 42, 0x8f6cb8, [14, 2.5, 0], [0, -Math.PI / 2, 0]);
      addPanel(38, 40, 0x261d2e, [0, -5, 0], [-Math.PI / 2, 0, 0]);
    } else {
      envScene.background = new THREE.Color('#8ec5f0');
      addPanel(60, 24, 0xcce8ff, [0, 15, 0], [Math.PI / 2, 0, 0]);
      const sunGeo = new THREE.CircleGeometry(4.8, 24);
      const sunMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const sun = new THREE.Mesh(sunGeo, sunMat);
      sun.position.set(8, 12, -20);
      sun.lookAt(0, 0, 0);
      envScene.add(sun);
      disposables.push(sunGeo, sunMat);
      addPanel(2.6, 48, 0xffffff, [-7, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(2.6, 48, 0xffffff, [7, 11, 0], [Math.PI / 2, 0, 0]);
      addPanel(3.5, 40, 0x84b59c, [-15, 1.5, 0], [0, Math.PI / 2, 0]);
      addPanel(3.5, 40, 0x84b59c, [15, 1.5, 0], [0, -Math.PI / 2, 0]);
      addPanel(40, 42, 0x45505e, [0, -5, 0], [-Math.PI / 2, 0, 0]);
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const rt = pmrem.fromScene(envScene, 0.03);
    pmrem.dispose();
    for (const d of disposables) d.dispose();
    return rt.texture;
  }

  public setTrafficMode(mode: TrafficMode): void {
    if (this.trafficMode === mode) return;
    this.trafficMode = mode;
    this.env.setTrafficMode(mode === 'twoway');
    this.persist();
    this.emitHud();
  }

  public cycleCamera(): void {
    const order: CameraMode[] = ['chase', 'high', 'hood'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    this.emitHud();
  }

  public toggleMusic(): void {
    this.audio.unlock();
    this.musicEnabled = !this.musicEnabled;
    this.audio.setMusicEnabled(this.musicEnabled);
    this.persist();
    this.emitHud();
  }

  public toggleSfx(): void {
    this.audio.unlock();
    this.sfxEnabled = !this.sfxEnabled;
    this.audio.setSfxEnabled(this.sfxEnabled);
    if (this.phase === 'playing') {
      this.audio.setEngineActive(true);
    }
    this.persist();
    this.emitHud();
  }

  public setTouchSteer(steer: number): void {
    this.touchSteer = steer;
    if (steer !== 0) this.audio.unlock();
  }

  public setTouchGas(active: boolean): void {
    this.touchGas = active;
    if (active) this.audio.unlock();
  }

  public setTouchBrake(active: boolean): void {
    this.touchBrake = active;
    if (active) this.audio.unlock();
  }

  public setTouchNitro(active: boolean): void {
    this.touchNitro = active;
    if (active) this.audio.unlock();
  }

  private persist(): void {
    writeSaveData({
      bestScore: this.bestScore,
      totalCoins: this.totalCoins,
      selectedCar: this.unlockedCars.includes(this.selectedCar)
        ? this.selectedCar
        : (this.unlockedCars[0] ?? 'apex_rs'),
      unlockedCars: this.unlockedCars,
      selectedMap: this.unlockedMaps.includes(this.selectedMap)
        ? this.selectedMap
        : (this.unlockedMaps[0] ?? 'alpine'),
      unlockedMaps: this.unlockedMaps,
      selectedColorHex: this.selectedColorHex,
      trafficMode: this.trafficMode,
      timeOfDay: this.timeOfDay,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
    });
  }

  private clearDynamicEntities(): void {
    for (const t of this.trafficPool) {
      this.scene.remove(t.rig.root);
      t.rig.dispose();
    }
    this.trafficPool.length = 0;

    for (const c of this.activeCoins) {
      this.scene.remove(c.mesh);
    }
    this.activeCoins.length = 0;

    for (const n of this.activeNitros) {
      this.scene.remove(n.mesh);
    }
    this.activeNitros.length = 0;

    for (const p of this.particles) {
      p.active = false;
    }
  }

  private spawnTrafficInLane(lane: number, z: number): void {
    const kinds: TrafficKind[] = ['sedan', 'coupe', 'suv', 'sedan', 'van'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const colorHex = TRAFFIC_PALETTES[Math.floor(Math.random() * TRAFFIC_PALETTES.length)];
    const oncoming = this.trafficMode === 'twoway' && lane < 2;

    const rig = buildTrafficVehicle(kind, colorHex, this.textures.contactShadow);
    const x = LANE_CENTERS[lane];
    rig.root.position.set(x, 0, z);
    if (oncoming) {
      rig.root.rotation.y = Math.PI;
    }
    this.scene.add(rig.root);

    // Base cruising speeds (m/s)
    const speedMs = oncoming
      ? 24 + Math.random() * 11
      : 16 + Math.random() * 11 + (lane >= 2 ? 3 : 0);

    this.trafficPool.push({
      rig,
      lane,
      x,
      z,
      speedMs,
      oncoming,
      nearMissed: false,
    });
  }

  private spawnTrafficWave(): void {
    // Pick up to 2 lanes to fill, always guaranteeing at least 2 lanes clear/navigable!
    const distScale = Math.min(1, this.distanceM / 2200);
    const desiredCount = Math.random() < 0.4 + distScale * 0.35 ? 2 : 1;
    const candidateLanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5);

    let spawned = 0;
    for (const lane of candidateLanes) {
      if (spawned >= desiredCount) break;
      // Ensure comfortable longitudinal gap against cars already in this lane
      const tooClose = this.trafficPool.some((t) => t.lane === lane && t.z < -125);
      if (tooClose) continue;
      this.spawnTrafficInLane(lane, -195 - Math.random() * 35);
      spawned++;
    }
  }

  private spawnCoin(x: number, z: number): void {
    const group = new THREE.Group();
    const disc = new THREE.Mesh(this.coinGeo, [this.coinRimMat, this.coinFaceMat, this.coinFaceMat]);
    disc.castShadow = !this.isSoftwareGl;
    group.add(disc);
    group.position.set(x, 1.05, z);
    this.scene.add(group);
    this.activeCoins.push({ mesh: group, x, z, phase: Math.random() * Math.PI * 2 });
  }

  private spawnCoinArc(lane: number, startZ: number, count: number): void {
    const x = LANE_CENTERS[lane];
    for (let i = 0; i < count; i++) {
      this.spawnCoin(x, startZ - i * 6.5);
    }
  }

  private spawnNitroPickup(lane: number, z: number): void {
    const group = new THREE.Group();
    const can = new THREE.Mesh(this.nitroCanGeo, this.nitroMat);
    const ring = new THREE.Mesh(this.nitroRingGeo, this.nitroMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.62;
    group.add(can, ring);
    group.position.set(LANE_CENTERS[lane], 1.15, z);
    this.scene.add(group);
    this.activeNitros.push({ mesh: group, x: LANE_CENTERS[lane], z, phase: Math.random() * Math.PI * 2 });
  }

  private spawnBurst(x: number, y: number, z: number, count: number, colorHex: number, speed = 8): void {
    let spawned = 0;
    for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.9);
      p.vx = Math.cos(a) * sp;
      p.vy = 2.0 + Math.random() * speed * 0.7;
      p.vz = Math.sin(a) * sp;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.38;
      p.scale = 0.65 + Math.random() * 0.85;
      p.color.setHex(colorHex);
      spawned++;
    }
  }

  private pushToast(label: string, detail: string, tone: ToastEvent['tone']): void {
    this.toast = { id: this.toastIdCounter++, label, detail, tone };
    this.toastTimer = 1.45;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.audio.unlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (this.phase === 'menu' && (code === 'Enter' || code === 'Space')) {
      this.startRace();
      return;
    }
    if (this.phase === 'gameover' && (code === 'Enter' || code === 'Space') && this.crashTimer > 0.5) {
      this.startRace();
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (code === 'KeyC') {
      this.cycleCamera();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMusic();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      // Pace software WebGL by waiting for GPU fence + 80ms cooldown
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.06, Math.max(0.001, rawDt));

    if (this.phase !== 'paused') {
      this.elapsed += dt;
      this.stepSimulation(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private stepSimulation(dt: number): void {
    const spec = getCarSpec(this.selectedCar);

    if (this.phase === 'menu') {
      // Serene cruising showcase down the sunlit alpine highway
      this.speedMs = 26;
      this.distanceM += this.speedMs * dt;
      this.wheelSpin += (this.speedMs / 0.37) * dt;
      this.playerRig.wheels.forEach((w) => (w.rotation.x = -this.wheelSpin));
      this.playerRig.root.position.set(0, Math.sin(this.elapsed * 3.5) * 0.012, 0);
      this.playerRig.bodyGroup.rotation.set(0, 0, Math.sin(this.elapsed * 0.9) * 0.01);
      this.playerRig.brakeLightsMat.emissiveIntensity = 1.4;
      const basePool = this.timeOfDay === 'night' ? 0.56 : this.timeOfDay === 'sunset' ? 0.36 : 0.14;
      this.playerRig.brakePoolMat.opacity = basePool;
      this.playerRig.exhaustGlowMat.emissive.setHex(0xff6b22);
      this.playerRig.exhaustGlowMat.emissiveIntensity = 0.75 + Math.sin(this.elapsed * 7) * 0.15;

      // Gentle ambient coin rotation & traffic roll
      for (const t of this.trafficPool) {
        t.z += (this.speedMs - (t.oncoming ? -t.speedMs : t.speedMs)) * dt;
        if (t.z > 40) t.z = -180 - Math.random() * 40;
        t.rig.root.position.z = t.z;
        t.rig.wheels.forEach((w) => (w.rotation.x -= (t.speedMs / 0.35) * dt));
      }
      for (const c of this.activeCoins) {
        c.mesh.rotation.y += dt * 2.2;
        c.z += this.speedMs * dt;
        if (c.z > 20) c.z -= 120;
        c.mesh.position.set(c.x, 1.05 + Math.sin(this.elapsed * 3 + c.phase) * 0.14, c.z);
      }

      this.updateAtmosphere(dt);
      this.env.update(this.distanceM, this.elapsed, 0);
      return;
    }

    if (this.phase === 'gameover') {
      this.crashTimer += dt;
      // Dramatic slow coast-down after crash
      this.speedMs = THREE.MathUtils.damp(this.speedMs, 0, 2.2, dt);
      this.distanceM += this.speedMs * dt;
      this.updateParticles(dt);
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 5.5, dt);
      this.env.update(this.distanceM, this.elapsed, this.playerX);
      return;
    }

    // --- PLAYING PHASE ---
    const keyLeft = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const keyRight = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    const keySteer = (keyRight ? 1 : 0) - (keyLeft ? 1 : 0);
    const gas = this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touchGas;
    const brake = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touchBrake;
    const wantNitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('Space') || this.touchNitro;

    // Nitro boost logic
    const wasNitro = this.nitroActive;
    if (wantNitro && this.nitro > (wasNitro ? 1 : 10) && !brake) {
      this.nitroActive = true;
      this.nitro = Math.max(0, this.nitro - 26 * dt);
      if (!wasNitro) {
        this.audio.playNitroSurge();
      }
    } else {
      this.nitroActive = false;
      // Passive trickle recharge while driving at speed
      const chargeScale = this.speedMs > 12 ? 1.0 : 0.25;
      this.nitro = Math.min(100, this.nitro + 3.2 * spec.nitroRate * chargeScale * dt);
    }

    // 100% Manual NFS Throttle, Coasting Drag & Full-Stop Braking
    const normalMaxMs = spec.topSpeedKmh / 3.6;
    const nitroMaxMs = (spec.topSpeedKmh + spec.nitroBonusKmh) / 3.6;
    const progressionBonusMs = Math.min(9.5, this.distanceM / 650);

    let targetSpeedMs = 0; // Coast smoothly to a full stop when neither gas nor nitro is held
    let accelLambda = 0.55; // Natural engine braking + aero drag when coasting

    if (brake) {
      targetSpeedMs = 0;
      accelLambda = 3.9; // Strong carbon-ceramic braking to a complete stop
    } else if (this.nitroActive) {
      targetSpeedMs = nitroMaxMs + progressionBonusMs * 0.6;
      accelLambda = 2.6 * spec.acceleration;
    } else if (gas) {
      targetSpeedMs = normalMaxMs + progressionBonusMs;
      accelLambda = 1.25 * spec.acceleration;
    }

    const prevSpeed = this.speedMs;
    this.speedMs = THREE.MathUtils.damp(this.speedMs, targetSpeedMs, accelLambda, dt);
    if (this.speedMs < 0.08 && !gas && !this.nitroActive) this.speedMs = 0;
    const speedKmh = this.speedMs * 3.6;
    if (speedKmh > this.topSpeedKmh) this.topSpeedKmh = speedKmh;

    // Smooth steering (supports analog proportional wheel OR keyboard keys), gated by roll speed
    const steerInput = keySteer !== 0 ? keySteer : THREE.MathUtils.clamp(this.touchSteer, -1, 1);
    const speedSteerScale = THREE.MathUtils.clamp(this.speedMs / 9.0, 0, 1);
    const maxLatSpeed = (12.8 + (this.speedMs / 80) * 3.6) * spec.handling * speedSteerScale;
    const steerLambda = Math.abs(steerInput) > 0.04 ? 11.5 * spec.handling : 10.5;
    this.lateralVel = THREE.MathUtils.damp(this.lateralVel, steerInput * maxLatSpeed, steerLambda, dt);
    this.playerX += this.lateralVel * dt;

    // Guardrail scrape clamp
    if (this.playerX < -PLAYER_MAX_X) {
      this.playerX = -PLAYER_MAX_X;
      this.lateralVel = Math.max(0, this.lateralVel * -0.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (this.playerX > PLAYER_MAX_X) {
      this.playerX = PLAYER_MAX_X;
      this.lateralVel = Math.min(0, this.lateralVel * -0.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    }

    // Visual body dynamics (steering wheel angle, roll, pitch, suspension hum)
    this.currentSteer = THREE.MathUtils.damp(this.currentSteer, -steerInput * 0.28, 12, dt);
    this.playerRig.frontKnuckles.forEach((k) => (k.rotation.y = this.currentSteer));

    this.currentBodyRoll = THREE.MathUtils.damp(this.currentBodyRoll, -this.lateralVel * 0.0085, 10, dt);
    const accelG = THREE.MathUtils.clamp((this.speedMs - prevSpeed) / Math.max(0.001, dt), -25, 25);
    this.currentBodyPitch = THREE.MathUtils.damp(this.currentBodyPitch, accelG * 0.0022, 8, dt);

    const roadHum = Math.sin(this.elapsed * 22) * 0.006 * (this.speedMs / 60);
    this.playerRig.root.position.set(this.playerX, 0, 0);
    this.playerRig.bodyGroup.position.y = roadHum;
    this.playerRig.bodyGroup.rotation.set(this.currentBodyPitch, -this.lateralVel * 0.011, this.currentBodyRoll);

    this.wheelSpin += (this.speedMs / 0.37) * dt;
    this.playerRig.wheels.forEach((w) => (w.rotation.x = -this.wheelSpin));

    // Brake light flare, crimson tarmac reflection surge, dual-core nitro flames & exhaust heat glow
    this.playerRig.brakeLightsMat.emissiveIntensity = brake ? 5.8 : 2.1;
    const ambientPool = this.timeOfDay === 'night' ? 0.56 : this.timeOfDay === 'sunset' ? 0.36 : 0.14;
    const targetPool = brake ? Math.min(0.95, ambientPool + 0.42) : ambientPool;
    this.playerRig.brakePoolMat.opacity = THREE.MathUtils.damp(
      this.playerRig.brakePoolMat.opacity,
      targetPool,
      14,
      dt
    );
    if (this.nitroActive) {
      this.playerRig.exhaustGlowMat.emissive.setHex(0x38bdf8);
      this.playerRig.exhaustGlowMat.emissiveIntensity = 4.2 + Math.random() * 1.4;
    } else {
      this.playerRig.exhaustGlowMat.emissive.setHex(0xff5e1a);
      this.playerRig.exhaustGlowMat.emissiveIntensity = 0.65 + (this.speedMs / 70) * 1.4;
    }
    const flicker = 0.78 + Math.random() * 0.48;
    for (const flame of this.playerRig.nitroFlames) {
      flame.visible = this.nitroActive;
      if (this.nitroActive) flame.scale.set(1, 1, flicker);
    }
    for (const inner of this.playerRig.nitroInnerFlames) {
      inner.visible = this.nitroActive;
      if (this.nitroActive) inner.scale.set(1, 1, flicker * 0.92);
    }
    this.playerRig.nitroLight.intensity = this.nitroActive ? 5.5 + Math.random() * 2.2 : 0;

    // Backfire pops on hard braking or occasional high-speed shifts
    if (this.backfireTimer > 0) {
      this.backfireTimer = Math.max(0, this.backfireTimer - dt);
    } else if (!this.nitroActive && ((brake && this.speedMs > 30) || (Math.random() < 0.008 && this.speedMs > 48))) {
      this.backfireTimer = 0.09;
    }
    const showBackfire = this.backfireTimer > 0 && !this.nitroActive;
    for (const bf of this.playerRig.backfireMeshes) {
      bf.visible = showBackfire;
      if (showBackfire) bf.scale.setScalar(0.75 + Math.random() * 0.5);
    }

    // Tire smoke puffs during sharp high-speed lane cuts or hard braking
    this.driftSmokeAccum += dt;
    if (this.driftSmokeAccum > 0.045 && ((Math.abs(this.lateralVel) > 8.5 && this.speedMs > 35) || (brake && this.speedMs > 38))) {
      this.driftSmokeAccum = 0;
      this.spawnBurst(this.playerX - 0.98, 0.14, 1.35, 1, 0xd8dee9, 2.2);
      this.spawnBurst(this.playerX + 0.98, 0.14, 1.35, 1, 0xd8dee9, 2.2);
    }

    // Advance distance & score (2x bonus in wrong-way oncoming lanes!)
    const stepDist = this.speedMs * dt;
    this.distanceM += stepDist;
    const wrongWay = this.trafficMode === 'twoway' && this.playerX < -0.2;
    this.score += stepDist * (wrongWay ? 2.4 : 1.35) * (this.nitroActive ? 1.25 : 1.0);

    // Decay combo & toast timers
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toast = null;
    }

    // Spawn traffic, coins & nitro only while the player is actually moving
    if (this.speedMs > 4 || this.trafficMode === 'twoway') {
      this.trafficSpawnTimer -= dt;
      if (this.trafficSpawnTimer <= 0) {
        this.spawnTrafficWave();
        const baseInterval = this.trafficMode === 'twoway' ? 1.15 : 1.3;
        const difficultyCut = Math.min(0.45, this.distanceM / 3600);
        this.trafficSpawnTimer = Math.max(0.65, baseInterval - difficultyCut + Math.random() * 0.35);
      }
    }

    if (this.speedMs > 4) {
      // Spawn generous coin arcs so players can unlock faster cars in 2-3 exciting runs
      this.coinSpawnTimer -= dt;
      if (this.coinSpawnTimer <= 0) {
        const lane = Math.floor(Math.random() * 4);
        const count = 4 + Math.floor(Math.random() * 4);
        this.spawnCoinArc(lane, -175, count);
        this.coinSpawnTimer = 2.0 + Math.random() * 1.2;
      }

      // Spawn nitro canisters periodically
      this.nitroSpawnTimer -= dt;
      if (this.nitroSpawnTimer <= 0) {
        const lane = Math.floor(Math.random() * 4);
        this.spawnNitroPickup(lane, -185);
        this.nitroSpawnTimer = 11 + Math.random() * 6;
      }
    }

    // Update Traffic & Collision / Near-Miss checks
    const playerHalfW = 0.88; // Slightly forgiving hitbox for thrilling close passes
    const playerHalfL = 2.1;

    for (let i = this.trafficPool.length - 1; i >= 0; i--) {
      const t = this.trafficPool[i];
      const relSpeed = t.oncoming ? this.speedMs + t.speedMs : this.speedMs - t.speedMs;
      t.z += relSpeed * dt;
      t.rig.root.position.z = t.z;

      const spinRate = t.speedMs / 0.36;
      for (const w of t.rig.wheels) {
        w.rotation.x -= spinRate * dt;
      }

      // Collision check
      const dx = Math.abs(this.playerX - t.x);
      const dz = Math.abs(t.z);
      const hitW = playerHalfW + t.rig.halfW * 0.86;
      const hitL = playerHalfL + t.rig.halfL * 0.88;

      if (dx < hitW && dz < hitL) {
        this.triggerCrash();
        return;
      }

      // Near-Miss reward!
      if (!t.nearMissed && t.z > 0.6 && t.z < 5.5 && dx < hitW + 1.45) {
        t.nearMissed = true;
        this.nearMisses++;
        this.combo = Math.min(12, this.combo + 1);
        this.comboTimer = 3.5;
        const bonus = (wrongWay ? 200 : 120) + this.combo * 25;
        this.score += bonus;
        this.nitro = Math.min(100, this.nitro + 12 * spec.nitroRate);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
        this.audio.playNearMiss();
        this.pushToast(
          this.combo > 1 ? `Near Miss ×${this.combo}` : 'Near Miss',
          `+${bonus}`,
          wrongWay ? 'amber' : 'cyan'
        );
      }

      // Recycle passed traffic cars or cars that pulled far ahead while player paused/stopped
      if (t.z > 32 || t.z < -280) {
        this.scene.remove(t.rig.root);
        t.rig.dispose();
        this.trafficPool.splice(i, 1);
      }
    }

    // Update Coins & Pickup check
    for (let i = this.activeCoins.length - 1; i >= 0; i--) {
      const c = this.activeCoins[i];
      c.z += stepDist;
      c.mesh.rotation.y += dt * 3.0;
      c.mesh.position.set(c.x, 1.05 + Math.sin(this.elapsed * 4.2 + c.phase) * 0.14, c.z);

      if (Math.abs(this.playerX - c.x) < 1.75 && Math.abs(c.z) < 2.6) {
        this.runCoins++;
        this.totalCoins++;
        this.combo = Math.min(12, this.combo + 1);
        this.comboTimer = 3.0;
        const coinPts = 50 + Math.min(5, this.combo) * 10;
        this.score += coinPts;
        this.nitro = Math.min(100, this.nitro + 4 * spec.nitroRate);
        this.audio.playCoin(this.combo);
        this.spawnBurst(c.x, 1.1, c.z, 10, 0xfbbf24, 7.5);
        this.scene.remove(c.mesh);
        this.activeCoins.splice(i, 1);
        continue;
      }

      if (c.z > 18) {
        this.scene.remove(c.mesh);
        this.activeCoins.splice(i, 1);
      }
    }

    // Update Nitro canisters
    for (let i = this.activeNitros.length - 1; i >= 0; i--) {
      const n = this.activeNitros[i];
      n.z += stepDist;
      n.mesh.rotation.y += dt * 2.4;
      n.mesh.position.set(n.x, 1.15 + Math.sin(this.elapsed * 3.6 + n.phase) * 0.16, n.z);

      if (Math.abs(this.playerX - n.x) < 1.8 && Math.abs(n.z) < 2.7) {
        this.nitro = Math.min(100, this.nitro + 45);
        this.score += 100;
        this.audio.playNitroSurge();
        this.spawnBurst(n.x, 1.2, n.z, 14, 0x38bdf8, 8.5);
        this.pushToast('Nitro Refill', '+45%', 'cyan');
        this.scene.remove(n.mesh);
        this.activeNitros.splice(i, 1);
        continue;
      }

      if (n.z > 18) {
        this.scene.remove(n.mesh);
        this.activeNitros.splice(i, 1);
      }
    }

    // Update particles, atmospheric rain/speed streaks & camera shake
    this.updateParticles(dt);
    this.updateAtmosphere(dt);
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, this.nitroActive ? 0.045 : 0, 8, dt);

    // Update Audio Engine (6-speed automatic gear mapping)
    const { rpmRatio } = this.computeGearAndRpm(speedKmh, spec.topSpeedKmh + spec.nitroBonusKmh);
    this.audio.updateEngine(rpmRatio, Math.min(1, speedKmh / 300), this.nitroActive);

    // Scroll world environment
    this.env.update(this.distanceM, this.elapsed, this.playerX);
  }

  private triggerCrash(): void {
    this.phase = 'gameover';
    this.crashTimer = 0;
    this.nitroActive = false;
    this.playerRig.nitroFlames.forEach((f) => (f.visible = false));
    this.playerRig.nitroInnerFlames.forEach((f) => (f.visible = false));
    this.playerRig.backfireMeshes.forEach((f) => (f.visible = false));
    this.playerRig.nitroLight.intensity = 0;
    this.shakeIntensity = 0.72;
    this.audio.setEngineActive(false);
    this.audio.playCrash();

    this.spawnBurst(this.playerX, 0.9, -1.6, 28, 0xf97316, 13);
    this.spawnBurst(this.playerX, 1.1, -1.2, 16, 0xfef08a, 10);

    // Slight dramatic knockback tilt on car
    this.playerRig.bodyGroup.rotation.z = (this.playerX > 0 ? 1 : -1) * 0.14;
    this.playerRig.bodyGroup.rotation.y = (Math.random() - 0.5) * 0.25;

    const finalScore = Math.floor(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      this.isNewRecord = true;
    }
    this.persist();
    this.emitHud();
  }

  private updateParticles(dt: number): void {
    let anyChange = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChange = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + this.speedMs * 0.35) * dt;
      const t = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, Math.max(0.08, p.y), p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(p.scale * t);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyChange) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      this.particleMesh.instanceColor!.needsUpdate = true;
    }
  }

  private updateAtmosphere(dt: number): void {
    const isSnow = this.selectedMap === 'arctic';
    const isCyberRain = this.selectedMap === 'neon_city';
    const isDesertDust = this.selectedMap === 'desert';
    const isNight = this.timeOfDay === 'night' || isCyberRain;
    const isSunset = this.timeOfDay === 'sunset';
    const rainDropY = isSnow ? 3.8 : isNight ? 18.0 : isDesertDust ? 1.2 : 0.4;
    const speedFactor = this.speedMs * (this.nitroActive ? 1.45 : 1.0);
    const streakLenZ = isSnow
      ? 0.25 + speedFactor * 0.012
      : isNight
        ? 2.2 + speedFactor * 0.055
        : 1.0 + speedFactor * 0.042;
    const streakLenY = isSnow ? 0.28 : isNight ? 0.72 : 0.02;
    const pos = this.atmosPosArray;

    if (isSnow) {
      this.atmosMat.opacity = 0.65;
    } else if (isCyberRain) {
      this.atmosMat.opacity = this.nitroActive ? 0.68 : 0.48;
    } else if (isDesertDust) {
      this.atmosMat.opacity = THREE.MathUtils.clamp(0.18 + this.speedMs / 180, 0.18, 0.36);
    } else if (this.timeOfDay === 'day') {
      this.atmosMat.opacity = THREE.MathUtils.clamp((this.speedMs - 26) / 60, 0, 0.22);
    } else if (isSunset) {
      this.atmosMat.opacity = THREE.MathUtils.clamp(0.14 + (this.speedMs / 160), 0.14, 0.34);
    } else {
      this.atmosMat.opacity = this.nitroActive ? 0.6 : 0.44;
    }

    for (let i = 0; i < ATMOS_COUNT; i++) {
      const s = this.atmosStreaks[i];
      s.z += (speedFactor * 1.15 + (isNight ? 12 : 4)) * s.speedMul * dt;
      s.y -= rainDropY * s.speedMul * dt;
      if (isSnow) s.x += Math.sin(this.elapsed * 2 + i) * 1.1 * dt;

      if (s.z > 16 || s.y < 0.05) {
        s.x = this.playerX + (Math.random() - 0.5) * 38;
        s.y = isSnow || isNight ? 4 + Math.random() * 14 : 0.5 + Math.random() * 9.5;
        s.z = -95 + Math.random() * 32;
        s.speedMul = 0.8 + Math.random() * 0.55;
      }

      const idx = i * 6;
      pos[idx] = s.x;
      pos[idx + 1] = s.y;
      pos[idx + 2] = s.z;
      pos[idx + 3] = s.x;
      pos[idx + 4] = s.y + streakLenY;
      pos[idx + 5] = s.z - streakLenZ;
    }
    const attr = this.atmosLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    attr.needsUpdate = true;
  }

  private updateCamera(dt: number): void {
    const speedNorm = THREE.MathUtils.clamp((this.speedMs * 3.6) / 300, 0, 1.2);

    if (this.phase === 'menu') {
      // Dramatic low hero showroom sweep framing the supercar cleanly on the RIGHT side of screen
      const angle = 0.42 + Math.sin(this.elapsed * 0.28) * 0.32;
      const radius = 6.7;
      _camTarget.set(Math.sin(angle) * radius - 1.5, 2.05 + Math.sin(this.elapsed * 0.4) * 0.14, Math.cos(angle) * radius + 0.6);
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-4.0 * dt));
      _camLook.set(-1.35, 0.85, -0.6);
      this.camera.lookAt(_camLook);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 46, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.phase === 'gameover') {
      // Slow pull-back dramatic crash orbit
      const pull = Math.min(1, this.crashTimer * 0.6);
      _camTarget.set(this.playerX + 3.2 + pull * 2.4, 2.6 + pull * 1.4, 6.2 + pull * 3.5);
      this.camera.position.lerp(_camTarget, 1 - Math.exp(-3.2 * dt));
      _camLook.set(this.playerX, 0.85, -0.8);
      this.camera.lookAt(_camLook);
      return;
    }

    // Active gameplay camera presets (low-slung aggressive NFS chase angle by default)
    let camOffX = 0;
    let camY = 2.52;
    let camZ = 6.55;
    let lookZ = -24;
    let lookY = 1.02;
    let baseFov = 61;

    if (this.cameraMode === 'high') {
      camY = 5.4;
      camZ = 9.8;
      lookZ = -26;
      lookY = 0.6;
      baseFov = 60;
    } else if (this.cameraMode === 'hood') {
      camY = 1.38;
      camZ = -0.35;
      lookZ = -34;
      lookY = 1.05;
      baseFov = 68;
    }

    const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.7;

    if (this.cameraMode === 'hood') {
      this.camera.position.set(this.playerX + shakeX * 0.35, camY + shakeY * 0.35, camZ);
      _camLook.set(this.playerX + this.lateralVel * 0.14, lookY, lookZ);
    } else {
      _camTarget.set(this.playerX * 0.86 + camOffX + shakeX, camY + shakeY, camZ + speedNorm * 0.85);
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTarget.x, 8.5, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTarget.y, 7.5, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTarget.z, 7.0, dt);
      _camLook.set(this.playerX * 0.94, lookY, lookZ);
    }

    this.camera.lookAt(_camLook);
    // Subtle dynamic corner banking
    this.camera.rotation.z += -this.lateralVel * 0.0022;

    // Speed-reactive FOV widening + nitro punch
    const targetFov = baseFov + speedNorm * 14 + (this.nitroActive ? 9 : 0);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6.5, dt);
    this.camera.updateProjectionMatrix();
  }

  private computeGearAndRpm(speedKmh: number, maxKmh: number): { gear: number; rpmRatio: number } {
    const thresholds = [0, 52, 98, 145, 192, 240, Math.max(320, maxKmh + 10)];
    let gear = 1;
    for (let g = 1; g <= 6; g++) {
      if (speedKmh >= thresholds[g - 1]) gear = g;
    }
    const lo = thresholds[gear - 1];
    const hi = thresholds[gear];
    const raw = (speedKmh - lo) / Math.max(1, hi - lo);
    const rpmRatio = THREE.MathUtils.clamp(0.24 + raw * 0.72 + (this.nitroActive ? 0.08 : 0), 0.18, 1.0);
    return { gear, rpmRatio };
  }

  private emitHud(): void {
    const spec = getCarSpec(this.selectedCar);
    const speedKmh = Math.round(this.speedMs * 3.6);
    const { gear, rpmRatio } = this.computeGearAndRpm(speedKmh, spec.topSpeedKmh + spec.nitroBonusKmh);
    const wrongWay = this.phase === 'playing' && this.trafficMode === 'twoway' && this.playerX < -0.2;

    this.onHudUpdate({
      phase: this.phase,
      speedKmh,
      maxSpeedKmh: spec.topSpeedKmh + spec.nitroBonusKmh,
      rpmRatio,
      gear,
      nitro: this.nitro,
      nitroActive: this.nitroActive,
      score: Math.floor(this.score),
      bestScore: this.bestScore,
      isNewRecord: this.isNewRecord,
      distanceKm: this.distanceM / 1000,
      runCoins: this.runCoins,
      totalCoins: this.totalCoins,
      nearMisses: this.nearMisses,
      topSpeedKmh: Math.round(this.topSpeedKmh),
      combo: this.combo,
      comboTimer: this.comboTimer / 3.5,
      selectedCar: this.selectedCar,
      unlockedCars: this.unlockedCars,
      selectedMap: this.selectedMap,
      unlockedMaps: this.unlockedMaps,
      selectedColorHex: this.selectedColorHex,
      trafficMode: this.trafficMode,
      timeOfDay: this.timeOfDay,
      cameraMode: this.cameraMode,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      wrongWay,
      toast: this.toast,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('pointerdown', this.boundUnlockAudio);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.boundContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.boundContextRestored);

    this.audio.dispose();
    this.clearDynamicEntities();
    this.playerRig.dispose();
    this.env.dispose();
    this.textures.dispose();

    this.coinGeo.dispose();
    this.coinFaceMat.dispose();
    this.coinRimMat.dispose();
    this.nitroCanGeo.dispose();
    this.nitroMat.dispose();
    this.nitroRingGeo.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.atmosLines.geometry.dispose();
    this.atmosMat.dispose();
    if (this.envMapTexture) {
      this.envMapTexture.dispose();
      this.envMapTexture = null;
    }

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
