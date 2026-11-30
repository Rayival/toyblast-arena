import React from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Crosshair,
  Globe,
  Lock,
  Monitor,
  Moon,
  MoveHorizontal,
  Play,
  Settings,
  Skull,
  Smartphone,
  Sparkles,
  Sun,
  Sunset,
  Users,
} from 'lucide-react';
import {
  CharacterId,
  Difficulty,
  LobbySection,
  PlayerProgression,
  TimeOfDay,
  WeaponId,
  WeaponSkinId,
} from '../types/game';
import { CHARACTER_MAP, CHARACTER_ROSTER } from '../utils/characters';
import {
  getSkinsForWeapon,
  RARITY_META,
  WEAPON_ARSENAL,
  WEAPON_MAP,
  WEAPON_SKIN_MAP,
} from '../utils/weapons';

interface LobbyScreenProps {
  section: LobbySection;
  progression: PlayerProgression;
  difficulty: Difficulty;
  timeOfDay: TimeOfDay;
  onChangeSection: (section: LobbySection) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onEquipSkin: (weaponId: WeaponId, skinId: WeaponSkinId) => void;
  onOpenGacha: () => void;
  onCycleTimeOfDay: () => void;
  onStartMatch: () => void;
  onOpenSettings: () => void;
  isMobileMode: boolean;
  onToggleMobileMode: () => void;
}

