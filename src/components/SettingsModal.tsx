import React from 'react';
import {
  Crosshair,
  Gamepad2,
  Mouse,
  RotateCcw,
  Smartphone,
  Volume2,
  X,
} from 'lucide-react';
import {
  ControlMode,
  CrosshairColor,
  Difficulty,
  GameSettings,
} from '../types/game';
import {
  CROSSHAIR_COLOR_MAP,
  DEFAULT_SETTINGS,
} from '../utils/settings';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

const DIFFICULTIES: Array<{ id: Difficulty; label: string; desc: string }> = [
  { id: 'easy', label: 'Easy', desc: 'Relaxed aim & slower bots' },
  { id: 'medium', label: 'Medium', desc: 'Balanced strafing & accuracy' },
  { id: 'hard', label: 'Hard', desc: 'Sharp aim & aggressive dodges' },
];

const CROSSHAIR_COLORS: Array<{ id: CrosshairColor; label: string }> = [
  { id: 'cyan', label: 'Cyan' },
  { id: 'lime', label: 'Lime' },
  { id: 'yellow', label: 'Yellow' },
  { id: 'white', label: 'White' },
];

const CONTROL_MODES: Array<{ id: ControlMode; label: string; desc: string }> = [
  { id: 'auto', label: 'Auto', desc: 'Touch on mobile, mouse on PC' },
  { id: 'mobile', label: 'Mobile Touch', desc: 'On-screen stick & buttons' },
  { id: 'desktop', label: 'Desktop', desc: 'Mouse pointer lock & WASD' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 select-none">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-[#2a3344] bg-[#12161f] text-[#f3f5f8] shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#252d3d] bg-[#12161f] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
              GAME SETTINGS
            </h2>
            <p className="text-xs font-medium text-[#95a1b5]">
              Changes apply immediately and persist locally · Weapon skins live in Weapons Armory
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_SETTINGS })}
              className="flex items-center gap-1.5 rounded-md border border-[#2a3344] bg-[#171d29] px-3 py-1.5 text-xs font-bold text-[#cbd5e1] hover:bg-[#21293a] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Settings"
              className="rounded-md border border-[#2a3344] bg-[#171d29] p-2 text-[#cbd5e1] hover:bg-[#21293a] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          {/* 1. Gameplay */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Gamepad2 className="h-4 w-4" />
              <span>Gameplay</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {DIFFICULTIES.map((d) => {
                const active = settings.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => update('difficulty', d.id)}
                    className={`rounded-md border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-[#1c2331]'
                        : 'border-[#252d3d] bg-[#161b25] hover:border-[#3c485e]'
                    }`}
                  >
                    <div className="text-sm font-bold text-white">{d.label}</div>
                    <div className="mt-0.5 text-[11px] text-[#95a1b5]">{d.desc}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Controls */}
          <section className="space-y-3 border-t border-[#252d3d] pt-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Mouse className="h-4 w-4" />
              <span>Controls</span>
            </div>

            <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-4 space-y-4">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold mb-2">
                  <Smartphone className="h-4 w-4 text-sky-400" />
                  <span>Input Mode</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CONTROL_MODES.map((m) => {
                    const active = settings.controlMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => update('controlMode', m.id)}
                        className={`rounded-md border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-[#1c2331]'
                            : 'border-[#252d3d] bg-[#12161f] hover:border-[#3c485e]'
                        }`}
                      >
                        <div className="text-xs font-bold text-white">{m.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#95a1b5]">{m.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Look Sensitivity (Mouse / Touch)</span>
                  <span className="font-mono-num text-amber-300">
                    {settings.mouseSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={3.0}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) =>
                    update('mouseSensitivity', parseFloat(e.target.value))
                  }
                  className="mt-2 w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-bold">Invert Y-Axis</div>
                  <div className="text-xs text-[#95a1b5]">
                    Reverse vertical look direction
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.invertY}
                  onChange={(e) => update('invertY', e.target.checked)}
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>

              <div className="border-t border-[#252d3d] pt-3 text-xs text-[#95a1b5] space-y-1">
                <div>
                  Desktop: <span className="text-[#e2e8f0] font-semibold">WASD</span> Move ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">C / Ctrl</span> Crouch ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">Shift</span> Sprint ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">Space</span> Jump ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">RMB</span> Scope ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">T</span> Emote
                </div>
                <div>
                  Mobile: <span className="text-[#e2e8f0] font-semibold">Left Stick</span> Move (Push top to sprint) ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">Swipe / Drag Fire</span> Aim ·{' '}
                  <span className="text-[#e2e8f0] font-semibold">Thumb Buttons</span> Jump / Crouch / ADS / Reload
                </div>
              </div>
            </div>
          </section>

          {/* 3. Audio */}
          <section className="space-y-3 border-t border-[#252d3d] pt-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Volume2 className="h-4 w-4" />
              <span>Audio (Procedural Web Synth)</span>
            </div>

            <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm font-bold">
                  <span>Master Volume</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.round(settings.masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    update('masterVolume', parseFloat(e.target.value))
                  }
                  className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>Music Volume</span>
                    <span className="font-mono-num text-amber-300">
                      {Math.round(settings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume}
                    onChange={(e) =>
                      update('musicVolume', parseFloat(e.target.value))
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>SFX Volume</span>
                    <span className="font-mono-num text-amber-300">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) =>
                      update('sfxVolume', parseFloat(e.target.value))
                    }
                    className="mt-1.5 w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <div>
                  <div className="text-sm font-bold">Background Synth Music</div>
                  <div className="text-xs text-[#95a1b5]">
                    Upbeat chiptune arena loop during matches
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.musicEnabled}
                  onChange={(e) => update('musicEnabled', e.target.checked)}
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* 4. Feedback & Display */}
          <section className="space-y-3 border-t border-[#252d3d] pt-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Crosshair className="h-4 w-4" />
              <span>Feedback & Display</span>
            </div>

            <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-4 space-y-4">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-bold">Screen Shake / Vibration</div>
                  <div className="text-xs text-[#95a1b5]">
                    Camera recoil impulse on firing and taking damage
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.screenShake}
                  onChange={(e) => update('screenShake', e.target.checked)}
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-sm font-bold">Show FPS Counter</div>
                  <div className="text-xs text-[#95a1b5]">
                    Display live frame rate in top-left HUD
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showFps}
                  onChange={(e) => update('showFps', e.target.checked)}
                  className="h-4 w-4 accent-amber-400 cursor-pointer"
                />
              </label>

              <div>
                <div className="text-sm font-bold mb-2">Crosshair Color</div>
                <div className="grid grid-cols-4 gap-2">
                  {CROSSHAIR_COLORS.map((c) => {
                    const active = settings.crosshairColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => update('crosshairColor', c.id)}
                        className={`flex items-center justify-center gap-2 rounded-md border py-2 text-xs font-bold cursor-pointer ${
                          active
                            ? 'border-amber-400 bg-[#222938]'
                            : 'border-[#252d3d] bg-[#12161f] hover:border-[#3c485e]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black"
                          style={{ backgroundColor: CROSSHAIR_COLOR_MAP[c.id] }}
                        />
                        <span>{c.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="border-t border-[#252d3d] px-6 py-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-amber-400 px-6 py-2 font-display text-sm font-extrabold uppercase tracking-wide text-[#0f131b] hover:bg-amber-300 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
