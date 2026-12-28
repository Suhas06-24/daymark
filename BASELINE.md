# Baseline and scope audit

## Preserved reference

- `/home/user/daymark` contains the original offline, single-file Daymark 2027 web planner and its reproducible build.
- Its verified artifact SHA-256 is `b0083f43ff608193829f9125ae4ecee387a4a929ec2206f4339376ca0ccdbca4`.
- The native project is separate so the reference app is not overwritten.

## Existing web baseline

- Self-contained HTML/CSS/JavaScript with embedded fonts and artwork.
- Local `localStorage` and IndexedDB recovery copies; no server, account, sync, analytics, ads, billing, or external runtime requests.
- Modular source files and a dependency-free build/test pipeline are present.
- The reconstructed release checks pass, but the original functional browser test scripts were not included in the upload.

## Blueprint direction

The supplied blueprint describes a proposed future product, not an existing implementation: native Android/iOS, Expo/React Native/TypeScript, Supabase Auth and Postgres with RLS, local SQLite and an offline outbox, and an optional RevenueCat entitlement layer. It also lists product decisions that still need confirmation, including final branding/identifiers, platform order, guest mode, auth methods, and pricing.

## Native foundation status

The new Expo project implements navigation, typed local domain models, local guest persistence, basic habit/check-in/goal flows, appearance preferences, type checking, domain tests, and a web export. It also includes a Supabase auth client, an account screen, and the initial Postgres/RLS migration applied to the verified `daymark-dev` project. Catalog checks confirm RLS and owner policies; live authentication, two-user tests, sync, billing, native device verification, and store readiness are not claimed.

## Security and data handling

- No real friend-test backups, secret credentials, or private product documents are copied into the native project.
- Public Supabase configuration is kept in ignored `.env.local`; only the publishable key is used by the client.
- Only synthetic domain fixtures are used in tests; no sample users or rows were created.
- Backend secrets must remain server-side and out of the mobile client.
- Cloud data isolation is enforced by Postgres RLS and still needs live two-user testing before any multi-user release.
