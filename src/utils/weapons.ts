import { ItemRarity, WeaponId, WeaponSkinId } from '../types/game';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: string;
  rarity: ItemRarity;
  tagline: string;
  attachments: string[];
  defaultSkinId: WeaponSkinId;
  damage: number;
  pellets: number;
  spread: number;
  fireCooldown: number;
  magSize: number;
  reloadTime: number;
  projSpeed: number;
  projRadius: number;
  splashRadius: number;
  scopeFov: number;
  scopeZoomLabel: string;
  reticleStyle: 'acog' | 'reflex' | 'choke' | 'ladder' | 'box' | 'long';
  recoilKick: number;
  recoilPitch: number;
  moveSpeedMult: number;
  statPower: number;
  statRate: number;
  statRange: number;
}

export interface WeaponSkinSpec {
  id: WeaponSkinId;
  weaponId: WeaponId;
  label: string;
  rarity: ItemRarity;
  starterOwned: boolean;
  animationLabel: string | null;
  baseHex: number;
  accentHex: number;
  trimHex: number;
  energyHex: number;
  swatchCss: string;
  secondaryCss: string;
  metalness: number;
  roughness: number;
}

export const RARITY_META: Record<
  ItemRarity,
  {
    label: string;
    rank: number;
    colorCss: string;
    borderCss: string;
    bgCss: string;
    hasAnimation: boolean;
  }
> = {
  uncommon: {
    label: 'Uncommon',
    rank: 1,
    colorCss: '#34d399',
    borderCss: '#059669',
    bgCss: 'rgba(16, 185, 129, 0.12)',
    hasAnimation: false,
  },
  rare: {
    label: 'Rare',
    rank: 2,
    colorCss: '#38bdf8',
    borderCss: '#0284c7',
    bgCss: 'rgba(56, 189, 248, 0.12)',
    hasAnimation: false,
  },
  epic: {
    label: 'Epic',
    rank: 3,
    colorCss: '#c084fc',
    borderCss: '#9333ea',
    bgCss: 'rgba(168, 85, 247, 0.14)',
    hasAnimation: true,
  },
  legendary: {
    label: 'Legendary',
    rank: 4,
    colorCss: '#fbbf24',
    borderCss: '#d97706',
    bgCss: 'rgba(245, 158, 11, 0.16)',
    hasAnimation: true,
  },
  mythic: {
    label: 'Mythic',
    rank: 5,
    colorCss: '#fb7185',
    borderCss: '#e11d48',
    bgCss: 'rgba(244, 63, 94, 0.18)',
    hasAnimation: true,
  },
};

