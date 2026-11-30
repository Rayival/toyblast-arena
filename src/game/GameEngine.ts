import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SoundEngine } from '../audio/SoundEngine';
import {
  CharacterId,
  Difficulty,
  EmoteContext,
  EmoteId,
  GamePhase,
  GameSettings,
  HudSnapshot,
  KillFeedEntry,
  KillFeedKind,
  LobbySection,
  MatchResult,
  MinimapObstacle,
  StreakToast,
  Team,
  TimeOfDay,
  WeaponId,
  WeaponSkinId,
} from '../types/game';
import { CHARACTER_MAP } from '../utils/characters';
import { createEmoteBubbleTexture, EMOTE_CATALOG } from '../utils/emotes';
import { calculateMatchCoinReward } from '../utils/progression';
import { getSkinsForWeapon, WEAPON_MAP } from '../utils/weapons';
import {
  ArenaData,
  buildArena,
  getSupportHeightAt,
  raycastArenaObstacles,
  resolveHorizontalCollision,
} from './ArenaBuilder';
import {
  CartoonHumanRig,
  createCartoonHumanModel,
  createFirstPersonWeapon,
  createWeaponPreviewRig,
  ViewmodelWeaponRig,
} from './CharacterFactory';

const TARGET_SCORE = 25;
const MATCH_DURATION = 300; // 5 minutes
const RESPAWN_DURATION = 3.0;
const PLAYER_RADIUS = 0.48;
const PLAYER_HEIGHT = 1.75;
const PLAYER_EYE_HEIGHT = 1.54;
const PLAYER_CROUCH_HEIGHT = 1.15;
const PLAYER_CROUCH_EYE_HEIGHT = 0.94;
const BOT_RADIUS = 0.5;
const BOT_HEIGHT = 1.8;

const BLUE_BOT_SPECS: Array<{ charId: CharacterId; label: string; weapon: WeaponId }> = [
  { charId: 'nadia', label: 'Nadia · B1', weapon: 'smg' },
  { charId: 'leo', label: 'Leo · B2', weapon: 'shotgun' },
  { charId: 'mei', label: 'Mei · B3', weapon: 'carbine' },
];
const RED_BOT_SPECS: Array<{ charId: CharacterId; label: string; weapon: WeaponId }> = [
  { charId: 'marco', label: 'Marco · R1', weapon: 'carbine' },
  { charId: 'rowan', label: 'Rowan · R2', weapon: 'launcher' },
  { charId: 'nadia', label: 'Nadia · R3', weapon: 'smg' },
  { charId: 'leo', label: 'Leo · R4', weapon: 'shotgun' },
];

interface BotEntity {
  id: string;
  name: string;
  team: Team;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  isDead: boolean;
  respawnTimer: number;
  spawnShield: number;
  fireCooldown: number;
  strafeDir: number;
  strafeTimer: number;
  waypointIdx: number;
  waypointTimer: number;
  walkPhase: number;
  hitFlashTimer: number;
  recoilOffset: number;
  reactionTimer: number;
  wasGrounded: boolean;
  prevVelY: number;
  squashScale: number;
  squashVel: number;
  leanPitch: number;
  leanRoll: number;
  torsoTwistYaw: number;
  aimPitch: number;
  activeEmote: EmoteId | null;
  emoteTimer: number;
  weaponId: WeaponId;
  rig: CartoonHumanRig;
}

interface ProjectileItem {
  active: boolean;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  team: Team;
  ownerId: string;
  ownerName: string;
  damage: number;
  splashRadius: number;
  life: number;
}

interface ParticleItem {
  active: boolean;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface EngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onMatchEnd: (result: MatchResult) => void;
  onTimeOfDayChange?: (timeOfDay: TimeOfDay) => void;
}

interface TimeOfDayConfig {
  skyColor: THREE.Color;
  skyHorizon: THREE.Color;
  skyZenith: THREE.Color;
  sunGlowColor: THREE.Color;
  cloudTint: THREE.Color;
  fogDensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  sunColor: THREE.Color;
  sunIntensity: number;
  sunPos: THREE.Vector3;
  rimColor: THREE.Color;
  rimIntensity: number;
  exposure: number;
  glowColor: THREE.Color;
  glowIntensity: number;
}

const TIME_OF_DAY_ORDER: TimeOfDay[] = ['day', 'sunset', 'night'];

const TIME_OF_DAY_PRESETS: Record<TimeOfDay, TimeOfDayConfig> = {
  day: {
    // Warm golden-hour horizon blending smoothly into rich twilight cerulean zenith
    skyColor: new THREE.Color(0xcfa99b),
    skyHorizon: new THREE.Color(0xfdba74),
    skyZenith: new THREE.Color(0x1d4ed8),
    sunGlowColor: new THREE.Color(0xffe4a0),
    cloudTint: new THREE.Color(0xfff1e0),
    fogDensity: 0.0068,
    hemiSky: new THREE.Color(0xbbe6ff),
    hemiGround: new THREE.Color(0x388e5c),
    hemiIntensity: 0.9,
    sunColor: new THREE.Color(0xfff0d4),
    sunIntensity: 1.8,
    sunPos: new THREE.Vector3(34, 34, 24),
    rimColor: new THREE.Color(0xc7d2fe),
    rimIntensity: 0.55,
    exposure: 1.06,
    glowColor: new THREE.Color(0x22d3ee),
    glowIntensity: 1.8,
  },
  sunset: {
    skyColor: new THREE.Color(0xd97757),
    skyHorizon: new THREE.Color(0xf97316),
    skyZenith: new THREE.Color(0x312e81),
    sunGlowColor: new THREE.Color(0xfbbf24),
    cloudTint: new THREE.Color(0xfecdd3),
    fogDensity: 0.0085,
    hemiSky: new THREE.Color(0xfdba74),
    hemiGround: new THREE.Color(0x6b2718),
    hemiIntensity: 0.82,
    sunColor: new THREE.Color(0xff8442),
    sunIntensity: 1.95,
    sunPos: new THREE.Vector3(-42, 18, 28),
    rimColor: new THREE.Color(0xa855f7),
    rimIntensity: 0.72,
    exposure: 1.04,
    glowColor: new THREE.Color(0xf59e0b),
    glowIntensity: 2.0,
  },
  night: {
    skyColor: new THREE.Color(0x111736),
    skyHorizon: new THREE.Color(0x1e1b4b),
    skyZenith: new THREE.Color(0x05091a),
    sunGlowColor: new THREE.Color(0x38bdf8),
    cloudTint: new THREE.Color(0x475569),
    fogDensity: 0.0105,
    hemiSky: new THREE.Color(0x38bdf8),
    hemiGround: new THREE.Color(0x1e1b4b),
    hemiIntensity: 0.74,
    sunColor: new THREE.Color(0x93c5fd),
    sunIntensity: 1.3,
    sunPos: new THREE.Vector3(22, 42, -26),
    rimColor: new THREE.Color(0xf43f5e),
    rimIntensity: 1.05,
    exposure: 1.18,
    glowColor: new THREE.Color(0x22d3ee),
    glowIntensity: 2.6,
  },
};

// Pre-allocated scratch math objects (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _dummy = new THREE.Object3D();

