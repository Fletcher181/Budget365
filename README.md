# 365 Peso Challenge (Budget365)

A minimalist, responsive personal savings tracker built with **React**, **Vite**, **Tailwind CSS v4**, and **Supabase**. Save from **₱1 to ₱365** in any order to reach your **₱66,795** goal.

## Features

- **365 Tappable Peso Boxes (`₱1`–`₱365`):** Check or uncheck any amount in any order with confirmation modals, optimistic updates, and automatic cloud sync.
- **Live Savings Summary:** Real-time Total Saved, progress percentage (`X.X% • Y of 365 days`), Remaining amount, and Days Left.
- **Search & Filter:** Instant box search (`1–365`) plus `All / Unsaved / Saved` filter pills.
- **Smart Random Box Picker:** Roll a random unsaved box across **Any**, **≤₱100**, **₱101–250**, or **₱251–365** budget ranges, then jump straight to the saved tile.
- **Milestone Celebrations:** Confetti celebration when reaching **25%**, **50%**, **75%**, and **100%** (`₱66,795`).
- **Full Auth Experience:** Email/Password Login & Registration, Password Strength meter, Confirm Password, real **Remember me** session persistence, email verification & resend, and Forgot/Reset Password.
- **Dark & Light Mode + Responsive + PWA:** Defaults to obsidian-purple Dark Mode with Light Mode toggle, adapts from mobile to desktop, and supports **Add to Home Screen**.

## Tech Stack

- [React 19](https://react.dev/) + [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`)
- [Supabase](https://supabase.com/) (Auth + Postgres + Row Level Security)

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create the Supabase table & RLS policies:**
   Open your Supabase project → **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.

3. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   ```

4. **Start the dev server:**
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start local Vite development server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run Oxlint checks

## Deploying to Vercel

1. Push this repository to GitHub (`.env.local` is gitignored automatically).
2. Import the repository in [Vercel](https://vercel.com/new) and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
3. Deploy, then add your live Vercel URL to **Supabase → Authentication → URL Configuration → Site URL** and **Redirect URLs**.