export const WEAPON_ARSENAL: WeaponSpec[] = [
  {
    id: 'carbine',
    name: 'Pulse Carbine',
    category: 'Assault Rifle',
    rarity: 'uncommon',
    tagline: 'Modular tactical rifle fitted with a prism ACOG optic and laser pod.',
    attachments: ['2.0x Prism ACOG Scope', 'Angled Foregrip', 'Side Laser Module', 'Tri-Prong Flash Hider'],
    defaultSkinId: 'carbine_alloy',
    damage: 24,
    pellets: 1,
    spread: 0.008,
    fireCooldown: 0.16,
    magSize: 18,
    reloadTime: 1.05,
    projSpeed: 58,
    projRadius: 0.11,
    splashRadius: 0,
    scopeFov: 38,
    scopeZoomLabel: '2.0X PRISM ACOG',
    reticleStyle: 'acog',
    recoilKick: 0.072,
    recoilPitch: 0.022,
    moveSpeedMult: 1.0,
    statPower: 62,
    statRate: 70,
    statRange: 75,
  },
  {
    id: 'smg',
    name: 'Hyper SMG',
    category: 'Submachine Gun',
    rarity: 'uncommon',
    tagline: 'High-tempo twin-drum PDW with hooded reflex sight and suppressed barrel.',
    attachments: ['1.45x Hooded Reflex Sight', 'Twin Side Drum Mags', 'Knurled Suppressor', 'Stubby Vertical Grip'],
    defaultSkinId: 'smg_street',
    damage: 13,
    pellets: 1,
    spread: 0.026,
    fireCooldown: 0.085,
    magSize: 32,
    reloadTime: 0.95,
    projSpeed: 54,
    projRadius: 0.085,
    splashRadius: 0,
    scopeFov: 52,
    scopeZoomLabel: '1.45X REFLEX',
    reticleStyle: 'reflex',
    recoilKick: 0.048,
    recoilPitch: 0.015,
    moveSpeedMult: 1.08,
    statPower: 42,
    statRate: 96,
    statRange: 52,
  },
  {
    id: 'shotgun',
    name: 'Scatter Blaster',
    category: 'Pump Shotgun',
    rarity: 'rare',
    tagline: 'Heavy breaching shotgun with live-cycling pump, side shell saddle, and ghost-ring optic.',
    attachments: ['1.35x Ghost-Ring Sight', '4-Shell Side Saddle', 'Ribbed Pump Slide', 'Ventilated Heat Shield'],
    defaultSkinId: 'shotgun_timber',
    damage: 14,
    pellets: 6,
    spread: 0.078,
    fireCooldown: 0.62,
    magSize: 8,
    reloadTime: 1.25,
    projSpeed: 52,
    projRadius: 0.09,
    splashRadius: 0,
    scopeFov: 56,
    scopeZoomLabel: '1.35X CHOKE RING',
    reticleStyle: 'choke',
    recoilKick: 0.15,
    recoilPitch: 0.055,
    moveSpeedMult: 1.02,
    statPower: 92,
    statRate: 30,
    statRange: 34,
  },
  {
    id: 'launcher',
    name: 'Splatter Cannon',
    category: 'Splash Launcher',
    rarity: 'epic',
    tagline: '6-chamber revolving paint mortar with indexing cylinder and ladder rangefinder.',
    attachments: ['1.5x Ladder Rangefinder', 'Indexing 6-Cell Drum', 'Twin Coolant Hoses', 'Flared Mortar Bell'],
    defaultSkinId: 'launcher_toxic',
    damage: 48,
    pellets: 1,
    spread: 0.01,
    fireCooldown: 0.78,
    magSize: 6,
    reloadTime: 1.4,
    projSpeed: 38,
    projRadius: 0.22,
    splashRadius: 3.6,
    scopeFov: 50,
    scopeZoomLabel: '1.5X RANGEFINDER',
    reticleStyle: 'ladder',
    recoilKick: 0.14,
    recoilPitch: 0.045,
    moveSpeedMult: 0.93,
    statPower: 94,
    statRate: 26,
    statRange: 64,
  },
  {
    id: 'gatling',
    name: 'Nova Gatling',
    category: 'Rotary Minigun',
    rarity: 'legendary',
    tagline: 'Motorized 4-barrel rotary cannon with side ammo chute, holographic box optic, and thermal vents.',
    attachments: ['1.25x Holo Box Sight', '4-Barrel Spin Rotor', 'Side Feed Chute', 'Animated Thermal Shroud'],
    defaultSkinId: 'gatling_iron',
    damage: 11,
    pellets: 1,
    spread: 0.036,
    fireCooldown: 0.068,
    magSize: 48,
    reloadTime: 1.55,
    projSpeed: 56,
    projRadius: 0.085,
    splashRadius: 0,
    scopeFov: 60,
    scopeZoomLabel: '1.25X HOLO BRACE',
    reticleStyle: 'box',
    recoilKick: 0.042,
    recoilPitch: 0.014,
    moveSpeedMult: 0.88,
    statPower: 48,
    statRate: 100,
    statRange: 60,
  },
  {
    id: 'railgun',
    name: 'Volt Railgun',
    category: 'Sniper Cannon',
    rarity: 'mythic',
    tagline: 'Long-range magnetic lance with 3.0x sunshade scope, folded bipod, and levitating accelerator fins.',
    attachments: ['3.0x Sunshade Sniper Scope', 'Folded Front Bipod', 'Side Capacitor Bank', 'Levitating Rail Fins'],
    defaultSkinId: 'railgun_vanguard',
    damage: 70,
    pellets: 1,
    spread: 0.001,
    fireCooldown: 0.88,
    magSize: 6,
    reloadTime: 1.35,
    projSpeed: 105,
    projRadius: 0.125,
    splashRadius: 0,
    scopeFov: 25,
    scopeZoomLabel: '3.0X SNIPER OPTIC',
    reticleStyle: 'long',
    recoilKick: 0.16,
    recoilPitch: 0.052,
    moveSpeedMult: 0.94,
    statPower: 98,
    statRate: 22,
    statRange: 100,
  },
];

export const WEAPON_MAP: Record<WeaponId, WeaponSpec> = WEAPON_ARSENAL.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WeaponId, WeaponSpec>,
);

