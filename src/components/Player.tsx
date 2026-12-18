import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { Equalizer } from './Equalizer';
import { ABLoop } from './ABLoop';
import { SubtitleOverlay } from './SubtitleOverlay';
import { BpmBadge } from './BpmBadge';
import { LyricsView } from './LyricsView';
import { formatTime, getPlaceholderThumb, parseSrt, SubtitleCue } from '../utils/format';
import { MediaItem, AppSettings } from '../data/sampleMedia';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface PlayerProps {
  isActiveTab: boolean;
  item: MediaItem | null;
  isPlaying: boolean;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  duration: number;
  setDuration: (dur: number) => void;
  volume: number;
  setVolume: React.Dispatch<React.SetStateAction<number>>;
  isMuted: boolean;
  setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  shuffle: boolean;
  setShuffle: React.Dispatch<React.SetStateAction<boolean>>;
  repeatMode: string;
  cycleRepeat: () => void;
  onNext: () => void;
  onPrev: () => void;
  onTrackEnded: () => void;
  onMediaError: (item: MediaItem | null) => void;
  onTimeProgress: (time: number) => void;
  savedPosition: number;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  sleepRemaining: number;
  onSetSleepTimer: (mins: number) => void;
  lyrics: string;
  onSaveLyrics: (id: string, text: string) => void;
  audioEngine: any;
  floatingVideoOpen: boolean;
  onCloseFloatingVideo: () => void;
  onExpandPlayer: () => void;
  onOpenLibrary: () => void;
  onShare: (item: MediaItem) => void;
  onShareAtTime: (item: MediaItem, sec: number) => void;
  onConvertVideo: (item: MediaItem) => void;
  showToast: (msg: string, type?: 'info' | 'error' | 'warning' | 'success') => void;
  t: any;
}

