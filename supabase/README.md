# Supabase backend notes

## Applied migrations

- Project: `daymark-dev` (verified healthy in `ap-south-1`, ref `jbralchjrpiabwbzzhlh`).
- `20261228181303 / daymark_initial_schema` — repository `migrations/001_initial_schema.sql`, Git commit `83406cb`.
- `20261228183757 / onboarding_profiles` — repository `migrations/002_onboarding_profiles.sql`, Git commit `5568d588dd9856151b37cc039e1653335bd91512`.

Both migrations are applied and must not be modified or reapplied. No additional schema change, trigger, or dummy row was added during Phase 1.

## Tables and constraints

- `profiles`: owner ID references `auth.users(id)` with cascade delete; `id` now defaults to `auth.uid()`.
- Onboarding profile fields: `display_name`, `timezone`, `appearance` (default `system`), and `onboarding_completed_at`, plus the original timestamps.
- Profile length/appearance checks constrain display name to 1–80 characters when present, timezone to 1–100 characters when present, and appearance to `light`, `dark`, or `system`.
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

The application reads only the owner's profile through RLS. Profile inserts omit `id`, use `DEFAULT auth.uid()`, reconcile duplicate inserts, and explicitly set `updated_at`.

## Verification and remaining work

- Catalog checks confirmed all four tables have `rls_enabled = true` and all 15 policy definitions retain their ownership conditions.
- The seven `profiles` columns, defaults, nullability, constraints, original foreign key/cascade, policies, grants, and zero-row state were checked after applying migration `002`.
- Authentication redirect settings were **not** changed. Email confirmation remains enabled (`mailer_autoconfirm: false`); the current Site URL is `http://localhost:3000` and Additional Redirect URLs is empty.
- Live email-confirmation/recovery and two-user negative RLS tests remain pending because no test users were created.
- See `../PHASE1_REPORT.md` for the exact manual redirect, email/device, and two-account RLS procedure.

For native development and production, the exact Additional Redirect URL is `daymark://auth/callback`. Optional local web preview entries are `http://localhost:8081/auth/callback` and `http://127.0.0.1:8081/auth/callback`. No production web hostname has been supplied; do not invent one.

The mobile app reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (with a legacy anon-key fallback). Never put a service-role key, secret key, store secret, webhook secret, private backup, access token, or test password in the app or this repository.
