import React from 'react';
import { Icon } from './Icons';
import { formatTime, getPlaceholderThumb } from '../utils/format';
import { MediaItem } from '../data/sampleMedia';

interface MiniPlayerProps {
  item: MediaItem;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onOpenPlayer: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  item,
  isPlaying,
  currentTime,
  duration,
  onTogglePlay,
  onNext,
  onPrev,
  onOpenPlayer,
}) => {
  if (!item) return null;
  const thumb = item.thumbnail || getPlaceholderThumb(item.title, item.type);
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed bottom-16 md:bottom-3 inset-x-3 md:start-68 md:end-4 z-30">
      <div
        onClick={onOpenPlayer}
        className="glass-card rounded-2xl p-2.5 sm:px-4 shadow-2xl cursor-pointer relative overflow-hidden"
      >
        {/* Top progress strip */}
        <div className="absolute top-0 inset-x-0 h-0.5 bg-white/10">
          <div className="h-full bg-accent transition-all duration-200" style={{ width: `${progress}%` }} />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={thumb}
              alt={item.title}
              className="w-11 h-11 rounded-xl object-cover shrink-0 bg-black/30"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{item.title}</p>
              <p className="text-xs text-muted truncate">
                {item.artist || 'Unknown'} • {formatTime(currentTime)} / {formatTime(duration)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={onPrev}
              className="p-2 rounded-xl hover:bg-white/10 transition hidden sm:inline-flex"
              aria-label="Previous"
            >
              <Icon name="prev" className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-10 h-10 rounded-xl bg-accent text-white flex items-center justify-center shadow-lg hover:opacity-90 transition"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              <Icon name={isPlaying ? 'pause' : 'play'} className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onNext}
              className="p-2 rounded-xl hover:bg-white/10 transition"
              aria-label="Next"
            >
              <Icon name="next" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
