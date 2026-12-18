import React, { useMemo } from 'react';
import { getDateKey, getPlaceholderThumb } from '../utils/format';
import { MediaItem } from '../data/sampleMedia';

interface StatsProps {
  stats: {
    byItem?: Record<string, number>;
    byDate?: Record<string, number>;
  };
  mediaItems: MediaItem[];
  onResetStats: () => void;
  t: any;
}

export const Stats: React.FC<StatsProps> = ({ stats, mediaItems, onResetStats, t }) => {
  const { byItem = {}, byDate = {} } = stats || {};

  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getDateKey(d);
      const seconds = byDate[key] || 0;
      days.push({
        key,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        hours: seconds / 3600,
        minutes: Math.round(seconds / 60),
      });
    }
    return days;
  }, [byDate]);

  const weeklyHours = last7Days.reduce((sum, d) => sum + d.hours, 0);
  const totalSeconds = Object.values(byItem).reduce((sum, s) => sum + s, 0);
  const maxDayHours = Math.max(0.1, ...last7Days.map((d) => d.hours));

  const mostPlayed = useMemo(() => {
    let topId: string | null = null;
    let topSec = 0;
    for (const [id, sec] of Object.entries(byItem)) {
      if (sec > topSec) {
        topSec = sec;
        topId = id;
      }
    }
    const item = mediaItems.find((m) => m.id === topId);
    return item ? { item, seconds: topSec } : null;
  }, [byItem, mediaItems]);

  return (
    <div className="space-y-6 pb-28 md:pb-24">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.stats.title}</h1>
        <button
          type="button"
          onClick={onResetStats}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/15 hover:bg-rose-500/20 hover:text-rose-400 transition"
        >
          {t.stats.resetStats}
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-muted font-medium">{t.stats.weeklyHours}</p>
          <p className="text-3xl font-bold text-accent">
            {weeklyHours.toFixed(2)} <span className="text-sm font-normal text-muted">{t.stats.hours}</span>
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-muted font-medium">{t.stats.totalHours}</p>
          <p className="text-3xl font-bold">
            {(totalSeconds / 3600).toFixed(2)}{' '}
            <span className="text-sm font-normal text-muted">{t.stats.hours}</span>
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5 space-y-1">
          <p className="text-xs text-muted font-medium">{t.stats.totalItems}</p>
          <p className="text-3xl font-bold">{mediaItems.length}</p>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-muted uppercase tracking-wider">{t.stats.mostPlayed}</h3>
        {mostPlayed ? (
          <div className="flex items-center gap-4">
            <img
              src={
                mostPlayed.item.thumbnail ||
                getPlaceholderThumb(mostPlayed.item.title, mostPlayed.item.type)
              }
              alt={mostPlayed.item.title}
              className="w-16 h-16 rounded-2xl object-cover"
            />
            <div className="min-w-0">
              <p className="font-bold text-base truncate">{mostPlayed.item.title}</p>
              <p className="text-xs text-muted truncate">{mostPlayed.item.artist}</p>
              <p className="text-xs font-semibold text-accent mt-1">
                {Math.max(1, Math.round(mostPlayed.seconds / 60))} {t.stats.mins}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">{t.stats.noData}</p>
        )}
      </div>

      <div className="glass-card rounded-3xl p-5 space-y-4">
        <h3 className="text-sm font-bold">{t.stats.last7Days}</h3>
        <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-6">
          {last7Days.map((day) => {
            const pct = Math.max(4, Math.round((day.hours / maxDayHours) * 100));
            return (
              <div key={day.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] font-mono text-muted">
                  {day.hours >= 0.1 ? `${day.hours.toFixed(1)}h` : `${day.minutes}m`}
                </span>
                <div className="w-full max-w-[44px] h-36 bg-white/5 rounded-xl flex items-end overflow-hidden p-1">
                  <div
                    className="w-full rounded-lg bg-gradient-to-t from-accent to-accentSoft transition-all duration-500"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-medium">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
