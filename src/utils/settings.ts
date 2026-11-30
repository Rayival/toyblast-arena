import { ControlMode, CrosshairColor, GameSettings } from '../types/game';

const STORAGE_KEY = 'toyblast_arena_settings_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'medium',
  controlMode: 'auto',
  mouseSensitivity: 1.0,
  invertY: false,
  masterVolume: 0.75,
  musicVolume: 0.45,
  musicEnabled: true,
  sfxVolume: 0.85,
  screenShake: true,
  crosshairColor: 'cyan',
  showFps: true,
};

export const CROSSHAIR_COLOR_MAP: Record<CrosshairColor, string> = {
  cyan: '#22d3ee',
  lime: '#a3e635',
  yellow: '#facc15',
  white: '#ffffff',
};

export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  return coarse || navigator.maxTouchPoints > 0;
}

export function resolveMobileControls(
  mode: ControlMode,
  isTouchDevice: boolean,
): boolean {
  if (mode === 'mobile') return true;
  if (mode === 'desktop') return false;
  return isTouchDevice;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      difficulty:
        parsed.difficulty === 'easy' ||
        parsed.difficulty === 'medium' ||
        parsed.difficulty === 'hard'
          ? parsed.difficulty
          : DEFAULT_SETTINGS.difficulty,
      controlMode:
        parsed.controlMode === 'auto' ||
        parsed.controlMode === 'desktop' ||
        parsed.controlMode === 'mobile'
          ? parsed.controlMode
          : DEFAULT_SETTINGS.controlMode,
      mouseSensitivity:
        typeof parsed.mouseSensitivity === 'number'
          ? Math.min(3.0, Math.max(0.1, parsed.mouseSensitivity))
          : DEFAULT_SETTINGS.mouseSensitivity,
      invertY:
        typeof parsed.invertY === 'boolean'
          ? parsed.invertY
          : DEFAULT_SETTINGS.invertY,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.masterVolume))
          : DEFAULT_SETTINGS.masterVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.musicVolume))
          : DEFAULT_SETTINGS.musicVolume,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.sfxVolume))
          : DEFAULT_SETTINGS.sfxVolume,
      screenShake:
        typeof parsed.screenShake === 'boolean'
          ? parsed.screenShake
          : DEFAULT_SETTINGS.screenShake,
      crosshairColor:
        parsed.crosshairColor === 'cyan' ||
        parsed.crosshairColor === 'lime' ||
        parsed.crosshairColor === 'yellow' ||
        parsed.crosshairColor === 'white'
          ? parsed.crosshairColor
          : DEFAULT_SETTINGS.crosshairColor,
      showFps:
        typeof parsed.showFps === 'boolean'
          ? parsed.showFps
          : DEFAULT_SETTINGS.showFps,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
