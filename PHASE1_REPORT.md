# Daymark Phase 1 report

- Date: 2026-12-28
- Branch: `phase-1-auth-onboarding`
- Scope: authentication, secure session handling, profiles, onboarding, protected navigation, and the existing Daymark UI foundation only.

## Outcome

Phase 1 source implementation is complete for review and commit. Android remains the first device platform and Expo iOS support is retained. No Phase 2 features were added.

The applied database migrations remain unchanged. Profile creation uses the authenticated database owner default, omits client-supplied `id`, is idempotent, respects the existing RLS policies, and explicitly sets `updated_at`.

## Verified automated results

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | **4 files / 20 tests passed** |
| Expo web export | Passed |
| Expo Android JavaScript bundle export | Passed |
| Expo iOS JavaScript bundle export | Passed |
| `npx expo config --type public` | Passed; scheme is `daymark` |
| Credential-free Chromium smoke | Passed welcome, registration validation, sign-in validation, protected redirect, invalid callback, and zero browser runtime errors |
| Synthetic authenticated browser mock | Passed onboarding, interrupted-draft recovery, protected onboarding navigation, completion, session/profile reload persistence, profile editing, and logout |
| Synthetic auth browser mocks | Passed PKCE success, duplicate registration, confirmation/resend, safe invalid-login handling, recovery/new password, callback-specific error actions, and rejected expired-session refresh |
| Offline baseline `/home/user/daymark` | Previous **14/14** check passed; baseline left unchanged |

The browser mocks intercept Supabase and use synthetic users, tokens, passwords, and profile rows. They do **not** prove live Supabase authentication, email delivery, native deep linking, physical-device SecureStore behavior, or two-account RLS isolation.

## Database and security review

- Applied migration `20261228183757 / onboarding_profiles` is present; migration `001` and migration `002` were not modified or reapplied.
- `profiles.id` has `DEFAULT auth.uid()` and references `auth.users(id)` with the original cascade behavior.
- The existing owner-only SELECT/INSERT/UPDATE policies and authenticated grants remain in place. RLS was not disabled.
- Application profile writes omit `id` and explicitly provide `updated_at`.
- Only the public Supabase URL and publishable key are used by the client. No service-role/secret key, access token, real password, environment file, or test credential is committed.
- No test accounts or dummy profile rows were created.
- The pre-existing untracked `AGENTS.md` is not part of the Phase 1 change.

## Exact redirect configuration for manual review

No redirect setting was changed by the implementation. In **Supabase Dashboard → Authentication → URL Configuration → Additional Redirect URLs**, the exact native values are:

```text
Development: daymark://auth/callback
Production:  daymark://auth/callback
```

Use the same callback in the production app and in each separate Supabase project used for development or production. Email confirmation must remain enabled; the reviewed project currently has `mailer_autoconfirm: false`.

For an optional local web email test, the preview entries are:

```text
http://localhost:8081/auth/callback
http://127.0.0.1:8081/auth/callback
```

The included `scripts/serve_web.py` provides SPA fallback for those routes. No production web hostname has been supplied. Do not invent or configure a production web URL; a later web deployment must provide its exact `https://<confirmed-host>/auth/callback` value first.

## Manual tests requiring user intervention

These steps are a checklist, **not passed-test claims**. Use real email addresses and devices only with the user's intervention. Keep credentials in a password manager or another secure local location, never in Git, source, logs, or screenshots.

### 1. Prepare the app and redirect settings

1. Review and manually add the exact native redirect URLs above in Supabase. Do not disable email confirmation.
2. Create an Android development build with the public `.env.local` values. Use an iOS development build on macOS/Xcode when testing iOS.
3. Install the development build on a test device. A JavaScript bundle export is not a substitute for this step.

### 2. Registration, confirmation, and resend

1. Open Daymark while the app is closed and create an account with a real, user-controlled email address.
2. Submit invalid and duplicate inputs first; confirm useful validation and duplicate-account handling.
3. Open the confirmation email, including the spam folder if necessary, and tap its link while Daymark is closed.
4. Confirm that `daymark://auth/callback` opens Daymark, the secure callback succeeds, and onboarding appears for the new authenticated user.
5. Register another disposable account and open its link while Daymark is already running; confirm the running-app deep-link path.
6. Reuse or allow a link to expire; confirm the safe invalid/expired screen. Use **Resend confirmation email** and verify a fresh message arrives.

### 3. Login, logout, persistence, and recovery

1. Sign in with valid credentials; sign out; confirm the welcome screen and protected-route redirect.
2. Try invalid credentials and confirm that no password or token is displayed or logged.
3. Sign in again, reload/restart the app, background it, and return to it; confirm session restoration and refresh.
4. Use **Forgot password**, open the recovery email while the app is closed and while it is running, choose a new password, and sign in with the new password.
5. Test recovery cancellation and expired/reused recovery links.
6. For a live expired-session check, use a controlled disposable test environment or the normal token-expiry path. Do not change production JWT settings merely to make the test pass.

### 4. Onboarding and profile persistence

1. Enter a display name, confirm or edit the device-detected IANA timezone, and select System, Light, and Dark.
2. Interrupt onboarding and reopen the app; confirm the per-user draft is restored.
3. Complete onboarding; confirm the profile is saved and onboarding never reappears after reload, restart, or another sign-in.
4. Edit the profile later; confirm the values and appearance persist. Confirm incomplete onboarding cannot enter Dashboard.
5. On a small phone, a tablet, with the keyboard open, with Android back navigation, and with reduced motion enabled, check scrolling, focus, controls, and navigation.

### 5. Two-account RLS isolation

Two disposable test accounts are authorized for this test, but **none have been created and this test has not run**. Use two real, user-controlled email addresses and the normal app registration/confirmation flow.

1. Sign in as account A and account B in separate sessions/devices. Do not use a service-role key or disable RLS.
2. From each session, use a local test client with that session's publishable key and user access token to request:

   ```text
   GET https://jbralchjrpiabwbzzhlh.supabase.co/rest/v1/profiles?select=id,display_name,onboarding_completed_at
   apikey: <that environment's publishable key>
   Authorization: Bearer <that account's access token>
   ```

   Each response must contain only that account's own row, or zero rows before onboarding. Record only the two returned profile IDs in a secure local note for the negative test; do not commit them.
3. As account B, attempt to update account A's profile using account B's token and `id=eq.<account-A-profile-id>` with `Prefer: return=representation`. The response must be an RLS denial or an empty result, and account A's subsequent owner-session read must show no change.
4. As account B, attempt an insert containing account A's explicit `id`. It must be rejected by the owner-only INSERT policy and must not create a row. The app itself must continue to omit `id` and rely on `DEFAULT auth.uid()`.
5. Repeat the read/write checks in the opposite direction. Remove the disposable auth users through the intended Supabase dashboard cleanup flow afterward; the existing profile foreign key cascades on auth-user deletion.

## Not performed / not claimed

- No live email delivery or real confirmation/recovery link was tested.
- No physical Android or iOS device, native deep link, native SecureStore restart, hardware back, keyboard, or reduced-motion test was performed.
- No live two-account RLS isolation test was performed.
- No Android APK/AAB or iOS IPA/device build was produced; only JavaScript bundle exports were checked.
- No production redirect setting, production web host, legal URL, store submission, sync, offline outbox, billing, or Phase 2 work was completed.

Stop here after Phase 1 review and commit.
