import React, { useState, useEffect } from 'react';
import { audioBufferToWavBlob } from '../utils/format';
import { Icon } from './Icons';
import { MediaItem } from '../data/sampleMedia';

interface ConverterModalProps {
  open: boolean;
  initialItem: MediaItem | null;
  onClose: () => void;
  showToast: (msg: string, type?: 'info' | 'error' | 'warning' | 'success') => void;
  t: any;
}

export const ConverterModal: React.FC<ConverterModalProps> = ({
  open,
  initialItem,
  onClose,
  showToast,
  t,
}) => {
  const [busy, setBusy] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [fileName, setFileName] = useState('extracted-audio.wav');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setDownloadUrl('');
    setErrorMsg('');
    if (open && initialItem) {
      extractFromArrayBufferFetch(initialItem.url, initialItem.title);
    }
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [open, initialItem?.id]);

  const decodeAndBuildWav = async (arrayBuffer: ArrayBuffer, title: string) => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) throw new Error('AudioContext unsupported');
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const wavBlob = audioBufferToWavBlob(audioBuffer);
    const url = URL.createObjectURL(wavBlob);
    setDownloadUrl(url);
    const safeTitle = (title || 'extracted-audio').replace(/[^a-z0-9-_]+/gi, '_');
    setFileName(`${safeTitle}.wav`);
    showToast(t.toasts.converterSuccess, 'success');
    ctx.close().catch(() => {});
  };

  const extractFromArrayBufferFetch = async (url: string, title: string) => {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Fetch failed');
      const buf = await res.arrayBuffer();
      await decodeAndBuildWav(buf, title);
    } catch {
      setErrorMsg(t.toasts.converterError);
    } finally {
      setBusy(false);
    }
  };

  const handleLocalVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    setDownloadUrl('');
    try {
      const buf = await file.arrayBuffer();
      await decodeAndBuildWav(buf, file.name.replace(/\.[^.]+$/, ''));
    } catch {
      setErrorMsg(t.toasts.converterError);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="glass-card rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">{t.library.converterTitle}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <Icon name="close" className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-muted">{t.library.converterDesc}</p>

        <label className="cursor-pointer w-full py-3 px-4 rounded-2xl border border-dashed border-white/25 hover:border-accent flex items-center justify-center gap-2 text-sm font-semibold transition">
          <Icon name="upload" className="w-4 h-4 text-accent" />
          <span>{t.library.uploadFiles} (MP4 / WebM)</span>
          <input type="file" accept="video/*" className="hidden" onChange={handleLocalVideoFile} />
        </label>

        {busy && <p className="text-xs text-accent font-medium text-center">{t.library.converting}</p>}
        {errorMsg && (
          <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-xl p-3">
            {errorMsg}
          </p>
        )}

        {downloadUrl && (
          <a
            href={downloadUrl}
            download={fileName}
            className="w-full py-2.5 px-4 rounded-xl bg-accent text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition"
          >
            <Icon name="download" className="w-4 h-4" />
            <span>{t.library.downloadAudio}</span>
          </a>
        )}
      </div>
    </div>
  );
};