export class GameEngine {
  private container: HTMLElement;
  private sound: SoundEngine;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private skyColor: THREE.Color;
  private sceneFog: THREE.FogExp2;
  private skyDome: THREE.Mesh;
  private skyUniforms: {
    uHorizonColor: { value: THREE.Color };
    uZenithColor: { value: THREE.Color };
    uSunGlowColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
  private cloudInstancedMesh: THREE.InstancedMesh;
  private cloudMat: THREE.MeshStandardMaterial;
  private cloudStates: Array<{
    angle: number;
    radius: number;
    y: number;
    speed: number;
    sx: number;
    sy: number;
    sz: number;
  }> = [];
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private arena: ArenaData;
  private minimapObstacles: MinimapObstacle[] = [];
  private viewmodel: ViewmodelWeaponRig;
  private showcaseRig: CartoonHumanRig | null = null;
  private weaponPreviewRig: ViewmodelWeaponRig | null = null;
  private showcasePedestal: THREE.Mesh;
  private selectedCharacter: CharacterId = 'marco';
  private selectedWeapon: WeaponId = 'carbine';
  private selectedSkinId: WeaponSkinId = WEAPON_MAP.carbine.defaultSkinId;
  private lobbySection: LobbySection = 'play';
  private showcaseYawOffset = 0;
  private lobbyCamPos = new THREE.Vector3(3.2, 4.45, 4.3);
  private lobbyLookTarget = new THREE.Vector3(-0.85, 4.08, 0.65);

  private bots: BotEntity[] = [];
  private projectiles: ProjectileItem[] = [];
  private particles: ParticleItem[] = [];
  private sharedProjGeo: THREE.BufferGeometry;
  private sharedBlueProjMat: THREE.MeshBasicMaterial;
  private sharedRedProjMat: THREE.MeshBasicMaterial;
  private sharedParticleGeo: THREE.BufferGeometry;
  private sharedParticleMats: THREE.MeshBasicMaterial[] = [];

  private phase: GamePhase = 'lobby';
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsedTotal = 0;
  private lobbyAngle = 0.65;
  private timeOfDayIndex = 0;
  private hasStartedFirstRound = false;
  private roundNumber = 0;

  // FPS counter
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  // Player State
  private playerPos = new THREE.Vector3(0, 0, 26);
  private playerVel = new THREE.Vector3();
  private playerGrounded = true;
  private wasPlayerGrounded = true;
  private prevPlayerVelY = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private crouchToggle = false;
  private crouchBlend = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private smoothYaw = 0;
  private smoothPitch = 0;
  private playerHp = 100;
  private readonly playerMaxHp = 100;
  private playerDead = false;
  private playerRespawnTimer = 0;
  private playerSpawnShield = 0;

  // Weapon & Damped Second-Order Spring Feel State
  private ammo = WEAPON_MAP.carbine.magSize;
  private isReloading = false;
  private reloadTimer = 0;
  private fireCooldown = 0;
  private fireAnimPulse = 0;
  private bobPhase = 0;
  private bobAmount = 0;
  private swayX = 0;
  private swayXVel = 0;
  private swayY = 0;
  private swayYVel = 0;
  private recoilZ = 0;
  private recoilZVel = 0;
  private recoilPitch = 0;
  private recoilPitchVel = 0;
  private landingDipY = 0;
  private landingDipVel = 0;
  private cameraRoll = 0;
  private muzzleFlashTimer = 0;
  private cameraTrauma = 0;
  private damageFlash = 0;
  private hitmarkerTimer = 0;
  private hitmarkerIsKill = false;
  private crosshairSpread = 0;
  private isScoped = false;
  private scopeBlend = 0;
  private rightMouseDownTime = 0;
  private wasScopedOnDown = false;
  private spinnerSpeed = 1.6;

  // Match State
  private blueScore = 0;
  private redScore = 0;
  private matchTimeRemaining = MATCH_DURATION;
  private playerKills = 0;
  private playerDeaths = 0;
  private playerDoubleKills = 0;
  private playerTripleKills = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private killFeed: KillFeedEntry[] = [];
  private streakToasts: StreakToast[] = [];
  private killTrackers = new Map<
    string,
    { streak: number; multiCount: number; lastKillTime: number }
  >();
  private nextKillId = 1;
  private nextToastId = 1;
  private hudSyncTimer = 0;

  // Emotes State
  private emoteTextures = new Map<EmoteId, THREE.CanvasTexture>();
  private playerEmoteGeo: THREE.PlaneGeometry;
  private playerEmoteMat: THREE.MeshBasicMaterial;
  private playerEmoteMesh: THREE.Mesh;
  private emoteWheelOpen = false;
  private emoteContext: EmoteContext = 'default';
  private unlockingForEmote = false;
  private playerEmoteId: EmoteId | null = null;
  private playerEmoteTimer = 0;

  // Input State
  private keys: Record<string, boolean> = {};
  private mouseDown = false;
  private isPointerLocked = false;
  private mobileModeActive = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchFireDown = false;

  // Bound event listeners
  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseUpBound: (e: MouseEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onPointerLockChangeBound: () => void;
  private onBlurBound: () => void;

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks,
    initialLoadout?: { characterId: CharacterId; weaponId: WeaponId; skinId: WeaponSkinId },
  ) {
    this.container = container;
    this.sound = sound;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    if (initialLoadout) {
      this.selectedCharacter = initialLoadout.characterId;
      this.selectedWeapon = initialLoadout.weaponId;
      this.selectedSkinId = initialLoadout.skinId;
    }
    this.ammo = WEAPON_MAP[this.selectedWeapon].magSize;

    // 1. Software-WebGL Probe
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer Setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Gradient Sky Dome Shader, Stylized Clouds, FogExp2 & Environment
    this.scene = new THREE.Scene();
    const initialPreset = TIME_OF_DAY_PRESETS.day;
    this.skyColor = initialPreset.skyColor.clone();
    this.sceneFog = new THREE.FogExp2(
      initialPreset.skyColor.getHex(),
      initialPreset.fogDensity,
    );
    this.scene.fog = this.sceneFog;

    this.skyUniforms = {
      uHorizonColor: { value: initialPreset.skyHorizon.clone() },
      uZenithColor: { value: initialPreset.skyZenith.clone() },
      uSunGlowColor: { value: initialPreset.sunGlowColor.clone() },
      uSunDir: { value: initialPreset.sunPos.clone().normalize() },
    };
    const skyGeo = new THREE.SphereGeometry(175, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uHorizonColor;
        uniform vec3 uZenithColor;
        uniform vec3 uSunGlowColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.15 + 0.08, 0.0, 1.0);
          float zenithBlend = pow(h, 0.62);
          vec3 col = mix(uHorizonColor, uZenithColor, zenithBlend);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float halo = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 96.0) * 0.72;
          col += uSunGlowColor * halo;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Slow-drifting low-poly stylized clouds (InstancedMesh)
    const cloudGeo = new THREE.IcosahedronGeometry(1.0, 0);
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: initialPreset.cloudTint.clone(),
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
      fog: false,
    });
    const cloudCount = 26;
    this.cloudInstancedMesh = new THREE.InstancedMesh(cloudGeo, this.cloudMat, cloudCount);
    this.cloudInstancedMesh.frustumCulled = false;
    for (let i = 0; i < cloudCount; i++) {
      this.cloudStates.push({
        angle: (i / cloudCount) * Math.PI * 2 + (i % 3) * 0.25,
        radius: 56 + (i % 5) * 14,
        y: 28 + (i % 4) * 5.2,
        speed: 0.014 + (i % 4) * 0.004,
        sx: 5.5 + (i % 4) * 1.9,
        sy: 1.9 + (i % 3) * 0.55,
        sz: 3.4 + (i % 3) * 1.2,
      });
    }
    this.updateClouds(0);
    this.scene.add(this.cloudInstancedMesh);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmrem.dispose();

    // 4. Camera & Viewmodel Blaster
    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.08, 260);
    this.scene.add(this.camera);

    this.viewmodel = createFirstPersonWeapon(
      this.selectedWeapon,
      this.selectedSkinId,
    );
    this.viewmodel.root.visible = false;
    this.camera.add(this.viewmodel.root);

    // Lobby Turntable Pedestal on Central Tower Roof
    this.showcasePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.55, 0.22, 24),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.35,
        metalness: 0.5,
      }),
    );
    this.showcasePedestal.position.set(0, 3.11, 0);
    this.showcasePedestal.receiveShadow = true;
    this.scene.add(this.showcasePedestal);
    this.rebuildShowcaseActor();
    this.rebuildWeaponPreviewRig();

    // 5. Warm/Cool 3-Point Outdoor Lighting Rig (modulated by TimeOfDay)
    this.hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSky,
      initialPreset.hemiGround,
      initialPreset.hemiIntensity,
    );
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(
      initialPreset.sunColor,
      initialPreset.sunIntensity,
    );
    this.sunLight.position.copy(initialPreset.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 115;
    this.sunLight.shadow.camera.left = -38;
    this.sunLight.shadow.camera.right = 38;
    this.sunLight.shadow.camera.top = 38;
    this.sunLight.shadow.camera.bottom = -38;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(
      initialPreset.rimColor,
      initialPreset.rimIntensity,
    );
    this.rimLight.position.set(-25, 18, -28);
    this.scene.add(this.rimLight);

    // 6. Build Toy Paintball Arena
    this.arena = buildArena(this.renderer);
    this.scene.add(this.arena.group);
    this.minimapObstacles = this.arena.colliders
      .filter((c) => c.minY === 0)
      .map((c) => ({
        minX: c.minX,
        maxX: c.maxX,
        minZ: c.minZ,
        maxZ: c.maxZ,
        isTower: c.minX === -4.2 && c.maxX === 4.2 && c.minZ === -4.2 && c.maxZ === 4.2,
      }));

    // 7. Build 3 Blue Bots + 4 Red Bots (4v4 with Player)
    this.initBots();

    // 8. Pre-allocate Pooled Projectiles & Particle Bursts (HDR boost for selective bloom)
    this.sharedProjGeo = new THREE.CapsuleGeometry(0.11, 0.42, 4, 8);
    this.sharedProjGeo.rotateX(Math.PI / 2);
    this.sharedBlueProjMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x38bdf8).multiplyScalar(1.85),
    });
    this.sharedRedProjMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfb7185).multiplyScalar(1.85),
    });

    for (let i = 0; i < 80; i++) {
      const mesh = new THREE.Mesh(this.sharedProjGeo, this.sharedBlueProjMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        team: 'blue',
        ownerId: '',
        ownerName: '',
        damage: 20,
        splashRadius: 0,
        life: 0,
      });
    }

    this.sharedParticleGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const pColors = [0x38bdf8, 0xfb7185, 0xfacc15, 0xffffff];
    pColors.forEach((c) =>
      this.sharedParticleMats.push(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).multiplyScalar(1.6),
        }),
      ),
    );
    for (let i = 0; i < 140; i++) {
      const mesh = new THREE.Mesh(
        this.sharedParticleGeo,
        this.sharedParticleMats[i % this.sharedParticleMats.length],
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        active: false,
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.4,
      });
    }

    // 8b. Pre-generate Procedural 3D Emote Speech Bubble Textures & Player Beacon
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    (Object.keys(EMOTE_CATALOG) as EmoteId[]).forEach((id) => {
      this.emoteTextures.set(id, createEmoteBubbleTexture(id, maxAniso));
    });
    this.playerEmoteGeo = new THREE.PlaneGeometry(1.55, 0.68);
    this.playerEmoteMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.playerEmoteMesh = new THREE.Mesh(this.playerEmoteGeo, this.playerEmoteMat);
    this.playerEmoteMesh.visible = false;
    this.scene.add(this.playerEmoteMesh);

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.36, // subtle emissive bloom strength
        0.32, // tight glow radius
        0.9,  // high threshold so only emissives/HDR sparks bloom cleanly
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    // 9. Event Listeners
    this.onResizeBound = () => this.handleResize();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onMouseMoveBound = (e) => this.handleMouseMove(e);
    this.onMouseDownBound = (e) => this.handleMouseDown(e);
    this.onMouseUpBound = (e) => this.handleMouseUp(e);
    this.onContextMenuBound = (e) => {
      if (this.phase === 'playing') {
        e.preventDefault();
      }
    };
    this.onPointerLockChangeBound = () => this.handlePointerLockChange();
    this.onBlurBound = () => this.clearInputs();

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    window.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDownBound);

    this.resetLobbyShowcase();
    this.startLoop();
  }

  private rebuildShowcaseActor(): void {
    if (this.showcaseRig) {
      this.scene.remove(this.showcaseRig.root);
      this.showcaseRig.dispose();
      this.showcaseRig = null;
    }
    const rig = createCartoonHumanModel(
      this.selectedCharacter,
      'blue',
      this.selectedWeapon,
      this.selectedSkinId,
    );
    rig.root.position.set(0, 3.22, 0);
    rig.root.visible = this.phase === 'lobby' && this.lobbySection !== 'weapons';
    rig.healthBarGroup.visible = false;
    rig.emoteBubble.visible = false;
    this.scene.add(rig.root);
    this.showcaseRig = rig;
  }

  private rebuildWeaponPreviewRig(): void {
    if (this.weaponPreviewRig) {
      this.scene.remove(this.weaponPreviewRig.root);
      this.weaponPreviewRig.dispose();
      this.weaponPreviewRig = null;
    }
    const preview = createWeaponPreviewRig(this.selectedWeapon, this.selectedSkinId);
    preview.root.position.set(0, 4.02, 0);
    preview.root.visible = this.phase === 'lobby' && this.lobbySection === 'weapons';
    this.scene.add(preview.root);
    this.weaponPreviewRig = preview;
  }

  public setLobbySection(section: LobbySection): void {
    this.lobbySection = section;
    if (this.showcaseRig) {
      this.showcaseRig.root.visible =
        this.phase === 'lobby' && section !== 'weapons';
    }
    if (this.weaponPreviewRig) {
      this.weaponPreviewRig.root.visible =
        this.phase === 'lobby' && section === 'weapons';
    }
  }

  public rotateShowcase(deltaRad: number): void {
    this.showcaseYawOffset += deltaRad;
  }

  public setLoadout(
    characterId: CharacterId,
    weaponId: WeaponId,
    skinId: WeaponSkinId,
  ): void {
    const weaponChanged = this.selectedWeapon !== weaponId;
    const charChanged = this.selectedCharacter !== characterId;
    const skinChanged = this.selectedSkinId !== skinId;

    this.selectedCharacter = characterId;
    this.selectedWeapon = weaponId;
    this.selectedSkinId = skinId;

    if (weaponChanged) {
      this.camera.remove(this.viewmodel.root);
      this.viewmodel.dispose();
      this.viewmodel = createFirstPersonWeapon(weaponId, skinId);
      this.viewmodel.root.visible = this.phase === 'playing' && !this.playerDead;
      this.camera.add(this.viewmodel.root);
      this.ammo = WEAPON_MAP[weaponId].magSize;
      this.isReloading = false;
      this.reloadTimer = 0;
      this.rebuildWeaponPreviewRig();
    } else if (skinChanged) {
      this.viewmodel.applySkin(skinId);
      this.weaponPreviewRig?.applySkin(skinId);
    }

    if (charChanged || weaponChanged || skinChanged) {
      this.rebuildShowcaseActor();
    }
  }

  private initBots(): void {
    BLUE_BOT_SPECS.forEach((spec, idx) => {
      const spawn = this.arena.blueSpawns[idx + 1] ?? this.arena.blueSpawns[0];
      const skins = getSkinsForWeapon(spec.weapon);
      const botSkin = skins[idx % skins.length]?.id ?? WEAPON_MAP[spec.weapon].defaultSkinId;
      this.bots.push(
        this.createBot(
          `blue_${idx}`,
          spec.label,
          'blue',
          spec.charId,
          spec.weapon,
          botSkin,
          spawn,
          idx,
        ),
      );
    });
    RED_BOT_SPECS.forEach((spec, idx) => {
      const spawn = this.arena.redSpawns[idx] ?? this.arena.redSpawns[0];
      const skins = getSkinsForWeapon(spec.weapon);
      const botSkin =
        skins[(idx + 1) % skins.length]?.id ?? WEAPON_MAP[spec.weapon].defaultSkinId;
      this.bots.push(
        this.createBot(
          `red_${idx}`,
          spec.label,
          'red',
          spec.charId,
          spec.weapon,
          botSkin,
          spawn,
          idx + 4,
        ),
      );
    });
  }

  private createBot(
    id: string,
    name: string,
    team: Team,
    characterId: CharacterId,
    weaponId: WeaponId,
    weaponSkinId: WeaponSkinId,
    spawn: THREE.Vector3,
    wpOffset: number,
  ): BotEntity {
    const rig = createCartoonHumanModel(characterId, team, weaponId, weaponSkinId);
    rig.root.position.copy(spawn);
    this.scene.add(rig.root);

    return {
      id,
      name,
      team,
      pos: spawn.clone(),
      vel: new THREE.Vector3(),
      yaw: team === 'blue' ? Math.PI : 0,
      hp: 100,
      maxHp: 100,
      isDead: false,
      respawnTimer: 0,
      spawnShield: 0,
      fireCooldown: 0.3 + Math.random() * 0.4,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: 1 + Math.random() * 1.5,
      waypointIdx: wpOffset % this.arena.waypoints.length,
      waypointTimer: 2 + Math.random() * 2,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlashTimer: 0,
      recoilOffset: 0,
      reactionTimer: 0,
      wasGrounded: true,
      prevVelY: 0,
      squashScale: 1,
      squashVel: 0,
      leanPitch: 0,
      leanRoll: 0,
      torsoTwistYaw: 0,
      aimPitch: 0,
      activeEmote: null,
      emoteTimer: 0,
      weaponId,
      rig,
    };
  }

  private resetLobbyShowcase(): void {
    this.phase = 'lobby';
    this.viewmodel.root.visible = false;
    this.showcasePedestal.visible = true;
    if (this.showcaseRig) {
      this.showcaseRig.root.visible = this.lobbySection !== 'weapons';
    }
    if (this.weaponPreviewRig) {
      this.weaponPreviewRig.root.visible = this.lobbySection === 'weapons';
    }
    this.clearProjectilesAndParticles();
    this.bots.forEach((b, i) => {
      const spawns = b.team === 'blue' ? this.arena.blueSpawns : this.arena.redSpawns;
      const base = spawns[i % spawns.length];
      b.pos.copy(base);
      b.vel.set(0, 0, 0);
      b.hp = b.maxHp;
      b.isDead = false;
      b.rig.root.visible = true;
      b.rig.root.position.copy(b.pos);
      b.rig.healthBarGroup.visible = false;
    });
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
  }

  public getTimeOfDay(): TimeOfDay {
    return TIME_OF_DAY_ORDER[this.timeOfDayIndex];
  }

  public cycleTimeOfDay(): TimeOfDay {
    this.timeOfDayIndex = (this.timeOfDayIndex + 1) % TIME_OF_DAY_ORDER.length;
    const tod = this.getTimeOfDay();
    this.callbacks.onTimeOfDayChange?.(tod);
    return tod;
  }

  public startMatch(): void {
    this.sound.init();
    this.sound.startMusic();
    this.clearInputs();
    this.clearProjectilesAndParticles();

    // Shift time-of-day automatically between rounds (Day -> Sunset -> Neon Night)
    if (this.hasStartedFirstRound) {
      this.timeOfDayIndex = (this.timeOfDayIndex + 1) % TIME_OF_DAY_ORDER.length;
    } else {
      this.hasStartedFirstRound = true;
    }
    this.roundNumber++;
    this.callbacks.onTimeOfDayChange?.(this.getTimeOfDay());

    this.blueScore = 0;
    this.redScore = 0;
    this.matchTimeRemaining = MATCH_DURATION;
    this.playerKills = 0;
    this.playerDeaths = 0;
    this.playerDoubleKills = 0;
    this.playerTripleKills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.killFeed = [];
    this.streakToasts = [];
    this.killTrackers.clear();
    this.emoteWheelOpen = false;
    this.unlockingForEmote = false;
    this.playerEmoteId = null;
    this.playerEmoteTimer = 0;
    this.playerEmoteMesh.visible = false;
    this.crouchToggle = false;
    this.crouchBlend = 0;
    this.fireAnimPulse = 0;

    this.showcasePedestal.visible = false;
    if (this.showcaseRig) {
      this.showcaseRig.root.visible = false;
    }
    if (this.weaponPreviewRig) {
      this.weaponPreviewRig.root.visible = false;
    }

    // Spawn player at Blue Team home base
    this.spawnPlayer();

    // Reset all bots
    this.bots.forEach((b, i) => {
      const spawns = b.team === 'blue' ? this.arena.blueSpawns : this.arena.redSpawns;
      const sp = spawns[(i + 1) % spawns.length];
      b.pos.copy(sp);
      b.vel.set(0, 0, 0);
      b.hp = b.maxHp;
      b.isDead = false;
      b.respawnTimer = 0;
      b.spawnShield = 1.0;
      b.fireCooldown = 0.4 + Math.random() * 0.4;
      b.activeEmote = null;
      b.emoteTimer = 0;
      b.rig.emoteBubble.visible = false;
      b.rig.root.visible = true;
      b.rig.healthBarGroup.visible = true;
      b.rig.healthBarFill.scale.x = 1;
      b.rig.root.position.copy(b.pos);
    });

    this.phase = 'playing';
    this.viewmodel.root.visible = true;
    this.callbacks.onPhaseChange('playing');
    this.requestPointerLock();
    this.emitHud();
  }

  public resumeMatch(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.emoteWheelOpen = false;
    this.viewmodel.root.visible = true;
    this.callbacks.onPhaseChange('playing');
    this.requestPointerLock();
  }

  public pauseMatch(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.emoteWheelOpen = false;
    this.unlockingForEmote = false;
    this.clearInputs();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.callbacks.onPhaseChange('paused');
  }

  public returnToLobby(): void {
    this.clearInputs();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.resetLobbyShowcase();
    this.callbacks.onPhaseChange('lobby');
  }

  public setMobileMode(active: boolean): void {
    this.mobileModeActive = active;
    if (active) {
      this.mouseDown = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        this.unlockingForEmote = true;
        document.exitPointerLock();
      }
    } else {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchFireDown = false;
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
    if (this.touchMoveY > 0.84 && this.crouchToggle) {
      this.crouchToggle = false;
    }
  }

  public addTouchLook(deltaX: number, deltaY: number): void {
    if (this.phase !== 'playing' || this.playerDead || this.emoteWheelOpen) {
      return;
    }
    const zoomScale = THREE.MathUtils.lerp(1.0, 0.5, this.scopeBlend);
    const sens = 0.0044 * this.settings.mouseSensitivity * zoomScale;
    const invertSign = this.settings.invertY ? -1 : 1;
    this.targetYaw -= deltaX * sens;
    this.targetPitch -= deltaY * sens * invertSign;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, -1.42, 1.42);
  }

  public setTouchFire(firing: boolean): void {
    if (firing) {
      this.sound.init();
    }
    this.touchFireDown = firing;
  }

  public triggerTouchJump(): void {
    if (this.phase !== 'playing' || this.playerDead) return;
    this.sound.init();
    this.jumpBufferTimer = 0.14;
    this.crouchToggle = false;
  }

  public triggerTouchReload(): void {
    if (this.phase !== 'playing' || this.playerDead) return;
    this.sound.init();
    const maxMag = WEAPON_MAP[this.selectedWeapon].magSize;
    if (!this.isReloading && this.ammo < maxMag) {
      this.startReload();
    }
  }

  public triggerTouchScopeToggle(): void {
    if (this.phase !== 'playing' || this.playerDead || this.isReloading) return;
    this.sound.init();
    this.setScoped(!this.isScoped);
  }

  public triggerTouchCrouchToggle(): void {
    if (this.phase !== 'playing' || this.playerDead) return;
    this.sound.init();
    this.crouchToggle = !this.crouchToggle;
    this.sound.playCrouch(this.crouchToggle);
    this.emitHud();
  }

  public triggerTouchEmoteWheel(): void {
    if (this.phase !== 'playing' || this.playerDead) return;
    this.sound.init();
    if (this.emoteWheelOpen) {
      this.cancelEmoteWheel();
    } else {
      this.openEmoteWheel();
    }
  }

  public requestPointerLock(): void {
    if (this.phase !== 'playing' || this.mobileModeActive) return;
    try {
      this.renderer.domElement.requestPointerLock();
    } catch {
      // Ignore pointer lock rejection in automated/headless environments
    }
  }

  private spawnPlayer(): void {
    const sp =
      this.arena.blueSpawns[
        Math.floor(Math.random() * this.arena.blueSpawns.length)
      ];
    this.playerPos.copy(sp);
    this.playerVel.set(0, 0, 0);
    this.playerGrounded = true;
    this.wasPlayerGrounded = true;
    this.prevPlayerVelY = 0;
    this.landingDipY = 0;
    this.landingDipVel = 0;
    this.swayX = 0;
    this.swayXVel = 0;
    this.swayY = 0;
    this.swayYVel = 0;
    this.recoilZ = 0;
    this.recoilZVel = 0;
    this.recoilPitch = 0;
    this.recoilPitchVel = 0;
    this.cameraRoll = 0;
    this.targetYaw = 0; // Face toward -Z (enemy Red base & central tower)
    this.targetPitch = 0;
    this.smoothYaw = 0;
    this.smoothPitch = 0;
    this.playerHp = this.playerMaxHp;
    this.playerDead = false;
    this.playerRespawnTimer = 0;
    this.playerSpawnShield = 1.5;
    this.ammo = WEAPON_MAP[this.selectedWeapon].magSize;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.isScoped = false;
    this.scopeBlend = 0;
    this.crosshairSpread = 0;
    this.damageFlash = 0;
    this.viewmodel.root.visible = true;
  }

  private clearInputs(): void {
    this.keys = {};
    this.mouseDown = false;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchFireDown = false;
    this.isScoped = false;
    this.scopeBlend = 0;
    this.crosshairSpread = 0;
  }

  private clearProjectilesAndParticles(): void {
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const pt of this.particles) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.phase !== 'playing') return;
    this.keys[e.code] = true;

    if (
      e.code === 'KeyT' &&
      !e.repeat &&
      !this.playerDead &&
      !this.emoteWheelOpen
    ) {
      this.openEmoteWheel();
      e.preventDefault();
      return;
    }

    if (e.code === 'KeyC' && !e.repeat && !this.playerDead) {
      this.crouchToggle = !this.crouchToggle;
      this.sound.playCrouch(this.crouchToggle);
      this.emitHud();
    }
    if (e.code === 'Space') {
      this.jumpBufferTimer = 0.14;
      this.crouchToggle = false;
      e.preventDefault();
    }
    const maxMag = WEAPON_MAP[this.selectedWeapon].magSize;
    if (e.code === 'KeyR' && !this.isReloading && this.ammo < maxMag && !this.playerDead) {
      this.startReload();
    }
    if (e.code === 'Escape' && !this.emoteWheelOpen) {
      this.pauseMatch();
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys[e.code] = false;
  }

  private handleMouseMove(e: MouseEvent): void {
    if (
      this.phase !== 'playing' ||
      !this.isPointerLocked ||
      this.playerDead ||
      this.emoteWheelOpen
    ) {
      return;
    }
    const zoomScale = THREE.MathUtils.lerp(1.0, 0.5, this.scopeBlend);
    const sens = 0.0021 * this.settings.mouseSensitivity * zoomScale;
    const invertSign = this.settings.invertY ? -1 : 1;
    this.targetYaw -= e.movementX * sens;
    this.targetPitch -= e.movementY * sens * invertSign;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, -1.42, 1.42);
  }

  private setScoped(scoped: boolean, playSound = true): void {
    if (this.isScoped === scoped) return;
    this.isScoped = scoped;
    if (playSound) {
      this.sound.playScopeToggle(scoped);
    }
    this.emitHud();
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing' || this.emoteWheelOpen || this.mobileModeActive) {
      return;
    }
    this.sound.init();
    if (!this.isPointerLocked) {
      this.requestPointerLock();
    }
    if (e.button === 0) {
      this.mouseDown = true;
    } else if (e.button === 2) {
      e.preventDefault();
      if (!this.playerDead && !this.isReloading) {
        this.rightMouseDownTime = performance.now();
        this.wasScopedOnDown = this.isScoped;
        this.setScoped(!this.isScoped);
      }
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseDown = false;
    } else if (e.button === 2) {
      // Hybrid ADS: quick right-click toggles scope; holding >= 280ms acts as hold-to-scope
      if (
        !this.wasScopedOnDown &&
        this.isScoped &&
        performance.now() - this.rightMouseDownTime >= 280
      ) {
        this.setScoped(false);
      }
    }
  }

  private handlePointerLockChange(): void {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.isPointerLocked = locked;
    if (!locked && this.phase === 'playing') {
      if (this.unlockingForEmote) {
        this.unlockingForEmote = false;
      } else if (!this.emoteWheelOpen) {
        // Automatically pause cleanly when user presses ESC to release pointer lock
        this.pauseMatch();
      }
    }
    this.emitHud();
  }

  private detectEmoteContext(): EmoteContext {
    this.camera.getWorldDirection(_v1);
    _v2.copy(this.camera.position);

    let bestDot = 0.91;
    let bestTeam: Team | null = null;

    for (const bot of this.bots) {
      if (bot.isDead) continue;
      _v3.set(bot.pos.x, bot.pos.y + 1.15, bot.pos.z).sub(_v2);
      const dist = _v3.length();
      if (dist > 36 || dist < 0.5) continue;
      _v3.divideScalar(dist);
      const dot = _v1.dot(_v3);
      if (dot > bestDot) {
        const hit = raycastArenaObstacles(_v2, _v3, dist, this.arena);
        if (hit >= dist - 0.5) {
          bestDot = dot;
          bestTeam = bot.team;
        }
      }
    }

    if (bestTeam === 'red') return 'enemy';
    if (bestTeam === 'blue') return 'ally';
    if (this.playerHp <= 45) return 'low_hp';
    return 'default';
  }

  private openEmoteWheel(): void {
    this.emoteWheelOpen = true;
    this.mouseDown = false;
    this.setScoped(false, false);
    this.emoteContext = this.detectEmoteContext();
    if (document.pointerLockElement === this.renderer.domElement) {
      this.unlockingForEmote = true;
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public performEmote(id: EmoteId): void {
    this.emoteWheelOpen = false;
    this.unlockingForEmote = false;
    this.playerEmoteId = id;
    this.playerEmoteTimer = 3.0;

    const tex = this.emoteTextures.get(id);
    if (tex) {
      this.playerEmoteMat.map = tex;
      this.playerEmoteMat.needsUpdate = true;
      this.playerEmoteMesh.visible = true;
    }

    const def = EMOTE_CATALOG[id];
    this.sound.playEmote(def.category);

    // Nearby bots react visibly in the 3D arena
    for (const bot of this.bots) {
      if (bot.isDead) continue;
      const dist = bot.pos.distanceTo(this.playerPos);
      if (bot.team === 'blue' && dist < 26) {
        if (id === 'wave') {
          this.triggerBotEmote(bot, 'wave', 2.4);
        } else if (id === 'follow' || id === 'regroup' || id === 'backup' || id === 'push') {
          this.triggerBotEmote(bot, 'cheer', 2.4);
          bot.waypointTimer = 0.2;
        } else {
          this.triggerBotEmote(bot, id === 'dance' ? 'dance' : 'cheer', 2.4);
        }
      } else if (bot.team === 'red' && dist < 22) {
        if (id === 'wave') {
          this.triggerBotEmote(bot, 'wave', 2.0);
        } else if (id === 'taunt' || id === 'dance') {
          this.triggerBotEmote(bot, 'taunt', 2.0);
        }
      }
    }

    if (this.phase === 'playing') {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  public cancelEmoteWheel(): void {
    if (!this.emoteWheelOpen) return;
    this.emoteWheelOpen = false;
    this.unlockingForEmote = false;
    if (this.phase === 'playing') {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  private triggerBotEmote(bot: BotEntity, id: EmoteId, duration = 2.6): void {
    const tex = this.emoteTextures.get(id);
    if (!tex) return;
    bot.activeEmote = id;
    bot.emoteTimer = duration;
    bot.rig.emoteBubbleMat.map = tex;
    bot.rig.emoteBubbleMat.needsUpdate = true;
    bot.rig.emoteBubble.visible = true;
  }

  private startReload(): void {
    this.setScoped(false, false);
    this.isReloading = true;
    this.reloadTimer = WEAPON_MAP[this.selectedWeapon].reloadTime;
    this.sound.playReload();
  }

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.fpsAccum += rawDt;
      this.fpsFrames++;
      if (this.fpsAccum >= 0.4) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      this.update(dt);
      if (this.composer && !this.isSoftwareGl) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateClouds(dt: number): void {
    for (let i = 0; i < this.cloudStates.length; i++) {
      const c = this.cloudStates[i];
      c.angle += c.speed * dt;
      _dummy.position.set(
        Math.cos(c.angle) * c.radius,
        c.y + Math.sin(this.elapsedTotal * 0.45 + i) * 0.45,
        Math.sin(c.angle) * c.radius,
      );
      _dummy.rotation.set(0, -c.angle + 0.4, 0);
      _dummy.scale.set(c.sx, c.sy, c.sz);
      _dummy.updateMatrix();
      this.cloudInstancedMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudInstancedMesh.instanceMatrix.needsUpdate = true;
  }

  private update(dt: number): void {
    this.elapsedTotal += dt;
    this.updateLightingTransition(dt);
    this.updateClouds(dt);
    this.arena.update(dt, this.elapsedTotal);
    this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);

    if (this.phase === 'lobby') {
      this.updateLobbyPreview(dt);
      return;
    }

    if (this.phase === 'paused' || this.phase === 'ended') {
      return;
    }

    // Active Match Timer
    this.matchTimeRemaining = Math.max(0, this.matchTimeRemaining - dt);
    if (this.matchTimeRemaining <= 0) {
      const winner: Team = this.blueScore >= this.redScore ? 'blue' : 'red';
      this.finishMatch(winner);
      return;
    }

    this.updatePlayer(dt);
    this.updateBots(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);

    // Prune expired kill feed items (> 3s) and streak toasts (> 3s)
    const now = performance.now();
    if (this.killFeed.length > 0) {
      this.killFeed = this.killFeed.filter((k) => now - k.timestamp < 3000);
    }
    if (this.streakToasts.length > 0) {
      this.streakToasts = this.streakToasts.filter((t) => now - t.timestamp < 3000);
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateLobbyPreview(dt: number): void {
    this.lobbyAngle += dt * 0.28;

    const isWeapons = this.lobbySection === 'weapons';
    const isChars = this.lobbySection === 'characters';
    const camRadius = isWeapons ? 2.7 : isChars ? 4.45 : 5.4;
    const camHeight = isWeapons ? 4.24 : isChars ? 4.35 : 4.45;
    const lookHeight = isWeapons ? 4.02 : 4.08;
    const stageShift = isWeapons ? 0.58 : isChars ? 0.92 : 1.15;

    const orbitAngle = isWeapons ? 0.45 : this.lobbyAngle * 0.42;
    const camX = Math.sin(orbitAngle) * camRadius;
    const camZ = Math.cos(orbitAngle) * camRadius;

    _v1.set(-camX, 0, -camZ).normalize();
    _v2.set(0, 1, 0);
    _v3.crossVectors(_v1, _v2).normalize();

    this.lobbyCamPos.x = THREE.MathUtils.damp(this.lobbyCamPos.x, camX, 7, dt);
    this.lobbyCamPos.y = THREE.MathUtils.damp(this.lobbyCamPos.y, camHeight, 7, dt);
    this.lobbyCamPos.z = THREE.MathUtils.damp(this.lobbyCamPos.z, camZ, 7, dt);

    this.lobbyLookTarget.x = THREE.MathUtils.damp(
      this.lobbyLookTarget.x,
      -_v3.x * stageShift,
      7,
      dt,
    );
    this.lobbyLookTarget.y = THREE.MathUtils.damp(
      this.lobbyLookTarget.y,
      lookHeight,
      7,
      dt,
    );
    this.lobbyLookTarget.z = THREE.MathUtils.damp(
      this.lobbyLookTarget.z,
      -_v3.z * stageShift,
      7,
      dt,
    );

    this.camera.position.copy(this.lobbyCamPos);
    this.camera.lookAt(this.lobbyLookTarget);

    const targetFov = isWeapons ? 40 : 48;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.showcaseRig && this.showcaseRig.root.visible) {
      this.showcaseRig.root.rotation.y =
        Math.sin(this.lobbyAngle * 1.1) * 0.5 +
        this.lobbyAngle * 0.18 +
        this.showcaseYawOffset;
      this.showcaseRig.bodyPivot.position.y =
        0.22 + Math.sin(this.lobbyAngle * 4) * 0.018;
      this.showcaseRig.upperBodyPivot.position.y =
        0.46 + Math.sin(this.lobbyAngle * 5.2) * 0.01;
      this.showcaseRig.headPivot.rotation.y = Math.sin(this.lobbyAngle * 1.8) * 0.14;
      this.showcaseRig.headPivot.rotation.x = Math.sin(this.lobbyAngle * 2.5) * 0.03;
    }

    if (this.weaponPreviewRig && this.weaponPreviewRig.root.visible) {
      this.weaponPreviewRig.root.rotation.y =
        0.72 + Math.sin(this.lobbyAngle * 0.8) * 0.35 + this.showcaseYawOffset;
      this.weaponPreviewRig.root.rotation.x = Math.sin(this.lobbyAngle * 1.3) * 0.06;
      this.weaponPreviewRig.root.position.y =
        4.02 + Math.sin(this.lobbyAngle * 2.4) * 0.035;
      const previewSpin = this.selectedWeapon === 'gatling' ? 2.6 : 1.3;
      this.weaponPreviewRig.updateAnimation(
        dt,
        this.elapsedTotal,
        0,
        previewSpin,
        false,
      );
    }

    // Playful background competitors roaming below in the arena
    for (const bot of this.bots) {
      this.updateBotNavigation(bot, dt, false);
      this.animateBotRig(bot, dt);
    }
  }

  private updatePlayer(dt: number): void {
    // Respawn handling
    if (this.playerDead) {
      this.playerRespawnTimer -= dt;
      // Gently drift camera upwards while awaiting respawn
      this.camera.position.set(
        this.playerPos.x,
        this.playerPos.y + PLAYER_EYE_HEIGHT + 1.2,
        this.playerPos.z,
      );
      _euler.set(0.35, this.smoothYaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(_euler);

      if (this.playerRespawnTimer <= 0) {
        this.spawnPlayer();
        this.sound.playRespawn();
      }
      return;
    }

    if (this.playerSpawnShield > 0) {
      this.playerSpawnShield = Math.max(0, this.playerSpawnShield - dt);
    }

    // Smooth camera rotation damping
    const prevYaw = this.smoothYaw;
    const prevPitch = this.smoothPitch;
    this.smoothYaw = THREE.MathUtils.damp(this.smoothYaw, this.targetYaw, 30, dt);
    this.smoothPitch = THREE.MathUtils.damp(this.smoothPitch, this.targetPitch, 30, dt);

    // Movement Input (Keyboard + Mobile Analog Stick)
    const kbForward =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const kbStrafe =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const forwardIn = THREE.MathUtils.clamp(kbForward + this.touchMoveY, -1, 1);
    const strafeIn = THREE.MathUtils.clamp(kbStrafe + this.touchMoveX, -1, 1);

    const weaponSpec = WEAPON_MAP[this.selectedWeapon];
    const analogMag = Math.min(1, Math.hypot(forwardIn, strafeIn));
    const isMoving = analogMag > 0.04;
    const shiftHeld = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const touchFullSprint =
      this.touchMoveY > 0.84 && !this.crouchToggle && !this.isScoped;
    const wantsSprint = shiftHeld || touchFullSprint;
    if (shiftHeld && forwardIn > 0 && this.crouchToggle) {
      this.crouchToggle = false;
    }

    const wantsCrouch =
      !(wantsSprint && forwardIn > 0) &&
      (this.crouchToggle ||
        Boolean(this.keys['ControlLeft'] || this.keys['ControlRight']));
    const prevCrouched = this.crouchBlend > 0.35;
    this.crouchBlend = THREE.MathUtils.damp(
      this.crouchBlend,
      wantsCrouch ? 1 : 0,
      14,
      dt,
    );
    if ((this.crouchBlend > 0.35) !== prevCrouched) {
      this.hudSyncTimer = 0.05;
    }

    const isSprinting =
      !this.isScoped && !wantsCrouch && isMoving && forwardIn > 0 && wantsSprint;
    const crouchSpeedMult = THREE.MathUtils.lerp(1.0, 0.64, this.crouchBlend);
    const baseSpeed =
      (isSprinting ? 11.4 : 7.6) * weaponSpec.moveSpeedMult * crouchSpeedMult;
    const moveSpeed =
      (this.isScoped
        ? 5.2 * weaponSpec.moveSpeedMult * crouchSpeedMult
        : baseSpeed) * analogMag;

    // Forward & Right vectors on XZ plane from smoothYaw
    const sinY = Math.sin(this.smoothYaw);
    const cosY = Math.cos(this.smoothYaw);
    // Camera faces -Z at yaw=0: forward = (-sinY, 0, -cosY), right = (cosY, 0, -sinY)
    let wishX = -sinY * forwardIn + cosY * strafeIn;
    let wishZ = -cosY * forwardIn - sinY * strafeIn;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-4) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    const accel = this.playerGrounded ? 16 : 6;
    this.playerVel.x = THREE.MathUtils.damp(
      this.playerVel.x,
      wishX * moveSpeed,
      accel,
      dt,
    );
    this.playerVel.z = THREE.MathUtils.damp(
      this.playerVel.z,
      wishZ * moveSpeed,
      accel,
      dt,
    );

    // Coyote time + jump buffer
    if (this.playerGrounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVel.y = 8.9;
      this.playerGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.sound.playJump();
    }

    // Gravity & Integrate
    this.wasPlayerGrounded = this.playerGrounded;
    this.prevPlayerVelY = this.playerVel.y;
    this.playerVel.y -= 23.0 * dt;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;
    this.playerPos.y += this.playerVel.y * dt;

    const activePlayerHeight = THREE.MathUtils.lerp(
      PLAYER_HEIGHT,
      PLAYER_CROUCH_HEIGHT,
      this.crouchBlend,
    );
    resolveHorizontalCollision(
      this.playerPos,
      PLAYER_RADIUS,
      activePlayerHeight,
      this.arena,
    );

    const supportY = getSupportHeightAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y,
      PLAYER_RADIUS,
      this.arena,
    );
    if (this.playerPos.y <= supportY) {
      this.playerPos.y = supportY;
      this.playerVel.y = 0;
      this.playerGrounded = true;
    } else {
      this.playerGrounded = false;
    }

    // Trigger jump-pad boost when stepping onto an energized flank pad
    if (this.playerPos.y <= 0.4) {
      for (const jp of this.arena.jumpPads) {
        const jdx = this.playerPos.x - jp.x;
        const jdz = this.playerPos.z - jp.z;
        if (jdx * jdx + jdz * jdz <= jp.radius * jp.radius) {
          this.playerVel.y = jp.boostY;
          this.playerGrounded = false;
          this.crouchToggle = false;
          this.sound.playJump();
          break;
        }
      }
    }

    // Weighted landing dip spring impulse proportional to impact velocity
    if (!this.wasPlayerGrounded && this.playerGrounded && this.prevPlayerVelY < -3.2) {
      const impact = Math.min(1.0, Math.abs(this.prevPlayerVelY) / 14.5);
      this.landingDipVel -= impact * 2.55;
    }

    // Smooth Scope ADS Blend & Weapon-Specific FOV Easing
    const prevScopeBlend = this.scopeBlend;
    this.scopeBlend = THREE.MathUtils.damp(
      this.scopeBlend,
      this.isScoped ? 1 : 0,
      16,
      dt,
    );
    if (Math.abs(this.scopeBlend - prevScopeBlend) > 0.005) {
      this.hudSyncTimer = 0.05;
    }
    const baseFov = isSprinting ? 84 : 75;
    const targetFov = THREE.MathUtils.lerp(baseFov, weaponSpec.scopeFov, this.scopeBlend);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }

    // Weapon Reload & Firing
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = weaponSpec.magSize;
      }
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    const desktopFire = !this.mobileModeActive && this.mouseDown && this.isPointerLocked;
    const wantsFire = desktopFire || this.touchFireDown;
    if (wantsFire && !this.isReloading && this.fireCooldown <= 0) {
      if (this.ammo > 0) {
        this.firePlayerBlaster();
      } else {
        this.startReload();
      }
    }

    // Decaying trauma shake, damage flash, hitmarker
    this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 2.4);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
    this.fireAnimPulse = Math.max(0, this.fireAnimPulse - dt * 3.8);

    let shakePitch = 0;
    let shakeYaw = 0;
    let shakeRoll = 0;
    if (this.settings.screenShake && this.cameraTrauma > 0) {
      const s = this.cameraTrauma * this.cameraTrauma;
      shakePitch = (Math.random() - 0.5) * 0.055 * s;
      shakeYaw = (Math.random() - 0.5) * 0.055 * s;
      shakeRoll = (Math.random() - 0.5) * 0.045 * s;
    }

    // Apply Camera Position & Smoothed Rotation + Second-Order Springs (Bob, Landing Dip, Recoil, Look Lag)
    const speedRatio = Math.min(
      1,
      Math.hypot(this.playerVel.x, this.playerVel.z) / 11.4,
    );
    if (this.playerGrounded && speedRatio > 0.08) {
      this.bobPhase += dt * (isSprinting ? 14 : 10.5);
      this.bobAmount = THREE.MathUtils.damp(this.bobAmount, speedRatio, 10, dt);
    } else {
      this.bobAmount = THREE.MathUtils.damp(this.bobAmount, 0, 10, dt);
    }

    // Integrate damped harmonic springs (stiffness + damping)
    const dipAccel = -210 * this.landingDipY - 19 * this.landingDipVel;
    this.landingDipVel += dipAccel * dt;
    this.landingDipY = THREE.MathUtils.clamp(
      this.landingDipY + this.landingDipVel * dt,
      -0.22,
      0.12,
    );

    const recZAccel = -260 * this.recoilZ - 24 * this.recoilZVel;
    this.recoilZVel += recZAccel * dt;
    this.recoilZ += this.recoilZVel * dt;

    const recPAccel = -230 * this.recoilPitch - 21 * this.recoilPitchVel;
    this.recoilPitchVel += recPAccel * dt;
    this.recoilPitch += this.recoilPitchVel * dt;

    // Real-time dynamic crosshair spread (weapon base + continuous speed + air + crouch + recoil + ADS)
    const prevCrosshairSpread = this.crosshairSpread;
    const weaponBaseSpread = THREE.MathUtils.clamp(weaponSpec.spread * 240, 0, 8);
    const moveExpansion = speedRatio * 14.5 + (isSprinting ? 3.5 : 0);
    const airExpansion = this.playerGrounded ? 0 : 9.5;
    const recoilExpansion =
      Math.abs(this.recoilZ) * (this.isScoped ? 28 : 95) + this.fireAnimPulse * 4.5;
    const crouchTighten = THREE.MathUtils.lerp(1.0, 0.52, this.crouchBlend);
    const hipSpread =
      (weaponBaseSpread + moveExpansion + airExpansion + recoilExpansion) * crouchTighten;
    const adsTightenedSpread =
      -3.0 + Math.abs(this.recoilZ) * 28 + speedRatio * 2.2;
    const targetSpread = THREE.MathUtils.lerp(
      hipSpread,
      adsTightenedSpread,
      this.scopeBlend,
    );
    this.crosshairSpread = THREE.MathUtils.damp(
      this.crosshairSpread,
      targetSpread,
      16,
      dt,
    );
    if (Math.abs(this.crosshairSpread - prevCrosshairSpread) > 0.08) {
      this.hudSyncTimer = Math.max(this.hudSyncTimer, 0.032);
    }

    // Figure-eight Lissajous walk bobbing
    const headBobY =
      Math.sin(this.bobPhase * 2) *
      0.044 *
      this.bobAmount *
      (1 - this.crouchBlend * 0.45);
    const headBobX =
      Math.cos(this.bobPhase) *
      0.03 *
      this.bobAmount *
      (1 - this.crouchBlend * 0.45);
    const activeEyeHeight = THREE.MathUtils.lerp(
      PLAYER_EYE_HEIGHT,
      PLAYER_CROUCH_EYE_HEIGHT,
      this.crouchBlend,
    );

    this.cameraRoll = THREE.MathUtils.damp(
      this.cameraRoll,
      -strafeIn * 0.022 * (1 - this.scopeBlend * 0.8),
      10,
      dt,
    );

    this.camera.position.set(
      this.playerPos.x + headBobX,
      this.playerPos.y + activeEyeHeight + headBobY + this.landingDipY * 0.72,
      this.playerPos.z,
    );

    _euler.set(
      THREE.MathUtils.clamp(
        this.smoothPitch + this.recoilPitch + shakePitch + this.landingDipY * 0.14,
        -1.45,
        1.45,
      ),
      this.smoothYaw + shakeYaw,
      shakeRoll + this.cameraRoll,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(_euler);

    // Damped spring mouse-look sway lag + figure-8 weapon bob + weighted landing bounce
    const yawDelta = THREE.MathUtils.clamp((this.smoothYaw - prevYaw) * 1.55, -0.07, 0.07);
    const pitchDelta = THREE.MathUtils.clamp((this.smoothPitch - prevPitch) * 1.55, -0.07, 0.07);
    const swayXAccel = (yawDelta - this.swayX) * 220 - this.swayXVel * 20;
    this.swayXVel += swayXAccel * dt;
    this.swayX += this.swayXVel * dt;

    const swayYAccel = (pitchDelta - this.swayY) * 220 - this.swayYVel * 20;
    this.swayYVel += swayYAccel * dt;
    this.swayY += this.swayYVel * dt;

    const gunBobX = Math.cos(this.bobPhase) * 0.02 * this.bobAmount;
    const gunBobY = Math.sin(this.bobPhase * 2) * 0.015 * this.bobAmount;

    const reloadDip = this.isReloading
      ? Math.sin((1 - this.reloadTimer / weaponSpec.reloadTime) * Math.PI)
      : 0;

    // First-person Emote Viewmodel Gesture & Overhead World Beacon
    let emotePosX = 0;
    let emotePosY = 0;
    let emoteRotX = 0;
    let emoteRotY = 0;
    let emoteRotZ = 0;
    if (this.playerEmoteTimer > 0 && this.playerEmoteId) {
      this.playerEmoteTimer = Math.max(0, this.playerEmoteTimer - dt);
      const t = 3.0 - this.playerEmoteTimer;
      if (this.playerEmoteId === 'wave' || this.playerEmoteId === 'cheer') {
        emotePosY = Math.sin(t * 10) * 0.035;
        emoteRotZ = Math.sin(t * 11) * 0.28;
      } else if (this.playerEmoteId === 'dance') {
        emotePosY = Math.abs(Math.sin(t * 9)) * 0.045;
        emoteRotZ = Math.sin(t * 7) * 0.35;
        emoteRotY = t * Math.PI * 2;
      } else if (this.playerEmoteId === 'taunt') {
        emotePosX = Math.sin(t * 18) * 0.03;
        emoteRotZ = Math.cos(t * 18) * 0.22;
      } else {
        const pulse = Math.sin(Math.min(1, t * 3) * Math.PI);
        emotePosY = pulse * 0.03;
        emoteRotX = -pulse * 0.24;
      }

      this.playerEmoteMesh.position.set(
        this.playerPos.x,
        this.playerPos.y + 2.38 + Math.sin(t * 4) * 0.06,
        this.playerPos.z,
      );
      this.playerEmoteMesh.quaternion.copy(this.camera.quaternion);
      if (this.playerEmoteTimer <= 0) {
        this.playerEmoteId = null;
        this.playerEmoteMesh.visible = false;
      }
    }

    const adsDamp = 1 - this.scopeBlend * 0.84;
    const baseGunX = THREE.MathUtils.lerp(0.27, 0.0, this.scopeBlend) - this.crouchBlend * 0.015 * adsDamp;
    const baseGunY = THREE.MathUtils.lerp(-0.25, -0.192, this.scopeBlend) - this.crouchBlend * 0.022 * adsDamp;
    const baseGunZ = THREE.MathUtils.lerp(-0.42, -0.24, this.scopeBlend);

    this.viewmodel.root.position.set(
      baseGunX + (gunBobX + this.swayX * 0.55) * adsDamp + emotePosX,
      baseGunY - (gunBobY + this.swayY * 0.55) * adsDamp + this.landingDipY * 0.42 * adsDamp - reloadDip * 0.16 + emotePosY,
      baseGunZ + this.recoilZ,
    );
    this.viewmodel.gunBody.rotation.set(
      this.recoilPitch * (this.isScoped ? 1.1 : 2.2) + this.landingDipY * 0.45 * adsDamp - reloadDip * 0.65 + emoteRotX,
      this.swayX * 0.95 * adsDamp + emoteRotY,
      reloadDip * 0.45 + emoteRotZ + this.crouchBlend * 0.06 * adsDamp + this.cameraRoll * 1.4,
    );

    // Hide close-up 3D blaster once optical scope HUD overlay engages cleanly
    this.viewmodel.root.visible =
      !this.playerDead && (this.isReloading || this.scopeBlend <= 0.72);

    // Animate plasma accelerator turbine, bolt/pump kickback & higher-tier skin FX
    this.spinnerSpeed = THREE.MathUtils.damp(
      this.spinnerSpeed,
      this.isScoped ? 3.4 : 1.6,
      6,
      dt,
    );
    this.viewmodel.updateAnimation(
      dt,
      this.elapsedTotal,
      this.fireAnimPulse,
      this.spinnerSpeed,
      this.isReloading,
    );

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      this.viewmodel.muzzleFlash.visible =
        this.muzzleFlashTimer > 0 && this.viewmodel.root.visible;
      this.viewmodel.muzzleFlash.rotation.z += dt * 35;
    } else {
      this.viewmodel.muzzleFlash.visible = false;
    }
  }

  private firePlayerBlaster(): void {
    const spec = WEAPON_MAP[this.selectedWeapon];
    const playerProfile = CHARACTER_MAP[this.selectedCharacter];
    const playerName = `YOU (${playerProfile.name})`;

    this.ammo--;
    this.shotsFired++;
    this.fireCooldown = spec.fireCooldown;
    this.fireAnimPulse = 1.0;
    this.recoilZ = this.isScoped ? spec.recoilKick * 0.52 : spec.recoilKick;
    this.recoilPitch = this.isScoped ? spec.recoilPitch * 0.5 : spec.recoilPitch;
    this.spinnerSpeed = this.selectedWeapon === 'gatling' ? 24 : 14;
    this.muzzleFlashTimer = 0.045;
    if (this.settings.screenShake) {
      this.cameraTrauma = Math.min(
        0.52,
        this.cameraTrauma + (this.isScoped ? 0.07 : spec.recoilKick * 2.1),
      );
    }
    this.sound.playWeaponShot(this.selectedWeapon, true, 1);

    // Direction straight along camera center crosshair
    this.camera.getWorldDirection(_v1);

    // Aim point along ray to converge nicely from muzzle to crosshair target
    const hitDist = raycastArenaObstacles(this.camera.position, _v1, 96, this.arena);
    _v2
      .copy(this.camera.position)
      .addScaledVector(_v1, Math.min(hitDist, this.isScoped ? 90 : 44));

    if (this.scopeBlend > 0.72) {
      _v3.copy(this.camera.position).addScaledVector(_v1, 0.55);
      _v3.y -= 0.1;
    } else {
      this.viewmodel.muzzlePoint.getWorldPosition(_v3);
    }
    _v4.subVectors(_v2, _v3).normalize();

    const crouchSpreadMult = THREE.MathUtils.lerp(1.0, 0.55, this.crouchBlend);
    const spreadScale =
      (this.isScoped ? spec.spread * 0.35 : spec.spread) * crouchSpreadMult;
    const projSpeed = this.isScoped ? spec.projSpeed * 1.15 : spec.projSpeed;

    for (let p = 0; p < spec.pellets; p++) {
      const dir = _v4.clone();
      if (spreadScale > 0) {
        dir.x += (Math.random() - 0.5) * spreadScale * 2;
        dir.y += (Math.random() - 0.5) * spreadScale * 1.7;
        dir.z += (Math.random() - 0.5) * spreadScale * 2;
        dir.normalize();
      }
      this.spawnProjectile(
        _v3,
        dir,
        projSpeed,
        'blue',
        'player',
        playerName,
        spec.damage,
        spec.projRadius,
        spec.splashRadius,
      );
    }

    if (this.ammo <= 0) {
      this.startReload();
    }
  }

  private getDifficultyProfile(diff: Difficulty) {
    if (diff === 'easy') {
      return {
        fireInterval: 0.68,
        aimSpread: 0.135,
        strafeChance: 0.35,
        speed: 5.0,
        damage: 11,
        reactionDelay: 0.45,
      };
    }
    if (diff === 'hard') {
      return {
        fireInterval: 0.27,
        aimSpread: 0.032,
        strafeChance: 0.95,
        speed: 7.4,
        damage: 18,
        reactionDelay: 0.12,
      };
    }
    return {
      fireInterval: 0.44,
      aimSpread: 0.072,
      strafeChance: 0.72,
      speed: 6.3,
      damage: 14,
      reactionDelay: 0.25,
    };
  }

  private updateBots(dt: number): void {
    const profile = this.getDifficultyProfile(this.settings.difficulty);

    for (const bot of this.bots) {
      if (bot.isDead) {
        bot.respawnTimer -= dt;
        if (bot.respawnTimer <= 0) {
          this.respawnBot(bot);
        }
        continue;
      }

      if (bot.spawnShield > 0) {
        bot.spawnShield = Math.max(0, bot.spawnShield - dt);
      }

      if (bot.hitFlashTimer > 0) {
        bot.hitFlashTimer -= dt;
        if (bot.hitFlashTimer <= 0) {
          bot.rig.hitFlashMaterials.forEach((m) => m.emissive.setHex(0x000000));
        }
      }

      bot.recoilOffset = THREE.MathUtils.damp(bot.recoilOffset, 0, 14, dt);
      bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);

      // Find nearest visible opposing target
      const target = this.findBestTargetForBot(bot);

      if (target) {
        _v1.subVectors(target.pos, bot.pos);
        const horizDist = Math.hypot(_v1.x, _v1.z);
        const desiredYaw = Math.atan2(_v1.x, _v1.z);
        const yawDiff = Math.atan2(
          Math.sin(desiredYaw - bot.yaw),
          Math.cos(desiredYaw - bot.yaw),
        );
        bot.torsoTwistYaw = THREE.MathUtils.damp(
          bot.torsoTwistYaw,
          THREE.MathUtils.clamp(yawDiff, -0.55, 0.55),
          12,
          dt,
        );
        bot.aimPitch = THREE.MathUtils.damp(
          bot.aimPitch,
          THREE.MathUtils.clamp(Math.atan2(_v1.y, Math.max(1, horizDist)), -0.45, 0.45),
          10,
          dt,
        );
        bot.yaw = this.dampAngle(bot.yaw, desiredYaw, 8.5, dt);

        // Strafe & distance management
        bot.strafeTimer -= dt;
        if (bot.strafeTimer <= 0) {
          bot.strafeTimer = 0.8 + Math.random() * 1.4;
          if (Math.random() < profile.strafeChance) {
            bot.strafeDir = Math.random() > 0.5 ? 1 : -1;
          } else {
            bot.strafeDir = 0;
          }
        }

        const forwardMove = horizDist > 16 ? 1 : horizDist < 7 ? -0.6 : 0.1;
        const strafeMove = bot.strafeDir * profile.strafeChance;
        const sinY = Math.sin(bot.yaw);
        const cosY = Math.cos(bot.yaw);

        const moveX = sinY * forwardMove + cosY * strafeMove;
        const moveZ = cosY * forwardMove - sinY * strafeMove;
        this.applyBotMovement(bot, moveX, moveZ, profile.speed, dt);

        // Occasional jump dodge on Hard
        if (
          this.settings.difficulty === 'hard' &&
          Math.abs(bot.vel.y) < 0.05 &&
          Math.random() < dt * 0.45
        ) {
          bot.vel.y = 7.6;
        }

        // Reaction windup & firing
        bot.reactionTimer += dt;
        if (bot.reactionTimer >= profile.reactionDelay && bot.fireCooldown <= 0) {
          bot.fireCooldown = profile.fireInterval * (0.85 + Math.random() * 0.3);
          bot.recoilOffset = 0.14;

          bot.rig.muzzlePoint.getWorldPosition(_v2);
          // Aim at target chest height
          _v3.set(target.pos.x, target.pos.y + 1.15, target.pos.z);
          _v4.subVectors(_v3, _v2).normalize();

          // Apply difficulty-based spread
          _v4.x += (Math.random() - 0.5) * profile.aimSpread;
          _v4.y += (Math.random() - 0.5) * profile.aimSpread * 0.65;
          _v4.z += (Math.random() - 0.5) * profile.aimSpread;
          _v4.normalize();

          this.spawnProjectile(
            _v2,
            _v4,
            37,
            bot.team,
            bot.id,
            bot.name,
            profile.damage,
            0.11,
            0,
          );

          const distToPlayer = bot.pos.distanceTo(this.playerPos);
          const atten = THREE.MathUtils.clamp(1 - distToPlayer / 45, 0, 1);
          this.sound.playWeaponShot(bot.weaponId, false, atten);
        }
      } else {
        bot.reactionTimer = 0;
        bot.torsoTwistYaw = THREE.MathUtils.damp(bot.torsoTwistYaw, 0, 8, dt);
        bot.aimPitch = THREE.MathUtils.damp(bot.aimPitch, 0, 8, dt);
        this.updateBotNavigation(bot, dt, true);
      }

      this.animateBotRig(bot, dt);
    }
  }

  private findBestTargetForBot(
    bot: BotEntity,
  ): { id: string; pos: THREE.Vector3 } | null {
    let bestId = '';
    let bestPos: THREE.Vector3 | null = null;
    let bestDistSq = 42 * 42;

    // Eye origin of bot
    _v1.set(bot.pos.x, bot.pos.y + 1.35, bot.pos.z);

    // Check Player if bot is Red
    if (bot.team === 'red' && !this.playerDead) {
      const dx = this.playerPos.x - bot.pos.x;
      const dy = this.playerPos.y - bot.pos.y;
      const dz = this.playerPos.z - bot.pos.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        _v2.set(
          this.playerPos.x - _v1.x,
          this.playerPos.y + 1.25 - _v1.y,
          this.playerPos.z - _v1.z,
        );
        const dist = _v2.length();
        if (dist > 0.1) {
          _v2.divideScalar(dist);
          const hit = raycastArenaObstacles(_v1, _v2, dist, this.arena);
          if (hit >= dist - 0.35) {
            bestDistSq = dSq;
            bestId = 'player';
            bestPos = this.playerPos;
          }
        }
      }
    }

    // Check opposing bots
    for (const other of this.bots) {
      if (other.isDead || other.team === bot.team) continue;
      const dx = other.pos.x - bot.pos.x;
      const dy = other.pos.y - bot.pos.y;
      const dz = other.pos.z - bot.pos.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        _v2.set(
          other.pos.x - _v1.x,
          other.pos.y + 1.15 - _v1.y,
          other.pos.z - _v1.z,
        );
        const dist = _v2.length();
        if (dist > 0.1) {
          _v2.divideScalar(dist);
          const hit = raycastArenaObstacles(_v1, _v2, dist, this.arena);
          if (hit >= dist - 0.35) {
            bestDistSq = dSq;
            bestId = other.id;
            bestPos = other.pos;
          }
        }
      }
    }

    return bestPos ? { id: bestId, pos: bestPos } : null;
  }

  private updateBotNavigation(
    bot: BotEntity,
    dt: number,
    combatSpeed: boolean,
  ): void {
    const wps = this.arena.waypoints;
    const wp = wps[bot.waypointIdx % wps.length];
    const dx = wp.x - bot.pos.x;
    const dz = wp.z - bot.pos.z;
    const dist = Math.hypot(dx, dz);

    bot.waypointTimer -= dt;
    if (dist < 2.1 || bot.waypointTimer <= 0) {
      bot.waypointIdx = (bot.waypointIdx + 1 + Math.floor(Math.random() * 3)) % wps.length;
      bot.waypointTimer = 3.5 + Math.random() * 2.5;
    }

    const desiredYaw = Math.atan2(dx, dz);
    bot.yaw = this.dampAngle(bot.yaw, desiredYaw, 6, dt);

    // Whisker obstacle avoidance check
    _v1.set(bot.pos.x, bot.pos.y + 0.65, bot.pos.z);
    _v2.set(Math.sin(bot.yaw), 0, Math.cos(bot.yaw));
    const frontClear = raycastArenaObstacles(_v1, _v2, 2.4, this.arena);
    if (frontClear < 2.2) {
      // Steer left or right toward clearer whisker
      const leftYaw = bot.yaw + 0.7;
      const rightYaw = bot.yaw - 0.7;
      _v3.set(Math.sin(leftYaw), 0, Math.cos(leftYaw));
      const leftClear = raycastArenaObstacles(_v1, _v3, 3.0, this.arena);
      _v3.set(Math.sin(rightYaw), 0, Math.cos(rightYaw));
      const rightClear = raycastArenaObstacles(_v1, _v3, 3.0, this.arena);
      bot.yaw = leftClear >= rightClear ? leftYaw : rightYaw;
    }

    const speed = combatSpeed ? 5.8 : 4.2;
    this.applyBotMovement(bot, Math.sin(bot.yaw), Math.cos(bot.yaw), speed, dt);
  }

  private applyBotMovement(
    bot: BotEntity,
    dirX: number,
    dirZ: number,
    speed: number,
    dt: number,
  ): void {
    const len = Math.hypot(dirX, dirZ);
    const nx = len > 1e-4 ? dirX / len : 0;
    const nz = len > 1e-4 ? dirZ / len : 0;

    bot.vel.x = THREE.MathUtils.damp(bot.vel.x, nx * speed, 10, dt);
    bot.vel.z = THREE.MathUtils.damp(bot.vel.z, nz * speed, 10, dt);
    bot.prevVelY = bot.vel.y;
    bot.vel.y -= 22 * dt;

    bot.pos.x += bot.vel.x * dt;
    bot.pos.z += bot.vel.z * dt;
    bot.pos.y += bot.vel.y * dt;

    const hitWall = resolveHorizontalCollision(bot.pos, BOT_RADIUS, BOT_HEIGHT, this.arena);
    if (hitWall && Math.abs(bot.vel.y) < 0.05 && Math.random() < 0.12) {
      // Hop over low cover or unstick
      bot.vel.y = 7.4;
    }

    // Soft separation between bots so they don't stack
    for (const other of this.bots) {
      if (other === bot || other.isDead) continue;
      const sx = bot.pos.x - other.pos.x;
      const sz = bot.pos.z - other.pos.z;
      const dSq = sx * sx + sz * sz;
      const minDist = BOT_RADIUS * 2.1;
      if (dSq > 1e-4 && dSq < minDist * minDist) {
        const d = Math.sqrt(dSq);
        const push = (minDist - d) * 0.5;
        bot.pos.x += (sx / d) * push;
        bot.pos.z += (sz / d) * push;
      }
    }

    const supportY = getSupportHeightAt(
      bot.pos.x,
      bot.pos.z,
      bot.pos.y,
      BOT_RADIUS,
      this.arena,
    );
    const isNowGrounded = bot.pos.y <= supportY;
    if (isNowGrounded) {
      bot.pos.y = supportY;
      bot.vel.y = 0;
    }

    // Trigger jump-pad boost when stepping onto flank pads
    if (bot.pos.y <= 0.4) {
      for (const jp of this.arena.jumpPads) {
        const jdx = bot.pos.x - jp.x;
        const jdz = bot.pos.z - jp.z;
        if (jdx * jdx + jdz * jdz <= jp.radius * jp.radius) {
          bot.vel.y = jp.boostY;
          break;
        }
      }
    }

    // Cartoony jump stretch & landing squash impulses
    if (bot.wasGrounded && bot.vel.y > 4.2) {
      bot.squashScale = 1.18;
      bot.squashVel = 0.8;
    } else if (!bot.wasGrounded && isNowGrounded && bot.prevVelY < -3.0) {
      bot.squashScale = Math.max(0.76, 1.0 - Math.abs(bot.prevVelY) * 0.02);
      bot.squashVel = -1.1;
    }
    bot.wasGrounded = isNowGrounded;
  }

  private animateBotRig(bot: BotEntity, dt: number): void {
    bot.rig.root.position.copy(bot.pos);
    bot.rig.root.rotation.y = bot.yaw;

    // Squash-and-stretch spring recovery (volume-preserving X/Z compensation)
    const sqAccel = (1.0 - bot.squashScale) * 190 - bot.squashVel * 16;
    bot.squashVel += sqAccel * dt;
    bot.squashScale = THREE.MathUtils.clamp(bot.squashScale + bot.squashVel * dt, 0.72, 1.24);
    const invXz = 1 / Math.sqrt(Math.max(0.5, bot.squashScale));
    bot.rig.bodyPivot.scale.set(invXz, bot.squashScale, invXz);

    // Directional lean/tilt from velocity projected onto local forward & strafe axes
    const sinY = Math.sin(bot.yaw);
    const cosY = Math.cos(bot.yaw);
    const fwdVel = bot.vel.x * sinY + bot.vel.z * cosY;
    const rightVel = bot.vel.x * cosY - bot.vel.z * sinY;
    const horizSpeed = Math.hypot(bot.vel.x, bot.vel.z);

    bot.leanPitch = THREE.MathUtils.damp(
      bot.leanPitch,
      THREE.MathUtils.clamp(fwdVel * 0.022, -0.16, 0.16),
      10,
      dt,
    );
    bot.leanRoll = THREE.MathUtils.damp(
      bot.leanRoll,
      THREE.MathUtils.clamp(-rightVel * 0.028, -0.18, 0.18),
      10,
      dt,
    );

    if (horizSpeed > 0.45 && bot.wasGrounded) {
      bot.walkPhase += dt * horizSpeed * 2.25;
      const swing = Math.sin(bot.walkPhase);
      const liftL = Math.max(0, swing) * 0.055;
      const liftR = Math.max(0, -swing) * 0.055;
      bot.rig.leftFoot.position.y = 0.56 + liftL;
      bot.rig.leftFoot.position.z = swing * 0.06;
      bot.rig.leftFoot.rotation.x = -swing * 0.68;

      bot.rig.rightFoot.position.y = 0.56 + liftR;
      bot.rig.rightFoot.position.z = -swing * 0.06;
      bot.rig.rightFoot.rotation.x = swing * 0.68;

      bot.rig.bodyPivot.position.y = 0.22 + Math.abs(Math.cos(bot.walkPhase)) * 0.055;
      bot.rig.bodyPivot.rotation.set(
        bot.leanPitch,
        0,
        bot.leanRoll + swing * 0.04,
      );
    } else if (!bot.wasGrounded) {
      // Mid-air tuck pose
      bot.rig.leftFoot.position.y = THREE.MathUtils.damp(bot.rig.leftFoot.position.y, 0.6, 12, dt);
      bot.rig.leftFoot.rotation.x = THREE.MathUtils.damp(bot.rig.leftFoot.rotation.x, -0.35, 12, dt);
      bot.rig.rightFoot.position.y = THREE.MathUtils.damp(bot.rig.rightFoot.position.y, 0.54, 12, dt);
      bot.rig.rightFoot.rotation.x = THREE.MathUtils.damp(bot.rig.rightFoot.rotation.x, 0.28, 12, dt);
      bot.rig.bodyPivot.position.y = 0.22;
      bot.rig.bodyPivot.rotation.set(bot.leanPitch * 0.7, 0, bot.leanRoll * 0.8);
    } else {
      // Grounded breathing idle
      bot.walkPhase += dt * 3.1;
      bot.rig.leftFoot.position.y = THREE.MathUtils.damp(bot.rig.leftFoot.position.y, 0.56, 12, dt);
      bot.rig.leftFoot.position.z = THREE.MathUtils.damp(bot.rig.leftFoot.position.z, 0, 12, dt);
      bot.rig.leftFoot.rotation.x = THREE.MathUtils.damp(bot.rig.leftFoot.rotation.x, 0, 12, dt);
      bot.rig.rightFoot.position.y = THREE.MathUtils.damp(bot.rig.rightFoot.position.y, 0.56, 12, dt);
      bot.rig.rightFoot.position.z = THREE.MathUtils.damp(bot.rig.rightFoot.position.z, 0, 12, dt);
      bot.rig.rightFoot.rotation.x = THREE.MathUtils.damp(bot.rig.rightFoot.rotation.x, 0, 12, dt);
      bot.rig.bodyPivot.position.y = 0.22 + Math.sin(bot.walkPhase) * 0.015;
      bot.rig.bodyPivot.rotation.set(
        THREE.MathUtils.damp(bot.rig.bodyPivot.rotation.x, 0, 10, dt),
        0,
        THREE.MathUtils.damp(bot.rig.bodyPivot.rotation.z, 0, 10, dt),
      );
    }

    // Upper-body torso twist & breathing heave + two-handed weapon recoil sync
    const breathe = Math.sin(this.elapsedTotal * 3.2 + bot.walkPhase * 0.15) * 0.01;
    bot.rig.upperBodyPivot.position.y = 0.46 + breathe;
    bot.rig.upperBodyPivot.rotation.set(
      -bot.aimPitch * 0.35,
      bot.torsoTwistYaw,
      0,
    );
    bot.rig.headPivot.rotation.x = -bot.aimPitch * 0.55;

    bot.rig.rightArmPivot.position.z = 0.08 - bot.recoilOffset;
    bot.rig.rightArmPivot.rotation.x = -bot.aimPitch * 0.45 - bot.recoilOffset * 0.9;
    bot.rig.leftHand.position.y = 0.39 + breathe * 0.4;
    bot.rig.leftHand.position.z = 0.07 - bot.recoilOffset * 0.85;
    bot.rig.leftHand.rotation.set(-bot.aimPitch * 0.45 - bot.recoilOffset * 0.7, 0, 0);

    // Active 3D Bot Emote Gesture & Speech Bubble
    if (bot.emoteTimer > 0 && bot.activeEmote) {
      bot.emoteTimer = Math.max(0, bot.emoteTimer - dt);
      const t = 2.6 - bot.emoteTimer;

      if (bot.activeEmote === 'wave') {
        bot.rig.leftHand.rotation.z = 2.2 + Math.sin(t * 14) * 0.45;
      } else if (bot.activeEmote === 'dance') {
        bot.rig.root.rotation.y = bot.yaw + t * Math.PI * 3;
        bot.rig.bodyPivot.position.y = 0.22 + Math.abs(Math.sin(t * 10)) * 0.22;
        bot.rig.leftHand.rotation.z = 1.8 + Math.sin(t * 10) * 0.4;
      } else if (bot.activeEmote === 'taunt') {
        bot.rig.bodyPivot.rotation.z = Math.sin(t * 18) * 0.14;
        bot.rig.leftHand.rotation.x = -1.1;
      } else {
        bot.rig.leftHand.rotation.z = 2.0 + Math.sin(t * 8) * 0.2;
      }

      bot.rig.emoteBubble.position.y = 2.66 + Math.sin(t * 5) * 0.05;
      bot.rig.emoteBubble.quaternion.copy(this.camera.quaternion);

      if (bot.emoteTimer <= 0) {
        bot.activeEmote = null;
        bot.rig.emoteBubble.visible = false;
      }
    }

    // Billboard health bar toward active camera
    if (bot.rig.healthBarGroup.visible) {
      bot.rig.healthBarGroup.quaternion.copy(this.camera.quaternion);
    }
  }

  private respawnBot(bot: BotEntity): void {
    const spawns =
      bot.team === 'blue' ? this.arena.blueSpawns : this.arena.redSpawns;
    const sp = spawns[Math.floor(Math.random() * spawns.length)];
    bot.pos.copy(sp);
    bot.vel.set(0, 0, 0);
    bot.wasGrounded = true;
    bot.prevVelY = 0;
    bot.squashScale = 1;
    bot.squashVel = 0;
    bot.leanPitch = 0;
    bot.leanRoll = 0;
    bot.hp = bot.maxHp;
    bot.isDead = false;
    bot.spawnShield = 1.4;
    bot.rig.root.visible = true;
    bot.rig.healthBarFill.scale.x = 1;
    bot.rig.root.position.copy(bot.pos);
  }

  private spawnProjectile(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    team: Team,
    ownerId: string,
    ownerName: string,
    damage: number,
    projRadius = 0.11,
    splashRadius = 0,
  ): void {
    for (const p of this.projectiles) {
      if (!p.active) {
        p.active = true;
        p.pos.copy(origin);
        p.vel.copy(dir).multiplyScalar(speed);
        p.team = team;
        p.ownerId = ownerId;
        p.ownerName = ownerName;
        p.damage = damage;
        p.splashRadius = splashRadius;
        p.life = 1.65;

        p.mesh.material =
          team === 'blue' ? this.sharedBlueProjMat : this.sharedRedProjMat;
        const scale = projRadius / 0.11;
        p.mesh.scale.set(scale, scale, splashRadius > 0 ? scale * 0.65 : scale);
        p.mesh.position.copy(origin);
        _v1.copy(origin).add(dir);
        p.mesh.lookAt(_v1);
        p.mesh.visible = true;
        return;
      }
    }
  }

  private triggerSplashExplosion(
    center: THREE.Vector3,
    p: ProjectileItem,
    directHitBotId?: string,
  ): void {
    this.spawnParticleBurst(center, p.team, 24);
    const distToPlayer = center.distanceTo(this.playerPos);
    const atten = THREE.MathUtils.clamp(1 - distToPlayer / 45, 0.08, 1);
    this.sound.playWeaponExplosion(atten);

    for (const bot of this.bots) {
      if (bot.isDead || bot.team === p.team || bot.id === directHitBotId) continue;
      const dist = bot.pos.distanceTo(center);
      if (dist <= p.splashRadius) {
        const falloff = 1 - (dist / p.splashRadius) * 0.55;
        this.damageBot(
          bot,
          Math.round(p.damage * 0.72 * falloff),
          p.ownerId,
          p.ownerName,
          p.team,
        );
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      const stepDist = p.vel.length() * dt;
      _v1.copy(p.vel).normalize();

      // Check obstacle hit along segment
      const wallHit = raycastArenaObstacles(p.pos, _v1, stepDist, this.arena);
      if (wallHit < stepDist) {
        _v2.copy(p.pos).addScaledVector(_v1, wallHit);
        if (p.splashRadius > 0) {
          this.triggerSplashExplosion(_v2, p);
        } else {
          _v3.copy(_v1).negate();
          this.spawnParticleBurst(_v2, p.team, 6, _v3);
        }
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      // Advance position
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      // Check Bot Hitboxes
      let hitSomething = false;
      for (const bot of this.bots) {
        if (bot.isDead || bot.team === p.team) continue;
        const dx = p.pos.x - bot.pos.x;
        const dz = p.pos.z - bot.pos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq <= 0.62 * 0.62) {
          if (p.pos.y >= bot.pos.y && p.pos.y <= bot.pos.y + 1.95) {
            const isHeadshot =
              p.splashRadius === 0 &&
              p.pos.y >= bot.pos.y + 1.32 &&
              distSq <= 0.48 * 0.48;
            const hitDamage = isHeadshot
              ? Math.round(p.damage * 1.5)
              : p.damage;
            this.damageBot(
              bot,
              hitDamage,
              p.ownerId,
              p.ownerName,
              p.team,
              isHeadshot,
            );
            if (p.splashRadius > 0) {
              this.triggerSplashExplosion(p.pos, p, bot.id);
            } else {
              _v2.copy(p.vel).negate().normalize();
              this.spawnParticleBurst(p.pos, p.team, isHeadshot ? 16 : 12, _v2);
            }
            hitSomething = true;
            break;
          }
        }
      }
      if (hitSomething) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      // Check Player Hitbox (enemy red bolts only — lowers cleanly when crouched)
      if (p.team === 'red' && !this.playerDead && this.playerSpawnShield <= 0) {
        const dx = p.pos.x - this.playerPos.x;
        const dz = p.pos.z - this.playerPos.z;
        const distSq = dx * dx + dz * dz;
        const playerHitTop = THREE.MathUtils.lerp(1.85, 1.24, this.crouchBlend);
        const playerHeadBottom = THREE.MathUtils.lerp(1.32, 0.84, this.crouchBlend);
        if (distSq <= 0.56 * 0.56) {
          if (p.pos.y >= this.playerPos.y && p.pos.y <= this.playerPos.y + playerHitTop) {
            const isHeadshot =
              p.splashRadius === 0 &&
              p.pos.y >= this.playerPos.y + playerHeadBottom &&
              distSq <= 0.44 * 0.44;
            const hitDamage = isHeadshot
              ? Math.round(p.damage * 1.35)
              : p.damage;
            this.damagePlayer(hitDamage, p.ownerId, p.ownerName, isHeadshot);
            _v2.copy(p.vel).negate().normalize();
            this.spawnParticleBurst(p.pos, 'red', isHeadshot ? 12 : 8, _v2);
            p.active = false;
            p.mesh.visible = false;
          }
        }
      }
    }
  }

  private damageBot(
    bot: BotEntity,
    damage: number,
    attackerId: string,
    attackerName: string,
    attackerTeam: Team,
    isHeadshot = false,
  ): void {
    if (bot.spawnShield > 0) return;

    bot.hp = Math.max(0, bot.hp - damage);
    bot.hitFlashTimer = 0.09;
    bot.rig.hitFlashMaterials.forEach((m) => m.emissive.setHex(0xffffff));
    bot.rig.healthBarFill.scale.x = Math.max(0.001, bot.hp / bot.maxHp);

    const killed = bot.hp <= 0;

    if (attackerId === 'player') {
      this.shotsHit++;
      this.hitmarkerTimer = killed ? 0.26 : 0.14;
      this.hitmarkerIsKill = killed;
      this.sound.playHitmarker(killed);
    }

    if (killed) {
      bot.isDead = true;
      bot.respawnTimer = RESPAWN_DURATION;
      bot.rig.root.visible = false;
      this.spawnParticleBurst(
        _v1.set(bot.pos.x, bot.pos.y + 1.0, bot.pos.z),
        bot.team,
        22,
      );

      if (attackerId === 'player') {
        this.playerKills++;
      }
      this.recordElimination(
        attackerId,
        attackerName,
        attackerTeam,
        bot.id,
        bot.name,
        bot.team,
        isHeadshot,
      );
    }
  }

  private damagePlayer(
    damage: number,
    attackerId: string,
    attackerName: string,
    isHeadshot = false,
  ): void {
    this.playerHp = Math.max(0, this.playerHp - damage);
    this.damageFlash = 1.0;
    if (this.settings.screenShake) {
      this.cameraTrauma = Math.min(1.0, this.cameraTrauma + 0.42);
    }
    this.sound.playDamage();

    if (this.playerHp <= 0) {
      this.playerDead = true;
      this.playerRespawnTimer = RESPAWN_DURATION;
      this.playerDeaths++;
      this.isScoped = false;
      this.scopeBlend = 0;
      this.emoteWheelOpen = false;
      this.unlockingForEmote = false;
      this.playerEmoteTimer = 0;
      this.playerEmoteMesh.visible = false;
      this.viewmodel.root.visible = false;
      this.recordElimination(
        attackerId,
        attackerName,
        'red',
        'player',
        'YOU',
        'blue',
        isHeadshot,
      );
    }
  }

  private recordElimination(
    killerId: string,
    killerName: string,
    killerTeam: Team,
    victimId: string,
    victimName: string,
    victimTeam: Team,
    isHeadshot = false,
  ): void {
    if (killerTeam === 'blue') this.blueScore++;
    else this.redScore++;

    const now = performance.now();

    // Reset victim's active streak
    this.killTrackers.delete(victimId);

    // Update killer's streak & rapid multi-kill window (4.5s)
    const prev = this.killTrackers.get(killerId) ?? {
      streak: 0,
      multiCount: 0,
      lastKillTime: 0,
    };
    const streak = prev.streak + 1;
    const multiCount = now - prev.lastKillTime <= 4500 ? prev.multiCount + 1 : 1;
    this.killTrackers.set(killerId, {
      streak,
      multiCount,
      lastKillTime: now,
    });

    let multiTitle = '';
    if (multiCount === 2) {
      multiTitle = 'DOUBLE KILL';
      if (killerId === 'player') this.playerDoubleKills++;
    } else if (multiCount === 3) {
      multiTitle = 'TRIPLE KILL';
      if (killerId === 'player') this.playerTripleKills++;
    } else if (multiCount === 4) {
      multiTitle = 'MEGA KILL';
      if (killerId === 'player') this.playerTripleKills++;
    } else if (multiCount >= 5) {
      multiTitle = 'UNSTOPPABLE!';
      if (killerId === 'player') this.playerTripleKills++;
    }

    let streakTitle = '';
    if (streak === 3) streakTitle = 'KILLING SPREE';
    else if (streak === 5) streakTitle = 'RAMPAGE!';
    else if (streak === 7) streakTitle = 'DOMINATING!';
    else if (streak >= 10 && streak % 5 === 0) streakTitle = 'GODLIKE!';

    const badge = multiTitle || streakTitle || undefined;

    if (multiTitle) {
      this.streakToasts.unshift({
        id: this.nextToastId++,
        killerId,
        killerName,
        killerTeam,
        title: multiTitle,
        subtitle: `${multiCount} Rapid Eliminations`,
        isMultiKill: true,
        timestamp: now,
      });
    } else if (streakTitle) {
      this.streakToasts.unshift({
        id: this.nextToastId++,
        killerId,
        killerName,
        killerTeam,
        title: streakTitle,
        subtitle: `${streak} Elimination Streak`,
        isMultiKill: false,
        timestamp: now,
      });
    }

    if (this.streakToasts.length > 3) {
      this.streakToasts.length = 3;
    }

    const hasStreak = Boolean(multiTitle || streakTitle);
    const kind: KillFeedKind = hasStreak
      ? 'streak'
      : isHeadshot
        ? 'headshot'
        : 'normal';

    this.killFeed.unshift({
      id: this.nextKillId++,
      killerName,
      killerTeam,
      victimName,
      victimTeam,
      kind,
      isHeadshot,
      isMultiKill: Boolean(multiTitle || streakTitle),
      badge,
      timestamp: now,
    });
    if (this.killFeed.length > 5) {
      this.killFeed.length = 5;
    }

    if (this.blueScore >= TARGET_SCORE) {
      this.finishMatch('blue');
    } else if (this.redScore >= TARGET_SCORE) {
      this.finishMatch('red');
    }
    this.emitHud();
  }

  private finishMatch(winner: Team): void {
    this.phase = 'ended';
    this.clearInputs();
    this.viewmodel.root.visible = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.sound.playMatchEnd(winner === 'blue');
    this.callbacks.onPhaseChange('ended');
    const nextTod =
      TIME_OF_DAY_ORDER[(this.timeOfDayIndex + 1) % TIME_OF_DAY_ORDER.length];
    const coinBreakdown = calculateMatchCoinReward(
      winner,
      this.playerKills,
      this.playerDoubleKills,
      this.playerTripleKills,
    );

    this.callbacks.onMatchEnd({
      winner,
      blueScore: this.blueScore,
      redScore: this.redScore,
      playerKills: this.playerKills,
      playerDeaths: this.playerDeaths,
      doubleKills: this.playerDoubleKills,
      tripleKills: this.playerTripleKills,
      accuracy:
        this.shotsFired > 0
          ? Math.round((this.shotsHit / this.shotsFired) * 100)
          : 0,
      durationSeconds: Math.round(MATCH_DURATION - this.matchTimeRemaining),
      nextTimeOfDay: nextTod,
      coinBreakdown,
    });
  }

  private updateLightingTransition(dt: number): void {
    const preset = TIME_OF_DAY_PRESETS[this.getTimeOfDay()];
    const alpha = 1 - Math.exp(-3.2 * dt);

    this.skyColor.lerp(preset.skyColor, alpha);
    this.sceneFog.color.copy(this.skyColor);
    this.sceneFog.density = THREE.MathUtils.damp(
      this.sceneFog.density,
      preset.fogDensity,
      3.2,
      dt,
    );

    this.skyUniforms.uHorizonColor.value.lerp(preset.skyHorizon, alpha);
    this.skyUniforms.uZenithColor.value.lerp(preset.skyZenith, alpha);
    this.skyUniforms.uSunGlowColor.value.lerp(preset.sunGlowColor, alpha);
    this.cloudMat.color.lerp(preset.cloudTint, alpha);

    this.hemiLight.color.lerp(preset.hemiSky, alpha);
    this.hemiLight.groundColor.lerp(preset.hemiGround, alpha);
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      preset.hemiIntensity,
      3.2,
      dt,
    );

    this.sunLight.color.lerp(preset.sunColor, alpha);
    this.sunLight.intensity = THREE.MathUtils.damp(
      this.sunLight.intensity,
      preset.sunIntensity,
      3.2,
      dt,
    );
    this.sunLight.position.lerp(preset.sunPos, alpha);
    this.skyUniforms.uSunDir.value.copy(this.sunLight.position).normalize();

    this.rimLight.color.lerp(preset.rimColor, alpha);
    this.rimLight.intensity = THREE.MathUtils.damp(
      this.rimLight.intensity,
      preset.rimIntensity,
      3.2,
      dt,
    );

    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      preset.exposure,
      3.2,
      dt,
    );

    this.arena.glowMaterial.color.lerp(preset.glowColor, alpha);
    this.arena.glowMaterial.emissive.lerp(preset.glowColor, alpha);
    this.arena.glowMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.arena.glowMaterial.emissiveIntensity,
      preset.glowIntensity,
      3.2,
      dt,
    );
  }

  private spawnParticleBurst(
    origin: THREE.Vector3,
    team: Team,
    count: number,
    impactDir?: THREE.Vector3,
  ): void {
    let spawned = 0;
    const matIdx = team === 'blue' ? 0 : 1;
    for (const pt of this.particles) {
      if (pt.active) continue;
      pt.active = true;
      pt.pos.copy(origin);
      if (impactDir) {
        const speed = 5.5 + Math.random() * 6.5;
        pt.vel.set(
          impactDir.x * speed + (Math.random() - 0.5) * 6.5,
          impactDir.y * speed + 2.2 + Math.random() * 4.5,
          impactDir.z * speed + (Math.random() - 0.5) * 6.5,
        );
      } else {
        pt.vel.set(
          (Math.random() - 0.5) * 9,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 9,
        );
      }
      pt.maxLife = 0.28 + Math.random() * 0.25;
      pt.life = pt.maxLife;
      pt.mesh.material =
        this.sharedParticleMats[
          spawned % 3 === 0 ? 3 : spawned % 4 === 0 ? 2 : matIdx
        ];
      pt.mesh.position.copy(origin);
      pt.mesh.scale.setScalar(1);
      pt.mesh.visible = true;

      spawned++;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vel.y -= 18 * dt;
      pt.pos.addScaledVector(pt.vel, dt);
      pt.mesh.position.copy(pt.pos);
      const s = Math.max(0.05, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
    }
  }

  private dampAngle(current: number, target: number, lambda: number, dt: number): number {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * (1 - Math.exp(-lambda * dt));
  }

  private emitHud(): void {
    const spec = WEAPON_MAP[this.selectedWeapon];
    this.callbacks.onHudUpdate({
      blueScore: this.blueScore,
      redScore: this.redScore,
      targetScore: TARGET_SCORE,
      matchTimeRemaining: Math.ceil(this.matchTimeRemaining),
      health: Math.ceil(this.playerHp),
      maxHealth: this.playerMaxHp,
      ammo: this.ammo,
      maxAmmo: spec.magSize,
      weaponId: this.selectedWeapon,
      weaponName: spec.name,
      weaponRarity: spec.rarity,
      scopeZoomLabel: spec.scopeZoomLabel,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - this.reloadTimer / spec.reloadTime : 0,
      isDead: this.playerDead,
      respawnTimer: Math.max(0, this.playerRespawnTimer),
      isSprinting: Boolean(
        !this.isScoped &&
          this.crouchBlend <= 0.35 &&
          (((this.keys['KeyW'] || this.keys['ArrowUp']) &&
            (this.keys['ShiftLeft'] || this.keys['ShiftRight'])) ||
            this.touchMoveY > 0.84),
      ),
      isCrouching: this.crouchBlend > 0.35,
      isScoped: this.isScoped,
      scopeProgress: this.scopeBlend,
      isPointerLocked: this.isPointerLocked,
      playerKills: this.playerKills,
      playerDeaths: this.playerDeaths,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      fps: this.currentFps,
      hitmarkerActive: this.hitmarkerTimer > 0,
      hitmarkerKill: this.hitmarkerIsKill,
      damageFlash: this.damageFlash,
      crosshairSpread: this.crosshairSpread,
      killFeed: [...this.killFeed],
      streakToasts: [...this.streakToasts],
      minimap: {
        arenaHalfSize: this.arena.arenaHalfSize,
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        playerYaw: this.smoothYaw,
        obstacles: this.minimapObstacles,
        actors: this.bots.map((b) => ({
          id: b.id,
          x: b.pos.x,
          z: b.pos.z,
          team: b.team,
          isDead: b.isDead,
        })),
      },
      timeOfDay: this.getTimeOfDay(),
      roundNumber: Math.max(1, this.roundNumber),
      emoteWheelOpen: this.emoteWheelOpen,
      emoteContext: this.emoteContext,
      activePlayerEmote:
        this.playerEmoteId && this.playerEmoteTimer > 0
          ? {
              id: this.playerEmoteId,
              label: EMOTE_CATALOG[this.playerEmoteId].label,
              remaining: this.playerEmoteTimer,
            }
          : null,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    window.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDownBound);

    if (this.showcaseRig) {
      this.showcaseRig.dispose();
    }
    if (this.weaponPreviewRig) {
      this.weaponPreviewRig.dispose();
    }
    this.showcasePedestal.geometry.dispose();
    (this.showcasePedestal.material as THREE.Material).dispose();
    this.bots.forEach((b) => b.rig.dispose());
    this.viewmodel.dispose();
    this.arena.dispose();
    this.emoteTextures.forEach((t) => t.dispose());
    this.playerEmoteGeo.dispose();
    this.playerEmoteMat.dispose();
    this.sharedProjGeo.dispose();
    this.sharedBlueProjMat.dispose();
    this.sharedRedProjMat.dispose();
    this.sharedParticleGeo.dispose();
    this.sharedParticleMats.forEach((m) => m.dispose());
    this.skyDome.geometry.dispose();
    (this.skyDome.material as THREE.Material).dispose();
    this.cloudInstancedMesh.geometry.dispose();
    this.cloudMat.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
