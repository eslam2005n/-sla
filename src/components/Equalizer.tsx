import React from 'react';
import { Icon } from './Icons';

const BAND_LABELS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'];

export const EQ_PRESETS: Record<string, number[]> = {
  flat: [0, 0, 0, 0, 0],
  bassBoost: [8, 5, 0, 0, 0],
  vocal: [-2, 1, 5, 4, 1],
  treble: [-1, 0, 2, 5, 7],
};

interface EqualizerProps {
  preset: string;
  bands: number[];
  bassBoost: number;
  reverb: number;
  onSelectPreset: (preset: string, bands: number[]) => void;
  onChangeBand: (idx: number, val: number) => void;
  onChangeBass: (val: number) => void;
  onChangeReverb: (val: number) => void;
  onReset: () => void;
  t: any;
}

export const Equalizer: React.FC<EqualizerProps> = ({
  preset,
  bands,
  bassBoost,
  reverb,
  onSelectPreset,
  onChangeBand,
  onChangeBass,
  onChangeReverb,
  onReset,
  t,
}) => {
  return (
    <div className="glass-card rounded-2xl p-4 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-sm font-semibold flex items-center gap-2">
          <Icon name="sliders" className="w-4 h-4 text-accent" />
          <span>{t.eq.title}</span>
        </h4>
        <button
          type="button"
          onClick={onReset}
          className="text-xs px-2.5 py-1 rounded-lg border border-white/15 hover:bg-white/10 transition"
        >
          {t.eq.reset}
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'flat', label: t.eq.flat },
          { key: 'bassBoost', label: t.eq.bassBoost },
          { key: 'vocal', label: t.eq.vocal },
          { key: 'treble', label: t.eq.treble },
        ].map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => onSelectPreset(p.key, EQ_PRESETS[p.key])}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              preset === p.key
                ? 'bg-accent text-white shadow-md'
                : 'border border-white/15 hover:bg-white/10'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* 5-Band Sliders */}
      <div className="grid grid-cols-5 gap-2 pt-1">
        {BAND_LABELS.map((label, idx) => (
          <div key={label} className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-mono text-accent">
              {(bands[idx] || 0) > 0 ? `+${bands[idx]}` : bands[idx] || 0}dB
            </span>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={bands[idx] || 0}
              onChange={(e) => onChangeBand(idx, Number(e.target.value))}
              className="media-range w-20 -rotate-90 my-8"
              aria-label={label}
            />
            <span className="text-[11px] text-muted font-medium">{label}</span>
          </div>
        ))}
      </div>

      {/* Bass Enhancement & Reverb */}
      <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium">{t.eq.bassEnhance}</span>
            <span className="text-accent font-mono">+{bassBoost} dB</span>
          </div>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={bassBoost}
            onChange={(e) => onChangeBass(Number(e.target.value))}
            className="media-range w-full"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-medium">{t.eq.reverb}</span>
            <span className="text-accent font-mono">{reverb}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={reverb}
            onChange={(e) => onChangeReverb(Number(e.target.value))}
            className="media-range w-full"
          />
        </div>
      </div>
    </div>
  );
};
