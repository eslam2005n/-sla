import React, { useMemo, useState } from 'react';
import { Icon } from './Icons';
import { formatTime, getPlaceholderThumb } from '../utils/format';
import { MediaItem, Playlist } from '../data/sampleMedia';

interface LibraryProps {
  items: MediaItem[];
  playlists: Playlist[];
  currentItemId: string | null;
  isPlaying: boolean;
  onPlayItem: (item: MediaItem) => void;
  onAddUrlItem: (data: { url: string; title: string; artist: string; album: string }) => boolean;
  onUploadFiles: (files: FileList) => void;
  onDeleteItem: (item: MediaItem) => void;
  onAddToPlaylist: (plId: string, itemId: string) => void;
  onConvertVideo: (item: MediaItem) => void;
  t: any;
}

export const Library: React.FC<LibraryProps> = ({
  items,
  playlists,
  currentItemId,
  isPlaying,
  onPlayItem,
  onAddUrlItem,
  onUploadFiles,
  onDeleteItem,
  onAddToPlaylist,
  onConvertVideo,
  t,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [groupBy, setGroupBy] = useState('none');
  const [showAddForm, setShowAddForm] = useState(false);

  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [artistInput, setArtistInput] = useState('');
  const [albumInput, setAlbumInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.artist?.toLowerCase().includes(q) ||
        item.album?.toLowerCase().includes(q)
      );
    });
  }, [items, search, typeFilter]);

  const grouped = useMemo(() => {
    if (groupBy === 'none') return { '': filtered };
    return filtered.reduce((acc: Record<string, MediaItem[]>, item) => {
      const key =
        groupBy === 'artist'
          ? item.artist || t.common.unknownArtist
          : groupBy === 'album'
          ? item.album || t.common.unknownAlbum
          : item.type.toUpperCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [filtered, groupBy, t]);

  const handleSubmitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const ok = onAddUrlItem({
      url: urlInput.trim(),
      title: titleInput.trim(),
      artist: artistInput.trim(),
      album: albumInput.trim(),
    });
    if (ok) {
      setUrlInput('');
      setTitleInput('');
      setArtistInput('');
      setAlbumInput('');
      setShowAddForm(false);
    }
  };

  return (
    <div className="space-y-6 pb-28 md:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.library.title}</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-white/15 hover:bg-white/10 inline-flex items-center gap-2 transition"
          >
            <Icon name="plus" className="w-4 h-4" />
            <span>{t.library.addUrl}</span>
          </button>

          <label className="cursor-pointer px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-accent text-white hover:opacity-90 inline-flex items-center gap-2 shadow-lg shadow-accent/25 transition">
            <Icon name="upload" className="w-4 h-4" />
            <span>{t.library.uploadFiles}</span>
            <input
              type="file"
              multiple
              accept="audio/*,video/*,.mp3,.wav,.flac,.mp4,.webm"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) onUploadFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleSubmitUrl} className="glass-card rounded-2xl p-4 grid sm:grid-cols-2 gap-3">
          <input
            type="url"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t.library.urlPlaceholder}
            className="sm:col-span-2 rounded-xl bg-black/20 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-accent"
          />
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder={t.library.titlePlaceholder}
            className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-sm focus:outline-none focus:border-accent"
          />
          <input
            type="text"
            value={artistInput}
            onChange={(e) => setArtistInput(e.target.value)}
            placeholder={t.library.artistPlaceholder}
            className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-sm focus:outline-none focus:border-accent"
          />
          <input
            type="text"
            value={albumInput}
            onChange={(e) => setAlbumInput(e.target.value)}
            placeholder={t.library.albumPlaceholder}
            className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-sm focus:outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-white/15"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-accent text-white"
            >
              {t.library.addBtn}
            </button>
          </div>
        </form>
      )}

      <div className="glass-card rounded-2xl p-3 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Icon name="search" className="w-4 h-4 text-muted absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.library.searchPlaceholder}
            className="w-full rounded-xl bg-black/20 border border-white/10 ps-10 pe-3 py-2 text-sm focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {['all', 'audio', 'video', 'youtube'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                typeFilter === type ? 'bg-accent text-white' : 'hover:bg-white/10 text-muted'
              }`}
            >
              {t.library[type]}
            </button>
          ))}

          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
            className="rounded-xl bg-black/20 border border-white/15 px-3 py-1.5 text-xs font-medium focus:outline-none"
            aria-label={t.library.groupBy}
          >
            <option value="none" className="bg-slate-900 text-white">
              {t.library.groupBy}: {t.library.none}
            </option>
            <option value="artist" className="bg-slate-900 text-white">
              {t.library.groupBy}: {t.library.artist}
            </option>
            <option value="album" className="bg-slate-900 text-white">
              {t.library.groupBy}: {t.library.album}
            </option>
            <option value="type" className="bg-slate-900 text-white">
              {t.library.groupBy}: {t.library.type}
            </option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-muted text-sm">
          {t.library.empty}
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([groupName, groupItems]) => (
            <div key={groupName || 'all'} className="space-y-3">
              {groupName && (
                <h3 className="text-sm font-bold uppercase tracking-wider text-accent px-1">
                  {groupName} ({groupItems.length})
                </h3>
              )}
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {groupItems.map((item) => {
                  const active = item.id === currentItemId;
                  const thumb = item.thumbnail || getPlaceholderThumb(item.title, item.type);
                  return (
                    <div
                      key={item.id}
                      onClick={() => onPlayItem(item)}
                      className={`glass-card glass-card-hover rounded-2xl p-3 flex items-center gap-3.5 cursor-pointer group ${
                        active ? 'ring-2 ring-accent bg-accent/10' : ''
                      }`}
                    >
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-black/30">
                        <img src={thumb} alt={item.title} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                          <Icon
                            name={active && isPlaying ? 'pause' : 'play'}
                            className="w-6 h-6 text-white"
                          />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/10 text-accent shrink-0">
                            {item.type}
                          </span>
                          <p className="text-sm font-semibold truncate">{item.title}</p>
                        </div>
                        <p className="text-xs text-muted truncate mt-0.5">
                          {item.artist || t.common.unknownArtist}
                        </p>
                        <p className="text-[11px] text-muted font-mono mt-1">
                          {item.duration ? formatTime(item.duration) : '--:--'}
                        </p>
                      </div>

                      <div
                        className="flex flex-col items-end gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1">
                          {item.type === 'video' && (
                            <button
                              type="button"
                              onClick={() => onConvertVideo(item)}
                              title={t.player.extractAudio}
                              className="p-1.5 rounded-lg hover:bg-white/10 text-muted hover:text-accent transition"
                            >
                              <Icon name="download" className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item)}
                            title={t.common.delete}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-muted hover:text-rose-400 transition"
                          >
                            <Icon name="trash" className="w-4 h-4" />
                          </button>
                        </div>

                        {playlists.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) onAddToPlaylist(e.target.value, item.id);
                            }}
                            className="max-w-[100px] rounded-lg bg-black/25 border border-white/10 px-1.5 py-1 text-[10px] focus:outline-none"
                            aria-label={t.library.addToPlaylist}
                          >
                            <option value="" className="bg-slate-900 text-white">
                              + {t.nav.playlists}
                            </option>
                            {playlists.map((pl) => (
                              <option key={pl.id} value={pl.id} className="bg-slate-900 text-white">
                                {pl.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
