import ThemeToggle from './ThemeToggle'

export default function SetupCard({ configError, darkMode, onToggleTheme }) {
  return (
    <div className="app-bg flex min-h-screen flex-col text-[#1C1532] dark:text-[#F7F5FF]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 sm:px-8">
        <div className="flex items-center gap-2.5">
          <div className="accent-gradient flex h-9 w-9 items-center justify-center rounded-xl text-base font-extrabold text-white">
            ₱
          </div>
          <span className="text-[15px] font-semibold tracking-tight sm:text-base">
            365 Peso Challenge
          </span>
        </div>
        <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />
      </header>

      <main className="mx-auto flex w-full max-w-[460px] flex-1 flex-col justify-center px-5 py-10">
        <section className="hero-card rounded-[24px] p-6 sm:p-7">
          <div className="accent-badge-soft mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-from)]" />
            Supabase Setup Required
          </div>

          <h2 className="text-xl font-bold tracking-tight text-[#1C1532] dark:text-white">
            Connect your Supabase project
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#70678A] dark:text-[#A89EC4]">
            {configError}
          </p>

          <div className="mt-5 space-y-3 text-[12px] text-[#4C3F6B] dark:text-[#D4CDE8]">
            <p className="font-semibold text-[#1C1532] dark:text-white">
              1. Create{' '}
              <code className="accent-badge-soft rounded px-1.5 py-0.5">.env.local</code> in the
              project root:
            </p>
            <pre className="stat-box overflow-x-auto rounded-2xl p-3.5 font-mono text-[11px] leading-relaxed text-[#1C1532] dark:text-[#EDE9FE]">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
            </pre>

            <p className="leading-relaxed">
              2. Copy both values from{' '}
              <strong className="font-semibold text-[#1C1532] dark:text-white">
                Supabase Dashboard → Project Settings → API
              </strong>
              .
            </p>
            <p className="leading-relaxed">
              3. Run{' '}
              <code className="accent-badge-soft rounded px-1.5 py-0.5">supabase/schema.sql</code>{' '}
              in the Supabase SQL Editor, then restart{' '}
              <code className="accent-badge-soft rounded px-1.5 py-0.5">npm run dev</code>.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
