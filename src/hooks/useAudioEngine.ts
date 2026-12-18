import { useRef, useState, useEffect, useCallback } from 'react';

const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000];

// Generate a synthetic impulse response for the Web Audio ConvolverNode reverb
function createImpulseResponse(ctx: AudioContext, duration = 2.0, decay = 2.2): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
}

interface AudioEngineProps {
  eqBands: number[];
  bassBoost: number;
  reverb: number;
  volume: number;
  isMuted: boolean;
}

export function useAudioEngine({ eqBands, bassBoost, reverb, volume, isMuted }: AudioEngineProps) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const dryGainRef = useRef<GainNode | null>(null);
  const wetGainRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const sourceMapRef = useRef<WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>>(new WeakMap());

  const [webAudioActive, setWebAudioActive] = useState(false);

  // Initialize shared Web Audio API graph lazily on user gesture
  const ensureContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      // 5-band peaking/shelf EQ chain
      const filters = EQ_FREQUENCIES.map((freq, idx) => {
        const f = ctx.createBiquadFilter();
        f.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        f.frequency.value = freq;
        f.Q.value = 1.1;
        f.gain.value = eqBands[idx] || 0;
        return f;
      });

      // Dedicated Bass Enhancement filter
      const bassFilter = ctx.createBiquadFilter();
      bassFilter.type = 'lowshelf';
      bassFilter.frequency.value = 100;
      bassFilter.gain.value = bassBoost || 0;

      // Reverb (dry + wet ConvolverNode)
      const convolver = ctx.createConvolver();
      convolver.buffer = createImpulseResponse(ctx);
      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      const wetLevel = (reverb || 0) / 100;
      dryGain.gain.value = 1 - wetLevel * 0.4;
      wetGain.gain.value = wetLevel * 0.7;

      const masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : volume;

      // Wire chain: filters -> bassFilter -> dry/wet -> masterGain -> analyser -> destination
      for (let i = 0; i < filters.length - 1; i++) {
        filters[i].connect(filters[i + 1]);
      }
      filters[filters.length - 1].connect(bassFilter);

      bassFilter.connect(dryGain);
      dryGain.connect(masterGain);

      bassFilter.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(masterGain);

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      filtersRef.current = filters;
      bassFilterRef.current = bassFilter;
      dryGainRef.current = dryGain;
      wetGainRef.current = wetGain;
      masterGainRef.current = masterGain;
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, [eqBands, bassBoost, reverb, volume, isMuted]);

  // Connect a CORS-safe media element to the Web Audio graph
  const connectElement = useCallback(
    (mediaEl: HTMLMediaElement) => {
      if (!mediaEl) return false;
      const ctx = ensureContext();
      if (!ctx) return false;

      try {
        if (!sourceMapRef.current.has(mediaEl)) {
          const srcNode = ctx.createMediaElementSource(mediaEl);
          srcNode.connect(filtersRef.current[0]);
          sourceMapRef.current.set(mediaEl, srcNode);
        }
        setWebAudioActive(true);
        return true;
      } catch {
        setWebAudioActive(false);
        return false;
      }
    },
    [ensureContext]
  );

  // Sync EQ band gains
  useEffect(() => {
    filtersRef.current.forEach((filter, idx) => {
      if (filter) filter.gain.value = eqBands[idx] || 0;
    });
  }, [eqBands]);

  // Sync bass enhancement
  useEffect(() => {
    if (bassFilterRef.current) {
      bassFilterRef.current.gain.value = bassBoost || 0;
    }
  }, [bassBoost]);

  // Sync reverb wet/dry mix
  useEffect(() => {
    if (dryGainRef.current && wetGainRef.current) {
      const wetLevel = (reverb || 0) / 100;
      dryGainRef.current.gain.value = 1 - wetLevel * 0.4;
      wetGainRef.current.gain.value = wetLevel * 0.7;
    }
  }, [reverb]);

  // Sync master volume
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  return {
    analyserRef,
    webAudioActive,
    setWebAudioActive,
    ensureContext,
    connectElement,
  };
}
