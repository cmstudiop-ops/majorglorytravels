-- MAJORGLORY WEB CONTROL
-- Run this in the Supabase SQL Editor only after confirming the target project.
create table if not exists public.managed_sites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  website_url text not null,
  status text not null default 'active' check (status in ('active','paused')),
  pause_message text not null default 'This website is temporarily unavailable. Please contact the site owner.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.managed_sites enable row level security;

-- Intentionally no anon/authenticated table policies.
-- All reads and changes go through the authenticated Edge Function.
revoke all on public.managed_sites from anon, authenticated;
grant all on public.managed_sites to service_role;

create index if not exists managed_sites_status_idx on public.managed_sites(status);