export const Player: React.FC<PlayerProps> = ({
  isActiveTab,
  item,
  isPlaying,
  setIsPlaying,
  currentTime,
  setCurrentTime,
  duration,
  setDuration,
  volume,
  setVolume,
  isMuted,
  setIsMuted,
  playbackRate,
  setPlaybackRate,
  shuffle,
  setShuffle,
  repeatMode,
  cycleRepeat,
  onNext,
  onPrev,
  onTrackEnded,
  onMediaError,
  onTimeProgress,
  savedPosition,
  settings,
  onUpdateSettings,
  sleepRemaining,
  onSetSleepTimer,
  lyrics,
  onSaveLyrics,
  audioEngine,
  floatingVideoOpen,
  onCloseFloatingVideo,
  onExpandPlayer,
  onOpenLibrary,
  onShare,
  onShareAtTime,
  onConvertVideo,
  showToast,
  t,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);

  const [corsSafe, setCorsSafe] = useState(true);
  const [subtitles, setSubtitles] = useState<SubtitleCue[]>([]);
  const [abA, setAbA] = useState<number | null>(null);
  const [abB, setAbB] = useState<number | null>(null);
  const [subPanel, setSubPanel] = useState<'lyrics' | 'eq' | 'ab'>('lyrics');
  const seekAppliedRef = useRef(false);

  const isVideo = item?.type === 'video';
  const isYoutube = item?.type === 'youtube';
  const isAudio = item?.type === 'audio';

  useEffect(() => {
    setAbA(null);
    setAbB(null);
    setSubtitles([]);
    seekAppliedRef.current = false;

    if (!item) return;
    setCorsSafe(true);
    audioEngine.setWebAudioActive(false);
  }, [item?.id]);

  const getActiveMediaEl = () => (isVideo ? videoRef.current : isAudio ? audioRef.current : null);

  useEffect(() => {
    if (!isYoutube || !item) {
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
        ytPlayerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const initYT = () => {
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {}
      }

      const playerVars: any = {
        autoplay: 1,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
      };
      if (item.youtubeListId && !item.youtubeVideoId) {
        playerVars.listType = 'playlist';
        playerVars.list = item.youtubeListId;
      }

      ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
        videoId: item.youtubeVideoId || undefined,
        playerVars,
        events: {
          onReady: (e: any) => {
            e.target.setVolume(isMuted ? 0 : Math.round(volume * 100));
            e.target.setPlaybackRate(playbackRate);
            if (savedPosition > 2) {
              e.target.seekTo(savedPosition, true);
            }
            if (isPlaying) e.target.playVideo();
          },
          onStateChange: (e: any) => {
            if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              const d = e.target.getDuration?.() || 0;
              if (d > 0) setDuration(d);
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (e.data === window.YT.PlayerState.ENDED) {
              onTrackEnded();
            }
          },
          onError: () => {
            onMediaError(item);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initYT();
    } else {
      const existing = document.getElementById('yt-iframe-api');
      if (!existing) {
        const tag = document.createElement('script');
        tag.id = 'yt-iframe-api';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = initYT;
    }

    return () => {
      cancelled = true;
    };
  }, [item?.id, isYoutube]);

  useEffect(() => {
    if (!isYoutube) return;
    const timer = setInterval(() => {
      const p = ytPlayerRef.current;
      if (p?.getCurrentTime && isPlaying) {
        const tNow = p.getCurrentTime() || 0;
        const dNow = p.getDuration?.() || 0;
        setCurrentTime(tNow);
        if (dNow > 0) setDuration(dNow);
        onTimeProgress(tNow);

        if (abA !== null && abB !== null && abB > abA && tNow >= abB) {
          p.seekTo(abA, true);
        }
      }
    }, 350);
    return () => clearInterval(timer);
  }, [isYoutube, isPlaying, abA, abB]);

  useEffect(() => {
    if (!item) return;
    if (isYoutube) {
      const p = ytPlayerRef.current;
      if (p?.playVideo && p?.pauseVideo) {
        if (isPlaying) p.playVideo();
        else p.pauseVideo();
      }
      return;
    }

    const el = getActiveMediaEl();
    if (!el) return;
    if (isPlaying) {
      audioEngine.ensureContext();
      el.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      el.pause();
    }
  }, [isPlaying, item?.id, corsSafe]);

  useEffect(() => {
    const el = getActiveMediaEl();
    if (el) {
      el.volume = audioEngine.webAudioActive ? 1 : isMuted ? 0 : volume;
      el.muted = isMuted;
    }
    if (isYoutube && ytPlayerRef.current?.setVolume) {
      ytPlayerRef.current.setVolume(isMuted ? 0 : Math.round(volume * 100));
    }
  }, [volume, isMuted, item?.id, audioEngine.webAudioActive]);

  useEffect(() => {
    const el = getActiveMediaEl();
    if (el) el.playbackRate = playbackRate;
    if (isYoutube && ytPlayerRef.current?.setPlaybackRate) {
      try {
        ytPlayerRef.current.setPlaybackRate(playbackRate);
      } catch {}
    }
  }, [playbackRate, item?.id]);

  useEffect(() => {
    if (!isActiveTab || !isAudio || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId: number;
    let phase = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bars = 40;
      const gap = 4;
      const barW = (w - gap * (bars - 1)) / bars;
      const rawAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb') || '99 102 241';
      const accent = rawAccent.trim().split(/\s+/).join(', ');

      let dataArray: Uint8Array | null = null;
      if (audioEngine.webAudioActive && audioEngine.analyserRef.current) {
        dataArray = new Uint8Array(audioEngine.analyserRef.current.frequencyBinCount);
        audioEngine.analyserRef.current.getByteFrequencyData(dataArray);
      }

      phase += isPlaying ? 0.08 : 0.015;

      for (let i = 0; i < bars; i++) {
        let val = 0.08;
        if (dataArray) {
          const bin = Math.floor((i / bars) * (dataArray.length * 0.65));
          val = Math.max(0.08, dataArray[bin] / 255);
        } else if (isPlaying) {
          val = 0.22 + Math.abs(Math.sin(phase + i * 0.35)) * 0.55;
        }

        const barH = val * (h - 12);
        const x = i * (barW + gap);
        const y = h - barH;

        const grad = ctx.createLinearGradient(0, y, 0, h);
        grad.addColorStop(0, `rgba(${accent}, 0.95)`);
        grad.addColorStop(1, `rgba(${accent}, 0.25)`);
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 4);
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isActiveTab, isAudio, isPlaying, audioEngine.webAudioActive]);

  const handleSeek = (timeSec: number) => {
    const clamped = Math.max(0, Math.min(duration || 0, timeSec));
    setCurrentTime(clamped);
    if (isYoutube && ytPlayerRef.current?.seekTo) {
      ytPlayerRef.current.seekTo(clamped, true);
    } else {
      const el = getActiveMediaEl();
      if (el) el.currentTime = clamped;
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || !item) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleSeek(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(currentTime - 5);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setVolume((v) => Math.min(1, Number((v + 0.05).toFixed(2))));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setVolume((v) => Math.max(0, Number((v - 0.05).toFixed(2))));
      } else if (e.key.toLowerCase() === 'f' && isVideo && videoStageRef.current) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const toggleFullscreen = () => {
    const target = videoStageRef.current || videoRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      target.requestFullscreen?.().catch(() => {});
    }
  };

  const togglePiP = async () => {
    const vid = videoRef.current;
    if (!vid || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await vid.requestPictureInPicture();
      }
    } catch {}
  };

  const handleSrtUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const cues = parseSrt(String(reader.result || ''));
      if (cues.length === 0) {
        showToast(t.toasts.srtInvalid, 'error');
      } else {
        setSubtitles(cues);
        showToast(`${t.toasts.srtLoaded} (${cues.length})`, 'success');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const el = e.currentTarget;
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }
    if (!seekAppliedRef.current && savedPosition > 2 && savedPosition < (el.duration || Infinity) - 2) {
      el.currentTime = savedPosition;
      seekAppliedRef.current = true;
    }
  };

  const handleCanPlay = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    if (corsSafe) {
      audioEngine.connectElement(e.currentTarget);
    }
  };

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const el = e.currentTarget;
    const tNow = el.currentTime || 0;
    setCurrentTime(tNow);
    onTimeProgress(tNow);

    if (settings.crossfade && isAudio && el.duration > 6) {
      const remaining = el.duration - tNow;
      if (remaining <= 2.5 && remaining > 0) {
        el.volume = Math.max(0.1, (remaining / 2.5) * (isMuted ? 0 : volume));
      }
    }

    if (abA !== null && abB !== null && abB > abA && tNow >= abB) {
      el.currentTime = abA;
    }
  };

  const handleElementError = () => {
    if (corsSafe && item?.url && !item.url.startsWith('blob:') && !item.url.startsWith('data:')) {
      setCorsSafe(false);
      audioEngine.setWebAudioActive(false);
      return;
    }
    onMediaError(item);
  };

  const thumb = item ? item.thumbnail || getPlaceholderThumb(item.title, item.type) : '';
  const abLeftPct = duration > 0 && abA !== null ? (abA / duration) * 100 : null;
  const abRightPct = duration > 0 && abB !== null ? (abB / duration) * 100 : null;

  const showVideoStage = Boolean(item && (isVideo || isYoutube));
  const isFloatingMode = showVideoStage && !isActiveTab && floatingVideoOpen;

  return (
    <div className={isActiveTab ? 'space-y-6 pb-28 md:pb-24' : ''}>
      <audio ref={audioRef} className="hidden" preload="auto" />

      {item && isAudio && (
        <audio
          key={`${item.id}-${corsSafe ? 'cors' : 'direct'}`}
          ref={audioRef}
          src={item.url}
          crossOrigin={corsSafe ? 'anonymous' : undefined}
          preload="auto"
          onLoadedMetadata={handleLoadedMetadata}
          onCanPlay={handleCanPlay}
          onTimeUpdate={handleTimeUpdate}
          onEnded={onTrackEnded}
          onError={handleElementError}
        />
      )}

      {showVideoStage && (isActiveTab || isFloatingMode) && (
        <div
          ref={videoStageRef}
          className={
            isFloatingMode
              ? 'fixed bottom-32 md:bottom-24 end-4 z-40 w-64 sm:w-80 rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-black group'
              : 'relative w-full aspect-video rounded-3xl overflow-hidden bg-black shadow-2xl border border-white/10'
          }
        >
          {isVideo && (
            <video
              key={`${item.id}-${corsSafe ? 'cors' : 'direct'}`}
              ref={videoRef}
              src={item.url}
              crossOrigin={corsSafe ? 'anonymous' : undefined}
              playsInline
              className="w-full h-full object-contain bg-black"
              onClick={() => setIsPlaying((p) => !p)}
              onLoadedMetadata={handleLoadedMetadata}
              onCanPlay={handleCanPlay}
              onTimeUpdate={handleTimeUpdate}
              onEnded={onTrackEnded}
              onError={handleElementError}
            />
          )}

          {isYoutube && (
            <div className="w-full h-full">
              <div ref={ytContainerRef} className="w-full h-full" />
            </div>
          )}

          {isVideo && <SubtitleOverlay cues={subtitles} currentTime={currentTime} />}

          {isFloatingMode && (
            <div className="absolute top-2 inset-x-2 flex justify-between items-center opacity-0 group-hover:opacity-100 transition">
              <button
                type="button"
                onClick={onExpandPlayer}
                className="px-2.5 py-1 rounded-lg bg-black/75 text-white text-xs font-medium hover:bg-accent transition"
              >
                {t.player.backToPlayer}
              </button>
              <button
                type="button"
                onClick={onCloseFloatingVideo}
                title={t.player.floatingClose}
                className="p-1.5 rounded-lg bg-black/75 text-white hover:bg-rose-500 transition"
              >
                <Icon name="close" className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {isActiveTab && (
        <>
          {!item ? (
            <div className="glass-card rounded-3xl p-10 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-accent/20 text-accent flex items-center justify-center">
                <Icon name="music" className="w-8 h-8" />
              </div>
              <p className="text-muted max-w-md mx-auto">{t.player.noMedia}</p>
              <button
                type="button"
                onClick={onOpenLibrary}
                className="px-5 py-2.5 rounded-xl bg-accent text-white font-semibold text-sm hover:opacity-90 transition"
              >
                {t.player.goToLibrary}
              </button>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-5">
                {isAudio && (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="relative w-40 h-40 sm:w-44 sm:h-44 shrink-0 rounded-3xl overflow-hidden shadow-2xl border border-white/15">
                      <img src={thumb} alt={item.title} className="w-full h-full object-cover" />
                      {isPlaying && (
                        <span className="absolute bottom-2.5 end-2.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/70 text-emerald-400">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className="flex-1 w-full space-y-3 text-center sm:text-start">
                      <div className="space-y-1">
                        <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                          <h2 className="text-xl sm:text-2xl font-bold leading-tight">{item.title}</h2>
                          <BpmBadge
                            analyserRef={audioEngine.analyserRef}
                            isPlaying={isPlaying}
                            webAudioActive={audioEngine.webAudioActive}
                            trackId={item.id}
                            t={t}
                          />
                        </div>
                        <p className="text-sm text-muted">
                          {item.artist || t.common.unknownArtist} • {item.album || t.common.unknownAlbum}
                        </p>
                      </div>

                      <canvas
                        ref={canvasRef}
                        width={420}
                        height={88}
                        className="w-full h-20 rounded-xl bg-black/20 border border-white/10"
                      />

                      {!corsSafe && (
                        <p className="text-[11px] text-amber-400/90">{t.player.corsNotice}</p>
                      )}
                    </div>
                  </div>
                )}

                {(isVideo || isYoutube) && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-xl font-bold truncate">{item.title}</h2>
                      <p className="text-xs sm:text-sm text-muted truncate">
                        {item.artist || t.common.unknownArtist}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {isVideo && (
                        <>
                          <label className="cursor-pointer px-3 py-1.5 rounded-xl text-xs font-medium border border-white/15 hover:bg-white/10 inline-flex items-center gap-1.5 transition">
                            <Icon name="subtitles" className="w-4 h-4" />
                            <span>{t.player.subtitles}</span>
                            <input type="file" accept=".srt" className="hidden" onChange={handleSrtUpload} />
                          </label>
                          {subtitles.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSubtitles([])}
                              className="px-2.5 py-1.5 rounded-xl text-xs border border-white/15 hover:bg-rose-500/20"
                            >
                              {t.player.clearSubtitles}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onConvertVideo(item)}
                            className="px-3 py-1.5 rounded-xl text-xs font-medium border border-white/15 hover:bg-white/10 inline-flex items-center gap-1.5 transition"
                          >
                            <Icon name="download" className="w-4 h-4" />
                            <span>{t.player.extractAudio}</span>
                          </button>
                          {document.pictureInPictureEnabled && (
                            <button
                              type="button"
                              onClick={togglePiP}
                              title={t.player.pip}
                              className="p-2 rounded-xl border border-white/15 hover:bg-white/10 transition"
                            >
                              <Icon name="pip" className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={toggleFullscreen}
                            title={t.player.fullscreen}
                            className="p-2 rounded-xl border border-white/15 hover:bg-white/10 transition"
                          >
                            <Icon name="fullscreen" className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="relative flex items-center">
                    {abLeftPct !== null && abRightPct !== null && abRightPct > abLeftPct && (
                      <div
                        className="pointer-events-none absolute h-1.5 rounded-full bg-amber-400/50"
                        style={{ left: `${abLeftPct}%`, width: `${abRightPct - abLeftPct}%` }}
                      />
                    )}
                    {abLeftPct !== null && (
                      <div
                        className="pointer-events-none absolute -top-2 w-0.5 h-5 bg-emerald-400"
                        style={{ left: `${abLeftPct}%` }}
                        title="A"
                      />
                    )}
                    {abRightPct !== null && (
                      <div
                        className="pointer-events-none absolute -top-2 w-0.5 h-5 bg-amber-400"
                        style={{ left: `${abRightPct}%` }}
                        title="B"
                      />
                    )}
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={Math.min(currentTime, duration || 100)}
                      onChange={(e) => handleSeek(Number(e.target.value))}
                      className="media-range w-full z-10"
                      aria-label="Seek"
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono text-muted">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShuffle((s) => !s)}
                    className={`p-3 rounded-2xl transition ${
                      shuffle ? 'bg-accent/20 text-accent' : 'hover:bg-white/10 text-muted'
                    }`}
                    aria-label="Shuffle"
                  >
                    <Icon name="shuffle" className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-3 sm:gap-5">
                    <button
                      type="button"
                      onClick={onPrev}
                      className="p-3.5 rounded-2xl hover:bg-white/10 active:scale-95 transition"
                      aria-label="Previous"
                    >
                      <Icon name="prev" className="w-6 h-6" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="w-16 h-16 rounded-full bg-accent text-white flex items-center justify-center shadow-xl shadow-accent/30 hover:scale-105 active:scale-95 transition"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      <Icon name={isPlaying ? 'pause' : 'play'} className="w-7 h-7" />
                    </button>

                    <button
                      type="button"
                      onClick={onNext}
                      className="p-3.5 rounded-2xl hover:bg-white/10 active:scale-95 transition"
                      aria-label="Next"
                    >
                      <Icon name="next" className="w-6 h-6" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={cycleRepeat}
                    className={`p-3 rounded-2xl relative transition ${
                      repeatMode !== 'off' ? 'bg-accent/20 text-accent' : 'hover:bg-white/10 text-muted'
                    }`}
                    aria-label="Repeat"
                  >
                    <Icon name="repeat" className="w-5 h-5" />
                    {repeatMode === 'one' && (
                      <span className="absolute top-1.5 end-1.5 text-[9px] font-bold bg-accent text-white rounded-full w-3.5 h-3.5 flex items-center justify-center">
                        1
                      </span>
                    )}
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="p-2 rounded-xl hover:bg-white/10 transition"
                      aria-label="Mute"
                    >
                      <Icon name={isMuted || volume === 0 ? 'mute' : 'volume'} className="w-5 h-5" />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        setIsMuted(false);
                        setVolume(Number(e.target.value));
                      }}
                      className="media-range flex-1"
                      aria-label="Volume"
                    />
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                    <select
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      className="rounded-xl bg-black/20 border border-white/15 px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                      aria-label={t.player.speed}
                    >
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                        <option key={r} value={r} className="bg-slate-900 text-white">
                          {r}x
                        </option>
                      ))}
                    </select>

                    <div className="inline-flex items-center gap-1 rounded-xl bg-black/20 border border-white/15 px-2 py-1 text-xs">
                      <Icon name="clock" className="w-3.5 h-3.5 text-accent" />
                      <select
                        value={sleepRemaining > 0 ? 'active' : '0'}
                        onChange={(e) => {
                          if (e.target.value !== 'active') onSetSleepTimer(Number(e.target.value));
                        }}
                        className="bg-transparent focus:outline-none text-xs font-medium"
                        aria-label={t.player.sleepTimer}
                      >
                        <option value="0" className="bg-slate-900 text-white">
                          {t.player.off}
                        </option>
                        {sleepRemaining > 0 && (
                          <option value="active" className="bg-slate-900 text-white">
                            {formatTime(sleepRemaining)}
                          </option>
                        )}
                        {[15, 30, 60].map((m) => (
                          <option key={m} value={m} className="bg-slate-900 text-white">
                            {m} {t.player.minutes}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => onShare(item)}
                      className="p-2 rounded-xl border border-white/15 hover:bg-white/10 transition"
                      title={t.player.share}
                    >
                      <Icon name="share" className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onShareAtTime(item, currentTime)}
                      className="px-2.5 py-1.5 rounded-xl border border-white/15 hover:bg-accent/20 hover:text-accent text-xs font-medium transition"
                      title={t.player.shareAtTime}
                    >
                      #t={Math.floor(currentTime)}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-muted text-center hidden md:block">
                  {t.player.shortcutsHint}
                </p>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="glass-card rounded-2xl p-1.5 flex gap-1">
                  {[
                    { id: 'lyrics', label: t.player.lyrics },
                    { id: 'eq', label: t.player.equalizer },
                    { id: 'ab', label: t.player.abLoop },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSubPanel(tab.id as any)}
                      className={`flex-1 py-2 rounded-xl text-xs font-semibold transition ${
                        subPanel === tab.id ? 'bg-accent text-white shadow' : 'hover:bg-white/10 text-muted'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {subPanel === 'lyrics' && (
                  <LyricsView
                    rawLyrics={lyrics}
                    currentTime={currentTime}
                    onSaveLyrics={(txt) => onSaveLyrics(item.id, txt)}
                    onSeek={handleSeek}
                    t={t}
                  />
                )}

                {subPanel === 'eq' && (
                  <Equalizer
                    preset={settings.eqPreset}
                    bands={settings.eqBands}
                    bassBoost={settings.bassBoost}
                    reverb={settings.reverb}
                    onSelectPreset={(preset, bands) =>
                      onUpdateSettings({ eqPreset: preset, eqBands: bands })
                    }
                    onChangeBand={(idx, val) => {
                      const next = [...settings.eqBands];
                      next[idx] = val;
                      onUpdateSettings({ eqPreset: 'custom', eqBands: next });
                    }}
                    onChangeBass={(val) => onUpdateSettings({ bassBoost: val })}
                    onChangeReverb={(val) => onUpdateSettings({ reverb: val })}
                    onReset={() =>
                      onUpdateSettings({
                        eqPreset: 'flat',
                        eqBands: [0, 0, 0, 0, 0],
                        bassBoost: 0,
                        reverb: 0,
                      })
                    }
                    t={t}
                  />
                )}

                {subPanel === 'ab' && (
                  <ABLoop
                    pointA={abA}
                    pointB={abB}
                    currentTime={currentTime}
                    onSetA={(sec) => setAbA(sec)}
                    onSetB={(sec) => {
                      if (abA !== null && sec <= abA) {
                        setAbA(sec);
                      } else {
                        setAbB(sec);
                      }
                    }}
                    onClear={() => {
                      setAbA(null);
                      setAbB(null);
                    }}
                    t={t}
                  />
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
