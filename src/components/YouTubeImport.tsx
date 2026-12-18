import React, { useState } from 'react';
import { Icon } from './Icons';
import { parseYouTubeUrl } from '../utils/format';
import { MediaItem } from '../data/sampleMedia';

interface YouTubeImportProps {
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onAddYouTubeItems: (items: MediaItem[]) => void;
  showToast: (msg: string, type?: 'info' | 'error' | 'warning' | 'success') => void;
  t: any;
}

export const YouTubeImport: React.FC<YouTubeImportProps> = ({
  apiKey,
  onSaveApiKey,
  onAddYouTubeItems,
  showToast,
  t,
}) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [needsKeyMessage, setNeedsKeyMessage] = useState(false);
  const [parsedIds, setParsedIds] = useState<{ videoId: string | null; listId: string | null }>({
    videoId: null,
    listId: null,
  });

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    const ids = parseYouTubeUrl(url);
    setParsedIds(ids);
    setVideos([]);
    setNeedsKeyMessage(false);

    if (!ids.listId && !ids.videoId) {
      showToast(t.toasts.ytError, 'error');
      return;
    }

    setLoading(true);
    try {
      if (!ids.listId && ids.videoId) {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(
            `https://www.youtube.com/watch?v=${ids.videoId}`
          )}&format=json`
        );
        const data = res.ok ? await res.json() : null;
        setVideos([
          {
            id: `yt-${ids.videoId}-${Date.now()}`,
            title: data?.title || `YouTube Video (${ids.videoId})`,
            artist: data?.author_name || 'YouTube',
            album: 'YouTube',
            type: 'youtube',
            url: `https://www.youtube.com/watch?v=${ids.videoId}`,
            youtubeVideoId: ids.videoId,
            thumbnail: `https://i.ytimg.com/vi/${ids.videoId}/hqdefault.jpg`,
            duration: 0,
            addedAt: new Date().toISOString(),
          },
        ]);
        setLoading(false);
        return;
      }

      if (ids.listId) {
        if (!apiKey.trim()) {
          setNeedsKeyMessage(true);
          setLoading(false);
          return;
        }
        const endpoint = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=25&playlistId=${encodeURIComponent(
          ids.listId
        )}&key=${encodeURIComponent(apiKey.trim())}`;
        const res = await fetch(endpoint);
        if (!res.ok) {
          setNeedsKeyMessage(true);
          setLoading(false);
          return;
        }
        const data = await res.json();
        const mapped = (data.items || [])
          .filter((entry: any) => entry.snippet?.resourceId?.videoId)
          .map((entry: any) => {
            const vid = entry.snippet.resourceId.videoId;
            return {
              id: `yt-${vid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: entry.snippet.title,
              artist: entry.snippet.videoOwnerChannelTitle || entry.snippet.channelTitle || 'YouTube',
              album: 'YouTube Playlist',
              type: 'youtube',
              url: `https://www.youtube.com/watch?v=${vid}`,
              youtubeVideoId: vid,
              thumbnail:
                entry.snippet.thumbnails?.medium?.url ||
                `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
              duration: 0,
              addedAt: new Date().toISOString(),
            };
          });
        setVideos(mapped);
      }
    } catch {
      setNeedsKeyMessage(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDirectPlaylist = () => {
    if (!parsedIds.listId) return;
    onAddYouTubeItems([
      {
        id: `yt-list-${parsedIds.listId}-${Date.now()}`,
        title: `YouTube Playlist (${parsedIds.listId.slice(0, 10)}...)`,
        artist: 'YouTube IFrame Playlist',
        album: 'YouTube',
        type: 'youtube',
        url: url.trim(),
        youtubeListId: parsedIds.listId,
        youtubeVideoId: parsedIds.videoId || undefined,
        thumbnail: parsedIds.videoId
          ? `https://i.ytimg.com/vi/${parsedIds.videoId}/hqdefault.jpg`
          : '',
        duration: 0,
        addedAt: new Date().toISOString(),
      },
    ]);
  };

  return (
    <div className="space-y-6 pb-28 md:pb-24">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2.5">
          <Icon name="youtube" className="w-7 h-7 text-rose-500" />
          <span>{t.yt.title}</span>
        </h1>
        <p className="text-sm text-muted mt-1">{t.yt.subtitle}</p>
      </div>

      <form onSubmit={handleFetch} className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t.yt.urlPlaceholder}
            className="flex-1 rounded-xl bg-black/20 border border-white/15 px-4 py-2.5 text-sm focus:outline-none focus:border-accent"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition"
          >
            {loading ? '...' : t.yt.loadBtn}
          </button>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-white/10">
          <label className="text-xs font-medium text-muted block">{t.yt.apiKeyLabel}</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => onSaveApiKey(e.target.value)}
            placeholder={t.yt.apiKeyPlaceholder}
            className="w-full rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-xs focus:outline-none focus:border-accent"
          />
        </div>

        {needsKeyMessage && parsedIds.listId && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-3">
            <p className="text-xs sm:text-sm text-amber-200">{t.yt.noKeyInfo}</p>
            <button
              type="button"
              onClick={handleDirectPlaylist}
              className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold transition"
            >
              {t.yt.directPlaylistBtn}
            </button>
          </div>
        )}
      </form>

      {videos.length > 0 && (
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-bold">
              {t.yt.results} ({videos.length})
            </h3>
            <button
              type="button"
              onClick={() => onAddYouTubeItems(videos)}
              className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90 transition"
            >
              {t.yt.addAll}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {videos.map((v) => (
              <div
                key={v.id}
                className="rounded-2xl bg-black/20 border border-white/10 p-3 flex items-center gap-3"
              >
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  className="w-20 h-14 rounded-xl object-cover shrink-0 bg-black"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{v.title}</p>
                  <p className="text-xs text-muted truncate">{v.artist}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddYouTubeItems([v])}
                  className="px-3 py-1.5 rounded-xl bg-accent/20 text-accent text-xs font-semibold hover:bg-accent hover:text-white transition"
                >
                  {t.yt.addOne}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
