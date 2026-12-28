-- Phase 1 onboarding profile fields.
-- Review and version-control this file before applying it.
-- The initial migration and all existing RLS policies remain unchanged.

alter table public.profiles
  add column display_name text,
  add column timezone text,
  add column appearance text not null default 'system',
  add column onboarding_completed_at timestamptz;

-- New profile rows derive their owner from the authenticated database session.
-- Existing rows, if any, retain their existing id values.
alter table public.profiles
  alter column id set default auth.uid();

alter table public.profiles
  add constraint profiles_display_name_length
  check (display_name is null or char_length(display_name) between 1 and 80),
  add constraint profiles_timezone_length
  check (timezone is null or char_length(timezone) between 1 and 100),
  add constraint profiles_appearance_valid
  check (appearance in ('light', 'dark', 'system'));

-- RLS remains enabled and the existing owner-only SELECT/INSERT/UPDATE
-- policies continue to enforce auth.uid() = id. No new grants are required.
