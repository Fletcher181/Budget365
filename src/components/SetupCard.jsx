import ThemeToggle from './ThemeToggle'

export default function SetupCard({ configError, darkMode, onToggleTheme }) {
  return (
    <div className="app-bg min-h-screen text-[#1C1532] dark:text-[#F7F5FF]">
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col px-5 pt-6 pb-10">
        <header className="relative mb-6 flex h-10 items-center justify-center">
          <h1 className="text-[17px] font-semibold tracking-tight">365 Peso Challenge</h1>
          <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} className="absolute right-0" />
        </header>

        <div className="my-auto">
          <section className="hero-card rounded-[24px] p-6">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#8B5CF6]/15 px-3 py-1 text-[11px] font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
              Supabase Setup Required
            </div>

            <h2 className="text-lg font-bold tracking-tight text-[#1C1532] dark:text-white">
              Connect your Supabase project
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#70678A] dark:text-[#A89EC4]">
              {configError}
            </p>

            <div className="mt-5 space-y-3 text-[12px] text-[#4C3F6B] dark:text-[#D4CDE8]">
              <p className="font-semibold text-[#1C1532] dark:text-white">
                1. Create <code className="rounded bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[#7C3AED] dark:text-[#C4B5FD]">.env.local</code> in the project root:
              </p>
              <pre className="stat-box overflow-x-auto rounded-2xl p-3.5 font-mono text-[11px] leading-relaxed text-[#1C1532] dark:text-[#EDE9FE]">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
              </pre>

              <p className="leading-relaxed">
                2. Copy both values from <strong className="font-semibold text-[#1C1532] dark:text-white">Supabase Dashboard → Project Settings → API</strong>.
              </p>
              <p className="leading-relaxed">
                3. Run <code className="rounded bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[#7C3AED] dark:text-[#C4B5FD]">supabase/schema.sql</code> in the Supabase SQL Editor, then restart <code className="rounded bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[#7C3AED] dark:text-[#C4B5FD]">npm run dev</code>.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
