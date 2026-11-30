import {
  CharacterId,
  CoinBreakdown,
  ItemRarity,
  PlayerProgression,
  Team,
  WeaponId,
  WeaponSkinId,
} from '../types/game';
import { CHARACTER_MAP } from './characters';
import {
  WEAPON_ARSENAL,
  WEAPON_MAP,
  WEAPON_SKIN_CATALOG,
  WEAPON_SKIN_MAP,
} from './weapons';

const PROGRESSION_STORAGE_KEY = 'toyblast_arena_progression_v2';

export const GACHA_SPIN_COST = 100;

export const GACHA_RARITY_WEIGHTS: Record<ItemRarity, number> = {
  uncommon: 0, // Starter skins are already owned; gacha rolls Rare -> Mythic
  rare: 48,
  epic: 30,
  legendary: 15,
  mythic: 7,
};

export const RARITY_DUPLICATE_REFUND: Record<ItemRarity, number> = {
  uncommon: 30,
  rare: 45,
  epic: 70,
  legendary: 105,
  mythic: 160,
};

const STARTER_SKIN_IDS: WeaponSkinId[] = WEAPON_SKIN_CATALOG.filter(
  (s) => s.starterOwned,
).map((s) => s.id);

const DEFAULT_EQUIPPED_SKINS: Record<WeaponId, WeaponSkinId> = {
  carbine: 'carbine_alloy',
  smg: 'smg_street',
  shotgun: 'shotgun_timber',
  launcher: 'launcher_toxic',
  gatling: 'gatling_iron',
  railgun: 'railgun_vanguard',
};

export const DEFAULT_PROGRESSION: PlayerProgression = {
  coins: 140,
  selectedCharacter: 'marco',
  selectedWeapon: 'carbine',
  equippedSkins: { ...DEFAULT_EQUIPPED_SKINS },
  unlockedSkins: [...STARTER_SKIN_IDS],
  totalMatches: 0,
  totalWins: 0,
};

export function loadProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROGRESSION,
        equippedSkins: { ...DEFAULT_EQUIPPED_SKINS },
        unlockedSkins: [...STARTER_SKIN_IDS],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgression>;

    const validChar: CharacterId =
      parsed.selectedCharacter && parsed.selectedCharacter in CHARACTER_MAP
        ? parsed.selectedCharacter
        : DEFAULT_PROGRESSION.selectedCharacter;

    const validWeapon: WeaponId =
      parsed.selectedWeapon && parsed.selectedWeapon in WEAPON_MAP
        ? parsed.selectedWeapon
        : DEFAULT_PROGRESSION.selectedWeapon;

    const unlockedSet = new Set<WeaponSkinId>(STARTER_SKIN_IDS);
    if (Array.isArray(parsed.unlockedSkins)) {
      for (const s of parsed.unlockedSkins) {
        if (s in WEAPON_SKIN_MAP) {
          unlockedSet.add(s);
        }
      }
    }

    const equippedSkins: Record<WeaponId, WeaponSkinId> = {
      ...DEFAULT_EQUIPPED_SKINS,
    };
    if (parsed.equippedSkins) {
      for (const w of WEAPON_ARSENAL) {
        const candidate = parsed.equippedSkins[w.id];
        if (
          candidate &&
          candidate in WEAPON_SKIN_MAP &&
          WEAPON_SKIN_MAP[candidate].weaponId === w.id &&
          unlockedSet.has(candidate)
        ) {
          equippedSkins[w.id] = candidate;
        }
      }
    }

    return {
      coins:
        typeof parsed.coins === 'number' && parsed.coins >= 0
          ? Math.floor(parsed.coins)
          : DEFAULT_PROGRESSION.coins,
      selectedCharacter: validChar,
      selectedWeapon: validWeapon,
      equippedSkins,
      unlockedSkins: Array.from(unlockedSet),
      totalMatches:
        typeof parsed.totalMatches === 'number' && parsed.totalMatches >= 0
          ? Math.floor(parsed.totalMatches)
          : 0,
      totalWins:
        typeof parsed.totalWins === 'number' && parsed.totalWins >= 0
          ? Math.floor(parsed.totalWins)
          : 0,
    };
  } catch {
    return {
      ...DEFAULT_PROGRESSION,
      equippedSkins: { ...DEFAULT_EQUIPPED_SKINS },
      unlockedSkins: [...STARTER_SKIN_IDS],
    };
  }
}

export function saveProgression(prog: PlayerProgression): void {
  try {
    localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(prog));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

export function calculateMatchCoinReward(
  winner: Team,
  kills: number,
  doubleKills: number,
  tripleKills: number,
): CoinBreakdown {
  const matchBase = winner === 'blue' ? 150 : 60;
  const killBonus = Math.max(0, kills) * 15;
  const doubleKillBonus = Math.max(0, doubleKills) * 25;
  const tripleKillBonus = Math.max(0, tripleKills) * 50;
  return {
    matchBase,
    killBonus,
    doubleKillBonus,
    tripleKillBonus,
    total: matchBase + killBonus + doubleKillBonus + tripleKillBonus,
  };
}

export interface GachaRollOutcome {
  skinId: WeaponSkinId;
  weaponId: WeaponId;
  rarity: ItemRarity;
  isDuplicate: boolean;
  refundCoins: number;
}

export const GACHA_POOL = WEAPON_SKIN_CATALOG.filter((s) => !s.starterOwned);

export function rollGachaSkin(alreadyOwned: WeaponSkinId[]): GachaRollOutcome {
  const tiers: ItemRarity[] = ['rare', 'epic', 'legendary', 'mythic'];
  const totalWeight = tiers.reduce((sum, t) => sum + GACHA_RARITY_WEIGHTS[t], 0);
  let r = Math.random() * totalWeight;
  let chosenRarity: ItemRarity = 'rare';
  for (const tier of tiers) {
    r -= GACHA_RARITY_WEIGHTS[tier];
    if (r <= 0) {
      chosenRarity = tier;
      break;
    }
  }

  const pool = GACHA_POOL.filter((s) => s.rarity === chosenRarity);
  const picked =
    pool[Math.floor(Math.random() * pool.length)] ??
    GACHA_POOL[Math.floor(Math.random() * GACHA_POOL.length)];
  const isDuplicate = alreadyOwned.includes(picked.id);
  const refundCoins = isDuplicate ? RARITY_DUPLICATE_REFUND[picked.rarity] : 0;

  return {
    skinId: picked.id,
    weaponId: picked.weaponId,
    rarity: picked.rarity,
    isDuplicate,
    refundCoins,
  };
}
