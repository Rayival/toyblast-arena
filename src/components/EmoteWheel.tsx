import React, { useEffect, useRef, useState } from 'react';
import { EmoteContext, EmoteId } from '../types/game';
import { getContextEmoteWheelOptions } from '../utils/emotes';

interface EmoteWheelProps {
  context: EmoteContext;
  onSelectEmote: (id: EmoteId) => void;
  onCancel: () => void;
}

const CONTEXT_BANNER: Record<EmoteContext, string> = {
  enemy: 'ENEMY IN SIGHT',
  ally: 'TEAMMATE NEARBY',
  low_hp: 'LOW SHIELD HP',
  default: 'TEAM COMMS',
};

export const EmoteWheel: React.FC<EmoteWheelProps> = ({
  context,
  onSelectEmote,
  onCancel,
}) => {
  const options = getContextEmoteWheelOptions(context);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(0);
  const hoveredRef = useRef<number | null>(0);

  useEffect(() => {
    hoveredRef.current = hoveredIdx;
  }, [hoveredIdx]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 28) {
        setHoveredIdx(null);
        return;
      }

      // 0 deg = straight up, clockwise
      let angle = Math.atan2(dx, -dy);
      if (angle < 0) angle += Math.PI * 2;
      const sector = Math.round(angle / (Math.PI / 3)) % 6;
      setHoveredIdx(sector);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyT') {
        const idx = hoveredRef.current;
        if (idx !== null && options[idx]) {
          onSelectEmote(options[idx].id);
        } else {
          onCancel();
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 6 && options[num - 1]) {
        onSelectEmote(options[num - 1].id);
      } else if (e.code === 'Escape') {
        onCancel();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [options, onSelectEmote, onCancel]);

  const activeDef = hoveredIdx !== null ? options[hoveredIdx] : null;
  const radius = 124;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center select-none pointer-events-auto">
      <div className="relative h-[340px] w-[340px] flex items-center justify-center">
        {/* Radial Outer Ring SVG */}
        <svg
          viewBox="-170 -170 340 340"
          className="absolute inset-0 h-full w-full pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="0"
            cy="0"
            r="160"
            fill="rgba(15, 23, 42, 0.78)"
            stroke="rgba(255, 255, 255, 0.22)"
            strokeWidth="2.5"
          />
          {options.map((opt, idx) => {
            const centerAngle = (idx * Math.PI) / 3 - Math.PI / 2;
            const startAngle = centerAngle - Math.PI / 6;
            const endAngle = centerAngle + Math.PI / 6;
            const rIn = 52;
            const rOut = 154;

            const x1 = Math.cos(startAngle) * rIn;
            const y1 = Math.sin(startAngle) * rIn;
            const x2 = Math.cos(startAngle) * rOut;
            const y2 = Math.sin(startAngle) * rOut;
            const x3 = Math.cos(endAngle) * rOut;
            const y3 = Math.sin(endAngle) * rOut;
            const x4 = Math.cos(endAngle) * rIn;
            const y4 = Math.sin(endAngle) * rIn;

            const isHovered = hoveredIdx === idx;
            return (
              <path
                key={opt.id}
                d={`M ${x1} ${y1} L ${x2} ${y2} A ${rOut} ${rOut} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${rIn} ${rIn} 0 0 0 ${x1} ${y1} Z`}
                fill={
                  isHovered
                    ? 'rgba(30, 41, 59, 0.96)'
                    : 'rgba(15, 23, 42, 0.68)'
                }
                stroke={isHovered ? opt.accentCss : 'rgba(148, 163, 184, 0.28)'}
                strokeWidth={isHovered ? '2.5' : '1.2'}
              />
            );
          })}
        </svg>

        {/* 6 Radial Clickable Emote Nodes */}
        {options.map((opt, idx) => {
          const angle = (idx * Math.PI) / 3 - Math.PI / 2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          const isHovered = hoveredIdx === idx;

          return (
            <button
              key={opt.id}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => onSelectEmote(opt.id)}
              style={{
                transform: `translate(${x}px, ${y}px) scale(${isHovered ? 1.08 : 1})`,
              }}
              className="absolute flex flex-col items-center justify-center text-center cursor-pointer transition-transform duration-75"
            >
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-black text-white shadow"
                style={{
                  backgroundColor: opt.bgHex,
                  borderColor: isHovered ? '#ffffff' : opt.accentCss,
                }}
              >
                {opt.glyph}
              </div>
              <span className="mt-1 text-[10px] font-black uppercase tracking-wide text-white drop-shadow">
                {opt.shortText}
              </span>
              {opt.isContextual && (
                <span className="mt-0.5 rounded bg-amber-400/25 border border-amber-300/60 px-1 text-[8px] font-black text-amber-200">
                  SMART
                </span>
              )}
            </button>
          );
        })}

        {/* Center Hub */}
        <button
          type="button"
          onClick={onCancel}
          className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 border-white/25 bg-slate-950/95 p-2 text-center shadow-xl cursor-pointer"
        >
          <span className="text-[8px] font-black uppercase tracking-widest text-cyan-400">
            {CONTEXT_BANNER[context]}
          </span>
          <span className="mt-1 text-xs font-black text-white leading-tight">
            {activeDef ? activeDef.label : 'Cancel'}
          </span>
          <span className="mt-1 text-[9px] font-bold text-slate-400">
            Release [T]
          </span>
        </button>
      </div>
    </div>
  );
};
