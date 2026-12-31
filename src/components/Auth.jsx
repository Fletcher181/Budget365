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
    <div className="app-bg flex min-h-screen flex-col text-[#221F30] dark:text-[#ECEBF2]">
      {/* Sticky Website Navbar */}
      <nav aria-label="Main navigation" className="navbar-glass sticky top-0 z-30 w-full">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.jpg"
              alt="Budget365 logo"
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
            <span>
              <span className="block text-[15px] font-bold leading-tight tracking-tight text-[#221F30] sm:text-[16px] dark:text-[#ECEBF2]">
                Budget365
              </span>
              <span className="hidden text-[11px] font-medium leading-tight text-[#69647C] sm:block dark:text-[#9993AD]">
                365 Peso Challenge
              </span>
            </span>
          </div>
          <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />
        </div>
      </nav>

      {/* Main Centered Split-Card Auth Container */}
      <main className="mx-auto flex w-full max-w-[920px] flex-1 items-center justify-center px-4 py-7 sm:px-6 sm:py-10">
        <div className="auth-shell w-full overflow-hidden rounded-2xl">
          <div className="auth-form-panel relative grid md:grid-cols-[0.98fr_1.02fr]">
            {/* Left Visual Hero Panel (blends naturally into the right form panel) */}
            <aside className="relative flex min-h-[240px] flex-col justify-end overflow-hidden bg-[#181521] p-6 pb-8 sm:min-h-[280px] sm:p-7 md:min-h-[540px] md:p-8">
              <img
                src="/login-hero.jpg"
                alt="Budget365 portrait"
                className="absolute inset-0 h-full w-full object-cover object-[40%_22%]"
              />

              {/* Functional Contrast Scrim for Text Legibility */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14121B]/90 via-[#14121B]/32 to-[#14121B]/12"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#14121B]/65 via-[#14121B]/12 to-transparent"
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
                <p className="text-[28px] font-bold leading-[1.02] tracking-tight text-[#F6F6FA] sm:text-[32px] md:text-[38px]">
                  Gang
                  <br />
                  Kapatid
                  <br />
                  Lang
                </p>

                <p className="mt-2.5 max-w-[270px] text-[12px] leading-relaxed text-[#DCD9E6] md:text-[13px]">
                  OK lang kahit kapatid lang tingin niya sa akin, basta pag-ipon na!
                </p>
              </div>
            </aside>

            {/* Right Form Panel (solid opaque, seamless transition) */}
            <div className="auth-form-panel relative z-10 flex flex-col justify-center p-6 sm:p-8 lg:p-10">
        {/* SIGN IN VIEW */}
        {view === 'signin' && (
          <section className="w-full">
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#221F30] sm:text-[30px] dark:text-[#ECEBF2]">
              Login to Budget365
            </h1>
            <p className="mt-1.5 text-[14px] text-[#69647C] dark:text-[#9993AD]">
              Sign in to your account.
            </p>

            <form onSubmit={handleSignIn} className="mt-7 space-y-4">
              {/* Email */}
              <div>
                <label
                  htmlFor="signin-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signin-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#69647C] transition-colors hover:text-[#221F30] dark:text-[#8E88A3] dark:hover:text-[#ECEBF2]"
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
                        className="accent-checkbox peer h-4 w-4 cursor-pointer appearance-none rounded-[5px] bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-soft)]"
                      />
                      <svg
                        className="pointer-events-none absolute h-3 w-3 text-[#F6F6FA] opacity-0 transition-opacity peer-checked:opacity-100"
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
                    <span className="text-[13px] font-medium text-[#5D5674] dark:text-[#AAA4BE]">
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
                  className="rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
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
                  className="rounded-xl border border-[#2FA67E]/30 bg-[#2FA67E]/10 px-4 py-3 text-[13px] font-medium text-[#1E7C5D] dark:text-[#6AD1AC]"
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-btn mt-2 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold disabled:opacity-55 sm:h-[48px]"
              >
                {loading ? <Spinner /> : <LoginArrowIcon />}
                <span>{loading ? 'Logging in...' : 'Login'}</span>
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#69647C] dark:text-[#9993AD]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchView('signup')}
                className="accent-text font-semibold hover:underline"
              >
                Create account
              </button>
            </p>
          </section>
        )}

        {/* SIGN UP VIEW */}
        {view === 'signup' && (
          <section className="w-full">
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#221F30] sm:text-[30px] dark:text-[#ECEBF2]">
              Create account
            </h1>
            <p className="mt-1.5 text-[14px] text-[#69647C] tabular-nums dark:text-[#9993AD]">
              Track ₱1 to ₱365 toward ₱66,795.
            </p>

            <form onSubmit={handleSignUp} className="mt-6 space-y-4">
              {/* Username */}
              <div>
                <label
                  htmlFor="signup-username"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="signup-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
                    <LockIcon />
                  </span>
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#69647C] transition-colors hover:text-[#221F30] dark:text-[#8E88A3] dark:hover:text-[#ECEBF2]"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="mt-2">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= level
                              ? passwordStrength.color
                              : 'bg-[#E1DFEC] dark:bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] font-medium text-[#69647C] dark:text-[#9993AD]">
                      Strength:{' '}
                      <span className="text-[#221F30] dark:text-[#ECEBF2]">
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
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
                    <ShieldCheckIcon />
                  </span>
                  <input
                    id="signup-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`auth-input h-[46px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F] ${
                      passwordsMismatch
                        ? '!border-[#C73C50]/80'
                        : passwordsMatch
                          ? '!border-[#2FA67E]/75'
                          : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#69647C] transition-colors hover:text-[#221F30] dark:text-[#8E88A3] dark:hover:text-[#ECEBF2]"
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </div>
                {passwordsMismatch && (
                  <p className="mt-1 text-[12px] font-medium text-[#C73C50] dark:text-[#EC8C9B]">
                    Passwords do not match
                  </p>
                )}
                {passwordsMatch && (
                  <p className="mt-1 text-[12px] font-medium text-[#1E7C5D] dark:text-[#6AD1AC]">
                    Passwords match
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || passwordsMismatch}
                className="cta-btn mt-2 flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold disabled:opacity-55 sm:h-[48px]"
              >
                {loading ? <Spinner /> : <UserPlusIcon />}
                <span>{loading ? 'Creating account...' : 'Create account'}</span>
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#69647C] dark:text-[#9993AD]">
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
            <div className="accent-badge-soft mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl">
              <MailIcon className="h-6 w-6" />
            </div>

            <h1 className="text-[22px] font-bold tracking-tight text-[#221F30] dark:text-[#ECEBF2]">
              Check your email
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#69647C] dark:text-[#9993AD]">
              Confirmation link sent to{' '}
              <span className="font-semibold text-[#221F30] dark:text-[#ECEBF2]">{email}</span>.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-[#2FA67E]/30 bg-[#2FA67E]/10 px-4 py-3 text-[13px] font-medium text-[#1E7C5D] dark:text-[#6AD1AC]"
              >
                {message}
              </p>
            )}

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="cta-btn flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold"
              >
                <LoginArrowIcon />
                <span>Back to login</span>
              </button>
              <button
                type="button"
                disabled={resending || resendCooldown > 0}
                onClick={() => handleResendConfirmation(email.trim())}
                className="stat-box h-[44px] w-full rounded-xl text-[13px] font-semibold text-[#463F5D] transition-colors disabled:opacity-50 dark:text-[#D9D6E8]"
              >
                {resending
                  ? 'Resending...'
                  : resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : 'Resend email'}
              </button>
            </div>
          </div>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {view === 'forgot' && (
          <section className="w-full">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-[#221F30] sm:text-[28px] dark:text-[#ECEBF2]">
              Reset password
            </h1>
            <p className="mt-1.5 text-[14px] text-[#69647C] dark:text-[#9993AD]">
              Enter your email to receive a reset link.
            </p>

            <form onSubmit={handleForgotPassword} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Email
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-4 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cta-btn flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold disabled:opacity-55 sm:h-[48px]"
              >
                {loading ? <Spinner /> : <SendIcon />}
                <span>{loading ? 'Sending...' : 'Send reset link'}</span>
              </button>
            </form>

            <p className="mt-6 text-center text-[13px] text-[#69647C] dark:text-[#9993AD]">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="accent-text font-semibold hover:underline"
              >
                Back to login
              </button>
            </p>
          </section>
        )}

        {/* RESET LINK SENT VIEW */}
        {view === 'reset-sent' && (
          <div className="w-full py-4 text-center">
            <div className="accent-badge-soft mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl">
              <SendIcon className="h-5 w-5" />
            </div>

            <h1 className="text-[22px] font-bold tracking-tight text-[#221F30] dark:text-[#ECEBF2]">
              Reset link sent
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[#69647C] dark:text-[#9993AD]">
              If an account exists for{' '}
              <span className="font-semibold text-[#221F30] dark:text-[#ECEBF2]">{email}</span>, a
              reset link is on its way.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-[#2FA67E]/30 bg-[#2FA67E]/10 px-4 py-3 text-[13px] font-medium text-[#1E7C5D] dark:text-[#6AD1AC]"
              >
                {message}
              </p>
            )}

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={() => switchView('signin')}
                className="cta-btn flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold"
              >
                <LoginArrowIcon />
                <span>Back to login</span>
              </button>
              <button
                type="button"
                disabled={resending || resendCooldown > 0}
                onClick={handleResendReset}
                className="stat-box h-[44px] w-full rounded-xl text-[13px] font-semibold text-[#463F5D] transition-colors disabled:opacity-50 dark:text-[#D9D6E8]"
              >
                {resending
                  ? 'Resending...'
                  : resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : 'Resend email'}
              </button>
            </div>
          </div>
        )}

        {/* PASSWORD RECOVERY VIEW */}
        {view === 'recovery' && (
          <section className="w-full">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-[#221F30] sm:text-[28px] dark:text-[#ECEBF2]">
              New password
            </h1>
            <p className="mt-1.5 text-[14px] text-[#69647C] dark:text-[#9993AD]">
              Enter a new password for your account.
            </p>

            <form onSubmit={handleUpdatePassword} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="recovery-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  New password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
                    <LockIcon />
                  </span>
                  <input
                    id="recovery-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input h-[46px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#69647C] transition-colors hover:text-[#221F30] dark:text-[#8E88A3] dark:hover:text-[#ECEBF2]"
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="recovery-confirm-password"
                  className="mb-1.5 block text-[13px] font-medium text-[#36304C] dark:text-[#D9D6E8]"
                >
                  Confirm new password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#69647C] dark:text-[#8E88A3]">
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
                    className={`auth-input h-[46px] w-full rounded-xl pl-11 pr-11 text-[14px] placeholder-[#8D88A1] outline-none sm:h-[48px] dark:placeholder-[#7A748F] ${
                      passwordsMismatch
                        ? '!border-[#C73C50]/80'
                        : passwordsMatch
                          ? '!border-[#2FA67E]/75'
                          : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#69647C] transition-colors hover:text-[#221F30] dark:text-[#8E88A3] dark:hover:text-[#ECEBF2]"
                  >
                    <EyeIcon open={showConfirmPassword} />
                  </button>
                </div>
                {passwordsMismatch && (
                  <p className="mt-1 text-[12px] font-medium text-[#C73C50] dark:text-[#EC8C9B]">
                    Passwords do not match
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#C73C50]/25 bg-[#C73C50]/10 px-4 py-3 text-[13px] font-medium text-[#B32E42] dark:text-[#EC8C9B]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || passwordsMismatch}
                className="cta-btn flex h-[46px] w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold disabled:opacity-55 sm:h-[48px]"
              >
                {loading ? <Spinner /> : <ShieldCheckIcon />}
                <span>{loading ? 'Updating...' : 'Update password'}</span>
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
