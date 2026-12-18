import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseLyrics, formatTime } from '../utils/format';
import { Icon } from './Icons';

interface LyricsViewProps {
  rawLyrics: string;
  currentTime: number;
  onSaveLyrics: (text: string) => void;
  onSeek: (time: number) => void;
  t: any;
}

export const LyricsView: React.FC<LyricsViewProps> = ({
  rawLyrics,
  currentTime,
  onSaveLyrics,
  onSeek,
  t,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rawLyrics || '');
  const activeLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(rawLyrics || '');
    setEditing(false);
  }, [rawLyrics]);

  const parsed = useMemo(() => parseLyrics(rawLyrics), [rawLyrics]);

  const activeIndex = useMemo(() => {
    if (!parsed.hasTimestamps) return -1;
    let idx = -1;
    for (let i = 0; i < parsed.lines.length; i++) {
      if (parsed.lines[i].time !== null && parsed.lines[i].time! <= currentTime) {
        idx = i;
      }
    }
    return idx;
  }, [parsed, currentTime]);

  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setDraft(content);
      onSaveLyrics(content);
      setEditing(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-sm font-semibold">{t.lyrics.title}</h4>
        <div className="flex items-center gap-2">
          <label className="cursor-pointer px-2.5 py-1 rounded-lg text-xs font-medium border border-white/15 hover:bg-white/10 inline-flex items-center gap-1.5 transition">
            <Icon name="upload" className="w-3.5 h-3.5" />
            <span>{t.lyrics.uploadLrc}</span>
            <input type="file" accept=".lrc,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-accent/20 text-accent hover:bg-accent/30 transition"
          >
            {editing ? t.common.close : t.lyrics.edit}
          </button>
        </div>
      </div>

      {editing ? (
        <div className="space-y-2">
          <textarea
            dir="auto"
            rows={6}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t.lyrics.pastePlaceholder}
            className="w-full rounded-xl bg-black/20 border border-white/15 p-3 text-xs sm:text-sm focus:outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft('');
                onSaveLyrics('');
                setEditing(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-white/15 hover:bg-rose-500/20"
            >
              {t.lyrics.clear}
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveLyrics(draft);
                setEditing(false);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-accent text-white"
            >
              {t.lyrics.save}
            </button>
          </div>
        </div>
      ) : parsed.lines.length === 0 ? (
        <p className="text-xs text-muted py-4 text-center">{t.lyrics.empty}</p>
      ) : (
        <div dir="auto" className="max-h-56 overflow-y-auto space-y-1.5 pe-1">
          {parsed.lines.map((line, i) => {
            const isActive = i === activeIndex;
            return (
              <div
                key={`${i}-${line.time}`}
                ref={isActive ? activeLineRef : null}
                onClick={() => {
                  if (line.time !== null) onSeek(line.time);
                }}
                className={`px-3 py-1.5 rounded-lg text-sm transition ${
                  line.time !== null ? 'cursor-pointer hover:bg-white/5' : ''
                } ${
                  isActive
                    ? 'bg-accent/20 text-accent font-semibold scale-[1.01]'
                    : 'text-muted'
                }`}
              >
                {line.time !== null && (
                  <span className="text-[11px] font-mono opacity-60 me-2">
                    [{formatTime(line.time)}]
                  </span>
                )}
                <span>{line.text}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
