import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../app/ThemeContext'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'
  return <button type="button" onClick={toggle} aria-label={label} title={label} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button>
}