const TOD_META: Record<TimeOfDay, { label: string; colorClass: string }> = {
  day: { label: 'Daylight', colorClass: 'text-amber-300' },
  sunset: { label: 'Sunset', colorClass: 'text-orange-300' },
  night: { label: 'Neon Night', colorClass: 'text-sky-300' },
};

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  section,
  progression,
  difficulty,
  timeOfDay,
  onChangeSection,
  onSelectCharacter,
  onSelectWeapon,
  onEquipSkin,
  onOpenGacha,
  onCycleTimeOfDay,
  onStartMatch,
  onOpenSettings,
  isMobileMode,
  onToggleMobileMode,
}) => {
  const selectedChar = CHARACTER_MAP[progression.selectedCharacter];
  const selectedWeapon = WEAPON_MAP[progression.selectedWeapon];
  const equippedSkinId = progression.equippedSkins[progression.selectedWeapon];
  const selectedSkin =
    WEAPON_SKIN_MAP[equippedSkinId] ??
    WEAPON_SKIN_MAP[selectedWeapon.defaultSkinId];
  const weaponRarity = RARITY_META[selectedWeapon.rarity];
  const skinRarity = RARITY_META[selectedSkin.rarity];
  const activeWeaponSkins = getSkinsForWeapon(selectedWeapon.id);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* Top Workspace Header */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-lg border border-[#2a3344] bg-[#12161f]/95 px-3 sm:px-4 py-2.5 sm:py-3 text-[#f3f5f8] shadow-2xl">
        {/* Brand Lockup */}
        <div className="flex items-center gap-3">
          <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="1.5"
              y="1.5"
              width="33"
              height="33"
              rx="6"
              fill="#1a2232"
              stroke="#f59e0b"
              strokeWidth="2"
            />
            <circle cx="18" cy="18" r="8.5" stroke="#f3f5f8" strokeWidth="2" />
            <circle cx="18" cy="18" r="3" fill="#f59e0b" />
            <path
              d="M18 5.5V10.5M18 25.5V30.5M5.5 18H10.5M25.5 18H30.5"
              stroke="#94a3b8"
              strokeWidth="1.8"
              strokeLinecap="square"
            />
          </svg>
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight text-white leading-none">
              TOYBLAST ARENA
            </h1>
            <p className="mt-1 text-[11px] font-semibold tracking-wide text-[#95a1b5]">
              4v4 Paintball League
            </p>
          </div>
        </div>

        {/* Separated Workspace Sections: Play / Characters / Weapons */}
        <nav
          aria-label="Lobby Sections"
          className="flex items-center rounded-md border border-[#252d3d] bg-[#0d1118] p-1 gap-1"
        >
          {(
            [
              { id: 'play', label: 'Play' },
              { id: 'characters', label: `Characters (${CHARACTER_ROSTER.length})` },
              { id: 'weapons', label: `Weapons (${WEAPON_ARSENAL.length})` },
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSection(tab.id)}
                className={`rounded-xs px-2.5 sm:px-4 py-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-[#0f131b]'
                    : 'text-[#95a1b5] hover:bg-[#19202e] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onCycleTimeOfDay}
            title="Cycle arena lighting (shifts automatically each round)"
            className="flex items-center gap-1.5 rounded-md border border-[#2a3344] bg-[#171d29] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#435069] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {timeOfDay === 'day' && <Sun className="h-3.5 w-3.5 text-amber-300" />}
            {timeOfDay === 'sunset' && (
              <Sunset className="h-3.5 w-3.5 text-orange-300" />
            )}
            {timeOfDay === 'night' && <Moon className="h-3.5 w-3.5 text-sky-300" />}
            <span className={TOD_META[timeOfDay].colorClass}>
              {TOD_META[timeOfDay].label}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGacha}
            className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-[#1a202c] px-3 py-1.5 text-xs font-bold transition-colors hover:border-amber-400 hover:bg-[#222938] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono-num text-amber-300">{progression.coins}</span>
            <span className="border-l border-[#2a3344] pl-2 text-white">
              Skin Spin
            </span>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            className="hidden xl:flex items-center gap-2 rounded-md border border-[#252d3d] bg-[#141822] px-3 py-1.5 text-xs font-semibold text-[#8492a6] whitespace-nowrap shrink-0 cursor-not-allowed"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Online Multiplayer</span>
            <span className="inline-flex items-center gap-1 border-l border-[#2a3344] pl-2 text-[10px] font-bold tracking-wider text-amber-300">
              <Lock className="h-2.5 w-2.5" />
              COMING SOON
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMobileMode}
            title="Switch between Desktop (Mouse & Keyboard) and Mobile Touch controls"
            className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isMobileMode
                ? 'border-amber-400/75 bg-[#202636] text-amber-300'
                : 'border-[#2a3344] bg-[#171d29] text-white hover:border-[#435069]'
            }`}
          >
            {isMobileMode ? (
              <Smartphone className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Monitor className="h-3.5 w-3.5 text-[#95a1b5]" />
            )}
            <span>{isMobileMode ? 'Mobile On' : 'Mobile Mode'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 rounded-md border border-[#2a3344] bg-[#171d29] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:border-[#435069] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-[#95a1b5]" />
            <span>Settings</span>
          </button>
        </div>
      </header>

      {/* Main Content Split: Focused Left Workspace + Unobstructed Right 3D Stage */}
      <div className="mt-3 sm:mt-4 flex flex-1 items-stretch justify-between gap-4 min-h-0">
        {section === 'play' && (
          <aside className="pointer-events-auto flex w-full max-w-[430px] flex-col justify-between rounded-lg border border-[#2a3344] bg-[#12161f]/95 p-5 text-[#f3f5f8] shadow-2xl overflow-y-auto">
            <div className="space-y-5">
              {/* Active Loadout Quick Cards */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-[#8492a6]">
                  Active Squad Loadout
                </div>

                <button
                  type="button"
                  onClick={() => onChangeSection('characters')}
                  className="w-full flex items-center justify-between gap-3 rounded-md border border-[#2a3344] bg-[#161b25] p-3 text-left transition-colors hover:border-amber-400/70 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 overflow-hidden"
                      style={{ backgroundColor: selectedChar.jacketAccentCss }}
                    >
                      <div
                        className="h-6 w-6 rounded-full border-2 border-[#12161f]"
                        style={{ backgroundColor: selectedChar.skinCss }}
                      />
                      <div
                        className="absolute top-0 inset-x-0 h-3"
                        style={{ backgroundColor: selectedChar.hairCss }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                        Competitor
                      </div>
                      <div className="font-display text-base font-bold text-white truncate">
                        {selectedChar.name} ·{' '}
                        <span className="text-xs font-semibold text-[#95a1b5]">
                          {selectedChar.role}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
                    Change <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeSection('weapons')}
                  className="w-full flex items-center justify-between gap-3 rounded-md border border-[#2a3344] bg-[#161b25] p-3 text-left transition-colors hover:border-amber-400/70 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-11 w-11 rounded-md border border-white/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${selectedSkin.swatchCss} 55%, ${selectedSkin.secondaryCss} 55%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        <span style={{ color: weaponRarity.colorCss }}>
                          {weaponRarity.label}
                        </span>
                        <span className="text-[#52607a]">·</span>
                        <span className="text-[#95a1b5]">{selectedWeapon.category}</span>
                      </div>
                      <div className="font-display text-base font-bold text-white truncate">
                        {selectedWeapon.name}
                      </div>
                      <div className="text-[11px] font-semibold truncate">
                        <span style={{ color: skinRarity.colorCss }}>
                          {selectedSkin.label}
                        </span>
                        <span className="text-[#8492a6]">
                          {' '}· {selectedWeapon.scopeZoomLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 whitespace-nowrap shrink-0">
                    Armory <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>

              {/* Game Mode Selector */}
              <div className="space-y-2.5 border-t border-[#252d3d] pt-4">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-[#8492a6]">
                  <span>Match Mode</span>
                  <span className="text-[#cbd5e1]">Bot AI: {difficulty.toUpperCase()}</span>
                </div>

                <div className="rounded-md border border-amber-400/80 bg-[#18202e] p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      4v4 SQUAD ARENA
                    </span>
                    <span>ACTIVE</span>
                  </div>
                  <div className="mt-1 font-display text-base font-bold text-white">
                    Team Deathmatch
                  </div>
                  <p className="mt-0.5 text-xs text-[#9aa6b8]">
                    First team to 25 eliminations wins. Earn coins from match results, kills, and multi-kills.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div
                    aria-disabled="true"
                    className="rounded-md border border-[#232b3b] bg-[#141923] p-3 opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#8492a6]">
                      <Crosshair className="h-3.5 w-3.5" />
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" /> NEXT UPDATE
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-[#cbd5e1]">
                      Free-For-All
                    </div>
                  </div>

                  <div
                    aria-disabled="true"
                    className="rounded-md border border-[#232b3b] bg-[#141923] p-3 opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#8492a6]">
                      <Skull className="h-3.5 w-3.5" />
                      <span className="inline-flex items-center gap-1">
                        <Lock className="h-2.5 w-2.5" /> NEXT UPDATE
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-[#cbd5e1]">
                      Wave Survival
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Play Action */}
            <div className="mt-5 space-y-2.5 border-t border-[#252d3d] pt-4">
              <button
                type="button"
                onClick={onStartMatch}
                className="w-full flex items-center justify-center gap-2.5 rounded-md bg-amber-400 px-6 py-3.5 font-display text-base font-extrabold uppercase tracking-wide text-[#0f131b] transition-colors hover:bg-amber-300 active:bg-amber-500 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-[#0f131b]" />
                <span>Play Team Deathmatch</span>
              </button>

              <div className="flex items-center justify-between text-[11px] font-semibold text-[#8492a6]">
                <span>
                  {progression.totalMatches} Matches · {progression.totalWins} Wins
                </span>
                <span>
                  {isMobileMode ? 'Touch controls enabled' : 'Press Enter to deploy'}
                </span>
              </div>
            </div>
          </aside>
        )}

        {section === 'characters' && (
          <aside className="pointer-events-auto flex w-full max-w-[440px] flex-col rounded-lg border border-[#2a3344] bg-[#12161f]/95 text-[#f3f5f8] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#252d3d] px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-extrabold uppercase tracking-wide text-white">
                  Competitor Roster
                </h2>
                <p className="text-xs text-[#95a1b5]">
                  Select your human competitor · Inspect live on the right stage
                </p>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {selectedChar.name}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {CHARACTER_ROSTER.map((char) => {
                const active = progression.selectedCharacter === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => onSelectCharacter(char.id)}
                    className={`w-full flex items-start gap-3.5 rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-[#1c2331]'
                        : 'border-[#252d3d] bg-[#161b25] hover:border-[#3c485e]'
                    }`}
                  >
                    <div
                      className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-white/15 overflow-hidden"
                      style={{ backgroundColor: char.jacketAccentCss }}
                    >
                      <div
                        className="h-7 w-7 rounded-full border-2 border-[#12161f]"
                        style={{ backgroundColor: char.skinCss }}
                      />
                      <div
                        className="absolute top-0 inset-x-0 h-3.5"
                        style={{ backgroundColor: char.hairCss }}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-base font-bold text-white">
                          {char.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[#95a1b5]">
                          {char.gender} · {char.role}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#9aa6b8]">
                        {char.bio}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#252d3d] bg-[#0f131b] px-4 py-3">
              <button
                type="button"
                onClick={() => onChangeSection('weapons')}
                className="flex items-center gap-1.5 rounded-md border border-[#2a3344] bg-[#171d29] px-3.5 py-2 text-xs font-bold text-white hover:border-[#435069] whitespace-nowrap cursor-pointer"
              >
                <span>Equip Weapons</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onStartMatch}
                className="flex items-center gap-2 rounded-md bg-amber-400 px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-[#0f131b] hover:bg-amber-300 whitespace-nowrap cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#0f131b]" />
                <span>Play TDM</span>
              </button>
            </div>
          </aside>
        )}

        {section === 'weapons' && (
          <aside className="pointer-events-auto flex w-full max-w-[495px] flex-col rounded-lg border border-[#2a3344] bg-[#12161f]/95 text-[#f3f5f8] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#252d3d] px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-extrabold uppercase tracking-wide text-white">
                  Weapons & Exclusive Skins
                </h2>
                <p className="text-xs text-[#95a1b5]">
                  Every weapon carries dedicated optics, attachments & finishes
                </p>
              </div>
              <span
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: weaponRarity.colorCss }}
              >
                {weaponRarity.label}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* 6 Weapons Roster */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WEAPON_ARSENAL.map((w) => {
                  const active = progression.selectedWeapon === w.id;
                  const rarity = RARITY_META[w.rarity];
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onSelectWeapon(w.id)}
                      className={`rounded-md border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-[#1c2331]'
                          : 'border-[#252d3d] bg-[#161b25] hover:border-[#3c485e]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[10px] font-extrabold uppercase tracking-wider"
                          style={{ color: rarity.colorCss }}
                        >
                          {rarity.label}
                        </span>
                        <span className="font-mono-num text-[10px] font-semibold text-[#8492a6]">
                          {w.magSize} CELL
                        </span>
                      </div>
                      <div className="mt-0.5 font-display text-sm font-bold text-white truncate">
                        {w.name}
                      </div>
                      <div className="text-[11px] text-[#95a1b5] truncate">
                        {w.category}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Weapon Attachments & Performance */}
              <div className="rounded-md border border-[#252d3d] bg-[#151a24] p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-extrabold text-white">
                        {selectedWeapon.name}
                      </h3>
                      <span
                        className="text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ color: weaponRarity.colorCss }}
                      >
                        {weaponRarity.label}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#9aa6b8]">
                      {selectedWeapon.tagline}
                    </p>
                  </div>
                </div>

                {/* Attachments */}
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8492a6] mb-1.5">
                    Fitted Attachments & Optic
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {selectedWeapon.attachments.map((att) => (
                      <div
                        key={att}
                        className="rounded-xs border border-[#252d3d] bg-[#0f131b] px-2.5 py-1 text-[11px] font-semibold text-[#cbd5e1] truncate"
                      >
                        {att}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weapon Stats */}
                <div className="grid grid-cols-3 gap-3 pt-1 text-[10px] font-bold text-[#95a1b5]">
                  <div>
                    <div className="flex justify-between">
                      <span>POWER</span>
                      <span className="font-mono-num text-white">
                        {selectedWeapon.statPower}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 bg-[#0d1118] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${selectedWeapon.statPower}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>FIRE RATE</span>
                      <span className="font-mono-num text-white">
                        {selectedWeapon.statRate}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 bg-[#0d1118] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${selectedWeapon.statRate}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>RANGE</span>
                      <span className="font-mono-num text-white">
                        {selectedWeapon.statRange}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 bg-[#0d1118] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${selectedWeapon.statRange}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Weapon-Exclusive Skins (Only skins crafted for selectedWeapon!) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#95a1b5]">
                    {selectedWeapon.name} Exclusive Skins ({activeWeaponSkins.length})
                  </span>
                  <button
                    type="button"
                    onClick={onOpenGacha}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" /> Roll in Skin Spin
                  </button>
                </div>

                <div className="space-y-2">
                  {activeWeaponSkins.map((skin) => {
                    const owned = progression.unlockedSkins.includes(skin.id);
                    const equipped = equippedSkinId === skin.id;
                    const rarity = RARITY_META[skin.rarity];

                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() =>
                          owned
                            ? onEquipSkin(selectedWeapon.id, skin.id)
                            : onOpenGacha()
                        }
                        className={`w-full flex items-center justify-between gap-3 rounded-md border p-2.5 text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'border-amber-400 bg-[#1c2331]'
                            : owned
                              ? 'border-[#2a3344] bg-[#161b25] hover:border-[#465570]'
                              : 'border-[#202736] bg-[#12161f] opacity-75 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="h-9 w-9 rounded-xs border border-white/20 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${skin.swatchCss} 55%, ${skin.secondaryCss} 55%)`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white truncate">
                                {skin.label}
                              </span>
                              <span
                                className="text-[10px] font-extrabold uppercase tracking-wider"
                                style={{ color: rarity.colorCss }}
                              >
                                {rarity.label}
                              </span>
                            </div>
                            <div className="text-[11px] font-medium text-[#95a1b5] truncate">
                              {skin.animationLabel
                                ? `Animated: ${skin.animationLabel}`
                                : 'Standard tactical finish'}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-[11px] font-bold">
                          {equipped ? (
                            <span className="inline-flex items-center gap-1 text-amber-300">
                              <Check className="h-3.5 w-3.5" /> Equipped
                            </span>
                          ) : owned ? (
                            <span className="text-[#cbd5e1]">Equip</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#8492a6]">
                              <Lock className="h-3 w-3" /> Spin
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#252d3d] bg-[#0f131b] px-4 py-3">
              <button
                type="button"
                onClick={() => onChangeSection('characters')}
                className="flex items-center gap-1.5 rounded-md border border-[#2a3344] bg-[#171d29] px-3.5 py-2 text-xs font-bold text-white hover:border-[#435069] whitespace-nowrap cursor-pointer"
              >
                <span>View Character</span>
              </button>
              <button
                type="button"
                onClick={onStartMatch}
                className="flex items-center gap-2 rounded-md bg-amber-400 px-5 py-2 font-display text-xs font-extrabold uppercase tracking-wide text-[#0f131b] hover:bg-amber-300 whitespace-nowrap cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#0f131b]" />
                <span>Play TDM</span>
              </button>
            </div>
          </aside>
        )}

        {/* Right Stage Overlay: Minimal Legend + Keybind Bar */}
        <div className="hidden lg:flex flex-1 flex-col items-end justify-end gap-2">
          {(section === 'characters' || section === 'weapons') && (
            <div className="flex items-center gap-2 rounded-md border border-[#2a3344] bg-[#12161f]/90 px-3 py-1.5 text-[11px] font-semibold text-[#cbd5e1]">
              <MoveHorizontal className="h-3.5 w-3.5 text-amber-400" />
              <span>
                Drag anywhere on the 3D viewport to rotate{' '}
                {section === 'weapons' ? selectedWeapon.name : selectedChar.name}
              </span>
            </div>
          )}

          {section === 'weapons' && selectedSkin.animationLabel && (
            <div
              className="rounded-md border px-3.5 py-2 text-right shadow-lg"
              style={{
                borderColor: skinRarity.borderCss,
                backgroundColor: 'rgba(18, 22, 31, 0.92)',
              }}
            >
              <div
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: skinRarity.colorCss }}
              >
                {skinRarity.label} Live 3D Effect
              </div>
              <div className="text-xs font-bold text-white">
                {selectedSkin.animationLabel}
              </div>
            </div>
          )}

          <div className="rounded-md border border-[#252d3d] bg-[#12161f]/90 px-3.5 py-1.5 text-[11px] font-semibold text-[#cbd5e1]">
            WASD Move · C Crouch · Shift Sprint · Space Jump · LMB Shoot · RMB Scope · R Reload · Hold T Emote
          </div>
        </div>
      </div>
    </div>
  );
};
