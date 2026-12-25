import * as THREE from 'three';

export interface ProceduralTexturePack {
  roadOneWay: THREE.CanvasTexture;
  roadTwoWay: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  grassAlbedo: THREE.CanvasTexture;
  barkAlbedo: THREE.CanvasTexture;
  foliageAlbedo: THREE.CanvasTexture;
  guardrailMetal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  headlightBeam: THREE.CanvasTexture;
  underglowTex: THREE.CanvasTexture;
  carbonFiber: THREE.CanvasTexture;
  coinFace: THREE.CanvasTexture;
  highwaySignA: THREE.CanvasTexture;
  highwaySignB: THREE.CanvasTexture;
  rockAlbedo: THREE.CanvasTexture;
  desertGroundAlbedo: THREE.CanvasTexture;
  snowGroundAlbedo: THREE.CanvasTexture;
  cityGroundAlbedo: THREE.CanvasTexture;
  cityWindowAlbedo: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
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

function buildRoadTexture(twoWay: boolean, maxAniso: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = createCanvas(W, H);
  const rand = mulberry32(twoWay ? 2029 : 1013);

  // Rich deep obsidian tarmac base (NFS high-contrast weathered asphalt)
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, W, H);

  // Subtle paved gravel shoulder verge transitioning smoothly to grass
  const shoulderPx = 46;
  ctx.fillStyle = '#31363f';
  ctx.fillRect(0, 0, shoulderPx, H);
  ctx.fillRect(W - shoulderPx, 0, shoulderPx, H);
  ctx.fillStyle = '#47433c';
  ctx.fillRect(0, 0, 12, H);
  ctx.fillRect(W - 12, 0, 12, H);

