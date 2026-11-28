import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../ThemeContext';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`theme-switch-btn ${isDark ? 'theme-switch-btn--dark' : 'theme-switch-btn--light'} ${className}`}
    >
      <span className="theme-switch-track">
        <span className="theme-switch-icon theme-switch-icon--sun">
          <Sun className="w-3.5 h-3.5" />
        </span>
        <span className="theme-switch-icon theme-switch-icon--moon">
          <Moon className="w-3.5 h-3.5" />
        </span>
        <span className="theme-switch-thumb" />
      </span>
      <span className="theme-switch-label hidden md:inline">
        {isDark ? 'Dark' : 'Light'}
      </span>
    </button>
  );
}
