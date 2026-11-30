import * as THREE from 'three';

export interface ArenaBoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isLowCover?: boolean;
}

export interface ArenaRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  // Linear height ramp along Z or X
  axis: 'z' | 'x';
  startCoord: number; // height = startY
  endCoord: number; // height = endY
  startY: number;
  endY: number;
}

export interface JumpPadSpec {
  x: number;
  z: number;
  radius: number;
  boostY: number;
}

export interface ArenaData {
  group: THREE.Group;
  colliders: ArenaBoxCollider[];
  ramps: ArenaRamp[];
  jumpPads: JumpPadSpec[];
  blueSpawns: THREE.Vector3[];
  redSpawns: THREE.Vector3[];
  waypoints: THREE.Vector3[];
  arenaHalfSize: number;
  glowMaterial: THREE.MeshStandardMaterial;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

const ARENA_HALF = 31.5;

function createCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich slate-indigo tactical sport court base (zero washed-out white)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);

  // Subtle alternating slate-blue tile checkerboard
  const cells = 16;
  const cellSize = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = '#26354d';
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  }

  // Center tactical turf runway stripe (N-S)
  ctx.fillStyle = 'rgba(20, 184, 166, 0.11)';
  ctx.fillRect(size * 0.42, 0, size * 0.16, size);

  // Team endzone tints (top = Red -Z, bottom = Blue +Z)
  ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
  ctx.fillRect(0, 0, size, size * 0.16);
  ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.fillRect(0, size * 0.84, size, size * 0.16);

  // Vibrant team lane stripes + subtle outer court border
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, size * 0.155, size, 7);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(0, size * 0.84, size, 7);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  // Center dividing line & glowing cyan center circle
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.17, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp subtle grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= cells; i++) {
    const p = i * cellSize;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Stylized paintball splatters along flank lanes
  const splatters: Array<[number, number, number, string]> = [
    [size * 0.22, size * 0.34, 20, 'rgba(244, 63, 94, 0.28)'],
    [size * 0.78, size * 0.66, 22, 'rgba(56, 189, 248, 0.28)'],
    [size * 0.26, size * 0.72, 16, 'rgba(250, 204, 21, 0.24)'],
    [size * 0.74, size * 0.28, 18, 'rgba(168, 85, 247, 0.24)'],
  ];
  for (const [sx, sy, sr, col] of splatters) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + sr * 0.85, sy - sr * 0.45, sr * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface SurfaceTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function createCourtTextureSet(maxAnisotropy: number): SurfaceTextureSet {
  const size = 1024;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Rich slate-indigo tactical sport court base
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#c8c8c8';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#bababa';
  rCtx.fillRect(0, 0, size, size);

  // Alternating tactical tile panels + roughness variation + beveled panel bump
  const cells = 16;
  const cellSize = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const px = x * cellSize;
      const py = y * cellSize;
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = '#25344b';
        ctx.fillRect(px, py, cellSize, cellSize);
        rCtx.fillStyle = '#a4a4a4';
        rCtx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
      } else {
        rCtx.fillStyle = '#c8c8c8';
        rCtx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
      }
      // Corner calibration ticks inside tiles
      if ((x + y) % 4 === 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.fillRect(px + 6, py + 6, 8, 2);
        ctx.fillRect(px + 6, py + 6, 2, 8);
      }
      // Subtle surface bevel highlight
      bCtx.strokeStyle = '#ececec';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(px + 3, py + 3, cellSize - 6, cellSize - 6);
    }
  }

  // Deterministic micro-grain wear speckles
  for (let i = 0; i < 1800; i++) {
    const gx = ((i * 733) % 1019) + 2;
    const gy = ((i * 467) % 1013) + 2;
    const w = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.09)';
    ctx.fillRect(gx, gy, w, w);
    bCtx.fillStyle = i % 2 === 0 ? '#d8d8d8' : '#a8a8a8';
    bCtx.fillRect(gx, gy, w, w);
    rCtx.fillStyle = i % 3 === 0 ? '#969696' : '#d2d2d2';
    rCtx.fillRect(gx, gy, w, w);
  }

  // Center tactical turf runway stripe (N-S)
  ctx.fillStyle = 'rgba(20, 184, 166, 0.13)';
  ctx.fillRect(size * 0.42, 0, size * 0.16, size);

  // Team endzone tints (top = Red -Z, bottom = Blue +Z)
  ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
  ctx.fillRect(0, 0, size, size * 0.16);
  ctx.fillStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.fillRect(0, size * 0.84, size, size * 0.16);

  // Vibrant team lane stripes + outer court border
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, size * 0.155, size, 7);
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(0, size * 0.84, size, 7);

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  // Center dividing line & glowing cyan center circle
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.17, 0, Math.PI * 2);
  ctx.stroke();

  // Recessed tile grout seams (bump darker = recessed, rougher = matte grout)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#555555';
  bCtx.lineWidth = 3;
  rCtx.strokeStyle = '#e8e8e8';
  rCtx.lineWidth = 3;
  for (let i = 0; i <= cells; i++) {
    const p = i * cellSize;
    for (const c2 of [ctx, bCtx, rCtx]) {
      c2.beginPath();
      c2.moveTo(p, 0);
      c2.lineTo(p, size);
      c2.stroke();
      c2.beginPath();
      c2.moveTo(0, p);
      c2.lineTo(size, p);
      c2.stroke();
    }
  }

  // Stylized paintball splatters along flank lanes
  const splatters: Array<[number, number, number, string]> = [
    [size * 0.22, size * 0.34, 20, 'rgba(244, 63, 94, 0.28)'],
    [size * 0.78, size * 0.66, 22, 'rgba(56, 189, 248, 0.28)'],
    [size * 0.26, size * 0.72, 16, 'rgba(250, 204, 21, 0.24)'],
    [size * 0.74, size * 0.28, 18, 'rgba(168, 85, 247, 0.24)'],
  ];
  for (const [sx, sy, sr, col] of splatters) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + sr * 0.85, sy - sr * 0.45, sr * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, bumpMap, roughnessMap };
}

