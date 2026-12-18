import React, { useMemo } from 'react';
import { SubtitleCue } from '../utils/format';

interface SubtitleOverlayProps {
  cues: SubtitleCue[];
  currentTime: number;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({ cues, currentTime }) => {
  const activeCue = useMemo(() => {
    if (!cues || cues.length === 0) return null;
    return cues.find((c) => currentTime >= c.start && currentTime <= c.end) || null;
  }, [cues, currentTime]);

  if (!activeCue) return null;

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-8 z-20 flex justify-center">
      <div
        dir="auto"
        className="max-w-[90%] rounded-xl bg-black/75 backdrop-blur-sm px-4 py-2 text-center text-sm sm:text-base font-medium text-white shadow-lg whitespace-pre-line leading-relaxed"
      >
        {activeCue.text}
      </div>
    </div>
  );
};
