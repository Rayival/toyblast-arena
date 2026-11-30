import React, { useEffect, useRef, useState } from 'react';
import { Check, Coins, Lock, RotateCw, Sparkles, X } from 'lucide-react';
import {
  PlayerProgression,
  WeaponId,
  WeaponSkinId,
} from '../types/game';
import {
  GACHA_POOL,
  GACHA_SPIN_COST,
  GachaRollOutcome,
  rollGachaSkin,
} from '../utils/progression';
import {
  getSkinsForWeapon,
  RARITY_META,
  WEAPON_ARSENAL,
  WEAPON_MAP,
  WEAPON_SKIN_CATALOG,
  WEAPON_SKIN_MAP,
} from '../utils/weapons';

interface GachaModalProps {
  progression: PlayerProgression;
  onSpinComplete: (outcome: GachaRollOutcome) => void;
  onEquipSkin: (weaponId: WeaponId, skinId: WeaponSkinId) => void;
  onTickSound: () => void;
  onRevealSound: (rarity: GachaRollOutcome['rarity']) => void;
  onClose: () => void;
}

const TILE_WIDTH = 148;
const TILE_GAP = 10;
const STEP_PX = TILE_WIDTH + TILE_GAP;
const TARGET_INDEX = 24;
const TOTAL_TILES = 30;

