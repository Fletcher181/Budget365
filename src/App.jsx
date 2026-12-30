import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase, supabaseConfigError } from './lib/supabase'
import {
  applyAccentTheme,
  DEFAULT_ACCENT,
  getInitialAccent,
  normalizeAccent,
  resolveSessionAccent,
} from './lib/themes'
import Auth from './components/Auth'
import {
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  CircleIcon,
  DiceIcon,
  GridIcon,
  LogoutIcon,
  RefreshIcon,
  TargetIcon,
  TrophyIcon,
  UndoIcon,
  UserIcon,
  WalletIcon,
} from './components/Icons'
import Navbar from './components/Navbar'
import SetupCard from './components/SetupCard'

const TOTAL_DAYS = 365
const GOAL_AMOUNT = (TOTAL_DAYS * (TOTAL_DAYS + 1)) / 2 // 66,795
const CURRENT_YEAR = new Date().getFullYear()
const ALL_BOXES = Array.from({ length: TOTAL_DAYS }, (_, i) => i + 1)
const SKELETON_TILES = Array.from({ length: 35 }, (_, i) => i)

const MONTH_DEFS = [
  { id: 'jan', short: 'Jan', name: 'January', days: 31 },
  { id: 'feb', short: 'Feb', name: 'February', days: 28 },
  { id: 'mar', short: 'Mar', name: 'March', days: 31 },
  { id: 'apr', short: 'Apr', name: 'April', days: 30 },
  { id: 'may', short: 'May', name: 'May', days: 31 },
  { id: 'jun', short: 'Jun', name: 'June', days: 30 },
  { id: 'jul', short: 'Jul', name: 'July', days: 31 },
  { id: 'aug', short: 'Aug', name: 'August', days: 31 },
  { id: 'sep', short: 'Sep', name: 'September', days: 30 },
  { id: 'oct', short: 'Oct', name: 'October', days: 31 },
  { id: 'nov', short: 'Nov', name: 'November', days: 30 },
  { id: 'dec', short: 'Dec', name: 'December', days: 31 },
]

const MONTHS = MONTH_DEFS.reduce((acc, m) => {
  const start = acc.length === 0 ? 1 : acc[acc.length - 1].end + 1
  const end = start + m.days - 1
  const boxes = Array.from({ length: m.days }, (_, i) => start + i)
  const totalAmount = ((start + end) * m.days) / 2
  acc.push({ ...m, start, end, boxes, totalAmount })
  return acc
}, [])

function getMonthForAmount(amount) {
  return MONTHS.find((m) => amount >= m.start && amount <= m.end) ?? null
}

const FILTER_MODES = [
  { id: 'all', label: 'All' },
  { id: 'unsaved', label: 'Unsaved' },
  { id: 'saved', label: 'Saved' },
]

const RANDOM_RANGES = [
  { id: 'any', label: 'Any', min: 1, max: 365 },
  { id: 'low', label: '≤₱100', min: 1, max: 100 },
  { id: 'mid', label: '₱101–250', min: 101, max: 250 },
  { id: 'high', label: '₱251–365', min: 251, max: 365 },
]

const MILESTONES = [
  { pct: 100, badge: '100% Complete', title: 'Challenge Complete!' },
  { pct: 75, badge: '75% Milestone', title: 'Almost There!' },
  { pct: 50, badge: '50% Milestone', title: 'Halfway There!' },
  { pct: 25, badge: '25% Milestone', title: 'Strong Start!' },
]

const CONFETTI_COLORS = ['#855EEB', '#9F82F0', '#52BD99', '#E39A30', '#447EE0', '#E34F6D']
const CONFETTI_PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: `${(i * 2.8 + (i % 5) * 1.1) % 98}%`,
  delay: `${(i % 9) * 0.12}s`,
  duration: `${2.4 + (i % 5) * 0.35}s`,
  drift: `${((i % 7) - 3) * 32}px`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  width: i % 3 === 0 ? 10 : 7,
  height: i % 2 === 0 ? 14 : 8,
}))

function formatPeso(n) {
  return '₱' + n.toLocaleString('en-PH')
}

