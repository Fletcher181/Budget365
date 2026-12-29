import { useState } from 'react'
import { supabase } from '../lib/supabase'
import ThemeToggle from './ThemeToggle'

export default function Auth({ darkMode, onToggleTheme }) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!supabase) return

    setLoading(true)
    setError('')
    setMessage('')

    const trimmedEmail = email.trim()

    const { data, error: authError } = isSignUp
      ? await supabase.auth.signUp({ email: trimmedEmail, password })
      : await supabase.auth.signInWithPassword({ email: trimmedEmail, password })

    if (authError) {
      setError(authError.message)
    } else if (isSignUp && !data.session) {
      setMessage('Account created! Check your email to confirm, then sign in.')
    }

    setLoading(false)
  }

  return (
    <div className="app-bg min-h-screen text-[#1C1532] dark:text-[#F7F5FF]">
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col px-5 pt-6 pb-10">
        <header className="relative mb-6 flex h-10 items-center justify-center">
          <span className="text-[17px] font-semibold tracking-tight">365 Peso Challenge</span>
          <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} className="absolute right-0" />
        </header>

        <div className="my-auto">
          <section className="hero-card w-full rounded-[24px] p-6">
            <h1 className="text-center text-xl font-bold tracking-tight text-[#1C1532] dark:text-white">
              {isSignUp ? 'Create Account' : 'Welcome Back'}
            </h1>
            <p className="mt-1 text-center text-xs text-[#70678A] dark:text-[#A89EC4]">
              {isSignUp
                ? 'Start tracking your ₱66,795 savings goal'
                : 'Sign in to access your savings board'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-3">
              <div>
                <label htmlFor="auth-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="stat-box w-full rounded-xl px-4 py-3 text-sm text-[#1C1532] placeholder-[#8E86A8] outline-none transition-colors focus:border-[#8B5CF6] dark:text-white dark:placeholder-[#8379A3]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="sr-only">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder="Password (min. 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="stat-box w-full rounded-xl px-4 py-3 text-sm text-[#1C1532] placeholder-[#8E86A8] outline-none transition-colors focus:border-[#8B5CF6] dark:text-white dark:placeholder-[#8379A3]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              {message && (
                <p
                  role="status"
                  className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/10 px-3 py-2 text-xs font-medium text-[#6D28D9] dark:text-[#C4B5FD]"
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-btn w-full rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setIsSignUp((prev) => !prev)
                setError('')
                setMessage('')
              }}
              className="mt-4 w-full text-center text-xs font-medium text-[#7C3AED] hover:underline dark:text-[#A78BFA]"
            >
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Create Account"}
            </button>
          </section>
        </div>
      </div>
    </div>
  )
}
