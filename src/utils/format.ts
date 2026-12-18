// Format seconds to mm:ss or hh:mm:ss
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// Generate a deterministic pastel/neon SVG placeholder thumbnail when none exists
export function getPlaceholderThumb(title = 'Media', type = 'audio'): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = title.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 55) % 360;
  const letter = (title.trim()[0] || 'M').toUpperCase();
  const icon = type === 'video' ? '▶' : '♪';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="hsl(${hue1}, 75%, 52%)"/>
        <stop offset="100%" stop-color="hsl(${hue2}, 80%, 36%)"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" rx="28" fill="url(#g)"/>
    <circle cx="160" cy="160" r="88" fill="rgba(255,255,255,0.12)"/>
    <text x="160" y="176" text-anchor="middle" fill="white" font-family="system-ui,sans-serif" font-size="84" font-weight="700">${letter}</text>
    <text x="274" y="54" text-anchor="end" fill="rgba(255,255,255,0.75)" font-family="system-ui,sans-serif" font-size="28">${icon}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

// Parse .SRT subtitle text into [{ start, end, text }]
export function parseSrt(content: string): SubtitleCue[] {
  if (!content || typeof content !== 'string') return [];
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const blocks = normalized.split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];

  const timeToSeconds = (str: string): number | null => {
    const match = str.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    const s = Number(match[3]);
    const ms = Number(match[4].padEnd(3, '0'));
    return h * 3600 + m * 60 + s + ms / 1000;
  };

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    // Locate line with -->
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;

    const parts = lines[arrowIdx].split('-->');
    if (parts.length !== 2) continue;

    const start = timeToSeconds(parts[0]);
    const end = timeToSeconds(parts[1].split(' ')[0]);
    if (start === null || end === null || end <= start) continue;

    const rawText = lines.slice(arrowIdx + 1).join('\n');
    // Strip basic HTML tags safely
    const cleanText = rawText.replace(/<[^>]*>/g, '').trim();
    if (cleanText) {
      cues.push({ start, end, text: cleanText });
    }
  }
  return cues;
}

export interface LyricLine {
  time: number | null;
  text: string;
}

export interface ParsedLyrics {
  hasTimestamps: boolean;
  lines: LyricLine[];
}

// Parse LRC or plain lyrics into [{ time: number | null, text: string }]
export function parseLyrics(raw: string): ParsedLyrics {
  if (!raw || typeof raw !== 'string') return { hasTimestamps: false, lines: [] };
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const parsed: LyricLine[] = [];
  let hasTimestamps = false;

  const tagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const line of lines) {
    const matches = [...line.matchAll(tagRegex)];
    const text = line.replace(tagRegex, '').trim();
    if (matches.length > 0) {
      hasTimestamps = true;
      for (const m of matches) {
        const min = Number(m[1]);
        const sec = Number(m[2]);
        const ms = m[3] ? Number(m[3].padEnd(3, '0')) : 0;
        parsed.push({ time: min * 60 + sec + ms / 1000, text: text || '♪' });
      }
    } else if (line.trim()) {
      parsed.push({ time: null, text: line.trim() });
    }
  }

  if (hasTimestamps) {
    parsed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
  }
  return { hasTimestamps, lines: parsed };
}

// Parse YouTube video ID and playlist ID from URL
export function parseYouTubeUrl(url: string): { videoId: string | null; listId: string | null } {
  try {
    const u = new URL(url.trim());
    const listId = u.searchParams.get('list');
    let videoId = u.searchParams.get('v');
    if (!videoId && u.hostname.includes('youtu.be')) {
      videoId = u.pathname.replace('/', '').split('/')[0];
    }
    if (!videoId && u.pathname.includes('/shorts/')) {
      videoId = u.pathname.split('/shorts/')[1]?.split('/')[0];
    }
    return { videoId: videoId || null, listId: listId || null };
  } catch {
    return { videoId: null, listId: null };
  }
}

// Encode AudioBuffer to downloadable 16-bit PCM WAV Blob
export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(buffer.numberOfChannels, 2);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, length - 8, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, buffer.length * numChannels * 2, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: 'audio/wav' });
}

// Get local YYYY-MM-DD key
export function getDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Parse #t=75 or ?t=75 from URL hash/search
export function parseTimeParamFromLocation(): { time: number | null; itemId: string | null } {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  const combined = `${search}&${hash.replace(/^#/, '')}`;
  const match = combined.match(/(?:^|[?&#])t=(\d+(?:\.\d+)?)/i);
  const itemMatch = combined.match(/(?:^|[?&#])item=([^&#]+)/i);
  return {
    time: match ? parseFloat(match[1]) : null,
    itemId: itemMatch ? decodeURIComponent(itemMatch[1]) : null,
  };
}
