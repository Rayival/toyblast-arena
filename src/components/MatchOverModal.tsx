import React from 'react';
import { Coins, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { MatchResult } from '../types/game';

interface MatchOverModalProps {
  result: MatchResult;
  currentCoins: number;
  onPlayAgain: () => void;
  onOpenGacha: () => void;
  onReturnLobby: () => void;
}

export const MatchOverModal: React.FC<MatchOverModalProps> = ({
  result,
  currentCoins,
  onPlayAgain,
  onOpenGacha,
  onReturnLobby,
}) => {
  const victory = result.winner === 'blue';
  const kd =
    result.playerDeaths > 0
      ? (result.playerKills / result.playerDeaths).toFixed(2)
      : result.playerKills.toFixed(2);
  const { coinBreakdown } = result;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 select-none">
      <div className="w-full max-w-lg rounded-lg border border-[#2a3344] bg-[#12161f] p-6 text-[#f3f5f8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#252d3d] pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-md border ${
                victory
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                  : 'border-rose-400/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div
                className={`text-[10px] font-bold uppercase tracking-widest ${
                  victory ? 'text-amber-300' : 'text-rose-400'
                }`}
              >
                Team Deathmatch Complete
              </div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white">
                {victory ? 'BLUE TEAM VICTORY' : 'RED TEAM WINS'}
              </h2>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono-num text-xl font-bold text-white">
              <span className="text-sky-400">{result.blueScore}</span>
              <span className="mx-1.5 text-sm text-[#6b768a]">-</span>
              <span className="text-rose-400">{result.redScore}</span>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8492a6]">
              Final Score
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8492a6]">
              Eliminations
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">
              {result.playerKills}
            </div>
          </div>
          <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8492a6]">
              K/D Ratio
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-white">
              {kd}
            </div>
          </div>
          <div className="rounded-md border border-[#252d3d] bg-[#161b25] p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8492a6]">
              Accuracy
            </div>
            <div className="font-mono-num mt-1 text-xl font-bold text-amber-300">
              {result.accuracy}%
            </div>
          </div>
        </div>

        {/* Coin Payout Breakdown */}
        <div className="mt-4 rounded-md border border-[#2a3344] bg-[#0e121a] p-4">
          <div className="flex items-center justify-between border-b border-[#222938] pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Coins className="h-4 w-4 text-amber-400" />
              Match Coin Payout
            </span>
            <span className="font-mono-num text-xs font-bold text-[#95a1b5]">
              Balance: {currentCoins} Coins
            </span>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#cbd5e1]">
              <span>{victory ? 'Victory Base Reward' : 'Match Participation Reward'}</span>
              <span className="font-mono-num font-bold text-white">
                +{coinBreakdown.matchBase}
              </span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>Eliminations ({result.playerKills} × 15)</span>
              <span className="font-mono-num font-bold text-white">
                +{coinBreakdown.killBonus}
              </span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>Double Kills ({result.doubleKills} × 25)</span>
              <span className="font-mono-num font-bold text-white">
                +{coinBreakdown.doubleKillBonus}
              </span>
            </div>
            <div className="flex justify-between text-[#cbd5e1]">
              <span>Triple+ Kills ({result.tripleKills} × 50)</span>
              <span className="font-mono-num font-bold text-white">
                +{coinBreakdown.tripleKillBonus}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#222938] pt-2 font-bold">
              <span className="text-amber-300">Total Earned</span>
              <span className="font-mono-num text-base text-amber-300">
                +{coinBreakdown.total} Coins
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 text-center text-xs font-medium text-[#95a1b5]">
          Next Round Lighting:{' '}
          <strong className="text-white">
            {result.nextTimeOfDay === 'day'
              ? 'Daylight'
              : result.nextTimeOfDay === 'sunset'
                ? 'Sunset'
                : 'Neon Night'}
          </strong>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex items-center justify-center gap-2 rounded-md bg-amber-400 py-2.5 font-display text-sm font-extrabold uppercase tracking-wide text-[#0f131b] hover:bg-amber-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={onOpenGacha}
            className="flex items-center justify-center gap-2 rounded-md border border-amber-400/50 bg-[#18202e] py-2.5 text-sm font-bold text-amber-300 hover:bg-[#222b3d] cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Spin Skins
          </button>
          <button
            type="button"
            onClick={onReturnLobby}
            className="flex items-center justify-center gap-2 rounded-md border border-[#2a3344] bg-[#161b25] py-2.5 text-sm font-bold text-white hover:bg-[#202736] cursor-pointer"
          >
            <Home className="h-4 w-4" />
            Lobby
          </button>
        </div>
      </div>
    </div>
  );
};
