-- CodePalette Authentication, User Management & Login Activity Schema
-- Run this migration in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Users table
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz,
  login_count integer not null default 0,
  account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  role text not null default 'user' check (role in ('user', 'admin'))
);

create index if not exists idx_users_email on public.users (lower(email));
create index if not exists idx_users_last_login on public.users (last_login_at desc nulls last);
create index if not exists idx_users_created_at on public.users (created_at desc);

-- 2. Login activity table
create table if not exists public.login_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  email text not null,
  login_at timestamptz not null default now(),
  login_type text not null default 'returning' check (login_type in ('new', 'returning')),
  device_type text not null default 'Desktop',
  browser text not null default 'Unknown',
  os text not null default 'Unknown',
  ip_address text,
  location text,
  status text not null default 'success' check (status in ('success', 'failed'))
);

create index if not exists idx_login_activity_user_id on public.login_activity (user_id, login_at desc);
create index if not exists idx_login_activity_email on public.login_activity (lower(email), login_at desc);
create index if not exists idx_login_activity_login_at on public.login_activity (login_at desc);

-- 3. Single-use hashed OTP challenges & rate-limit tracking (server-only)
create table if not exists public.otp_challenges (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  otp_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  used_at timestamptz,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_otp_challenges_email_created on public.otp_challenges (lower(email), created_at desc);
create index if not exists idx_otp_challenges_ip_created on public.otp_challenges (ip_address, created_at desc);

-- 4. Enable Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.login_activity enable row level security;
alter table public.otp_challenges enable row level security;

-- Users can only read their own user row; authorized admin can read all rows.
drop policy if exists "Users read own record" on public.users;
create policy "Users read own record"
  on public.users
  for select
  to authenticated
  using (
    auth.uid() = id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = lower(email)
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'contact.codepalette@gmail.com'
  );

-- Users can only read their own login activity; authorized admin can read all activity.
drop policy if exists "Users read own login activity" on public.login_activity;
create policy "Users read own login activity"
  on public.login_activity
  for select
  to authenticated
  using (
    auth.uid() = user_id
    or lower(coalesce(auth.jwt() ->> 'email', '')) = lower(email)
    or lower(coalesce(auth.jwt() ->> 'email', '')) = 'contact.codepalette@gmail.com'
  );

-- No public or authenticated policies on otp_challenges; service_role only.
