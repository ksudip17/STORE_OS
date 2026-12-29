'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { Toaster } from 'sonner'
import { THEME_KEY, type Theme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const CHANGE_EVENT = 'theme-change'

function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {}
  return 'system'
}

function applyTheme() {
  const theme = readTheme()
  const dark = theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

function subscribe(onChange: () => void) {
  const media = matchMedia('(prefers-color-scheme: dark)')
  const update = () => { applyTheme(); onChange() }
  media.addEventListener('change', update)
  window.addEventListener('storage', update)
  window.addEventListener(CHANGE_EVENT, update)
  return () => {
    media.removeEventListener('change', update)
    window.removeEventListener('storage', update)
    window.removeEventListener(CHANGE_EVENT, update)
  }
}

function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, () => 'system' as Theme)
}

function setTheme(theme: Theme) {
  try { localStorage.setItem(THEME_KEY, theme) } catch {}
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

const options = [
  { value: 'light',  label: 'Light theme',  icon: Sun },
  { value: 'dark',   label: 'Dark theme',   icon: Moon },
  { value: 'system', label: 'System theme', icon: Monitor },
] as const

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme()
  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn('inline-flex gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5', className)}
    >
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setTheme(value)}
          aria-label={label}
          aria-pressed={theme === value}
          title={label}
          className={cn(
            'flex flex-1 items-center justify-center rounded-md px-2 py-1.5 transition-colors',
            theme === value
              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          )}
        >
          <Icon className="w-3.5 h-3.5" />
        </button>
      ))}
    </div>
  )
}

export function ThemedToaster() {
  const theme = useTheme()
  // React drops the class from <html> when it remounts in development, so set it again
  useEffect(applyTheme, [theme])
  return <Toaster position="bottom-right" richColors theme={theme} />
}
