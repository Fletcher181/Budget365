import { createClient } from '@supabase/supabase-js'

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

const PLACEHOLDER_PATTERN = /(your[-_]|placeholder|example|changeme|<.*>)/i
const REMEMBER_ME_KEY = 'budget365_remember_me'
const SAVED_EMAIL_KEY = 'budget365_saved_email'

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function getConfigError(url, anonKey) {
  if (!url || !anonKey) {
    return 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local.'
  }
  if (PLACEHOLDER_PATTERN.test(url) || PLACEHOLDER_PATTERN.test(anonKey)) {
    return 'Replace placeholder values in .env.local with your actual Supabase project URL and anon key.'
  }
  if (!isValidHttpUrl(url)) {
    return 'VITE_SUPABASE_URL must be a valid https:// Supabase project URL.'
  }
  return null
}

export function getRememberMePreference() {
  try {
    return localStorage.getItem(REMEMBER_ME_KEY) !== 'false'
  } catch {
    return true
  }
}

export function setRememberMePreference(remember) {
  try {
    localStorage.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false')
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getSavedEmail() {
  try {
    return localStorage.getItem(SAVED_EMAIL_KEY) ?? ''
  } catch {
    return ''
  }
}

export function setSavedEmail(email) {
  try {
    if (email) {
      localStorage.setItem(SAVED_EMAIL_KEY, email)
    } else {
      localStorage.removeItem(SAVED_EMAIL_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Custom Supabase auth storage adapter that respects "Remember me":
 * - When enabled: persists session in localStorage across browser restarts.
 * - When disabled: stores session in sessionStorage only for the current browser session.
 */
const hybridAuthStorage = {
  getItem(key) {
    try {
      const preferLocal = getRememberMePreference()
      const primary = preferLocal ? window.localStorage : window.sessionStorage
      const secondary = preferLocal ? window.sessionStorage : window.localStorage
      return primary.getItem(key) ?? secondary.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key, value) {
    try {
      const preferLocal = getRememberMePreference()
      if (preferLocal) {
        window.localStorage.setItem(key, value)
        window.sessionStorage.removeItem(key)
      } else {
        window.sessionStorage.setItem(key, value)
        window.localStorage.removeItem(key)
      }
    } catch {
      // Ignore storage errors
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    } catch {
      // Ignore storage errors
    }
  },
}

export const supabaseConfigError = getConfigError(rawUrl, rawAnonKey)
export const isSupabaseConfigured = supabaseConfigError === null

export const supabase = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        storage: hybridAuthStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
