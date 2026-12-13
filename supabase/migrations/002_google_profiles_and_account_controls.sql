-- Google profile metadata and login method tracking.
alter table public.users
  add column if not exists full_name text,
  add column if not exists avatar_url text,
  add column if not exists google_id text,
  add column if not exists auth_provider text not null default 'email-otp'
    check (auth_provider in ('google', 'email-otp'));

create unique index if not exists idx_users_google_id_unique
  on public.users (google_id) where google_id is not null;

alter table public.login_activity
  add column if not exists login_method text not null default 'Email OTP'
    check (login_method in ('Google', 'Email OTP', 'Email'));
