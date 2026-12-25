import * as THREE from 'three';
import { CarSpec, TimeOfDay } from './types';

export interface PlayerCarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  frontKnuckles: THREE.Group[];
  wheels: THREE.Group[];
  brakeLightsMat: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Mesh[];
  nitroInnerFlames: THREE.Mesh[];
  nitroLight: THREE.PointLight;
  backfireMeshes: THREE.Mesh[];
  headlightBeamMat: THREE.MeshBasicMaterial;
  underglowMat: THREE.MeshBasicMaterial;
  brakePoolMat: THREE.MeshBasicMaterial;
  exhaustGlowMat: THREE.MeshStandardMaterial;
  shadowPlane: THREE.Mesh;
  setTimeOfDay: (tod: TimeOfDay) => void;
  setPaintColor: (hex: number) => void;
  dispose: () => void;
}

export type TrafficKind = 'sedan' | 'suv' | 'coupe' | 'van';

export interface TrafficCarRig {
  root: THREE.Group;
  wheels: THREE.Group[];
  halfW: number;
  halfL: number;
  kind: TrafficKind;
  baseColorMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

// High-detail forged Y-spoke / turbine motorsport wheel with ceramic rotor & center-lock nut
function buildWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  discMat: THREE.Material,
  caliperMat: THREE.Material,
  isLeft: boolean,
  style: 'ferrari_star' | 'bugatti_turbine' | 'track_yspoke' | 'jdm_gold6' | 'muscle_5' | 'lmp_disc' | 'traffic' = 'traffic'
): THREE.Group {
  const wheelGroup = new THREE.Group();
  const sideSign = isLeft ? -1 : 1;

  // Low-profile wide Michelin Pilot Sport style rubber tire
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 28);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheelGroup.add(tire);

  // Rounded tire sidewall shoulder lips on both outer and inner edges
  const sidewallGeo = new THREE.TorusGeometry(radius * 0.85, radius * 0.095, 10, 26);
  sidewallGeo.rotateY(Math.PI / 2);
  const swOuter = new THREE.Mesh(sidewallGeo, tireMat);
  swOuter.position.x = sideSign * (width * 0.42);
  wheelGroup.add(swOuter);

  // Deep-dish diamond-cut outer forged barrel rim lip
  const rimOuterGeo = new THREE.TorusGeometry(radius * 0.72, radius * 0.062, 12, 28);
  rimOuterGeo.rotateY(Math.PI / 2);
  const rimOuter = new THREE.Mesh(rimOuterGeo, rimMat);
  rimOuter.position.x = sideSign * (width * 0.44);
  wheelGroup.add(rimOuter);

  // Inner dark barrel so wheel never looks hollow from low angles
  const barrelGeo = new THREE.CylinderGeometry(radius * 0.69, radius * 0.69, width * 0.86, 20, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  const innerBarrel = new THREE.Mesh(barrelGeo, discMat);
  wheelGroup.add(innerBarrel);

  // Carbon-ceramic drilled brake rotor disc recessed inside rim
  const rotorGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.14, 22);
  rotorGeo.rotateZ(Math.PI / 2);
  const disc = new THREE.Mesh(rotorGeo, discMat);
  disc.position.x = sideSign * (width * 0.14);
  wheelGroup.add(disc);

  // Center-lock anodized hub nut (Ferrari yellow/red or Bugatti titanium)
  const hubGeo = new THREE.CylinderGeometry(radius * 0.125, radius * 0.155, width * 0.9, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, style === 'traffic' ? rimMat : caliperMat);
  wheelGroup.add(hub);

  const hubCapGeo = new THREE.CylinderGeometry(radius * 0.065, radius * 0.075, width * 0.95, 10);
  hubCapGeo.rotateZ(Math.PI / 2);
  const hubCap = new THREE.Mesh(hubCapGeo, rimMat);
  wheelGroup.add(hubCap);

  if (style === 'ferrari_star') {
    // Classic sculpted Ferrari 5-twin-spoke star alloy
    const spokeGeo = new THREE.BoxGeometry(width * 0.075, radius * 0.68, radius * 0.052);
    for (let i = 0; i < 5; i++) {
      const baseA = (i / 5) * Math.PI * 2;
      for (const spread of [-0.14, 0.14]) {
        const a = baseA + spread;
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.position.x = sideSign * (width * 0.42);
        spoke.position.y = Math.cos(a) * radius * 0.36;
        spoke.position.z = Math.sin(a) * radius * 0.36;
        spoke.rotation.x = baseA + spread * 0.35;
        wheelGroup.add(spoke);
      }
    }
  } else if (style === 'bugatti_turbine') {
    // Sculpted Bugatti directional 10-blade turbine aero wheel
    const bladeGeo = new THREE.BoxGeometry(width * 0.08, radius * 0.72, radius * 0.064);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, rimMat);
      blade.position.x = sideSign * (width * 0.42);
      blade.position.y = Math.cos(a) * radius * 0.37;
      blade.position.z = Math.sin(a) * radius * 0.37;
      blade.rotation.x = a + 0.32;
      wheelGroup.add(blade);
    }
  } else if (style === 'track_yspoke') {
    // Forged motorsport 10 Y-spoke wheel
    const spokeGeo = new THREE.BoxGeometry(width * 0.072, radius * 0.68, radius * 0.048);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.x = sideSign * (width * 0.42);
      spoke.position.y = Math.cos(a) * radius * 0.36;
      spoke.position.z = Math.sin(a) * radius * 0.36;
      spoke.rotation.x = a + (i % 2 === 0 ? 0.18 : -0.18);
      wheelGroup.add(spoke);
    }
  } else if (style === 'jdm_gold6') {
    // Iconic deep-dish 6-spoke TE37 drift wheel
    const spokeGeo = new THREE.BoxGeometry(width * 0.095, radius * 0.7, radius * 0.115);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.x = sideSign * (width * 0.39);
      spoke.position.y = Math.cos(a) * radius * 0.35;
      spoke.position.z = Math.sin(a) * radius * 0.35;
      spoke.rotation.x = a;
      wheelGroup.add(spoke);
    }
    const dishRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.64, radius * 0.025, 8, 24).rotateY(Math.PI / 2), caliperMat);
    dishRing.position.x = sideSign * (width * 0.46);
    wheelGroup.add(dishRing);
  } else if (style === 'muscle_5') {
    // Wide deep-dish American 5-spoke chrome torque-thrust wheel
    const spokeGeo = new THREE.BoxGeometry(width * 0.11, radius * 0.66, radius * 0.145);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.x = sideSign * (width * 0.37);
      spoke.position.y = Math.cos(a) * radius * 0.34;
      spoke.position.z = Math.sin(a) * radius * 0.34;
      spoke.rotation.x = a;
      wheelGroup.add(spoke);
    }
  } else if (style === 'lmp_disc') {
    // Prototype carbon aero-cover turbine disc wheel with glowing cyan rim stripe
    const coverGeo = new THREE.CylinderGeometry(radius * 0.66, radius * 0.66, width * 0.06, 24);
    coverGeo.rotateZ(Math.PI / 2);
    const cover = new THREE.Mesh(coverGeo, discMat);
    cover.position.x = sideSign * (width * 0.42);
    wheelGroup.add(cover);

    const glowRingGeo = new THREE.TorusGeometry(radius * 0.67, radius * 0.032, 8, 28);
    glowRingGeo.rotateY(Math.PI / 2);
    const glowRing = new THREE.Mesh(glowRingGeo, caliperMat);
    glowRing.position.x = sideSign * (width * 0.455);
    wheelGroup.add(glowRing);

    const finGeo = new THREE.BoxGeometry(width * 0.08, radius * 0.56, radius * 0.05);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const fin = new THREE.Mesh(finGeo, rimMat);
      fin.position.x = sideSign * (width * 0.45);
      fin.position.y = Math.cos(a) * radius * 0.3;
      fin.position.z = Math.sin(a) * radius * 0.3;
      fin.rotation.x = a;
      wheelGroup.add(fin);
    }
  } else {
    const spokeGeo = new THREE.BoxGeometry(width * 0.085, radius * 0.66, radius * 0.095);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, rimMat);
      spoke.position.x = sideSign * (width * 0.41);
      spoke.position.y = Math.cos(a) * radius * 0.35;
      spoke.position.z = Math.sin(a) * radius * 0.35;
      spoke.rotation.x = a;
      wheelGroup.add(spoke);
    }
  }

  // Oversized painted Brembo-style 6-piston brake caliper
  const caliperGeo = new THREE.BoxGeometry(width * 0.25, radius * 0.38, radius * 0.24);
  const caliper = new THREE.Mesh(caliperGeo, caliperMat);
  caliper.position.set(sideSign * (width * 0.25), radius * 0.1, -radius * 0.39);
  wheelGroup.add(caliper);

  return wheelGroup;
}

// Smooth cubic hermite bump helper for sculpting organic wheel-arch haunches & pinched waist
function smoothBell(z: number, center: number, radius: number): number {
  const t = Math.abs(z - center) / radius;
  if (t >= 1) return 0;
  const u = 1 - t * t;
  return u * u;
}

interface HullSculptConfig {
  zStart: number; // nose (negative Z)
  zEnd: number;   // tail (positive Z)
  noseTipWidth: number;
  baseWidth: number;
  frontFenderBulge: number;
  waistPinch: number;
  rearHaunchBulge: number;
  tailTaper: number;
  noseHeight: number;
  deckHeight: number;
  rearArchLift: number;
  frontArchLift: number;
  centerHoodDip: number;  // negative = Ferrari S-duct scoop, positive = Bugatti dorsal crest
  rearDeckSlope: number;
  crownHeight: number;
  tumblehome: number;
  frontWheelZ: number;
  rearWheelZ: number;
}

/**
 * Generates a liquid-smooth, closed 3D lofted exotic hypercar hull using
 * cross-sectional polar rings sculpted along Z — zero boxy bricks, seamless
 * metallic clearcoat reflections along every curve.
 */
