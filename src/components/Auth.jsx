import { useEffect, useMemo, useState } from 'react'
import {
  getRememberMePreference,
  getSavedEmail,
  setRememberMePreference,
  setSavedEmail,
  supabase,
} from '../lib/supabase'
import ThemeToggle from './ThemeToggle'

function formatAuthError(errorObj) {
  const msg = errorObj?.message ?? 'Something went wrong. Please try again.'
  const lower = msg.toLowerCase()
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many emails sent recently. Please try again in a few minutes.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Invalid credentials. Try again.'
  }
  return msg
}

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: '' }
  if (password.length < 6) {
    return { score: 1, label: 'At least 6 characters', color: 'bg-red-400' }
  }
  let score = 1
  if (password.length >= 8) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1

  if (score <= 2) return { score: 2, label: 'Fair', color: 'bg-amber-400' }
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[var(--accent-from)]' }
  return { score: 4, label: 'Strong', color: 'bg-emerald-400' }
}

function UserFieldIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function MailIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

function LockIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

function ShieldCheckIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function LoginArrowIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  )
}

function UserPlusIcon({ className = 'h-[18px] w-[18px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  )
}

function SendIcon({ className = 'h-[17px] w-[17px]' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" />
      <path d="m21.854 2.147-10.94 10.939" />
    </svg>
  )
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg
        className="h-[18px] w-[18px]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    )
  }
  return (
    <svg
      className="h-[18px] w-[18px]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  )
}

function Spinner() {
  return (
    <svg
      className="h-[18px] w-[18px] animate-spin text-white"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

export default function Auth({
  darkMode,
  onToggleTheme,
  isRecovery = false,
  onRecoveryComplete,
}) {
  const [view, setView] = useState(isRecovery ? 'recovery' : 'signin')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState(() => getSavedEmail())
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(() => getRememberMePreference())
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  // Resend cooldown countdown
  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1)
    }, 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  // Auto-dismiss error messages after 3.5 seconds (keep unconfirmed-email resend prompt visible)
  useEffect(() => {
    if (!error || unconfirmedEmail) return
    const timer = setTimeout(() => {
      setError('')
    }, 3500)
    return () => clearTimeout(timer)
  }, [error, unconfirmedEmail])

  // Auto-dismiss status messages after 4 seconds
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => {
      setMessage('')
    }, 4000)
    return () => clearTimeout(timer)
  }, [message])

  const passwordStrength = useMemo(() => getPasswordStrength(password), [password])
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword

  function switchView(nextView) {
    setView(nextView)
    setError('')
    setMessage('')
    setUnconfirmedEmail('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  async function handleSignIn(e) {
    e.preventDefault()
    if (!supabase) return

    const trimmedEmail = email.trim()
    setLoading(true)
    setError('')
    setMessage('')
    setUnconfirmedEmail('')

    setRememberMePreference(rememberMe)
    setSavedEmail(rememberMe ? trimmedEmail : '')

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    })

    if (authError) {
      if (authError.message.toLowerCase().includes('email not confirmed')) {
        setError('Your email is not confirmed yet. Check your inbox or resend the link below.')
        setUnconfirmedEmail(trimmedEmail)
      } else {
        setError(formatAuthError(authError))
      }
    }

    setLoading(false)
  }

  async function handleSignUp(e) {
    e.preventDefault()
    if (!supabase) return

    const trimmedUsername = username.trim()
    const trimmedEmail = email.trim()
    setError('')
    setMessage('')

    if (trimmedUsername.length < 2) {
      setError('Username must be at least 2 characters long.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.')
      return
    }

    setLoading(true)
    setRememberMePreference(true)
    setSavedEmail(trimmedEmail)

    const { data, error: authError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          username: trimmedUsername,
        },
      },
    })

    if (authError) {
      setError(formatAuthError(authError))
    } else if (data?.user?.identities && data.user.identities.length === 0) {
      setError('An account with this email already exists. Try logging in instead.')
    } else if (!data.session) {
      setView('verify')
      setResendCooldown(60)
      setPassword('')
      setConfirmPassword('')
    }

    setLoading(false)
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    if (!supabase) return

    const trimmedEmail = email.trim()
    setLoading(true)
    setError('')
    setMessage('')

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: window.location.origin,
    })

    if (resetError) {
      setError(formatAuthError(resetError))
    } else {
      setView('reset-sent')
      setResendCooldown(60)
    }

    setLoading(false)
  }

  async function handleUpdatePassword(e) {
    e.preventDefault()
    if (!supabase) return

    setError('')
    setMessage('')

    if (password.length < 6) {
      setError('New password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.')
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    setLoading(false)
    if (onRecoveryComplete) {
      onRecoveryComplete()
    }
  }

  async function handleResendConfirmation(targetEmail) {
    if (!supabase || !targetEmail || resendCooldown > 0) return

    setResending(true)
    setError('')
    setMessage('')

    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: targetEmail,
      options: {
        emailRedirectTo: window.location.origin,
      },
    })

    if (resendError) {
      setError(formatAuthError(resendError))
    } else {
      setMessage('A fresh confirmation link has been sent to your inbox.')
      setResendCooldown(60)
    }

    setResending(false)
  }

  async function handleResendReset() {
    if (!supabase || !email.trim() || resendCooldown > 0) return

    setResending(true)
    setError('')
    setMessage('')

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })

    if (resetError) {
      setError(formatAuthError(resetError))
    } else {
      setMessage('Password reset link resent. Check your inbox and spam folder.')
      setResendCooldown(60)
    }

    setResending(false)
  }

  return (
    <div className="app-bg flex min-h-screen flex-col text-[#221E33] dark:text-[#EDEDF4]">
      {/* Sticky Website Navbar */}
      <nav aria-label="Main navigation" className="navbar-glass sticky top-0 z-30 w-full">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="accent-gradient flex h-9 w-9 items-center justify-center rounded-xl text-[15px] font-extrabold text-white">
              ₱
            </span>
            <span>
              <span className="block text-[15px] font-bold leading-tight tracking-tight text-[#1C1532] sm:text-[16px] dark:text-white">
                Budget365
              </span>
              <span className="hidden text-[11px] font-medium leading-tight text-[#70678A] sm:block dark:text-[#A89EC4]">
                365 Peso Challenge
              </span>
            </span>
          </div>
          <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />
        </div>
      </nav>

      {/* Main Centered Split-Card Auth Container */}
      <main className="mx-auto flex w-full max-w-[940px] flex-1 items-center justify-center px-4 py-7 sm:px-6 sm:py-10">
        {/* Subtle Razor-Thin Outer Rim */}
        <div className="auth-shell w-full rounded-[26px] p-[3px]">
          <div className="auth-form-panel relative grid overflow-hidden rounded-[23px] md:grid-cols-[0.98fr_1.02fr]">
            {/* Left Visual Hero Panel (blends naturally into the right form panel) */}
            <aside className="relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-[#161322] p-6 pb-8 sm:min-h-[280px] sm:p-7 md:min-h-[560px] md:p-8">
              <img
                src="/login-hero.jpg"
                alt="Budget365 portrait"
                className="absolute inset-0 h-full w-full object-cover object-[40%_22%]"
              />

              {/* Harmonious Theme Tint & Bottom Scrim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -top-16 h-60 w-60 rounded-full opacity-35 blur-3xl"
                style={{ background: 'var(--accent-to)' }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#12101B]/88 via-[#12101B]/30 to-[#12101B]/12"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#12101B]/65 via-[#12101B]/10 to-transparent"
              />

              {/* Natural Seam Blend into Form Panel */}
              <div
                aria-hidden="true"
                className="auth-seam-fade-x pointer-events-none absolute inset-y-0 right-0 hidden w-24 md:block"
              />
              <div
                aria-hidden="true"
                className="auth-seam-fade-y pointer-events-none absolute inset-x-0 bottom-0 h-16 md:hidden"
              />

              {/* Bottom-Left Editorial Copy */}
              <div className="relative z-10">
                <span className="accent-gradient mb-3 inline-flex h-8 w-8 items-center justify-center rounded-xl text-sm font-extrabold text-[#F6F6FA]">
                  ₱
                </span>

                <p className="text-[28px] font-extrabold leading-[1.0] tracking-tight text-[#F6F6FA] drop-shadow-sm sm:text-[32px] md:text-[38px]">
                  Gang
                  <br />
                  Kapatid
                  <br />
                  Lang
                </p>

                <p className="mt-2.5 max-w-[270px] text-[12px] leading-relaxed text-[#DDDCE8] md:text-[13px]">
                  OK lang kahit kapatid lang tingin niya sa akin, basta pag-ipon na!
                </p>

                <div aria-hidden="true" className="mt-4 flex items-center gap-1.5">
                  <span className="h-[3px] w-7 rounded-full bg-[#F6F6FA]" />
                  <span className="h-[3px] w-5 rounded-full bg-[#F6F6FA]/35" />
                  <span className="h-[3px] w-5 rounded-full bg-[#F6F6FA]/35" />
                </div>
              </div>
            </aside>

            {/* Right Form Panel (solid opaque, seamless transition) */}
            <div className="auth-form-panel relative z-10 flex flex-col justify-center p-6 sm:p-8 lg:p-10">
        {/* SIGN IN VIEW */}
        {view === 'signin' && (
          <section className="w-full">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#221E33] sm:text-[32px] dark:text-[#EDEDF4]">
              Login to Budget365
            </h1>
            <p className="mt-2 text-[15px] text-[#70678A] dark:text-[#A89EC4]">
              Sign in to your 365 Peso Challenge space.
            </p>

            <form onSubmit={handleSignIn} className="mt-8 space-y-5">
              {/* Email */}
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <MailIcon />
                  </span>
                  <input
                    id="signin-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signin-password"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <LockIcon />
                  </span>
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#847A9E] transition-colors hover:text-[#1C1532] dark:text-[#8E84AD] dark:hover:text-white"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>

                {/* Remember Me + Forgot Password Row */}
                <div className="mt-3 flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5 select-none">
                    <span className="relative flex items-center justify-center">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="accent-checkbox peer h-4 w-4 cursor-pointer appearance-none rounded-[5px] bg-transparent transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-soft)]"
                      />
                      <svg
                        className="pointer-events-none absolute h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                    <span className="text-[13px] font-medium text-[#5A4F7A] dark:text-[#B8AFD1]">
                      Remember me
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => switchView('forgot')}
                    className="accent-text text-[13px] font-medium transition-colors hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
                >
                  <p>{error}</p>
                  {unconfirmedEmail && (
                    <button
                      type="button"
                      disabled={resending || resendCooldown > 0}
                      onClick={() => handleResendConfirmation(unconfirmedEmail)}
                      className="accent-text mt-2 inline-flex items-center font-semibold underline hover:no-underline disabled:opacity-50"
                    >
                      {resending
                        ? 'Sending...'
                        : resendCooldown > 0
                          ? `Resend link in ${resendCooldown}s`
                          : 'Resend confirmation email'}
                    </button>
                  )}
                </div>
              )}

              {message && (
                <p
                  role="status"
                  className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-300"
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-btn mt-2 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold text-white disabled:opacity-60 sm:h-[52px]"
              >
                {loading ? <Spinner /> : <LoginArrowIcon />}
                <span>{loading ? 'Logging in...' : 'Login'}</span>
              </button>
            </form>

            <p className="mt-7 text-center text-[13px] text-[#70678A] dark:text-[#A89EC4]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="accent-text font-semibold hover:underline"
              >
                Create Account
              </button>
            </p>
          </section>
        )}

        {/* SIGN UP VIEW */}
        {view === 'signup' && (
          <section className="w-full">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#221E33] sm:text-[32px] dark:text-[#EDEDF4]">
              Create Account
            </h1>
            <p className="mt-2 text-[15px] text-[#70678A] dark:text-[#A89EC4]">
              Start tracking ₱1 to ₱365 and reach ₱66,795.
            </p>

            <form onSubmit={handleSignUp} className="mt-8 space-y-5">
              {/* Username */}
              <div>
                <label
                  htmlFor="signup-username"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <UserFieldIcon />
                  </span>
                  <input
                    id="signup-username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    autoComplete="username"
                    placeholder="Choose a username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <MailIcon />
                  </span>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <LockIcon />
                  </span>
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Create a password (min. 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#847A9E] transition-colors hover:text-[#1C1532] dark:text-[#8E84AD] dark:hover:text-white"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="mt-2.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= level
                              ? passwordStrength.color
                              : 'bg-[#E5DFF5] dark:bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1.5 text-[12px] font-medium text-[#7A7194] dark:text-[#9A90B8]">
                      Password strength:{' '}
                      <span className="text-[#1C1532] dark:text-white">
                        {passwordStrength.label}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="signup-confirm-password"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <ShieldCheckIcon />
                  </span>
                  <input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`auth-input h-[50px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96] ${
                      passwordsMismatch
                        ? '!border-red-400/80'
                        : passwordsMatch
                          ? '!border-emerald-400/70'
                          : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#847A9E] transition-colors hover:text-[#1C1532] dark:text-[#8E84AD] dark:hover:text-white"
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </div>
                {passwordsMismatch && (
                  <p className="mt-1.5 text-[12px] font-medium text-red-500 dark:text-red-300">
                    Passwords do not match
                  </p>
                )}
                {passwordsMatch && (
                  <p className="mt-1.5 text-[12px] font-medium text-emerald-600 dark:text-emerald-300">
                    Passwords match
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || passwordsMismatch}
                className="cta-btn mt-2 flex h-[50px] w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold text-white disabled:opacity-60 sm:h-[52px]"
              >
                {loading ? <Spinner /> : <UserPlusIcon />}
                <span>{loading ? 'Creating account...' : 'Create Account'}</span>
              </button>
            </form>

            <p className="mt-7 text-center text-[13px] text-[#70678A] dark:text-[#A89EC4]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="accent-text font-semibold hover:underline"
              >
                Login
              </button>
            </p>
          </section>
        )}

        {/* EMAIL CONFIRMATION SENT VIEW */}
        {view === 'verify' && (
          <div className="w-full py-4 text-center">
            <div className="accent-badge-soft mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ring-[var(--accent-soft)]/35">
              <MailIcon className="h-7 w-7" />
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1532] dark:text-white">
              Check your email
            </h1>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[#70678A] dark:text-[#A89EC4]">
              We sent a confirmation link to{' '}
              <span className="font-semibold text-[#1C1532] dark:text-white">{email}</span>. Click
              the link in your inbox to activate your account.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-300"
              >
                {message}
              </p>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="cta-btn flex h-[48px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-bold text-white"
              >
                <LoginArrowIcon />
                <span>Back to Login</span>
              </button>
              <button
                type="button"
                disabled={resending || resendCooldown > 0}
                onClick={() => handleResendConfirmation(email.trim())}
                className="stat-box h-[46px] w-full rounded-xl text-[13px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] disabled:opacity-50 dark:text-[#DDD6FE]"
              >
                {resending
                  ? 'Resending...'
                  : resendCooldown > 0
                    ? `Resend email in ${resendCooldown}s`
                    : 'Resend confirmation email'}
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {view === 'forgot' && (
          <section className="w-full">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-[#221E33] sm:text-[30px] dark:text-[#EDEDF4]">
              Reset Password
            </h1>
            <p className="mt-2 text-[15px] text-[#70678A] dark:text-[#A89EC4]">
              Enter your email and we&apos;ll send you a reset link.
            </p>

            <form onSubmit={handleForgotPassword} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <MailIcon />
                  </span>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-btn flex h-[50px] w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold text-white disabled:opacity-60 sm:h-[52px]"
              >
                {loading ? <Spinner /> : <SendIcon />}
                <span>{loading ? 'Sending link...' : 'Send Reset Link'}</span>
              </button>
            </form>

            <p className="mt-7 text-center text-[13px] text-[#70678A] dark:text-[#A89EC4]">
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="accent-text font-semibold hover:underline"
              >
                Back to Login
              </button>
            </p>
          </section>
        )}

        {/* RESET LINK SENT VIEW */}
        {view === 'reset-sent' && (
          <div className="w-full py-4 text-center">
            <div className="accent-badge-soft mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ring-[var(--accent-soft)]/35">
              <SendIcon className="h-6 w-6" />
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1532] dark:text-white">
              Reset link sent
            </h1>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[#70678A] dark:text-[#A89EC4]">
              If an account exists for{' '}
              <span className="font-semibold text-[#1C1532] dark:text-white">{email}</span>, we sent
              instructions to reset your password.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[13px] font-medium text-emerald-700 dark:text-emerald-300"
              >
                {message}
              </p>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="cta-btn flex h-[48px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-bold text-white"
              >
                <LoginArrowIcon />
                <span>Back to Login</span>
              </button>
              <button
                type="button"
                disabled={resending || resendCooldown > 0}
                onClick={handleResendReset}
                className="stat-box h-[46px] w-full rounded-xl text-[13px] font-semibold text-[#4C3F6B] transition-colors hover:border-[var(--accent-soft)] disabled:opacity-50 dark:text-[#DDD6FE]"
              >
                {resending
                  ? 'Resending...'
                  : resendCooldown > 0
                    ? `Resend link in ${resendCooldown}s`
                    : 'Resend reset email'}
              </button>
            </div>
          </div>
        )}

        {/* PASSWORD RECOVERY VIEW */}
        {view === 'recovery' && (
          <section className="w-full">
            <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-[#221E33] sm:text-[30px] dark:text-[#EDEDF4]">
              New Password
            </h1>
            <p className="mt-2 text-[15px] text-[#70678A] dark:text-[#A89EC4]">
              Choose a strong new password for your account.
            </p>

            <form onSubmit={handleUpdatePassword} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="recovery-password"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  New Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <LockIcon />
                  </span>
                  <input
                    id="recovery-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Enter new password (min. 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input h-[50px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#847A9E] transition-colors hover:text-[#1C1532] dark:text-[#8E84AD] dark:hover:text-white"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="recovery-confirm-password"
                  className="mb-2 block text-[13px] font-semibold text-[#2E2447] dark:text-[#E5E0F5]"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#847A9E] dark:text-[#8E84AD]">
                    <ShieldCheckIcon />
                  </span>
                  <input
                    id="recovery-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`auth-input h-[50px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#948CAE] outline-none sm:h-[52px] dark:placeholder-[#776D96] ${
                      passwordsMismatch
                        ? '!border-red-400/80'
                        : passwordsMatch
                          ? '!border-emerald-400/70'
                          : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#847A9E] transition-colors hover:text-[#1C1532] dark:text-[#8E84AD] dark:hover:text-white"
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </div>
                {passwordsMismatch && (
                  <p className="mt-1.5 text-[12px] font-medium text-red-500 dark:text-red-300">
                    Passwords do not match
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] font-medium text-red-600 dark:text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || passwordsMismatch}
                className="cta-btn flex h-[50px] w-full items-center justify-center gap-2.5 rounded-xl text-[15px] font-bold text-white disabled:opacity-60 sm:h-[52px]"
              >
                {loading ? <Spinner /> : <ShieldCheckIcon />}
                <span>{loading ? 'Updating password...' : 'Update Password'}</span>
              </button>
            </form>
          </section>
        )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
