import React from 'react';
import { Icon } from './Icons';

interface ThemeToggleProps {
  theme: string;
  onToggle: () => void;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle, className = '' }) => {
  return (
    <button
      onClick={onToggle}
      aria-label="Toggle theme"
      className={`p-2.5 rounded-xl glass-card glass-card-hover flex items-center justify-center transition ${className}`}
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      {theme === 'dark' ? (
        <Icon name="sun" className="w-5 h-5 text-amber-400" />
      ) : (
        <Icon name="moon" className="w-5 h-5 text-indigo-600" />
      )}
    </button>
  );
};