function createSculptedHypercarHull(cfg: HullSculptConfig): THREE.BufferGeometry {
  const zSegs = 40;
  const rSegs = 28; // cross-section ring resolution (full loop around car perimeter)

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= zSegs; iz++) {
    const v = iz / zSegs; // 0 = nose (-Z), 1 = tail (+Z)
    const z = THREE.MathUtils.lerp(cfg.zStart, cfg.zEnd, v);

    // Taper smoothly to rounded sculpted nose and slightly tucked Kammback rear
    const noseEnvelope = Math.pow(Math.min(1, v / 0.14), 0.48);
    const tailEnvelope = Math.pow(Math.min(1, (1 - v) / 0.11), 0.36);
    const env = noseEnvelope * tailEnvelope;

    // Coke-bottle top-down planform width: pinched waist, flaring muscular haunches!
    const fArch = smoothBell(z, cfg.frontWheelZ, 0.72);
    const rArch = smoothBell(z, cfg.rearWheelZ, 0.88);
    const waist = smoothBell(z, -0.08, 0.92);

    const halfWBase =
      cfg.baseWidth +
      fArch * cfg.frontFenderBulge +
      rArch * cfg.rearHaunchBulge -
      waist * cfg.waistPinch -
      Math.pow(Math.max(0, v - 0.84) / 0.16, 1.4) * cfg.tailTaper;

    const halfW = THREE.MathUtils.lerp(cfg.noseTipWidth, halfWBase, noseEnvelope) * (0.94 + 0.06 * tailEnvelope);

    // Side profile bottom & shoulder height
    const splitterRake = v < 0.08 ? (0.08 - v) * 0.45 : 0;
    const diffuserRise = v > 0.84 ? Math.pow((v - 0.84) / 0.16, 1.8) * 0.14 : 0;
    const bottomY = 0.16 + splitterRake + diffuserRise;

    // Smooth rising beltline from razor-low nose to commanding rear deck
    const baseTop =
      THREE.MathUtils.lerp(cfg.noseHeight, cfg.deckHeight, Math.pow(v, 0.76)) +
      fArch * cfg.frontArchLift +
      rArch * cfg.rearArchLift -
      Math.pow(Math.max(0, v - 0.82) / 0.18, 1.5) * cfg.rearDeckSlope;

    // Taper smoothly down at nose tip so headlights wrap gracefully over the prow
    const noseDrop = v < 0.12 ? (1 - Math.pow(v / 0.12, 0.65)) * 0.16 : 0;
    const topY = Math.max(bottomY + 0.11, baseTop - noseDrop);
    const midY = (bottomY + topY) * 0.5;
    const halfH = (topY - bottomY) * 0.5;

    for (let ir = 0; ir <= rSegs; ir++) {
      const u = ir / rSegs;
      const theta = u * Math.PI * 2; // 0 = right side (+X), PI/2 = top center, PI = left side (-X), 3PI/2 = bottom

      const c = Math.cos(theta);
      const s = Math.sin(theta);

      // Squircle cross-section for crisp exotic shoulder lines + voluptuous rounded fenders
      const sc = Math.sign(c) * Math.pow(Math.abs(c), 0.58);
      const ss = Math.sign(s) * Math.pow(Math.abs(s), 0.68);

      // Tumblehome: narrow the upper deck slightly over the shoulders
      const upperFactor = Math.max(0, s);
      const lowerSkirtFlare = Math.max(0, -s) * 0.04;
      // Carve subtle concave side air-channel crease along doors around z = 0
      const sideDoorScoop = Math.pow(Math.abs(c), 2.0) * waist * (1 - Math.abs(s)) * 0.12;

      let x = sc * (halfW * (1 - upperFactor * cfg.tumblehome) + lowerSkirtFlare - sideDoorScoop);

      // Sculpt upper fender crests vs central hood channel (Ferrari S-duct dip OR Bugatti spine crest)
      const centerMask = Math.exp(-Math.pow(sc / 0.42, 2));
      const shoulderMask = Math.exp(-Math.pow((Math.abs(sc) - 0.72) / 0.25, 2));
      const hoodMask = smoothBell(z, -1.2, 1.05);
      const deckMask = smoothBell(z, 1.25, 1.0);

      let y = midY + ss * halfH;
      if (s > 0) {
        y += upperFactor * cfg.crownHeight * (1 - Math.abs(sc) * 0.7) * env;
        // Raised voluptuous fender humps over front & rear wheels
        y += upperFactor * shoulderMask * (fArch * 0.095 + rArch * 0.11);
        // Central S-duct dip (negative) or Bugatti dorsal spine ridge (positive)
        y += upperFactor * centerMask * cfg.centerHoodDip * (hoodMask + deckMask * 0.45);
      }

      // Close nose/tail cleanly on the extreme caps
      const zCurve = z + (1 - Math.abs(sc)) * (v < 0.1 ? -0.06 * (1 - v / 0.1) : v > 0.9 ? 0.05 * ((v - 0.9) / 0.1) : 0);

      positions.push(x, y, zCurve);
      uvs.push(u, v);
    }
  }

  const stride = rSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let ir = 0; ir < rSegs; ir++) {
      const a = iz * stride + ir;
      const b = (iz + 1) * stride + ir;
      const c = (iz + 1) * stride + (ir + 1);
      const d = iz * stride + (ir + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Cap front & rear openings so hull is watertight from every camera angle
  const addCap = (ringIdx: number, centerZ: number, flip: boolean) => {
    const baseVertexIdx = positions.length / 3;
    let avgY = 0;
    for (let ir = 0; ir < rSegs; ir++) {
      avgY += positions[(ringIdx * stride + ir) * 3 + 1];
    }
    avgY /= rSegs;
    positions.push(0, avgY, centerZ);
    uvs.push(0.5, 0.5);
    for (let ir = 0; ir < rSegs; ir++) {
      const v0 = ringIdx * stride + ir;
      const v1 = ringIdx * stride + (ir + 1);
      if (flip) indices.push(baseVertexIdx, v1, v0);
      else indices.push(baseVertexIdx, v0, v1);
    }
  };
  addCap(0, cfg.zStart - 0.05, true);
  addCap(zSegs, cfg.zEnd + 0.03, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a sleek wrap-around fighter-jet teardrop glass cockpit canopy.
 */
function createTeardropCanopy(
  zFront: number,
  zRear: number,
  baseY: number,
  peakHeight: number,
  maxHalfW: number
): THREE.BufferGeometry {
  const zSegs = 22;
  const xSegs = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= zSegs; iz++) {
    const v = iz / zSegs; // 0 = windshield base, 1 = rear fastback glass tail
    const z = THREE.MathUtils.lerp(zFront, zRear, v);

    // Classic teardrop longitudinal dome curve (steep windshield, long sweeping rear tail)
    const rise = v < 0.36 ? Math.sin((v / 0.36) * (Math.PI / 2)) : Math.cos(((v - 0.36) / 0.64) * (Math.PI / 2));
    const archY = Math.pow(Math.max(0, rise), 0.72) * peakHeight;

    // Teardrop width narrows gracefully toward rear engine bay
    const widthCurve =
      v < 0.32
        ? Math.pow(v / 0.32, 0.55)
        : Math.pow(Math.max(0.08, 1 - (v - 0.32) / 0.68), 0.72);
    const halfW = maxHalfW * widthCurve;

    for (let ix = 0; ix <= xSegs; ix++) {
      const u = ix / xSegs; // 0 = left edge, 1 = right edge
      const nx = u * 2 - 1; // -1..1
      const dome = Math.sqrt(Math.max(0, 1 - nx * nx * 0.92));
      const x = nx * halfW;
      const y = baseY + archY * Math.pow(dome, 0.62) - v * 0.04;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = xSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let ix = 0; ix < xSegs; ix++) {
      const a = iz * stride + ix;
      const b = (iz + 1) * stride + ix;
      const c = (iz + 1) * stride + (ix + 1);
      const d = iz * stride + (ix + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedBody(
  profilePoints: Array<[number, number]>,
  width: number,
  bevelSize = 0.08,
  bevelThickness = 0.09
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(profilePoints[0][0], profilePoints[0][1]);
  for (let i = 1; i < profilePoints.length; i++) {
    shape.lineTo(profilePoints[i][0], profilePoints[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Sculpted airfoil wing blade extruded smoothly along span
function createAirfoilWing(span: number, chord: number, thickness: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(chord * 0.5, 0);
  shape.quadraticCurveTo(chord * 0.1, thickness, -chord * 0.5, thickness * 0.28);
  shape.lineTo(-chord * 0.5, -thickness * 0.08);
  shape.quadraticCurveTo(chord * 0.15, -thickness * 0.45, chord * 0.5, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.02,
  });
  geo.translate(0, 0, -span / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function disposeGroupResources(group: THREE.Object3D): void {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry && !disposedGeos.has(m.geometry)) {
        disposedGeos.add(m.geometry);
        m.geometry.dispose();
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (mat && !disposedMats.has(mat)) {
          disposedMats.add(mat);
          mat.dispose();
        }
      }
    }
  });
}

export interface CarTextures {
  contactShadow: THREE.Texture;
  headlightBeam: THREE.Texture;
  underglow: THREE.Texture;
  carbonFiber: THREE.Texture;
}

export function buildPlayerSupercar(
  spec: CarSpec,
  textures: CarTextures,
  timeOfDay: TimeOfDay = 'sunset',
  overridePaintHex?: number
): PlayerCarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const isBugatti = spec.id === 'solaris';
  const isLaFerrari = spec.id === 'valkyrie';
  const isFerrariGT = spec.id === 'apex_rs';
  const isJdm = spec.id === 'tuner_rx';
  const isMuscle = spec.id === 'muscle_v8';
  const isLmp = spec.id === 'formula_x';

  // Ultra-glossy multi-coat metallic hypercar lacquer (showroom wet clearcoat)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: overridePaintHex ?? spec.primaryColor,
    metalness: 0.84,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
  });
  // Contrasting two-tone accent (Bugatti rear C-section / Ferrari black roof accent)
  const twoToneMat = new THREE.MeshPhysicalMaterial({
    color: isBugatti ? 0x111722 : 0x0d1016,
    metalness: 0.72,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.45,
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: isBugatti ? 0xe5e9f0 : spec.stripeColor,
    metalness: isBugatti ? 0.94 : 0.62,
    roughness: isBugatti ? 0.1 : 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xeaf0f6,
    metalness: 0.98,
    roughness: 0.08,
    envMapIntensity: 1.8,
  });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: textures.carbonFiber,
    color: 0xffffff,
    metalness: 0.38,
    roughness: 0.32,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x090c10,
    metalness: 0.14,
    roughness: 0.84,
  });
  const meshGrilleMat = new THREE.MeshStandardMaterial({
    color: 0x12161d,
    metalness: 0.45,
    roughness: 0.62,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x070d16,
    metalness: 0.42,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 1.85,
  });
  const engineDeckGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1019,
    metalness: 0.25,
    roughness: 0.04,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  const engineValveMat = new THREE.MeshStandardMaterial({
    color: isBugatti ? 0x2563eb : 0xc81d25, // Bugatti blue anodized / Ferrari crackle Rosso cylinder heads!
    metalness: 0.62,
    roughness: 0.32,
    emissive: isBugatti ? 0x1e3a8a : 0x5c0a0d,
    emissiveIntensity: 0.22,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x121418,
    metalness: 0.04,
    roughness: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: isJdm ? 0xe5b950 : isBugatti ? 0xd9e1ea : isLaFerrari ? 0xe5d09b : isMuscle ? 0xf1f5f9 : isLmp ? 0x1e293b : 0xe2e8f0,
    metalness: 0.96,
    roughness: isJdm ? 0.2 : 0.12,
    envMapIntensity: 1.65,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x50565f,
    metalness: 0.86,
    roughness: 0.3,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: spec.caliperColor,
    metalness: 0.45,
    roughness: 0.22,
    emissive: spec.caliperColor,
    emissiveIntensity: 0.16,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff6e0,
    emissiveIntensity: 3.8,
    roughness: 0.06,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    emissive: isBugatti ? 0xe0f2fe : isLaFerrari ? 0xffffff : 0xfff1cc,
    emissiveIntensity: 3.2,
  });
  const brakeLightsMat = new THREE.MeshStandardMaterial({
    color: 0xff1a1a,
    emissive: 0xe60012,
    emissiveIntensity: 2.6,
    roughness: 0.1,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.96,
    roughness: 0.12,
  });
  const titaniumTipMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.26,
    metalness: 0.94,
    roughness: 0.14,
  });

  const exhaustGlowMat = new THREE.MeshStandardMaterial({
    color: isLmp ? 0x67e8f9 : 0xff9b38,
    emissive: isLmp ? 0x06b6d4 : 0xff5a00,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  // ── Shared Grounding, Underglow, Headlight Beam & Brake Reflection Helper ──
  const buildGroundAndLights = (
    brakeZ: number,
    exhaustXs: number[],
    exhaustY: number,
    flameXs: number[],
    wheelStyle: 'ferrari_star' | 'bugatti_turbine' | 'track_yspoke' | 'jdm_gold6' | 'muscle_5' | 'lmp_disc',
    frontTrack = 0.98,
    rearTrack = 1.04
  ): PlayerCarRig => {
    const nitroFlames: THREE.Mesh[] = [];
    const nitroInnerFlames: THREE.Mesh[] = [];
    const outerFlameGeo = new THREE.ConeGeometry(0.11, 1.75, 12);
    outerFlameGeo.rotateX(Math.PI / 2);
    outerFlameGeo.translate(0, 0, 0.86);
    const outerFlameMat = new THREE.MeshBasicMaterial({
      color: isLmp ? 0xa855f7 : isJdm ? 0x22d3ee : 0x0ea5e9,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerFlameGeo = new THREE.ConeGeometry(0.056, 1.05, 10);
    innerFlameGeo.rotateX(Math.PI / 2);
    innerFlameGeo.translate(0, 0, 0.52);
    const innerFlameMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const backfireMeshes: THREE.Mesh[] = [];
    const bfGeo = new THREE.ConeGeometry(0.13, 0.54, 8);
    bfGeo.rotateX(Math.PI / 2);
    const bfMat = new THREE.MeshBasicMaterial({
      color: 0xff8a1e,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const exhaustGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.28, 16);
    exhaustGeo.rotateX(Math.PI / 2);
    const innerGlowGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.04, 12);
    innerGlowGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < exhaustXs.length; i++) {
      const ex = exhaustXs[i];
      const tip = new THREE.Mesh(exhaustGeo, isJdm || i === 0 || i === exhaustXs.length - 1 ? titaniumTipMat : exhaustMat);
      tip.position.set(ex, exhaustY, brakeZ + 0.08);
      if (isJdm) tip.rotation.y = ex < 0 ? -0.22 : 0.22;
      bodyGroup.add(tip);
      const glowRing = new THREE.Mesh(innerGlowGeo, exhaustGlowMat);
      glowRing.position.set(ex, exhaustY, brakeZ + 0.19);
      bodyGroup.add(glowRing);
    }

    for (const ex of flameXs) {
      const flame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
      flame.position.set(ex, exhaustY, brakeZ + 0.1);
      flame.visible = false;
      bodyGroup.add(flame);
      nitroFlames.push(flame);

      const inner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
      inner.position.set(ex, exhaustY, brakeZ + 0.1);
      inner.visible = false;
      bodyGroup.add(inner);
      nitroInnerFlames.push(inner);

      const bf = new THREE.Mesh(bfGeo, bfMat);
      bf.position.set(ex, exhaustY, brakeZ + 0.32);
      bf.visible = false;
      bodyGroup.add(bf);
      backfireMeshes.push(bf);
    }

    const nitroLight = new THREE.PointLight(isLmp ? 0xa855f7 : 0x38bdf8, 0, 12);
    nitroLight.position.set(0, 0.5, brakeZ + 0.85);
    bodyGroup.add(nitroLight);

    const wheels: THREE.Group[] = [];
    const frontKnuckles: THREE.Group[] = [];
    const wheelCoords: Array<[number, number, number, number, boolean]> = [
      [-frontTrack, 0.365, -1.36, 0.3, true],
      [frontTrack, 0.365, -1.36, 0.3, true],
      [-rearTrack, 0.395, 1.28, 0.38, false],
      [rearTrack, 0.395, 1.28, 0.38, false],
    ];
    for (const [wx, wr, wz, ww, isFront] of wheelCoords) {
      const wheel = buildWheel(wr, ww, tireMat, rimMat, discMat, caliperMat, wx < 0, wheelStyle);
      wheels.push(wheel);
      if (isFront) {
        const knuckle = new THREE.Group();
        knuckle.position.set(wx, wr, wz);
        knuckle.add(wheel);
        root.add(knuckle);
        frontKnuckles.push(knuckle);
      } else {
        wheel.position.set(wx, wr, wz);
        root.add(wheel);
      }
    }

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 6.1),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.025;
    root.add(shadowPlane);

    const underglowMat = new THREE.MeshBasicMaterial({
      map: textures.underglow,
      color: spec.underglowColor,
      transparent: true,
      opacity: timeOfDay === 'night' ? 0.7 : timeOfDay === 'sunset' ? 0.34 : 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const underglowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), underglowMat);
    underglowPlane.rotation.x = -Math.PI / 2;
    underglowPlane.position.y = 0.035;
    root.add(underglowPlane);

    const headlightBeamMat = new THREE.MeshBasicMaterial({
      map: textures.headlightBeam,
      color: isLmp ? 0xd8f3ff : 0xfff3d4,
      transparent: true,
      opacity: timeOfDay === 'night' ? 0.74 : timeOfDay === 'sunset' ? 0.3 : 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 18.0), headlightBeamMat);
    beamPlane.rotation.x = -Math.PI / 2;
    beamPlane.position.set(0, 0.04, -10.8);
    root.add(beamPlane);

    const brakePoolMat = new THREE.MeshBasicMaterial({
      map: textures.underglow,
      color: 0xff1e27,
      transparent: true,
      opacity: timeOfDay === 'night' ? 0.55 : timeOfDay === 'sunset' ? 0.36 : 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brakePool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.2), brakePoolMat);
    brakePool.rotation.x = -Math.PI / 2;
    brakePool.position.set(0, 0.036, 4.1);
    root.add(brakePool);

    return {
      root,
      bodyGroup,
      frontKnuckles,
      wheels,
      brakeLightsMat,
      nitroFlames,
      nitroInnerFlames,
      nitroLight,
      backfireMeshes,
      headlightBeamMat,
      underglowMat,
      brakePoolMat,
      exhaustGlowMat,
      shadowPlane,
      setTimeOfDay: (tod: TimeOfDay) => {
        headlightBeamMat.opacity = tod === 'night' ? 0.78 : tod === 'sunset' ? 0.34 : 0.0;
        underglowMat.opacity = tod === 'night' ? 0.72 : tod === 'sunset' ? 0.38 : 0.16;
        brakePoolMat.opacity = tod === 'night' ? 0.55 : tod === 'sunset' ? 0.36 : 0.12;
      },
      setPaintColor: (hex: number) => {
        paintMat.color.setHex(hex);
      },
      dispose: () => disposeGroupResources(root),
    };
  };

  // ═══════════════════════════════════════════════════════════════════════
  // 1) KAZE RX-7 GT — Widebody JDM Drift Icon (Front Intercooler, Giant Wing)
  // ═══════════════════════════════════════════════════════════════════════
  if (isJdm) {
    const jdmHull = new THREE.Mesh(
      createSculptedHypercarHull({
        zStart: -2.26,
        zEnd: 2.24,
        noseTipWidth: 0.62,
        baseWidth: 0.96,
        frontFenderBulge: 0.18,
        waistPinch: 0.08,
        rearHaunchBulge: 0.22,
        tailTaper: 0.09,
        noseHeight: 0.58,
        deckHeight: 0.88,
        rearArchLift: 0.1,
        frontArchLift: 0.09,
        centerHoodDip: -0.025,
        rearDeckSlope: 0.07,
        crownHeight: 0.06,
        tumblehome: 0.13,
        frontWheelZ: -1.36,
        rearWheelZ: 1.28,
      }),
      paintMat
    );
    jdmHull.castShadow = true;
    jdmHull.receiveShadow = true;
    bodyGroup.add(jdmHull);

    // Classic sweeping JDM fastback coupe greenhouse
    const canopy = new THREE.Mesh(createTeardropCanopy(-0.98, 1.48, 0.82, 0.48, 0.78), glassMat);
    canopy.castShadow = true;
    bodyGroup.add(canopy);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.98), twoToneMat);
    roof.position.set(0, 1.28, 0.06);
    roof.castShadow = true;
    bodyGroup.add(roof);

    // Recessed wheel wells + Rocket-Bunny style riveted widebody overfender flares!
    const fWellGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.38, 16).rotateZ(Math.PI / 2);
    const rWellGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.44, 16).rotateZ(Math.PI / 2);
    const flareGeo = new THREE.TorusGeometry(0.46, 0.065, 8, 18, Math.PI * 1.05).rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const fw = new THREE.Mesh(fWellGeo, matteBlackMat);
      fw.position.set(sx * 0.95, 0.37, -1.36);
      bodyGroup.add(fw);
      const rw = new THREE.Mesh(rWellGeo, matteBlackMat);
      rw.position.set(sx * 1.0, 0.39, 1.28);
      bodyGroup.add(rw);

      const ff = new THREE.Mesh(flareGeo, twoToneMat);
      ff.position.set(sx * 1.08, 0.38, -1.36);
      bodyGroup.add(ff);
      const rf = new THREE.Mesh(flareGeo, twoToneMat);
      rf.position.set(sx * 1.13, 0.4, 1.28);
      rf.scale.set(1.06, 1.06, 1.06);
      bodyGroup.add(rf);

      // Sleek drift side skirts & hood vents
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 1.98), carbonMat);
      skirt.position.set(sx * 1.08, 0.17, -0.02);
      bodyGroup.add(skirt);
      const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.46), matteBlackMat);
      hoodVent.position.set(sx * 0.42, 0.72, -1.24);
      hoodVent.rotation.x = 0.14;
      bodyGroup.add(hoodVent);

      // Low wide JDM mirror
      const mArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.09), carbonMat);
      mArm.position.set(sx * 0.96, 0.96, -0.6);
      bodyGroup.add(mArm);
      const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), paintMat);
      mCap.position.set(sx * 1.08, 0.98, -0.6);
      bodyGroup.add(mCap);

      // Deep dark recessed RX-7 headlight pods + amber turn signals
      const hlPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.24), matteBlackMat);
      hlPod.position.set(sx * 0.6, 0.56, -2.14);
      hlPod.rotation.y = sx * -0.14;
      bodyGroup.add(hlPod);
      const hlGlow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.06), headlightMat);
      hlGlow.position.set(sx * 0.6, 0.56, -2.26);
      bodyGroup.add(hlGlow);
      const amber = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.042, 0.05),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 2.2 })
      );
      amber.position.set(sx * 0.68, 0.42, -2.28);
      bodyGroup.add(amber);
    }

    // MASSIVE Exposed Front-Mount Aluminum Intercooler + End Tanks behind wide bumper mouth!
    const mouthBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.14), matteBlackMat);
    mouthBack.position.set(0, 0.3, -2.26);
    bodyGroup.add(mouthBack);
    const intercooler = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.12), chromeMat);
    intercooler.position.set(0, 0.3, -2.31);
    bodyGroup.add(intercooler);
    for (let fy = -0.07; fy <= 0.07; fy += 0.046) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.012, 0.14), meshGrilleMat);
      fin.position.set(0, 0.3 + fy, -2.32);
      bodyGroup.add(fin);
    }
    // Wide carbon front drift splitter + dual side canards
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.045, 0.56), carbonMat);
    splitter.position.set(0, 0.16, -2.22);
    bodyGroup.add(splitter);

    // Racing stripe across offset side of hood (street tuner vibe!)
    const tunerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 1.35), stripeMat);
    tunerStripe.position.set(-0.28, 0.69, -1.48);
    tunerStripe.rotation.x = 0.15;
    bodyGroup.add(tunerStripe);

    // Smoked RX-7 Full-Width Rear Tail-Bar + 3 signature glowing circular rings!
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.2, 0.12), matteBlackMat);
    tailBar.position.set(0, 0.68, 2.25);
    bodyGroup.add(tailBar);
    const tailRingGeo = new THREE.TorusGeometry(0.082, 0.022, 8, 18);
    for (const rx of [-0.66, -0.42, 0.42, 0.66]) {
      const tr = new THREE.Mesh(tailRingGeo, brakeLightsMat);
      tr.position.set(rx, 0.68, 2.32);
      bodyGroup.add(tr);
    }
    const centerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.06), brakeLightsMat);
    centerStrip.position.set(0, 0.68, 2.32);
    bodyGroup.add(centerStrip);

    // Rear diffuser with big vertical blades
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.24, 0.34), carbonMat);
    diffuser.position.set(0, 0.24, 2.18);
    bodyGroup.add(diffuser);
    for (const fx of [-0.72, -0.42, 0.0, 0.42, 0.72]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.26, 0.38), carbonMat);
      fin.position.set(fx, 0.23, 2.24);
      bodyGroup.add(fin);
    }

    // MASSIVE High-Mount Double-Decker Carbon Drift Wing!
    const lowerBlade = new THREE.Mesh(createAirfoilWing(2.12, 0.34, 0.055), carbonMat);
    lowerBlade.position.set(0, 1.32, 2.02);
    lowerBlade.rotation.x = 0.1;
    lowerBlade.castShadow = true;
    bodyGroup.add(lowerBlade);
    const upperBlade = new THREE.Mesh(createAirfoilWing(2.24, 0.28, 0.05), carbonMat);
    upperBlade.position.set(0, 1.54, 2.14);
    upperBlade.rotation.x = 0.16;
    upperBlade.castShadow = true;
    bodyGroup.add(upperBlade);
    for (const sx of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.62, 0.18), chromeMat);
      strut.position.set(sx * 0.56, 1.15, 2.0);
      strut.rotation.x = -0.22;
      bodyGroup.add(strut);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.58), paintMat);
      plate.position.set(sx * 1.12, 1.42, 2.08);
      bodyGroup.add(plate);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.56), stripeMat);
      trim.position.set(sx * 1.12, 1.54, 2.08);
      bodyGroup.add(trim);
    }

    return buildGroundAndLights(2.25, [-0.54, 0.54], 0.3, [-0.54, 0.54], 'jdm_gold6', 1.03, 1.08);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 2) TITAN SRT V8 — Brutal American Muscle w/ Raised Supercharger Blower!
  // ═══════════════════════════════════════════════════════════════════════
  if (isMuscle) {
    // Bold, chiseled, squared-off classic modern muscle fastback profile (totally distinct from curved hypercars!)
    const muscleProfile: Array<[number, number]> = [
      [2.32, 0.22],
      [2.36, 0.55],
      [2.28, 0.94],
      [1.46, 0.99],
      [0.64, 1.42],
      [-0.48, 1.43],
      [-1.08, 0.94],
      [-2.32, 0.85],
      [-2.42, 0.5],
      [-2.38, 0.22],
    ];
    const bodyGeo = createExtrudedBody(muscleProfile, 1.94, 0.1, 0.09);
    const muscleBody = new THREE.Mesh(bodyGeo, paintMat);
    muscleBody.castShadow = true;
    muscleBody.receiveShadow = true;
    bodyGroup.add(muscleBody);

    // Subtle flared squared muscle fenders
    const fWellGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.42, 16).rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      for (const wz of [-1.36, 1.28]) {
        const w = new THREE.Mesh(fWellGeo, matteBlackMat);
        w.position.set(sx * 0.94, 0.38, wz);
        bodyGroup.add(w);
      }
      // Muscular side hip crease strip
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 2.02), matteBlackMat);
      skirt.position.set(sx * 1.02, 0.22, -0.02);
      bodyGroup.add(skirt);
    }

    // Dark recessed muscle greenhouse windows (steep upright windshield & fastback rear glass!)
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.72), glassMat);
    windshield.position.set(0, 1.2, -0.82);
    windshield.rotation.x = -0.82;
    bodyGroup.add(windshield);
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.92), glassMat);
    rearGlass.position.set(0, 1.21, 1.06);
    rearGlass.rotation.x = 1.04;
    bodyGroup.add(rearGlass);
    for (const sx of [-1, 1]) {
      const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.38), glassMat);
      sideWin.position.set(sx * 1.055, 1.22, 0.08);
      sideWin.rotation.y = sx * Math.PI / 2;
      bodyGroup.add(sideWin);
    }

    // Bold Twin Hellcat/Shelby Racing Stripes running down hood, roof & trunk!
    for (const sx of [-0.22, 0.22]) {
      const hoodS = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 1.38), stripeMat);
      hoodS.position.set(sx, 0.96, -1.72);
      hoodS.rotation.x = 0.07;
      bodyGroup.add(hoodS);
      const roofS = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 1.18), stripeMat);
      roofS.position.set(sx, 1.535, 0.08);
      bodyGroup.add(roofS);
      const deckS = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.86), stripeMat);
      deckS.position.set(sx, 1.065, 1.88);
      bodyGroup.add(deckS);
    }

    // GIANT RAISED CHROME SUPERCHARGER BLOWER SCOOP w/ 3 Crimson Butterfly Intakes!
    const blowerBase = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.78), matteBlackMat);
    blowerBase.position.set(0, 1.02, -1.62);
    bodyGroup.add(blowerBase);
    const blowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.7), chromeMat);
    blowerBody.position.set(0, 1.18, -1.62);
    bodyGroup.add(blowerBody);
    const scoopHat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.56), chromeMat);
    scoopHat.position.set(0, 1.34, -1.66);
    bodyGroup.add(scoopHat);
    const butterflyGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.06, 14).rotateX(Math.PI / 2);
    const butterflyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.2 });
    for (const bx of [-0.17, 0.0, 0.17]) {
      const bf = new THREE.Mesh(butterflyGeo, butterflyMat);
      bf.position.set(bx, 1.34, -1.96);
      bodyGroup.add(bf);
    }

    // Wide Blacked-Out Muscle Grille + 4 Glowing Round Halo Headlights!
    const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 0.12), matteBlackMat);
    frontGrille.position.set(0, 0.64, -2.47);
    bodyGroup.add(frontGrille);
    const chinSpoiler = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.08, 0.34), matteBlackMat);
    chinSpoiler.position.set(0, 0.2, -2.42);
    bodyGroup.add(chinSpoiler);
    const haloRingGeo = new THREE.TorusGeometry(0.095, 0.022, 8, 20);
    for (const lx of [-0.76, -0.52, 0.52, 0.76]) {
      const ring = new THREE.Mesh(haloRingGeo, headlightMat);
      ring.position.set(lx, 0.65, -2.535);
      bodyGroup.add(ring);
    }

    // Wide Matte-Black Muscle Ducktail Spoiler
    const ducktail = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.14), matteBlackMat);
    ducktail.position.set(0, 1.12, 2.31);
    ducktail.rotation.x = -0.35;
    ducktail.castShadow = true;
    bodyGroup.add(ducktail);

    // Signature Dual Wide Rectangular Glowing Red Charger/Challenger Ring Taillights!
    const tailBezel = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.32, 0.1), matteBlackMat);
    tailBezel.position.set(0, 0.72, 2.39);
    bodyGroup.add(tailBezel);
    for (const sx of [-1, 1]) {
      const rectOut = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.06), brakeLightsMat);
      rectOut.position.set(sx * 0.56, 0.72, 2.45);
      bodyGroup.add(rectOut);
      const rectIn = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.07), matteBlackMat);
      rectIn.position.set(sx * 0.56, 0.72, 2.455);
      bodyGroup.add(rectIn);
    }

    // Rear lower valence & chrome muscle badge
    const valence = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.22, 0.16), matteBlackMat);
    valence.position.set(0, 0.3, 2.36);
    bodyGroup.add(valence);

    return buildGroundAndLights(2.38, [-0.66, -0.44, 0.44, 0.66], 0.3, [-0.55, 0.55], 'muscle_5', 1.0, 1.06);
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 3) APEX VALKYR X — Le Mans Hyper-Jet Prototype (Dorsal Shark Fin + LMP Wing)
  // ═══════════════════════════════════════════════════════════════════════
  if (isLmp) {
    // Ultra-low sculpted razor prototype wedge hull
    const lmpHull = new THREE.Mesh(
      createSculptedHypercarHull({
        zStart: -2.46,
        zEnd: 2.38,
        noseTipWidth: 0.36,
        baseWidth: 0.94,
        frontFenderBulge: 0.22,
        waistPinch: 0.22,
        rearHaunchBulge: 0.28,
        tailTaper: 0.18,
        noseHeight: 0.42,
        deckHeight: 0.78,
        rearArchLift: 0.18,
        frontArchLift: 0.18,
        centerHoodDip: -0.095,
        rearDeckSlope: 0.14,
        crownHeight: 0.04,
        tumblehome: 0.18,
        frontWheelZ: -1.36,
        rearWheelZ: 1.28,
      }),
      paintMat
    );
    lmpHull.castShadow = true;
    lmpHull.receiveShadow = true;
    bodyGroup.add(lmpHull);

    // Narrow Fighter-Jet Teardrop Bubble Cockpit
    const canopy = new THREE.Mesh(createTeardropCanopy(-1.18, 0.72, 0.68, 0.44, 0.52), glassMat);
    canopy.castShadow = true;
    bodyGroup.add(canopy);

    // Roof Airbox Snorkel Intake above driver head
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.46), carbonMat);
    airbox.position.set(0, 1.14, 0.18);
    bodyGroup.add(airbox);
    const airboxHole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), matteBlackMat);
    airboxHole.position.set(0, 1.14, -0.05);
    bodyGroup.add(airboxHole);

    // Signature Continuous Tall Central LMP Dorsal SHARK FIN sweeping to the rear wing!
    const finShape = new THREE.Shape();
    finShape.moveTo(0.25, 1.12);
    finShape.lineTo(2.14, 1.22);
    finShape.lineTo(2.18, 0.86);
    finShape.lineTo(0.42, 0.78);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.036, bevelEnabled: false });
    finGeo.translate(0, 0, -0.018);
    finGeo.rotateY(Math.PI / 2);
    const sharkFin = new THREE.Mesh(finGeo, carbonMat);
    sharkFin.castShadow = true;
    bodyGroup.add(sharkFin);
    // Glowing cyan LMP stripe along top edge of shark fin!
    const finStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 1.88), stripeMat);
    finStrip.position.set(0, 1.17, 1.18);
    finStrip.rotation.x = -0.05;
    bodyGroup.add(finStrip);

    // Raised Wheel-Pod Fairings + Deep Side Cooling Intakes
    for (const sx of [-1, 1]) {
      const fPod = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), paintMat);
      fPod.scale.set(0.68, 0.56, 1.6);
      fPod.position.set(sx * 0.96, 0.56, -1.36);
      bodyGroup.add(fPod);

      const rPod = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), paintMat);
      rPod.scale.set(0.7, 0.62, 1.75);
      rPod.position.set(sx * 1.0, 0.6, 1.24);
      bodyGroup.add(rPod);

      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.88), matteBlackMat);
      intake.position.set(sx * 0.86, 0.44, 0.25);
      bodyGroup.add(intake);

      // Front aero wing endplates
      const fPlate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.66), carbonMat);
      fPlate.position.set(sx * 1.14, 0.28, -2.14);
      bodyGroup.add(fPlate);

      // Glowing Cyan/White Y-shaped Prototype Blade Headlights!
      const hOuter = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.68), headlightMat);
      hOuter.position.set(sx * 0.88, 0.58, -1.86);
      hOuter.rotation.x = 0.24;
      bodyGroup.add(hOuter);
      const hInner = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.06), drlMat);
      hInner.position.set(sx * 0.72, 0.5, -2.18);
      hInner.rotation.z = sx * 0.26;
      bodyGroup.add(hInner);

      // Signature Twin Vertical Glowing LMP Blade Taillights!
      const vBlade = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.46, 0.09), brakeLightsMat);
      vBlade.position.set(sx * 0.88, 0.64, 2.36);
      vBlade.rotation.z = sx * -0.1;
      bodyGroup.add(vBlade);
      const hBlade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.07), brakeLightsMat);
      hBlade.position.set(sx * 0.68, 0.72, 2.38);
      bodyGroup.add(hBlade);

      // Side ground-effect carbon wing boards
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 2.0), carbonMat);
      barge.position.set(sx * 1.08, 0.14, -0.05);
      bodyGroup.add(barge);
    }

    // Extreme Wide Front Aero Wing Splitter
    const fSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.055, 0.62), carbonMat);
    fSplitter.position.set(0, 0.14, -2.22);
    bodyGroup.add(fSplitter);

    // Enormous Wide LMP Dual-Element Rear Wing + Oversized Endplates!
    const wingW = 2.36;
    const wingBlade = new THREE.Mesh(createAirfoilWing(wingW, 0.42, 0.075), carbonMat);
    wingBlade.position.set(0, 1.24, 2.22);
    wingBlade.rotation.x = 0.12;
    wingBlade.castShadow = true;
    bodyGroup.add(wingBlade);
    const wingFlap = new THREE.Mesh(createAirfoilWing(wingW - 0.04, 0.2, 0.04), stripeMat);
    wingFlap.position.set(0, 1.32, 2.36);
    wingFlap.rotation.x = 0.22;
    bodyGroup.add(wingFlap);
    for (const sx of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.66), paintMat);
      endplate.position.set(sx * (wingW / 2), 1.02, 2.24);
      endplate.castShadow = true;
      bodyGroup.add(endplate);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.24), carbonMat);
      strut.position.set(sx * 0.42, 0.96, 2.14);
      bodyGroup.add(strut);
    }

    // Huge Rear Venturi Diffuser + F1 Rain Light
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.28, 0.42), carbonMat);
    diffuser.position.set(0, 0.24, 2.26);
    bodyGroup.add(diffuser);
    for (const fx of [-0.78, -0.48, -0.18, 0.18, 0.48, 0.78]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.28, 0.44), carbonMat);
      fin.position.set(fx, 0.24, 2.32);
      bodyGroup.add(fin);
    }
    const f1Light = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.06), brakeLightsMat);
    f1Light.position.set(0, 0.24, 2.48);
    bodyGroup.add(f1Light);

    // Center stacked twin laser exhaust exits
    return buildGroundAndLights(2.38, [-0.14, 0.14], 0.46, [-0.14, 0.14], 'lmp_disc', 1.03, 1.08);
  }

  // 1. Liquid-Smooth Sculpted Exotic Hypercar Hull (zero boxy bricks!)
  const hullCfg: HullSculptConfig = isBugatti
    ? {
        zStart: -2.36,
        zEnd: 2.34,
        noseTipWidth: 0.52,
        baseWidth: 0.96,
        frontFenderBulge: 0.16,
        waistPinch: 0.09,
        rearHaunchBulge: 0.24,
        tailTaper: 0.14,
        noseHeight: 0.56,
        deckHeight: 0.89,
        rearArchLift: 0.13,
        frontArchLift: 0.1,
        centerHoodDip: 0.055, // Iconic Bugatti raised central dorsal spine crease
        rearDeckSlope: 0.09,
        crownHeight: 0.075,
        tumblehome: 0.14,
        frontWheelZ: -1.36,
        rearWheelZ: 1.28,
      }
    : isLaFerrari
      ? {
          zStart: -2.4,
          zEnd: 2.36,
          noseTipWidth: 0.42,
          baseWidth: 0.92,
          frontFenderBulge: 0.19,
          waistPinch: 0.16,
          rearHaunchBulge: 0.28,
          tailTaper: 0.16,
          noseHeight: 0.48,
          deckHeight: 0.86,
          rearArchLift: 0.14,
          frontArchLift: 0.14,
          centerHoodDip: -0.075, // Deep Ferrari F1 S-duct nose channel!
          rearDeckSlope: 0.12,
          crownHeight: 0.05,
          tumblehome: 0.16,
          frontWheelZ: -1.36,
          rearWheelZ: 1.28,
        }
      : {
          // Ferrari 296 / 488 GTB sculptural exotic silhouette
          zStart: -2.34,
          zEnd: 2.32,
          noseTipWidth: 0.48,
          baseWidth: 0.93,
          frontFenderBulge: 0.17,
          waistPinch: 0.13,
          rearHaunchBulge: 0.25,
          tailTaper: 0.14,
          noseHeight: 0.52,
          deckHeight: 0.87,
          rearArchLift: 0.13,
          frontArchLift: 0.12,
          centerHoodDip: -0.045,
          rearDeckSlope: 0.1,
          crownHeight: 0.06,
          tumblehome: 0.15,
          frontWheelZ: -1.36,
          rearWheelZ: 1.28,
        };

  const mainHull = new THREE.Mesh(createSculptedHypercarHull(hullCfg), paintMat);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;
  bodyGroup.add(mainHull);

  // 2. Deep Dark Recessed Wheel Well Arch Liners (tucks staggered tires cleanly inside fenders)
  const fWellGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.38, 18);
  fWellGeo.rotateZ(Math.PI / 2);
  const rWellGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.44, 18);
  rWellGeo.rotateZ(Math.PI / 2);
  for (const sx of [-1, 1]) {
    const fw = new THREE.Mesh(fWellGeo, matteBlackMat);
    fw.position.set(sx * 0.94, 0.37, -1.36);
    bodyGroup.add(fw);

    const rw = new THREE.Mesh(rWellGeo, matteBlackMat);
    rw.position.set(sx * 0.98, 0.39, 1.28);
    bodyGroup.add(rw);
  }

  // 3. Sculpted Wrap-Around Fighter-Jet Teardrop Glass Cockpit + Interior Bucket Seats
  const canopyPeak = isBugatti ? 0.42 : isLaFerrari ? 0.39 : 0.41;
  const canopyBaseY = isBugatti ? 0.84 : 0.78;
  const canopyMesh = new THREE.Mesh(
    createTeardropCanopy(-1.26, 0.92, canopyBaseY, canopyPeak, isBugatti ? 0.78 : 0.74),
    glassMat
  );
  canopyMesh.castShadow = true;
  bodyGroup.add(canopyMesh);

  // Sleek painted/carbon roof cap hugging the teardrop canopy smoothly
  const roofCurveGeo = new THREE.SphereGeometry(0.62, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.28);
  roofCurveGeo.scale(isBugatti ? 0.88 : 0.82, 0.24, 1.24);
  const roofCap = new THREE.Mesh(roofCurveGeo, isLaFerrari ? twoToneMat : paintMat);
  roofCap.position.set(0, canopyBaseY + canopyPeak - 0.145, -0.06);
  roofCap.castShadow = true;
  bodyGroup.add(roofCap);

  // Visible sculpted interior racing bucket seats + steering wheel top inside tinted glass
  const seatGeo = new THREE.BoxGeometry(0.32, 0.38, 0.14);
  for (const sx of [-0.28, 0.28]) {
    const seat = new THREE.Mesh(seatGeo, matteBlackMat);
    seat.position.set(sx, 0.92, 0.12);
    seat.rotation.x = -0.22;
    bodyGroup.add(seat);
  }
  const dashBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.28), carbonMat);
  dashBar.position.set(0, 0.87, -0.58);
  bodyGroup.add(dashBar);

  // 4. Sculpted Flying Buttresses (Ferrari) / Iconic C-Line Signature Arc & Dorsal Spine (Bugatti)
  if (isBugatti) {
    // Iconic Bugatti gleaming horseshoe C-line side arcs framing the giant side intakes
    for (const sx of [-1, 1]) {
      const cCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.66, canopyBaseY + canopyPeak - 0.05, -0.45),
        new THREE.Vector3(sx * 0.86, 1.07, 0.22),
        new THREE.Vector3(sx * 1.0, 0.8, 0.64),
        new THREE.Vector3(sx * 1.03, 0.44, 0.42),
        new THREE.Vector3(sx * 0.98, 0.26, -0.18),
        new THREE.Vector3(sx * 0.94, 0.24, -0.78),
      ]);
      const cTube = new THREE.Mesh(new THREE.TubeGeometry(cCurve, 28, 0.036, 10, false), chromeMat);
      bodyGroup.add(cTube);

      // Deep dark radiator side air scoop inside the C-line arc
      const intakePanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.86), matteBlackMat);
      intakePanel.position.set(sx * 0.93, 0.56, 0.26);
      intakePanel.rotation.y = sx * -0.1;
      bodyGroup.add(intakePanel);

      // Two-tone Bugatti rear quarter dark contrast fairing
      const rearClad = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12), twoToneMat);
      rearClad.scale.set(0.45, 0.62, 1.75);
      rearClad.position.set(sx * 0.84, 0.66, 1.38);
      bodyGroup.add(rearClad);
    }

    // Iconic Bugatti center dorsal spine crease running from nose over roof to tail!
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.49, -2.28),
      new THREE.Vector3(0, 0.72, -1.35),
      new THREE.Vector3(0, 0.86, -0.92),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 12, 0.018, 6, false), chromeMat));

    const rearSpine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, canopyBaseY + canopyPeak + 0.01, -0.25),
      new THREE.Vector3(0, canopyBaseY + canopyPeak - 0.02, 0.32),
      new THREE.Vector3(0, 1.04, 1.05),
      new THREE.Vector3(0, 0.89, 2.08),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rearSpine, 18, 0.028, 8, false), twoToneMat));

    // Iconic Bugatti HORSESHOE Front Grille! (proud of nose cap at -2.41)
    const archGeo = new THREE.TorusGeometry(0.24, 0.032, 10, 22, Math.PI * 1.15);
    const grilleRim = new THREE.Mesh(archGeo, chromeMat);
    grilleRim.position.set(0, 0.34, -2.42);
    grilleRim.rotation.z = -0.23;
    bodyGroup.add(grilleRim);
    const grilleMesh = new THREE.Mesh(new THREE.CircleGeometry(0.23, 18), meshGrilleMat);
    grilleMesh.position.set(0, 0.32, -2.41);
    grilleMesh.rotation.y = Math.PI;
    bodyGroup.add(grilleMesh);

    // Side wing intake mouths flanking the horseshoe
    for (const sx of [-1, 1]) {
      const sideGrill = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.14), meshGrilleMat);
      sideGrill.position.set(sx * 0.54, 0.3, -2.35);
      sideGrill.rotation.y = sx * -0.25;
      bodyGroup.add(sideGrill);
    }
  } else {
    // Ferrari Twin Sculpted Flying Buttresses sweeping off roof down into muscular rear haunches!
    for (const sx of [-1, 1]) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.54, canopyBaseY + canopyPeak - 0.08, 0.25),
        new THREE.Vector3(sx * 0.62, 1.06, 0.92),
        new THREE.Vector3(sx * 0.72, 0.89, 1.66),
        new THREE.Vector3(sx * 0.78, 0.78, 2.08),
      ]);
      const buttress = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 18, 0.075, 10, false), paintMat);
      buttress.castShadow = true;
      bodyGroup.add(buttress);

      // Deep sculpted Ferrari side radiator intake ducts ahead of rear haunches
      const intakeCavity = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.88), matteBlackMat);
      intakeCavity.position.set(sx * 0.88, 0.54, 0.36);
      intakeCavity.rotation.y = sx * -0.14;
      bodyGroup.add(intakeCavity);

      // Body-colored aero intake splitter vane inside side duct
      const vane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.48), carbonMat);
      vane.position.set(sx * 0.94, 0.56, 0.44);
      vane.rotation.y = sx * -0.14;
      bodyGroup.add(vane);

      // Signature Ferrari front fender racing badge shield (yellow-gold crest!)
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.095, 0.075),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.28 })
      );
      badge.position.set(sx * 1.03, 0.62, -0.78);
      bodyGroup.add(badge);
    }

    // Subtle Ferrari Pista / SF90 racing center pinstripe over hood & roof
    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 1.15), stripeMat);
    hoodStripe.position.set(0, isLaFerrari ? 0.56 : 0.62, -1.62);
    hoodStripe.rotation.x = 0.16;
    bodyGroup.add(hoodStripe);

    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.72), stripeMat);
    roofStripe.position.set(0, canopyBaseY + canopyPeak + 0.008, -0.02);
    bodyGroup.add(roofStripe);

    // F1-style front splitter nose mouth & aero strakes (clear of sculpted nose cap)
    const frontMouth = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.15, 0.18), meshGrilleMat);
    frontMouth.position.set(0, 0.27, -2.41);
    bodyGroup.add(frontMouth);
    const nosePylon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.22), paintMat);
    nosePylon.position.set(0, 0.3, -2.44);
    bodyGroup.add(nosePylon);
    // Crisp hood S-duct extractors
    const sDuct = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.38), matteBlackMat);
    sDuct.position.set(0, 0.52, -1.68);
    sDuct.rotation.x = 0.22;
    bodyGroup.add(sDuct);
  }

  // 5. Exposed Mid-Engine Bay (Visible Red V8/V12 or Bugatti Blue W16 Cylinder Heads + Intake Runners!)
  const engineBayFloor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.04), matteBlackMat);
  engineBayFloor.position.set(0, 0.84, 1.32);
  bodyGroup.add(engineBayFloor);

  for (const sx of [-0.24, 0.24]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.82), engineValveMat);
    bank.position.set(sx, 0.89, 1.32);
    bank.rotation.z = sx > 0 ? -0.25 : 0.25;
    bodyGroup.add(bank);

    // Individual gleaming metallic intake velocity runners (6 per side for V12/W16, 4 for V8)
    const cylCount = isFerrariGT ? 4 : 6;
    const runnerGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8);
    runnerGeo.rotateZ(Math.PI / 2);
    for (let c = 0; c < cylCount; c++) {
      const rz = 0.96 + (c / (cylCount - 1)) * 0.72;
      const runner = new THREE.Mesh(runnerGeo, chromeMat);
      runner.position.set(sx * 0.52, 0.935, rz);
      bodyGroup.add(runner);
    }
  }
  // Smoked clear glass rear engine cover + louvered side heat vents
  const deckGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.02), engineDeckGlassMat);
  deckGlass.rotation.x = -Math.PI / 2 + 0.08;
  deckGlass.position.set(0, 0.99, 1.34);
  bodyGroup.add(deckGlass);

  if (isBugatti) {
    // Sleek sculpted dark louvers across the wide W16 engine flanks
    for (let i = 0; i < 4; i++) {
      for (const sx of [-0.36, 0.36]) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.08), carbonMat);
        louver.position.set(sx, 0.97 - i * 0.014, 1.08 + i * 0.18);
        louver.rotation.x = 0.12;
        bodyGroup.add(louver);
      }
    }
  }

  // 6. Sculpted Carbon Aero Kit: Front Splitter, Dive Canards, Side Skirts, F1 Wing Mirrors & Straked Diffuser
  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-1.02, 0.24);
  splitterShape.quadraticCurveTo(0, -0.34, 1.02, 0.24);
  splitterShape.lineTo(1.06, 0.52);
  splitterShape.lineTo(-1.06, 0.52);
  splitterShape.closePath();
  const splitterGeo = new THREE.ExtrudeGeometry(splitterShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  splitterGeo.rotateX(Math.PI / 2);
  const splitter = new THREE.Mesh(splitterGeo, carbonMat);
  splitter.position.set(0, 0.19, -2.3);
  splitter.castShadow = true;
  bodyGroup.add(splitter);

  for (const sx of [-1, 1]) {
    // Sculpted side skirts along ground-effect floor
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 1.96), carbonMat);
    skirt.position.set(sx * 1.0, 0.18, -0.02);
    bodyGroup.add(skirt);

    // Side aero flick winglets ahead of rear wheel arch
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.26), carbonMat);
    winglet.position.set(sx * 1.07, 0.26, 0.68);
    bodyGroup.add(winglet);

    // Front bumper dive canards (on Ferrari models)
    if (!isBugatti) {
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.3), carbonMat);
      canard.position.set(sx * 0.99, 0.33, -2.02);
      canard.rotation.x = -0.24;
      canard.rotation.z = sx * 0.28;
      bodyGroup.add(canard);
    }

    // Sleek stalked exotic wing mirrors (LaFerrari / Chiron thin carbon arms!)
    const mirrorArmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.85, 0.86, -0.68),
      new THREE.Vector3(sx * 1.02, 0.98, -0.62),
      new THREE.Vector3(sx * 1.08, 1.0, -0.58),
    ]);
    bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(mirrorArmCurve, 8, 0.022, 6, false), carbonMat));
    const mirrorCap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), paintMat);
    mirrorCap.scale.set(1.3, 0.58, 1.15);
    mirrorCap.position.set(sx * 1.11, 1.01, -0.57);
    bodyGroup.add(mirrorCap);
  }

  // Aggressive Ground-Effect Carbon Rear Diffuser with vertical aero strakes
  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 0.14), meshGrilleMat);
  rearFascia.position.set(0, 0.58, 2.33);
  bodyGroup.add(rearFascia);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 0.34), carbonMat);
  diffuser.position.set(0, 0.25, 2.27);
  bodyGroup.add(diffuser);
  for (const fx of [-0.74, -0.44, -0.18, 0.18, 0.44, 0.74]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.38), carbonMat);
    fin.position.set(fx, 0.24, 2.31);
    fin.rotation.x = 0.08;
    bodyGroup.add(fin);
  }

  // 7. Sculpted Airfoil Rear Wing (Active Chiron Airbrake / Ferrari Swan-Neck GT Wing)
  const wingY = isLaFerrari ? 1.24 : isBugatti ? 1.05 : 1.16;
  const wingW = isLaFerrari ? 2.18 : isBugatti ? 1.84 : 2.02;
  const wingBlade = new THREE.Mesh(
    createAirfoilWing(wingW, isBugatti ? 0.36 : 0.34, 0.068),
    isBugatti ? twoToneMat : carbonMat
  );
  wingBlade.position.set(0, wingY, isBugatti ? 2.08 : 2.14);
  wingBlade.rotation.x = isBugatti ? 0.14 : 0.08;
  wingBlade.castShadow = true;
  bodyGroup.add(wingBlade);

  const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(wingW - 0.04, 0.022, 0.05), caliperMat);
  wingTrim.position.set(0, wingY + 0.028, isBugatti ? 1.94 : 2.0);
  bodyGroup.add(wingTrim);

  for (const sx of [-1, 1]) {
    if (!isBugatti) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.44), paintMat);
      endplate.position.set(sx * (wingW / 2), wingY - 0.01, 2.14);
      bodyGroup.add(endplate);
    }
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.052, wingY - 0.78, 0.16), carbonMat);
    strut.position.set(sx * (isBugatti ? 0.42 : 0.52), 0.8 + (wingY - 0.78) / 2, isBugatti ? 2.02 : 2.04);
    strut.rotation.x = -0.22;
    bodyGroup.add(strut);
  }

  // 8. Signature Headlights & Unmistakable Ferrari Halo / Bugatti LED Light-Blade Taillights!
  if (isBugatti) {
    // Signature Bugatti 4-eye ultra-slim LED headlights inside dark recessed brows
    for (const sx of [-1, 1]) {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.18), matteBlackMat);
      brow.position.set(sx * 0.68, 0.5, -2.18);
      brow.rotation.y = sx * -0.24;
      bodyGroup.add(brow);
      for (const lx of [-0.14, -0.045, 0.045, 0.14]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.036, 0.08), headlightMat);
        eye.position.set(sx * 0.68 + lx * 0.9, 0.5, -2.26 + Math.abs(lx) * 0.2);
        eye.rotation.y = sx * -0.24;
        bodyGroup.add(eye);
      }
    }
    // Signature Bugatti Chiron razor-thin continuous full-width floating glowing LED tail blade!
    const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.044, 0.07), brakeLightsMat);
    tailBlade.position.set(0, 0.66, 2.39);
    bodyGroup.add(tailBlade);
  } else {
    // Signature Ferrari swept-back L-blade LED headlights wrapping up the sculpted fenders
    for (const sx of [-1, 1]) {
      const hlCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.5, 0.44, -2.24),
        new THREE.Vector3(sx * 0.72, 0.51, -2.02),
        new THREE.Vector3(sx * 0.84, 0.62, -1.7),
      ]);
      bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hlCurve, 12, 0.034, 8, false), headlightMat));

      const drlLine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.08), drlMat);
      drlLine.position.set(sx * 0.64, 0.46, -2.18);
      drlLine.rotation.y = sx * -0.32;
      bodyGroup.add(drlLine);
    }

    // Signature Ferrari glowing circular HALO taillights (quad rings on 296/488, giant twin rings on LaFerrari!)
    const ringRadius = isLaFerrari ? 0.145 : 0.105;
    const ringTube = isLaFerrari ? 0.028 : 0.024;
    const ringPositions = isLaFerrari ? [-0.66, 0.66] : [-0.74, -0.47, 0.47, 0.74];
    const ringGeo = new THREE.TorusGeometry(ringRadius, ringTube, 10, 24);
    for (const rx of ringPositions) {
      const halo = new THREE.Mesh(ringGeo, brakeLightsMat);
      halo.position.set(rx, 0.66, 2.38);
      bodyGroup.add(halo);
    }
    // Thin connecting high-mount third brake LED strip under rear deck lip
    const thirdBrake = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.05), brakeLightsMat);
    thirdBrake.position.set(0, 0.77, 2.34);
    bodyGroup.add(thirdBrake);
  }

  // Rear racing plate + F1 center rain/brake light inside carbon diffuser
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.14, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28 })
  );
  plate.position.set(0, 0.46, 2.37);
  bodyGroup.add(plate);

  const f1RainLight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.072, 0.06), brakeLightsMat);
  f1RainLight.position.set(0, 0.25, 2.43);
  bodyGroup.add(f1RainLight);

  // Sleek low-profile carbon shark-fin antenna
  const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.1, 0.26), carbonMat);
  sharkFin.position.set(0, canopyBaseY + canopyPeak - 0.01, 0.34);
  sharkFin.rotation.x = -0.35;
  bodyGroup.add(sharkFin);

  // 9. Exotic Center-Exit Quad/Twin Burnt-Titanium Exhaust Tips with Inner Heat Glow Rings
  const exhaustCoords = isBugatti ? [-0.22, -0.075, 0.075, 0.22] : isLaFerrari ? [-0.52, -0.34, 0.34, 0.52] : [-0.32, -0.11, 0.11, 0.32];
  const exhaustY = isLaFerrari ? 0.32 : 0.34;
  const exhaustGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.26, 16);
  exhaustGeo.rotateX(Math.PI / 2);
  const innerGlowGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.04, 12);
  innerGlowGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < exhaustCoords.length; i++) {
    const ex = exhaustCoords[i];
    const tip = new THREE.Mesh(exhaustGeo, i === 0 || i === 3 ? titaniumTipMat : exhaustMat);
    tip.position.set(ex, exhaustY, 2.41);
    bodyGroup.add(tip);
    const glowRing = new THREE.Mesh(innerGlowGeo, exhaustGlowMat);
    glowRing.position.set(ex, exhaustY, 2.51);
    bodyGroup.add(glowRing);
  }

  const nitroFlames: THREE.Mesh[] = [];
  const nitroInnerFlames: THREE.Mesh[] = [];
  const outerFlameGeo = new THREE.ConeGeometry(0.11, 1.75, 12);
  outerFlameGeo.rotateX(Math.PI / 2);
  outerFlameGeo.translate(0, 0, 0.86);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const innerFlameGeo = new THREE.ConeGeometry(0.056, 1.05, 10);
  innerFlameGeo.rotateX(Math.PI / 2);
  innerFlameGeo.translate(0, 0, 0.52);
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const backfireMeshes: THREE.Mesh[] = [];
  const bfGeo = new THREE.ConeGeometry(0.13, 0.54, 8);
  bfGeo.rotateX(Math.PI / 2);
  const bfMat = new THREE.MeshBasicMaterial({
    color: 0xff8a1e,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flameXs = isBugatti ? [-0.15, 0.15] : isLaFerrari ? [-0.43, 0.43] : [-0.22, 0.22];
  for (const ex of flameXs) {
    const flame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
    flame.position.set(ex, exhaustY, 2.42);
    flame.visible = false;
    bodyGroup.add(flame);
    nitroFlames.push(flame);

    const inner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
    inner.position.set(ex, exhaustY, 2.42);
    inner.visible = false;
    bodyGroup.add(inner);
    nitroInnerFlames.push(inner);

    const bf = new THREE.Mesh(bfGeo, bfMat);
    bf.position.set(ex, exhaustY, 2.64);
    bf.visible = false;
    bodyGroup.add(bf);
    backfireMeshes.push(bf);
  }

  // Real dynamic nitro bounce light illuminating the wet asphalt behind the car
  const nitroLight = new THREE.PointLight(0x38bdf8, 0, 12);
  nitroLight.position.set(0, 0.5, 3.2);
  bodyGroup.add(nitroLight);

  // 10. Four Staggered Forged Exotic Wheels (Larger wider rear rubber!)
  const wheelStyle = isBugatti ? 'bugatti_turbine' : isLaFerrari ? 'ferrari_star' : 'track_yspoke';
  const wheels: THREE.Group[] = [];
  const frontKnuckles: THREE.Group[] = [];
  const wheelCoords: Array<[number, number, number, number, boolean]> = [
    [-0.98, 0.365, -1.36, 0.3, true],
    [0.98, 0.365, -1.36, 0.3, true],
    [-1.04, 0.395, 1.28, 0.38, false],
    [1.04, 0.395, 1.28, 0.38, false],
  ];
  for (const [wx, wr, wz, ww, isFront] of wheelCoords) {
    const wheel = buildWheel(
      wr,
      ww,
      tireMat,
      rimMat,
      discMat,
      caliperMat,
      wx < 0,
      wheelStyle
    );
    wheels.push(wheel);
    if (isFront) {
      const knuckle = new THREE.Group();
      knuckle.position.set(wx, wr, wz);
      knuckle.add(wheel);
      root.add(knuckle);
      frontKnuckles.push(knuckle);
    } else {
      wheel.position.set(wx, wr, wz);
      root.add(wheel);
    }
  }

  // 11. Grounded Contact Shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.35, 6.0),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // 12. Subtle NFS Underglow Bounce beneath carbon skirts
  const underglowMat = new THREE.MeshBasicMaterial({
    map: textures.underglow,
    color: spec.underglowColor,
    transparent: true,
    opacity: timeOfDay === 'night' ? 0.68 : timeOfDay === 'sunset' ? 0.34 : 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const underglowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 5.4), underglowMat);
  underglowPlane.rotation.x = -Math.PI / 2;
  underglowPlane.position.y = 0.035;
  root.add(underglowPlane);

  // 13. Forward Asphalt Headlight Beam Pool (blazes dramatically at dusk/night!)
  const headlightBeamMat = new THREE.MeshBasicMaterial({
    map: textures.headlightBeam,
    color: 0xfff3d4,
    transparent: true,
    opacity: timeOfDay === 'night' ? 0.72 : timeOfDay === 'sunset' ? 0.3 : 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 18.0), headlightBeamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.04, -10.8);
  root.add(beamPlane);

  // 14. Dynamic Crimson Brake/Taillight Tarmac Reflection Streak behind car
  const brakePoolMat = new THREE.MeshBasicMaterial({
    map: textures.underglow,
    color: 0xff1e27,
    transparent: true,
    opacity: timeOfDay === 'night' ? 0.55 : timeOfDay === 'sunset' ? 0.36 : 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const brakePool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.2), brakePoolMat);
  brakePool.rotation.x = -Math.PI / 2;
  brakePool.position.set(0, 0.036, 4.1);
  root.add(brakePool);

  return {
    root,
    bodyGroup,
    frontKnuckles,
    wheels,
    brakeLightsMat,
    nitroFlames,
    nitroInnerFlames,
    nitroLight,
    backfireMeshes,
    headlightBeamMat,
    underglowMat,
    brakePoolMat,
    exhaustGlowMat,
    shadowPlane,
    setTimeOfDay: (tod: TimeOfDay) => {
      headlightBeamMat.opacity = tod === 'night' ? 0.78 : tod === 'sunset' ? 0.34 : 0.0;
      underglowMat.opacity = tod === 'night' ? 0.72 : tod === 'sunset' ? 0.38 : 0.16;
      brakePoolMat.opacity = tod === 'night' ? 0.55 : tod === 'sunset' ? 0.36 : 0.12;
    },
    setPaintColor: (hex: number) => {
      paintMat.color.setHex(hex);
    },
    dispose: () => disposeGroupResources(root),
  };
}

export const TRAFFIC_PALETTES: readonly number[] = [
  0xe4e8ed,
  0x9aa4b0,
  0x2c4b75,
  0x2f353d,
  0x2f5f47,
  0x8a3030,
  0xc97028,
  0x1d7074,
];

export function buildTrafficVehicle(
  kind: TrafficKind,
  colorHex: number,
  contactShadowTex: THREE.Texture
): TrafficCarRig {
  const root = new THREE.Group();
  const baseColorMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: kind === 'van' ? 0.18 : 0.56,
    roughness: kind === 'van' ? 0.42 : 0.24,
    clearcoat: kind === 'van' ? 0.4 : 0.9,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x101a28,
    metalness: 0.28,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    metalness: 0.18,
    roughness: 0.62,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.9,
    metalness: 0.04,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    metalness: 0.88,
    roughness: 0.22,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x454a52,
    roughness: 0.45,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x606670,
    roughness: 0.45,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff0c2,
    emissiveIntensity: 2.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2626,
    emissive: 0xcc1111,
    emissiveIntensity: 1.8,
  });

  let halfW = 0.98;
  let halfL = 2.25;
  let wheelR = 0.35;
  let wheelX = 0.91;
  let frontZ = -1.35;
  let rearZ = 1.3;

  if (kind === 'sedan') {
    const profile: Array<[number, number]> = [
      [-2.18, 0.28],
      [2.15, 0.28],
      [2.22, 0.58],
      [1.85, 0.78],
      [1.0, 0.85],
      [0.45, 1.34],
      [-0.82, 1.34],
      [-1.42, 0.9],
      [-2.12, 0.86],
    ];
    const body = new THREE.Mesh(createExtrudedBody(profile, 1.76, 0.07, 0.07), baseColorMat);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.38, 1.88), glassMat);
    glass.position.set(0, 1.11, 0.14);
    root.add(glass);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.4, 0.12), trimMat);
    pillar.position.set(0, 1.11, 0.1);
    root.add(pillar);
  } else if (kind === 'coupe') {
    halfL = 2.15;
    wheelR = 0.34;
    const profile: Array<[number, number]> = [
      [-2.08, 0.24],
      [2.05, 0.22],
      [2.14, 0.48],
      [1.2, 0.76],
      [0.42, 1.18],
      [-0.65, 1.2],
      [-1.5, 0.8],
      [-2.05, 0.74],
    ];
    const body = new THREE.Mesh(createExtrudedBody(profile, 1.8, 0.08, 0.08), baseColorMat);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.32, 1.56), glassMat);
    glass.position.set(0, 1.0, 0.1);
    root.add(glass);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.07, 0.22), trimMat);
    lip.position.set(0, 0.82, 1.98);
    root.add(lip);
  } else if (kind === 'suv') {
    halfW = 1.06;
    halfL = 2.4;
    wheelR = 0.41;
    wheelX = 0.99;
    frontZ = -1.48;
    rearZ = 1.44;
    const profile: Array<[number, number]> = [
      [-2.32, 0.38],
      [2.28, 0.38],
      [2.34, 0.78],
      [1.92, 1.02],
      [1.06, 1.08],
      [0.54, 1.72],
      [-2.06, 1.72],
      [-2.32, 1.1],
    ];
    const body = new THREE.Mesh(createExtrudedBody(profile, 1.92, 0.07, 0.07), baseColorMat);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.48, 2.75), glassMat);
    glass.position.set(0, 1.38, 0.42);
    root.add(glass);

    for (const sx of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.1), rimMat);
      rail.position.set(sx, 1.82, 0.65);
      root.add(rail);
    }
  } else {
    halfW = 1.12;
    halfL = 2.85;
    wheelR = 0.42;
    wheelX = 1.02;
    frontZ = -1.78;
    rearZ = 1.75;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.88, 1.5), baseColorMat);
    cab.position.set(0, 1.32, -1.96);
    cab.castShadow = true;
    cab.receiveShadow = true;
    root.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 0.14), glassMat);
    windshield.position.set(0, 1.66, -2.7);
    root.add(windshield);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.38, 4.1), baseColorMat);
    cargo.position.set(0, 1.62, 0.8);
    cargo.castShadow = true;
    cargo.receiveShadow = true;
    root.add(cargo);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 5.4), trimMat);
    chassis.position.set(0, 0.48, 0.02);
    root.add(chassis);
  }

  const frontFaceZ = -halfL + 0.02;
  const rearFaceZ = halfL - 0.02;
  const lightY = kind === 'van' || kind === 'suv' ? 0.8 : 0.62;
  for (const sx of [-halfW + 0.3, halfW - 0.3]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), headMat);
    hl.position.set(sx, lightY, frontFaceZ);
    root.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.08), tailMat);
    tl.position.set(sx, lightY, rearFaceZ);
    root.add(tl);
  }

  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [
    [-wheelX, frontZ],
    [wheelX, frontZ],
    [-wheelX, rearZ],
    [wheelX, rearZ],
  ]) {
    const wheel = buildWheel(wheelR, 0.26, tireMat, rimMat, discMat, caliperMat, wx < 0, 'traffic');
    wheel.position.set(wx, wheelR, wz);
    root.add(wheel);
    wheels.push(wheel);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2.85, halfL * 2.45),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Subtle crimson taillight wet-asphalt reflection streak behind every traffic car
  const tailStreak = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 2.4, 3.6),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      color: 0xff2222,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tailStreak.rotation.x = -Math.PI / 2;
  tailStreak.position.set(0, 0.032, halfL + 1.5);
  root.add(tailStreak);

  // Side mirrors on traffic vehicles for crisp realism
  const mGeo = new THREE.BoxGeometry(0.18, 0.09, 0.14);
  for (const sx of [-1, 1]) {
    const mirror = new THREE.Mesh(mGeo, trimMat);
    mirror.position.set(sx * (halfW + 0.05), kind === 'van' || kind === 'suv' ? 1.15 : 0.88, -0.5);
    root.add(mirror);
  }

  return {
    root,
    wheels,
    halfW,
    halfL,
    kind,
    baseColorMat,
    dispose: () => disposeGroupResources(root),
  };
}
