import React from 'react';
import { Home, Monitor, Play, RotateCcw, Settings, Smartphone } from 'lucide-react';

interface PauseModalProps {
  isMobileMode: boolean;
  onToggleMobileMode: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onReturnLobby: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  isMobileMode,
  onToggleMobileMode,
  onResume,
  onRestart,
  onOpenSettings,
  onReturnLobby,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 select-none">
      <div className="w-full max-w-sm rounded-lg border border-[#2a3344] bg-[#12161f] p-6 text-[#f3f5f8] shadow-2xl">
        <div className="border-b border-[#252d3d] pb-3.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
            Match Paused
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-white">
            TAKE A BREATHER
          </h2>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-md bg-amber-400 py-3 font-display text-sm font-extrabold uppercase tracking-wide text-[#0f131b] hover:bg-amber-300 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-[#0f131b]" />
            Resume Match
          </button>

          <button
            type="button"
            onClick={onToggleMobileMode}
            className={`flex items-center justify-center gap-2 rounded-md border py-2.5 text-sm font-bold cursor-pointer ${
              isMobileMode
                ? 'border-amber-400/75 bg-[#202636] text-amber-300'
                : 'border-[#2a3344] bg-[#171d29] text-white hover:bg-[#202838]'
            }`}
          >
            {isMobileMode ? (
              <Smartphone className="h-4 w-4 text-amber-300" />
            ) : (
              <Monitor className="h-4 w-4 text-[#95a1b5]" />
            )}
            {isMobileMode ? 'Mobile Controls: ON' : 'Mobile Controls: OFF'}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-2 rounded-md border border-[#2a3344] bg-[#171d29] py-2.5 text-sm font-bold text-white hover:bg-[#202838] cursor-pointer"
          >
            <Settings className="h-4 w-4 text-[#95a1b5]" />
            Settings
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-md border border-[#2a3344] bg-[#171d29] py-2.5 text-sm font-bold text-white hover:bg-[#202838] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 text-amber-400" />
            Restart Match
          </button>

          <button
            type="button"
            onClick={onReturnLobby}
            className="flex items-center justify-center gap-2 rounded-md border border-rose-500/35 bg-rose-500/10 py-2.5 text-sm font-bold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Return to Lobby
          </button>
        </div>
      </div>
    </div>
  );
};
