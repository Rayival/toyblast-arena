import * as THREE from 'three';
import { CharacterId, Team, WeaponId, WeaponSkinId } from '../types/game';
import { CHARACTER_MAP } from '../utils/characters';
import { RARITY_META, WEAPON_MAP, WEAPON_SKIN_MAP } from '../utils/weapons';

export interface CartoonHumanRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  upperBodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  leftHand: THREE.Group;
  rightArmPivot: THREE.Group;
  muzzlePoint: THREE.Object3D;
  healthBarGroup: THREE.Group;
  healthBarFill: THREE.Mesh;
  emoteBubble: THREE.Mesh;
  emoteBubbleMat: THREE.MeshBasicMaterial;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

export interface ViewmodelWeaponRig {
  weaponId: WeaponId;
  root: THREE.Group;
  gunBody: THREE.Group;
  energySpinner: THREE.Group;
  boltActionPart: THREE.Object3D | null;
  animatedParts: THREE.Object3D[];
  muzzleFlash: THREE.Mesh;
  muzzlePoint: THREE.Object3D;
  energyCoreMat: THREE.MeshStandardMaterial;
  applySkin: (skinId: WeaponSkinId) => void;
  updateAnimation: (
    dt: number,
    elapsed: number,
    firePulse: number,
    spinSpeed: number,
    isReloading: boolean,
  ) => void;
  dispose: () => void;
}

const _baseEnergyColor = new THREE.Color();
const _trimColor = new THREE.Color();
const _pulseColor = new THREE.Color();

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.18)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWorldWeaponMesh(
  weaponId: WeaponId,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  darkMetalMat: THREE.Material,
  shellMat: THREE.Material,
  accentMat: THREE.Material,
  energyMat: THREE.Material,
): { group: THREE.Group; muzzleLocalZ: number } {
  const group = new THREE.Group();
  let muzzleLocalZ = 0.76;

  if (weaponId === 'shotgun') {
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.15, 0.16, 0.56)),
      darkMetalMat,
    );
    body.position.set(0, 0.04, 0.34);
    body.castShadow = true;
    group.add(body);

    const pump = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.17, 0.1, 0.24)),
      accentMat,
    );
    pump.position.set(0, -0.02, 0.48);
    group.add(pump);

    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.46, 10));
    barrelGeo.rotateX(Math.PI / 2);
    const bTop = new THREE.Mesh(barrelGeo, shellMat);
    bTop.position.set(0, 0.08, 0.52);
    const bBot = new THREE.Mesh(barrelGeo, darkMetalMat);
    bBot.position.set(0, 0.02, 0.5);
    group.add(bTop, bBot);

    const ghostRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.04, 0.01, 6, 12)),
      accentMat,
    );
    ghostRing.position.set(0, 0.15, 0.24);
    group.add(ghostRing);

    const saddle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.075, 0.18)),
      energyMat,
    );
    saddle.position.set(-0.085, 0.05, 0.3);
    group.add(saddle);
    muzzleLocalZ = 0.78;
  } else if (weaponId === 'smg') {
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.16, 0.38)),
      shellMat,
    );
    body.position.set(0, 0.04, 0.28);
    body.castShadow = true;
    group.add(body);

    const reflex = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.07, 0.12)),
      accentMat,
    );
    reflex.position.set(0, 0.15, 0.28);
    group.add(reflex);

    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12)),
      darkMetalMat,
    );
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.02, 0.34);
    group.add(drum);

    const suppressor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 10)),
      darkMetalMat,
    );
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.05, 0.58);
    group.add(suppressor);

    const glowRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.044, 0.009, 6, 12)),
      energyMat,
    );
    glowRing.position.set(0, 0.05, 0.68);
    group.add(glowRing);
    muzzleLocalZ = 0.74;
  } else if (weaponId === 'railgun') {
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.16, 0.62)),
      darkMetalMat,
    );
    body.position.set(0, 0.04, 0.38);
    body.castShadow = true;
    group.add(body);

    const finGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.055, 0.58));
    const leftFin = new THREE.Mesh(finGeo, shellMat);
    leftFin.position.set(-0.08, 0.06, 0.64);
    const rightFin = new THREE.Mesh(finGeo, shellMat);
    rightFin.position.set(0.08, 0.06, 0.64);
    group.add(leftFin, rightFin);

    const core = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.64, 10)),
      energyMat,
    );
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.06, 0.66);
    group.add(core);

    const scope = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.34, 10)),
      accentMat,
    );
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.17, 0.36);
    group.add(scope);
    muzzleLocalZ = 0.98;
  } else if (weaponId === 'launcher') {
    const tube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.58, 14)),
      accentMat,
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.06, 0.38);
    tube.castShadow = true;
    group.add(tube);

    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.2, 12)),
      darkMetalMat,
    );
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.01, 0.32);
    group.add(drum);

    const bell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.135, 0.1, 0.14, 14)),
      energyMat,
    );
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.06, 0.7);
    group.add(bell);
    muzzleLocalZ = 0.8;
  } else if (weaponId === 'gatling') {
    const housing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.36, 12)),
      accentMat,
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.set(0, 0.02, 0.32);
    housing.castShadow = true;
    group.add(housing);

    const miniBarrelGeo = trackGeo(
      new THREE.CylinderGeometry(0.022, 0.022, 0.48, 8),
    );
    miniBarrelGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(miniBarrelGeo, darkMetalMat);
      b.position.set(Math.cos(a) * 0.056, 0.02 + Math.sin(a) * 0.056, 0.64);
      group.add(b);
    }

    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 12)),
      energyMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.02, 0.8);
    group.add(collar);
    muzzleLocalZ = 0.88;
  } else {
    // Pulse Carbine + ACOG + Side Laser
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.16, 0.52)),
      darkMetalMat,
    );
    body.position.set(0, 0.04, 0.36);
    body.castShadow = true;
    group.add(body);

    const top = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.15, 0.075, 0.42)),
      accentMat,
    );
    top.position.set(0, 0.13, 0.34);
    group.add(top);

    const scope = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.22, 10)),
      shellMat,
    );
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.2, 0.32);
    group.add(scope);

    const laserPod = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.045, 0.16)),
      energyMat,
    );
    laserPod.position.set(-0.085, 0.06, 0.5);
    group.add(laserPod);

    const muzzle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.066, 0.048, 0.12, 8)),
      accentMat,
    );
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.05, 0.66);
    group.add(muzzle);
    muzzleLocalZ = 0.76;
  }

  return { group, muzzleLocalZ };
}