export const WEAPON_SKIN_CATALOG: WeaponSkinSpec[] = [
  // Pulse Carbine Exclusive Skins
  {
    id: 'carbine_alloy',
    weaponId: 'carbine',
    label: 'Factory Cobalt',
    rarity: 'uncommon',
    starterOwned: true,
    animationLabel: null,
    baseHex: 0x64748b,
    accentHex: 0x2563eb,
    trimHex: 0xcbd5e1,
    energyHex: 0x22d3ee,
    swatchCss: '#2563eb',
    secondaryCss: '#22d3ee',
    metalness: 0.36,
    roughness: 0.28,
  },
  {
    id: 'carbine_carbon',
    weaponId: 'carbine',
    label: 'Graphite Ops',
    rarity: 'rare',
    starterOwned: false,
    animationLabel: null,
    baseHex: 0x27272a,
    accentHex: 0x0f766e,
    trimHex: 0x94a3b8,
    energyHex: 0x2dd4bf,
    swatchCss: '#27272a',
    secondaryCss: '#2dd4bf',
    metalness: 0.58,
    roughness: 0.24,
  },
  {
    id: 'carbine_flare',
    weaponId: 'carbine',
    label: 'Amber Strike',
    rarity: 'epic',
    starterOwned: false,
    animationLabel: 'Pulsing Core Surge',
    baseHex: 0x1e293b,
    accentHex: 0xf59e0b,
    trimHex: 0xfde68a,
    energyHex: 0xfbbf24,
    swatchCss: '#f59e0b',
    secondaryCss: '#1e293b',
    metalness: 0.65,
    roughness: 0.18,
  },

  // Hyper SMG Exclusive Skins
  {
    id: 'smg_street',
    weaponId: 'smg',
    label: 'Teal Street',
    rarity: 'uncommon',
    starterOwned: true,
    animationLabel: null,
    baseHex: 0x334155,
    accentHex: 0x0d9488,
    trimHex: 0x94a3b8,
    energyHex: 0x5eead4,
    swatchCss: '#0d9488',
    secondaryCss: '#5eead4',
    metalness: 0.32,
    roughness: 0.32,
  },
  {
    id: 'smg_crimson',
    weaponId: 'smg',
    label: 'Redline Racer',
    rarity: 'rare',
    starterOwned: false,
    animationLabel: null,
    baseHex: 0x991b1b,
    accentHex: 0x18181b,
    trimHex: 0xe2e8f0,
    energyHex: 0xfca5a5,
    swatchCss: '#dc2626',
    secondaryCss: '#18181b',
    metalness: 0.45,
    roughness: 0.22,
  },
  {
    id: 'smg_cyber',
    weaponId: 'smg',
    label: 'Neon Circuit',
    rarity: 'epic',
    starterOwned: false,
    animationLabel: 'Oscillating Drum Coils',
    baseHex: 0x1e1b4b,
    accentHex: 0xc026d3,
    trimHex: 0x38bdf8,
    energyHex: 0xe879f9,
    swatchCss: '#c026d3',
    secondaryCss: '#38bdf8',
    metalness: 0.62,
    roughness: 0.18,
  },

  // Scatter Blaster Exclusive Skins
  {
    id: 'shotgun_timber',
    weaponId: 'shotgun',
    label: 'Field Slate',
    rarity: 'uncommon',
    starterOwned: true,
    animationLabel: null,
    baseHex: 0x475569,
    accentHex: 0xb45309,
    trimHex: 0xd97706,
    energyHex: 0xfbbf24,
    swatchCss: '#475569',
    secondaryCss: '#d97706',
    metalness: 0.4,
    roughness: 0.35,
  },
  {
    id: 'shotgun_blaze',
    weaponId: 'shotgun',
    label: 'Hazard Blaze',
    rarity: 'rare',
    starterOwned: false,
    animationLabel: null,
    baseHex: 0xf97316,
    accentHex: 0x18181b,
    trimHex: 0xfacc15,
    energyHex: 0xfef08a,
    swatchCss: '#f97316',
    secondaryCss: '#facc15',
    metalness: 0.44,
    roughness: 0.24,
  },
  {
    id: 'shotgun_chrome',
    weaponId: 'shotgun',
    label: 'Polished Nickel',
    rarity: 'epic',
    starterOwned: false,
    animationLabel: 'Heat-Vent Pulse',
    baseHex: 0xe2e8f0,
    accentHex: 0x0284c7,
    trimHex: 0x94a3b8,
    energyHex: 0x38bdf8,
    swatchCss: '#e2e8f0',
    secondaryCss: '#0284c7',
    metalness: 0.88,
    roughness: 0.14,
  },

  // Splatter Cannon Exclusive Skins
  {
    id: 'launcher_toxic',
    weaponId: 'launcher',
    label: 'Acid Mint',
    rarity: 'rare',
    starterOwned: true,
    animationLabel: null,
    baseHex: 0x1f2937,
    accentHex: 0x65a30d,
    trimHex: 0xa3e635,
    energyHex: 0xbef264,
    swatchCss: '#65a30d',
    secondaryCss: '#bef264',
    metalness: 0.38,
    roughness: 0.28,
  },
  {
    id: 'launcher_molten',
    weaponId: 'launcher',
    label: 'Magma Core',
    rarity: 'epic',
    starterOwned: false,
    animationLabel: 'Indexing Glow Drum',
    baseHex: 0x271916,
    accentHex: 0xea580c,
    trimHex: 0xf59e0b,
    energyHex: 0xfb923c,
    swatchCss: '#ea580c',
    secondaryCss: '#fb923c',
    metalness: 0.55,
    roughness: 0.22,
  },
  {
    id: 'launcher_royale',
    weaponId: 'launcher',
    label: 'Imperial Brass',
    rarity: 'legendary',
    starterOwned: false,
    animationLabel: 'Gyroscope Collar Spin',
    baseHex: 0x312e81,
    accentHex: 0xf59e0b,
    trimHex: 0xfde047,
    energyHex: 0xfef08a,
    swatchCss: '#312e81',
    secondaryCss: '#f59e0b',
    metalness: 0.78,
    roughness: 0.16,
  },

  // Nova Gatling Exclusive Skins
  {
    id: 'gatling_iron',
    weaponId: 'gatling',
    label: 'Heavy Foundry',
    rarity: 'rare',
    starterOwned: true,
    animationLabel: null,
    baseHex: 0x3f3f46,
    accentHex: 0xe11d48,
    trimHex: 0xa1a1aa,
    energyHex: 0xfb7185,
    swatchCss: '#3f3f46',
    secondaryCss: '#e11d48',
    metalness: 0.65,
    roughness: 0.26,
  },
  {
    id: 'gatling_gold',
    weaponId: 'gatling',
    label: 'Midas Rotary',
    rarity: 'legendary',
    starterOwned: false,
    animationLabel: 'Heated Rotor Glow',
    baseHex: 0xf59e0b,
    accentHex: 0x18181b,
    trimHex: 0xfef08a,
    energyHex: 0xfde047,
    swatchCss: '#f59e0b',
    secondaryCss: '#fef08a',
    metalness: 0.86,
    roughness: 0.14,
  },
  {
    id: 'gatling_starlight',
    weaponId: 'gatling',
    label: 'Astral Overdrive',
    rarity: 'mythic',
    starterOwned: false,
    animationLabel: 'Orbiting Halo Fins + Prism Pulse',
    baseHex: 0xf1f5f9,
    accentHex: 0x4f46e5,
    trimHex: 0x2dd4bf,
    energyHex: 0x38bdf8,
    swatchCss: '#4f46e5',
    secondaryCss: '#2dd4bf',
    metalness: 0.92,
    roughness: 0.1,
  },

  // Volt Railgun Exclusive Skins
  {
    id: 'railgun_vanguard',
    weaponId: 'railgun',
    label: 'Titanium White',
    rarity: 'epic',
    starterOwned: true,
    animationLabel: 'Magnetic Fin Breath',
    baseHex: 0xdbeafe,
    accentHex: 0x1d4ed8,
    trimHex: 0x64748b,
    energyHex: 0x38bdf8,
    swatchCss: '#dbeafe',
    secondaryCss: '#1d4ed8',
    metalness: 0.62,
    roughness: 0.18,
  },
  {
    id: 'railgun_volt',
    weaponId: 'railgun',
    label: 'Arc Lightning',
    rarity: 'legendary',
    starterOwned: false,
    animationLabel: 'Alternating Rail Surge',
    baseHex: 0x18181b,
    accentHex: 0x84cc16,
    trimHex: 0x38bdf8,
    energyHex: 0xd9f99d,
    swatchCss: '#84cc16',
    secondaryCss: '#18181b',
    metalness: 0.72,
    roughness: 0.16,
  },
  {
    id: 'railgun_singularity',
    weaponId: 'railgun',
    label: 'Void Singularity',
    rarity: 'mythic',
    starterOwned: false,
    animationLabel: 'Levitating Fins + Chromatic Core',
    baseHex: 0x0f172a,
    accentHex: 0xe11d48,
    trimHex: 0xf43f5e,
    energyHex: 0x22d3ee,
    swatchCss: '#e11d48',
    secondaryCss: '#22d3ee',
    metalness: 0.94,
    roughness: 0.1,
  },
];

export const WEAPON_SKIN_MAP: Record<WeaponSkinId, WeaponSkinSpec> =
  WEAPON_SKIN_CATALOG.reduce(
    (acc, s) => {
      acc[s.id] = s;
      return acc;
    },
    {} as Record<WeaponSkinId, WeaponSkinSpec>,
  );

export function getSkinsForWeapon(weaponId: WeaponId): WeaponSkinSpec[] {
  return WEAPON_SKIN_CATALOG.filter((s) => s.weaponId === weaponId);
}
