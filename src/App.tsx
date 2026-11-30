/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/SoundEngine';
import { EmoteWheel } from './components/EmoteWheel';
import { GachaModal } from './components/GachaModal';
import { HudOverlay } from './components/HudOverlay';
import { LobbyScreen } from './components/LobbyScreen';
import { MatchOverModal } from './components/MatchOverModal';
import { MobileControls } from './components/MobileControls';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { GameEngine } from './game/GameEngine';
import {
  CharacterId,
  EmoteId,
  GamePhase,
  GameSettings,
  HudSnapshot,
  LobbySection,
  MatchResult,
  PlayerProgression,
  TimeOfDay,
  WeaponId,
  WeaponSkinId,
} from './types/game';
import {
  GACHA_SPIN_COST,
  GachaRollOutcome,
  loadProgression,
  saveProgression,
} from './utils/progression';
import {
  detectTouchDevice,
  loadSettings,
  resolveMobileControls,
  saveSettings,
} from './utils/settings';
import { WEAPON_MAP, WEAPON_SKIN_MAP } from './utils/weapons';

const INITIAL_HUD: HudSnapshot = {
  blueScore: 0,
  redScore: 0,
  targetScore: 25,
  matchTimeRemaining: 300,
  health: 100,
  maxHealth: 100,
  ammo: WEAPON_MAP.carbine.magSize,
  maxAmmo: WEAPON_MAP.carbine.magSize,
  weaponId: 'carbine',
  weaponName: WEAPON_MAP.carbine.name,
  weaponRarity: WEAPON_MAP.carbine.rarity,
  scopeZoomLabel: WEAPON_MAP.carbine.scopeZoomLabel,
  isReloading: false,
  reloadProgress: 0,
  isDead: false,
  respawnTimer: 0,
  isSprinting: false,
  isCrouching: false,
  isScoped: false,
  scopeProgress: 0,
  isPointerLocked: false,
  playerKills: 0,
  playerDeaths: 0,
  shotsFired: 0,
  shotsHit: 0,
  fps: 60,
  hitmarkerActive: false,
  hitmarkerKill: false,
  damageFlash: 0,
  crosshairSpread: 0,
  killFeed: [],
  streakToasts: [],
  minimap: {
    arenaHalfSize: 31.5,
    playerX: 0,
    playerZ: 26,
    playerYaw: 0,
    obstacles: [],
    actors: [],
  },
  timeOfDay: 'day',
  roundNumber: 1,
  emoteWheelOpen: false,
  emoteContext: 'default',
  activePlayerEmote: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const dragStateRef = useRef<{ active: boolean; lastX: number }>({
    active: false,
    lastX: 0,
  });

  const [progression, setProgression] = useState<PlayerProgression>(() =>
    loadProgression(),
  );
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() =>
    detectTouchDevice(),
  );
  const [lobbySection, setLobbySection] = useState<LobbySection>('play');
  const [phase, setPhase] = useState<GamePhase>('lobby');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gachaOpen, setGachaOpen] = useState(false);

  const isMobileMode = resolveMobileControls(settings.controlMode, isTouchDevice);

  // Initialize Three.js GameEngine & Web Audio SoundEngine once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialProg = loadProgression();
    const initialSettings = loadSettings();
    const initialSkinId =
      initialProg.equippedSkins[initialProg.selectedWeapon] ??
      WEAPON_MAP[initialProg.selectedWeapon].defaultSkinId;

    const sound = new SoundEngine();
    sound.updateSettings(initialSettings);
    soundRef.current = sound;

    const engine = new GameEngine(
      container,
      sound,
      initialSettings,
      {
        onPhaseChange: (nextPhase) => setPhase(nextPhase),
        onHudUpdate: (snapshot) => setHud(snapshot),
        onMatchEnd: (result) => {
          setMatchResult(result);
          setProgression((prev) => {
            const next: PlayerProgression = {
              ...prev,
              coins: prev.coins + result.coinBreakdown.total,
              totalMatches: prev.totalMatches + 1,
              totalWins: prev.totalWins + (result.winner === 'blue' ? 1 : 0),
            };
            saveProgression(next);
            return next;
          });
        },
        onTimeOfDayChange: (tod) => setTimeOfDay(tod),
      },
      {
        characterId: initialProg.selectedCharacter,
        weaponId: initialProg.selectedWeapon,
        skinId: initialSkinId,
      },
    );
    engine.setMobileMode(
      resolveMobileControls(initialSettings.controlMode, detectTouchDevice()),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(pointer: coarse)');
    const syncTouch = () => setIsTouchDevice(detectTouchDevice());
    syncTouch();
    mq.addEventListener?.('change', syncTouch);
    return () => mq.removeEventListener?.('change', syncTouch);
  }, []);

  useEffect(() => {
    engineRef.current?.setMobileMode(isMobileMode);
  }, [isMobileMode]);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    soundRef.current?.updateSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleToggleMobileMode = useCallback(() => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    setSettings((prev) => {
      const currentlyMobile = resolveMobileControls(
        prev.controlMode,
        isTouchDevice,
      );
      const next: GameSettings = {
        ...prev,
        controlMode: currentlyMobile ? 'desktop' : 'mobile',
      };
      saveSettings(next);
      soundRef.current?.updateSettings(next);
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, [isTouchDevice]);

  const handleChangeLobbySection = useCallback((section: LobbySection) => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    setLobbySection(section);
    engineRef.current?.setLobbySection(section);
  }, []);

  const handleSelectCharacter = useCallback((charId: CharacterId) => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    setProgression((prev) => {
      const next: PlayerProgression = { ...prev, selectedCharacter: charId };
      saveProgression(next);
      const activeSkin =
        next.equippedSkins[next.selectedWeapon] ??
        WEAPON_MAP[next.selectedWeapon].defaultSkinId;
      engineRef.current?.setLoadout(
        next.selectedCharacter,
        next.selectedWeapon,
        activeSkin,
      );
      return next;
    });
  }, []);

  const handleSelectWeapon = useCallback((weaponId: WeaponId) => {
    soundRef.current?.init();
    soundRef.current?.playWeaponEquip();
    setProgression((prev) => {
      const next: PlayerProgression = { ...prev, selectedWeapon: weaponId };
      saveProgression(next);
      const activeSkin =
        next.equippedSkins[weaponId] ?? WEAPON_MAP[weaponId].defaultSkinId;
      engineRef.current?.setLoadout(
        next.selectedCharacter,
        next.selectedWeapon,
        activeSkin,
      );
      return next;
    });
  }, []);

  const handleEquipSkin = useCallback(
    (weaponId: WeaponId, skinId: WeaponSkinId) => {
      soundRef.current?.init();
      soundRef.current?.playUiClick();
      setProgression((prev) => {
        if (
          !prev.unlockedSkins.includes(skinId) ||
          WEAPON_SKIN_MAP[skinId]?.weaponId !== weaponId
        ) {
          return prev;
        }
        const next: PlayerProgression = {
          ...prev,
          selectedWeapon: weaponId,
          equippedSkins: {
            ...prev.equippedSkins,
            [weaponId]: skinId,
          },
        };
        saveProgression(next);
        engineRef.current?.setLoadout(
          next.selectedCharacter,
          weaponId,
          skinId,
        );
        return next;
      });
    },
    [],
  );

  const handleGachaSpinComplete = useCallback((outcome: GachaRollOutcome) => {
    setProgression((prev) => {
      const nextCoins = Math.max(
        0,
        prev.coins - GACHA_SPIN_COST + outcome.refundCoins,
      );
      const nextUnlocked = prev.unlockedSkins.includes(outcome.skinId)
        ? prev.unlockedSkins
        : [...prev.unlockedSkins, outcome.skinId];
      const nextEquippedSkins = outcome.isDuplicate
        ? prev.equippedSkins
        : {
            ...prev.equippedSkins,
            [outcome.weaponId]: outcome.skinId,
          };
      const next: PlayerProgression = {
        ...prev,
        coins: nextCoins,
        unlockedSkins: nextUnlocked,
        equippedSkins: nextEquippedSkins,
      };
      saveProgression(next);
      const activeSkin =
        nextEquippedSkins[next.selectedWeapon] ??
        WEAPON_MAP[next.selectedWeapon].defaultSkinId;
      engineRef.current?.setLoadout(
        next.selectedCharacter,
        next.selectedWeapon,
        activeSkin,
      );
      return next;
    });
  }, []);

  const handleStartMatch = useCallback(() => {
    soundRef.current?.playUiClick();
    setMatchResult(null);
    setSettingsOpen(false);
    setGachaOpen(false);
    engineRef.current?.startMatch();
  }, []);

  const handleResume = useCallback(() => {
    soundRef.current?.playUiClick();
    setSettingsOpen(false);
    engineRef.current?.resumeMatch();
  }, []);

  const handleReturnLobby = useCallback(() => {
    soundRef.current?.playUiClick();
    setSettingsOpen(false);
    setMatchResult(null);
    engineRef.current?.returnToLobby();
  }, []);

  const handleOpenSettings = useCallback(() => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    setSettingsOpen(true);
  }, []);

  const handleOpenGacha = useCallback(() => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    setGachaOpen(true);
  }, []);

  const handleCycleTimeOfDay = useCallback(() => {
    soundRef.current?.init();
    soundRef.current?.playUiClick();
    engineRef.current?.cycleTimeOfDay();
  }, []);

  const handleSelectEmote = useCallback((id: EmoteId) => {
    engineRef.current?.performEmote(id);
  }, []);

  const handleCancelEmote = useCallback(() => {
    engineRef.current?.cancelEmoteWheel();
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchMove(x, y);
  }, []);

  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.addTouchLook(dx, dy);
  }, []);

  const handleTouchFireChange = useCallback((firing: boolean) => {
    engineRef.current?.setTouchFire(firing);
  }, []);

  const handleTouchJump = useCallback(() => {
    engineRef.current?.triggerTouchJump();
  }, []);

  const handleTouchReload = useCallback(() => {
    engineRef.current?.triggerTouchReload();
  }, []);

  const handleTouchToggleScope = useCallback(() => {
    engineRef.current?.triggerTouchScopeToggle();
  }, []);

  const handleTouchToggleCrouch = useCallback(() => {
    engineRef.current?.triggerTouchCrouchToggle();
  }, []);

  const handleTouchOpenEmoteWheel = useCallback(() => {
    engineRef.current?.triggerTouchEmoteWheel();
  }, []);

  const handlePauseFromMobile = useCallback(() => {
    soundRef.current?.playUiClick();
    engineRef.current?.pauseMatch();
  }, []);

  // Drag-to-rotate 3D preview when dragging over open viewport in Lobby
  const handleViewportPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (phase !== 'lobby' || settingsOpen || gachaOpen) return;
      dragStateRef.current = { active: true, lastX: e.clientX };
    },
    [phase, settingsOpen, gachaOpen],
  );

  const handleViewportPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragStateRef.current.active || phase !== 'lobby') return;
      const dx = e.clientX - dragStateRef.current.lastX;
      dragStateRef.current.lastX = e.clientX;
      engineRef.current?.rotateShowcase(dx * 0.01);
    },
    [phase],
  );

  const handleViewportPointerUp = useCallback(() => {
    dragStateRef.current.active = false;
  }, []);

  // Allow pressing Enter on Lobby Screen to start match
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'lobby' && !settingsOpen && !gachaOpen && e.code === 'Enter') {
        handleStartMatch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, settingsOpen, gachaOpen, handleStartMatch]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#11151d] font-sans">
      {/* Isolated Three.js Canvas Mount Container (supports Lobby turntable drag) */}
      <div
        ref={canvasMountRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerLeave={handleViewportPointerUp}
        className={`fixed inset-0 h-full w-full ${
          phase === 'lobby' ? 'touch-none cursor-grab active:cursor-grabbing' : ''
        }`}
        aria-label="ToyBlast Arena 3D Viewport"
      />

      {/* Lobby / Homepage UI */}
      {phase === 'lobby' && (
        <LobbyScreen
          section={lobbySection}
          progression={progression}
          difficulty={settings.difficulty}
          timeOfDay={timeOfDay}
          onChangeSection={handleChangeLobbySection}
          onSelectCharacter={handleSelectCharacter}
          onSelectWeapon={handleSelectWeapon}
          onEquipSkin={handleEquipSkin}
          onOpenGacha={handleOpenGacha}
          onCycleTimeOfDay={handleCycleTimeOfDay}
          onStartMatch={handleStartMatch}
          onOpenSettings={handleOpenSettings}
          isMobileMode={isMobileMode}
          onToggleMobileMode={handleToggleMobileMode}
        />
      )}

      {/* Active Gameplay HUD */}
      {(phase === 'playing' || phase === 'paused') && (
        <HudOverlay hud={hud} settings={settings} isMobileMode={isMobileMode} />
      )}

      {/* Mobile Touch Controls Overlay */}
      {phase === 'playing' && isMobileMode && !settingsOpen && (
        <MobileControls
          hud={hud}
          onMove={handleTouchMove}
          onLook={handleTouchLook}
          onFireChange={handleTouchFireChange}
          onJump={handleTouchJump}
          onReload={handleTouchReload}
          onToggleScope={handleTouchToggleScope}
          onToggleCrouch={handleTouchToggleCrouch}
          onOpenEmoteWheel={handleTouchOpenEmoteWheel}
          onPause={handlePauseFromMobile}
        />
      )}

      {/* Context-Sensitive Emote Wheel (Hold T / Mobile Emote Button) */}
      {phase === 'playing' && hud.emoteWheelOpen && !settingsOpen && (
        <EmoteWheel
          context={hud.emoteContext}
          onSelectEmote={handleSelectEmote}
          onCancel={handleCancelEmote}
        />
      )}

      {/* Pause Menu */}
      {phase === 'paused' && !settingsOpen && (
        <PauseModal
          isMobileMode={isMobileMode}
          onToggleMobileMode={handleToggleMobileMode}
          onResume={handleResume}
          onRestart={handleStartMatch}
          onOpenSettings={handleOpenSettings}
          onReturnLobby={handleReturnLobby}
        />
      )}

      {/* Match Over Victory / Defeat Modal with Coin Rewards */}
      {phase === 'ended' && matchResult && !gachaOpen && (
        <MatchOverModal
          result={matchResult}
          currentCoins={progression.coins}
          onPlayAgain={handleStartMatch}
          onOpenGacha={handleOpenGacha}
          onReturnLobby={handleReturnLobby}
        />
      )}

      {/* Gacha Skin Spin & Weapon-Exclusive Vault Modal */}
      {gachaOpen && (
        <GachaModal
          progression={progression}
          onSpinComplete={handleGachaSpinComplete}
          onEquipSkin={handleEquipSkin}
          onTickSound={() => soundRef.current?.playGachaTick()}
          onRevealSound={(rarity) => soundRef.current?.playGachaReveal(rarity)}
          onClose={() => {
            soundRef.current?.playUiClick();
            setGachaOpen(false);
          }}
        />
      )}

      {/* Comprehensive Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => {
            soundRef.current?.playUiClick();
            setSettingsOpen(false);
          }}
        />
      )}
    </div>
  );
}