export function createCartoonHumanModel(
  characterId: CharacterId,
  team: Team,
  weaponId: WeaponId = 'carbine',
  weaponSkinId?: WeaponSkinId,
): CartoonHumanRig {
  const profile = CHARACTER_MAP[characterId] ?? CHARACTER_MAP.marco;
  const resolvedSkinId = weaponSkinId ?? WEAPON_MAP[weaponId].defaultSkinId;
  const skinStyle =
    WEAPON_SKIN_MAP[resolvedSkinId] ??
    WEAPON_SKIN_MAP[WEAPON_MAP[weaponId].defaultSkinId];

  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const teamHex = team === 'blue' ? 0x2563eb : 0xe11d48;
  const teamTrimHex = team === 'blue' ? 0x38bdf8 : 0xfb7185;

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.skinHex,
      roughness: 0.56,
      metalness: 0.04,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.hairHex,
      roughness: 0.62,
      metalness: 0.08,
    }),
  );
  const jerseyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: teamHex,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const hoodieDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: team === 'blue' ? 0x1d4ed8 : 0xbe123c,
      roughness: 0.82,
      metalness: 0.04,
    }),
  );
  const charAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.jacketAccentHex,
      roughness: 0.42,
      metalness: 0.14,
    }),
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.pantsHex,
      roughness: 0.84,
      metalness: 0.03,
    }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: profile.shoeHex,
      roughness: 0.4,
      metalness: 0.1,
    }),
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.55,
      metalness: 0.05,
    }),
  );
  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.48,
      metalness: 0.18,
    }),
  );
  const eyeWhiteMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  const eyeIrisMat = trackMat(
    new THREE.MeshBasicMaterial({ color: profile.eyeHex }),
  );
  const pupilMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x0f172a }),
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181e29,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  const weaponShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skinStyle.baseHex,
      roughness: skinStyle.roughness,
      metalness: skinStyle.metalness,
    }),
  );
  const weaponAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: skinStyle.accentHex,
      roughness: 0.3,
      metalness: 0.32,
    }),
  );
  const weaponEnergyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: teamTrimHex,
      emissive: teamTrimHex,
      emissiveIntensity: 1.85,
      roughness: 0.18,
    }),
  );
  const goggleLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: teamTrimHex,
      emissive: teamTrimHex,
      emissiveIntensity: 1.95,
      roughness: 0.12,
      metalness: 0.3,
    }),
  );

  // Soft contact shadow disc on ground
  const shadowTex = createContactShadowTexture();
  texs.push(shadowTex);
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.3, 1.3)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  const buildLeg = (xOffset: number): THREE.Group => {
    const sideSign = xOffset < 0 ? -1 : 1;
    // Hip pivot at y = 0.56 so leg swing naturally articulates thigh + knee + sneaker
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.56, 0);

    // Wide cuffed cargo shorts sleeve
    const shortsSleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.162, 0.24, 12)),
      pantsMat,
    );
    shortsSleeve.position.set(0, -0.1, 0);
    shortsSleeve.castShadow = true;
    legGroup.add(shortsSleeve);

    // Side cargo pocket + flap on outer thigh
    const cargoPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.065, 0.12, 0.15)),
      hoodieDarkMat,
    );
    cargoPocket.position.set(sideSign * 0.15, -0.11, 0.01);
    legGroup.add(cargoPocket);

    // Bare knee/calf + crew sock cuff
    const calf = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.088, 0.16, 6, 10)),
      skinMat,
    );
    calf.position.set(0, -0.29, 0);
    calf.castShadow = true;
    legGroup.add(calf);

    const sockCuff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.098, 0.098, 0.085, 12)),
      charAccentMat,
    );
    sockCuff.position.set(0, -0.37, 0);
    legGroup.add(sockCuff);

    // Chunky multi-part action sneaker (bottom of sole rests at local y = -0.56 -> world 0)
    const shoeUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.118, 0.15, 6, 10)),
      shoeMat,
    );
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.position.set(0, -0.455, 0.055);
    shoeUpper.castShadow = true;
    legGroup.add(shoeUpper);

    const sneakerTongue = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.13, 0.085, 0.09)),
      charAccentMat,
    );
    sneakerTongue.position.set(0, -0.39, 0.08);
    sneakerTongue.rotation.x = -0.35;
    legGroup.add(sneakerTongue);

    const midsoleTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.245, 0.045, 0.36)),
      charAccentMat,
    );
    midsoleTrim.position.set(0, -0.5, 0.06);
    legGroup.add(midsoleTrim);

    const shoeSole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.255, 0.065, 0.38)),
      soleMat,
    );
    shoeSole.position.set(0, -0.528, 0.065);
    shoeSole.castShadow = true;
    legGroup.add(shoeSole);

    return legGroup;
  };

  const leftFoot = buildLeg(-0.165);
  const rightFoot = buildLeg(0.165);
  root.add(leftFoot, rightFoot);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.22;
  root.add(bodyPivot);

  const sW = profile.shoulderWidth;
  const tS = profile.torsoScale;

  // Cargo shorts pelvis
  const waist = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.295 * tS, 0.315 * tS, 0.25, 14)),
    pantsMat,
  );
  waist.position.y = 0.35;
  waist.castShadow = true;
  bodyPivot.add(waist);

  const belt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.31 * tS, 0.31 * tS, 0.075, 14)),
    darkMetalMat,
  );
  belt.position.y = 0.45;
  bodyPivot.add(belt);

  const buckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.13, 0.085, 0.06)),
    charAccentMat,
  );
  buckle.position.set(0, 0.45, 0.305 * tS);
  bodyPivot.add(buckle);

  // Upper body pivot for torso aim twist & breathing idle
  const upperBodyPivot = new THREE.Group();
  upperBodyPivot.position.set(0, 0.46, 0);
  bodyPivot.add(upperBodyPivot);

  // Oversized team-colored hoodie torso (slightly flared boxy hem + soft fabric look)
  const chest = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.33 * sW, 0.365 * tS, 0.56, 16)),
    jerseyMat,
  );
  chest.position.y = 0.28;
  chest.castShadow = true;
  chest.receiveShadow = true;
  upperBodyPivot.add(chest);

  const hoodieHem = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.35 * tS, 0.052, 8, 18)),
    hoodieDarkMat,
  );
  hoodieHem.rotation.x = Math.PI / 2;
  hoodieHem.position.set(0, 0.03, 0);
  upperBodyPivot.add(hoodieHem);

  // Kangaroo pocket & subtle vertical hoodie seam/zipper + drawstrings
  const kangarooPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36 * sW, 0.2, 0.12)),
    hoodieDarkMat,
  );
  kangarooPocket.position.set(0, 0.14, 0.31 * tS);
  upperBodyPivot.add(kangarooPocket);

  const chestZipper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.46, 0.05)),
    charAccentMat,
  );
  chestZipper.position.set(0, 0.3, 0.32 * tS);
  upperBodyPivot.add(chestZipper);

  for (const side of [-1, 1]) {
    const cord = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6)),
      soleMat,
    );
    cord.position.set(side * 0.075, 0.46, 0.315 * tS);
    cord.rotation.z = side * 0.08;
    upperBodyPivot.add(cord);
  }

  // Folded hoodie cowl & collar draped behind shoulders
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.19, 0.058, 8, 16)),
    hoodieDarkMat,
  );
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.56, -0.02);
  upperBodyPivot.add(collar);

  const hoodBackDrape = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    ),
    hoodieDarkMat,
  );
  hoodBackDrape.position.set(0, 0.52, -0.18 * tS);
  hoodBackDrape.rotation.x = -Math.PI * 0.62;
  hoodBackDrape.castShadow = true;
  upperBodyPivot.add(hoodBackDrape);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.14, 10)),
    skinMat,
  );
  neck.position.set(0, 0.61, 0);
  upperBodyPivot.add(neck);

  // Tactical backpack pouch
  const pack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.38, 0.16)),
    pantsMat,
  );
  pack.position.set(0, 0.3, -0.32 * tS);
  pack.castShadow = true;
  upperBodyPivot.add(pack);

  const packStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.07, 0.17)),
    weaponEnergyMat,
  );
  packStripe.position.set(0, 0.38, -0.325 * tS);
  upperBodyPivot.add(packStripe);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.87, 0.02);
  upperBodyPivot.add(headPivot);

  // Slightly oversized stylized chibi trooper head
  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.312, 18, 16)),
    skinMat,
  );
  headMesh.scale.set(1.0, 1.04, 0.96);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const earGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.scale.set(0.6, 1.0, 0.75);
  leftEar.position.set(-0.28, -0.01, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.scale.set(0.6, 1.0, 0.75);
  rightEar.position.set(0.28, -0.01, 0);
  headPivot.add(leftEar, rightEar);

  const nose = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.044, 10, 10)),
    skinMat,
  );
  nose.scale.set(1.0, 0.85, 1.15);
  nose.position.set(0, -0.03, 0.285);
  headPivot.add(nose);

  const scleraGeo = trackGeo(new THREE.SphereGeometry(0.056, 10, 10));
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 10));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.021, 8, 8));
  const catchGeo = trackGeo(new THREE.SphereGeometry(0.01, 6, 6));

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.105, 0.035, 0.242);

    const sclera = new THREE.Mesh(scleraGeo, eyeWhiteMat);
    sclera.scale.set(0.95, 1.15, 0.52);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, eyeIrisMat);
    iris.scale.set(0.95, 1.1, 0.5);
    iris.position.z = 0.02;
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.scale.set(0.9, 1.0, 0.5);
    pupil.position.z = 0.03;
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(catchGeo, eyeWhiteMat);
    catchlight.position.set(0.014, 0.018, 0.035);
    eyeGroup.add(catchlight);

    headPivot.add(eyeGroup);

    const brow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.095, 0.024, 0.03)),
      hairMat,
    );
    brow.position.set(side * 0.105, 0.115, 0.255);
    brow.rotation.z = side * -0.1;
    headPivot.add(brow);
  }

  const mouth = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.06, 0.013, 6, 12, Math.PI)),
    darkMetalMat,
  );
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, -0.105, 0.256);
  headPivot.add(mouth);

  const hairCap = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(
        0.308,
        16,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.58,
      ),
    ),
    hairMat,
  );
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  if (profile.hairStyle === 'spiky') {
    const headband = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.306, 0.306, 0.075, 18, 1, true)),
      charAccentMat,
    );
    headband.position.set(0, 0.125, 0);
    headband.rotation.x = -0.14;
    headPivot.add(headband);

    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.22, 6));
    const spikeOffsets: Array<[number, number, number, number, number]> = [
      [0, 0.32, 0.08, 0.35, 0],
      [-0.12, 0.3, 0.05, 0.28, 0.32],
      [0.12, 0.3, 0.05, 0.28, -0.32],
      [-0.07, 0.29, -0.1, -0.25, 0.2],
      [0.07, 0.29, -0.1, -0.25, -0.2],
      [0, 0.25, 0.2, 0.65, 0],
    ];
    for (const [sx, sy, sz, rx, rz] of spikeOffsets) {
      const sp = new THREE.Mesh(spikeGeo, hairMat);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      headPivot.add(sp);
    }
  } else if (profile.hairStyle === 'buzz_visor') {
    const visorBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.11, 0.2)),
      charAccentMat,
    );
    visorBand.position.set(0, 0.04, 0.24);
    headPivot.add(visorBand);

    const visorGlass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.5, 0.085, 0.04)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x111827,
          roughness: 0.1,
          metalness: 0.8,
        }),
      ),
    );
    visorGlass.position.set(0, 0.04, 0.33);
    headPivot.add(visorGlass);

    const crest = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.09, 0.38)),
      hairMat,
    );
    crest.position.set(0, 0.3, -0.02);
    headPivot.add(crest);
  } else if (profile.hairStyle === 'ponytail') {
    const tie = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.075, 0.024, 8, 12)),
      charAccentMat,
    );
    tie.position.set(0, 0.19, -0.28);
    tie.rotation.x = 0.55;
    headPivot.add(tie);

    const tailUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10)),
      hairMat,
    );
    tailUpper.position.set(0, 0.12, -0.38);
    tailUpper.rotation.x = -0.65;
    tailUpper.castShadow = true;
    headPivot.add(tailUpper);

    const fringe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.14, 10, 10)),
      hairMat,
    );
    fringe.scale.set(1.3, 0.55, 0.7);
    fringe.position.set(-0.08, 0.21, 0.2);
    headPivot.add(fringe);
  } else if (profile.hairStyle === 'space_buns') {
    const bunGeo = trackGeo(new THREE.SphereGeometry(0.135, 12, 12));
    const bunL = new THREE.Mesh(bunGeo, hairMat);
    bunL.position.set(-0.24, 0.26, -0.04);
    const bunR = new THREE.Mesh(bunGeo, hairMat);
    bunR.position.set(0.24, 0.26, -0.04);
    headPivot.add(bunL, bunR);

    const wrapGeo = trackGeo(new THREE.TorusGeometry(0.125, 0.02, 6, 14));
    const wrapL = new THREE.Mesh(wrapGeo, charAccentMat);
    wrapL.position.set(-0.22, 0.23, -0.04);
    wrapL.rotation.y = Math.PI / 2;
    const wrapR = new THREE.Mesh(wrapGeo, charAccentMat);
    wrapR.position.set(0.22, 0.23, -0.04);
    wrapR.rotation.y = Math.PI / 2;
    headPivot.add(wrapL, wrapR);

    const rimGeo = trackGeo(new THREE.TorusGeometry(0.072, 0.011, 6, 16));
    const rimL = new THREE.Mesh(rimGeo, charAccentMat);
    rimL.position.set(-0.105, 0.035, 0.295);
    const rimR = new THREE.Mesh(rimGeo, charAccentMat);
    rimR.position.set(0.105, 0.035, 0.295);
    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 0.014, 0.014)),
      charAccentMat,
    );
    bridge.position.set(0, 0.04, 0.295);
    headPivot.add(rimL, rimR, bridge);
  } else {
    const beanie = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(
          0.322,
          16,
          12,
          0,
          Math.PI * 2,
          0,
          Math.PI * 0.56,
        ),
      ),
      charAccentMat,
    );
    beanie.position.set(0, 0.03, -0.01);
    beanie.rotation.x = -0.25;
    headPivot.add(beanie);

    const cuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.305, 0.048, 8, 20)),
      pantsMat,
    );
    cuff.rotation.x = Math.PI / 2 - 0.22;
    cuff.position.set(0, 0.11, 0);
    headPivot.add(cuff);

    const goggleGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 12));
    goggleGeo.rotateX(Math.PI / 2);
    const gogL = new THREE.Mesh(goggleGeo, goggleLensMat);
    gogL.position.set(-0.1, 0.21, 0.265);
    const gogR = new THREE.Mesh(goggleGeo, goggleLensMat);
    gogR.position.set(0.1, 0.21, 0.265);
    headPivot.add(gogL, gogR);

    const bangTuft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.14)),
      hairMat,
    );
    bangTuft.position.set(-0.13, 0.14, 0.22);
    bangTuft.rotation.z = 0.35;
    headPivot.add(bangTuft);
  }

  // Stylized forehead tactical goggles on all troopers (glowing lenses + strap)
  if (profile.hairStyle !== 'beanie_goggles') {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.322, 0.322, 0.056, 20, 1, true)),
      darkMetalMat,
    );
    strap.position.set(0, 0.18, -0.01);
    strap.rotation.x = -0.18;
    headPivot.add(strap);

    const frameGeo = trackGeo(new THREE.CylinderGeometry(0.076, 0.076, 0.048, 12));
    frameGeo.rotateX(Math.PI / 2);
    const lensGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.058, 12));
    lensGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(frameGeo, darkMetalMat);
      frame.position.set(side * 0.1, 0.185, 0.268);
      frame.rotation.y = side * 0.16;
      const lens = new THREE.Mesh(lensGeo, goggleLensMat);
      lens.position.set(side * 0.1, 0.185, 0.275);
      lens.rotation.y = side * 0.16;
      headPivot.add(frame, lens);
    }

    const gogBridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.03, 0.045)),
      darkMetalMat,
    );
    gogBridge.position.set(0, 0.19, 0.282);
    headPivot.add(gogBridge);
  }

  // Two-handed blaster grip: left arm angled cleanly inward to brace the weapon foregrip
  const leftHand = new THREE.Group();
  leftHand.position.set(-0.39 * sW, 0.39, 0.07);
  upperBodyPivot.add(leftHand);

  const leftSleeve = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.088, 0.22, 6, 10)),
    jerseyMat,
  );
  leftSleeve.position.set(0.11, -0.05, 0.15);
  leftSleeve.rotation.set(Math.PI / 2 - 0.14, 0.62, 0);
  leftSleeve.castShadow = true;
  leftHand.add(leftSleeve);

  const leftForearm = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.078, 0.2, 6, 10)),
    hoodieDarkMat,
  );
  leftForearm.position.set(0.32, -0.05, 0.31);
  leftForearm.rotation.set(Math.PI / 2 - 0.05, 0.84, 0);
  leftForearm.castShadow = true;
  leftHand.add(leftForearm);

  const leftGlove = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.09, 10, 10)),
    gloveMat,
  );
  leftGlove.position.set(0.46, -0.04, 0.41);
  leftGlove.castShadow = true;
  leftHand.add(leftGlove);

  // Right arm holding blaster trigger/grip & angled slightly inward across chest
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.39 * sW, 0.38, 0.08);
  upperBodyPivot.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 6, 10)),
    jerseyMat,
  );
  rightSleeve.position.set(-0.04, -0.06, 0.13);
  rightSleeve.rotation.set(Math.PI / 2 - 0.1, -0.22, 0);
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);

  const rightGlove = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.095, 10, 10)),
    gloveMat,
  );
  rightGlove.position.set(-0.11, -0.05, 0.26);
  rightGlove.castShadow = true;
  rightArmPivot.add(rightGlove);

  const builtWeapon = buildWorldWeaponMesh(
    weaponId,
    trackGeo,
    darkMetalMat,
    weaponShellMat,
    weaponAccentMat,
    weaponEnergyMat,
  );
  builtWeapon.group.position.set(-0.11, -0.03, 0.08);
  builtWeapon.group.rotation.y = -0.22;
  rightArmPivot.add(builtWeapon.group);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(
    -0.11 - Math.sin(0.22) * builtWeapon.muzzleLocalZ,
    0.03,
    0.08 + Math.cos(0.22) * builtWeapon.muzzleLocalZ,
  );
  rightArmPivot.add(muzzlePoint);

  const healthBarGroup = new THREE.Group();
  healthBarGroup.position.set(0, 2.18, 0);
  root.add(healthBarGroup);

  const hbWidth = 0.96;
  const hbHeight = 0.13;
  const hbBg = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(hbWidth + 0.06, hbHeight + 0.06)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    ),
  );
  healthBarGroup.add(hbBg);

  const fillGeo = trackGeo(new THREE.PlaneGeometry(hbWidth, hbHeight));
  fillGeo.translate(hbWidth / 2, 0, 0);
  const healthBarFill = new THREE.Mesh(
    fillGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: team === 'blue' ? 0x38bdf8 : 0xf43f5e,
        side: THREE.DoubleSide,
      }),
    ),
  );
  healthBarFill.position.set(-hbWidth / 2, 0, 0.01);
  healthBarGroup.add(healthBarFill);

  const emoteBubbleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const emoteBubble = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.55, 0.68)),
    emoteBubbleMat,
  );
  emoteBubble.position.set(0, 2.66, 0);
  emoteBubble.visible = false;
  root.add(emoteBubble);

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    root,
    bodyPivot,
    upperBodyPivot,
    headPivot,
    leftFoot,
    rightFoot,
    leftHand,
    rightArmPivot,
    muzzlePoint,
    healthBarGroup,
    healthBarFill,
    emoteBubble,
    emoteBubbleMat,
    hitFlashMaterials: [jerseyMat, hoodieDarkMat, charAccentMat, skinMat],
    dispose,
  };
}

