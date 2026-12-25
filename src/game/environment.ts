import * as THREE from 'three';
import { CHUNK_LENGTH, MapId, NUM_CHUNKS, ROAD_WIDTH, TimeOfDay } from './types';
import { ProceduralTexturePack } from './textures';

export interface AlpineEnvironment {
  skyMesh: THREE.Mesh;
  sunLight: THREE.DirectionalLight;
  roadMaterials: THREE.MeshStandardMaterial[];
  setTrafficMode: (twoWay: boolean) => void;
  setTimeOfDay: (tod: TimeOfDay) => void;
  setMap: (mapId: MapId) => void;
  update: (distanceTraveled: number, elapsedTime: number, carX: number) => void;
  dispose: () => void;
}

interface LightingPreset {
  topColor: string;
  midColor: string;
  horizonColor: string;
  sunColor: string;
  sunDir: [number, number, number];
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunLightColor: number;
  sunLightIntensity: number;
  rimColor: number;
  rimIntensity: number;
  lampEmissiveIntensity: number;
  lampHaloOpacity: number;
  roadMetalness: number;
  roadRoughness: number;
  sunGlowStrength: number;
}

const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  sunset: {
    topColor: '#192b5a',
    midColor: '#6d4b7a',
    horizonColor: '#e8955c',
    sunColor: '#ffd48a',
    sunDir: [0.22, 0.14, -0.96],
    fogColor: 0xcf845e,
    fogDensity: 0.0031,
    hemiSky: 0x8ea4d8,
    hemiGround: 0x4b2f24,
    hemiIntensity: 0.85,
    sunLightColor: 0xffb36c,
    sunLightIntensity: 2.8,
    rimColor: 0x6298ea,
    rimIntensity: 1.05,
    lampEmissiveIntensity: 2.2,
    lampHaloOpacity: 0.42,
    roadMetalness: 0.28,
    roadRoughness: 0.72,
    sunGlowStrength: 0.65,
  },
  night: {
    topColor: '#050914',
    midColor: '#0e1b38',
    horizonColor: '#1e2f56',
    sunColor: '#a8c8f0',
    sunDir: [-0.28, 0.24, -0.92],
    fogColor: 0x13203d,
    fogDensity: 0.0034,
    hemiSky: 0x3b63a8,
    hemiGround: 0x121828,
    hemiIntensity: 0.75,
    sunLightColor: 0x88b4ff,
    sunLightIntensity: 1.25,
    rimColor: 0x38bdf8,
    rimIntensity: 1.25,
    lampEmissiveIntensity: 3.6,
    lampHaloOpacity: 0.72,
    roadMetalness: 0.42,
    roadRoughness: 0.56,
    sunGlowStrength: 0.22,
  },
  day: {
    topColor: '#1f5ea8',
    midColor: '#69a8df',
    horizonColor: '#dae8f2',
    sunColor: '#fff2cc',
    sunDir: [0.4, 0.34, -0.84],
    fogColor: 0xd2e2ef,
    fogDensity: 0.0026,
    hemiSky: 0xa0cef5,
    hemiGround: 0x385828,
    hemiIntensity: 0.9,
    sunLightColor: 0xfff0d4,
    sunLightIntensity: 2.4,
    rimColor: 0x88bef0,
    rimIntensity: 0.85,
    lampEmissiveIntensity: 0.5,
    lampHaloOpacity: 0.0,
    roadMetalness: 0.16,
    roadRoughness: 0.84,
    sunGlowStrength: 0.36,
  },
};

