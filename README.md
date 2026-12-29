# Daymark Native

An isolated Expo + React Native + TypeScript project for Daymark. Android is the first device platform, while Expo iOS support is retained. The original offline web project in `/home/user/daymark` is preserved unchanged.

## Phase 1 status

Phase 1 implements the authentication and onboarding foundation; it is **not** a completed multi-user, sync, billing, or store release.

Implemented:

- Branded welcome, registration, sign-in, email confirmation/resend, password recovery, new-password, and secure callback screens.
- Registration validation, password-strength guidance, duplicate-account handling, safe invalid-credential errors, and logout.
- Supabase PKCE authentication with native session persistence, restoration, automatic refresh, and expired-session sign-out handling.
- Native auth values stored through bounded, Unicode-safe SecureStore chunks. AsyncStorage is used only for the web development preview.
- `daymark://auth/callback` handling for cold-start and running-app confirmation/recovery links. The web preview accepts only its own same-origin callback.
- Protected authentication, onboarding, Dashboard, Profile, and account routes.
- Profiles created only from an authenticated session. Inserts omit client-supplied `id`, use the database `DEFAULT auth.uid()`, reconcile duplicate inserts, and explicitly set `updated_at`.
- Onboarding for display name, device-detected/confirmable IANA timezone, System/Light/Dark appearance, and completion. Per-user local drafts survive interruption; completed profiles do not reopen onboarding.
- A calm light/dark/system UI with keyboard-aware scrolling forms, password visibility controls, reduced-motion handling, and responsive layouts.

The existing offline planner/domain foundation remains separate. Phase 1 does not add habits, goals, tasks, insights, billing, subscriptions, social login, sync, or an offline outbox.

## Verified checks

Use Node.js **22.13 or later** for the installed Expo SDK. The workspace's default Node 20 is too old for these Expo versions.

```sh
npm run typecheck
npm test
npx expo export --platform web
npx expo export --platform android --output-dir /tmp/daymark-native-android-export
npx expo export --platform ios --output-dir /tmp/daymark-native-ios-export
npx expo config --type public
```

Verified in this phase:

- Strict TypeScript check passes.
- **4 test files / 20 tests** pass, covering auth/callback parsing, profile writes, Unicode SecureStore chunking, and existing domain behavior.
- Web, Android, and iOS JavaScript bundle exports pass. These are bundle checks, not device builds.
- Public Expo config reports `scheme: "daymark"` and the existing `com.daymark.native` identifiers.
- Credential-free Chromium smoke checks pass for welcome, registration validation, sign-in validation, protected-route redirect, invalid callback handling, and browser runtime errors.
- Synthetic mocked browser checks pass for PKCE callback success, duplicate registration, confirmation/resend, safe invalid-login handling, recovery/new password, onboarding, interrupted drafts, profile editing/reload persistence, logout, protected onboarding navigation, and rejected expired-session refresh.
- The separate offline baseline `/home/user/daymark` previously passed its **14/14** checks and was not modified.

The mocked browser checks use synthetic sessions and intercepted Supabase routes. They are **not** live Supabase authentication, email delivery, device deep-link, or RLS tests. `npm ci` was not verified after the earlier dependency-install attempt failed; the existing lockfile declares `expo-linking@58.0.18` directly.

## Supabase configuration

The connected project is `daymark-dev` (`jbralchjrpiabwbzzhlh`, `ap-south-1`). Only the public project URL and publishable key belong in the app:

```sh
cp .env.example .env.local
```

`.env.local` is ignored by Git. Never add a service-role key, secret key, private backup, real test password, access token, or production user data to the app or repository. The client also accepts the legacy `EXPO_PUBLIC_SUPABASE_ANON_KEY` fallback, but the publishable key is preferred.

The applied migrations are:

- `20261228181303 / daymark_initial_schema` from `supabase/migrations/001_initial_schema.sql`.
- `20261228183757 / onboarding_profiles` from `supabase/migrations/002_onboarding_profiles.sql` (Git commit `5568d588dd9856151b37cc039e1653335bd91512`).

Do not modify or reapply these applied migrations. The existing owner-only RLS policies, grants, foreign keys, and cascade behavior remain intact; no trigger or additional schema change was added.

### Redirect URLs — manual configuration required

No Supabase authentication redirect setting was changed during Phase 1. The current project has email confirmation enabled (`mailer_autoconfirm: false`), Site URL `http://localhost:3000`, and an empty Additional Redirect URLs list.

For the native app, add these exact values in **Supabase Dashboard → Authentication → URL Configuration → Additional Redirect URLs**, after reviewing this report:

| Environment | Exact redirect URL |
| --- | --- |
| Native development | `daymark://auth/callback` |
| Native production | `daymark://auth/callback` |

Use the same native callback in the production app and in each separate Supabase project used for development or production. If a local web email flow is also tested, the optional preview entries are `http://localhost:8081/auth/callback` and `http://127.0.0.1:8081/auth/callback`; the included SPA fallback server supports those routes. No production web hostname has been supplied, so no production web URL is invented or configured here. A later production web deployment must provide its exact `https://<confirmed-host>/auth/callback` value before it is added.

Keep email confirmation enabled. Do not disable it or change redirect settings as part of the app commit.

## Run

```sh
npm install
npm run web       # Expo web development server
npm run android   # Android development flow, with Android tooling
npm run ios       # iOS development flow, with macOS/Xcode tooling
```

For a static web export, run `npm run export:web`, then use the included SPA fallback server:

```sh
python3 scripts/serve_web.py 8081
```

The bundle identifiers `com.daymark.native` are provisional and must be confirmed before store submission. Template icon assets have not been replaced with final Daymark store branding. Terms and Privacy links remain explicit placeholders; no unpublished legal URLs are invented.

## Project structure

```text
app/                         Expo Router routes and protected navigation
src/domain/                  Auth, profile, storage, and existing domain helpers
src/state/AuthContext.tsx    Supabase session and auth actions
src/state/ProfileContext.tsx RLS-based profile loading/saving
src/state/AppContext.tsx     Existing local state and appearance preference
src/lib/authStorage.ts       Native SecureStore chunks / web AsyncStorage
src/lib/supabase.ts          Public configuration and PKCE client
src/components/              Shared auth UI and deep-link handling
supabase/migrations/         Reviewed, applied schema migrations
tests/                       Domain/auth/profile/storage regression tests
PHASE1_REPORT.md             Verification results and exact manual test checklist
```

## Still pending / not claimed

- Real email delivery and confirmation/recovery links, including app-open and app-closed device behavior.
- Live two-account RLS isolation with two disposable accounts.
- Android and iOS device builds and physical-device deep-link/back/keyboard/reduced-motion checks.
- Production redirect configuration and production web hosting.
- Final legal pages, store signing/submission, sync, offline outbox, billing, and Phase 2 features.

See `PHASE1_REPORT.md` for the exact manual test procedure and the distinction between passed automated checks and pending user-intervention tests.
