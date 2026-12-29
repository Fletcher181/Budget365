import { createClient } from '@supabase/supabase-js'

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

const PLACEHOLDER_PATTERN = /(your[-_]|placeholder|example|changeme|<.*>)/i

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

export const supabaseConfigError = getConfigError(rawUrl, rawAnonKey)
export const isSupabaseConfigured = supabaseConfigError === null

export const supabase = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey)
  : null
