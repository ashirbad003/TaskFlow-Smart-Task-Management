import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark'

  return (
    <button
      className={`theme-toggle${isDark ? ' is-dark' : ''}`}
      type="button"
      aria-label={isDark ? 'Dark' : 'Light'}
      aria-pressed={isDark}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      onClick={onToggle}
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <span className="theme-toggle-thumb" />
        <span className="theme-toggle-sun"><Sun size={14} strokeWidth={2.3} /></span>
        <span className="theme-toggle-moon"><Moon size={14} strokeWidth={2.3} /></span>
      </span>
    </button>
  )
}
