import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from './lib/supabase'
import Auth from './components/Auth'
import SetupCard from './components/SetupCard'
import ThemeToggle from './components/ThemeToggle'

const TOTAL_DAYS = 365
const GOAL_AMOUNT = (TOTAL_DAYS * (TOTAL_DAYS + 1)) / 2 // 66,795
const ALL_BOXES = Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1)

function formatPeso(n) {
  return '₱' + n.toLocaleString('en-PH')
}

function getInitialDarkMode() {
  try {
    return localStorage.getItem('budget365_theme') !== 'light'
  } catch {
    return true
  }
}

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [savedSet, setSavedSet] = useState(() => new Set())
  const [darkMode, setDarkMode] = useState(getInitialDarkMode)
  const [randomPick, setRandomPick] = useState(null)
  const [highlightedBox, setHighlightedBox] = useState(null)
  const [toast, setToast] = useState('')

  const toastTimerRef = useRef(null)
  const highlightTimerRef = useRef(null)
  const pendingBoxesRef = useRef(new Set())
  const boxRefs = useRef(new Map())

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev)
  }, [])

  const showToast = useCallback((msg) => {
    setToast(msg)
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToast('')
      toastTimerRef.current = null
    }, 2600)
  }, [])

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    }
  }, [])

  // Apply Dark/Light mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem('budget365_theme', darkMode ? 'dark' : 'light')
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [darkMode])

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!supabase) return

    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          showToast('Could not verify session.')
        }
        setSession(data?.session ?? null)
        setAuthLoading(false)
      })
      .catch(() => {
        if (!active) return
        setAuthLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (!nextSession) {
        setSavedSet(new Set())
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [showToast])

  // Load saved boxes from Supabase when logged in
  useEffect(() => {
    if (!supabase || !session) return

    let active = true

    async function loadBoxes() {
      const { data, error } = await supabase.from('saved_boxes').select('amount')
      if (!active) return
      if (error) {
        showToast('Could not load saved boxes.')
        return
      }
      setSavedSet(new Set((data ?? []).map((row) => row.amount)))
    }

    loadBoxes()

    return () => {
      active = false
    }
  }, [session, showToast])

  // Close random modal with Escape key
  useEffect(() => {
    if (randomPick === null) return
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setRandomPick(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [randomPick])

  async function toggleBox(amount) {
    if (!supabase || !session) return
    if (pendingBoxesRef.current.has(amount)) return

    const wasSaved = savedSet.has(amount)
    pendingBoxesRef.current.add(amount)

    // Optimistic UI update
    setSavedSet((prev) => {
      const next = new Set(prev)
      if (wasSaved) {
        next.delete(amount)
      } else {
        next.add(amount)
      }
      return next
    })

    try {
      if (wasSaved) {
        const { error } = await supabase
          .from('saved_boxes')
          .delete()
          .eq('amount', amount)
          .eq('user_id', session.user.id)

        if (error) {
          setSavedSet((prev) => {
            const next = new Set(prev)
            next.add(amount)
            return next
          })
          showToast('Could not sync. Please try again.')
        }
      } else {
        const { error } = await supabase.from('saved_boxes').insert({ amount })

        if (error && error.code !== '23505') {
          setSavedSet((prev) => {
            const next = new Set(prev)
            next.delete(amount)
            return next
          })
          showToast('Could not sync. Please try again.')
        }
      }
    } finally {
      pendingBoxesRef.current.delete(amount)
    }
  }

  const stats = useMemo(() => {
    let totalSaved = 0
    savedSet.forEach((n) => {
      totalSaved += n
    })
    const daysDone = savedSet.size
    const daysLeft = TOTAL_DAYS - daysDone
    const remaining = GOAL_AMOUNT - totalSaved
    const pct = (totalSaved / GOAL_AMOUNT) * 100
    return { totalSaved, daysDone, daysLeft, remaining, pct }
  }, [savedSet])

  function pickRandomUnsaved(excludeAmount = null) {
    const unsaved = ALL_BOXES.filter((n) => !savedSet.has(n))
    if (unsaved.length === 0) {
      setRandomPick(null)
      showToast('All 365 boxes are already saved!')
      return
    }
    const candidates =
      unsaved.length > 1 && excludeAmount !== null
        ? unsaved.filter((n) => n !== excludeAmount)
        : unsaved
    const nextPick = candidates[Math.floor(Math.random() * candidates.length)]
    setRandomPick(nextPick)
  }

  function handleSaveRandomPick() {
    if (randomPick === null) return
    const targetAmount = randomPick
    setRandomPick(null)
    toggleBox(targetAmount)

    // Scroll smoothly to the saved box and pulse highlight it
    const tileEl = boxRefs.current.get(targetAmount)
    if (tileEl) {
      tileEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    setHighlightedBox(targetAmount)
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current)
    }
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedBox(null)
      highlightTimerRef.current = null
    }, 1800)
  }

  async function handleSignOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      showToast('Could not sign out. Please try again.')
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <SetupCard
        configError={supabaseConfigError}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
      />
    )
  }

  if (authLoading) {
    return (
      <div className="app-bg flex min-h-screen items-center justify-center text-sm font-medium text-[#70678A] dark:text-[#A89EC4]">
        Loading...
      </div>
    )
  }

  if (!session) {
    return <Auth darkMode={darkMode} onToggleTheme={toggleTheme} />
  }

  return (
    <div className="app-bg min-h-screen text-[#1C1532] dark:text-[#F7F5FF]">
      <div className="mx-auto max-w-[430px] px-5 pt-6 pb-28">
        {/* Header */}
        <header className="relative mb-6 flex h-10 items-center justify-center">
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign Out"
            title="Sign Out"
            className="theme-btn absolute left-0 flex h-9 w-9 items-center justify-center rounded-full"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>

          <h1 className="text-[17px] font-semibold tracking-tight">365 Peso Challenge</h1>

          <ThemeToggle darkMode={darkMode} onToggle={toggleTheme} className="absolute right-0" />
        </header>

        {/* Hero Summary Card */}
        <section className="hero-card mb-5 rounded-[24px] p-5">
          <p className="text-[13px] font-medium text-[#70678A] dark:text-[#A89EC4]">Total Saved</p>
          <div className="mt-1 text-[38px] font-extrabold leading-tight tracking-tight text-[#1C1532] tabular-nums dark:text-white">
            {formatPeso(stats.totalSaved)}
          </div>
          <p className="mt-0.5 text-[13px] font-medium text-[#7A7194] dark:text-[#968CB5]">
            of ₱66,795
          </p>

          <div
            className="progress-track mt-4 h-[7px] w-full overflow-hidden rounded-full"
            role="progressbar"
            aria-valuenow={Number(stats.pct.toFixed(1))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Savings progress"
          >
            <div
              className="progress-fill h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, stats.pct)}%` }}
            />
          </div>

          <p className="mt-2.5 text-[12px] font-medium text-[#7A7194] tabular-nums dark:text-[#9B91BA]">
            <span className="font-semibold text-[#7C3AED] dark:text-[#A78BFA]">
              {stats.pct.toFixed(1)}%
            </span>
            <span className="mx-1">•</span>
            <span>{stats.daysDone} of 365 days</span>
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="stat-box rounded-2xl px-3 py-3 text-center">
              <p className="text-[16px] font-bold text-[#1C1532] tabular-nums dark:text-white">
                {formatPeso(stats.remaining)}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                Remaining
              </p>
            </div>
            <div className="stat-box rounded-2xl px-3 py-3 text-center">
              <p className="text-[16px] font-bold text-[#1C1532] tabular-nums dark:text-white">
                {stats.daysLeft}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                days left
              </p>
            </div>
          </div>
        </section>

        {/* 5-Column Peso Grid */}
        <main className="grid grid-cols-5 gap-2.5">
          {ALL_BOXES.map((amount) => {
            const isSaved = savedSet.has(amount)
            const isHighlighted = highlightedBox === amount
            return (
              <button
                key={amount}
                ref={(el) => {
                  if (el) {
                    boxRefs.current.set(amount, el)
                  } else {
                    boxRefs.current.delete(amount)
                  }
                }}
                type="button"
                aria-pressed={isSaved}
                aria-label={`₱${amount} ${isSaved ? 'saved' : 'unsaved'}`}
                onClick={() => toggleBox(amount)}
                className={`peso-tile flex h-[56px] flex-col items-center justify-center rounded-[14px] text-[12px] font-semibold tabular-nums select-none ${
                  isSaved ? 'peso-tile-saved' : 'peso-tile-unsaved'
                } ${isHighlighted ? 'peso-tile-highlight' : ''}`}
              >
                {isSaved && (
                  <svg
                    className="mb-0.5 h-3.5 w-3.5 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
                <span>₱{amount}</span>
              </button>
            )
          })}
        </main>
      </div>

      {/* Fixed Bottom CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-white via-white/92 to-transparent pb-6 pt-8 dark:from-[#0B0814] dark:via-[#0B0814]/92">
        <div className="mx-auto max-w-[430px] px-5">
          <button
            type="button"
            onClick={() => pickRandomUnsaved()}
            className="cta-btn pointer-events-auto w-full rounded-[16px] py-3.5 text-[14px] font-semibold text-white"
          >
            {stats.daysLeft === 0 ? 'Challenge Complete!' : 'Pick Random Box'}
          </button>
        </div>
      </div>

      {/* Random Pick Modal */}
      {randomPick !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="random-pick-title"
          onClick={() => setRandomPick(null)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hero-card w-full max-w-[310px] rounded-[24px] p-6 text-center"
          >
            <p
              id="random-pick-title"
              className="text-[12px] font-semibold uppercase tracking-wider text-[#7C3AED] dark:text-[#A78BFA]"
            >
              Random Box Pick
            </p>
            <div className="my-5 flex flex-col items-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-b from-[#8E54F8] to-[#7C3AED] text-2xl font-extrabold text-white shadow-lg tabular-nums">
                {formatPeso(randomPick)}
              </div>
              <p className="mt-3 text-[12px] text-[#70678A] dark:text-[#A89EC4]">
                Save this box today, or roll again for another amount.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSaveRandomPick}
                className="cta-btn w-full rounded-xl py-2.5 text-[13px] font-semibold text-white"
              >
                Mark as Saved
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => pickRandomUnsaved(randomPick)}
                  className="stat-box rounded-xl py-2.5 text-[12px] font-semibold text-[#4C3F6B] transition-colors hover:border-[#8B5CF6]/40 dark:text-[#DDD6FE]"
                >
                  Roll Again
                </button>
                <button
                  type="button"
                  onClick={() => setRandomPick(null)}
                  className="rounded-xl py-2.5 text-[12px] font-semibold text-[#7A7194] transition-colors hover:text-[#1C1532] dark:text-[#9A90B8] dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border border-purple-400/30 bg-[#1B1330]/95 px-4 py-2 text-xs font-medium text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
