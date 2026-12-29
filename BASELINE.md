# Baseline and scope audit

## Preserved reference

- `/home/user/daymark` contains the original offline, single-file Daymark 2027 web planner and its reproducible build.
- Its verified artifact SHA-256 is `b0083f43ff608193829f9125ae4ecee387a4a929ec2206f4339376ca0ccdbca4`.
- The native project is separate so the reference app is not overwritten.
- The offline baseline's previous `npm run check` result was **14/14**; it was not modified during Phase 1.

## Existing web baseline

- Self-contained HTML/CSS/JavaScript with embedded fonts and artwork.
- Local `localStorage` and IndexedDB recovery copies; no server, account, sync, analytics, ads, billing, or external runtime requests.
- Modular source files and a dependency-free build/test pipeline are present.
- The reconstructed release checks pass, but the original functional browser test scripts were not included in the upload.

## Blueprint direction

The supplied blueprint describes a proposed future product, not an existing implementation: native Android/iOS, Expo/React Native/TypeScript, Supabase Auth and Postgres with RLS, local SQLite and an offline outbox, and an optional RevenueCat entitlement layer. It also lists product decisions that still need confirmation, including final branding/identifiers, platform order, guest mode, auth methods, and pricing.

## Native foundation and Phase 1 status

The Expo project retains its typed local domain models and local guest persistence. Phase 1 adds branded authentication and recovery screens, PKCE, native SecureStore session chunks, protected navigation, RLS-based profiles, onboarding drafts/preferences, and Dashboard/Profile shell routes. Android is first while Expo iOS support remains configured.

The initial and onboarding Postgres migrations are applied and unchanged. Live authentication, email delivery, two-user isolation, physical-device verification, sync, billing, and store readiness are not claimed. See `PHASE1_REPORT.md` for the verification matrix and exact manual test procedure.

## Security and data handling

- No real friend-test backups, secret credentials, private product documents, or test credentials are copied into the native project.
- Public Supabase configuration is kept in ignored `.env.local`; only the publishable key is used by the client.
- Synthetic domain fixtures and synthetic browser sessions are used in tests; no sample users or rows were created.
- Backend secrets must remain server-side and out of the mobile client.
- Cloud data isolation is enforced by Postgres RLS and still needs the documented live two-user test before any multi-user release.
- Terms and Privacy links remain placeholders; no unpublished legal URLs are invented.
