import { CharacterId } from '../types/game';

export type CharacterGenderLabel = 'Male' | 'Female' | 'Non-Binary';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  gender: CharacterGenderLabel;
  role: string;
  bio: string;
  signatureWeaponId: 'carbine' | 'shotgun' | 'smg' | 'railgun' | 'launcher';
  skinHex: number;
  skinCss: string;
  hairHex: number;
  hairCss: string;
  jacketAccentHex: number;
  jacketAccentCss: string;
  pantsHex: number;
  shoeHex: number;
  eyeHex: number;
  hairStyle: 'spiky' | 'buzz_visor' | 'ponytail' | 'space_buns' | 'beanie_goggles';
  shoulderWidth: number;
  torsoScale: number;
}

export const CHARACTER_ROSTER: CharacterProfile[] = [
  {
    id: 'marco',
    name: 'Marco',
    gender: 'Male',
    role: 'Striker',
    bio: 'Varsity paint-track runner built for aggressive mid-lane pushes.',
    signatureWeaponId: 'carbine',
    skinHex: 0xf1be96,
    skinCss: '#f1be96',
    hairHex: 0x5c2c16,
    hairCss: '#5c2c16',
    jacketAccentHex: 0xf59e0b,
    jacketAccentCss: '#f59e0b',
    pantsHex: 0x1e293b,
    shoeHex: 0xf8fafc,
    eyeHex: 0x2c4a6e,
    hairStyle: 'spiky',
    shoulderWidth: 1.02,
    torsoScale: 1.0,
  },
  {
    id: 'leo',
    name: 'Leo',
    gender: 'Male',
    role: 'Vanguard',
    bio: 'Frontline breacher sporting tinted sport shades and padded armor.',
    signatureWeaponId: 'shotgun',
    skinHex: 0x8d583b,
    skinCss: '#8d583b',
    hairHex: 0x18181b,
    hairCss: '#18181b',
    jacketAccentHex: 0xef4444,
    jacketAccentCss: '#ef4444',
    pantsHex: 0x27272a,
    shoeHex: 0xfacc15,
    eyeHex: 0x271911,
    hairStyle: 'buzz_visor',
    shoulderWidth: 1.14,
    torsoScale: 1.08,
  },
  {
    id: 'nadia',
    name: 'Nadia',
    gender: 'Female',
    role: 'Scout',
    bio: 'High-tempo flanker who pairs sprint routes with fast reloads.',
    signatureWeaponId: 'smg',
    skinHex: 0xdba076,
    skinCss: '#dba076',
    hairHex: 0x7c2d12,
    hairCss: '#7c2d12',
    jacketAccentHex: 0x14b8a6,
    jacketAccentCss: '#14b8a6',
    pantsHex: 0x1f2937,
    shoeHex: 0x38bdf8,
    eyeHex: 0x1f6b5c,
    hairStyle: 'ponytail',
    shoulderWidth: 0.92,
    torsoScale: 0.94,
  },
  {
    id: 'mei',
    name: 'Mei',
    gender: 'Female',
    role: 'Sharpshooter',
    bio: 'Precision optic specialist who locks down the central tower.',
    signatureWeaponId: 'railgun',
    skinHex: 0xf6cfb2,
    skinCss: '#f6cfb2',
    hairHex: 0x171b26,
    hairCss: '#171b26',
    jacketAccentHex: 0xf43f5e,
    jacketAccentCss: '#f43f5e',
    pantsHex: 0x1e2536,
    shoeHex: 0xf43f5e,
    eyeHex: 0x1e293b,
    hairStyle: 'space_buns',
    shoulderWidth: 0.9,
    torsoScale: 0.93,
  },
  {
    id: 'rowan',
    name: 'Rowan',
    gender: 'Non-Binary',
    role: 'Tactician',
    bio: 'Arena engineer with brow goggles, utility rig, and heavy ordnance.',
    signatureWeaponId: 'launcher',
    skinHex: 0xe6b58f,
    skinCss: '#e6b58f',
    hairHex: 0xb45309,
    hairCss: '#b45309',
    jacketAccentHex: 0x84cc16,
    jacketAccentCss: '#84cc16',
    pantsHex: 0x262f3d,
    shoeHex: 0xf97316,
    eyeHex: 0x3f6212,
    hairStyle: 'beanie_goggles',
    shoulderWidth: 0.98,
    torsoScale: 0.98,
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterProfile> =
  CHARACTER_ROSTER.reduce(
    (acc, char) => {
      acc[char.id] = char;
      return acc;
    },
    {} as Record<CharacterId, CharacterProfile>,
  );