function buildDetailedWeaponRig(
  weaponId: WeaponId,
  initialSkinId: WeaponSkinId,
  isPreview: boolean,
): ViewmodelWeaponRig {
  const root = new THREE.Group();
  const gunBody = new THREE.Group();
  root.add(gunBody);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const shellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.28,
      metalness: 0.36,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.24,
      metalness: 0.44,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.18,
      metalness: 0.85,
    }),
  );
  const gunMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111724,
      roughness: 0.24,
      metalness: 0.84,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c8aa0,
      roughness: 0.15,
      metalness: 0.92,
    }),
  );
  const energyCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.0,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const lensMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0891b2,
      emissive: 0x0e7490,
      emissiveIntensity: 0.4,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  );
  const muzzleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const energySpinner = new THREE.Group();
  gunBody.add(energySpinner);

  let boltActionPart: THREE.Object3D | null = null;
  let boltRestZ = 0;
  const animatedParts: THREE.Object3D[] = [];
  const animatedRest: Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number }> = [];

  const registerAnimated = (obj: THREE.Object3D) => {
    animatedParts.push(obj);
    animatedRest.push({
      x: obj.position.x,
      y: obj.position.y,
      z: obj.position.z,
      rx: obj.rotation.x,
      ry: obj.rotation.y,
      rz: obj.rotation.z,
    });
  };

  let muzzleZ = -0.74;
  let muzzleY = 0.028;

  // Ergonomic Grip + Trigger Guard helper
  const addGripAndStock = (y: number, z: number, hasStock = true) => {
    const grip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.084, 0.205, 0.1)),
      gunMetal,
    );
    grip.position.set(0, y, z);
    grip.rotation.x = 0.3;
    gunBody.add(grip);

    const gripSpine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.145, 0.03)),
      accentMat,
    );
    gripSpine.position.set(0, y, z + 0.044);
    gripSpine.rotation.x = 0.3;
    gunBody.add(gripSpine);

    // Trigger guard & trigger blade
    const guard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.012, 0.11)),
      gunMetal,
    );
    guard.position.set(0, y + 0.055, z - 0.08);
    const trigger = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.014, 0.045, 0.016)),
      trimMat,
    );
    trigger.position.set(0, y + 0.075, z - 0.075);
    trigger.rotation.x = 0.32;
    gunBody.add(guard, trigger);

    if (hasStock) {
      const stockArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.072, 0.08, 0.24)),
        shellMat,
      );
      stockArm.position.set(0, 0.005, z + 0.16);
      const buttPad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.15, 0.042)),
        gunMetal,
      );
      buttPad.position.set(0, -0.015, z + 0.28);
      gunBody.add(stockArm, buttPad);
    }
  };

  // Distinct Optical Attachment Builder per Weapon Style
  const addWeaponOptic = (zPos: number, style: 'acog' | 'reflex' | 'ghost' | 'ladder' | 'holo' | 'sniper') => {
    // Top Picatinny Rail
    const railLen = style === 'sniper' ? 0.36 : 0.26;
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.056, 0.016, railLen)),
      gunMetal,
    );
    rail.position.set(0, 0.128, zPos);
    gunBody.add(rail);

    const scopeGroup = new THREE.Group();
    scopeGroup.position.set(0, 0.192, zPos);
    gunBody.add(scopeGroup);

    const mount = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.046, 0.044, 0.12)),
      trimMat,
    );
    mount.position.set(0, -0.042, 0);
    scopeGroup.add(mount);

    if (style === 'acog') {
      // 2.0x Prism ACOG with fiber light tube, turrets & angled front sunshade
      const body = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.038, 0.2, 18, 1, true)),
        gunMetal,
      );
      body.rotation.x = Math.PI / 2;
      scopeGroup.add(body);

      const frontBell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.05, 0.038, 0.075, 18, 1, true)),
        accentMat,
      );
      frontBell.rotation.x = Math.PI / 2;
      frontBell.position.z = -0.13;
      scopeGroup.add(frontBell);

      // Glowing top fiber-optic tube
      const fiberRod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8)),
        energyCoreMat,
      );
      fiberRod.rotation.x = Math.PI / 2;
      fiberRod.position.set(0, 0.044, -0.01);
      scopeGroup.add(fiberRod);

      // Elevation & Windage Turrets
      const topTurret = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.022, 10)),
        trimMat,
      );
      topTurret.position.set(0, 0.044, 0.06);
      const sideTurret = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.022, 10)),
        trimMat,
      );
      sideTurret.rotation.z = Math.PI / 2;
      sideTurret.position.set(0.044, 0, 0.02);
      scopeGroup.add(topTurret, sideTurret);

      const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.036, 18)), lensMat);
      lens.position.z = -0.09;
      scopeGroup.add(lens);
    } else if (style === 'reflex') {
      // Open-frame hooded reflex sight with glowing emitter dot
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.068, 0.022, 0.14)),
        gunMetal,
      );
      base.position.set(0, -0.02, 0);
      scopeGroup.add(base);

      const archL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.065, 0.08)), accentMat);
      archL.position.set(-0.032, 0.02, -0.01);
      const archR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.065, 0.08)), accentMat);
      archR.position.set(0.032, 0.02, -0.01);
      const archTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.074, 0.01, 0.08)), accentMat);
      archTop.position.set(0, 0.052, -0.01);
      scopeGroup.add(archL, archR, archTop);

      const glass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.054, 0.052)), lensMat);
      glass.position.set(0, 0.02, -0.01);
      scopeGroup.add(glass);

      const dot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0055, 8, 8)), energyCoreMat);
      dot.position.set(0, 0.02, -0.01);
      scopeGroup.add(dot);
    } else if (style === 'ghost') {
      // Breacher Ghost-Ring peep sight + front glowing blade post
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.032, 0.008, 8, 18)),
        gunMetal,
      );
      ring.position.set(0, 0.006, 0.04);
      const wingL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.055, 0.028)), accentMat);
      wingL.position.set(-0.04, 0.004, 0.04);
      const wingR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.01, 0.055, 0.028)), accentMat);
      wingR.position.set(0.04, 0.004, 0.04);
      scopeGroup.add(ring, wingL, wingR);

      const frontBead = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.007, 8, 8)),
        energyCoreMat,
      );
      frontBead.position.set(0, 0.006, -0.14);
      scopeGroup.add(frontBead);
    } else if (style === 'ladder') {
      // Flip-up Mortar Ladder Rangefinder with glowing range rungs
      const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.095, 0.022)), accentMat);
      frameL.position.set(-0.038, 0.016, 0);
      const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.095, 0.022)), accentMat);
      frameR.position.set(0.038, 0.016, 0);
      scopeGroup.add(frameL, frameR);

      for (let r = 0; r < 3; r++) {
        const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.005, 0.012)), energyCoreMat);
        rung.position.set(0, -0.01 + r * 0.028, 0);
        scopeGroup.add(rung);
      }
    } else if (style === 'holo') {
      // Wide Box Holographic Brace Sight
      const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.088, 0.072, 0.14)), gunMetal);
      hood.position.set(0, 0.01, 0);
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.094, 0.02, 0.12)), accentMat);
      trim.position.set(0, -0.018, 0);
      scopeGroup.add(hood, trim);

      const holoRet = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.018, 0.0028, 6, 16)),
        energyCoreMat,
      );
      holoRet.position.set(0, 0.012, -0.04);
      scopeGroup.add(holoRet);
    } else {
      // 3.0x Long-Range Sunshade Sniper Scope with Eyecup & Dual Rings
      const tube = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.34, 18, 1, true)),
        gunMetal,
      );
      tube.rotation.x = Math.PI / 2;
      scopeGroup.add(tube);

      const sunshade = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.054, 0.038, 0.1, 18, 1, true)),
        accentMat,
      );
      sunshade.rotation.x = Math.PI / 2;
      sunshade.position.z = -0.21;
      scopeGroup.add(sunshade);

      const eyecup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.044, 0.038, 0.06, 16, 1, true)),
        gunMetal,
      );
      eyecup.rotation.x = Math.PI / 2;
      eyecup.position.z = 0.18;
      scopeGroup.add(eyecup);

      for (const rz of [-0.07, 0.07]) {
        const ringClamp = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.042, 0.008, 8, 16)),
          trimMat,
        );
        ringClamp.position.z = rz;
        scopeGroup.add(ringClamp);
      }

      const turretTop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 12)),
        trimMat,
      );
      turretTop.position.set(0, 0.046, 0);
      scopeGroup.add(turretTop);

      const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.044, 18)), lensMat);
      lens.position.z = -0.17;
      scopeGroup.add(lens);
    }
  };

  if (weaponId === 'shotgun') {
    // SCATTER BLASTER: Double-tube shotgun + perforated heat shield + 4-shell saddle + live pump
    const receiver = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.135, 0.15, 0.44)),
      shellMat,
    );
    receiver.position.set(0, 0.015, -0.06);
    gunBody.add(receiver);

    const topPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.144, 0.045, 0.38)),
      accentMat,
    );
    topPlate.position.set(0, 0.1, -0.06);
    gunBody.add(topPlate);

    addGripAndStock(-0.135, 0.13, true);

    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.034, 0.034, 0.52, 14));
    barrelGeo.rotateX(Math.PI / 2);
    const upperBarrel = new THREE.Mesh(barrelGeo, gunMetal);
    upperBarrel.position.set(0, 0.056, -0.45);
    const lowerTube = new THREE.Mesh(barrelGeo, chromeMat);
    lowerTube.position.set(0, -0.014, -0.43);
    gunBody.add(upperBarrel, lowerTube);

    // Perforated Heat Shield over top barrel
    const heatShield = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.088, 0.046, 0.34)),
      trimMat,
    );
    heatShield.position.set(0, 0.075, -0.42);
    gunBody.add(heatShield);

    // Animated Ribbed Pump Slide (slides back when fired!)
    const pumpGroup = new THREE.Group();
    boltRestZ = -0.39;
    pumpGroup.position.set(0, -0.02, boltRestZ);
    const pumpCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.125, 0.088, 0.22)),
      accentMat,
    );
    pumpGroup.add(pumpCore);
    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.132, 0.094, 0.016)),
        gunMetal,
      );
      rib.position.z = r * 0.036;
      pumpGroup.add(rib);
    }
    gunBody.add(pumpGroup);
    boltActionPart = pumpGroup;

    // 4-Shell Side Saddle on left side of receiver
    const saddlePlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.022, 0.078, 0.22)),
      gunMetal,
    );
    saddlePlate.position.set(-0.075, 0.025, -0.06);
    gunBody.add(saddlePlate);
    for (let s = 0; s < 4; s++) {
      const hull = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 8)),
        energyCoreMat,
      );
      hull.position.set(-0.084, 0.025, 0.01 - s * 0.046);
      const brass = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 8)),
        trimMat,
      );
      brass.position.set(-0.084, -0.008, 0.01 - s * 0.046);
      gunBody.add(hull, brass);
    }

    // Heat-vent glowing rings (animated in Epic+ skins)
    const ventGroup = new THREE.Group();
    ventGroup.position.set(0, 0.056, -0.62);
    for (let v = 0; v < 3; v++) {
      const vent = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.044, 0.009, 8, 16)),
        energyCoreMat,
      );
      vent.position.z = -v * 0.038;
      ventGroup.add(vent);
    }
    gunBody.add(ventGroup);
    registerAnimated(ventGroup);

    energySpinner.position.set(0, 0.056, -0.69);
    const muzzleCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.05, 0.012, 8, 16)),
      trimMat,
    );
    energySpinner.add(muzzleCollar);

    addWeaponOptic(-0.04, 'ghost');
    muzzleZ = -0.76;
    muzzleY = 0.056;
  } else if (weaponId === 'smg') {
    // HYPER SMG: Compact PDW + twin drums + suppressor + stubby grip + hooded reflex
    const chassis = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.115, 0.135, 0.38)),
      shellMat,
    );
    chassis.position.set(0, 0.02, -0.08);
    gunBody.add(chassis);

    const shroud = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.124, 0.046, 0.34)),
      accentMat,
    );
    shroud.position.set(0, 0.1, -0.08);
    gunBody.add(shroud);

    addGripAndStock(-0.13, 0.08, false);

    // Stubby front vertical grip
    const stubbyGrip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.024, 0.12, 10)),
      gunMetal,
    );
    stubbyGrip.position.set(0, -0.1, -0.24);
    gunBody.add(stubbyGrip);

    // Reciprocating side charging bolt
    const bolt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, 0.024, 0.06)),
      trimMat,
    );
    boltRestZ = -0.14;
    bolt.position.set(-0.068, 0.06, boltRestZ);
    gunBody.add(bolt);
    boltActionPart = bolt;

    // Twin horizontal side-mounted energy drums + animated oscillating coils
    const drumGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.09, 14));
    drumGeo.rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      const drum = new THREE.Mesh(drumGeo, gunMetal);
      drum.position.set(side * 0.085, -0.025, -0.14);
      gunBody.add(drum);

      const drumRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.046, 0.0085, 6, 14)),
        energyCoreMat,
      );
      drumRing.rotation.y = Math.PI / 2;
      drumRing.position.set(side * 0.133, -0.025, -0.14);
      gunBody.add(drumRing);
      registerAnimated(drumRing);
    }

    // Knurled Suppressor Barrel
    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.034, 0.28, 14)),
      gunMetal,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.4);
    gunBody.add(barrel);

    for (let k = 0; k < 3; k++) {
      const band = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.035, 0.005, 6, 14)),
        trimMat,
      );
      band.position.set(0, 0.028, -0.33 - k * 0.06);
      gunBody.add(band);
    }

    energySpinner.position.set(0, 0.028, -0.52);
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.038, 0.008, 8, 14)),
      energyCoreMat,
    );
    energySpinner.add(ring);

    addWeaponOptic(-0.04, 'reflex');
    muzzleZ = -0.58;
  } else if (weaponId === 'railgun') {
    // VOLT RAILGUN: Split-rail sniper + folded bipod + capacitor bank + levitating fins + 3x scope
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.115, 0.145, 0.52)),
      shellMat,
    );
    body.position.set(0, 0.015, -0.12);
    gunBody.add(body);

    addGripAndStock(-0.14, 0.12, true);

    // Side Capacitor Bank
    const capPod = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.042, 0.085, 0.26)),
      gunMetal,
    );
    capPod.position.set(-0.075, 0.02, -0.14);
    gunBody.add(capPod);
    boltRestZ = -0.14;
    const capGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.046, 0.032, 0.22)),
      energyCoreMat,
    );
    capGlow.position.set(-0.078, 0.025, boltRestZ);
    gunBody.add(capGlow);
    boltActionPart = capGlow;

    // Folded Front Bipod under forend
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.24, 8)),
        chromeMat,
      );
      leg.rotation.x = Math.PI / 2 - 0.14;
      leg.position.set(side * 0.05, -0.07, -0.48);
      gunBody.add(leg);
    }

    // Twin main rails + animated levitating magnetic outer fins!
    const railGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.045, 0.64));
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, gunMetal);
      rail.position.set(side * 0.066, 0.03, -0.58);
      gunBody.add(rail);

      const floatFin = new THREE.Group();
      floatFin.position.set(side * 0.095, 0.035, -0.56);
      const finBlade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.026, 0.54)),
        accentMat,
      );
      const finTip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.018, 0.014, 0.42)),
        energyCoreMat,
      );
      finTip.position.y = 0.018;
      floatFin.add(finBlade, finTip);
      gunBody.add(floatFin);
      registerAnimated(floatFin);
    }

    // Exposed glowing plasma core lance
    const plasmaRod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 12)),
      energyCoreMat,
    );
    plasmaRod.rotation.x = Math.PI / 2;
    plasmaRod.position.set(0, 0.03, -0.58);
    gunBody.add(plasmaRod);

    energySpinner.position.set(0, 0.03, -0.56);
    for (let c = -2; c <= 2; c++) {
      const coil = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.048, 0.007, 6, 16)),
        c % 2 === 0 ? energyCoreMat : trimMat,
      );
      coil.position.z = c * 0.098;
      energySpinner.add(coil);
    }

    addWeaponOptic(-0.04, 'sniper');
    muzzleZ = -0.94;
  } else if (weaponId === 'launcher') {
    // SPLATTER CANNON: 6-chamber revolving mortar + coolant hoses + gyro collar + ladder sight
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.42)),
      gunMetal,
    );
    frame.position.set(0, 0.06, -0.12);
    gunBody.add(frame);

    addGripAndStock(-0.135, 0.12, true);

    // Rotary 6-cell drum
    energySpinner.position.set(0, -0.02, -0.16);
    const drumHull = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.19, 12)),
      shellMat,
    );
    drumHull.rotation.x = Math.PI / 2;
    energySpinner.add(drumHull);

    const orbGeo = trackGeo(new THREE.SphereGeometry(0.032, 10, 10));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(orbGeo, energyCoreMat);
      orb.position.set(Math.cos(a) * 0.078, Math.sin(a) * 0.078, -0.095);
      energySpinner.add(orb);
    }

    // Twin Coolant Hoses flanking the mortar frame
    for (const side of [-1, 1]) {
      const hose = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.11, 0.015, 8, 14, Math.PI * 0.72)),
        trimMat,
      );
      hose.rotation.y = Math.PI / 2;
      hose.position.set(side * 0.088, 0.01, -0.34);
      gunBody.add(hose);
    }

    const mainTube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.078, 0.078, 0.44, 16)),
      accentMat,
    );
    mainTube.rotation.x = Math.PI / 2;
    mainTube.position.set(0, 0.035, -0.45);
    gunBody.add(mainTube);

    // Animated Gyroscope Collar around barrel
    const gyroRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.112, 0.012, 8, 20)),
      energyCoreMat,
    );
    gyroRing.position.set(0, 0.035, -0.52);
    gunBody.add(gyroRing);
    registerAnimated(gyroRing);

    const bell = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.078, 0.12, 16)),
      chromeMat,
    );
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.035, -0.69);
    gunBody.add(bell);

    addWeaponOptic(-0.04, 'ladder');
    muzzleZ = -0.8;
    muzzleY = 0.035;
  } else if (weaponId === 'gatling') {
    // NOVA GATLING: 4-barrel rotor + side feed chute + holo box sight + orbiting halo fins
    const driveBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.165, 0.165, 0.34)),
      shellMat,
    );
    driveBox.position.set(0, 0.01, -0.06);
    gunBody.add(driveBox);

    const topHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.04, 0.24)),
      accentMat,
    );
    topHandle.position.set(0, 0.11, -0.06);
    gunBody.add(topHandle);

    // Side Ammo Feed Chute + glowing belt link
    const chute = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.085, 0.09, 0.18)),
      gunMetal,
    );
    chute.position.set(-0.115, -0.02, -0.08);
    chute.rotation.z = 0.28;
    const beltGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.025, 0.05, 0.14)),
      energyCoreMat,
    );
    beltGlow.position.set(-0.135, -0.03, -0.08);
    gunBody.add(chute, beltGlow);

    addGripAndStock(-0.145, 0.1, false);

    // Spinning 4-barrel assembly
    energySpinner.position.set(0, 0.015, -0.49);
    const barrelGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.58, 10));
    barrelGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(barrelGeo, i % 2 === 0 ? gunMetal : chromeMat);
      b.position.set(Math.cos(a) * 0.054, Math.sin(a) * 0.054, 0);
      energySpinner.add(b);
    }

    const clampA = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 14)),
      accentMat,
    );
    clampA.rotation.x = Math.PI / 2;
    clampA.position.z = 0.13;
    const clampB = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.05, 14)),
      energyCoreMat,
    );
    clampB.rotation.x = Math.PI / 2;
    clampB.position.z = -0.19;
    energySpinner.add(clampA, clampB);

    // Orbiting Halo Fins around front shroud (Legendary/Mythic animation!)
    const haloRing = new THREE.Group();
    haloRing.position.set(0, 0.015, -0.58);
    for (let h = 0; h < 3; h++) {
      const ang = (h / 3) * Math.PI * 2;
      const fin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.024, 0.016, 0.16)),
        trimMat,
      );
      fin.position.set(Math.cos(ang) * 0.115, Math.sin(ang) * 0.115, 0);
      fin.rotation.z = ang + Math.PI / 2;
      haloRing.add(fin);
    }
    gunBody.add(haloRing);
    registerAnimated(haloRing);

    addWeaponOptic(-0.04, 'holo');
    muzzleZ = -0.82;
    muzzleY = 0.015;
  } else {
    // PULSE CARBINE: Beveled chassis + 2.0x ACOG + Angled Foregrip + Side Laser Pod + Charging Bolt
    const chassisShape = new THREE.Shape();
    chassisShape.moveTo(-0.24, -0.065);
    chassisShape.lineTo(0.28, -0.055);
    chassisShape.lineTo(0.36, -0.015);
    chassisShape.lineTo(0.32, 0.075);
    chassisShape.lineTo(0.14, 0.092);
    chassisShape.lineTo(-0.2, 0.092);
    chassisShape.lineTo(-0.26, 0.04);
    chassisShape.closePath();

    const receiverGeo = trackGeo(
      new THREE.ExtrudeGeometry(chassisShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.012,
        bevelSegments: 2,
      }),
    );
    receiverGeo.center();
    receiverGeo.rotateY(Math.PI / 2);

    const receiver = new THREE.Mesh(receiverGeo, shellMat);
    receiver.position.set(0, 0.01, -0.1);
    gunBody.add(receiver);

    const shroudShape = new THREE.Shape();
    shroudShape.moveTo(-0.18, 0);
    shroudShape.lineTo(0.26, 0);
    shroudShape.lineTo(0.22, 0.058);
    shroudShape.lineTo(-0.14, 0.058);
    shroudShape.closePath();

    const shroudGeo = trackGeo(
      new THREE.ExtrudeGeometry(shroudShape, {
        depth: 0.124,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      }),
    );
    shroudGeo.center();
    shroudGeo.rotateY(Math.PI / 2);

    const topShroud = new THREE.Mesh(shroudGeo, accentMat);
    topShroud.position.set(0, 0.095, -0.09);
    gunBody.add(topShroud);

    addGripAndStock(-0.145, 0.11, true);

    // Angled Foregrip under handguard
    const angledGrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.15)),
      gunMetal,
    );
    angledGrip.position.set(0, -0.068, -0.32);
    angledGrip.rotation.x = -0.36;
    gunBody.add(angledGrip);

    // Curved Energy Magazine
    const mag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.056, 0.16, 0.08)),
      gunMetal,
    );
    mag.position.set(0, -0.125, -0.14);
    mag.rotation.x = -0.18;
    const magWindow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.062, 0.1, 0.025)),
      energyCoreMat,
    );
    magWindow.position.set(0, -0.13, -0.14);
    magWindow.rotation.x = -0.18;
    gunBody.add(mag, magWindow);

    // Side Laser Sight Module on Left Handguard Rail
    const laserPod = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.042, 0.15)),
      gunMetal,
    );
    laserPod.position.set(-0.088, 0.032, -0.36);
    const laserLens = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.012, 8, 8)),
      energyCoreMat,
    );
    laserLens.position.set(-0.088, 0.032, -0.44);
    gunBody.add(laserPod, laserLens);

    // Reciprocating Charging Bolt Handle
    const chargingBolt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.04, 0.022, 0.055)),
      trimMat,
    );
    boltRestZ = -0.12;
    chargingBolt.position.set(-0.072, 0.072, boltRestZ);
    gunBody.add(chargingBolt);
    boltActionPart = chargingBolt;

    const sideRailGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.055, 0.42));
    const energyStripGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.016, 0.28));
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(sideRailGeo, gunMetal);
      rail.position.set(side * 0.078, 0.025, -0.36);
      gunBody.add(rail);

      const strip = new THREE.Mesh(energyStripGeo, energyCoreMat);
      strip.position.set(side * 0.073, 0.048, -0.11);
      gunBody.add(strip);
      registerAnimated(strip);
    }

    const canister = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 14)),
      energyCoreMat,
    );
    canister.rotation.x = Math.PI / 2;
    canister.position.set(0, 0.028, -0.28);
    gunBody.add(canister);

    energySpinner.position.set(0, 0.028, -0.32);
    const coilGeo = trackGeo(new THREE.TorusGeometry(0.054, 0.009, 8, 18));
    for (let c = -1; c <= 1; c++) {
      const coil = new THREE.Mesh(coilGeo, c === 0 ? energyCoreMat : chromeMat);
      coil.position.z = c * 0.075;
      energySpinner.add(coil);
    }

    const barrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.34, 14)),
      gunMetal,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.49);
    gunBody.add(barrel);

    // Tri-Prong Flash Hider
    const muzzleCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.054, 0.042, 0.085, 12)),
      accentMat,
    );
    muzzleCollar.rotation.x = Math.PI / 2;
    muzzleCollar.position.set(0, 0.028, -0.64);
    gunBody.add(muzzleCollar);

    addWeaponOptic(-0.06, 'acog');
    muzzleZ = -0.74;
  }

  // Additive Muzzle Flash Star
  const muzzleFlash = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.145, 0)),
    muzzleMat,
  );
  muzzleFlash.position.set(0, muzzleY, muzzleZ - 0.03);
  muzzleFlash.scale.set(1.25, 1.25, 2.4);
  muzzleFlash.visible = false;
  gunBody.add(muzzleFlash);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, muzzleY, muzzleZ);
  gunBody.add(muzzlePoint);

  if (isPreview) {
    // Center the weapon mesh cleanly inside gunBody so turntable rotates around weapon midpoint
    gunBody.position.set(0, -0.02, 0.25);
    root.scale.setScalar(2.05);
  } else {
    root.position.set(0.28, -0.25, -0.42);
  }

  let currentSkinId: WeaponSkinId = initialSkinId;

  const applySkin = (skinId: WeaponSkinId) => {
    currentSkinId = skinId;
    const style =
      WEAPON_SKIN_MAP[skinId] ?? WEAPON_SKIN_MAP[WEAPON_MAP[weaponId].defaultSkinId];
    shellMat.color.setHex(style.baseHex);
    shellMat.metalness = style.metalness;
    shellMat.roughness = style.roughness;
    accentMat.color.setHex(style.accentHex);
    trimMat.color.setHex(style.trimHex);
    energyCoreMat.color.setHex(style.energyHex);
    energyCoreMat.emissive.setHex(style.energyHex);
    muzzleMat.color.setHex(style.energyHex);
    lensMat.color.setHex(style.energyHex);
    lensMat.emissive.setHex(style.energyHex);
  };

  applySkin(initialSkinId);

  const updateAnimation = (
    dt: number,
    elapsed: number,
    firePulse: number,
    spinSpeed: number,
    isReloading: boolean,
  ) => {
    const skinSpec =
      WEAPON_SKIN_MAP[currentSkinId] ?? WEAPON_SKIN_MAP[WEAPON_MAP[weaponId].defaultSkinId];
    const hasTierAnim = RARITY_META[skinSpec.rarity].hasAnimation;

    // 1. Core Spinner / Drum / Barrel Rotor
    const rotorRate =
      weaponId === 'launcher'
        ? firePulse * 6.5 + (hasTierAnim ? 0.55 : 0.0)
        : spinSpeed;
    energySpinner.rotation.z += dt * rotorRate;

    // 2. Bolt / Pump Action Kickback
    if (boltActionPart) {
      const slideBack = Math.sin(Math.min(1, firePulse) * Math.PI);
      const travel = weaponId === 'shotgun' ? 0.14 : 0.065;
      boltActionPart.position.z = boltRestZ + slideBack * travel;
    }

    // 3. Higher-Tier Skin Unique Animations (Epic, Legendary, Mythic)
    if (hasTierAnim) {
      const tier = skinSpec.rarity;
      const wave = Math.sin(elapsed * (tier === 'mythic' ? 5.2 : 3.4));
      const wave2 = Math.cos(elapsed * 4.0);

      if (tier === 'mythic') {
        // Chromatic core shift between energyHex and trimHex
        _baseEnergyColor.setHex(skinSpec.energyHex);
        _trimColor.setHex(skinSpec.trimHex);
        _pulseColor.lerpColors(_baseEnergyColor, _trimColor, (wave + 1) * 0.5);
        energyCoreMat.color.copy(_pulseColor);
        energyCoreMat.emissive.copy(_pulseColor);
        energyCoreMat.emissiveIntensity = 1.9 + wave * 0.9 + firePulse * 1.4;
      } else {
        energyCoreMat.emissiveIntensity =
          (tier === 'legendary' ? 1.85 : 1.55) + wave * 0.65 + firePulse * 1.1;
      }

      if (weaponId === 'railgun') {
        // Levitating magnetic rail fins breathe outward & vertically
        animatedParts.forEach((part, idx) => {
          const rest = animatedRest[idx];
          const side = idx === 0 ? -1 : 1;
          part.position.x = rest.x + side * (0.008 + wave * 0.009 + firePulse * 0.015);
          part.position.y = rest.y + (idx === 0 ? wave2 : -wave2) * 0.008;
        });
      } else if (weaponId === 'gatling') {
        // Orbiting halo shroud spins smoothly
        animatedParts.forEach((part) => {
          part.rotation.z -= dt * (tier === 'mythic' ? 3.8 : 2.1);
        });
      } else if (weaponId === 'launcher') {
        // Gyroscope collar tilts smoothly
        animatedParts.forEach((part, idx) => {
          const rest = animatedRest[idx];
          part.rotation.x = rest.rx + Math.sin(elapsed * 3.1) * 0.25;
          part.rotation.y = rest.ry + Math.cos(elapsed * 2.4) * 0.25;
        });
      } else if (weaponId === 'smg') {
        // Twin drum coils pulse & rotate
        animatedParts.forEach((part, idx) => {
          const rest = animatedRest[idx];
          part.position.x = rest.x + (idx === 0 ? -1 : 1) * Math.max(0, wave) * 0.01;
        });
      } else if (weaponId === 'shotgun') {
        animatedParts.forEach((part, idx) => {
          const rest = animatedRest[idx];
          part.position.y = rest.y + wave * 0.004;
        });
      } else {
        animatedParts.forEach((part, idx) => {
          const rest = animatedRest[idx];
          part.position.y = rest.y + wave * 0.003;
        });
      }
    } else {
      energyCoreMat.emissiveIntensity = isReloading ? 0.55 : 1.5 + firePulse * 1.1;
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  };

  return {
    weaponId,
    root,
    gunBody,
    energySpinner,
    boltActionPart,
    animatedParts,
    muzzleFlash,
    muzzlePoint,
    energyCoreMat,
    applySkin,
    updateAnimation,
    dispose,
  };
}

export function createFirstPersonWeapon(
  weaponId: WeaponId = 'carbine',
  initialSkinId?: WeaponSkinId,
): ViewmodelWeaponRig {
  const skinId = initialSkinId ?? WEAPON_MAP[weaponId].defaultSkinId;
  return buildDetailedWeaponRig(weaponId, skinId, false);
}

export function createWeaponPreviewRig(
  weaponId: WeaponId = 'carbine',
  initialSkinId?: WeaponSkinId,
): ViewmodelWeaponRig {
  const skinId = initialSkinId ?? WEAPON_MAP[weaponId].defaultSkinId;
  return buildDetailedWeaponRig(weaponId, skinId, true);
}
