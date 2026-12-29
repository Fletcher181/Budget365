-- 365 Peso Challenge — Supabase Schema & Row Level Security
-- Run this SQL in your Supabase Dashboard -> SQL Editor.

create table if not exists public.saved_boxes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount integer not null check (amount >= 1 and amount <= 365),
  created_at timestamptz not null default now(),
  constraint saved_boxes_user_amount_unique unique (user_id, amount)
);

alter table public.saved_boxes enable row level security;

grant select, insert, delete on public.saved_boxes to authenticated;

drop policy if exists "Users can view their own saved boxes" on public.saved_boxes;
create policy "Users can view their own saved boxes"
  on public.saved_boxes
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own saved boxes" on public.saved_boxes;
create policy "Users can insert their own saved boxes"
  on public.saved_boxes
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own saved boxes" on public.saved_boxes;
create policy "Users can delete their own saved boxes"
  on public.saved_boxes
  for delete
  to authenticated
  using (auth.uid() = user_id);
