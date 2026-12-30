export const ACCENT_STORAGE_KEY = 'budget365_accent'
export const DEFAULT_ACCENT = 'violet'

export const ACCENT_THEMES = [
  {
    id: 'violet',
    name: 'Violet',
    from: '#8E54F8',
    to: '#7C3AED',
    darkBg: '#0b0814',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    from: '#10B981',
    to: '#059669',
    darkBg: '#071310',
  },
  {
    id: 'blue',
    name: 'Ocean',
    from: '#3B82F6',
    to: '#2563EB',
    darkBg: '#070D19',
  },
  {
    id: 'rose',
    name: 'Rose',
    from: '#F43F5E',
    to: '#E11D48',
    darkBg: '#15080E',
  },
  {
    id: 'amber',
    name: 'Amber',
    from: '#F59E0B',
    to: '#D97706',
    darkBg: '#140E07',
  },
  {
    id: 'cyan',
    name: 'Cyan',
    from: '#06B6D4',
    to: '#0891B2',
    darkBg: '#071216',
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
