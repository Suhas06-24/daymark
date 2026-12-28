# Supabase backend notes

` migrations/001_initial_schema.sql` is a reviewable starting schema for profiles, habits, goals, check-ins, indexes, and row-level security policies.

No migration has been applied to a live project from this workspace. Before applying it:

1. Confirm the target Supabase project and environment.
2. Review the schema and policies with the project owner.
3. Apply it through the Supabase dashboard or CLI migration workflow.
4. Test with two separate users, including attempts to read or modify another user's IDs.
5. Add sync outbox/versioning and conflict handling before enabling cross-device sync.

The mobile app reads only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Never put a service-role key, store secret, webhook secret, or private backup in the app or this repository.
