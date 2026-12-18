import React, { useState } from 'react';
import { Icon } from './Icons';
import { formatTime, getPlaceholderThumb } from '../utils/format';
import { MediaItem, Playlist } from '../data/sampleMedia';

interface PlaylistsProps {
  playlists: Playlist[];
  mediaItems: MediaItem[];
  onCreatePlaylist: (name: string) => string;
  onRenamePlaylist: (id: string, name: string) => void;
  onDeletePlaylist: (pl: Playlist) => void;
  onRemoveFromPlaylist: (plId: string, idx: number) => void;
  onReorderPlaylist: (plId: string, fromIdx: number, toIdx: number) => void;
  onPlayItem: (item: MediaItem, plIds: string[]) => void;
  onPlayPlaylist: (pl: Playlist) => void;
  t: any;
}

export const Playlists: React.FC<PlaylistsProps> = ({
  playlists,
  mediaItems,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
  onReorderPlaylist,
  onPlayItem,
  onPlayPlaylist,
  t,
}) => {
  const [newName, setNewName] = useState('');
  const [selectedId, setSelectedId] = useState(playlists[0]?.id || null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const activePlaylist = playlists.find((p) => p.id === selectedId) || playlists[0] || null;
  const mediaMap = new Map(mediaItems.map((m) => [m.id, m]));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const createdId = onCreatePlaylist(newName.trim());
    setNewName('');
    if (createdId) setSelectedId(createdId);
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIndex === null || dragIndex === targetIdx || !activePlaylist) return;
    onReorderPlaylist(activePlaylist.id, dragIndex, targetIdx);
    setDragIndex(null);
  };

  return (
    <div className="space-y-6 pb-28 md:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.playlists.title}</h1>
        <form onSubmit={handleCreate} className="flex gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t.playlists.createPlaceholder}
            className="flex-1 sm:w-60 rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-sm focus:outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 transition"
          >
            {t.playlists.create}
          </button>
        </form>
      </div>

      {playlists.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-muted text-sm">
          {t.playlists.empty}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2">
            {playlists.map((pl) => {
              const isSelected = activePlaylist?.id === pl.id;
              return (
                <div
                  key={pl.id}
                  onClick={() => setSelectedId(pl.id)}
                  className={`glass-card rounded-2xl p-3.5 cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected ? 'ring-2 ring-accent bg-accent/10' : 'glass-card-hover'
                  }`}
                >
                  {editingId === pl.id ? (
                    <form
                      className="flex-1 flex gap-2"
                      onClick={(e) => e.stopPropagation()}
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameDraft.trim()) {
                          onRenamePlaylist(pl.id, renameDraft.trim());
                        }
                        setEditingId(null);
                      }}
                    >
                      <input
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="flex-1 rounded-lg bg-black/25 border border-white/20 px-2.5 py-1 text-sm"
                      />
                      <button type="submit" className="text-xs font-semibold text-accent">
                        {t.common.save}
                      </button>
                    </form>
                  ) : (
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{pl.name}</p>
                      <p className="text-xs text-muted">{pl.itemIds.length} items</p>
                    </div>
                  )}

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(pl.id);
                        setRenameDraft(pl.name);
                      }}
                      className="px-2 py-1 rounded-lg text-xs hover:bg-white/10"
                    >
                      {t.playlists.rename}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                      title={t.playlists.delete}
                    >
                      <Icon name="trash" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {activePlaylist && (
            <div className="lg:col-span-8 glass-card rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-lg font-bold">{activePlaylist.name}</h2>
                  <p className="text-xs text-muted">{t.playlists.dragHint}</p>
                </div>
                {activePlaylist.itemIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onPlayPlaylist(activePlaylist)}
                    className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
                  >
                    <Icon name="play" className="w-4 h-4" />
                    <span>{t.playlists.playAll}</span>
                  </button>
                )}
              </div>

              {activePlaylist.itemIds.length === 0 ? (
                <p className="text-sm text-muted py-8 text-center">{t.playlists.emptyTracks}</p>
              ) : (
                <div className="space-y-2">
                  {activePlaylist.itemIds.map((id, idx) => {
                    const item = mediaMap.get(id);
                    if (!item) return null;
                    const thumb = item.thumbnail || getPlaceholderThumb(item.title, item.type);
                    return (
                      <div
                        key={`${id}-${idx}`}
                        draggable
                        onDragStart={() => setDragIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(idx)}
                        className="rounded-2xl bg-black/15 hover:bg-white/10 p-2.5 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing transition"
                      >
                        <div
                          onClick={() => onPlayItem(item, activePlaylist.itemIds)}
                          className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="text-xs font-mono text-muted w-5 text-center">{idx + 1}</span>
                          <img src={thumb} alt={item.title} className="w-11 h-11 rounded-xl object-cover" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{item.title}</p>
                            <p className="text-xs text-muted truncate">
                              {item.artist || t.common.unknownArtist} • {formatTime(item.duration)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderPlaylist(activePlaylist.id, idx, idx - 1)}
                            className="px-2 py-1 rounded-lg text-xs border border-white/10 disabled:opacity-30 hover:bg-white/10"
                            aria-label="Move up"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={idx === activePlaylist.itemIds.length - 1}
                            onClick={() => onReorderPlaylist(activePlaylist.id, idx, idx + 1)}
                            className="px-2 py-1 rounded-lg text-xs border border-white/10 disabled:opacity-30 hover:bg-white/10"
                            aria-label="Move down"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFromPlaylist(activePlaylist.id, idx)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-rose-400"
                            title={t.common.delete}
                          >
                            <Icon name="close" className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