  // Realistic dark rubber tire wear tracks + slight oil sheen center lane gradient
  const playableW = W - shoulderPx * 2;
  const laneW = playableW / 4;
  for (let i = 0; i < 4; i++) {
    const laneCenter = shoulderPx + laneW * (i + 0.5);
    const g1 = ctx.createLinearGradient(laneCenter - laneW * 0.48, 0, laneCenter + laneW * 0.48, 0);
    g1.addColorStop(0, 'rgba(10, 12, 16, 0)');
    g1.addColorStop(0.22, 'rgba(7, 9, 13, 0.56)');
    g1.addColorStop(0.38, 'rgba(26, 30, 38, 0.08)');
    g1.addColorStop(0.5, 'rgba(12, 14, 19, 0.34)'); // subtle oil-track patina
    g1.addColorStop(0.62, 'rgba(26, 30, 38, 0.08)');
    g1.addColorStop(0.78, 'rgba(7, 9, 13, 0.56)');
    g1.addColorStop(1, 'rgba(10, 12, 16, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(laneCenter - laneW * 0.48, 0, laneW * 0.96, H);
  }

  // Subtle asphalt patching & longitudinal paving joint seams
  for (let i = 1; i < 4; i++) {
    const seamX = shoulderPx + laneW * i;
    ctx.strokeStyle = 'rgba(6, 8, 12, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(seamX, 0);
    ctx.lineTo(seamX, H);
    ctx.stroke();
  }

  // Organic weathered tar crack sealing lines
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.62)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    let sx = shoulderPx + 60 + rand() * (playableW - 120);
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    for (let y = 0; y <= H; y += 48) {
      sx += (rand() - 0.5) * 18;
      ctx.lineTo(sx, y);
    }
    ctx.stroke();
  }

  // High-density realistic asphalt mineral aggregate sparkle (multi-tone granite chips)
  for (let i = 0; i < 12000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const p = rand();
    const s = p < 0.7 ? 1 : p < 0.93 ? 2 : 3;
    if (p > 0.62) {
      const b = 155 + Math.floor(rand() * 75);
      ctx.fillStyle = `rgba(${b}, ${b + 5}, ${b + 12}, ${0.05 + rand() * 0.09})`;
    } else {
      ctx.fillStyle = `rgba(4, 6, 10, ${0.14 + rand() * 0.18})`;
    }
    ctx.fillRect(x, y, s, s);
  }

  // Milled highway shoulder rumble strips inside edge lines
  ctx.fillStyle = 'rgba(8, 10, 14, 0.58)';
  for (let y = 0; y < H; y += 16) {
    ctx.fillRect(shoulderPx + 24, y, 16, 6);
    ctx.fillRect(W - shoulderPx - 40, y, 16, 6);
  }

  // Crisp red & white motorsport shoulder curbs with slight weathering
  const stripeH = 64;
  for (let y = 0; y < H; y += stripeH) {
    const isRed = Math.floor(y / stripeH) % 2 === 0;
    ctx.fillStyle = isRed ? '#bf2828' : '#e4e9ee';
    ctx.fillRect(shoulderPx - 14, y, 14, stripeH);
    ctx.fillRect(W - shoulderPx, y, 14, stripeH);
  }

  // Slightly weathered solid outer edge lines
  ctx.fillStyle = '#e7edf2';
  ctx.fillRect(shoulderPx + 6, 0, 11, H);
  ctx.fillRect(W - shoulderPx - 17, 0, 11, H);

  // Lane markings + crisp painted reflective cat-eye dots
  for (let i = 1; i < 4; i++) {
    const x = shoulderPx + laneW * i;
    if (twoWay && i === 2) {
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(x - 14, 0, 9, H);
      ctx.fillRect(x + 5, 0, 9, H);
      for (let y = 64; y < H; y += 128) {
        ctx.fillStyle = '#ffe58f';
        ctx.fillRect(x - 4, y, 8, 14);
      }
    } else {
      ctx.fillStyle = '#e6eaf0';
      const dashLen = 122;
      const gapLen = 134;
      for (let y = 0; y < H; y += dashLen + gapLen) {
        ctx.fillRect(x - 5, y, 10, dashLen);
        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(x - 4, y + dashLen + gapLen * 0.45, 8, 10);
        ctx.fillStyle = '#e6eaf0';
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildRoadRoughness(maxAniso: number): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const [canvas, ctx] = createCanvas(W, H);
  const rand = mulberry32(3049);

  // Damp motorsport asphalt mix: matte aggregate + sleek specular reflection bands
  ctx.fillStyle = 'rgb(165, 165, 165)';
  ctx.fillRect(0, 0, W, H);

  const shoulderPx = 21;
  const laneW = (W - shoulderPx * 2) / 4;
  for (let i = 0; i < 4; i++) {
    const cx = shoulderPx + laneW * (i + 0.5);
    const g = ctx.createLinearGradient(cx - laneW * 0.45, 0, cx + laneW * 0.45, 0);
    g.addColorStop(0, 'rgba(165,165,165,0)');
    g.addColorStop(0.24, 'rgba(58,58,58,0.82)'); // polished glossy tire track reflects sunset sky!
    g.addColorStop(0.5, 'rgba(145,145,145,0.2)');
    g.addColorStop(0.76, 'rgba(58,58,58,0.82)');
    g.addColorStop(1, 'rgba(165,165,165,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - laneW * 0.48, 0, laneW * 0.96, H);
  }

  // Subtle damp reflection puddles
  for (let i = 0; i < 18; i++) {
    const px = shoulderPx + rand() * (W - shoulderPx * 2);
    const py = rand() * H;
    const rx = 18 + rand() * 36;
    const ry = 35 + rand() * 90;
    const pg = ctx.createRadialGradient(px, py, 2, px, py, ry);
    pg.addColorStop(0, 'rgba(28,28,28,0.75)');
    pg.addColorStop(1, 'rgba(165,165,165,0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(rx / ry, 1);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, ry, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 9000; i++) {
    const v = 90 + Math.floor(rand() * 120);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * W, rand() * H, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildRoadBump(maxAniso: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(5519);

  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, S, S);

  // Subtle longitudinal tire track depressions & lane seams
  const shoulderPx = 23;
  const laneW = (S - shoulderPx * 2) / 4;
  for (let i = 1; i < 4; i++) {
    ctx.fillStyle = 'rgb(88,88,88)';
    ctx.fillRect(shoulderPx + laneW * i - 2, 0, 4, S);
  }
  // Milled rumble strip grooves along shoulders
  ctx.fillStyle = 'rgb(70,70,70)';
  for (let y = 0; y < S; y += 8) {
    ctx.fillRect(shoulderPx + 12, y, 8, 3);
    ctx.fillRect(S - shoulderPx - 20, y, 8, 3);
  }

  // Crisp mineral aggregate grain for realistic grazing headlight & sunset glint
  for (let i = 0; i < 6000; i++) {
    const v = 72 + Math.floor(rand() * 116);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildBarkTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(7731);

  ctx.fillStyle = '#3f2b1c';
  ctx.fillRect(0, 0, S, S);

  // Vertical rough bark furrows
  for (let i = 0; i < 180; i++) {
    const x = rand() * S;
    const w = 2 + rand() * 7;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(26, 17, 10, 0.52)' : 'rgba(98, 70, 46, 0.34)';
    ctx.fillRect(x, 0, w, S);
  }
  for (let i = 0; i < 420; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(116, 86, 56, 0.25)' : 'rgba(20, 12, 6, 0.35)';
    ctx.fillRect(x, y, 3 + rand() * 8, 8 + rand() * 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildFoliageTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(8823);

  ctx.fillStyle = '#9aa88f';
  ctx.fillRect(0, 0, S, S);

  // Rich dappled needle/leaf light-and-shadow clusters (multiplied cleanly by instanceColor!)
  for (let i = 0; i < 1800; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 2 + rand() * 7;
    const bright = rand();
    if (bright > 0.62) {
      ctx.fillStyle = `rgba(240, 250, 225, ${0.22 + rand() * 0.28})`;
    } else if (bright > 0.3) {
      ctx.fillStyle = `rgba(125, 148, 110, ${0.25 + rand() * 0.25})`;
    } else {
      ctx.fillStyle = `rgba(38, 52, 32, ${0.28 + rand() * 0.3})`;
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCarbonFiberTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 64;
  const [canvas, ctx] = createCanvas(S, S);
  ctx.fillStyle = '#0e1116';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 8) {
    for (let x = 0; x < S; x += 8) {
      const diag = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = diag ? '#1e242f' : '#12161d';
      ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = diag ? '#151a22' : '#252c38';
      ctx.fillRect(x + 2, y + 4, 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildHeadlightBeamTexture(): THREE.CanvasTexture {
  const W = 256;
  const H = 256;
  const [canvas, ctx] = createCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * 0.92, 6, W / 2, H * 0.45, H * 0.56);
  g.addColorStop(0, 'rgba(255, 246, 214, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 232, 185, 0.34)');
  g.addColorStop(0.7, 'rgba(220, 232, 255, 0.08)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.25, H);
  ctx.lineTo(W * 0.0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W * 0.75, H);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildUnderglowTexture(): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  ctx.clearRect(0, 0, S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.5);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.42, 'rgba(255, 255, 255, 0.45)');
  g.addColorStop(0.75, 'rgba(255, 255, 255, 0.12)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(4421);

  ctx.fillStyle = '#2d5022';
  ctx.fillRect(0, 0, S, S);

  // Soft mossy alpine meadow patches + warm golden dry grass patches
  for (let i = 0; i < 320; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 16 + rand() * 54;
    const pick = rand();
    ctx.fillStyle =
      pick < 0.35
        ? 'rgba(62, 104, 38, 0.34)'
        : pick < 0.68
          ? 'rgba(28, 56, 22, 0.36)'
          : 'rgba(104, 118, 46, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense fine meadow grass blades
  for (let i = 0; i < 4000; i++) {
    const x = rand() * S;
    const y = rand() * S;
    ctx.fillStyle = rand() > 0.48 ? 'rgba(98, 142, 56, 0.28)' : 'rgba(20, 42, 16, 0.28)';
    ctx.fillRect(x, y, 2, 6);
  }

  // Occasional subtle alpine wildflower specks
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(250, 232, 160, 0.42)' : 'rgba(235, 240, 248, 0.36)';
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildGuardrailTexture(maxAniso: number): THREE.CanvasTexture {
  const W = 256;
  const H = 64;
  const [canvas, ctx] = createCanvas(W, H);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#c2c8d2');
  grad.addColorStop(0.22, '#f4f7fb');
  grad.addColorStop(0.38, '#666e7a');
  grad.addColorStop(0.55, '#c4ccd6');
  grad.addColorStop(0.76, '#eef2f6');
  grad.addColorStop(1, '#58606c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#3e444e';
  for (let x = 24; x < W; x += 64) {
    ctx.beginPath();
    ctx.arc(x, H * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(16, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildContactShadow(): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  ctx.clearRect(0, 0, S, S);
  const grad = ctx.createRadialGradient(S / 2, S / 2, S * 0.14, S / 2, S / 2, S * 0.5);
  grad.addColorStop(0, 'rgba(4, 6, 10, 0.94)');
  grad.addColorStop(0.45, 'rgba(4, 6, 10, 0.64)');
  grad.addColorStop(0.78, 'rgba(4, 6, 10, 0.22)');
  grad.addColorStop(1, 'rgba(4, 6, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCoinFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;

  const bg = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, S * 0.5);
  bg.addColorStop(0, '#fff7c4');
  bg.addColorStop(0.4, '#fbbf24');
  bg.addColorStop(0.85, '#b45309');
  bg.addColorStop(1, '#78350f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.37, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 58);
  ctx.lineTo(cx + 50, cy + 36);
  ctx.lineTo(cx + 22, cy + 36);
  ctx.lineTo(cx, cy - 8);
  ctx.lineTo(cx - 22, cy + 36);
  ctx.lineTo(cx - 50, cy + 36);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildHighwaySign(title: string, subtitle: string, distance: string, maxAniso: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const [canvas, ctx] = createCanvas(W, H);

  ctx.fillStyle = '#094b34';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#f2f5f2';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(W - 260, 44, 4, H - 88);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 72px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 64, H * 0.41);

  ctx.fillStyle = '#d3e9de';
  ctx.font = '600 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(subtitle, 66, H * 0.72);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 84px "Chakra Petch", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(distance, W - 135, H * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildRockTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(9917);
  ctx.fillStyle = '#585d64';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 400; i++) {
    const v = 60 + Math.floor(rand() * 68);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.35)`;
    ctx.fillRect(rand() * S, rand() * S, 8 + rand() * 26, 6 + rand() * 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildDesertGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(6113);

  ctx.fillStyle = '#b45a30';
  ctx.fillRect(0, 0, S, S);

  // Wind-swept terracotta canyon sand dune ripples
  for (let y = 0; y < S; y += 12) {
    const wave = Math.sin(y * 0.09) * 18;
    const g = ctx.createLinearGradient(0, y, 0, y + 12);
    g.addColorStop(0, 'rgba(232, 138, 76, 0.22)');
    g.addColorStop(0.5, 'rgba(130, 56, 26, 0.22)');
    g.addColorStop(1, 'rgba(232, 138, 76, 0.06)');
    ctx.fillStyle = g;
    ctx.fillRect(wave % S, y, S, 10);
  }
  // Fine red dust pebbles & ochre patches
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(218, 128, 68, 0.22)' : 'rgba(104, 42, 20, 0.26)';
    ctx.beginPath();
    ctx.arc(rand() * S, rand() * S, 12 + rand() * 38, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(248, 198, 146, 0.2)' : 'rgba(72, 28, 14, 0.24)';
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildSnowGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = createCanvas(S, S);
  const rand = mulberry32(4177);

  ctx.fillStyle = '#dcebf7';
  ctx.fillRect(0, 0, S, S);

  // Soft icy blue snow drifts & sparkling highlights
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.48 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(155, 196, 228, 0.28)';
    ctx.beginPath();
    ctx.ellipse(rand() * S, rand() * S, 24 + rand() * 58, 12 + rand() * 26, rand() * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2500; i++) {
    ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(128, 178, 218, 0.25)';
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCityGroundTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 256;
  const [canvas, ctx] = createCanvas(S, S);
  ctx.fillStyle = '#0e1320';
  ctx.fillRect(0, 0, S, S);
  // Subtle damp wet concrete plaza tile grid with faint cyan reflections
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < S; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCityWindowTexture(maxAniso: number): THREE.CanvasTexture {
  const W = 256;
  const H = 512;
  const [canvas, ctx] = createCanvas(W, H);
  const rand = mulberry32(9021);

  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, W, H);

  const cols = 8;
  const rows = 24;
  const cw = W / cols;
  const rh = H / rows;
  const palette = ['#22d3ee', '#38bdf8', '#f472b6', '#fbbf24', '#e0f2fe', '#c084fc'];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rand();
      if (lit > 0.34) {
        const col = palette[Math.floor(rand() * palette.length)];
        ctx.fillStyle = col;
        ctx.globalAlpha = lit > 0.8 ? 0.92 : 0.35 + rand() * 0.4;
        ctx.fillRect(c * cw + 5, r * rh + 4, cw - 10, rh - 8);
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0e162a';
        ctx.fillRect(c * cw + 5, r * rh + 4, cw - 10, rh - 8);
      }
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const roadOneWay = buildRoadTexture(false, maxAniso);
  const roadTwoWay = buildRoadTexture(true, maxAniso);
  const roadRoughness = buildRoadRoughness(maxAniso);
  const roadBump = buildRoadBump(maxAniso);
  const grassAlbedo = buildGrassTexture(maxAniso);
  const barkAlbedo = buildBarkTexture(maxAniso);
  const foliageAlbedo = buildFoliageTexture(maxAniso);
  const guardrailMetal = buildGuardrailTexture(maxAniso);
  const contactShadow = buildContactShadow();
  const headlightBeam = buildHeadlightBeamTexture();
  const underglowTex = buildUnderglowTexture();
  const carbonFiber = buildCarbonFiberTexture(maxAniso);
  const coinFace = buildCoinFaceTexture(maxAniso);
  const highwaySignA = buildHighwaySign('SUNSET PASS', 'E45 · COASTAL EXPRESS', '8 km', maxAniso);
  const highwaySignB = buildHighwaySign('SUMMIT RIDGE', 'TUNNEL WEST · EXIT 9', '22 km', maxAniso);
  const rockAlbedo = buildRockTexture(maxAniso);
  const desertGroundAlbedo = buildDesertGroundTexture(maxAniso);
  const snowGroundAlbedo = buildSnowGroundTexture(maxAniso);
  const cityGroundAlbedo = buildCityGroundTexture(maxAniso);
  const cityWindowAlbedo = buildCityWindowTexture(maxAniso);

  return {
    roadOneWay,
    roadTwoWay,
    roadRoughness,
    roadBump,
    grassAlbedo,
    barkAlbedo,
    foliageAlbedo,
    guardrailMetal,
    contactShadow,
    headlightBeam,
    underglowTex,
    carbonFiber,
    coinFace,
    highwaySignA,
    highwaySignB,
    rockAlbedo,
    desertGroundAlbedo,
    snowGroundAlbedo,
    cityGroundAlbedo,
    cityWindowAlbedo,
    dispose: () => {
      roadOneWay.dispose();
      roadTwoWay.dispose();
      roadRoughness.dispose();
      roadBump.dispose();
      grassAlbedo.dispose();
      barkAlbedo.dispose();
      foliageAlbedo.dispose();
      guardrailMetal.dispose();
      contactShadow.dispose();
      headlightBeam.dispose();
      underglowTex.dispose();
      carbonFiber.dispose();
      coinFace.dispose();
      highwaySignA.dispose();
      highwaySignB.dispose();
      rockAlbedo.dispose();
      desertGroundAlbedo.dispose();
      snowGroundAlbedo.dispose();
      cityGroundAlbedo.dispose();
      cityWindowAlbedo.dispose();
    },
  };
}