function createPanelTextureSet(maxAnisotropy: number): SurfaceTextureSet {
  const size = 256;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Neutral tinted base so MeshStandardMaterial.color drives exact hue cleanly
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#c4c4c4';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);

  // Subtle painted concrete/metal wear noise
  for (let i = 0; i < 720; i++) {
    const x = (i * 197) % size;
    const y = (i * 313) % size;
    const w = 2 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
    ctx.fillRect(x, y, w, w);
    bCtx.fillStyle = i % 2 === 0 ? '#d2d2d2' : '#ababab';
    bCtx.fillRect(x, y, w, w);
    rCtx.fillStyle = i % 3 === 0 ? '#969696' : '#cecece';
    rCtx.fillRect(x, y, w, w);
  }

  // Edge frame wear & recessed quadrant panel seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  bCtx.strokeStyle = '#626262';
  bCtx.lineWidth = 5;
  bCtx.strokeRect(8, 8, size - 16, size - 16);

  // Center cross seam
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#707070';
  bCtx.lineWidth = 3;
  for (const c2 of [ctx, bCtx]) {
    c2.beginPath();
    c2.moveTo(size / 2, 10);
    c2.lineTo(size / 2, size - 10);
    c2.moveTo(10, size / 2);
    c2.lineTo(size - 10, size / 2);
    c2.stroke();
  }

  // Corner bolts / rivets
  const rivets = [
    [22, 22],
    [size - 22, 22],
    [22, size - 22],
    [size - 22, size - 22],
    [size / 2 - 14, 22],
    [size / 2 + 14, 22],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
    bCtx.fillStyle = '#f5f5f5';
    bCtx.beginPath();
    bCtx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    bCtx.fill();
    rCtx.fillStyle = '#757575';
    rCtx.beginPath();
    rCtx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    rCtx.fill();
  }

  const configure = (tex: THREE.CanvasTexture, srgb: boolean) => {
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    map: configure(new THREE.CanvasTexture(mapCanvas), true),
    bumpMap: configure(new THREE.CanvasTexture(bumpCanvas), false),
    roughnessMap: configure(new THREE.CanvasTexture(roughCanvas), false),
  };
}

function createRampTextureSet(maxAnisotropy: number): SurfaceTextureSet {
  const size = 256;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = size;
  mapCanvas.height = size;
  const ctx = mapCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);

  // Raised tactical grip chevrons
  for (let y = -32; y < size + 32; y += 32) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 9;
    bCtx.strokeStyle = '#f2f2f2';
    bCtx.lineWidth = 9;
    rCtx.strokeStyle = '#787878';
    rCtx.lineWidth = 9;

    for (const c2 of [ctx, bCtx, rCtx]) {
      c2.beginPath();
      c2.moveTo(18, y + 20);
      c2.lineTo(size / 2, y);
      c2.lineTo(size - 18, y + 20);
      c2.stroke();
    }
  }

  // Side warning trim rails
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 14, size);
  ctx.fillRect(size - 14, 0, 14, size);

  const configure = (tex: THREE.CanvasTexture, srgb: boolean) => {
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    map: configure(new THREE.CanvasTexture(mapCanvas), true),
    bumpMap: configure(new THREE.CanvasTexture(bumpCanvas), false),
    roughnessMap: configure(new THREE.CanvasTexture(roughCanvas), false),
  };
}

