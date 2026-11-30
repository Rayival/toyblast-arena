import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Crosshair, Flame } from 'lucide-react';
import { GameSettings, HudSnapshot, KillFeedEntry } from '../types/game';
import { CROSSHAIR_COLOR_MAP } from '../utils/settings';
import { RARITY_META, WEAPON_MAP } from '../utils/weapons';

interface HudOverlayProps {
  hud: HudSnapshot;
  settings: GameSettings;
  isMobileMode?: boolean;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  settings,
  isMobileMode = false,
}) => {
  const chColor = CROSSHAIR_COLOR_MAP[settings.crosshairColor];
  const spread = hud.crosshairSpread;
  const gap = Math.max(2.5, 6.5 + spread);
  const armLength = Math.max(7, Math.min(15, 9.5 + Math.max(0, spread) * 0.22));
  const ringSize = Math.max(14, 24 + spread * 2.1);
  const hipOpacity = Math.max(0, 1 - Math.max(0, hud.scopeProgress - 0.15) / 0.4);
  const scopedInnerRadius = Math.max(
    4.5,
    (WEAPON_MAP[hud.weaponId]?.reticleStyle === 'long' ? 7 : 12) +
      Math.max(0, spread) * 0.85,
  );
  const rarityMeta = RARITY_META[hud.weaponRarity];
  const reticleStyle = WEAPON_MAP[hud.weaponId]?.reticleStyle ?? 'acog';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none overflow-hidden">
      {/* Subtle Radial Damage Vignette */}
      {hud.damageFlash > 0.02 && (
        <div
          className="fixed inset-0"
          style={{
            opacity: hud.damageFlash * 0.55,
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(225, 29, 72, 0.85) 100%)',
          }}
        />
      )}

      {/* Top Row: FPS/KDA (Left), Team Scoreboard (Center), Mini-Map + Kill Feed (Right) */}
      <div
        className={`flex items-start justify-between ${
          isMobileMode ? 'p-2.5 sm:p-4 gap-2 sm:gap-4' : 'p-4 sm:p-5 gap-4'
        }`}
      >
        <div className="flex flex-col gap-1.5">
          {settings.showFps && (
            <div className="inline-flex items-center rounded-md bg-[#12161f]/90 border border-[#2a3344] px-2.5 sm:px-3 py-1 font-mono-num text-[11px] sm:text-xs font-bold text-emerald-400">
              {hud.fps} FPS
            </div>
          )}
          <div className="rounded-md bg-[#12161f]/90 border border-[#2a3344] px-2.5 sm:px-3 py-1 font-mono-num text-[11px] sm:text-xs font-bold text-[#cbd5e1] whitespace-nowrap">
            ELIMS <span className="text-amber-300">{hud.playerKills}</span>
            <span className="mx-1 sm:mx-1.5 text-[#52607a]">·</span>
            DEATHS <span className="text-rose-300">{hud.playerDeaths}</span>
          </div>
        </div>

        {/* Top-Center: Live TDM Scoreboard */}
        <div className="flex items-center rounded-md border border-[#2a3344] bg-[#12161f]/92 px-2.5 sm:px-4 py-1.5 sm:py-2 shadow-xl gap-2.5 sm:gap-4">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-sky-400">
              BLUE
            </span>
            <span className="min-w-[2ch] text-center font-mono-num text-lg sm:text-2xl font-bold text-white">
              {hud.blueScore}
            </span>
          </div>

          <div className="flex flex-col items-center border-x border-[#252d3d] px-2 sm:px-3">
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-[#8492a6] whitespace-nowrap">
              R{hud.roundNumber} ·{' '}
              {hud.timeOfDay === 'day'
                ? 'DAY'
                : hud.timeOfDay === 'sunset'
                  ? 'SUNSET'
                  : 'NIGHT'}
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-300">
              {formatTime(hud.matchTimeRemaining)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <span className="min-w-[2ch] text-center font-mono-num text-lg sm:text-2xl font-bold text-white">
              {hud.redScore}
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-rose-400">
              RED
            </span>
          </div>
        </div>

        {/* Top-Right: Tactical Mini-Map + Kill Feed */}
        <div className="flex flex-col items-end gap-2">
          <div
            className={`${
              isMobileMode
                ? 'w-[96px] sm:w-[148px] p-1.5 sm:p-2'
                : 'w-[128px] sm:w-[168px] p-2'
            } rounded-md border border-[#2a3344] bg-[#12161f]/92 shadow-xl`}
          >
            <div className="mb-1 flex items-center justify-between px-0.5 text-[9px] font-bold uppercase tracking-widest text-[#95a1b5]">
              <span>RADAR</span>
              <span className="text-sky-400">4v4</span>
            </div>

            <div className="relative aspect-square w-full overflow-hidden rounded-xs border border-[#252d3d] bg-[#0b0e14]">
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full"
                aria-label="Tactical Mini-Map"
              >
                <rect x="0" y="0" width="100" height="16" fill="rgba(244, 63, 94, 0.18)" />
                <rect x="0" y="84" width="100" height="16" fill="rgba(56, 189, 248, 0.18)" />

                <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(148,163,184,0.14)" strokeWidth="0.6" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(148,163,184,0.18)" strokeWidth="0.6" />

                {(() => {
                  const half = hud.minimap.arenaHalfSize || 31.5;
                  const toPct = (v: number) => ((v + half) / (2 * half)) * 100;
                  const rampX = toPct(-1.8);
                  const rampW = toPct(1.8) - rampX;
                  const northY = toPct(-10.2);
                  const northH = toPct(-4.2) - northY;
                  const southY = toPct(4.2);
                  const southH = toPct(10.2) - southY;

                  return (
                    <>
                      <rect
                        x={rampX}
                        y={northY}
                        width={rampW}
                        height={northH}
                        fill="rgba(251, 191, 36, 0.4)"
                      />
                      <rect
                        x={rampX}
                        y={southY}
                        width={rampW}
                        height={southH}
                        fill="rgba(251, 191, 36, 0.4)"
                      />
                      {hud.minimap.obstacles.map((obs, idx) => {
                        const x = toPct(obs.minX);
                        const y = toPct(obs.minZ);
                        const w = Math.max(1.5, toPct(obs.maxX) - x);
                        const h = Math.max(1.5, toPct(obs.maxZ) - y);
                        return (
                          <rect
                            key={idx}
                            x={x}
                            y={y}
                            width={w}
                            height={h}
                            rx="0.8"
                            fill={
                              obs.isTower
                                ? 'rgba(56, 189, 248, 0.28)'
                                : 'rgba(148, 163, 184, 0.35)'
                            }
                            stroke={
                              obs.isTower
                                ? 'rgba(56, 189, 248, 0.7)'
                                : 'rgba(203, 213, 225, 0.25)'
                            }
                            strokeWidth="0.6"
                          />
                        );
                      })}

                      {hud.minimap.actors.map((actor) => {
                        if (actor.isDead) return null;
                        const cx = toPct(actor.x);
                        const cy = toPct(actor.z);
                        const isAlly = actor.team === 'blue';
                        return (
                          <circle
                            key={actor.id}
                            cx={cx}
                            cy={cy}
                            r="2.8"
                            fill={isAlly ? '#38bdf8' : '#fb7185'}
                            stroke="#0f172a"
                            strokeWidth="0.9"
                          />
                        );
                      })}

                      {!hud.isDead && (() => {
                        const px = toPct(hud.minimap.playerX);
                        const py = toPct(hud.minimap.playerZ);
                        const rotDeg = -(hud.minimap.playerYaw * 180) / Math.PI;
                        return (
                          <g transform={`translate(${px}, ${py}) rotate(${rotDeg})`}>
                            <path
                              d="M 0 0 L -8 -16 A 18 18 0 0 1 8 -16 Z"
                              fill="rgba(250, 204, 21, 0.22)"
                            />
                            <path
                              d="M 0 -5.2 L 4.0 4.2 L 0 2.0 L -4.0 4.2 Z"
                              fill="#facc15"
                              stroke="#0f172a"
                              strokeWidth="1"
                              strokeLinejoin="round"
                            />
                          </g>
                        );
                      })()}
                    </>
                  );
                })()}
              </svg>
            </div>

            <div className="mt-1.5 flex items-center justify-between px-0.5 text-[9px] font-bold text-[#95a1b5]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                YOU
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                ALLY
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                ENEMY
              </span>
            </div>
          </div>

          {/* Animated, Color-Coded Kill Feed beneath Mini-Map (slides in, fades out after 3s) */}
          <div className="flex flex-col items-end gap-1.5 min-w-[210px]">
            <AnimatePresence initial={false} mode="popLayout">
              {hud.killFeed.map((entry: KillFeedEntry) => {
                const isStreak = entry.kind === 'streak';
                const isHeadshot = entry.kind === 'headshot';

                const cardTheme = isStreak
                  ? 'border-amber-400/80 bg-[#1f180e]/94 shadow-[0_8px_20px_rgba(245,158,11,0.22)]'
                  : isHeadshot
                    ? 'border-rose-400/75 bg-[#21121a]/94 shadow-[0_8px_20px_rgba(244,63,94,0.2)]'
                    : 'border-[#2a3344] bg-[#12161f]/90 shadow-lg';

                return (
                  <motion.div
                    key={entry.id}
                    layout="position"
                    initial={{ opacity: 0, x: 44, scale: 0.96 }}
                    animate={{
                      opacity: 1,
                      x: 0,
                      scale: 1,
                      transition: {
                        type: 'spring',
                        stiffness: 460,
                        damping: 34,
                        mass: 0.85,
                      },
                    }}
                    exit={{
                      opacity: 0,
                      x: 24,
                      scale: 0.96,
                      transition: { duration: 0.25, ease: 'easeIn' },
                    }}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-bold backdrop-blur-xs ${cardTheme}`}
                  >
                    {isStreak && (
                      <span className="inline-flex items-center gap-1 rounded-[3px] border border-amber-400/45 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                        <Flame className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                        {entry.badge ?? 'STREAK'}
                      </span>
                    )}

                    {isHeadshot && (
                      <span className="inline-flex items-center gap-1 rounded-[3px] border border-rose-400/45 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-rose-200">
                        <Crosshair className="h-2.5 w-2.5 shrink-0 text-rose-300" />
                        HEADSHOT
                      </span>
                    )}

                    <span
                      className={
                        entry.killerTeam === 'blue' ? 'text-sky-400' : 'text-rose-400'
                      }
                    >
                      {entry.killerName}
                    </span>

                    {entry.isHeadshot ? (
                      <Crosshair
                        className={`h-3 w-3 shrink-0 ${
                          isStreak ? 'text-amber-300' : 'text-rose-300'
                        }`}
                        aria-label="Headshot elimination"
                      />
                    ) : (
                      <ArrowRight
                        className={`h-3 w-3 shrink-0 ${
                          isStreak ? 'text-amber-400/80' : 'text-[#6b768a]'
                        }`}
                        aria-hidden="true"
                      />
                    )}

                    <span
                      className={
                        entry.victimTeam === 'blue' ? 'text-sky-400' : 'text-rose-400'
                      }
                    >
                      {entry.victimName}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Center-Right Multi-Kill & Streak Toast Notifications */}
      <div className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 flex flex-col items-end gap-2 max-w-[260px]">
        <AnimatePresence initial={false} mode="popLayout">
          {hud.streakToasts.map((toast) => {
            const isPlayer = toast.killerId === 'player';
            return (
              <motion.div
                key={toast.id}
                layout="position"
                initial={{ opacity: 0, x: 40, scale: 0.95 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: { type: 'spring', stiffness: 420, damping: 30 },
                }}
                exit={{
                  opacity: 0,
                  x: 24,
                  scale: 0.96,
                  transition: { duration: 0.25, ease: 'easeIn' },
                }}
                className={`rounded-md border ${
                  isPlayer
                    ? 'border-amber-400/80'
                    : toast.killerTeam === 'blue'
                      ? 'border-sky-400/70'
                      : 'border-rose-400/70'
                } bg-[#12161f]/95 px-4 py-2.5 shadow-2xl text-right`}
              >
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#95a1b5]">
                  <span
                    className={
                      toast.killerTeam === 'blue'
                        ? 'text-sky-300'
                        : 'text-rose-300'
                    }
                  >
                    {toast.killerName}
                  </span>{' '}
                  · {toast.isMultiKill ? 'MULTI-KILL' : 'STREAK'}
                </div>
                <div
                  className={`font-display mt-0.5 text-base font-extrabold tracking-tight ${
                    isPlayer ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {toast.title}
                </div>
                <div className="text-[11px] font-medium text-[#cbd5e1]">
                  {toast.subtitle}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Weapon Optical Scope Overlay (Right-Click ADS, tailored per weapon optic) */}
      {!hud.isDead && hud.scopeProgress > 0.2 && (() => {
        const scopeAlpha = Math.min(1, (hud.scopeProgress - 0.2) / 0.55);
        return (
          <div
            className="fixed inset-0 flex items-center justify-center"
            style={{ opacity: scopeAlpha }}
          >
            <div
              className="fixed inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(14, 165, 233, 0.04) 24%, rgba(10, 14, 22, 0.9) 38%, rgba(10, 14, 22, 0.98) 58%)',
              }}
            />

            <svg
              viewBox="0 0 400 400"
              className="relative h-[68vmin] w-[68vmin] max-h-[460px] max-w-[460px]"
              aria-hidden="true"
            >
              <circle cx="200" cy="200" r="186" fill="none" stroke="#0f172a" strokeWidth="12" />
              <circle
                cx="200"
                cy="200"
                r="180"
                fill="none"
                stroke={chColor}
                strokeOpacity="0.65"
                strokeWidth="2"
              />

              {reticleStyle === 'box' && (
                <rect
                  x="132"
                  y="132"
                  width="136"
                  height="136"
                  fill="none"
                  stroke={chColor}
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                  strokeDasharray="16 10"
                />
              )}

              {reticleStyle === 'choke' && (
                <circle
                  cx="200"
                  cy="200"
                  r="58"
                  fill="none"
                  stroke={chColor}
                  strokeOpacity="0.8"
                  strokeWidth="2"
                  strokeDasharray="8 6"
                />
              )}

              {reticleStyle === 'ladder' && (
                <>
                  {[224, 252, 282, 312].map((yPos, idx) => (
                    <line
                      key={yPos}
                      x1={182 - idx * 8}
                      y1={yPos}
                      x2={218 + idx * 8}
                      y2={yPos}
                      stroke={chColor}
                      strokeOpacity="0.8"
                      strokeWidth="1.8"
                    />
                  ))}
                </>
              )}

              {reticleStyle === 'acog' && (
                <path
                  d="M188 214 L200 198 L212 214"
                  fill="none"
                  stroke={chColor}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}

              <line x1="22" y1="200" x2="174" y2="200" stroke="rgba(226, 232, 240, 0.55)" strokeWidth="1.5" />
              <line x1="226" y1="200" x2="378" y2="200" stroke="rgba(226, 232, 240, 0.55)" strokeWidth="1.5" />
              <line x1="200" y1="22" x2="200" y2="174" stroke="rgba(226, 232, 240, 0.55)" strokeWidth="1.5" />
              <line x1="200" y1="226" x2="200" y2="378" stroke="rgba(226, 232, 240, 0.55)" strokeWidth="1.5" />

              {(reticleStyle === 'long' ? [70, 95, 120, 145, 170, 230, 255, 280, 305, 330] : [90, 125, 160, 240, 275, 310]).map((p) => (
                <React.Fragment key={p}>
                  <line x1={p} y1="196" x2={p} y2="204" stroke={chColor} strokeOpacity="0.85" strokeWidth="1.4" />
                  <line x1="196" y1={p} x2="204" y2={p} stroke={chColor} strokeOpacity="0.85" strokeWidth="1.4" />
                </React.Fragment>
              ))}

              <circle
                cx="200"
                cy="200"
                r={scopedInnerRadius}
                fill="none"
                stroke={chColor}
                strokeWidth="1.8"
                strokeOpacity="0.85"
              />
              <circle cx="200" cy="200" r="2.6" fill={chColor} />

              <text
                x="200"
                y="354"
                textAnchor="middle"
                fill={chColor}
                fontSize="11"
                fontWeight="800"
                letterSpacing="2.2"
              >
                {hud.scopeZoomLabel} · [RMB]
              </text>
            </svg>
          </div>
        );
      })()}

      {/* Center Dynamic Crosshair & Hitmarker */}
      {!hud.isDead && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {hipOpacity > 0.02 && (
            <div style={{ opacity: hipOpacity }}>
              {/* Subtle outer spread ring expanding on movement/jump and tightening on crouch/ADS */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border"
                style={{
                  width: `${ringSize}px`,
                  height: `${ringSize}px`,
                  borderColor: chColor,
                  opacity: Math.max(0.18, 0.48 - Math.max(0, spread) * 0.015),
                }}
              />
              <div
                className="h-1 w-1 rounded-full"
                style={{
                  backgroundColor: chColor,
                  transform: `scale(${Math.max(0.8, 1.15 - Math.max(0, spread) * 0.015)})`,
                }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-[2.5px] rounded-full"
                style={{
                  backgroundColor: chColor,
                  height: `${armLength}px`,
                  bottom: `${gap}px`,
                  boxShadow: '0 0 3px rgba(0,0,0,0.8)',
                }}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-[2.5px] rounded-full"
                style={{
                  backgroundColor: chColor,
                  height: `${armLength}px`,
                  top: `${gap}px`,
                  boxShadow: '0 0 3px rgba(0,0,0,0.8)',
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 h-[2.5px] rounded-full"
                style={{
                  backgroundColor: chColor,
                  width: `${armLength}px`,
                  right: `${gap}px`,
                  boxShadow: '0 0 3px rgba(0,0,0,0.8)',
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 h-[2.5px] rounded-full"
                style={{
                  backgroundColor: chColor,
                  width: `${armLength}px`,
                  left: `${gap}px`,
                  boxShadow: '0 0 3px rgba(0,0,0,0.8)',
                }}
              />
            </div>
          )}

          {hud.hitmarkerActive && (
            <svg
              width="34"
              height="34"
              viewBox="0 0 34 34"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            >
              <path
                d="M7 7L13 13M27 7L21 13M7 27L13 21M27 27L21 21"
                stroke={hud.hitmarkerKill ? '#facc15' : '#ffffff'}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
      )}

      {/* Pointer Lock Prompt (Desktop Only) */}
      {!isMobileMode &&
        !hud.isPointerLocked &&
        !hud.isDead &&
        !hud.emoteWheelOpen && (
          <div className="fixed left-1/2 top-24 -translate-x-1/2 rounded-md border border-amber-400/60 bg-[#12161f]/95 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200 shadow-lg">
            Click anywhere on the arena to aim & fire
          </div>
        )}

      {/* Active Emote Confirmation */}
      {hud.activePlayerEmote && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 rounded-md border border-amber-400/70 bg-[#12161f]/95 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200 shadow-xl ${
            isMobileMode ? 'top-20 sm:top-24' : 'bottom-20'
          }`}
        >
          EMOTE · {hud.activePlayerEmote.label}
        </div>
      )}

      {/* 3-Second Respawn Countdown Overlay */}
      {hud.isDead && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md border border-rose-500/60 bg-[#12161f]/95 px-8 py-5 text-center shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-widest text-rose-400">
            ELIMINATED
          </div>
          <div className="font-mono-num mt-1 text-3xl font-bold text-white">
            RESPAWNING IN {Math.max(1, Math.ceil(hud.respawnTimer))}s
          </div>
        </div>
      )}

      {/* Health & Weapon Ammo HUD (Bottom-Center in Mobile Mode to clear thumb zones; Bottom Corners on Desktop) */}
      {isMobileMode ? (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 max-sm:bottom-[174px] flex items-stretch gap-2">
          {/* Compact Mobile Shield HP */}
          <div className="rounded-md border border-[#2a3344] bg-[#12161f]/90 px-3 py-2 shadow-xl w-[148px] sm:w-[180px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#95a1b5]">
                {hud.isCrouching ? 'CROUCH' : hud.isSprinting ? 'SPRINT' : 'HP'}
              </span>
              <span className="font-mono-num text-lg font-bold text-white leading-none">
                {hud.health}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-xs bg-[#0b0e14]">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100))}%`,
                  backgroundColor:
                    hud.health > 50
                      ? '#38bdf8'
                      : hud.health > 25
                        ? '#facc15'
                        : '#f43f5e',
                }}
              />
            </div>
          </div>

          {/* Compact Mobile Weapon & Ammo */}
          <div className="rounded-md border border-[#2a3344] bg-[#12161f]/90 px-3 py-2 shadow-xl w-[148px] sm:w-[180px] text-right">
            <div className="flex items-center justify-end gap-1.5 text-[9px] font-extrabold uppercase tracking-wider truncate">
              <span style={{ color: rarityMeta.colorCss }}>{rarityMeta.label}</span>
              <span className="text-[#52607a]">·</span>
              <span className="text-amber-300 truncate">
                {hud.isReloading ? 'RELOAD...' : hud.weaponName}
              </span>
            </div>
            {hud.isReloading ? (
              <div className="mt-2 h-2 w-full overflow-hidden rounded-xs bg-[#0b0e14]">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            ) : (
              <div className="mt-0.5 flex items-baseline justify-end gap-1 font-mono-num leading-none">
                <span
                  className={`text-xl font-bold ${
                    hud.ammo <= Math.max(2, Math.floor(hud.maxAmmo * 0.25))
                      ? 'text-amber-400'
                      : 'text-white'
                  }`}
                >
                  {hud.ammo}
                </span>
                <span className="text-xs font-bold text-[#8492a6]">
                  / {hud.maxAmmo}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between">
          {/* Bottom-Left: Health Bar & Stance */}
          <div className="rounded-md border border-[#2a3344] bg-[#12161f]/92 px-4 py-3 shadow-xl min-w-[215px]">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#95a1b5]">
                SHIELD HP
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                {hud.isCrouching ? 'CROUCHING' : hud.isSprinting ? 'SPRINTING' : 'STANDING'}
              </span>
              <span className="font-mono-num text-2xl font-bold text-white">
                {hud.health}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-xs bg-[#0b0e14]">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100))}%`,
                  backgroundColor:
                    hud.health > 50
                      ? '#38bdf8'
                      : hud.health > 25
                        ? '#facc15'
                        : '#f43f5e',
                }}
              />
            </div>
          </div>

          {/* Bottom-Center: Crouch, Scope & Emote Hints */}
          <div className="hidden md:block rounded-md border border-[#252d3d] bg-[#12161f]/88 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#cbd5e1] whitespace-nowrap">
            <span className="font-bold text-amber-300">[C]</span> Crouch ·{' '}
            <span className="font-bold text-amber-300">[RMB]</span> Scope · Hold{' '}
            <span className="font-bold text-amber-300">[T]</span> Emote
          </div>

          {/* Bottom-Right: Equipped Weapon, Rarity & Energy Ammo */}
          <div className="rounded-md border border-[#2a3344] bg-[#12161f]/92 px-4 py-3 shadow-xl min-w-[215px] text-right">
            <div className="flex items-center justify-end gap-2 text-[10px] font-extrabold uppercase tracking-widest">
              <span style={{ color: rarityMeta.colorCss }}>{rarityMeta.label}</span>
              <span className="text-[#52607a]">·</span>
              <span className="text-amber-300">
                {hud.isReloading ? 'RECHARGING...' : `${hud.weaponName} [R]`}
              </span>
            </div>
            {hud.isReloading ? (
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-xs bg-[#0b0e14]">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
                />
              </div>
            ) : (
              <div className="mt-0.5 flex items-baseline justify-end gap-1 font-mono-num">
                <span
                  className={`text-3xl font-bold ${
                    hud.ammo <= Math.max(2, Math.floor(hud.maxAmmo * 0.25))
                      ? 'text-amber-400'
                      : 'text-white'
                  }`}
                >
                  {hud.ammo}
                </span>
                <span className="text-sm font-bold text-[#8492a6]">
                  / {hud.maxAmmo}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
