export type GamePhase = 'lobby' | 'playing' | 'paused' | 'ended';

export type LobbySection = 'play' | 'characters' | 'weapons';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type CrosshairColor = 'cyan' | 'lime' | 'yellow' | 'white';

export type CharacterId = 'marco' | 'leo' | 'nadia' | 'mei' | 'rowan';

export type WeaponId =
  | 'carbine'
  | 'shotgun'
  | 'smg'
  | 'railgun'
  | 'launcher'
  | 'gatling';

export type ItemRarity =
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export type WeaponSkinId =
  | 'carbine_alloy'
  | 'carbine_carbon'
  | 'carbine_flare'
  | 'smg_street'
  | 'smg_crimson'
  | 'smg_cyber'
  | 'shotgun_timber'
  | 'shotgun_blaze'
  | 'shotgun_chrome'
  | 'launcher_toxic'
  | 'launcher_molten'
  | 'launcher_royale'
  | 'gatling_iron'
  | 'gatling_gold'
  | 'gatling_starlight'
  | 'railgun_vanguard'
  | 'railgun_volt'
  | 'railgun_singularity';

export type TimeOfDay = 'day' | 'sunset' | 'night';

export type EmoteId =
  | 'spotted'
  | 'follow'
  | 'backup'
  | 'push'
  | 'wave'
  | 'cheer'
  | 'dance'
  | 'taunt'
  | 'regroup';

export type EmoteContext = 'enemy' | 'ally' | 'low_hp' | 'default';

export type Team = 'blue' | 'red';

export type ControlMode = 'auto' | 'desktop' | 'mobile';

export interface GameSettings {
  difficulty: Difficulty;
  controlMode: ControlMode;
  mouseSensitivity: number; // 0.1 to 3.0
  invertY: boolean;
  masterVolume: number; // 0 to 1
  musicVolume: number; // 0 to 1
  musicEnabled: boolean;
  sfxVolume: number; // 0 to 1
  screenShake: boolean;
  crosshairColor: CrosshairColor;
  showFps: boolean;
}

export interface CoinBreakdown {
  matchBase: number;
  killBonus: number;
  doubleKillBonus: number;
  tripleKillBonus: number;
  total: number;
}

export interface PlayerProgression {
  coins: number;
  selectedCharacter: CharacterId;
  selectedWeapon: WeaponId;
  equippedSkins: Record<WeaponId, WeaponSkinId>;
  unlockedSkins: WeaponSkinId[];
  totalMatches: number;
  totalWins: number;
}

export type KillFeedKind = 'normal' | 'headshot' | 'streak';

export interface KillFeedEntry {
  id: number;
  killerName: string;
  killerTeam: Team;
  victimName: string;
  victimTeam: Team;
  kind: KillFeedKind;
  isHeadshot: boolean;
  isMultiKill: boolean;
  badge?: string;
  timestamp: number;
}

export interface StreakToast {
  id: number;
  killerId: string;
  killerName: string;
  killerTeam: Team;
  title: string;
  subtitle: string;
  isMultiKill: boolean;
  timestamp: number;
}

export interface MinimapObstacle {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  isTower?: boolean;
}

export interface MinimapActor {
  id: string;
  x: number;
  z: number;
  team: Team;
  isDead: boolean;
}

export interface MinimapSnapshot {
  arenaHalfSize: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  obstacles: MinimapObstacle[];
  actors: MinimapActor[];
}

export interface HudSnapshot {
  blueScore: number;
  redScore: number;
  targetScore: number;
  matchTimeRemaining: number;
  health: number;
  maxHealth: number;
  ammo: number;
  maxAmmo: number;
  weaponId: WeaponId;
  weaponName: string;
  weaponRarity: ItemRarity;
  scopeZoomLabel: string;
  isReloading: boolean;
  reloadProgress: number; // 0 to 1
  isDead: boolean;
  respawnTimer: number;
  isSprinting: boolean;
  isCrouching: boolean;
  isScoped: boolean;
  scopeProgress: number; // 0 to 1
  isPointerLocked: boolean;
  playerKills: number;
  playerDeaths: number;
  shotsFired: number;
  shotsHit: number;
  fps: number;
  hitmarkerActive: boolean;
  hitmarkerKill: boolean;
  damageFlash: number; // 0 to 1
  crosshairSpread: number;
  killFeed: KillFeedEntry[];
  streakToasts: StreakToast[];
  minimap: MinimapSnapshot;
  timeOfDay: TimeOfDay;
  roundNumber: number;
  emoteWheelOpen: boolean;
  emoteContext: EmoteContext;
  activePlayerEmote: { id: EmoteId; label: string; remaining: number } | null;
}

export interface MatchResult {
  winner: Team;
  blueScore: number;
  redScore: number;
  playerKills: number;
  playerDeaths: number;
  doubleKills: number;
  tripleKills: number;
  accuracy: number;
  durationSeconds: number;
  nextTimeOfDay: TimeOfDay;
  coinBreakdown: CoinBreakdown;
}
