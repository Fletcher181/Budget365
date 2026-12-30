export const ACCENT_STORAGE_KEY = 'budget365_accent'
export const DEFAULT_ACCENT = 'violet'

export const ACCENT_THEMES = [
  {
    id: 'violet',
    name: 'Violet',
    from: '#855EEB',
    to: '#6D45D6',
    darkBg: '#13111c',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    from: '#2FA67E',
    to: '#1F8764',
    darkBg: '#111917',
  },
  {
    id: 'blue',
    name: 'Ocean',
    from: '#447EE0',
    to: '#2C63C4',
    darkBg: '#111622',
  },
  {
    id: 'rose',
    name: 'Rose',
    from: '#E34F6D',
    to: '#C73654',
    darkBg: '#1a1216',
  },
  {
    id: 'amber',
    name: 'Amber',
    from: '#E39A30',
    to: '#C47B18',
    darkBg: '#191510',
  },
  {
    id: 'cyan',
    name: 'Cyan',
    from: '#2BA3B8',
    to: '#1A8499',
    darkBg: '#11181c',
  },
]

const VALID_ACCENT_IDS = new Set(ACCENT_THEMES.map((t) => t.id))

export function normalizeAccent(accentId) {
  return accentId && VALID_ACCENT_IDS.has(accentId) ? accentId : DEFAULT_ACCENT
}

export function getInitialAccent() {
  try {
    return normalizeAccent(localStorage.getItem(ACCENT_STORAGE_KEY))
  } catch {
    return DEFAULT_ACCENT
  }
}

export function getUserCachedAccent(userId) {
  if (!userId) return DEFAULT_ACCENT
  try {
    return normalizeAccent(localStorage.getItem(`${ACCENT_STORAGE_KEY}_${userId}`))
  } catch {
    return DEFAULT_ACCENT
  }
}

export function resolveSessionAccent(session) {
  if (!session?.user) return DEFAULT_ACCENT
  const metaAccent = session.user.user_metadata?.accent_theme
  if (metaAccent && VALID_ACCENT_IDS.has(metaAccent)) {
    return metaAccent
  }
  return getUserCachedAccent(session.user.id)
}

export function applyAccentTheme(accentId, userId = null) {
  const safeId = normalizeAccent(accentId)
  document.documentElement.dataset.accent = safeId
  try {
    if (userId) {
      localStorage.setItem(`${ACCENT_STORAGE_KEY}_${userId}`, safeId)
      localStorage.setItem(ACCENT_STORAGE_KEY, safeId)
    } else {
      localStorage.removeItem(ACCENT_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
