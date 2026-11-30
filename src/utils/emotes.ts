import * as THREE from 'three';
import { EmoteContext, EmoteId } from '../types/game';

export interface EmoteDefinition {
  id: EmoteId;
  label: string;
  shortText: string;
  glyph: string;
  category: 'callout' | 'cheer' | 'taunt';
  accentCss: string;
  bgHex: string;
  isContextual?: boolean;
}

export const EMOTE_CATALOG: Record<EmoteId, EmoteDefinition> = {
  spotted: {
    id: 'spotted',
    label: 'Target Spotted!',
    shortText: 'SPOTTED!',
    glyph: '!',
    category: 'callout',
    accentCss: '#fb7185',
    bgHex: '#e11d48',
    isContextual: true,
  },
  follow: {
    id: 'follow',
    label: 'Follow Me!',
    shortText: 'FOLLOW ME',
    glyph: '>>',
    category: 'callout',
    accentCss: '#38bdf8',
    bgHex: '#0284c7',
    isContextual: true,
  },
  backup: {
    id: 'backup',
    label: 'Need Backup!',
    shortText: 'BACKUP!',
    glyph: '+',
    category: 'callout',
    accentCss: '#facc15',
    bgHex: '#d97706',
    isContextual: true,
  },
  push: {
    id: 'push',
    label: 'Push Center!',
    shortText: 'PUSH!',
    glyph: '^',
    category: 'callout',
    accentCss: '#22d3ee',
    bgHex: '#0891b2',
    isContextual: true,
  },
  wave: {
    id: 'wave',
    label: 'Wave Hello',
    shortText: 'HELLO!',
    glyph: '~',
    category: 'cheer',
    accentCss: '#4ade80',
    bgHex: '#16a34a',
  },
  cheer: {
    id: 'cheer',
    label: 'Nice Shot!',
    shortText: 'GG!',
    glyph: '*',
    category: 'cheer',
    accentCss: '#facc15',
    bgHex: '#ca8a04',
  },
  dance: {
    id: 'dance',
    label: 'Bean Dance',
    shortText: 'WOOHOO!',
    glyph: '#',
    category: 'cheer',
    accentCss: '#c084fc',
    bgHex: '#7c3aed',
  },
  taunt: {
    id: 'taunt',
    label: 'Blaster Taunt',
    shortText: 'COME ON!',
    glyph: 'X',
    category: 'taunt',
    accentCss: '#fb923c',
    bgHex: '#ea580c',
  },
  regroup: {
    id: 'regroup',
    label: 'Regroup!',
    shortText: 'REGROUP',
    glyph: '@',
    category: 'callout',
    accentCss: '#60a5fa',
    bgHex: '#2563eb',
  },
};

export function getContextEmoteWheelOptions(
  context: EmoteContext,
): EmoteDefinition[] {
  const primaryId: EmoteId =
    context === 'enemy'
      ? 'spotted'
      : context === 'ally'
        ? 'follow'
        : context === 'low_hp'
          ? 'backup'
          : 'push';

  return [
    EMOTE_CATALOG[primaryId],
    EMOTE_CATALOG.wave,
    EMOTE_CATALOG.cheer,
    EMOTE_CATALOG.dance,
    EMOTE_CATALOG.taunt,
    EMOTE_CATALOG.regroup,
  ];
}

export function createEmoteBubbleTexture(
  id: EmoteId,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const def = EMOTE_CATALOG[id];
  const w = 256;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Rounded speech pill
  const r = 24;
  const bx = 8;
  const by = 8;
  const bw = w - 16;
  const bh = h - 28;

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, r);
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = def.accentCss;
  ctx.stroke();

  // Speech tail triangle
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 12, by + bh - 2);
  ctx.lineTo(w / 2, h - 4);
  ctx.lineTo(w / 2 + 12, by + bh - 2);
  ctx.closePath();
  ctx.fill();

  // Left color badge circle
  ctx.fillStyle = def.bgHex;
  ctx.beginPath();
  ctx.arc(48, by + bh / 2, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.glyph, 48, by + bh / 2 + 1);

  // Emote callout text
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(def.shortText, 82, by + bh / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
