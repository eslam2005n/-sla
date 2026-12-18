import React, { useEffect, useRef, useState } from 'react';

interface BpmBadgeProps {
  analyserRef: React.RefObject<AnalyserNode | null>;
  isPlaying: boolean;
  webAudioActive: boolean;
  trackId: string;
  t: any;
}

export const BpmBadge: React.FC<BpmBadgeProps> = ({ analyserRef, isPlaying, webAudioActive, trackId, t }) => {
  const [autoBpm, setAutoBpm] = useState<number | null>(null);
  const [tapBpm, setTapBpm] = useState<number | null>(null);

  const peaksRef = useRef<number[]>([]);
  const energyHistoryRef = useRef<number[]>([]);
  const lastPeakTimeRef = useRef<number>(0);
  const tapTimesRef = useRef<number[]>([]);

  // Reset detected BPM when switching tracks
  useEffect(() => {
    setAutoBpm(null);
    setTapBpm(null);
    peaksRef.current = [];
    energyHistoryRef.current = [];
    lastPeakTimeRef.current = 0;
  }, [trackId]);

  useEffect(() => {
    if (!isPlaying || !webAudioActive || !analyserRef?.current) return;

    let rafId: number;
    const analyser = analyserRef.current;
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const analyze = () => {
      analyser.getByteFrequencyData(freqData);
      const binCount = Math.min(10, freqData.length);
      let bassEnergy = 0;
      for (let i = 1; i < binCount; i++) {
        bassEnergy += freqData[i];
      }
      bassEnergy /= Math.max(1, binCount - 1);

      const history = energyHistoryRef.current;
      history.push(bassEnergy);
      if (history.length > 45) history.shift();

      const avg = history.reduce((a, b) => a + b, 0) / history.length;
      const now = performance.now();

      if (history.length > 15 && bassEnergy > avg * 1.32 && bassEnergy > 45) {
        if (now - lastPeakTimeRef.current > 260) {
          if (lastPeakTimeRef.current > 0) {
            const intervalMs = now - lastPeakTimeRef.current;
            if (intervalMs < 1500) {
              peaksRef.current.push(intervalMs);
              if (peaksRef.current.length > 20) peaksRef.current.shift();

              if (peaksRef.current.length >= 6) {
                const bpms = peaksRef.current.map((ms) => {
                  let bpm = 60000 / ms;
                  while (bpm < 70) bpm *= 2;
                  while (bpm > 175) bpm /= 2;
                  return bpm;
                });
                bpms.sort((a, b) => a - b);
                const median = Math.round(bpms[Math.floor(bpms.length / 2)]);
                setAutoBpm(median);
              }
            }
          }
          lastPeakTimeRef.current = now;
        }
      }

      rafId = requestAnimationFrame(analyze);
    };

    rafId = requestAnimationFrame(analyze);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, webAudioActive, analyserRef, trackId]);

  const handleTap = () => {
    const now = performance.now();
    const taps = tapTimesRef.current;
    if (taps.length > 0 && now - taps[taps.length - 1] > 2400) {
      tapTimesRef.current = [now];
      setTapBpm(null);
      return;
    }
    taps.push(now);
    if (taps.length > 8) taps.shift();

    if (taps.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < taps.length; i++) {
        intervals.push(taps[i] - taps[i - 1]);
      }
      const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const computed = Math.round(60000 / avgMs);
      if (computed >= 30 && computed <= 260) {
        setTapBpm(computed);
      }
    }
  };

  const displayBpm = tapBpm ?? autoBpm;

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/25">
        <span className={`w-1.5 h-1.5 rounded-full bg-accent ${isPlaying ? 'animate-ping' : ''}`} />
        {displayBpm ? `~${displayBpm} ${t.bpm.bpm}` : isPlaying && webAudioActive ? t.bpm.analyzing : `-- ${t.bpm.bpm}`}
      </span>
      <button
        type="button"
        onClick={handleTap}
        className="px-2 py-0.5 rounded-full text-xs font-medium border border-white/15 hover:bg-white/10 transition active:scale-95"
      >
        {t.bpm.tap}
      </button>
    </div>
  );
};