function getMapLightingPreset(mapId: MapId, tod: TimeOfDay): LightingPreset {
  const base = { ...LIGHTING_PRESETS[tod] };
  if (mapId === 'desert') {
    if (tod === 'day') {
      base.topColor = '#2563a8';
      base.midColor = '#89b4d8';
      base.horizonColor = '#f4cca0';
      base.fogColor = 0xe3b384;
      base.hemiGround = 0x7c4322;
      base.sunLightColor = 0xffe0b2;
    } else if (tod === 'sunset') {
      base.topColor = '#3a1f3d';
      base.midColor = '#a8422d';
      base.horizonColor = '#f59c42';
      base.fogColor = 0xd6743b;
      base.fogDensity = 0.0033;
      base.hemiGround = 0x6e311a;
      base.sunLightColor = 0xffa855;
      base.sunGlowStrength = 0.85;
    } else {
      base.topColor = '#0c0c1f';
      base.midColor = '#2c1e38';
      base.horizonColor = '#5a3234';
      base.fogColor = 0x2a1b28;
    }
    base.roadRoughness = Math.min(0.92, base.roadRoughness + 0.08);
  } else if (mapId === 'neon_city') {
    if (tod === 'night') {
      base.topColor = '#040614';
      base.midColor = '#140f3b';
      base.horizonColor = '#2e1654';
      base.sunColor = '#22d3ee';
      base.fogColor = 0x160e33;
      base.fogDensity = 0.0036;
      base.hemiSky = 0x38bdf8;
      base.hemiGround = 0x3b0764;
      base.hemiIntensity = 0.9;
      base.rimColor = 0xf472b6;
      base.rimIntensity = 1.65;
      base.lampEmissiveIntensity = 4.2;
      base.lampHaloOpacity = 0.82;
      base.roadMetalness = 0.56;
      base.roadRoughness = 0.36;
    } else if (tod === 'sunset') {
      base.topColor = '#130b2e';
      base.midColor = '#581c87';
      base.horizonColor = '#ec4899';
      base.sunColor = '#22d3ee';
      base.fogColor = 0x4c1d68;
      base.rimColor = 0x22d3ee;
      base.rimIntensity = 1.45;
      base.lampEmissiveIntensity = 3.2;
      base.lampHaloOpacity = 0.65;
      base.roadMetalness = 0.48;
      base.roadRoughness = 0.44;
    } else {
      base.topColor = '#1e3a8a';
      base.midColor = '#4f7fc4';
      base.horizonColor = '#cbd5e1';
      base.fogColor = 0xa8bcd4;
      base.roadMetalness = 0.3;
      base.roadRoughness = 0.62;
    }
  } else if (mapId === 'arctic') {
    if (tod === 'day') {
      base.topColor = '#1e5088';
      base.midColor = '#6fa4cc';
      base.horizonColor = '#e2f1fb';
      base.fogColor = 0xcde3f2;
      base.fogDensity = 0.003;
      base.hemiSky = 0xdbf0ff;
      base.hemiGround = 0x6b94b4;
      base.hemiIntensity = 1.05;
      base.sunLightColor = 0xffffff;
      base.sunLightIntensity = 2.6;
      base.rimColor = 0x7dd3fc;
      base.roadMetalness = 0.34;
      base.roadRoughness = 0.54;
    } else if (tod === 'sunset') {
      base.topColor = '#112244';
      base.midColor = '#3f5a8c';
      base.horizonColor = '#b8d4ee';
      base.sunColor = '#d8f3ff';
      base.fogColor = 0x8fb0cf;
      base.hemiSky = 0x9ec5e8;
      base.hemiGround = 0x456280;
      base.rimColor = 0x38bdf8;
      base.roadMetalness = 0.38;
      base.roadRoughness = 0.48;
    } else {
      base.topColor = '#040a1a';
      base.midColor = '#0b2c42';
      base.horizonColor = '#165c66'; // Subtle polar aurora horizon glow!
      base.sunColor = '#67e8f9';
      base.fogColor = 0x103344;
      base.hemiSky = 0x34d399;
      base.hemiGround = 0x1e3a5f;
      base.rimColor = 0x34d399;
      base.rimIntensity = 1.35;
      base.roadMetalness = 0.48;
      base.roadRoughness = 0.4;
    }
  }
  return base;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSkyDome(preset: LightingPreset): THREE.Mesh {
  const geo = new THREE.SphereGeometry(500, 32, 22);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(preset.topColor) },
      midColor: { value: new THREE.Color(preset.midColor) },
      horizonColor: { value: new THREE.Color(preset.horizonColor) },
      sunColor: { value: new THREE.Color(preset.sunColor) },
      sunDir: { value: new THREE.Vector3(...preset.sunDir).normalize() },
      sunGlowStrength: { value: preset.sunGlowStrength },
      time: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      uniform float sunGlowStrength;
      uniform float time;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));

        if (h > 0.03) {
          vec2 uv = dir.xz / (h + 0.16) * 1.45 + vec2(time * 0.008, -time * 0.004);
          float n = noise(uv) * 0.55 + noise(uv * 2.2 + 4.1) * 0.3 + noise(uv * 4.5 + 9.2) * 0.15;
          float cloudMask = smoothstep(0.52, 0.82, n) * smoothstep(0.03, 0.18, h) * smoothstep(0.92, 0.4, h);
          vec3 cloudTint = mix(horizonColor * 1.15, vec3(0.98, 0.94, 0.88), 0.45);
          col = mix(col, cloudTint, cloudMask * 0.62);
        }

        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunAmt, 9.0) * sunGlowStrength;
        col += vec3(1.0, 0.96, 0.88) * smoothstep(0.996, 0.9992, sunAmt) * 1.15;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function buildMountainRidge(side: -1 | 1, seed: number, mapId: MapId): THREE.BufferGeometry {
  const rand = mulberry32(seed);
  const segX = 28;
  const segZ = 24;
  const width = 165;
  const length = CHUNK_LENGTH + 2;
  const geo = new THREE.PlaneGeometry(width, length, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  const cA = new THREE.Color(mapId === 'desert' ? '#b85c30' : mapId === 'arctic' ? '#8ab2d1' : '#3b642c');
  const cB = new THREE.Color(mapId === 'desert' ? '#9c4322' : mapId === 'arctic' ? '#5e88ad' : '#204422');
  const cC = new THREE.Color(mapId === 'desert' ? '#d47c44' : mapId === 'arctic' ? '#bfd8eb' : '#525e48');
  const cD = new THREE.Color(mapId === 'desert' ? '#7a2f1c' : mapId === 'arctic' ? '#e8f4fc' : '#646872');
  const cE = new THREE.Color(mapId === 'desert' ? '#e3a264' : mapId === 'arctic' ? '#ffffff' : '#dce6ef');

  const f1 = (2 * Math.PI) / length;
  const phaseA = rand() * Math.PI * 2;
  const phaseB = rand() * Math.PI * 2;

  for (let i = 0; i < pos.count; i++) {
    const localX = pos.getX(i);
    const z = pos.getZ(i);
    const t = side === 1 ? (localX + width / 2) / width : (width / 2 - localX) / width;

    const env = Math.pow(Math.max(0, t - 0.06) / 0.94, 1.45);
    const waveA = 0.55 + 0.45 * Math.sin(z * f1 + phaseA + t * 2.8);
    const waveB = 0.5 + 0.5 * Math.cos(z * f1 * 2 + phaseB - t * 4.6);
    const ridgeNoise = Math.sin(t * 9.5 + seed) * 0.12 + 0.88;
    let height = env * (28 + waveA * 52 + waveB * 26) * ridgeNoise;

    if (mapId === 'desert') {
      // Sculpt flat-topped stratified sandstone canyon mesas & plateaus!
      height = Math.min(height, 48 + Math.sin(z * f1 + phaseA) * 10);
      height = Math.floor(height / 8) * 8 + (height % 8) * 0.55;
    } else if (mapId === 'arctic') {
      // Dramatic taller sharper glacier peaks!
      height *= 1.18;
    }

    pos.setY(i, Math.max(-0.2, height - 0.25));

    const hNorm = THREE.MathUtils.clamp(height / 82, 0, 1);
    if (hNorm < 0.22) tmpColor.lerpColors(cA, cB, hNorm / 0.22);
    else if (hNorm < 0.54) tmpColor.lerpColors(cB, cC, (hNorm - 0.22) / 0.32);
    else if (hNorm < 0.78) tmpColor.lerpColors(cC, cD, (hNorm - 0.54) / 0.24);
    else tmpColor.lerpColors(cD, cE, (hNorm - 0.78) / 0.22);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createAlpineEnvironment(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
  isTwoWay: boolean,
  timeOfDay: TimeOfDay = 'sunset',
  initialMap: MapId = 'alpine'
): AlpineEnvironment {
  let currentMap: MapId = initialMap;
  let currentTod: TimeOfDay = timeOfDay;

  const preset = getMapLightingPreset(currentMap, currentTod);
  const fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);
  scene.fog = fog;
  scene.background = new THREE.Color(preset.horizonColor);

  const skyMesh = buildSkyDome(preset);
  scene.add(skyMesh);

  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(preset.sunLightColor, preset.sunLightIntensity);
  sunLight.position.set(22, 22, -62);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 190;
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 52;
  sunLight.shadow.camera.bottom = -42;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(preset.rimColor, preset.rimIntensity);
  rimLight.position.set(-22, 16, 36);
  scene.add(rimLight);

  // Shared core materials
  const roadMat = new THREE.MeshStandardMaterial({
    map: isTwoWay ? textures.roadTwoWay : textures.roadOneWay,
    roughnessMap: textures.roadRoughness,
    bumpMap: textures.roadBump,
    bumpScale: 0.032,
    roughness: preset.roadRoughness,
    metalness: preset.roadMetalness,
    envMapIntensity: 1.65,
  });
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grassAlbedo,
    roughness: 0.96,
    metalness: 0.0,
  });
  const mountainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: false,
  });
  const railMat = new THREE.MeshStandardMaterial({
    map: textures.guardrailMetal,
    metalness: 0.84,
    roughness: 0.26,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4b535e, metalness: 0.72, roughness: 0.42 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x5c616a, roughness: 0.9, metalness: 0.05 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc86b,
    emissiveIntensity: preset.lampEmissiveIntensity,
  });
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: textures.underglowTex,
    color: 0xffb85c,
    transparent: true,
    opacity: preset.lampHaloOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trunkMat = new THREE.MeshStandardMaterial({ map: textures.barkAlbedo, color: 0xb89c84, roughness: 0.94 });
  const pineMat = new THREE.MeshStandardMaterial({ map: textures.foliageAlbedo, color: 0xffffff, roughness: 0.84, metalness: 0.02 });
  const broadleafMat = new THREE.MeshStandardMaterial({ map: textures.foliageAlbedo, color: 0xffffff, roughness: 0.82, metalness: 0.0 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f7fc, roughness: 0.65, metalness: 0.04 });
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.88, metalness: 0.0 });
  const catEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.rockAlbedo,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });
  const signPostMat = new THREE.MeshStandardMaterial({ color: 0x6f7784, metalness: 0.78, roughness: 0.32 });
  const signMatA = new THREE.MeshStandardMaterial({ map: textures.highwaySignA, roughness: 0.38, metalness: 0.14 });
  const signMatB = new THREE.MeshStandardMaterial({ map: textures.highwaySignB, roughness: 0.38, metalness: 0.14 });
  const delineatorMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.38 });
  const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xff6b2b, emissive: 0xea580c, emissiveIntensity: 1.5 });
  const amberStrobeMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, emissive: 0xf59e0b, emissiveIntensity: 2.2 });

  // Neon City materials
  const towerMat = new THREE.MeshStandardMaterial({
    map: textures.cityWindowAlbedo,
    emissiveMap: textures.cityWindowAlbedo,
    emissive: 0xffffff,
    emissiveIntensity: 1.05,
    metalness: 0.6,
    roughness: 0.28,
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 3.4, roughness: 0.1 });
  const neonPinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 3.2, roughness: 0.1 });

  // Shared Geometries
  const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 1.8, CHUNK_LENGTH).rotateX(-Math.PI / 2);
  const groundShoulderGeo = new THREE.PlaneGeometry(240, CHUNK_LENGTH).rotateX(-Math.PI / 2);
  const railBeamGeo = new THREE.BoxGeometry(0.14, 0.36, CHUNK_LENGTH);
  const railPostGeo = new THREE.BoxGeometry(0.14, 0.96, 0.14);
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 7.8, 7);
  const poleArmGeo = new THREE.BoxGeometry(2.6, 0.14, 0.14);
  const lampHeadGeo = new THREE.BoxGeometry(0.85, 0.12, 0.3);
  const lampHaloGeo = new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2);
  const curbGeo = new THREE.BoxGeometry(0.45, 0.18, CHUNK_LENGTH);
  const catEyeGeo = new THREE.BoxGeometry(0.13, 0.055, 0.2);
  const rockGeo = new THREE.DodecahedronGeometry(1.35, 1);

  const makeRaggedTierGeo = (radius: number, height: number, yOff: number, segs = 12, droop = 0.22): THREE.BufferGeometry => {
    const g = new THREE.ConeGeometry(radius, height, segs, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const py = p.getY(i);
      if (py < height * 0.2) {
        const px = p.getX(i);
        const pz = p.getZ(i);
        const angle = Math.atan2(pz, px);
        const r = Math.hypot(px, pz);
        if (r > 0.05) {
          const flutter = 0.8 + 0.28 * Math.sin(angle * 5 + yOff) + 0.14 * Math.cos(angle * 3 - yOff);
          p.setX(i, px * flutter);
          p.setZ(i, pz * flutter);
          p.setY(i, py - (1 - (py + height * 0.5) / height) * droop * flutter);
        }
      }
    }
    g.translate(0, yOff, 0);
    g.computeVertexNormals();
    return g;
  };
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.36, 4.2, 8).translate(0, 2.0, 0);
  const pineTiers = [
    makeRaggedTierGeo(2.55, 3.0, 2.9, 12, 0.36),
    makeRaggedTierGeo(2.2, 2.8, 4.35, 12, 0.32),
    makeRaggedTierGeo(1.78, 2.6, 5.7, 11, 0.26),
    makeRaggedTierGeo(1.32, 2.35, 6.95, 10, 0.2),
    makeRaggedTierGeo(0.84, 2.05, 8.15, 9, 0.14),
  ];

  const makeOrganicBlob = (rx: number, ry: number, rz: number, ox: number, oy: number, oz: number, seedVal: number): THREE.BufferGeometry => {
    const g = new THREE.IcosahedronGeometry(1.0, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      const bump = 0.88 + 0.2 * Math.sin(vx * 3.1 + seedVal) * Math.cos(vz * 2.7 - seedVal);
      p.setXYZ(i, vx * rx * bump + ox, vy * ry * bump + oy, vz * rz * bump + oz);
    }
    g.computeVertexNormals();
    return g;
  };
  const broadTrunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 3.5, 8).translate(0, 1.75, 0);
  const broadCrownA = makeOrganicBlob(2.15, 1.7, 2.0, 0, 4.75, 0, 1.1);
  const broadCrownB = makeOrganicBlob(1.45, 1.35, 1.4, 0.95, 4.2, 0.65, 2.4);
  const broadCrownC = makeOrganicBlob(1.4, 1.25, 1.35, -0.9, 4.15, -0.6, 3.7);
  const shrubGeo = makeOrganicBlob(1.1, 0.65, 1.0, 0, 0.35, 0, 5.2);

  // Cactus geometries for Red Rock Canyon
  const cactusTrunkGeo = new THREE.CylinderGeometry(0.32, 0.38, 4.6, 10).translate(0, 2.3, 0);
  const cactusArmGeo = new THREE.CylinderGeometry(0.2, 0.24, 1.8, 8);
  const mesaGeo = new THREE.CylinderGeometry(7, 11, 14, 7);

  // Skyscraper geometry for Neon Cyber City
  const towerGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

  let leftMountainGeos: THREE.BufferGeometry[] = [];
  let rightMountainGeos: THREE.BufferGeometry[] = [];
  const chunks: THREE.Group[] = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const applyLighting = (mapId: MapId, tod: TimeOfDay) => {
    const p = getMapLightingPreset(mapId, tod);
    const skyMat = skyMesh.material as THREE.ShaderMaterial;
    skyMat.uniforms.topColor.value.set(p.topColor);
    skyMat.uniforms.midColor.value.set(p.midColor);
    skyMat.uniforms.horizonColor.value.set(p.horizonColor);
    skyMat.uniforms.sunColor.value.set(p.sunColor);
    skyMat.uniforms.sunDir.value.set(...p.sunDir).normalize();
    skyMat.uniforms.sunGlowStrength.value = p.sunGlowStrength;

    fog.color.setHex(p.fogColor);
    fog.density = p.fogDensity;
    (scene.background as THREE.Color).set(p.horizonColor);

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;
    sunLight.color.setHex(p.sunLightColor);
    sunLight.intensity = p.sunLightIntensity;
    rimLight.color.setHex(p.rimColor);
    rimLight.intensity = p.rimIntensity;

    lampHeadMat.emissiveIntensity = p.lampEmissiveIntensity;
    lampHaloMat.opacity = p.lampHaloOpacity;
    if (mapId === 'neon_city') {
      lampHeadMat.emissive.setHex(0x22d3ee);
      lampHaloMat.color.setHex(0x22d3ee);
      catEyeMat.color.setHex(0x67e8f9);
      catEyeMat.emissive.setHex(0x06b6d4);
      reflectorMat.emissive.setHex(0xec4899);
      towerMat.emissiveIntensity = tod === 'day' ? 0.25 : 1.15;
    } else if (mapId === 'arctic') {
      lampHeadMat.emissive.setHex(0xbae6fd);
      lampHaloMat.color.setHex(0x7dd3fc);
      catEyeMat.color.setHex(0xbae6fd);
      catEyeMat.emissive.setHex(0x38bdf8);
      reflectorMat.emissive.setHex(0x0ea5e9);
    } else {
      lampHeadMat.emissive.setHex(0xffc86b);
      lampHaloMat.color.setHex(0xffb85c);
      catEyeMat.color.setHex(0xfde68a);
      catEyeMat.emissive.setHex(0xf59e0b);
      reflectorMat.emissive.setHex(0xea580c);
    }
    catEyeMat.emissiveIntensity = tod === 'night' ? 3.2 : tod === 'sunset' ? 1.9 : 0.85;
    roadMat.metalness = p.roadMetalness;
    roadMat.roughness = p.roadRoughness;
  };

  const clearChunks = () => {
    for (const ch of chunks) scene.remove(ch);
    chunks.length = 0;
    leftMountainGeos.forEach((g) => g.dispose());
    rightMountainGeos.forEach((g) => g.dispose());
    leftMountainGeos = [];
    rightMountainGeos = [];
  };

  const rebuildChunks = (mapId: MapId) => {
    clearChunks();

    // Swap biome ground texture & rock tint
    if (mapId === 'desert') {
      groundMat.map = textures.desertGroundAlbedo;
      rockMat.color.setHex(0xc8643a);
      concreteMat.color.setHex(0x8e6b56);
    } else if (mapId === 'neon_city') {
      groundMat.map = textures.cityGroundAlbedo;
      rockMat.color.setHex(0x3b4252);
      concreteMat.color.setHex(0x1f2536);
    } else if (mapId === 'arctic') {
      groundMat.map = textures.snowGroundAlbedo;
      rockMat.color.setHex(0xa8c8e2);
      concreteMat.color.setHex(0x9fb4c7);
    } else {
      groundMat.map = textures.grassAlbedo;
      rockMat.color.setHex(0xffffff);
      concreteMat.color.setHex(0x5c616a);
    }
    groundMat.needsUpdate = true;

    if (mapId !== 'neon_city') {
      leftMountainGeos = [buildMountainRidge(-1, 101, mapId), buildMountainRidge(-1, 202, mapId)];
      rightMountainGeos = [buildMountainRidge(1, 303, mapId), buildMountainRidge(1, 404, mapId)];
    }

    const pinePalette = mapId === 'arctic' ? [0x1c4a46, 0x22544e, 0x163c3a, 0x2a6158] : [0x1c4a24, 0x23592a, 0x163b1e, 0x2c6330, 0x1e4728];
    const broadPalette = [0x3d7330, 0x4d8033, 0x768730, 0xa8762c, 0x35692e, 0xba6b2c];
    const shrubPalette = mapId === 'desert' ? [0x8c7036, 0x73632e, 0x99793d] : [0x2a5624, 0x356629, 0x23471f, 0x426e2a];

    for (let c = 0; c < NUM_CHUNKS; c++) {
      const chunk = new THREE.Group();
      const rand = mulberry32(700 + c * 97);

      const road = new THREE.Mesh(roadGeo, roadMat);
      road.receiveShadow = true;
      chunk.add(road);

      const ground = new THREE.Mesh(groundShoulderGeo, groundMat);
      ground.position.y = -0.06;
      ground.receiveShadow = true;
      chunk.add(ground);

      const railX = ROAD_WIDTH / 2 + 1.05;
      // 3D glowing raised highway lane reflector cat-eyes
      const studCount = 18;
      const studs = new THREE.InstancedMesh(catEyeGeo, catEyeMat, studCount);
      let sIdx = 0;
      for (const laneX of [-4.0, 0.0, 4.0]) {
        for (let z = -CHUNK_LENGTH / 2 + 7; z < CHUNK_LENGTH / 2 && sIdx < studCount; z += 14) {
          dummy.position.set(laneX, 0.025, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          studs.setMatrixAt(sIdx++, dummy.matrix);
        }
      }
      studs.instanceMatrix.needsUpdate = true;
      studs.computeBoundingSphere();
      chunk.add(studs);

      for (const sx of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, concreteMat);
        curb.position.set(sx * (ROAD_WIDTH / 2 + 0.85), 0.06, 0);
        curb.receiveShadow = true;
        chunk.add(curb);

        const beam = new THREE.Mesh(railBeamGeo, railMat);
        beam.position.set(sx * railX, 0.72, 0);
        beam.castShadow = true;
        beam.receiveShadow = true;
        chunk.add(beam);

        for (let z = -CHUNK_LENGTH / 2 + 4; z < CHUNK_LENGTH / 2; z += 8) {
          const post = new THREE.Mesh(railPostGeo, postMat);
          post.position.set(sx * (railX + 0.14), 0.42, z);
          chunk.add(post);
        }

        for (let z = -CHUNK_LENGTH / 2 + 10; z < CHUNK_LENGTH / 2; z += 20) {
          const dp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.08, 0.08), delineatorMat);
          dp.position.set(sx * (railX + 0.55), 0.5, z);
          chunk.add(dp);
          const ref = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.09), reflectorMat);
          ref.position.set(sx * (railX + 0.55), 0.9, z);
          chunk.add(ref);
        }

        for (const lz of [-20, 20]) {
          const pole = new THREE.Mesh(poleGeo, postMat);
          pole.position.set(sx * (railX + 1.15), 3.85, lz);
          pole.castShadow = true;
          chunk.add(pole);

          const arm = new THREE.Mesh(poleArmGeo, postMat);
          arm.position.set(sx * (railX - 0.05), 7.65, lz);
          chunk.add(arm);

          const lamp = new THREE.Mesh(lampHeadGeo, lampHeadMat);
          lamp.position.set(sx * (railX - 1.0), 7.56, lz);
          chunk.add(lamp);

          const halo = new THREE.Mesh(lampHaloGeo, lampHaloMat);
          halo.position.set(sx * (ROAD_WIDTH / 2 - 1.6), 0.03, lz);
          chunk.add(halo);
        }
      }

      // Overpass / Gantry / Neon Arch
      if (mapId === 'neon_city') {
        // Futuristic glowing neon highway arch gantry every chunk!
        const arch = new THREE.Group();
        const isPink = c % 2 === 1;
        const archGlow = isPink ? neonPinkMat : neonCyanMat;
        for (const sx of [-1, 1]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 11.4, 0.85), concreteMat);
          p.position.set(sx * (ROAD_WIDTH / 2 + 2.4), 5.7, 0);
          arch.add(p);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 10.6, 0.2), archGlow);
          strip.position.set(sx * (ROAD_WIDTH / 2 + 2.02), 5.6, 0.45);
          arch.add(strip);
        }
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 5.6, 0.72, 0.9), concreteMat);
        topBeam.position.set(0, 11.4, 0);
        arch.add(topBeam);
        const topGlow = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 4.4, 0.22, 0.26), archGlow);
        topGlow.position.set(0, 11.0, 0.48);
        arch.add(topGlow);
        arch.position.z = -10;
        chunk.add(arch);
      } else if (c === 3) {
        const bridge = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(48, 1.65, 8.8), concreteMat);
        deck.position.set(0, 10.6, 0);
        deck.castShadow = true;
        deck.receiveShadow = true;
        bridge.add(deck);
        const deckRail = new THREE.Mesh(new THREE.BoxGeometry(48, 1.1, 0.45), signPostMat);
        deckRail.position.set(0, 11.9, 4.2);
        bridge.add(deckRail);
        for (const lx of [-6, -2, 2, 6]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.36), lampHeadMat);
          strip.position.set(lx, 9.72, 2.2);
          bridge.add(strip);
        }
        for (const sx of [-1, 1]) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 10.6, 6.2), concreteMat);
          pillar.position.set(sx * (ROAD_WIDTH / 2 + 3.4), 5.3, 0);
          pillar.castShadow = true;
          bridge.add(pillar);
          const warn = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.25), amberStrobeMat);
          warn.position.set(sx * (ROAD_WIDTH / 2 + 2.35), 9.4, 4.42);
          bridge.add(warn);
        }
        bridge.position.z = 8;
        chunk.add(bridge);
      } else if (c % 2 === 1) {
        const gantry = new THREE.Group();
        const gx = ROAD_WIDTH / 2 + 2.15;
        const gPostGeo = new THREE.CylinderGeometry(0.24, 0.3, 9.2, 8);
        for (const sx of [-1, 1]) {
          const gp = new THREE.Mesh(gPostGeo, signPostMat);
          gp.position.set(sx * gx, 4.5, 0);
          gp.castShadow = true;
          gantry.add(gp);
        }
        const truss = new THREE.Mesh(new THREE.BoxGeometry(gx * 2 + 0.6, 0.48, 0.48), signPostMat);
        truss.position.set(0, 8.75, 0);
        gantry.add(truss);
        const signMesh = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.85, 0.16), c % 4 === 1 ? signMatA : signMatB);
        signMesh.position.set(0, 8.75, 0.32);
        gantry.add(signMesh);
        gantry.position.z = -12;
        chunk.add(gantry);
      }

      // ── BIOME-SPECIFIC SCENERY ──
      if (mapId === 'neon_city') {
        // Towering illuminated glass skyscrapers flanking both sides of the expressway!
        const bCount = 12;
        for (let i = 0; i < bCount; i++) {
          const sx = i % 2 === 0 ? -1 : 1;
          const bw = 9 + rand() * 11;
          const bd = 10 + rand() * 12;
          const bh = 24 + rand() * 58;
          const bx = sx * (21 + bw * 0.5 + rand() * 24);
          const bz = (rand() - 0.5) * (CHUNK_LENGTH - 8);
          const bldg = new THREE.Mesh(towerGeo, towerMat);
          bldg.position.set(bx, 0, bz);
          bldg.scale.set(bw, bh, bd);
          chunk.add(bldg);

          // Glowing neon rooftop perimeter trim!
          const trimMat = rand() > 0.48 ? neonCyanMat : neonPinkMat;
          const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.55, bd + 0.3), trimMat);
          roofTrim.position.set(bx, bh, bz);
          chunk.add(roofTrim);
        }
      } else {
        const mLeft = new THREE.Mesh(leftMountainGeos[c % 2], mountainMat);
        mLeft.position.set(-96, 0, 0);
        chunk.add(mLeft);
        const mRight = new THREE.Mesh(rightMountainGeos[c % 2], mountainMat);
        mRight.position.set(96, 0, 0);
        chunk.add(mRight);
      }

      if (mapId === 'desert') {
        // Ribbed Saguaro cacti with curved arms + terracotta sandstone buttes!
        const cactusCount = 18;
        const cTrunks = new THREE.InstancedMesh(cactusTrunkGeo, cactusMat, cactusCount);
        const cArms = new THREE.InstancedMesh(cactusArmGeo, cactusMat, cactusCount * 2);
        cTrunks.castShadow = true;
        let aIdx = 0;
        for (let i = 0; i < cactusCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const tx = side * (13.0 + rand() * 26);
          const tz = (rand() - 0.5) * (CHUNK_LENGTH - 4);
          const s = 0.72 + rand() * 0.58;
          const rotY = rand() * Math.PI * 2;
          dummy.position.set(tx, -0.05, tz);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          cTrunks.setMatrixAt(i, dummy.matrix);

          for (const armSide of [-1, 1]) {
            dummy.position.set(
              tx + Math.cos(rotY) * armSide * 0.65 * s,
              (2.4 + (armSide > 0 ? 0.5 : 0)) * s,
              tz - Math.sin(rotY) * armSide * 0.65 * s
            );
            dummy.rotation.set(0, rotY, armSide * 0.35);
            dummy.scale.setScalar(s * 0.85);
            dummy.updateMatrix();
            cArms.setMatrixAt(aIdx++, dummy.matrix);
          }
        }
        cTrunks.instanceMatrix.needsUpdate = true;
        cArms.instanceMatrix.needsUpdate = true;
        chunk.add(cTrunks, cArms);

        // Sandstone mesa rock outcrops
        for (let i = 0; i < 3; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const mesa = new THREE.Mesh(mesaGeo, rockMat);
          mesa.position.set(side * (36 + rand() * 20), 6.2, (rand() - 0.5) * (CHUNK_LENGTH - 12));
          mesa.scale.set(1 + rand() * 0.6, 0.8 + rand() * 0.9, 1 + rand() * 0.6);
          chunk.add(mesa);
        }
      } else if (mapId === 'alpine' || mapId === 'arctic') {
        const pineCount = 26;
        const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCount);
        const tierMeshes = pineTiers.map((tg, idx) =>
          new THREE.InstancedMesh(tg, mapId === 'arctic' && idx >= 3 ? snowCapMat : pineMat, pineCount)
        );
        trunks.castShadow = true;
        tierMeshes[0].castShadow = true;
        tierMeshes[0].receiveShadow = true;
        tierMeshes[1].receiveShadow = true;

        for (let i = 0; i < pineCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const distOut = 14.0 + rand() * 34;
          const tx = side * distOut;
          const tz = (rand() - 0.5) * (CHUNK_LENGTH - 3);
          const slopeY = Math.max(0, (distOut - 18) * 0.14);
          const scale = 0.76 + rand() * 0.62;
          dummy.position.set(tx, slopeY - 0.08, tz);
          dummy.rotation.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06);
          dummy.scale.set(scale, scale * (0.9 + rand() * 0.34), scale);
          dummy.updateMatrix();
          trunks.setMatrixAt(i, dummy.matrix);
          tierMeshes.forEach((tm) => tm.setMatrixAt(i, dummy.matrix));

          color.setHex(pinePalette[Math.floor(rand() * pinePalette.length)]);
          color.offsetHSL((rand() - 0.5) * 0.025, 0, (rand() - 0.5) * 0.05);
          for (let tIdx = 0; tIdx < tierMeshes.length; tIdx++) {
            if (mapId === 'arctic' && tIdx >= 3) continue;
            tierMeshes[tIdx].setColorAt(i, color);
            color.offsetHSL(0, 0.01, 0.028);
          }
        }
        trunks.instanceMatrix.needsUpdate = true;
        chunk.add(trunks);
        for (const tm of tierMeshes) {
          tm.instanceMatrix.needsUpdate = true;
          if (tm.instanceColor) tm.instanceColor.needsUpdate = true;
          tm.computeBoundingSphere();
          chunk.add(tm);
        }

        if (mapId === 'alpine') {
          const broadCount = 12;
          const bTrunks = new THREE.InstancedMesh(broadTrunkGeo, trunkMat, broadCount);
          const bCrownsA = new THREE.InstancedMesh(broadCrownA, broadleafMat, broadCount);
          const bCrownsB = new THREE.InstancedMesh(broadCrownB, broadleafMat, broadCount);
          const bCrownsC = new THREE.InstancedMesh(broadCrownC, broadleafMat, broadCount);
          bTrunks.castShadow = true;
          bCrownsA.castShadow = true;
          for (let i = 0; i < broadCount; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            const distOut = 12.6 + rand() * 20;
            const tx = side * distOut;
            const tz = (rand() - 0.5) * (CHUNK_LENGTH - 5);
            const slopeY = Math.max(0, (distOut - 18) * 0.14);
            const scale = 0.8 + rand() * 0.45;
            dummy.position.set(tx, slopeY - 0.08, tz);
            dummy.rotation.set(0, rand() * Math.PI * 2, 0);
            dummy.scale.set(scale, scale * (0.88 + rand() * 0.25), scale);
            dummy.updateMatrix();
            bTrunks.setMatrixAt(i, dummy.matrix);
            bCrownsA.setMatrixAt(i, dummy.matrix);
            bCrownsB.setMatrixAt(i, dummy.matrix);
            bCrownsC.setMatrixAt(i, dummy.matrix);
            color.setHex(broadPalette[Math.floor(rand() * broadPalette.length)]);
            bCrownsB.setColorAt(i, color);
            bCrownsC.setColorAt(i, color);
            color.offsetHSL(0, 0.02, 0.05);
            bCrownsA.setColorAt(i, color);
          }
          [bTrunks, bCrownsA, bCrownsB, bCrownsC].forEach((m) => {
            m.instanceMatrix.needsUpdate = true;
            if (m.instanceColor) m.instanceColor.needsUpdate = true;
            m.computeBoundingSphere();
            chunk.add(m);
          });
        }
      }

      if (mapId === 'alpine' || mapId === 'desert') {
        const shrubCount = mapId === 'desert' ? 14 : 24;
        const shrubs = new THREE.InstancedMesh(shrubGeo, broadleafMat, shrubCount);
        for (let i = 0; i < shrubCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const sx = side * (11.2 + rand() * 10);
          const sz = (rand() - 0.5) * (CHUNK_LENGTH - 2);
          const s = 0.6 + rand() * 0.85;
          dummy.position.set(sx, 0.02, sz);
          dummy.rotation.set(0, rand() * Math.PI * 2, 0);
          dummy.scale.set(s * 1.1, s * (0.75 + rand() * 0.45), s);
          dummy.updateMatrix();
          shrubs.setMatrixAt(i, dummy.matrix);
          color.setHex(shrubPalette[Math.floor(rand() * shrubPalette.length)]);
          shrubs.setColorAt(i, color);
        }
        shrubs.instanceMatrix.needsUpdate = true;
        shrubs.instanceColor!.needsUpdate = true;
        chunk.add(shrubs);
      }

      if (mapId !== 'neon_city') {
        const rockCount = 10;
        const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
        for (let i = 0; i < rockCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const rx = side * (11.8 + rand() * 14);
          const rz = (rand() - 0.5) * (CHUNK_LENGTH - 4);
          const s = 0.45 + rand() * 0.9;
          dummy.position.set(rx, s * 0.28 - 0.1, rz);
          dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, 0);
          dummy.scale.set(s * 1.35, s * 0.72, s);
          dummy.updateMatrix();
          rocks.setMatrixAt(i, dummy.matrix);
        }
        rocks.instanceMatrix.needsUpdate = true;
        chunk.add(rocks);
      }

      chunk.position.z = 40 - c * CHUNK_LENGTH;
      scene.add(chunk);
      chunks.push(chunk);
    }
  };

  rebuildChunks(currentMap);
  applyLighting(currentMap, currentTod);

  const totalSpan = NUM_CHUNKS * CHUNK_LENGTH;

  return {
    skyMesh,
    sunLight,
    roadMaterials: [roadMat],
    setTrafficMode: (twoWay: boolean) => {
      roadMat.map = twoWay ? textures.roadTwoWay : textures.roadOneWay;
      roadMat.needsUpdate = true;
    },
    setTimeOfDay: (tod: TimeOfDay) => {
      currentTod = tod;
      applyLighting(currentMap, currentTod);
    },
    setMap: (mapId: MapId) => {
      if (currentMap === mapId) return;
      currentMap = mapId;
      rebuildChunks(currentMap);
      applyLighting(currentMap, currentTod);
    },
    update: (distanceTraveled: number, elapsedTime: number, carX: number) => {
      const skyMat = skyMesh.material as THREE.ShaderMaterial;
      skyMat.uniforms.time.value = elapsedTime;

      const scroll = distanceTraveled % totalSpan;
      for (let i = 0; i < chunks.length; i++) {
        let z = 40 - i * CHUNK_LENGTH + scroll;
        while (z > 85) z -= totalSpan;
        while (z < 85 - totalSpan) z += totalSpan;
        chunks[i].position.z = z;
      }

      sunLight.position.set(carX + 26, 26, -54);
      sunLight.target.position.set(carX, 0, -16);
      sunLight.target.updateMatrixWorld();
    },
    dispose: () => {
      clearChunks();
      skyMesh.geometry.dispose();
      (skyMesh.material as THREE.Material).dispose();
      [
        roadGeo,
        groundShoulderGeo,
        railBeamGeo,
        railPostGeo,
        poleGeo,
        poleArmGeo,
        lampHeadGeo,
        lampHaloGeo,
        trunkGeo,
        ...pineTiers,
        broadTrunkGeo,
        broadCrownA,
        broadCrownB,
        broadCrownC,
        shrubGeo,
        curbGeo,
        catEyeGeo,
        rockGeo,
        cactusTrunkGeo,
        cactusArmGeo,
        mesaGeo,
        towerGeo,
      ].forEach((g) => g.dispose());
      [
        roadMat,
        groundMat,
        mountainMat,
        railMat,
        postMat,
        concreteMat,
        lampHeadMat,
        lampHaloMat,
        trunkMat,
        pineMat,
        broadleafMat,
        snowCapMat,
        cactusMat,
        catEyeMat,
        rockMat,
        signPostMat,
        signMatA,
        signMatB,
        delineatorMat,
        reflectorMat,
        amberStrobeMat,
        towerMat,
        neonCyanMat,
        neonPinkMat,
      ].forEach((m) => m.dispose());
      scene.remove(skyMesh, hemiLight, sunLight, sunLight.target, rimLight);
    },
  };
}
