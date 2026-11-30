import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crosshair,
  Flame,
  MessageSquare,
  Pause,
  RotateCw,
} from 'lucide-react';
import { HudSnapshot } from '../types/game';

interface MobileControlsProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onFireChange: (firing: boolean) => void;
  onJump: () => void;
  onReload: () => void;
  onToggleScope: () => void;
  onToggleCrouch: () => void;
  onOpenEmoteWheel: () => void;
  onPause: () => void;
}

const STICK_MAX_RADIUS = 42;

export const MobileControls: React.FC<MobileControlsProps> = ({
  hud,
  onMove,
  onLook,
  onFireChange,
  onJump,
  onReload,
  onToggleScope,
  onToggleCrouch,
  onOpenEmoteWheel,
  onPause,
}) => {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerIdRef = useRef<number | null>(null);
  const fireLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [stickActive, setStickActive] = useState(false);
  const [firingActive, setFiringActive] = useState(false);

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onFireChange(false);
    };
  }, [onMove, onFireChange]);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX_RADIUS) {
      dx = (dx / dist) * STICK_MAX_RADIUS;
      dy = (dy / dist) * STICK_MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    onMove(dx / STICK_MAX_RADIUS, -dy / STICK_MAX_RADIUS);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (stickPointerIdRef.current !== null) return;
    stickPointerIdRef.current = e.pointerId;
    setStickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerIdRef.current) return;
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerIdRef.current) return;
    e.stopPropagation();
    resetStick();
  };

  const handleLookPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null) return;
    lookPointerIdRef.current = e.pointerId;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleLookPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerIdRef.current) return;
    const dx = e.clientX - lookLastRef.current.x;
    const dy = e.clientY - lookLastRef.current.y;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    onLook(dx, dy);
  };

  const handleLookPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerIdRef.current) return;
    lookPointerIdRef.current = null;
  };

  const handleFirePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (firePointerIdRef.current !== null) return;
    firePointerIdRef.current = e.pointerId;
    fireLastRef.current = { x: e.clientX, y: e.clientY };
    setFiringActive(true);
    onFireChange(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleFirePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    e.stopPropagation();
    const dx = e.clientX - fireLastRef.current.x;
    const dy = e.clientY - fireLastRef.current.y;
    fireLastRef.current = { x: e.clientX, y: e.clientY };
    if (dx !== 0 || dy !== 0) {
      onLook(dx, dy);
    }
  };

  const handleFirePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    e.stopPropagation();
    firePointerIdRef.current = null;
    setFiringActive(false);
    onFireChange(false);
  };

  const isAutoSprinting =
    stickActive && -knobOffset.y / STICK_MAX_RADIUS > 0.84 && !hud.isScoped;

  return (
    <div className="pointer-events-none fixed inset-0 z-15 select-none">
      {/* Full-Viewport Touch Look Zone (sits below thumb buttons) */}
      {!hud.isDead && !hud.emoteWheelOpen && (
        <div
          onPointerDown={handleLookPointerDown}
          onPointerMove={handleLookPointerMove}
          onPointerUp={handleLookPointerUp}
          onPointerCancel={handleLookPointerUp}
          onLostPointerCapture={handleLookPointerUp}
          className="pointer-events-auto fixed inset-0 z-10 touch-none"
          aria-label="Swipe anywhere to aim camera"
        />
      )}

      {/* Top-Left Utility Buttons: Pause & Quick Emote */}
      <div className="pointer-events-auto fixed left-3 top-[68px] sm:top-[76px] z-20 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onPause();
          }}
          aria-label="Pause Game"
          className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-md border border-[#2a3344] bg-[#12161f]/90 px-3 text-xs font-bold text-white active:bg-[#222938] touch-none"
        >
          <Pause className="h-4 w-4 text-amber-300" />
          <span className="hidden sm:inline">Pause</span>
        </button>

        {!hud.isDead && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenEmoteWheel();
            }}
            aria-label="Open Emote Wheel"
            className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-md border border-[#2a3344] bg-[#12161f]/90 px-3 text-xs font-bold text-white active:bg-[#222938] touch-none"
          >
            <MessageSquare className="h-4 w-4 text-sky-300" />
            <span className="hidden sm:inline">Emote</span>
          </button>
        )}
      </div>

      {/* Bottom-Left Virtual Analog Movement Joystick */}
      {!hud.isDead && !hud.emoteWheelOpen && (
        <div className="pointer-events-auto fixed bottom-5 left-4 sm:bottom-7 sm:left-7 z-20 flex flex-col items-center gap-1.5">
          {isAutoSprinting && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 drop-shadow">
              SPRINT
            </span>
          )}
          <div
            ref={stickRef}
            onPointerDown={handleStickPointerDown}
            onPointerMove={handleStickPointerMove}
            onPointerUp={handleStickPointerUp}
            onPointerCancel={handleStickPointerUp}
            onLostPointerCapture={handleStickPointerUp}
            className={`relative flex h-32 w-32 items-center justify-center rounded-full border-2 touch-none transition-colors ${
              stickActive
                ? 'border-amber-400/70 bg-[#12161f]/75'
                : 'border-white/20 bg-[#12161f]/55'
            }`}
            aria-label="Movement Joystick"
          >
            {/* Crosshair guides inside pad */}
            <div className="pointer-events-none absolute inset-x-4 h-px bg-white/10" />
            <div className="pointer-events-none absolute inset-y-4 w-px bg-white/10" />

            {/* Movable Thumb Knob */}
            <div
              className={`pointer-events-none h-12 w-12 rounded-full border-2 shadow-lg transition-colors ${
                isAutoSprinting
                  ? 'border-amber-200 bg-amber-400/85'
                  : stickActive
                    ? 'border-sky-200 bg-sky-400/80'
                    : 'border-white/40 bg-white/25'
              }`}
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom-Right Ergonomic Combat Cluster */}
      {!hud.isDead && !hud.emoteWheelOpen && (
        <div className="pointer-events-auto fixed bottom-5 right-4 sm:bottom-7 sm:right-7 z-20 flex items-end gap-2.5">
          {/* Secondary Tactical Buttons Column */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onReload();
                }}
                aria-label="Reload Weapon"
                className="flex h-12 w-12 flex-col items-center justify-center rounded-md border border-[#2a3344] bg-[#12161f]/85 text-[#cbd5e1] active:border-amber-400 active:text-white touch-none"
              >
                <RotateCw className="h-4 w-4 text-amber-300" />
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                  RLD
                </span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleCrouch();
                }}
                aria-label="Toggle Crouch"
                className={`flex h-12 w-12 flex-col items-center justify-center rounded-md border touch-none transition-colors ${
                  hud.isCrouching
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-[#2a3344] bg-[#12161f]/85 text-[#cbd5e1] active:border-sky-400'
                }`}
              >
                <ArrowDown className="h-4 w-4" />
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                  CRCH
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleScope();
                }}
                aria-label="Toggle Scope"
                className={`flex h-12 w-12 flex-col items-center justify-center rounded-md border touch-none transition-colors ${
                  hud.isScoped
                    ? 'border-amber-400 bg-amber-500/30 text-amber-200'
                    : 'border-[#2a3344] bg-[#12161f]/85 text-[#cbd5e1] active:border-amber-400'
                }`}
              >
                <Crosshair className="h-4 w-4" />
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                  ADS
                </span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onJump();
                }}
                aria-label="Jump"
                className="flex h-12 w-12 flex-col items-center justify-center rounded-md border border-[#2a3344] bg-[#12161f]/85 text-white active:border-amber-400 active:bg-[#1e2636] touch-none"
              >
                <ArrowUp className="h-4 w-4 text-emerald-300" />
                <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                  JUMP
                </span>
              </button>
            </div>
          </div>

          {/* Primary FIRE Button (Hold + Drag to Aim while Shooting) */}
          <button
            type="button"
            onPointerDown={handleFirePointerDown}
            onPointerMove={handleFirePointerMove}
            onPointerUp={handleFirePointerUp}
            onPointerCancel={handleFirePointerUp}
            onLostPointerCapture={handleFirePointerUp}
            aria-label="Hold to Fire and Drag to Aim"
            className={`flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 shadow-2xl touch-none transition-transform ${
              firingActive
                ? 'scale-95 border-amber-200 bg-amber-400/85 text-[#0f131b]'
                : 'border-amber-400/85 bg-amber-500/30 text-amber-200'
            }`}
          >
            <Flame className="h-6 w-6" />
            <span className="mt-0.5 font-display text-[11px] font-extrabold uppercase tracking-wider">
              FIRE
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
