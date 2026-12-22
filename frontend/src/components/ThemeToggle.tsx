import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../lib/theme.js';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export default function ThemeToggle({ theme, onToggle, compact = false }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172554] hover:border-[#3978E8]/50 transition-colors shrink-0 ${
        compact ? '' : 'sm:px-3'
      }`}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[#D99A32]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#3978E8]" />
      )}
      {!compact && <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
}
