import { useEffect, useRef, useState } from 'react'
import { ACCENT_THEMES } from '../lib/themes'
import { CheckIcon } from './Icons'

export default function ColorPicker({ accent, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const currentTheme = ACCENT_THEMES.find((t) => t.id === accent) ?? ACCENT_THEMES[0]

  useEffect(() => {
    if (!open) return

    function handlePointerDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Change theme color"
        aria-expanded={open}
        aria-haspopup="true"
        title="Theme Color"
        className="theme-btn flex h-9 w-9 items-center justify-center rounded-full"
      >
        <span
          className="h-4 w-4 rounded-full ring-2 ring-white/80 dark:ring-white/30"
          style={{
            background: `linear-gradient(180deg, ${currentTheme.from} 0%, ${currentTheme.to} 100%)`,
          }}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Select main color"
          className="hero-card absolute right-0 top-11 z-40 w-[212px] rounded-2xl p-3.5 shadow-2xl"
        >
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#70678A] dark:text-[#A89EC4]">
            Theme Color
          </p>
          <div className="grid grid-cols-3 gap-2">
            {ACCENT_THEMES.map((theme) => {
              const active = theme.id === accent
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onChange(theme.id)
                    setOpen(false)
                  }}
                  className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-2 transition-all ${
                    active
                      ? 'stat-box ring-2 ring-[var(--accent-soft)]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full shadow-sm"
                    style={{
                      background: `linear-gradient(180deg, ${theme.from} 0%, ${theme.to} 100%)`,
                    }}
                  >
                    {active && <CheckIcon className="h-3.5 w-3.5 text-white" />}
                  </span>
                  <span className="text-[11px] font-semibold text-[#3B3156] dark:text-[#DDD6FE]">
                    {theme.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
