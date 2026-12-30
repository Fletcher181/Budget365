import { useEffect, useRef, useState } from 'react'
import ColorPicker from './ColorPicker'
import { EditIcon, LogoutIcon, WalletIcon } from './Icons'
import ThemeToggle from './ThemeToggle'

function formatPeso(n) {
  return '₱' + n.toLocaleString('en-PH')
}

export default function Navbar({
  username = '',
  email = '',
  totalSaved = 0,
  pct = 0,
  daysDone = 0,
  loading = false,
  darkMode,
  onToggleTheme,
  accent,
  onChangeAccent,
  onRequestEditUsername,
  onRequestLogout,
}) {
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)

  const displayName = username || email?.split('@')[0] || 'Account'
  const initial = (displayName?.trim()?.[0] ?? 'U').toUpperCase()

  useEffect(() => {
    if (!accountOpen) return

    function handlePointerDown(e) {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false)
      }
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setAccountOpen(false)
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
  }, [accountOpen])

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <nav aria-label="Main navigation" className="navbar-glass sticky top-0 z-30 w-full">
      <div className="mx-auto flex h-16 w-full max-w-[540px] items-center justify-between gap-3 px-4 sm:max-w-[680px] sm:px-6 md:max-w-[820px] lg:max-w-[1120px] lg:px-8">
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={scrollToTop}
          className="group flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-soft)]"
        >
          <span className="accent-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-extrabold text-white transition-transform group-hover:scale-105">
            ₱
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-bold leading-tight tracking-tight text-[#221E33] sm:text-[16px] dark:text-[#EDEDF4]">
              Budget365
            </span>
            <span className="hidden text-[11px] font-medium leading-tight text-[#70678A] sm:block dark:text-[#A89EC4]">
              365 Peso Challenge
            </span>
          </span>
        </button>

        {/* Center: Live Saved Pill (Tablet & Desktop) */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Current savings progress"
          className="stat-box hidden items-center gap-2 rounded-full px-3.5 py-1.5 transition-colors hover:border-[var(--accent-soft)] md:flex"
        >
          <WalletIcon className="accent-text h-3.5 w-3.5 shrink-0" />
          {loading ? (
            <span className="skeleton h-4 w-32 rounded-full" />
          ) : (
            <span className="flex items-center gap-2 text-[12px] font-semibold tabular-nums">
              <span className="font-bold text-[#221E33] dark:text-[#EDEDF4]">
                {formatPeso(totalSaved)}
              </span>
              <span className="text-[#B4ACC9] dark:text-[#5E547A]">•</span>
              <span className="accent-text font-bold">{pct.toFixed(1)}%</span>
              <span className="text-[#B4ACC9] dark:text-[#5E547A]">•</span>
              <span className="text-[#70678A] dark:text-[#A89EC4]">{daysDone}/365</span>
            </span>
          )}
        </button>

        {/* Right: Color, Dark/Light Toggle & Account Dropdown */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ColorPicker accent={accent} onChange={onChangeAccent} />
          <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />

          <span
            aria-hidden="true"
            className="mx-0.5 hidden h-5 w-px bg-[#1C1532]/12 sm:block dark:bg-white/12"
          />

          {/* Account Menu */}
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-label="Account menu"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className="theme-btn flex h-9 items-center gap-1.5 rounded-full p-1 pr-1 sm:pr-2.5"
            >
              <span className="accent-gradient flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold text-white">
                {initial}
              </span>
              <svg
                className={`hidden h-3.5 w-3.5 transition-transform duration-150 sm:block ${
                  accountOpen ? 'rotate-180' : ''
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {accountOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="hero-card absolute right-0 top-11 z-40 w-[244px] rounded-2xl p-2 shadow-2xl"
              >
                <div className="px-2.5 py-2">
                  <div className="flex items-center gap-2.5">
                    <span className="accent-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-[#221E33] dark:text-[#EDEDF4]">
                        {displayName}
                      </p>
                      <p className="truncate text-[11px] font-medium text-[#70678A] dark:text-[#A89EC4]">
                        {email || 'Signed in'}
                      </p>
                    </div>
                  </div>

                  {!loading && (
                    <div className="stat-box mt-2.5 flex items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-semibold tabular-nums md:hidden">
                      <span className="text-[#1C1532] dark:text-white">
                        {formatPeso(totalSaved)}
                      </span>
                      <span className="accent-text">{pct.toFixed(1)}%</span>
                      <span className="text-[#70678A] dark:text-[#A89EC4]">{daysDone}/365</span>
                    </div>
                  )}
                </div>

                <div className="my-1 h-px bg-[#1C1532]/10 dark:bg-white/10" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false)
                    onRequestEditUsername()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-[#3B3156] transition-colors hover:bg-black/5 dark:text-[#E5E0F5] dark:hover:bg-white/8"
                >
                  <EditIcon className="accent-text h-4 w-4" />
                  <span>Edit Username</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false)
                    onRequestLogout()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold text-red-500 transition-colors hover:bg-red-500/10 dark:text-red-300"
                >
                  <LogoutIcon className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