export const GachaModal: React.FC<GachaModalProps> = ({
  progression,
  onSpinComplete,
  onEquipSkin,
  onTickSound,
  onRevealSound,
  onClose,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [reelSkins, setReelSkins] = useState<WeaponSkinId[]>(() =>
    Array.from({ length: TOTAL_TILES }, (_, i) =>
      GACHA_POOL[i % GACHA_POOL.length].id,
    ),
  );
  const [translateX, setTranslateX] = useState(0);
  const [lastOutcome, setLastOutcome] = useState<GachaRollOutcome | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
      timersRef.current = [];
    };
  }, []);

  const canAfford = progression.coins >= GACHA_SPIN_COST;

  const handleSpin = () => {
    if (isSpinning || !canAfford) return;

    const outcome = rollGachaSkin(progression.unlockedSkins);
    const track: WeaponSkinId[] = [];
    for (let i = 0; i < TOTAL_TILES; i++) {
      if (i === TARGET_INDEX) {
        track.push(outcome.skinId);
      } else {
        const rand =
          GACHA_POOL[Math.floor(Math.random() * GACHA_POOL.length)];
        track.push(rand.id);
      }
    }

    setLastOutcome(null);
    setReelSkins(track);
    setTranslateX(0);
    setIsSpinning(true);

    const containerWidth = containerRef.current?.clientWidth ?? 640;
    const jitter = (Math.random() - 0.5) * 36;
    const targetOffset =
      TARGET_INDEX * STEP_PX + TILE_WIDTH / 2 - containerWidth / 2 + jitter;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTranslateX(-targetOffset);
      });
    });

    [140, 260, 400, 560, 740, 950, 1200, 1480, 1820, 2200].forEach((ms) => {
      const id = window.setTimeout(() => onTickSound(), ms);
      timersRef.current.push(id);
    });

    const finishId = window.setTimeout(() => {
      setIsSpinning(false);
      setLastOutcome(outcome);
      onRevealSound(outcome.rarity);
      onSpinComplete(outcome);
    }, 2650);
    timersRef.current.push(finishId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 select-none">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#2a3344] bg-[#12161f] text-[#f3f5f8] shadow-2xl">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#252d3d] bg-[#12161f] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
              WEAPON-EXCLUSIVE SKIN SPIN
            </h2>
            <p className="text-xs font-medium text-[#95a1b5]">
              Every finish is crafted for a specific weapon · {progression.unlockedSkins.length} of{' '}
              {WEAPON_SKIN_CATALOG.length} collected
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-[#1a202c] px-3 py-1.5">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-mono-num text-sm font-bold text-amber-300">
                {progression.coins} Coins
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSpinning}
              aria-label="Close Skin Spin"
              className="rounded-md border border-[#2a3344] bg-[#181e2b] p-2 text-[#95a1b5] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Mechanical Prize Reel */}
          <section className="rounded-md border border-[#252d3d] bg-[#0d1118] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#95a1b5]">
              <span>DROP ODDS: Rare 48% · Epic 30% · Legendary 15% · Mythic 7%</span>
              <span>Duplicates refund 45–160 Coins</span>
            </div>

            <div
              ref={containerRef}
              className="relative h-32 w-full overflow-hidden rounded-md border border-[#2a3344] bg-[#11151d]"
            >
              <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-0.5 -translate-x-1/2 bg-amber-400" />
              <div className="pointer-events-none absolute top-0 left-1/2 z-10 -translate-x-1/2 border-x-6 border-t-6 border-x-transparent border-t-amber-400" />

              <div
                className="flex h-full items-center pl-0"
                style={{
                  gap: `${TILE_GAP}px`,
                  transform: `translate3d(${translateX}px, 0, 0)`,
                  transition: isSpinning
                    ? 'transform 2.6s cubic-bezier(0.1, 0.86, 0.2, 1)'
                    : 'none',
                }}
              >
                {reelSkins.map((skinId, idx) => {
                  const style = WEAPON_SKIN_MAP[skinId];
                  const rarity = RARITY_META[style.rarity];
                  const weapon = WEAPON_MAP[style.weaponId];
                  return (
                    <div
                      key={`${skinId}-${idx}`}
                      style={{
                        width: `${TILE_WIDTH}px`,
                        borderColor: rarity.borderCss,
                      }}
                      className="flex h-25 shrink-0 flex-col justify-between rounded-md border bg-[#171d29] p-2.5"
                    >
                      <div
                        className="h-7 w-full rounded-xs border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${style.swatchCss} 55%, ${style.secondaryCss} 55%)`,
                        }}
                      />
                      <div>
                        <div className="truncate text-xs font-bold text-white">
                          {style.label}
                        </div>
                        <div className="truncate text-[10px] font-semibold text-[#95a1b5]">
                          {weapon.name}
                        </div>
                        <div
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: rarity.colorCss }}
                        >
                          {rarity.label}
                          {rarity.hasAnimation ? ' · Animated' : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Spin Action & Outcome Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-h-[40px] flex items-center">
                {lastOutcome ? (
                  <div className="flex items-center gap-3">
                    <span
                      className="h-7 w-7 rounded-xs border border-white/20 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${WEAPON_SKIN_MAP[lastOutcome.skinId].swatchCss} 55%, ${WEAPON_SKIN_MAP[lastOutcome.skinId].secondaryCss} 55%)`,
                      }}
                    />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {lastOutcome.isDuplicate ? 'Duplicate Rolled: ' : 'Unlocked: '}
                        <span
                          style={{
                            color: RARITY_META[lastOutcome.rarity].colorCss,
                          }}
                        >
                          {WEAPON_SKIN_MAP[lastOutcome.skinId].label}
                        </span>
                        <span className="text-[#95a1b5]">
                          {' '}· {WEAPON_MAP[lastOutcome.weaponId].name} Only
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#95a1b5]">
                        {lastOutcome.isDuplicate
                          ? `Refunded +${lastOutcome.refundCoins} Coins`
                          : `Equipped onto ${WEAPON_MAP[lastOutcome.weaponId].name}${
                              WEAPON_SKIN_MAP[lastOutcome.skinId].animationLabel
                                ? ` · ${WEAPON_SKIN_MAP[lastOutcome.skinId].animationLabel}`
                                : ''
                            }`}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-medium text-[#95a1b5]">
                    {isSpinning
                      ? 'Rolling weapon-exclusive skin reel...'
                      : 'Epic, Legendary, and Mythic skins feature live 3D weapon animations.'}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || !canAfford}
                className="flex items-center justify-center gap-2 rounded-md bg-amber-400 px-5 py-2.5 font-display text-sm font-extrabold uppercase tracking-wide text-[#0f131b] transition-colors hover:bg-amber-300 disabled:bg-[#242c3d] disabled:text-[#6b768a] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSpinning ? (
                  <RotateCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>
                  {isSpinning
                    ? 'Spinning...'
                    : canAfford
                      ? `Spin 1× · ${GACHA_SPIN_COST} Coins`
                      : `Need ${GACHA_SPIN_COST} Coins`}
                </span>
              </button>
            </div>
          </section>

          {/* Weapon-by-Weapon Exclusive Skin Vault */}
          <section className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#95a1b5]">
              <span>Collection by Weapon</span>
              <span>Click any owned skin to equip on its weapon</span>
            </div>

            <div className="space-y-3">
              {WEAPON_ARSENAL.map((weapon) => {
                const weaponSkins = getSkinsForWeapon(weapon.id);
                const equippedForWeapon = progression.equippedSkins[weapon.id];
                const weaponRarity = RARITY_META[weapon.rarity];

                return (
                  <div
                    key={weapon.id}
                    className="rounded-md border border-[#252d3d] bg-[#141923] p-3.5"
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">
                          {weapon.name}
                        </span>
                        <span
                          className="text-[10px] font-extrabold uppercase tracking-wider"
                          style={{ color: weaponRarity.colorCss }}
                        >
                          {weaponRarity.label}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#8492a6]">
                        {weapon.category}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {weaponSkins.map((skin) => {
                        const owned = progression.unlockedSkins.includes(skin.id);
                        const equipped = equippedForWeapon === skin.id;
                        const rarity = RARITY_META[skin.rarity];

                        return (
                          <button
                            key={skin.id}
                            type="button"
                            disabled={!owned || isSpinning}
                            onClick={() => owned && onEquipSkin(weapon.id, skin.id)}
                            className={`flex flex-col justify-between rounded-md border p-2.5 text-left transition-colors ${
                              equipped
                                ? 'border-amber-400 bg-[#1c2331]'
                                : owned
                                  ? 'border-[#2a3344] bg-[#181e2b] hover:border-[#465570] cursor-pointer'
                                  : 'border-[#1f2634] bg-[#11151d] opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <div
                              className="h-7 w-full rounded-xs border border-white/15"
                              style={{
                                background: `linear-gradient(135deg, ${skin.swatchCss} 60%, ${skin.secondaryCss} 60%)`,
                              }}
                            />

                            <div className="mt-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-xs font-bold text-white">
                                  {skin.label}
                                </span>
                                {equipped ? (
                                  <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                ) : !owned ? (
                                  <Lock className="h-3 w-3 text-[#6b768a] shrink-0" />
                                ) : null}
                              </div>

                              <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                                <span style={{ color: rarity.colorCss }}>
                                  {rarity.label}
                                </span>
                                <span className="text-[#8492a6]">
                                  {equipped ? 'Equipped' : owned ? 'Owned' : 'Locked'}
                                </span>
                              </div>
                              {skin.animationLabel && (
                                <div className="mt-1 truncate text-[10px] font-semibold text-amber-300/90">
                                  FX: {skin.animationLabel}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
