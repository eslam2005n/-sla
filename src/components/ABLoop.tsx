import React from 'react';
import { formatTime } from '../utils/format';

interface ABLoopProps {
  pointA: number | null;
  pointB: number | null;
  currentTime: number;
  onSetA: (sec: number) => void;
  onSetB: (sec: number) => void;
  onClear: () => void;
  t: any;
}

export const ABLoop: React.FC<ABLoopProps> = ({
  pointA,
  pointB,
  currentTime,
  onSetA,
  onSetB,
  onClear,
  t,
}) => {
  const isLoopActive = pointA !== null && pointB !== null && pointB > pointA;

  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold flex items-center gap-2">
          <span>{t.ab.title}</span>
          {isLoopActive && (
            <span className="px-2 py-0.5 text-[11px] rounded-full bg-accent/20 text-accent font-semibold">
              {t.ab.active}
            </span>
          )}
        </h4>
        <span className="text-xs text-muted font-mono">
          A: {pointA !== null ? formatTime(pointA) : '--:--'} | B: {pointB !== null ? formatTime(pointB) : '--:--'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onSetA(currentTime)}
          className={`flex-1 min-w-[90px] py-2 px-3 rounded-xl text-xs font-semibold border transition ${
            pointA !== null
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
              : 'border-white/15 hover:bg-white/10'
          }`}
        >
          {t.ab.setA}
        </button>
        <button
          type="button"
          onClick={() => onSetB(currentTime)}
          className={`flex-1 min-w-[90px] py-2 px-3 rounded-xl text-xs font-semibold border transition ${
            pointB !== null
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
              : 'border-white/15 hover:bg-white/10'
          }`}
        >
          {t.ab.setB}
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={pointA === null && pointB === null}
          className="py-2 px-3 rounded-xl text-xs font-semibold border border-white/15 hover:bg-rose-500/20 hover:text-rose-400 disabled:opacity-40 transition"
        >
          {t.ab.clear}
        </button>
      </div>
    </div>
  );
};