function useAnimatedNumber(
  target,
  { enabled = true, resetKey = '', duration = 800, decimals = 0 } = {},
) {
  const [anim, setAnim] = useState({ key: resetKey, value: 0 })
  const currentRef = useRef({ key: resetKey, value: 0 })

  useEffect(() => {
    if (!enabled) {
      currentRef.current = { key: resetKey, value: 0 }
      return
    }

    const from = currentRef.current.key === resetKey ? currentRef.current.value : 0
    const to = target

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let rafId = 0
    const startTime = performance.now()
    const effectiveDuration = prefersReduced || from === to ? 0 : duration

    const step = (now) => {
      const progress =
        effectiveDuration <= 0 ? 1 : Math.min(1, (now - startTime) / effectiveDuration)
      const eased = 1 - (1 - progress) ** 3
      const next = from + (to - from) * eased
      const formatted =
        decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next)

      const finalVal = progress >= 1 ? to : formatted
      currentRef.current = { key: resetKey, value: finalVal }
      setAnim({ key: resetKey, value: finalVal })

      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      }
    }

    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [target, enabled, resetKey, duration, decimals])

  return enabled && anim.key === resetKey ? anim.value : 0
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
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [savedSet, setSavedSet] = useState(() => new Set())
  const [loadedUserId, setLoadedUserId] = useState(null)
  const [darkMode, setDarkMode] = useState(getInitialDarkMode)
  const [accent, setAccent] = useState(getInitialAccent)
  const [randomModalOpen, setRandomModalOpen] = useState(false)
  const [randomRange, setRandomRange] = useState('any')
  const [randomPick, setRandomPick] = useState(null)
  const [isRolling, setIsRolling] = useState(false)
  const [rollLandId, setRollLandId] = useState(0)
  const [pendingToggle, setPendingToggle] = useState(null)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [editUsernameOpen, setEditUsernameOpen] = useState(false)
  const [usernameInput, setUsernameInput] = useState('')
  const [savingUsername, setSavingUsername] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterMode, setFilterMode] = useState('all')
  const [selectedMonth, setSelectedMonth] = useState('all')
  const [milestone, setMilestone] = useState(null)
  const [highlightedBox, setHighlightedBox] = useState(null)
  const [toast, setToast] = useState(null)

  const toastTimerRef = useRef(null)
  const highlightTimerRef = useRef(null)
  const rollTimerRef = useRef(null)
  const pendingBoxesRef = useRef(new Set())
  const boxRefs = useRef(new Map())

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => !prev)
  }, [])

  const showToast = useCallback((payload) => {
    const nextToast =
      typeof payload === 'string'
        ? { id: Date.now(), type: 'info', title: payload }
        : { id: Date.now(), ...payload }

    setToast(nextToast)
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
      toastTimerRef.current = null
    }, 3000)
  }, [])

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
      if (rollTimerRef.current) clearTimeout(rollTimerRef.current)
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

  // Apply Accent Theme color scoped to current user (resets to default when logged out)
  useEffect(() => {
    if (authLoading) return
    applyAccentTheme(accent, session?.user?.id ?? null)
  }, [accent, authLoading, session?.user?.id])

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
        const initialSession = data?.session ?? null
        setSession(initialSession)
        setAccent(resolveSessionAccent(initialSession))
        setAuthLoading(false)
      })
      .catch(() => {
        if (!active) return
        setAccent(DEFAULT_ACCENT)
        setAuthLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      } else if (event === 'SIGNED_OUT' || !nextSession) {
        setIsPasswordRecovery(false)
        setSavedSet(new Set())
        setLoadedUserId(null)
        setAccent(DEFAULT_ACCENT)
      } else {
        setAccent(resolveSessionAccent(nextSession))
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
    const currentUserId = session.user.id

    async function loadBoxes() {
      const { data, error } = await supabase.from('saved_boxes').select('amount')
      if (!active) return
      if (error) {
        showToast('Could not load saved boxes.')
        setLoadedUserId(currentUserId)
        return
      }
      setSavedSet(new Set((data ?? []).map((row) => row.amount)))
      setLoadedUserId(currentUserId)
    }

    loadBoxes()

    return () => {
      active = false
    }
  }, [session, showToast])

  // Close open modals with Escape key
  useEffect(() => {
    if (
      !randomModalOpen &&
      pendingToggle === null &&
      !confirmSignOut &&
      !milestone &&
      !editUsernameOpen
    ) {
      return
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape' && !signingOut && !savingUsername) {
        if (rollTimerRef.current) {
          clearTimeout(rollTimerRef.current)
          rollTimerRef.current = null
        }
        setIsRolling(false)
        setRandomModalOpen(false)
        setPendingToggle(null)
        setConfirmSignOut(false)
        setMilestone(null)
        setEditUsernameOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    randomModalOpen,
    pendingToggle,
    confirmSignOut,
    milestone,
    editUsernameOpen,
    signingOut,
    savingUsername,
  ])

  const boxesLoading = Boolean(session && loadedUserId !== session.user.id)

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

  const statsReady = Boolean(session && !boxesLoading)
  const animResetKey = session?.user?.id ?? ''
  const animatedTotalSaved = useAnimatedNumber(stats.totalSaved, {
    enabled: statsReady,
    resetKey: animResetKey,
    duration: 800,
  })
  const animatedRemaining = useAnimatedNumber(stats.remaining, {
    enabled: statsReady,
    resetKey: animResetKey,
    duration: 800,
  })
  const animatedDaysLeft = useAnimatedNumber(stats.daysLeft, {
    enabled: statsReady,
    resetKey: animResetKey,
    duration: 800,
  })
  const animatedDaysDone = useAnimatedNumber(stats.daysDone, {
    enabled: statsReady,
    resetKey: animResetKey,
    duration: 800,
  })
  const animatedPct = useAnimatedNumber(stats.pct, {
    enabled: statsReady,
    resetKey: animResetKey,
    duration: 800,
    decimals: 1,
  })

  async function toggleBox(amount) {
    if (!supabase || !session) return
    if (pendingBoxesRef.current.has(amount)) return

    const wasSaved = savedSet.has(amount)
    const prevTotal = stats.totalSaved
    const prevDays = stats.daysDone
    const targetMonth = getMonthForAmount(amount)
    const prevMonthDone = targetMonth
      ? targetMonth.boxes.reduce((count, n) => count + (savedSet.has(n) ? 1 : 0), 0)
      : 0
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
          showToast({ type: 'error', title: 'Could not sync. Please try again.' })
        } else {
          showToast({
            type: 'removed',
            title: `Removed ${formatPeso(amount)}`,
            badge: `${Math.max(0, prevDays - 1)}/365`,
          })
        }
      } else {
        const { error } = await supabase.from('saved_boxes').insert({ amount })

        if (error && error.code !== '23505') {
          setSavedSet((prev) => {
            const next = new Set(prev)
            next.delete(amount)
            return next
          })
          showToast({ type: 'error', title: 'Could not sync. Please try again.' })
        } else {
          const prevPct = (prevTotal / GOAL_AMOUNT) * 100
          const nextTotal = prevTotal + amount
          const nextPct = (nextTotal / GOAL_AMOUNT) * 100
          const nextDays = prevDays + 1
          const nextMonthDone = prevMonthDone + 1
          const completedMonth =
            targetMonth && prevMonthDone < targetMonth.days && nextMonthDone === targetMonth.days

          if (nextDays === TOTAL_DAYS && prevDays < TOTAL_DAYS) {
            setMilestone({
              badge: MILESTONES[0].badge,
              title: MILESTONES[0].title,
              amount: nextTotal,
              subtext: `${nextDays} of 365 days saved`,
            })
          } else if (completedMonth) {
            setMilestone({
              badge: `${targetMonth.name} Complete`,
              title: 'Congratulations!',
              amount: targetMonth.totalAmount,
              subtext: `${targetMonth.days} of ${targetMonth.days} days completed`,
            })
          } else {
            const crossed = MILESTONES.find(
              (m) => m.pct < 100 && prevPct < m.pct && nextPct >= m.pct,
            )
            if (crossed) {
              setMilestone({
                badge: crossed.badge,
                title: crossed.title,
                amount: nextTotal,
                subtext: `${nextDays} of 365 days saved`,
              })
            } else {
              showToast({
                type: 'saved',
                amount: formatPeso(amount),
                title: 'Saved!',
                badge: `${nextDays}/365`,
              })
            }
          }
        }
      }
    } finally {
      pendingBoxesRef.current.delete(amount)
    }
  }

  function requestToggleBox(amount) {
    if (!supabase || !session || boxesLoading) return
    if (pendingBoxesRef.current.has(amount)) return
    setPendingToggle({
      amount,
      action: savedSet.has(amount) ? 'uncheck' : 'save',
    })
  }

  function confirmPendingToggle() {
    if (!pendingToggle) return
    const { amount } = pendingToggle
    setPendingToggle(null)
    toggleBox(amount)
  }

  const trimmedQuery = searchQuery.trim()

  const monthSummaries = useMemo(() => {
    return MONTHS.map((month) => {
      let savedCount = 0
      for (const n of month.boxes) {
        if (savedSet.has(n)) savedCount += 1
      }
      return {
        ...month,
        savedCount,
        isComplete: savedCount === month.days,
        pct: (savedCount / month.days) * 100,
      }
    })
  }, [savedSet])

  const visibleMonthSections = useMemo(() => {
    const exact = Number(trimmedQuery)
    const hasExact =
      trimmedQuery.length > 0 && Number.isInteger(exact) && exact >= 1 && exact <= TOTAL_DAYS

    return monthSummaries
      .filter((month) => selectedMonth === 'all' || month.id === selectedMonth)
      .map((month) => {
        let boxes = month.boxes
        if (filterMode === 'saved') {
          boxes = boxes.filter((n) => savedSet.has(n))
        } else if (filterMode === 'unsaved') {
          boxes = boxes.filter((n) => !savedSet.has(n))
        }

        if (trimmedQuery) {
          boxes = boxes.filter((n) => String(n).includes(trimmedQuery))
          if (hasExact) {
            boxes = [...boxes].sort((a, b) => (a === exact ? -1 : b === exact ? 1 : a - b))
          }
        }

        return { ...month, visibleBoxes: boxes }
      })
      .filter((month) => month.visibleBoxes.length > 0)
  }, [monthSummaries, selectedMonth, filterMode, trimmedQuery, savedSet])

  const visibleBoxes = useMemo(
    () => visibleMonthSections.flatMap((section) => section.visibleBoxes),
    [visibleMonthSections],
  )

  function handleSearchSubmit(e) {
    e.preventDefault()
    if (!trimmedQuery) return
    const exact = Number(trimmedQuery)
    if (visibleBoxes.includes(exact)) {
      requestToggleBox(exact)
    } else if (visibleBoxes.length === 1) {
      requestToggleBox(visibleBoxes[0])
    }
  }

  function clearRollTimer() {
    if (rollTimerRef.current) {
      clearTimeout(rollTimerRef.current)
      rollTimerRef.current = null
    }
  }

  function closeRandomModal() {
    clearRollTimer()
    setIsRolling(false)
    setRandomModalOpen(false)
  }

  function startRoll(rangeId, excludeAmount = null) {
    clearRollTimer()

    const range = RANDOM_RANGES.find((r) => r.id === rangeId) ?? RANDOM_RANGES[0]
    const unsavedInRange = ALL_BOXES.filter(
      (n) => n >= range.min && n <= range.max && !savedSet.has(n),
    )

    if (unsavedInRange.length === 0) {
      setIsRolling(false)
      setRandomPick(null)
      return false
    }

    const candidates =
      unsavedInRange.length > 1 && excludeAmount !== null
        ? unsavedInRange.filter((n) => n !== excludeAmount)
        : unsavedInRange
    const finalPick = candidates[Math.floor(Math.random() * candidates.length)]

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || unsavedInRange.length === 1) {
      setIsRolling(false)
      setRandomPick(finalPick)
      setRollLandId((id) => id + 1)
      return true
    }

    // Decelerating slot-machine spin through unsaved boxes before landing on finalPick
    const stepDelays = [35, 40, 45, 50, 60, 70, 82, 96, 115, 138]
    let stepIdx = 0
    let lastShown = excludeAmount

    setIsRolling(true)

    const tick = () => {
      if (stepIdx < stepDelays.length) {
        const spinPool =
          unsavedInRange.length > 1
            ? unsavedInRange.filter((n) => n !== lastShown)
            : unsavedInRange
        const nextDisplay = spinPool[Math.floor(Math.random() * spinPool.length)]
        lastShown = nextDisplay
        setRandomPick(nextDisplay)

        const delay = stepDelays[stepIdx]
        stepIdx += 1
        rollTimerRef.current = setTimeout(tick, delay)
      } else {
        rollTimerRef.current = null
        setRandomPick(finalPick)
        setIsRolling(false)
        setRollLandId((id) => id + 1)
      }
    }

    tick()
    return true
  }

  function openRandomPicker() {
    if (stats.daysLeft === 0) {
      showToast('All 365 boxes are already saved!')
      return
    }
    setRandomModalOpen(true)
    const ok = startRoll(randomRange)
    if (!ok) {
      setRandomRange('any')
      startRoll('any')
    }
  }

  function handleChangeRandomRange(nextRangeId) {
    setRandomRange(nextRangeId)
    startRoll(nextRangeId)
  }

  function handleRollAgain() {
    if (isRolling) return
    startRoll(randomRange, randomPick)
  }

  function handleSaveRandomPick() {
    if (randomPick === null || isRolling) return
    const targetAmount = randomPick
    closeRandomModal()
    setRandomPick(null)
    if (searchQuery) setSearchQuery('')
    if (filterMode === 'unsaved') setFilterMode('all')
    const targetMonth = getMonthForAmount(targetAmount)
    if (selectedMonth !== 'all' && targetMonth && targetMonth.id !== selectedMonth) {
      setSelectedMonth(targetMonth.id)
    }
    toggleBox(targetAmount)

    // Scroll smoothly to the saved box and pulse highlight it
    requestAnimationFrame(() => {
      const tileEl = boxRefs.current.get(targetAmount)
      if (tileEl) {
        tileEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    })
    setHighlightedBox(targetAmount)
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current)
    }
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedBox(null)
      highlightTimerRef.current = null
    }, 1800)
  }

  const displayUsername =
    session?.user?.user_metadata?.username?.trim() ||
    session?.user?.email?.split('@')[0] ||
    'Saver'

  function openEditUsernameModal() {
    setUsernameInput(session?.user?.user_metadata?.username?.trim() || displayUsername)
    setEditUsernameOpen(true)
  }

  async function handleSaveUsername(e) {
    e.preventDefault()
    if (!supabase || !session || savingUsername) return

    const trimmed = usernameInput.trim()
    if (trimmed.length < 2) {
      showToast({ type: 'error', title: 'Username must be at least 2 characters.' })
      return
    }

    setSavingUsername(true)
    const { data, error } = await supabase.auth.updateUser({
      data: { username: trimmed },
    })
    setSavingUsername(false)

    if (error) {
      showToast({ type: 'error', title: 'Could not update username.' })
      return
    }

    if (data?.user) {
      setSession((prev) => (prev ? { ...prev, user: data.user } : prev))
    }
    setEditUsernameOpen(false)
    showToast(`Username updated to ${trimmed}!`)
  }

  async function handleChangeAccent(nextAccent) {
    const safeAccent = normalizeAccent(nextAccent)
    const prevAccent = accent
    setAccent(safeAccent)

    if (!supabase || !session) return

    const { error } = await supabase.auth.updateUser({
      data: { accent_theme: safeAccent },
    })

    if (error) {
      setAccent(prevAccent)
      showToast({ type: 'error', title: 'Could not save theme color.' })
    }
  }

  async function handleSignOut() {
    if (!supabase || signingOut) return
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    setSigningOut(false)
    if (error) {
      showToast('Could not log out. Please try again.')
      return
    }
    setConfirmSignOut(false)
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
      <div className="app-bg flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-[#1C1532] dark:text-[#F7F5FF]">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <div className="absolute inset-0 animate-spin rounded-2xl border-2 border-[var(--accent-soft)]/25 border-t-[var(--accent-from)]" />
          <div className="accent-gradient flex h-10 w-10 items-center justify-center rounded-xl text-lg font-extrabold text-white">
            ₱
          </div>
        </div>
        <p className="text-xs font-medium tracking-wide text-[#70678A] dark:text-[#A89EC4]">
          Loading your savings...
        </p>
      </div>
    )
  }

  if (!session || isPasswordRecovery) {
    return (
      <Auth
        key={isPasswordRecovery ? 'recovery' : 'auth'}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        isRecovery={isPasswordRecovery}
        onRecoveryComplete={() => {
          setIsPasswordRecovery(false)
          showToast('Password updated!')
        }}
      />
    )
  }

  return (
    <div className="app-bg min-h-screen text-[#221E33] dark:text-[#EDEDF4]">
      {/* Sticky Minimal Glass Navbar */}
      <Navbar
        username={displayUsername}
        email={session?.user?.email ?? ''}
        totalSaved={animatedTotalSaved}
        pct={animatedPct}
        daysDone={animatedDaysDone}
        loading={boxesLoading}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        accent={accent}
        onChangeAccent={handleChangeAccent}
        onRequestEditUsername={openEditUsernameModal}
        onRequestLogout={() => setConfirmSignOut(true)}
      />

      <div className="mx-auto w-full max-w-[540px] px-4 pt-6 pb-28 sm:max-w-[680px] sm:px-6 sm:pt-7 md:max-w-[820px] lg:max-w-[1120px] lg:px-8 lg:pt-8 lg:pb-12">
        {/* Personal Greeting + Year */}
        <header className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
          <h1 className="min-w-0 truncate text-[19px] font-extrabold tracking-tight text-[#221E33] sm:text-[25px] lg:text-[27px] dark:text-[#EDEDF4]">
            Ipon na, <span className="accent-text">{displayUsername}</span>!
          </h1>
          <span className="stat-box inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold text-[#3B3156] tabular-nums sm:px-3.5 sm:text-[13px] dark:text-[#E5E0F5]">
            <CalendarIcon className="accent-text h-3.5 w-3.5" />
            <span>Year {CURRENT_YEAR}</span>
          </span>
        </header>

        {/* Responsive Content: Stacked on Mobile/Tablet, Sticky Sidebar + Grid on Desktop */}
        <div className="lg:grid lg:grid-cols-[330px_1fr] lg:items-start lg:gap-8 xl:grid-cols-[350px_1fr]">
          {/* Hero Summary Card + Desktop CTA */}
          <aside className="mb-5 lg:sticky lg:top-24 lg:mb-0">
            {boxesLoading ? (
              <section
                aria-label="Loading savings summary"
                aria-busy="true"
                className="hero-card rounded-[24px] p-5 sm:p-6"
              >
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#70678A] dark:text-[#A89EC4]">
                  <WalletIcon className="accent-text h-4 w-4" />
                  <span>Total Saved</span>
                </p>
                <div className="skeleton mt-2 h-[42px] w-44 rounded-xl" />
                <div className="skeleton mt-2 h-4 w-24 rounded-lg" />

                <div className="progress-track mt-5 h-[7px] w-full overflow-hidden rounded-full">
                  <div className="skeleton h-full w-full rounded-full" />
                </div>

                <div className="skeleton mt-3 h-3.5 w-36 rounded-lg" />

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="stat-box rounded-2xl px-3 py-3 text-center">
                    <div className="skeleton mx-auto h-5 w-20 rounded-lg" />
                    <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                      <TargetIcon className="accent-text h-3 w-3" />
                      <span>Remaining</span>
                    </p>
                  </div>
                  <div className="stat-box rounded-2xl px-3 py-3 text-center">
                    <div className="skeleton mx-auto h-5 w-12 rounded-lg" />
                    <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                      <CalendarIcon className="accent-text h-3 w-3" />
                      <span>days left</span>
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section className="hero-card rounded-[24px] p-5 sm:p-6">
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#70678A] dark:text-[#A89EC4]">
                  <WalletIcon className="accent-text h-4 w-4" />
                  <span>Total Saved</span>
                </p>
                <div className="mt-1 text-[38px] font-extrabold leading-tight tracking-tight text-[#221E33] tabular-nums dark:text-[#EDEDF4]">
                  {formatPeso(animatedTotalSaved)}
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
                    className="progress-fill h-full rounded-full"
                    style={{ width: `${Math.min(100, animatedPct)}%` }}
                  />
                </div>

                <p className="mt-2.5 text-[12px] font-medium text-[#7A7194] tabular-nums dark:text-[#9B91BA]">
                  <span className="accent-text font-semibold">
                    {animatedPct.toFixed(1)}%
                  </span>
                  <span className="mx-1">•</span>
                  <span>{animatedDaysDone} of 365 days</span>
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="stat-box rounded-2xl px-3 py-3 text-center">
                    <p className="text-[16px] font-bold text-[#221E33] tabular-nums dark:text-[#EDEDF4]">
                      {formatPeso(animatedRemaining)}
                    </p>
                    <p className="mt-1 flex items-center justify-center gap-1 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                      <TargetIcon className="accent-text h-3 w-3" />
                      <span>Remaining</span>
                    </p>
                  </div>
                  <div className="stat-box rounded-2xl px-3 py-3 text-center">
                    <p className="text-[16px] font-bold text-[#221E33] tabular-nums dark:text-[#EDEDF4]">
                      {animatedDaysLeft}
                    </p>
                    <p className="mt-1 flex items-center justify-center gap-1 text-[11px] font-medium text-[#7B7296] dark:text-[#9A90B8]">
                      <CalendarIcon className="accent-text h-3 w-3" />
                      <span>days left</span>
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Desktop CTA under Hero Card */}
            <button
              type="button"
              disabled={boxesLoading}
              onClick={openRandomPicker}
              className="cta-btn mt-4 hidden w-full items-center justify-center gap-2 rounded-[16px] py-3.5 text-[14px] font-semibold text-white disabled:opacity-60 lg:flex"
            >
              {boxesLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  <span>Syncing boxes...</span>
                </>
              ) : stats.daysLeft === 0 ? (
                <>
                  <TrophyIcon />
                  <span>Challenge Complete!</span>
                </>
              ) : (
                <>
                  <DiceIcon />
                  <span>Pick Random Box</span>
                </>
              )}
            </button>
          </aside>

          {/* Search Bar + Filter Toggle + Responsive Peso Grid */}
          <main aria-busy={boxesLoading} className="min-w-0">
            {/* Compact Inline Search & Filter Bar */}
            <div className="mb-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <form onSubmit={handleSearchSubmit} className="flex-1">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={boxesLoading}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                    placeholder="Find a box (1–365)..."
                    aria-label="Search peso box number"
                    className="auth-input h-[44px] w-full rounded-[14px] pl-10 pr-16 text-[13px] font-medium placeholder-[#948CAE] outline-none disabled:opacity-60 dark:placeholder-[#776D96]"
                  />
                  {trimmedQuery && (
                    <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#7A7194] tabular-nums dark:text-[#9A90B8]">
                        {visibleBoxes.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="accent-badge-soft flex h-6 w-6 items-center justify-center rounded-full transition-opacity hover:opacity-85"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </form>

              <div
                role="tablist"
                aria-label="Filter boxes"
                className="stat-box grid h-[44px] grid-cols-3 gap-1 rounded-[14px] p-1 sm:w-[258px] sm:shrink-0"
              >
                {FILTER_MODES.map((mode) => {
                  const active = filterMode === mode.id
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      disabled={boxesLoading}
                      aria-selected={active}
                      onClick={() => setFilterMode(mode.id)}
                      className={`flex items-center justify-center gap-1 rounded-[10px] text-[12px] font-semibold transition-all disabled:opacity-50 ${
                        active
                          ? 'accent-pill-active'
                          : 'text-[#70678A] hover:text-[#1C1532] dark:text-[#A89EC4] dark:hover:text-white'
                      }`}
                    >
                      {mode.id === 'all' && <GridIcon className="h-3 w-3" />}
                      {mode.id === 'unsaved' && <CircleIcon className="h-3 w-3" />}
                      {mode.id === 'saved' && <CheckCircleIcon className="h-3 w-3" />}
                      <span>{mode.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Choose a Month Selector (Symmetric Grid: 4x3 Mobile, 6x2 Tablet/Desktop) */}
            <div className="mb-6">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]">
                  <CalendarIcon className="accent-text h-3.5 w-3.5" />
                  <span>Choose a month</span>
                </p>
                <button
                  type="button"
                  disabled={boxesLoading}
                  aria-pressed={selectedMonth === 'all'}
                  onClick={() => setSelectedMonth('all')}
                  className={`rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all disabled:opacity-50 ${
                    selectedMonth === 'all'
                      ? 'accent-pill-active'
                      : 'stat-box text-[#5D527C] hover:border-[var(--accent-soft)] hover:text-[#1C1532] dark:text-[#B8AFD1] dark:hover:text-white'
                  }`}
                >
                  All Months
                </button>
              </div>
              <div
                role="tablist"
                aria-label="Choose a month"
                className="grid grid-cols-4 gap-2 sm:grid-cols-6"
              >
                {monthSummaries.map((month) => {
                  const active = selectedMonth === month.id
                  return (
                    <button
                      key={month.id}
                      type="button"
                      role="tab"
                      disabled={boxesLoading}
                      aria-selected={active}
                      onClick={() => setSelectedMonth(month.id)}
                      className={`inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl text-[12px] font-semibold transition-all disabled:opacity-50 ${
                        active
                          ? 'accent-pill-active'
                          : month.isComplete
                            ? 'border border-emerald-400/35 bg-emerald-500/12 text-emerald-700 hover:border-emerald-400/60 dark:text-emerald-300'
                            : 'stat-box text-[#5D527C] hover:border-[var(--accent-soft)] hover:text-[#1C1532] dark:text-[#B8AFD1] dark:hover:text-white'
                      }`}
                    >
                      <span>{month.short}</span>
                      {month.isComplete && (
                        <CheckIcon
                          className={`h-3 w-3 ${active ? 'text-white' : 'text-emerald-500 dark:text-emerald-300'}`}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {boxesLoading ? (
              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="skeleton h-5 w-24 rounded-lg" />
                    <div className="skeleton h-3.5 w-24 rounded-lg" />
                  </div>
                  <div className="progress-track mb-3.5 h-[5px] w-full overflow-hidden rounded-full">
                    <div className="skeleton h-full w-full rounded-full" />
                  </div>
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-7 sm:gap-2.5">
                    {SKELETON_TILES.map((idx) => (
                      <div
                        key={idx}
                        style={{ animationDelay: `${(idx % 7) * 60}ms` }}
                        className="skeleton h-[54px] rounded-[14px] border border-[var(--accent-soft)]/10 sm:h-[60px]"
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : visibleMonthSections.length === 0 ? (
              <div className="hero-card flex flex-col items-center justify-center rounded-[20px] px-5 py-10 text-center">
                <p className="text-sm font-semibold text-[#1C1532] dark:text-white">
                  {trimmedQuery
                    ? `No box found for "${trimmedQuery}"`
                    : filterMode === 'saved'
                      ? 'No saved boxes in this view'
                      : 'All boxes in this view are saved!'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setFilterMode('all')
                    setSelectedMonth('all')
                  }}
                  className="stat-box accent-text mt-4 rounded-xl px-4 py-2 text-xs font-semibold transition-colors hover:border-[var(--accent-soft)]"
                >
                  Show all boxes
                </button>
              </div>
            ) : (
              <div className="space-y-7">
                {visibleMonthSections.map((month) => (
                  <section key={month.id} aria-labelledby={`month-heading-${month.id}`}>
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <h2
                          id={`month-heading-${month.id}`}
                          className="text-[18px] font-bold tracking-tight text-[#221E33] dark:text-[#EDEDF4]"
                        >
                          {month.name}
                        </h2>
                        {month.isComplete && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
                            <CheckIcon className="h-2.5 w-2.5" />
                            <span>Done</span>
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[12px] font-semibold tabular-nums ${
                          month.isComplete
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-[#7A7194] dark:text-[#9A90B8]'
                        }`}
                      >
                        {month.savedCount}/{month.days} completed
                      </span>
                    </div>

                    <div className="progress-track mt-2 mb-3.5 h-[5px] w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          month.isComplete
                            ? 'bg-gradient-to-r from-emerald-400 to-emerald-500 shadow-[0_0_10px_rgba(52,211,153,0.55)]'
                            : 'progress-fill'
                        }`}
                        style={{ width: `${month.pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-5 gap-2 sm:grid-cols-7 sm:gap-2.5">
                      {month.visibleBoxes.map((amount) => {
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
                            onClick={() => requestToggleBox(amount)}
                            className={`peso-tile flex h-[54px] flex-col items-center justify-center rounded-[14px] text-[12px] font-semibold tabular-nums select-none sm:h-[60px] ${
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
                    </div>
                  </section>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Fixed Bottom CTA on Mobile & Tablet */}
      <div className="bottom-fade pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-6 pt-8 lg:hidden">
        <div className="mx-auto w-full max-w-[540px] px-4 sm:max-w-[680px] sm:px-6 md:max-w-[820px]">
          <button
            type="button"
            disabled={boxesLoading}
            onClick={openRandomPicker}
            className="cta-btn pointer-events-auto flex w-full items-center justify-center gap-2 rounded-[16px] py-3.5 text-[14px] font-semibold text-white disabled:opacity-60"
          >
            {boxesLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>Syncing boxes...</span>
              </>
            ) : stats.daysLeft === 0 ? (
              <>
                <TrophyIcon />
                <span>Challenge Complete!</span>
              </>
            ) : (
              <>
                <DiceIcon />
                <span>Pick Random Box</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Edit Username Modal */}
      {editUsernameOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-username-title"
          onClick={() => {
            if (!savingUsername) setEditUsernameOpen(false)
          }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hero-card w-full max-w-[340px] rounded-[24px] p-6"
          >
            <h2
              id="edit-username-title"
              className="text-center text-[18px] font-bold text-[#1C1532] dark:text-white"
            >
              Edit Username
            </h2>

            <form onSubmit={handleSaveUsername} className="mt-5 space-y-4">
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                  <UserIcon className="h-[18px] w-[18px]" />
                </span>
                <input
                  type="text"
                  required
                  autoFocus
                  minLength={2}
                  maxLength={24}
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter your username"
                  aria-label="Username"
                  className="auth-input h-[48px] w-full rounded-xl pl-11 pr-4 text-[14px] font-medium placeholder-[#948CAE] outline-none dark:placeholder-[#776D96]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={savingUsername || usernameInput.trim().length < 2}
                  className="cta-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  <CheckIcon className="h-4 w-4" />
                  <span>{savingUsername ? 'Saving...' : 'Save Username'}</span>
                </button>
                <button
                  type="button"
                  disabled={savingUsername}
                  onClick={() => setEditUsernameOpen(false)}
                  className="stat-box w-full rounded-xl py-2.5 text-[12px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] disabled:opacity-50 dark:text-[#DDD6FE]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {confirmSignOut && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-signout-title"
          onClick={() => {
            if (!signingOut) setConfirmSignOut(false)
          }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hero-card w-full max-w-[330px] rounded-[24px] p-6 text-center"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/12 text-red-500 dark:text-red-300">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>

            <h2
              id="confirm-signout-title"
              className="text-[18px] font-bold text-[#1C1532] dark:text-white"
            >
              Log out of Budget365?
            </h2>

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="danger-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold disabled:opacity-60"
              >
                <LogoutIcon className="h-4 w-4" />
                <span>{signingOut ? 'Logging out...' : 'Yes, Logout'}</span>
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setConfirmSignOut(false)}
                className="stat-box w-full rounded-xl py-2.5 text-[12px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] disabled:opacity-50 dark:text-[#DDD6FE]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Box Check / Uncheck Confirmation Modal */}
      {pendingToggle !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-toggle-title"
          onClick={() => setPendingToggle(null)}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hero-card w-full max-w-[330px] rounded-[24px] p-6 text-center"
          >
            <p
              id="confirm-toggle-title"
              className={`text-[12px] font-semibold uppercase tracking-wider ${
                pendingToggle.action === 'save'
                  ? 'accent-text'
                  : 'text-red-500 dark:text-red-400'
              }`}
            >
              {pendingToggle.action === 'save' ? 'Confirm Savings' : 'Remove Saved Box'}
            </p>

            <div className="my-5 flex flex-col items-center">
              <div
                className={`flex h-20 w-20 flex-col items-center justify-center rounded-2xl text-2xl font-extrabold shadow-lg tabular-nums ${
                  pendingToggle.action === 'save'
                    ? 'accent-gradient text-white'
                    : 'border border-red-500/30 bg-red-500/12 text-red-500 dark:text-red-300'
                }`}
              >
                {formatPeso(pendingToggle.amount)}
              </div>

              <h2 className="mt-4 text-[17px] font-bold text-[#1C1532] dark:text-white">
                {pendingToggle.action === 'save'
                  ? `Mark ${formatPeso(pendingToggle.amount)} as saved?`
                  : `Uncheck ${formatPeso(pendingToggle.amount)}?`}
              </h2>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmPendingToggle}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold transition-all active:scale-[0.98] ${
                  pendingToggle.action === 'save' ? 'cta-btn' : 'danger-btn'
                }`}
              >
                {pendingToggle.action === 'save' ? (
                  <>
                    <CheckIcon className="h-4 w-4" />
                    <span>Yes, Mark as Saved</span>
                  </>
                ) : (
                  <>
                    <UndoIcon className="h-4 w-4" />
                    <span>Yes, Uncheck Box</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setPendingToggle(null)}
                className="stat-box w-full rounded-xl py-2.5 text-[12px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] dark:text-[#DDD6FE]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Random Pick Modal */}
      {randomModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="random-pick-title"
          onClick={closeRandomModal}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="hero-card w-full max-w-[340px] rounded-[24px] p-6 text-center"
          >
            <p
              id="random-pick-title"
              className="accent-text text-[12px] font-semibold uppercase tracking-wider"
            >
              {isRolling ? 'Rolling...' : 'Random Box Pick'}
            </p>

            {/* Budget Range Chips */}
            <div className="mt-4 grid grid-cols-4 gap-1.5">
              {RANDOM_RANGES.map((range) => {
                const active = randomRange === range.id
                return (
                  <button
                    key={range.id}
                    type="button"
                    onClick={() => handleChangeRandomRange(range.id)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition-all ${
                      active
                        ? 'accent-pill-active'
                        : 'stat-box text-[#5D527C] hover:border-[var(--accent-soft)] dark:text-[#B8AFD1]'
                    }`}
                  >
                    {range.label}
                  </button>
                )
              })}
            </div>

            <div className="my-5 flex flex-col items-center">
              {randomPick !== null ? (
                <div
                  key={isRolling ? 'rolling' : `landed-${rollLandId}`}
                  className={`accent-gradient flex h-24 w-24 items-center justify-center rounded-2xl text-[26px] font-extrabold text-white tabular-nums select-none ${
                    isRolling ? 'random-tile-rolling opacity-90' : 'random-tile-landed'
                  }`}
                >
                  {formatPeso(randomPick)}
                </div>
              ) : (
                <div className="stat-box flex h-24 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold text-[#70678A] dark:text-[#A89EC4]">
                  All boxes in this range are saved!
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={randomPick === null || isRolling}
                onClick={handleSaveRandomPick}
                className="cta-btn flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold text-white disabled:opacity-45"
              >
                <CheckIcon className="h-4 w-4" />
                <span>{isRolling ? 'Rolling...' : 'Mark as Saved'}</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={randomPick === null || isRolling}
                  onClick={handleRollAgain}
                  className="stat-box flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[12px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] disabled:opacity-45 dark:text-[#DDD6FE]"
                >
                  <RefreshIcon className={isRolling ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
                  <span>Roll Again</span>
                </button>
                <button
                  type="button"
                  onClick={closeRandomModal}
                  className="rounded-xl py-2.5 text-[12px] font-semibold text-[#7A7194] transition-colors hover:text-[#1C1532] dark:text-[#9A90B8] dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Milestone Celebration Modal + Confetti */}
      {milestone && (
        <>
          <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
            {CONFETTI_PIECES.map((piece) => (
              <span
                key={piece.id}
                className="confetti-piece rounded-xs"
                style={{
                  left: piece.left,
                  width: `${piece.width}px`,
                  height: `${piece.height}px`,
                  backgroundColor: piece.color,
                  animationDelay: piece.delay,
                  '--confetti-duration': piece.duration,
                  '--confetti-drift': piece.drift,
                }}
              />
            ))}
          </div>

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="milestone-title"
            onClick={() => setMilestone(null)}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0814]/70 p-5 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="hero-card w-full max-w-[330px] rounded-[24px] p-6 text-center"
            >
              <div className="accent-gradient mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-white">
                <svg
                  className="h-8 w-8"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
              </div>

              <p className="accent-text text-[12px] font-semibold uppercase tracking-wider">
                {milestone.badge}
              </p>
              <h2
                id="milestone-title"
                className="mt-1 text-[22px] font-extrabold tracking-tight text-[#1C1532] dark:text-white"
              >
                {milestone.title}
              </h2>
              <p className="accent-text mt-2 text-lg font-bold tabular-nums">
                {formatPeso(milestone.amount)}
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-[#70678A] tabular-nums dark:text-[#A89EC4]">
                {milestone.subtext}
              </p>

              <button
                type="button"
                onClick={() => setMilestone(null)}
                className="cta-btn mt-6 w-full rounded-xl py-2.5 text-[13px] font-semibold text-white"
              >
                Keep Going
              </button>
            </div>
          </div>
        </>
      )}

      {/* Toast Notification */}
      {toast && (
        <button
          key={toast.id}
          type="button"
          role="status"
          aria-live="polite"
          onClick={() => setToast(null)}
          className={`toast-pop fixed left-1/2 top-20 z-50 w-[min(calc(100vw-2rem),340px)] overflow-hidden rounded-2xl border px-4 py-3 text-left backdrop-blur-xl ${
            toast.type === 'saved'
              ? 'toast-saved-card text-white'
              : toast.type === 'removed'
                ? 'border-red-400/35 bg-[#241322]/95 text-white shadow-[0_14px_34px_-8px_rgba(239,68,68,0.45)]'
                : toast.type === 'error'
                  ? 'border-red-500/45 bg-[#2A1219]/95 text-red-100 shadow-[0_14px_34px_-8px_rgba(239,68,68,0.5)]'
                  : 'border-[var(--accent-soft)]/35 bg-[#1B1330]/95 text-white shadow-xl'
          }`}
        >
          <div className="flex items-center gap-3">
            {toast.type === 'saved' && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-500 text-white shadow-md shadow-emerald-500/35">
                <svg
                  className="h-5 w-5"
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
              </span>
            )}

            {toast.type === 'removed' && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/20 text-red-300 ring-1 ring-red-400/30">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                </svg>
              </span>
            )}

            {toast.type === 'error' && (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/25 text-red-300 ring-1 ring-red-400/35">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4M12 16h.01" />
                </svg>
              </span>
            )}

            <div className="min-w-0 flex-1">
              {toast.type === 'saved' ? (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[17px] font-extrabold tracking-tight text-emerald-300 tabular-nums">
                    +{toast.amount}
                  </span>
                  <span className="text-[14px] font-bold text-white">{toast.title}</span>
                </div>
              ) : (
                <p className="text-[13px] font-bold leading-snug">{toast.title}</p>
              )}
            </div>

            {toast.badge && (
              <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#DDD6FE] tabular-nums">
                {toast.badge}
              </span>
            )}
          </div>

          <div
            className={`toast-timer absolute inset-x-0 bottom-0 h-[3px] ${
              toast.type === 'saved'
                ? 'bg-gradient-to-r from-emerald-400 via-[var(--accent-soft)] to-[var(--accent-from)]'
                : toast.type === 'removed' || toast.type === 'error'
                  ? 'bg-red-400'
                  : 'bg-[var(--accent-soft)]'
            }`}
          />
        </button>
      )}
    </div>
  )
}
