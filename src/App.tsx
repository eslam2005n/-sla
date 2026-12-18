import { useState, useEffect, useCallback, useRef } from 'react';
import { translations } from './i18n/translations';
import { SAMPLE_MEDIA, DEFAULT_PLAYLISTS, DEFAULT_SETTINGS, MediaItem, Playlist, AppSettings } from './data/sampleMedia';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useAudioEngine } from './hooks/useAudioEngine';
import { getDateKey, parseTimeParamFromLocation } from './utils/format';

import { Icon } from './components/Icons';
import { ThemeToggle } from './components/ThemeToggle';
import { Player } from './components/Player';
import { MiniPlayer } from './components/MiniPlayer';
import { Library } from './components/Library';
import { Playlists } from './components/Playlists';
import { YouTubeImport } from './components/YouTubeImport';
import { Stats } from './components/Stats';
import { Settings } from './components/Settings';
import { ToastContainer, ToastItem } from './components/Toast';
import { ConfirmModal } from './components/ConfirmModal';
import { ConverterModal } from './components/ConverterModal';

export default function App() {
  const [mediaItems, setMediaItems] = useLocalStorage<MediaItem[]>('pulsewave_library', SAMPLE_MEDIA);
  const [playlists, setPlaylists] = useLocalStorage<Playlist[]>('pulsewave_playlists', DEFAULT_PLAYLISTS);
  const [settings, setSettings] = useLocalStorage<AppSettings>('pulsewave_settings', DEFAULT_SETTINGS);
  const [stats, setStats] = useLocalStorage<{ byItem: Record<string, number>; byDate: Record<string, number> }>('pulsewave_stats', { byItem: {}, byDate: {} });
  const [positions, setPositions] = useLocalStorage<Record<string, number>>('pulsewave_positions', {});
  const [lyricsMap, setLyricsMap] = useLocalStorage<Record<string, string>>('pulsewave_lyrics', {});
  const [ytApiKey, setYtApiKey] = useLocalStorage<string>('pulsewave_yt_api_key', '');
  const [theme, setTheme] = useLocalStorage<string>('pulsewave_theme', () => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  });

  const [activeTab, setActiveTab] = useState('player');
  const [currentItemId, setCurrentItemId] = useState<string | null>(() => SAMPLE_MEDIA[0]?.id || null);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off');
  const [floatingVideoOpen, setFloatingVideoOpen] = useState(true);

  const [sleepRemaining, setSleepRemaining] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title?: string;
    message?: string;
    onConfirm?: () => void;
  }>({ open: false });
  const [converterTarget, setConverterTarget] = useState<{ open: boolean; item: MediaItem | null }>({
    open: false,
    item: null,
  });

  const lastStatTickRef = useRef(Date.now());
  const urlSeekHandledRef = useRef(false);

  const lang = settings.language === 'ar' ? 'ar' : 'en';
  const t = translations[lang as keyof typeof translations];

  const currentItem = mediaItems.find((m) => m.id === currentItemId) || mediaItems[0] || null;

  const showToast = useCallback((message: string, type: 'info' | 'error' | 'warning' | 'success' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-preset', settings.themePreset || 'midnight');
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    root.setAttribute('lang', lang);
  }, [theme, settings.themePreset, lang]);

  const audioEngine = useAudioEngine({
    eqBands: settings.eqBands,
    bassBoost: settings.bassBoost,
    reverb: settings.reverb,
    volume,
    isMuted,
  });

  useEffect(() => {
    if (urlSeekHandledRef.current) return;
    urlSeekHandledRef.current = true;
    const { time, itemId } = parseTimeParamFromLocation();
    if (itemId) {
      const exists = mediaItems.some((m) => m.id === itemId);
      if (exists) setCurrentItemId(itemId);
    }
    if (time !== null && time >= 0) {
      const targetId = itemId || currentItem?.id;
      if (targetId) {
        setPositions((prev) => ({ ...prev, [targetId]: time }));
        setCurrentTime(time);
        showToast(`${t.toasts.seekedFromUrl} (${Math.floor(time)}s)`, 'info');
      }
    }
  }, []);

  useEffect(() => {
    if (sleepRemaining <= 0) return;
    const interval = setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev <= 1) {
          setIsPlaying(false);
          showToast(t.toasts.sleepDone, 'warning');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepRemaining, showToast, t]);

  const handleTimeProgress = useCallback(
    (timeSec: number) => {
      if (!currentItem) return;
      setPositions((prev) => {
        if (Math.abs((prev[currentItem.id] || 0) - timeSec) < 2) return prev;
        return { ...prev, [currentItem.id]: timeSec };
      });

      const now = Date.now();
      const deltaSec = (now - lastStatTickRef.current) / 1000;
      if (isPlaying && deltaSec >= 3 && deltaSec < 15) {
        lastStatTickRef.current = now;
        const dateKey = getDateKey();
        setStats((prev) => ({
          byItem: {
            ...prev.byItem,
            [currentItem.id]: (prev.byItem[currentItem.id] || 0) + deltaSec,
          },
          byDate: {
            ...prev.byDate,
            [dateKey]: (prev.byDate[dateKey] || 0) + deltaSec,
          },
        }));
      } else if (!isPlaying || deltaSec >= 15) {
        lastStatTickRef.current = now;
      }
    },
    [currentItem, isPlaying, setPositions, setStats]
  );

  const activeOrder = queueIds.length > 0 ? queueIds : mediaItems.map((m) => m.id);

  const playById = (id: string, openPlayer = true) => {
    setCurrentItemId(id);
    setCurrentTime(positions[id] || 0);
    setIsPlaying(true);
    setFloatingVideoOpen(true);
    if (openPlayer) setActiveTab('player');
  };

  const handleNext = useCallback(() => {
    if (activeOrder.length === 0) return;
    if (shuffle) {
      const randomId = activeOrder[Math.floor(Math.random() * activeOrder.length)];
      playById(randomId, false);
      return;
    }
    const idx = activeOrder.indexOf(currentItem?.id || '');
    const nextIdx = (idx + 1) % activeOrder.length;
    playById(activeOrder[nextIdx], false);
  }, [activeOrder, currentItem?.id, shuffle]);

  const handlePrev = useCallback(() => {
    if (activeOrder.length === 0) return;
    const idx = activeOrder.indexOf(currentItem?.id || '');
    const prevIdx = (idx - 1 + activeOrder.length) % activeOrder.length;
    playById(activeOrder[prevIdx], false);
  }, [activeOrder, currentItem?.id]);

  const handleTrackEnded = useCallback(() => {
    if (!currentItem) return;
    setPositions((prev) => ({ ...prev, [currentItem.id]: 0 }));

    if (repeatMode === 'one') {
      setCurrentTime(0);
      setIsPlaying(true);
      return;
    }

    const idx = activeOrder.indexOf(currentItem.id);
    const isLast = idx === activeOrder.length - 1;
    if (isLast && repeatMode === 'off' && !shuffle) {
      setIsPlaying(false);
    } else {
      handleNext();
    }
  }, [currentItem, repeatMode, activeOrder, shuffle, handleNext, setPositions]);

  const handleAddUrlItem = ({ url, title, artist, album }: { url: string; title: string; artist: string; album: string }) => {
    try {
      new URL(url);
    } catch {
      showToast(t.toasts.invalidUrl, 'error');
      return false;
    }

    const lower = url.toLowerCase();
    const isVideo = /\.(mp4|webm|mov|m4v)(\?|$)/.test(lower);
    const inferredTitle =
      title || decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'Remote Media');

    const newItem: MediaItem = {
      id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: inferredTitle,
      artist: artist || t.common.unknownArtist,
      album: album || t.common.unknownAlbum,
      type: isVideo ? 'video' : 'audio',
      url,
      duration: 0,
      thumbnail: '',
      addedAt: new Date().toISOString(),
    };
    setMediaItems((prev) => [newItem, ...prev]);
    showToast(t.toasts.addedMedia, 'success');
    return true;
  };

  const handleUploadFiles = (fileList: FileList) => {
    const files = Array.from(fileList);
    const added: MediaItem[] = [];

    files.forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isVideo = file.type.startsWith('video/') || ['mp4', 'webm'].includes(ext);
      const isAudio = file.type.startsWith('audio/') || ['mp3', 'wav', 'flac', 'ogg', 'm4a'].includes(ext);
      if (!isVideo && !isAudio) return;

      const blobUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      const itemId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      added.push({
        id: itemId,
        title: cleanName,
        artist: 'Local File',
        album: ext.toUpperCase(),
        type: isVideo ? 'video' : 'audio',
        url: blobUrl,
        duration: 0,
        thumbnail: '',
        isLocalBlob: true,
        addedAt: new Date().toISOString(),
      });

      const probe = document.createElement(isVideo ? 'video' : 'audio');
      probe.src = blobUrl;
      probe.onloadedmetadata = () => {
        if (Number.isFinite(probe.duration)) {
          setMediaItems((prev) =>
            prev.map((m) => (m.id === itemId ? { ...m, duration: probe.duration } : m))
          );
        }
      };
    });

    if (added.length > 0) {
      setMediaItems((prev) => [...added, ...prev]);
      showToast(`${t.toasts.addedMedia} (${added.length})`, 'success');
    } else {
      showToast(t.toasts.playbackError, 'error');
    }
  };

  const handleDeleteItem = (item: MediaItem) => {
    setConfirmState({
      open: true,
      title: t.common.delete,
      message: t.library.deleteConfirm,
      onConfirm: () => {
        setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
        setPlaylists((prev) =>
          prev.map((pl) => ({ ...pl, itemIds: pl.itemIds.filter((id) => id !== item.id) }))
        );
        if (currentItemId === item.id) {
          setIsPlaying(false);
          setCurrentItemId(null);
        }
        setConfirmState({ open: false });
        showToast(t.toasts.deletedMedia, 'info');
      },
    });
  };

  const handleCreatePlaylist = (name: string) => {
    const id = `pl-${Date.now()}`;
    setPlaylists((prev) => [...prev, { id, name, itemIds: [], createdAt: new Date().toISOString() }]);
    showToast(t.toasts.playlistCreated, 'success');
    return id;
  };

  const handleDeletePlaylist = (pl: Playlist) => {
    setConfirmState({
      open: true,
      title: t.playlists.delete,
      message: t.playlists.deleteConfirm,
      onConfirm: () => {
        setPlaylists((prev) => prev.filter((p) => p.id !== pl.id));
        setConfirmState({ open: false });
        showToast(t.toasts.playlistDeleted, 'info');
      },
    });
  };

  const handleShare = async (item: MediaItem) => {
    const text = `${item.title} — ${item.artist || ''}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text, url: item.url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${item.url}`);
      showToast(t.toasts.linkCopied, 'success');
    } catch {
      showToast(t.toasts.linkCopied, 'info');
    }
  };

  const handleShareAtTime = async (item: MediaItem, sec: number) => {
    const tFloor = Math.floor(sec);
    const shareUrl = `${window.location.origin}${window.location.pathname}?item=${encodeURIComponent(
      item.id
    )}#t=${tFloor}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`${t.toasts.timeLinkCopied} (#t=${tFloor})`, 'success');
    } catch {
      showToast(shareUrl, 'info');
    }
  };

  const navItems = [
    { id: 'player', label: t.nav.player, icon: 'music' },
    { id: 'library', label: t.nav.library, icon: 'library' },
    { id: 'playlists', label: t.nav.playlists, icon: 'playlist' },
    { id: 'youtube', label: t.nav.youtube, icon: 'youtube' },
    { id: 'stats', label: t.nav.stats, icon: 'stats' },
    { id: 'settings', label: t.nav.settings, icon: 'settings' },
  ];

  return (
    <div
      className="min-h-screen app-surface relative flex flex-col md:flex-row"
      style={
        settings.backgroundImage
          ? {
              backgroundImage: `linear-gradient(rgba(7, 11, 20, 0.72), rgba(7, 11, 20, 0.84)), url(${settings.backgroundImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundAttachment: 'fixed',
            }
          : undefined
      }
    >
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col justify-between p-4 border-e border-white/10 glass-card rounded-none sticky top-0 h-screen z-20">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-accent to-accentSoft flex items-center justify-center text-white shadow-lg">
              <Icon name="music" className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">{t.appName}</h1>
              <p className="text-[11px] text-muted">{t.tagline}</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${
                  activeTab === nav.id
                    ? 'bg-accent text-white shadow-lg shadow-accent/25'
                    : 'text-muted hover:bg-white/10'
                }`}
              >
                <Icon name={nav.icon} className="w-5 h-5" />
                <span>{nav.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center justify-between gap-2 px-2 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={() =>
              setSettings((s) => ({ ...s, language: s.language === 'en' ? 'ar' : 'en' }))
            }
            className="px-3 py-2 rounded-xl glass-card text-xs font-bold hover:bg-white/10 transition"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
          <ThemeToggle
            theme={theme}
            onToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 md:hidden glass-card rounded-none sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-accent to-accentSoft flex items-center justify-center text-white">
              <Icon name="music" className="w-4 h-4" />
            </div>
            <span className="font-bold text-base">{t.appName}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSettings((s) => ({ ...s, language: s.language === 'en' ? 'ar' : 'en' }))
              }
              className="px-2.5 py-2 rounded-xl glass-card text-xs font-bold"
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Player
            isActiveTab={activeTab === 'player'}
            item={currentItem}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            duration={duration}
            setDuration={setDuration}
            volume={volume}
            setVolume={setVolume}
            isMuted={isMuted}
            setIsMuted={setIsMuted}
            playbackRate={playbackRate}
            setPlaybackRate={setPlaybackRate}
            shuffle={shuffle}
            setShuffle={setShuffle}
            repeatMode={repeatMode}
            cycleRepeat={() =>
              setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
            }
            onNext={handleNext}
            onPrev={handlePrev}
            onTrackEnded={handleTrackEnded}
            onMediaError={(failedItem) => {
              setIsPlaying(false);
              showToast(
                failedItem?.isLocalBlob ? t.library.localExpired : t.toasts.playbackError,
                'error'
              );
            }}
            onTimeProgress={handleTimeProgress}
            savedPosition={currentItem ? positions[currentItem.id] || 0 : 0}
            settings={settings}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            sleepRemaining={sleepRemaining}
            onSetSleepTimer={(mins) => {
              setSleepRemaining(mins * 60);
              showToast(mins > 0 ? `${t.toasts.sleepSet}: ${mins}m` : t.toasts.sleepOff, 'info');
            }}
            lyrics={currentItem ? lyricsMap[currentItem.id] || '' : ''}
            onSaveLyrics={(id, text) => {
              setLyricsMap((prev) => ({ ...prev, [id]: text }));
              showToast(t.toasts.lyricsSaved, 'success');
            }}
            audioEngine={audioEngine}
            floatingVideoOpen={floatingVideoOpen}
            onCloseFloatingVideo={() => setFloatingVideoOpen(false)}
            onExpandPlayer={() => setActiveTab('player')}
            onOpenLibrary={() => setActiveTab('library')}
            onShare={handleShare}
            onShareAtTime={handleShareAtTime}
            onConvertVideo={(vid) => setConverterTarget({ open: true, item: vid })}
            showToast={showToast}
            t={t}
          />

          {activeTab === 'library' && (
            <Library
              items={mediaItems}
              playlists={playlists}
              currentItemId={currentItem?.id || null}
              isPlaying={isPlaying}
              onPlayItem={(item) => {
                setQueueIds([]);
                playById(item.id, true);
              }}
              onAddUrlItem={handleAddUrlItem}
              onUploadFiles={handleUploadFiles}
              onDeleteItem={handleDeleteItem}
              onAddToPlaylist={(plId, itemId) => {
                setPlaylists((prev) =>
                  prev.map((pl) =>
                    pl.id === plId ? { ...pl, itemIds: [...pl.itemIds, itemId] } : pl
                  )
                );
                showToast(t.toasts.addedToPlaylist, 'success');
              }}
              onConvertVideo={(vid) => setConverterTarget({ open: true, item: vid })}
              t={t}
            />
          )}

          {activeTab === 'playlists' && (
            <Playlists
              playlists={playlists}
              mediaItems={mediaItems}
              onCreatePlaylist={handleCreatePlaylist}
              onRenamePlaylist={(id, name) => {
                setPlaylists((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
                showToast(t.toasts.playlistRenamed, 'success');
              }}
              onDeletePlaylist={handleDeletePlaylist}
              onRemoveFromPlaylist={(plId, idx) => {
                setPlaylists((prev) =>
                  prev.map((pl) =>
                    pl.id === plId
                      ? { ...pl, itemIds: pl.itemIds.filter((_, i) => i !== idx) }
                      : pl
                  )
                );
                showToast(t.toasts.removedFromPlaylist, 'info');
              }}
              onReorderPlaylist={(plId, fromIdx, toIdx) => {
                setPlaylists((prev) =>
                  prev.map((pl) => {
                    if (pl.id !== plId) return pl;
                    const next = [...pl.itemIds];
                    const [moved] = next.splice(fromIdx, 1);
                    next.splice(toIdx, 0, moved);
                    return { ...pl, itemIds: next };
                  })
                );
              }}
              onPlayItem={(item, plIds) => {
                setQueueIds(plIds);
                playById(item.id, true);
              }}
              onPlayPlaylist={(pl) => {
                if (!pl.itemIds.length) return;
                setQueueIds(pl.itemIds);
                playById(pl.itemIds[0], true);
              }}
              t={t}
            />
          )}

          {activeTab === 'youtube' && (
            <YouTubeImport
              apiKey={ytApiKey}
              onSaveApiKey={setYtApiKey}
              onAddYouTubeItems={(newItems) => {
                setMediaItems((prev) => [...newItems, ...prev]);
                showToast(`${t.toasts.ytAdded} (${newItems.length})`, 'success');
              }}
              showToast={showToast}
              t={t}
            />
          )}

          {activeTab === 'stats' && (
            <Stats
              stats={stats}
              mediaItems={mediaItems}
              onResetStats={() => {
                setConfirmState({
                  open: true,
                  title: t.stats.resetStats,
                  message: t.stats.resetConfirm,
                  onConfirm: () => {
                    setStats({ byItem: {}, byDate: {} });
                    setConfirmState({ open: false });
                  },
                });
              }}
              t={t}
            />
          )}

          {activeTab === 'settings' && (
            <Settings
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              settings={settings}
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
              onOpenConverter={() => setConverterTarget({ open: true, item: null })}
              onResetLibrary={() => {
                setConfirmState({
                  open: true,
                  title: t.settings.resetData,
                  message: t.settings.resetDataConfirm,
                  onConfirm: () => {
                    setMediaItems(SAMPLE_MEDIA);
                    setConfirmState({ open: false });
                    showToast(t.toasts.addedMedia, 'success');
                  },
                });
              }}
              t={t}
            />
          )}
        </main>
      </div>

      {activeTab !== 'player' && currentItem && (
        <MiniPlayer
          item={currentItem}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onNext={handleNext}
          onPrev={handlePrev}
          onOpenPlayer={() => setActiveTab('player')}
        />
      )}

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-card rounded-none border-t border-white/10 px-1 py-1.5 flex justify-around items-center">
        {navItems.map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => setActiveTab(nav.id)}
            className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-semibold transition ${
              activeTab === nav.id ? 'text-accent' : 'text-muted'
            }`}
          >
            <Icon name={nav.icon} className="w-5 h-5" />
            <span>{nav.label}</span>
          </button>
        ))}
      </nav>

      <ConverterModal
        open={converterTarget.open}
        initialItem={converterTarget.item}
        onClose={() => setConverterTarget({ open: false, item: null })}
        showToast={showToast}
        t={t}
      />

      <ConfirmModal
        open={Boolean(confirmState.open)}
        title={confirmState.title || ''}
        message={confirmState.message || ''}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onConfirm={confirmState.onConfirm || (() => {})}
        onCancel={() => setConfirmState({ open: false })}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((item) => item.id !== id))}
      />
    </div>
  );
}