function createStripeTextureSet(
  primary: string,
  secondary: string,
  maxAnisotropy: number,
): SurfaceTextureSet {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rCtx = roughCanvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#bcbcbc';
  bCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = secondary;
  bCtx.fillStyle = '#8e8e8e';
  rCtx.fillStyle = '#cfcfcf';
  for (let i = -256; i < 512; i += 64) {
    for (const c2 of [ctx, bCtx, rCtx]) {
      c2.beginPath();
      c2.moveTo(i, 0);
      c2.lineTo(i + 28, 0);
      c2.lineTo(i - 228, 256);
      c2.lineTo(i - 256, 256);
      c2.closePath();
      c2.fill();
    }
  }

  // Subtle scuff lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 248);

  const configure = (tex: THREE.CanvasTexture, srgb: boolean) => {
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  return {
    map: configure(new THREE.CanvasTexture(canvas), true),
    bumpMap: configure(new THREE.CanvasTexture(bumpCanvas), false),
    roughnessMap: configure(new THREE.CanvasTexture(roughCanvas), false),
  };
}

export function buildArena(renderer: THREE.WebGLRenderer): ArenaData {
  const group = new THREE.Group();
  const colliders: ArenaBoxCollider[] = [];
  const ramps: ArenaRamp[] = [];
  const jumpPads: JumpPadSpec[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const fanRotors: Array<{ mesh: THREE.Object3D; speed: number }> = [];
  const pulseRings: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }> = [];
  const bannerUniforms = { uBannerTime: { value: 0 } };

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTexSet = (s: SurfaceTextureSet): SurfaceTextureSet => {
    textures.push(s.map, s.bumpMap, s.roughnessMap);
    return s;
  };

  // Procedural Canvas PBR texture sets (albedo + bump + roughness)
  const courtSet = trackTexSet(createCourtTextureSet(maxAniso));
  const panelSet = trackTexSet(createPanelTextureSet(maxAniso));
  const hazardSet = trackTexSet(createStripeTextureSet('#f59e0b', '#1e293b', maxAniso));
  const rampSet = trackTexSet(createRampTextureSet(maxAniso));

  const courtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: courtSet.map,
      bumpMap: courtSet.bumpMap,
      bumpScale: 0.045,
      roughnessMap: courtSet.roughnessMap,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d8a4e,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x237340,
      roughness: 0.88,
      metalness: 0.0,
      flatShading: true,
    }),
  );

  const makePanelMat = (colorHex: number, roughness = 0.56, metalness = 0.18) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        map: panelSet.map,
        bumpMap: panelSet.bumpMap,
        bumpScale: 0.032,
        roughnessMap: panelSet.roughnessMap,
        roughness,
        metalness,
      }),
    );

  const blueBlockMat = makePanelMat(0x2563eb, 0.48, 0.16);
  const redBlockMat = makePanelMat(0xe11d48, 0.48, 0.16);
  const yellowBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hazardSet.map,
      bumpMap: hazardSet.bumpMap,
      bumpScale: 0.03,
      roughnessMap: hazardSet.roughnessMap,
      roughness: 0.48,
      metalness: 0.14,
    }),
  );
  const tealBlockMat = makePanelMat(0x0d9488, 0.46, 0.18);
  const orangeBlockMat = makePanelMat(0xf97316, 0.5, 0.14);
  const violetBlockMat = makePanelMat(0x7c3aed, 0.48, 0.16);

  // Anodized textured slate-titanium trim & wall material
  const trimMat = makePanelMat(0x273549, 0.42, 0.52);
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.42,
    }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  const rampMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rampSet.map,
      bumpMap: rampSet.bumpMap,
      bumpScale: 0.05,
      roughnessMap: rampSet.roughnessMap,
      roughness: 0.62,
      metalness: 0.18,
    }),
  );
  const towerDeckMat = makePanelMat(0x334766, 0.52, 0.3);
  const glowCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.95,
      roughness: 0.18,
    }),
  );
  const barrierEnergyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.65,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // 1. Extended Outdoor Grass Ground (offset -0.05 below court to prevent Z-fighting)
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(320, 320)),
    grassMat,
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Arena Court Floor (64 x 64)
  const courtFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(64, 64)),
    courtMat,
  );
  courtFloor.rotation.x = -Math.PI / 2;
  courtFloor.position.y = 0;
  courtFloor.receiveShadow = true;
  group.add(courtFloor);

  // Court Border Apron
  const borderFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(66, 0.06, 66)),
    darkMetalMat,
  );
  borderFrame.position.y = -0.035;
  borderFrame.receiveShadow = true;
  group.add(borderFrame);

  // Helper to add a solid rectangular cover block with anodized dark-slate cap trim
  const addCoverBlock = (
    cx: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    addTrim = true,
    baseY = 0,
  ) => {
    const blockGroup = new THREE.Group();
    blockGroup.position.set(cx, baseY, cz);

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    blockGroup.add(body);

    if (addTrim) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.14, 0.16, d + 0.14)),
        trimMat,
      );
      cap.position.y = h - 0.06;
      cap.castShadow = true;
      cap.receiveShadow = true;
      blockGroup.add(cap);

      const basePlinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.1, 0.14, d + 0.1)),
        darkMetalMat,
      );
      basePlinth.position.y = 0.07;
      basePlinth.receiveShadow = true;
      blockGroup.add(basePlinth);

      if (w >= 2.2 && d >= 1.6 && h >= 1.4) {
        const cornerPostGeo = trackGeo(new THREE.BoxGeometry(0.14, h - 0.12, 0.14));
        const cxOff = w / 2 - 0.03;
        const czOff = d / 2 - 0.03;
        for (const [sx, sz] of [
          [-cxOff, -czOff],
          [cxOff, -czOff],
          [-cxOff, czOff],
          [cxOff, czOff],
        ]) {
          const corner = new THREE.Mesh(cornerPostGeo, darkMetalMat);
          corner.position.set(sx, h / 2, sz);
          blockGroup.add(corner);
        }
      }
    }

    group.add(blockGroup);

    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: baseY,
      maxY: baseY + h,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      isLowCover: h <= 1.6,
    });
  };

  // Helper to add composite paintball barrel cluster (3-part composite)
  const addPaintBarrel = (cx: number, cz: number, mat: THREE.Material) => {
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(cx, 0, cz);

    const cyl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 1.55, 16)),
      mat,
    );
    cyl.position.y = 0.775;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    barrelGroup.add(cyl);

    const midBand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.73, 0.73, 0.24, 16)),
      goldTrimMat,
    );
    midBand.position.y = 0.78;
    barrelGroup.add(midBand);

    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.62, 0.7, 0.14, 16)),
      darkMetalMat,
    );
    lid.position.y = 1.6;
    lid.castShadow = true;
    barrelGroup.add(lid);

    group.add(barrelGroup);

    colliders.push({
      minX: cx - 0.72,
      maxX: cx + 0.72,
      minY: 0,
      maxY: 1.67,
      minZ: cz - 0.72,
      maxZ: cz + 0.72,
      isLowCover: true,
    });
  };

  // 2. Central Multi-Tier Tower (x=0, z=0) + 2 Ramps
  const towerW = 8.4;
  const towerH = 2.6;
  const towerD = 8.4;
  // Base Deck
  const towerDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(towerW, towerH, towerD)),
    towerDeckMat,
  );
  towerDeck.position.set(0, towerH / 2, 0);
  towerDeck.castShadow = true;
  towerDeck.receiveShadow = true;
  group.add(towerDeck);

  // Glowing perimeter ring around deck edge
  const deckRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(towerW + 0.24, 0.22, towerD + 0.24)),
    glowCyanMat,
  );
  deckRim.position.set(0, towerH - 0.14, 0);
  group.add(deckRim);

  // Center deck inlay octagon marker
  const centerPad = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.1, 2.2, 0.04, 8)),
    trimMat,
  );
  centerPad.position.set(0, towerH + 0.02, 0);
  centerPad.receiveShadow = true;
  group.add(centerPad);

  colliders.push({
    minX: -towerW / 2,
    maxX: towerW / 2,
    minY: 0,
    maxY: towerH,
    minZ: -towerD / 2,
    maxZ: towerD / 2,
  });

  // 4 Corner Pillars & Upper Canopy Roof on Tower
  const pillarOffsets = [
    [-3.5, -3.5],
    [3.5, -3.5],
    [-3.5, 3.5],
    [3.5, 3.5],
  ];
  for (const [px, pz] of pillarOffsets) {
    addCoverBlock(px, pz, 0.9, 3.6, 0.9, darkMetalMat, false, towerH);
  }
  // Low chest-high cover blocks on East & West edges of tower deck
  addCoverBlock(-3.5, 0, 0.7, 1.05, 3.2, tealBlockMat, true, towerH);
  addCoverBlock(3.5, 0, 0.7, 1.05, 3.2, tealBlockMat, true, towerH);

  // Tower Canopy Roof (deep graphite with glowing cyan trim rim)
  const canopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.4, 0.45, 9.4)),
    trimMat,
  );
  canopy.position.set(0, towerH + 3.82, 0);
  canopy.castShadow = true;
  group.add(canopy);

  const canopyGlowTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.56, 0.12, 9.56)),
    glowCyanMat,
  );
  canopyGlowTrim.position.set(0, towerH + 3.65, 0);
  group.add(canopyGlowTrim);

  const spire = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.4, 2.2, 4)),
    glowCyanMat,
  );
  spire.position.set(0, towerH + 5.15, 0);
  spire.rotation.y = Math.PI / 4;
  group.add(spire);

  // Helper to build visual sloped ramp wedge
  const addRampZ = (
    cx: number,
    width: number,
    zLow: number,
    zHigh: number,
    height: number,
  ) => {
    const length = Math.abs(zHigh - zLow);
    const shape = new THREE.Shape();
    if (zHigh > zLow) {
      // Goes up as Z increases
      shape.moveTo(0, 0);
      shape.lineTo(length, 0);
      shape.lineTo(length, height);
      shape.closePath();
    } else {
      // Goes up as Z decreases
      shape.moveTo(0, 0);
      shape.lineTo(length, 0);
      shape.lineTo(0, height);
      shape.closePath();
    }

    const extrudeGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: false,
      }),
    );
    // Extrude is in X-Y plane along +Z; rotate so X becomes Z
    extrudeGeo.rotateY(-Math.PI / 2);
    const minZ = Math.min(zLow, zHigh);
    const mesh = new THREE.Mesh(extrudeGeo, rampMat);
    mesh.position.set(cx + width / 2, 0, minZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Side safety rails on ramp
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.35, length)),
        trimMat,
      );
      const slopeAngle = Math.atan2(height, length) * (zHigh > zLow ? -1 : 1);
      rail.position.set(cx + side * (width / 2 - 0.1), height / 2 + 0.18, (zLow + zHigh) / 2);
      rail.rotation.x = slopeAngle;
      group.add(rail);
    }

    ramps.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: Math.min(zLow, zHigh),
      maxZ: Math.max(zLow, zHigh),
      axis: 'z',
      startCoord: zLow,
      endCoord: zHigh,
      startY: 0,
      endY: height,
    });
  };

  // North Ramp (leads up from z=-10.2 to z=-4.2) & South Ramp (leads up from z=+10.2 to z=+4.2)
  addRampZ(0, 3.6, -10.2, -4.2, towerH);
  addRampZ(0, 3.6, 10.2, 4.2, towerH);

  // 3. Symmetrical Paintball Arena Cover Layout (rich harmonized palette)
  // Inner Ring Cover Blocks
  addCoverBlock(-10.5, 0, 2.4, 2.5, 6.2, yellowBlockMat);
  addCoverBlock(10.5, 0, 2.4, 2.5, 6.2, yellowBlockMat);
  addCoverBlock(-10.5, -10.5, 4.2, 1.55, 2.0, tealBlockMat);
  addCoverBlock(10.5, -10.5, 4.2, 1.55, 2.0, tealBlockMat);
  addCoverBlock(-10.5, 10.5, 4.2, 1.55, 2.0, tealBlockMat);
  addCoverBlock(10.5, 10.5, 4.2, 1.55, 2.0, tealBlockMat);

  // Side-Lane Platforms & Step-Up Toy Blocks
  addCoverBlock(-21.5, 0, 4.8, 1.8, 5.2, orangeBlockMat);
  addCoverBlock(21.5, 0, 4.8, 1.8, 5.2, orangeBlockMat);
  addCoverBlock(-21.5, -12, 3.4, 2.8, 3.0, violetBlockMat);
  addCoverBlock(21.5, -12, 3.4, 2.8, 3.0, violetBlockMat);
  addCoverBlock(-21.5, 12, 3.4, 2.8, 3.0, violetBlockMat);
  addCoverBlock(21.5, 12, 3.4, 2.8, 3.0, violetBlockMat);

  // Blue Team Forward Bunkers (+Z side)
  addCoverBlock(-6.8, 17.2, 4.5, 1.45, 1.8, blueBlockMat);
  addCoverBlock(6.8, 17.2, 4.5, 1.45, 1.8, blueBlockMat);
  addCoverBlock(0, 20.5, 6.0, 2.4, 2.2, blueBlockMat);
  addCoverBlock(-17.5, 22.0, 4.4, 2.2, 2.4, tealBlockMat);
  addCoverBlock(17.5, 22.0, 4.4, 2.2, 2.4, tealBlockMat);

  // Red Team Forward Bunkers (-Z side)
  addCoverBlock(-6.8, -17.2, 4.5, 1.45, 1.8, redBlockMat);
  addCoverBlock(6.8, -17.2, 4.5, 1.45, 1.8, redBlockMat);
  addCoverBlock(0, -20.5, 6.0, 2.4, 2.2, redBlockMat);
  addCoverBlock(-17.5, -22.0, 4.4, 2.2, 2.4, tealBlockMat);
  addCoverBlock(17.5, -22.0, 4.4, 2.2, 2.4, tealBlockMat);

  // Paintball Barrels scattered symmetrically for snappy peeking
  addPaintBarrel(-15.5, 5.5, orangeBlockMat);
  addPaintBarrel(-15.5, -5.5, orangeBlockMat);
  addPaintBarrel(15.5, 5.5, orangeBlockMat);
  addPaintBarrel(15.5, -5.5, orangeBlockMat);
  addPaintBarrel(-5.2, 12.8, blueBlockMat);
  addPaintBarrel(5.2, 12.8, blueBlockMat);
  addPaintBarrel(-5.2, -12.8, redBlockMat);
  addPaintBarrel(5.2, -12.8, redBlockMat);

  // 4. Framed Architectural Perimeter Walls + Energized Upper Barrier Rails
  const fenceGeo = trackGeo(new THREE.BoxGeometry(64.4, 1.55, 0.48));
  const energyStripGeo = trackGeo(new THREE.PlaneGeometry(63.2, 0.36));
  const bayFrameGeo = trackGeo(new THREE.BoxGeometry(6.8, 1.15, 0.56));
  const fenceSides: Array<[number, number, number]> = [
    [0, -32.2, 0],
    [0, 32.2, 0],
    [-32.2, 0, Math.PI / 2],
    [32.2, 0, Math.PI / 2],
  ];
  for (const [fx, fz, rotY] of fenceSides) {
    const wall = new THREE.Mesh(fenceGeo, trimMat);
    wall.position.set(fx, 0.775, fz);
    wall.rotation.y = rotY;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(64.6, 0.26, 0.56)),
      fz < 0 ? redBlockMat : fz > 0 ? blueBlockMat : tealBlockMat,
    );
    rail.position.set(fx, 1.58, fz);
    rail.rotation.y = rotY;
    group.add(rail);

    // Energized glowing barrier ribbon above wall coping
    const energyStrip = new THREE.Mesh(energyStripGeo, barrierEnergyMat);
    energyStrip.position.set(fx, 2.02, fz);
    energyStrip.rotation.y = rotY;
    group.add(energyStrip);

    // Architectural framed wall bays every 8 units
    for (let offset = -28; offset <= 28; offset += 8) {
      const bay = new THREE.Mesh(bayFrameGeo, darkMetalMat);
      if (rotY === 0) {
        bay.position.set(offset, 0.75, fz);
      } else {
        bay.position.set(fx, 0.75, offset);
        bay.rotation.y = rotY;
      }
      group.add(bay);
    }
  }

  // Fence corner & mid posts (InstancedMesh)
  const postPositions: Array<[number, number]> = [];
  for (let i = -32; i <= 32; i += 8) {
    postPositions.push([i, -32.2], [i, 32.2]);
    if (i !== -32 && i !== 32) {
      postPositions.push([-32.2, i], [32.2, i]);
    }
  }
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 2.45, 10));
  const postInst = new THREE.InstancedMesh(postGeo, darkMetalMat, postPositions.length);
  postInst.castShadow = true;
  const dummy = new THREE.Object3D();
  postPositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 1.22, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  group.add(postInst);

  // 4b. Animated Environmental Props: Rooftop Fans, Waving Banners & Glowing Jump-Pads
  const shroudGeo = trackGeo(new THREE.TorusGeometry(0.74, 0.1, 8, 18));
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 10));
  const bladeGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.04, 0.22));
  const addRooftopFan = (x: number, y: number, z: number, speed: number) => {
    const fanGroup = new THREE.Group();
    fanGroup.position.set(x, y, z);

    const shroud = new THREE.Mesh(shroudGeo, darkMetalMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.castShadow = true;
    fanGroup.add(shroud);

    const rotor = new THREE.Group();
    const hub = new THREE.Mesh(hubGeo, goldTrimMat);
    rotor.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(bladeGeo, trimMat);
      blade.rotation.y = (i / 4) * Math.PI;
      blade.rotation.x = 0.22;
      rotor.add(blade);
    }
    fanGroup.add(rotor);
    group.add(fanGroup);
    fanRotors.push({ mesh: rotor, speed });
  };

  // Central tower canopy turbine fans + flank rooftop cooling fans
  addRooftopFan(-3.4, towerH + 4.12, -3.4, 5.5);
  addRooftopFan(3.4, towerH + 4.12, -3.4, -5.5);
  addRooftopFan(-3.4, towerH + 4.12, 3.4, -5.5);
  addRooftopFan(3.4, towerH + 4.12, 3.4, 5.5);
  addRooftopFan(-21.5, 2.86, -12, 4.4);
  addRooftopFan(21.5, 2.86, -12, -4.4);
  addRooftopFan(-21.5, 2.86, 12, -4.4);
  addRooftopFan(21.5, 2.86, 12, 4.4);

  // Gently waving team cloth banners (GPU vertex-wave pinned to flagpole top)
  const makeBannerMat = (colorHex: number, phaseOffset: number) => {
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.72,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }),
    );
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBannerTime = bannerUniforms.uBannerTime;
      shader.uniforms.uPhaseOffset = { value: phaseOffset };
      shader.vertexShader =
        `uniform float uBannerTime;\nuniform float uPhaseOffset;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hangWeight = clamp(1.0 - uv.y, 0.0, 1.0);
          float ripple = sin(uBannerTime * 2.8 + uv.y * 5.2 + uPhaseOffset) * 0.22
                       + cos(uBannerTime * 1.9 + uv.x * 3.1 + uPhaseOffset) * 0.08;
          transformed.z += ripple * hangWeight * hangWeight;
          transformed.x += sin(uBannerTime * 2.1 + uv.y * 3.0 + uPhaseOffset) * 0.06 * hangWeight;`,
        );
    };
    mat.customProgramCacheKey = () => `toyblast_banner_${colorHex}`;
    return mat;
  };

  const blueBannerMat = makeBannerMat(0x2563eb, 0.0);
  const redBannerMat = makeBannerMat(0xe11d48, 1.7);
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8));
  const armGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1.7, 8));
  const clothGeo = trackGeo(new THREE.PlaneGeometry(1.45, 2.7, 8, 14));

  const addTeamBanner = (
    x: number,
    z: number,
    rotY: number,
    team: 'blue' | 'red',
  ) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;

    const pole = new THREE.Mesh(poleGeo, darkMetalMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    bGroup.add(pole);

    const crossbar = new THREE.Mesh(armGeo, goldTrimMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0.8, 5.05, 0);
    bGroup.add(crossbar);

    const cloth = new THREE.Mesh(
      clothGeo,
      team === 'blue' ? blueBannerMat : redBannerMat,
    );
    cloth.position.set(0.85, 3.65, 0);
    cloth.castShadow = true;
    bGroup.add(cloth);

    group.add(bGroup);
  };

  addTeamBanner(-16, 31.8, Math.PI, 'blue');
  addTeamBanner(16, 31.8, Math.PI, 'blue');
  addTeamBanner(-16, -31.8, 0, 'red');
  addTeamBanner(16, -31.8, 0, 'red');
  addTeamBanner(-31.8, 16, Math.PI / 2, 'blue');
  addTeamBanner(31.8, 16, -Math.PI / 2, 'blue');
  addTeamBanner(-31.8, -16, Math.PI / 2, 'red');
  addTeamBanner(31.8, -16, -Math.PI / 2, 'red');

  // Glowing tactical Jump-Pads on flank corridors (boosts vertical launch cleanly)
  const padBaseGeo = trackGeo(new THREE.CylinderGeometry(1.38, 1.52, 0.22, 8));
  const padCoreGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.02, 0.25, 16));
  const padPulseGeo = trackGeo(new THREE.TorusGeometry(0.92, 0.055, 8, 24));
  const padCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.15,
      roughness: 0.15,
    }),
  );
  const padPulseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.72,
    }),
  );

  const jumpPadCoords: Array<[number, number]> = [
    [-16.2, 0],
    [16.2, 0],
    [-26.8, 0],
    [26.8, 0],
  ];
  jumpPadCoords.forEach(([jx, jz], idx) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(jx, 0, jz);

    const base = new THREE.Mesh(padBaseGeo, darkMetalMat);
    base.position.y = 0.11;
    base.receiveShadow = true;
    padGroup.add(base);

    const core = new THREE.Mesh(padCoreGeo, padCoreMat);
    core.position.y = 0.13;
    padGroup.add(core);

    const ringA = new THREE.Mesh(padPulseGeo, padPulseMat);
    ringA.rotation.x = Math.PI / 2;
    ringA.position.y = 0.32;
    padGroup.add(ringA);

    const ringB = new THREE.Mesh(padPulseGeo, padPulseMat);
    ringB.rotation.x = Math.PI / 2;
    ringB.position.y = 0.62;
    ringB.scale.setScalar(0.75);
    padGroup.add(ringB);

    group.add(padGroup);
    pulseRings.push({ mesh: ringA, baseY: 0.28, phase: idx * 0.9 });
    pulseRings.push({ mesh: ringB, baseY: 0.28, phase: idx * 0.9 + Math.PI });
    jumpPads.push({ x: jx, z: jz, radius: 1.38, boostY: 13.0 });
  });

  // 5. Outdoor Natural Environment Beyond Perimeter (Instanced Stylized Toy Trees & Hills)
  const treeCount = 64;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 2.8, 7));
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }),
  );
  const crownGeo = trackGeo(new THREE.ConeGeometry(2.6, 5.4, 7));
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      flatShading: true,
    }),
  );

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunks.castShadow = false;
  crowns.castShadow = false;

  const treePalette = [
    new THREE.Color(0x16a34a),
    new THREE.Color(0x10b981),
    new THREE.Color(0x059669),
    new THREE.Color(0x14b8a6),
  ];

  // Deterministic pseudo-random ring outside arena (radius 40..95)
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 42 + ((i * 19) % 48);
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    const s = 0.85 + ((i * 7) % 10) * 0.045;

    dummy.position.set(tx, 1.4 * s - 0.05, tz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.6 * s - 0.05, tz);
    dummy.rotation.set(0, angle + 0.5, 0);
    dummy.scale.set(s, s * 1.05, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, treePalette[i % treePalette.length]);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  group.add(trunks);
  group.add(crowns);

  // Rolling low-poly perimeter hills outside the trees
  const hillGeo = trackGeo(new THREE.SphereGeometry(18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2));
  const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 98 + (i % 2) * 14;
    dummy.position.set(Math.cos(a) * r, -1.5, Math.sin(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1.8 + (i % 3) * 0.4, 0.55 + (i % 2) * 0.25, 1.4);
    dummy.updateMatrix();
    hillInst.setMatrixAt(i, dummy.matrix);
  }
  hillInst.instanceMatrix.needsUpdate = true;
  hillInst.computeBoundingSphere();
  group.add(hillInst);

  // Team Spawn Points (well clear of blocks)
  const blueSpawns = [
    new THREE.Vector3(-10, 0, 26.5),
    new THREE.Vector3(0, 0, 27.5),
    new THREE.Vector3(10, 0, 26.5),
    new THREE.Vector3(-24, 0, 25.0),
    new THREE.Vector3(24, 0, 25.0),
  ];

  const redSpawns = [
    new THREE.Vector3(-10, 0, -26.5),
    new THREE.Vector3(0, 0, -27.5),
    new THREE.Vector3(10, 0, -26.5),
    new THREE.Vector3(-24, 0, -25.0),
    new THREE.Vector3(24, 0, -25.0),
  ];

  // Strategic AI Navigation Waypoints (clear of obstacles, including tower deck & lanes)
  const waypoints = [
    new THREE.Vector3(0, towerH, 0), // Center tower top
    new THREE.Vector3(0, 0, 12.5), // South ramp base
    new THREE.Vector3(0, 0, -12.5), // North ramp base
    new THREE.Vector3(-16, 0, 0), // West mid lane
    new THREE.Vector3(16, 0, 0), // East mid lane
    new THREE.Vector3(-27, 0, 0), // Far West flank
    new THREE.Vector3(27, 0, 0), // Far East flank
    new THREE.Vector3(-15, 0, 15),
    new THREE.Vector3(15, 0, 15),
    new THREE.Vector3(-15, 0, -15),
    new THREE.Vector3(15, 0, -15),
    new THREE.Vector3(0, 0, 24),
    new THREE.Vector3(0, 0, -24),
  ];

  const update = (dt: number, elapsed: number) => {
    bannerUniforms.uBannerTime.value = elapsed;
    for (let i = 0; i < fanRotors.length; i++) {
      fanRotors[i].mesh.rotation.y += fanRotors[i].speed * dt;
    }
    for (let i = 0; i < pulseRings.length; i++) {
      const pr = pulseRings[i];
      const cycle = ((elapsed * 1.45 + pr.phase / (Math.PI * 2)) % 1 + 1) % 1;
      pr.mesh.position.y = pr.baseY + cycle * 0.85;
      const s = 1.0 - cycle * 0.35;
      pr.mesh.scale.setScalar(s);
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return {
    group,
    colliders,
    ramps,
    jumpPads,
    blueSpawns,
    redSpawns,
    waypoints,
    arenaHalfSize: ARENA_HALF,
    glowMaterial: glowCyanMat,
    update,
    dispose,
  };
}

/**
 * Returns the floor/ramp/platform surface height underneath an actor at (x, z),
 * given their current foot Y (so they don't snap to a roof way above them).
 */
export function getSupportHeightAt(
  x: number,
  z: number,
  currentY: number,
  radius: number,
  arena: ArenaData,
): number {
  let maxSupport = 0;

  // Check walkable ramps
  for (const r of arena.ramps) {
    if (
      x + radius * 0.4 >= r.minX &&
      x - radius * 0.4 <= r.maxX &&
      z + radius * 0.4 >= r.minZ &&
      z - radius * 0.4 <= r.maxZ
    ) {
      const coord = r.axis === 'z' ? z : x;
      const t = THREE.MathUtils.clamp(
        (coord - r.startCoord) / (r.endCoord - r.startCoord),
        0,
        1,
      );
      const h = THREE.MathUtils.lerp(r.startY, r.endY, t);
      if (h <= currentY + 0.85 && h > maxSupport) {
        maxSupport = h;
      }
    }
  }

  // Check walkable box tops
  for (const c of arena.colliders) {
    if (
      x + radius * 0.55 > c.minX &&
      x - radius * 0.55 < c.maxX &&
      z + radius * 0.55 > c.minZ &&
      z - radius * 0.55 < c.maxZ
    ) {
      if (c.maxY <= currentY + 0.55 && c.maxY > maxSupport) {
        maxSupport = c.maxY;
      }
    }
  }

  return maxSupport;
}

/**
 * Resolves horizontal XZ circle-vs-AABB collisions against arena blocks + perimeter.
 */
export function resolveHorizontalCollision(
  pos: THREE.Vector3,
  radius: number,
  actorHeight: number,
  arena: ArenaData,
): boolean {
  let collided = false;

  // Arena outer fence clamp
  const limit = arena.arenaHalfSize - radius;
  if (pos.x < -limit) {
    pos.x = -limit;
    collided = true;
  } else if (pos.x > limit) {
    pos.x = limit;
    collided = true;
  }
  if (pos.z < -limit) {
    pos.z = -limit;
    collided = true;
  } else if (pos.z > limit) {
    pos.z = limit;
    collided = true;
  }

  const footY = pos.y;
  const headY = pos.y + actorHeight;

  for (const c of arena.colliders) {
    // Skip if actor is standing on top or completely below
    if (footY >= c.maxY - 0.35 || headY <= c.minY) continue;

    // Closest point on AABB XZ to circle center
    const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
    const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Inside AABB: push out along shallowest axis
        const leftPen = Math.abs(pos.x - c.minX);
        const rightPen = Math.abs(c.maxX - pos.x);
        const frontPen = Math.abs(c.maxZ - pos.z);
        const backPen = Math.abs(pos.z - c.minZ);
        const minPen = Math.min(leftPen, rightPen, frontPen, backPen);
        if (minPen === leftPen) pos.x = c.minX - radius;
        else if (minPen === rightPen) pos.x = c.maxX + radius;
        else if (minPen === backPen) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      }
    }
  }

  return collided;
}

