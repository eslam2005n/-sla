import React from 'react';
import { ThemeToggle } from './ThemeToggle';
import { Icon } from './Icons';
import { AppSettings } from '../data/sampleMedia';

const PRESETS = [
  { id: 'midnight', label: 'Midnight Neon', colors: 'from-indigo-500 to-purple-500' },
  { id: 'emerald', label: 'Emerald Pulse', colors: 'from-emerald-500 to-cyan-500' },
  { id: 'sunset', label: 'Sunset Ember', colors: 'from-rose-500 to-orange-500' },
  { id: 'ocean', label: 'Oceanic Glass', colors: 'from-sky-500 to-blue-600' },
];

interface SettingsProps {
  theme: string;
  onToggleTheme: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenConverter: () => void;
  onResetLibrary: () => void;
  t: any;
}

export const Settings: React.FC<SettingsProps> = ({
  theme,
  onToggleTheme,
  settings,
  onUpdateSettings,
  onOpenConverter,
  onResetLibrary,
  t,
}) => {
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateSettings({ backgroundImage: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-28 md:pb-24 max-w-3xl">
      <h1 className="text-2xl font-bold">{t.settings.title}</h1>

      <div className="glass-card rounded-3xl p-5 space-y-5">
        <h2 className="text-base font-bold">{t.settings.appearance}</h2>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">{t.settings.darkMode}</span>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
          <span className="text-sm font-medium">{t.settings.language}</span>
          <div className="flex rounded-xl bg-black/20 p-1 border border-white/10">
            {[
              { code: 'en', label: 'EN' },
              { code: 'ar', label: 'عربي' },
            ].map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onUpdateSettings({ language: lang.code })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  settings.language === lang.code ? 'bg-accent text-white' : 'text-muted'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-white/10 pt-4">
          <p className="text-sm font-medium">{t.settings.presetThemes}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdateSettings({ themePreset: p.id })}
                className={`rounded-2xl p-3 border text-start transition ${
                  settings.themePreset === p.id
                    ? 'border-accent ring-2 ring-accent/40 bg-accent/10'
                    : 'border-white/15 hover:bg-white/5'
                }`}
              >
                <div className={`h-6 w-full rounded-lg bg-gradient-to-r ${p.colors} mb-2`} />
                <p className="text-xs font-semibold">{p.label}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 border-t border-white/10 pt-4">
          <p className="text-sm font-medium">{t.settings.customBg}</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={settings.backgroundImage?.startsWith('data:') ? '' : settings.backgroundImage || ''}
              onChange={(e) => onUpdateSettings({ backgroundImage: e.target.value })}
              placeholder={t.settings.bgPlaceholder}
              className="flex-1 rounded-xl bg-black/20 border border-white/15 px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-accent"
            />
            <label className="cursor-pointer px-3.5 py-2 rounded-xl text-xs font-semibold bg-accent/20 text-accent hover:bg-accent hover:text-white inline-flex items-center justify-center gap-1.5 transition">
              <Icon name="upload" className="w-4 h-4" />
              <span>{t.settings.uploadBg}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
            </label>
            {settings.backgroundImage && (
              <button
                type="button"
                onClick={() => onUpdateSettings({ backgroundImage: '' })}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-white/15 hover:bg-rose-500/20"
              >
                {t.settings.clearBg}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-5 space-y-4">
        <h2 className="text-base font-bold">{t.settings.playback}</h2>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium">{t.settings.gapless}</p>
            <p className="text-xs text-muted">{t.settings.gaplessDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(settings.gapless)}
            onChange={(e) => onUpdateSettings({ gapless: e.target.checked })}
            className="w-5 h-5 accent-indigo-500"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-white/10 pt-4">
          <div>
            <p className="text-sm font-medium">{t.settings.crossfade}</p>
            <p className="text-xs text-muted">{t.settings.crossfadeDesc}</p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(settings.crossfade)}
            onChange={(e) => onUpdateSettings({ crossfade: e.target.checked })}
            className="w-5 h-5 accent-indigo-500"
          />
        </label>
      </div>

      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold">{t.settings.converter}</p>
          <p className="text-xs text-muted">{t.library.converterDesc}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenConverter}
            className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90 transition"
          >
            {t.settings.openConverter}
          </button>
          <button
            type="button"
            onClick={onResetLibrary}
            className="px-4 py-2 rounded-xl border border-white/15 hover:bg-white/10 text-xs font-semibold transition"
          >
            {t.settings.resetData}
          </button>
        </div>
      </div>
    </div>
  );
};
