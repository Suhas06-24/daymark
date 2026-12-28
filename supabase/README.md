# Supabase backend notes

## Applied migration

- Project: `daymark-dev` (verified healthy in `ap-south-1`).
- Migration: `daymark_initial_schema`.
- Migration version: `20261228181303`.
- Repository migration: `migrations/001_initial_schema.sql`.
- Git commit: `83406cb` on branch `daymark-initial-schema`.

## Tables and constraints

- `profiles`: owner ID references `auth.users(id)` with cascade delete.
- `habits`: owner reference, name length, weekday array, archive flag, positive version, timestamps.
- `goals`: owner reference, title length, positive target, non-negative current progress, positive version, timestamps.
- `check_ins`: owner and habit foreign keys with cascade delete, local date, full/small/rest status, positive version, and unique `(habit_id, local_date)`.
- Indexes: owner indexes for habits/goals and user/date plus habit/date indexes for check-ins, alongside primary/unique indexes.

## RLS and grants

RLS is enabled on all four tables. Fifteen policies are restricted to the `authenticated` role:

- Profiles: owner-only SELECT, INSERT, and UPDATE; no profile DELETE policy or grant.
- Habits and goals: owner-only SELECT, INSERT, UPDATE, and DELETE.
- Check-ins: owner-only SELECT, INSERT, UPDATE, and DELETE, with parent-habit ownership checks.

Privileges were revoked from `public`, `anon`, and `authenticated` before applying least-privilege grants. Verified authenticated grants are:

- `profiles`: SELECT, INSERT, UPDATE.
- `habits`, `goals`, `check_ins`: SELECT, INSERT, UPDATE, DELETE.

Catalog verification found no table grants to `anon` or `public`. Postgres and Supabase's server-side `service_role` retain their platform-owned privileges; no service-role key is used by the mobile app.

## Verification and remaining work

- All four tables were read back with `rls_enabled = true`.
- All 15 policy definitions were read back and checked for authenticated ownership conditions.
- All four tables contain zero rows; no sample or dummy user data was created.
- Authentication redirect settings were not changed.
- Live email-confirmation and two-user negative RLS tests remain pending because no test users were created.
- Do not add sync outbox/versioning or other schema changes without a new review.

The mobile app reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (with a legacy anon-key fallback). Never put a service-role key, secret key, store secret, webhook secret, or private backup in the app or this repository.
