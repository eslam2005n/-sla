// Seeded sample items (2 audio, 2 video) using public sample URLs
export interface MediaItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  type: 'audio' | 'video' | 'youtube';
  url: string;
  duration: number;
  thumbnail?: string;
  addedAt: string;
  isSample?: boolean;
  isLocalBlob?: boolean;
  youtubeVideoId?: string;
  youtubeListId?: string;
}

export interface Playlist {
  id: string;
  name: string;
  itemIds: string[];
  createdAt: string;
}

export interface AppSettings {
  themePreset: string;
  backgroundImage: string;
  gapless: boolean;
  crossfade: boolean;
  sleepTimerMinutes: number;
  eqPreset: string;
  eqBands: number[];
  bassBoost: number;
  reverb: number;
  language: string;
}

export const SAMPLE_MEDIA: MediaItem[] = [
  {
    id: 'sample-audio-1',
    title: 'Midnight Horizon (Synthwave)',
    artist: 'SoundHelix',
    album: 'Electronic Sessions',
    type: 'audio',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    duration: 372,
    thumbnail: '',
    addedAt: '2026-01-01T10:00:00.000Z',
    isSample: true,
  },
  {
    id: 'sample-audio-2',
    title: 'Neon Pulse Drive',
    artist: 'SoundHelix',
    album: 'Algorithmic Beats',
    type: 'audio',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    duration: 425,
    thumbnail: '',
    addedAt: '2026-01-01T10:05:00.000Z',
    isSample: true,
  },
  {
    id: 'sample-video-1',
    title: 'Big Buck Bunny (HD Sample)',
    artist: 'Blender Foundation',
    album: 'Open Movies',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    duration: 596,
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
    addedAt: '2026-01-01T10:10:00.000Z',
    isSample: true,
  },
  {
    id: 'sample-video-2',
    title: 'For Bigger Blazes',
    artist: 'Google Demo',
    album: 'Cinema Clips',
    type: 'video',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    duration: 15,
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
    addedAt: '2026-01-01T10:15:00.000Z',
    isSample: true,
  },
];

export const DEFAULT_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-favorites',
    name: 'Chill Mix',
    itemIds: ['sample-audio-1', 'sample-video-1'],
    createdAt: '2026-01-01T10:00:00.000Z',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themePreset: 'midnight',
  backgroundImage: '',
  gapless: true,
  crossfade: false,
  sleepTimerMinutes: 0,
  eqPreset: 'flat',
  eqBands: [0, 0, 0, 0, 0],
  bassBoost: 0,
  reverb: 0,
  language: 'en',
};