/**
 * Fast Ray-vs-AABB intersection returning distance to nearest arena obstacle, or Infinity.
 */
export function raycastArenaObstacles(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxDist: number,
  arena: ArenaData,
): number {
  let closest = maxDist;

  // Check arena perimeter walls (y 0..2)
  if (Math.abs(dir.x) > 1e-5) {
    for (const wallX of [-arena.arenaHalfSize - 0.3, arena.arenaHalfSize + 0.3]) {
      const t = (wallX - origin.x) / dir.x;
      if (t > 0 && t < closest) {
        const hitY = origin.y + dir.y * t;
        if (hitY >= 0 && hitY <= 1.8) closest = t;
      }
    }
  }
  if (Math.abs(dir.z) > 1e-5) {
    for (const wallZ of [-arena.arenaHalfSize - 0.3, arena.arenaHalfSize + 0.3]) {
      const t = (wallZ - origin.z) / dir.z;
      if (t > 0 && t < closest) {
        const hitY = origin.y + dir.y * t;
        if (hitY >= 0 && hitY <= 1.8) closest = t;
      }
    }
  }

  // Floor plane y = 0
  if (dir.y < -1e-5) {
    const tFloor = -origin.y / dir.y;
    if (tFloor > 0 && tFloor < closest) closest = tFloor;
  }

  const invX = Math.abs(dir.x) > 1e-6 ? 1 / dir.x : 1e9;
  const invY = Math.abs(dir.y) > 1e-6 ? 1 / dir.y : 1e9;
  const invZ = Math.abs(dir.z) > 1e-6 ? 1 / dir.z : 1e9;

  for (const b of arena.colliders) {
    const t1 = (b.minX - origin.x) * invX;
    const t2 = (b.maxX - origin.x) * invX;
    const t3 = (b.minY - origin.y) * invY;
    const t4 = (b.maxY - origin.y) * invY;
    const t5 = (b.minZ - origin.z) * invZ;
    const t6 = (b.maxZ - origin.z) * invZ;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));

    if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closest) {
      closest = tmin;
    }
  }

  return closest;
}
