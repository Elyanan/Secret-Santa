-- 0001_extensions_and_security.sql
-- Secret Santa — Yeneta Academy. Phase 2 backend.
-- Extensions, shared helpers, administrator profiles and the is_admin() guard.
--
-- Money is stored as integer minor units (ETB santim; 1 ETB = 100 santim),
-- matching the frontend contract in lib/types.ts.

-- --- Extensions -----------------------------------------------------------
create schema if not exists extensions;
-- pgcrypto (gen_random_uuid / gen_random_bytes) is pre-installed on Supabase.
create extension if not exists pgcrypto schema extensions;
-- moddatetime maintains updated_at columns automatically.
create extension if not exists moddatetime schema extensions;

-- --- Administrator profiles ----------------------------------------------
-- One row per authorised administrator. Membership here is the sole source
-- of administrative authority; it is populated out of band (setup script /
-- dashboard) for a known auth user, never by public signup.
create table if not exists public.admin_profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text not null default 'Administrator',
  created_at   timestamptz not null default now()
);

comment on table public.admin_profiles is
  'Authorised administrators. Presence of a row grants admin rights via is_admin().';

-- --- is_admin(): the central authorization predicate ----------------------
-- SECURITY DEFINER so RLS policies can call it without granting callers
-- direct read access to admin_profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admin_profiles ap where ap.user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

comment on function public.is_admin() is
  'True when the current authenticated user is a registered administrator.';
