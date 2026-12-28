# Daymark Native

An isolated Expo + React Native + TypeScript project for the multi-user Daymark direction in the supplied blueprint. The original offline web project in `/home/user/daymark` is preserved unchanged.

## Current verified milestone

This is the **native foundation plus initial database setup**, not a completed multi-user/store release.

Implemented and verified:

- Expo Router navigation with Today, Habits, Goals, Settings, and Account screens.
- Strict TypeScript configuration.
- Local guest persistence using AsyncStorage.
- Habit creation, weekday schedules, archive/restore, and Today check-ins for Done, Small step, and Rest.
- Simple goals with target/current progress.
- System, light, and dark appearance preferences.
- Local calendar utilities using device-local dates and Monday=0 through Sunday=6.
- Domain tests for dates, schedules, and versioned state parsing.
- Supabase email-auth client with secure native token storage and a publishable-key configuration.
- Initial Postgres schema and RLS migration applied to the verified `daymark-dev` project.

Verified commands:

```sh
npm run typecheck
npm test
npx expo export --platform web
```

A headless Chromium smoke test created a habit, saved a check-in, reloaded the app, and confirmed that both persisted without browser runtime errors. The configured account route also rendered its sign-in form without runtime errors.

## Supabase configuration

The Supabase connector is connected. The initial migration was applied to `daymark-dev` as migration `daymark_initial_schema`, version `20261228181303`.

The mobile app uses only the public project URL and a publishable key. Local configuration is in `.env.local`, which is ignored by Git and excluded from source archives:

```sh
cp .env.example .env.local
```

Do not add a service-role key, secret key, private backup, or production user data to the app or repository. Authentication redirect settings were not changed.

See `supabase/README.md` for the applied tables, policies, grants, and remaining verification work. For direct deep links on a static web host, use the included SPA fallback server; native deep links are a separate platform concern.

## Requirements

- Node.js **22.13 or later** for the installed Expo SDK. The workspace default Node 20 is too old for this SDK.
- npm 11 was used for the final dependency update because npm 10.8.2 hit an internal peer-dependency error with the current Vitest dependency tree.
- For native device builds, use a supported Expo development environment. Android and iOS device builds have not been run in this workspace.

## Run

```sh
npm install
npm run web       # Expo web development server
npm run android   # Android development flow, with Android tooling
npm run ios       # iOS development flow, with macOS/Xcode tooling
```

A static web export is available in `dist/`. The included preview server adds an SPA fallback for client-side routes:

```sh
python3 scripts/serve_web.py 8081
```

The dependency tree includes a compatible `minimatch` override for the current Expo release. The production dependency audit reports **0 vulnerabilities**; do not apply `npm audit fix --force`, which would downgrade Expo.

## Project structure

```text
app/                         Expo Router routes and navigation screens
src/domain/                  Typed dates, state parsing, habits, goals, and check-ins
src/state/AppContext.tsx     Local guest state and AsyncStorage persistence
src/state/AuthContext.tsx    Supabase session state and auth actions
src/lib/supabase.ts          Public configuration and secure auth storage
src/components/ui.tsx        Shared React Native UI primitives
src/theme.ts                 Light/dark Daymark color tokens
supabase/migrations/         Version-controlled initial schema and RLS policies
supabase/README.md           Applied-schema verification and remaining checks
tests/domain.test.ts         Pure domain regression tests
app.json                     Expo application configuration
```

The bundle identifiers `com.daymark.native` are provisional and must be confirmed before store submission. The template icon assets have not been replaced with final Daymark store branding.

## Database setup verified

- Tables: `profiles`, `habits`, `goals`, and `check_ins`.
- RLS is enabled on every table.
- Fifteen policies restrict access to the authenticated owner; check-ins also require ownership of the parent habit.
- `profiles` grants SELECT/INSERT/UPDATE to `authenticated`; the other tables grant SELECT/INSERT/UPDATE/DELETE to `authenticated`.
- No `anon` or `public` table grants were found.
- All four tables contain zero rows; no sample or dummy user data was created.

## Not implemented yet

- Live email confirmation/sign-in testing, recovery, session management, and account deletion. No test users were created.
- Two-user negative RLS tests against live authenticated sessions.
- SQLite local database, offline outbox, cross-device sync, and conflict resolution.
- v3 JSON import/migration.
- Notifications, calendar integrations, widgets, and native sharing.
- RevenueCat/store subscriptions and server-authoritative entitlements.
- Analytics, crash reporting, privacy/store documents, signing, and store submission.

## Next safe phase

Android is the first device platform; the Expo project remains configured for both Android and iOS. Create real test accounts through the intended auth flow, verify email confirmation and two-user isolation, and only then implement sync. Do not make further schema changes without reviewing them.
