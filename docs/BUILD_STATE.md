# Workout App Build Doc
Updated: 2026-12-04

## Goal
Ship a safe, account-first workout app with reliable cloud sync, owner-isolated photo storage, and compliant teen consent handling.

## Done
- Cleaned up all 23 stale remote branches and 2 stale local branches (`main` and `dev` remain).
- **Fix 1 (cross-account isolation):** Added `clearLocalSyncState()` and `@workout_app_sync_owner` tracking in `apps/web/utils/cloudSync.ts`; wired `signOutAccount()` and `logoutUser()` in `apps/web/utils/UserContext.tsx` to wipe `SYNC_KEYS` and reset user state.
- **Fix 2 (offline dirty-key persistence):** Persisted `@workout_app_dirty_keys` in `apps/web/utils/cloudSync.ts` so offline writes survive 401/re-login without being overwritten; updated `startAccountSync()` to upload only dirty keys on cold start.
- **Fix 3 (teen guardian consent + server `sync_allowed`):** Added `sync_allowed` column + migration in `apps/api/accounts.py`, enforced guardian consent validation on `/v1/auth/register` and `403 sync_not_allowed` on `PUT /v1/user/state` in `apps/api/main.py`, and wired `sync_allowed` through `auth.ts`, `UserContext.tsx`, and `AccountScreen.tsx`.
- **AccountScreen UX & consent hygiene:** Wrapped `Page` (`apps/web/components/ui.tsx`) in `KeyboardAvoidingView` + `automaticallyAdjustKeyboardInsets`, removed all prefilled/pre-clicked state from `AccountScreen.tsx`, committed checkpoint `08fe155`, and verified on both phone and laptop.
- **Production hardening (`apps/api/main.py`, `apps/api/accounts.py`):** Enforced `WORKOUT_APP_SECRET_KEY` (>=32 chars) in production, anchored the Cloudflare CORS regex (`^https://[a-z0-9-]+\.trycloudflare\.com$`) and disabled it in production by default, enabled SQLite `WAL` mode + `busy_timeout = 5000`, and invalidated prior unconsumed verification codes on resend (29/29 backend tests passing).

## In progress
- Committing the production hardening checkpoint and saving `docs/BUILD_STATE.md`.

## Next
1. Commit `docs/BUILD_STATE.md` (`git add docs/BUILD_STATE.md && git commit -m "docs: record current build state"`).
2. Merge `dev` into `main` when ready to deploy (`git checkout main && git merge dev`).
3. Set `WORKOUT_APP_ENV=production` and a strong `WORKOUT_APP_SECRET_KEY` on the production server before launch.

## Decisions
- **Zero prefill/pre-click on `AccountScreen`:** Email, password, nickname, DOB, and guardian consent all start empty/unchecked across web, laptop, and phone so affirmative consent is always explicit.
- **Keyboard avoidance in shared `Page`:** Applied `KeyboardAvoidingView` + `automaticallyAdjustKeyboardInsets` in `ui.tsx` so every form screen lifts above the on-screen keyboard.
- **Strict production startup:** Server refuses to boot in `production` if `WORKOUT_APP_SECRET_KEY` is missing, default, or under 32 characters.

## Open questions
- None.

## Notes for next session
- Repo path: `~/Documents/workout-app` (active branch: `dev`)
- Frontend tests: `cd ~/Documents/workout-app/apps/web && npx tsc --noEmit -p . && npx vitest run`
- Backend tests: `.venv314/bin/python -W ignore::DeprecationWarning -m unittest apps.api.test_cors apps.api.test_checkin apps.api.test_anon_store apps.api.test_accounts apps.api.test_photos apps.api.test_user_state`
