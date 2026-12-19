# 06 Finish plan with direct instructions (10 Dec 2026)

**Written by Claude on 10 Dec 2026 at the owner's request:** "look at the whole app ... update task already done and then update the pending task with more context and direct instructions on how to do it ... down to the admin ... and the second breakdown is you will add it as the last task that it should rebuild the screens to fit the welcome screen ... all Gemini has to do is follow the instructions and build."

This file **replaces the table in section 1.3** of `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md` as the working queue. Section 1 of the 03 guide stays for history; every other section of 03 (rules, how to work, where things are) still applies.

Companion files:
- `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md`: the last task, every screen described.
- `Coding tasks/12 UI image prompts, mint and teal look (11 Dec 2026).md`: one image-generator prompt per screen, for the owner.

---

## 0. Before you write any code (every AI, every session)

1. Read, in this order: `docs/AI_RULES.md` (the owner's standing rules: they win over everything), `docs/BUILD_STATE.md` ("Stopped at" and "Next 3 actions"), `docs/USER_PROFILE.md`, then this file.
2. Check `git log --oneline -5`, `git status` and the tests (section 0.3) before you trust any note.
3. Work on branch `dev`. **The owner commits.** You give one command that checks the branch, runs the tests and commits named files; it must never `git add` these: `apps/api/secret.key`, `apps/api/credentials.json`, `apps/api/token.json`, any `.env`, `*.pem`, `*.key`, `grove-code-*.txt`, `apps/web/assets/welcome/raw/`.
4. Every command you give the owner appends its full output to `~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt` (pattern: `{ echo "===== $(date '+%Y-%m-%d %H:%M:%S') what =====" ; ...; } 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt`).
5. **One step at a time; the owner tests each step before the next** (owner, 9 Dec 2026). After each step: update `docs/BUILD_STATE.md` ("Stopped at", "Next 3 actions"), record anything the owner said in `docs/USER_PROFILE.md` (dated, "stated by user"), end your reply with `Done: | Verified by: | Needs your confirmation: | Next action: | Questions:`.
6. **Never write user-facing wording yourself.** Use the wording in the specs; new wording is a "draft" the owner approves.
7. **No button, switch or row that does nothing** (owner, 29 Nov 2026). If it can't work yet, don't show it.
8. **Security comes first** (owner, 9 Dec 2026: "I don't want my data or app or files or password being compromised"). Section 0.2 lists what must never be undone.

### 0.1 Commands (from the project folder `~/Documents/workout-app`)

- Start everything: `./start-workout-app.sh` (add `--lan` for the iPhone on the same Wi-Fi). Logs: `logs/api.log`, `logs/web.log`.
- App checks: `cd apps/web && npx tsc --noEmit && npx vitest run`
- Server tests: `.venv314/bin/python -m unittest apps.api.test_accounts apps.api.test_anon_store apps.api.test_checkin apps.api.test_cors apps.api.test_photos apps.api.test_user_state apps.api.test_secret_key apps.api.test_password_reset` (add every new `apps/api/test_*.py` you make).
- Web build check: `cd apps/web && npx expo export --platform web`; iPhone bundle check: `npx expo export --platform ios`.
- Email sender renewal (about every 7 days while the Google project is in "Testing"): `.venv314/bin/python apps/api/gmail_authorize.py`.

### 0.2 Security already in place: never undo it

- Passwords: bcrypt over a SHA-256 digest (`$bcrypt-sha256$` prefix; older plain-bcrypt hashes still checked); **rule for new passwords: at least 8 characters, a letter, a number and a symbol; no maximum** (owner, 10 Dec 2026). Same check in `apps/api/accounts.py` (`password_meets_rule`) and `apps/web/utils/auth.ts` (`passwordMeetsRule`). Sign-in never checks the rule.
- Sign-in tokens: JWT HS256 with `PyJWT` (not `python-jose`, which has known holes), 1 day, renewed by itself for 60 days, signed with the laptop's own random key `apps/api/secret.key` (git-ignored, owner-only); production refuses to start without a strong `WORKOUT_APP_SECRET_KEY`. Every token carries `tv` (the account's `token_version`); a password reset raises it, which signs out every other phone.
- Wrong passwords: 10 within 15 minutes lock that email for 15 minutes (known and unknown emails alike; the counter stores a hash of the email). Per-device limits with slowapi on every auth route.
- A wrong email and a wrong password look the same (same message and same time). "Forgot password?" answers the same for every email and sends after answering.
- Codes: 6 digits, stored hashed, 20 minutes, 5 tries, 5 codes an hour, a new code cancels older ones of the same kind.
- On phones the sign-in lives in the Keychain/Keystore (`expo-secure-store`, `utils/tokenVault.native.ts`); in browsers in browser storage (`utils/tokenVault.ts`). Nothing else reads the storage key directly; use `getStoredAuth()`.
- Email: Google's **send-only** permission (`gmail.send`). **No Gmail App Password** (owner, 10 Dec 2026: "prone to hacking").
- No role, not even the super admin, can read health answers or progress photos.
- **Added by the security review of 19 Dec 2026** (`apps/api/test_security.py` tries each attack; keep every test passing):
  - A member's token, a staff token and a Google sign-up token never count as one another, and a token for a deleted account is refused.
  - A renewal token works once. If a used one comes back, that sign-in is ended for both people who hold it.
  - 5 wrong staff passwords lock staff sign-in for 15 minutes, also when the password is asked again. Signing out, or being switched off, ends every open staff session.
  - Nobody can give or take away permissions they don't have themselves, through a custom role, an invite or a status change.
  - The first super admin can only be made on the server's own computer, or with `GROVE_SETUP_CODE` (16 or more characters).
  - An account made with someone's email but never confirmed is thrown away when its real owner signs in with Google.
  - `apps/api/shield.py` checks every request first: 256 KB at most, and more only for signed-in people on four addresses; safety headers on every answer.
  - Every address has a speed limit, and every new one needs a sign-in unless it's added by hand to the open list in `test_security.py`.
  - Pictures are saved again from their pixels, so where a photo was taken is never kept. Uploads are checked by what they are, not by their name.
  - The admin site keeps its sign-in only until the tab closes, and its built version can load and talk to nothing but Grove's own server and the two font addresses.

---

## 1. Done (VERIFIED in `docs/BUILD_STATE.md` and git)

| What | Commit(s) |
| --- | --- |
| Everything listed in 03 section 1.2 (the app, accounts, server) | before 4 Dec 2026 |
| Item 1, steps 1 to 3: welcome screen A and sign-in screen B, look and motion (living birds, leaves that fall and regrow, Grove pop and bounce, heartbeat, slow fade, form rising) | `1557a1f` |
| Item 1, step 4a: sign-in works on screen B; security pass (own secret key, Keychain token, wrong-password lock, the 5-try code limit fixed, shorter message) | `72bea0d` |
| Item 1, step 4b: sign-up in the pencil-and-wood look on screen B (paper mist kept by the owner); the new password rule, no maximum length | `20c565c`, `5944c03` |
| Item 1, step 4c: the 6-digit code step (six boxes, paste fills all); the welcome screens handle the whole signed-out flow | `8fdf8d0` |
| Item 1, step 4d: "Forgot password?" (server routes, other phones signed out, lock cleared); "couldn't send the email" note; `gmail_authorize.py`; old plain account screens removed | built and tested 10 Dec 2026; **commit command given in the 10 Dec chat** (check `git log`) |
| Item 5, part: password reset and the password rule | as above |

---

## 2. The queue (do it in this order; only the owner changes the order)

| # | Item | Status (19 Dec 2026, evening) |
| --- | --- | --- |
| 1 | Welcome and sign-in screens | BUILT. Left: Google sign-in on the web (moved to item 10) and the screen reader test on a real iPhone |
| 1b | The new-look pieces | BUILT |
| 2 | Backend foundation | BUILT |
| 3 | Admin site shell: staff sign-in, super admin, roles | BUILT |
| 4 | Admin: content | BUILT |
| 5 | Accounts: the rest | BUILT (a lasting email sender waits for item 10) |
| 6 | Points on the server and the leaderboard | BUILT |
| 7 | Admin insights | BUILT |
| 8 | Community, admin settings, system health | BUILT |
| 9 | Privacy tools; Me: account, settings, help | BUILT |
| 11 | The mint and teal look, every screen | BUILT: the app and the admin site |
| + | Asked for on 19 Dec: live 3D avatar (12 skin tones, 10 women's shapes), many clothes, staff alerts that repeat, photos always on, **Delete accounts** for staff, appeals with a selfie, emails to people about their account | BUILT |
| **13** | **Turn the lessons and daily tips on** (they say "Coming soon." because all are still drafts) | **NEXT**: file 14 |
| **14** | **News and tips by email**, only for people who say yes | NOT STARTED: file 14 |
| **15** | **The new kinds of workouts:** calisthenics, walking, yoga-style, Pilates, barre, then dance | NOT STARTED: file 14. Each needs the trainer's OK |
| **T** | **The owner tests everything** with the doc "Grove: things to test later" (copy: `docs/THINGS_TO_TEST.md`), and the AI helper fixes what comes up | Any time, next to the building |
| **10** | **Before launch** | **NOT STARTED** (list below; much of it needs the owner) |
| **12** | **Three levels of firewall** | NOT STARTED: after item 10, because it protects the online server |

**What is left, in order (owner, 19 Dec 2026): 13, 14, 15, then 10, then 12. What the owner's test finds is fixed first.** The instructions for 13 to 15 are in `Coding tasks/14 Next work with direct instructions (19 Dec 2026).md`.

**Testing (owner, 19 Dec 2026):** the owner tests when the building is done, not after each step. What to test is collected in the doc "Grove: things to test later".

**From item 2 on, every new screen is built in the new look** (owner, 11 Dec 2026: pieces first, then the remaining tasks, then the rebuild): use the item 1b pieces, the screen's part of file 11 (sections 5.11 and 6) and its picture (file 12, admin A1–A23). No new screen in the old forest look.

---

### Item 1, step 4e: "Sign in with Google" on the web

**Why it isn't showing (VERIFIED):** the link is hidden on purpose until it can work: `apps/web/utils/googleSignIn.ts` shows it only on the web and only when `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is set. It can never work inside Expo Go (Google's rule; phones need a real app build).

**Owner first (Claude/Gemini walks them through it):** Google Cloud console, project `grove-516518`, signed in with the project's account → Google Auth Platform → Clients → Create client → "Web application", name "Grove web" → Authorized JavaScript origins `http://localhost:8081`, Authorized redirect URIs `http://localhost:8081` → Create → the owner sends the **Client ID** only (ends `.apps.googleusercontent.com`; not secret). Never the client secret. Google refuses raw IP addresses like `http://172.20.10.x:8081`, so test on the laptop at `localhost`.

**Build:**
1. **Config:** in `start-workout-app.sh` add `GOOGLE_WEB_CLIENT_ID="<the ID>"` and export it as both `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (web app) and `WORKOUT_APP_GOOGLE_CLIENT_ID` (server). The ID is public, so it may be committed.
2. **Server, `apps/api/main.py` + `accounts.py`:**
   - `POST /v1/auth/google` `{ id_token, nonce }`, limit 10/minute. Verify with `google.oauth2.id_token.verify_oauth2_token(token, google.auth.transport.requests.Request(), audience=WORKOUT_APP_GOOGLE_CLIENT_ID)` (already installed: `google-auth`). Refuse unless `iss` is `accounts.google.com` or `https://accounts.google.com`, `email_verified` is true and `nonce` matches.
   - Email already has an account → mark it verified and return the normal sign-in answer (`_auth_token_response`, which includes `tv`).
   - No account → answer `{ "status": "details_needed", "email": ..., "signup_token": ... }`, where `signup_token` is a JWT (same key, 10 minutes, claim `purpose: "google_signup"`, the email and Google's `sub`).
   - `POST /v1/auth/google/complete` `{ signup_token, nickname, date_of_birth, teen_consent }`: check the token and purpose; reuse `_resolve_registration_sync` (age 13+, teen consent); create the user with `verified = 1` and an unusable password hash (the string `"!google"`, which `check_password` can never match); return the sign-in answer.
   - Tests in a new `apps/api/test_google_signin.py`, with `verify_oauth2_token` patched: wrong audience refused, unverified email refused, nonce mismatch refused, existing account signs in, new account needs details then completes, under-13 refused, teen without consent gets sync off, an expired or wrong-purpose `signup_token` refused.
3. **App, `apps/web/utils/googleSignIn.ts`:**
   - `startGoogleSignIn()`: make a random nonce (`crypto.getRandomValues`), keep it in `sessionStorage`, then `window.location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + params)` with `client_id`, `redirect_uri = window.location.origin`, `response_type = id_token`, `scope = openid email profile`, `nonce`, `prompt = select_account`.
   - `readGoogleReturn()`: on load, if `window.location.hash` has `id_token`, take it and the nonce, clear the hash with `history.replaceState`, and return them.
4. **App, screens:** in `components/auth/AuthForms.tsx` `SignInForm` give the "Sign in with Google" glass `LiquidButton` `onPress={startGoogleSignIn}` (it shows only when `googleSignInAvailable`). In `screens/AuthScreen.tsx`, on mount (web only) call `readGoogleReturn()`; if there's a token, call the server. Signed in → `loginUser(...)` (the questionnaire opens first when it isn't done). `details_needed` → push a new page `googledetails` on the page stack (same `Layer` pattern as the other pages).
5. **"A few details first" page** (draft wording approved 9 Dec 2026): an `AuthPage` with the title "A few details first", then the sign-up rows after the password: Name or nickname, Date of birth (`DatePicker` with `tint={DATE_TINT}`), the age note, and guardian consent for 13 to 17 with `Tick` and the two guardian `Field`s; the main button "Continue". **Don't copy code from `SignUpForm`:** move those rows into a shared `DetailsFields` component in `components/auth/` and use it in both.
6. **Done when:** at `http://localhost:8081` a Google account with no Grove account goes through "A few details first" into the app; a Google account whose email already has a Grove account goes straight in; the link is hidden on phones; all tests pass; the owner approves.

### Item 1, step 5: calm mode, screen readers, laptop widths (then item 1 is finished)

1. **Calm mode** (the phone's Reduce Motion, or `prefers-reduced-motion` on the web; `useReduceMotion()` in `theme.ts`): no button ripples or squish, and pages switch at once (built into `LiquidButton` and `AuthScreen`'s `Layer`, 11 Dec 2026; check it). Check every page: welcome, sign in, sign up, code, reset 1 and 2, Google details.
2. **Screen readers:** every control has a label (already on most); headings say they're headings; errors are announced (`Note` is an alert); hidden pages are hidden (`aria-hidden`, already done); the focus order is top to bottom. Test with VoiceOver on the iPhone and with Chrome's accessibility tree.
3. **Laptop widths:** the pages keep a 440-wide centred column on the mint background; check 1280 × 800, 1440 × 900 and 1920 × 1080; Tab moves through fields and Enter submits on the web.
4. **Done when:** every check above passes and the owner approves on the iPhone and the laptop. (The old welcome spec, file 05, was deleted with the garden look on 11 Dec 2026.)

---

### Item 2. Backend foundation

**Goal:** the database can change safely, and check-ins and finished workouts are saved under the signed-in account. Follow `Backend and database.md` sections 2, 3, 6 and 13. **SQLite for now** (owner, 4 Dec 2026), written so a later move to PostgreSQL is a planned step (plain SQL).

**Build:**
1. **Migrations:** folder `apps/api/migrations/` with numbered files (`0001_baseline.sql` = today's tables exactly as `accounts.py` `init_db` and `photos_store.py` make them, including `token_version`, `login_failures`, `login_locks`), a `schema_migrations(version, applied_at)` table and a runner `apps/api/migrate.py` (applies missing files in order, each in a transaction). `init_db` calls the runner instead of `CREATE TABLE IF NOT EXISTS`. An existing database is detected and marked as baseline, never recreated.
2. **Events:** `0002_events.sql`: `events(id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, local_date TEXT, occurred_at INTEGER NOT NULL, payload TEXT NOT NULL, created_at INTEGER NOT NULL)` with an index on `(user_id, kind, occurred_at)`; `kind` is `checkin`, `workout_done` or `points` (proposed; confirm against `Backend and database.md` section 6).
3. **Save check-ins and workouts:** `POST /v1/checkin/sync` and `POST /v1/workouts/complete` (today they only write an audit line) store an event per call for the user in the token, ignoring repeats (same client id). In the app, call `queueWorkout()` (`apps/web/utils/offlineQueue.ts`, never called today) when a workout finishes in `WorkoutScreen`, so it's sent when online.
4. **Progression record** from `apps/api/anon_store.py` into a table keyed by account (`0003_progression.sql`), with a one-time copy of today's data.
5. **Test database:** tests use a temporary file (`WORKOUT_APP_DB_PATH`), never `apps/api/data/`.
6. **Tests:** a new `apps/api/test_migrations.py` (empty database built by migrations alone; a copy of a pre-migration database upgraded with every account and synced key intact), plus tests that a check-in and a finished workout land in `events` for the right user and not for another.
7. **Done when:** as above, and the owner sees one of their own check-ins in the database (give them the `sqlite3` command).

### Item 3. Admin site shell: staff sign-in, super admin, roles

**Ask the owner first:** (1) Refine or React Admin (`Backend and database.md` section 14, question 3)? (2) 2-step sign-in by authenticator app or emailed code? (3) Who is the backup super admin (they type the email in themselves)?

**Build:**
1. `apps/admin`: a separate laptop website (React + the chosen framework), its own port (proposed 8082), talking to the same API under `/v1/admin/...`.
2. **Staff accounts, separate from app accounts:** tables `staff(id, email, password_hash, totp_secret_or_null, created_at, disabled)`, `roles(id, name, built_in)`, `role_permissions(role_id, permission)`, `staff_roles(staff_id, role_id)`, `audit_log(id, staff_id, action, target, at, ip)` (as migrations). Same password rule and hashing as app accounts; 2-step sign-in as the owner chooses.
3. **Super admin** is the owner plus one backup; the last super admin can't be removed. Built-in roles and permission keys exactly as `Backend and database.md` section 5; custom roles by ticking permissions.
4. **Every admin route checks the permission on the server** (a FastAPI dependency `require_permission("...")`); hiding a button is not security. Ask for the password again before granting roles, changing settings or deleting, if the last sign-in was over 15 minutes ago.
5. **Pages:** Team, Roles, Edit role, My admin profile, Audit log (wireframes in `Design source/screens/Admin*.dc.html`). Every staff action goes in the audit log.
6. **No role can read health answers or progress photos** (owner, 30 Nov 2026).
7. **Look:** the mint and teal look for staff pages (file 11, section 6; pictures A1–A23 in file 12).
8. **Tests:** a request without the permission is refused (403) for every admin route; the last super admin can't be removed; audit rows appear.
9. **Done when:** as in 03 item 3.

### Item 4. Admin: content

**Ask the owner first:** who edits and who reviews; whether `Exercise library/exercises.json`, `Written content/lessons.json` and `Written content/tips.json` stay the source until the switch-over.
**Build:** Exercises list and editor, Media, Lessons and quiz editor, Tips; states Draft → In review → Published → Paused → Retired; the reviewer must be a different person; publishing runs the same checks as `Exercise library/library_tools.py check`; a safety alert pauses an exercise at once; the app keeps reading `GET /v1/content/bundle`. Wireframes `AdminExercises`, `AdminExerciseEdit`, `AdminMedia`, `AdminLessons`, `AdminLessonEdit`, `AdminEditorView`, `AdminEditorProfile` (`.dc.html`). Content tables via migrations; a one-time import from the JSON files.
**Done when:** as in 03 item 4.

### Item 5. Accounts: the rest

**Already done:** email sign-up, code, sign-in/out, reset, the password rule, wrong-password lock, other phones signed out after a reset.
**Build:**
1. **Token renewal:** when a request answers 401 because the 7-day token ended, the app signs out quietly and opens screen B with a short note (draft wording for the owner), never an error screen. (Proposed alternative for the owner: a refresh token kept in the Keychain; ask first.)
2. **Account recovery** for someone who lost access to their email: a request form that lands in admin Requests (item 8); staff verify by questions the owner defines. Ask the owner what proof they accept.
3. **Lasting email sender:** while the Google project can't leave "Testing" (the "Publish app" button stayed greyed out on 10 Dec 2026), the send-only permission must be renewed about every 7 days (`gmail_authorize.py`). Lasting fix once Grove has its own web domain: a sending service with a **send-only API key** kept in a git-ignored file (for example Resend, Brevo or Amazon SES; the owner chooses), with SPF/DKIM set on the domain. **Never a Gmail App Password.**
4. **When a teen turns 18:** ask the owner (03, section 4.4, question 6).
**Done when:** as in 03 item 5.

### Item 6. Points on the server and the leaderboard

Exactly as 03 item 6 (values and limits from `apps/web/utils/points.ts`, a shared-case test like `utils/__tests__/parity.test.ts`; boards My group / My country / Everyone; weekly reset Monday 00:00 WAT; rows: nickname, initials badge, country, points, streak flame; **no teens**). Points are written as `events` (item 2). **Ask first:** Progress or Me for the leaderboard; does a partial first week earn the full-week bonus. Screens in file 07 (Leaderboard).

### Item 7. Admin insights

As 03 item 7: nightly `daily_stats` from `events`; pages Overview, People, Training, Leaderboard; totals only; groups under 10 hidden (ask to confirm). Needs items 2, 3, 6.

### Item 8. Community, admin settings, system health

As 03 item 8: Feedback and safety alerts, Announcements, Requests (recovery, leaderboard reports, data download and deletion), Settings (points values, feature switches, terms and privacy versions, minimum app version, maintenance message), System health; then the members' community (after item 6). **Ask first:** community rules text, who moderates, which switches exist.

### Item 9. Privacy tools; Me: account, settings, help — BUILT 19 Dec 2026, see `docs/BUILD_STATE.md`

As 03 item 9, inside Me: see email, **change password** (old + new, same rule; raises `token_version` like a reset), download my data (ready within 24 hours, kept 7 days), delete my account (7 days to change your mind; signing in cancels it), consent changes; settings the owner lists; Help and FAQs with the owner's text only. **Ask first:** FAQ text, which settings, reuse the removed 29 Nov screens or build fresh.

### Item 10. Before launch

**What only the owner can do:** choose the hosting and a web address; an email sender on that address (Gmail sends about 500 a day at most, and its permission has to be renewed); Apple Developer, Google Play and Expo accounts; the Google sign-in settings; a trainer, a doctor or midwife and a dietitian to check the health words; privacy and terms text checked by a lawyer; an outside security tester.

As 03 item 10: NDPA checks, security review, backup restore test, content sign-offs; SQLite → PostgreSQL; production settings; package upgrades (`npx expo-doctor`), then `npm audit` and `pip-audit` again with nothing serious left; real app builds (bundle ids, scheme, `eas.json`, iOS/Android Google client IDs, Apple Developer membership, Google Play account); the lasting email sender (item 5.3) if not done.

---

**Android without the Play Store, free (owner, 19 Dec 2026: "a way for me to upload the app online for android users to use it without uploading on playstore ... for free"):**
1. Put the server online first: the Android app talks to it, not to the owner's laptop. Checked 19 Dec 2026: Oracle "Always Free" and Google Cloud's e2-micro stay free and keep their disk; Render's free service sleeps after 15 idle minutes and has no lasting disk, so Grove's database can't live there. Both free ones ask for a bank card. Look the limits up again on the day.
2. The owner makes a free Expo account and picks Grove's Android name (for example `ng.grove.app`; he decides it when he starts on this, 19 Dec 2026: ask then). **The name can never change later.**
3. Add `android.package` to `app.json`, and `eas.json` with a profile that makes an `.apk` (`distribution: internal`, `android.buildType: apk`) and has `EXPO_PUBLIC_API_URL` set to the server. Keep Expo's signing key safe: an update signed with another key can't be installed over the old app.
4. Put the `.apk` on Grove's own web address with a "Download for Android" page that shows the steps (open the file, allow installs from this browser). New wording needs the owner's OK.
5. The web app on the same address works on any phone as well (Add to Home Screen), also on iPhone.
6. **Google's new rule:** from 2027, in every country, Android apps from outside the Play Store must come from a developer Google has checked. Free for up to 20 devices; for more, one payment of US$25 and an ID. Already so in 4 countries since 30 Sept 2026, not Nigeria.
7. Phones don't update such an app by themselves: use the minimum app version in Admin > Settings, and send people to the download page.

**Also for item 10 (security review, 19 Dec 2026):**
- Set `WORKOUT_APP_ENV=production`, `WORKOUT_APP_SECRET_KEY`, `ALLOWED_ORIGINS` and `GROVE_SETUP_CODE` on the server. Never use `start-workout-app.sh --tunnel` for real people.
- Tell the server which proxy it's behind (uvicorn `--proxy-headers --forwarded-allow-ips`), or every visitor looks like one address and the speed limits stop working. Never trust that header from anyone else.
- Keep the speed limits in a shared store such as Redis once more than one copy of the server runs: today they live in the server's memory.
- Give the web app a content policy in the host's headers, like the one the admin site has.
- Keep backups in another place, encrypted, with pictures too. Try one real restore.
- **Reviews still open. The app no longer says so on the screen (owner, 19 Dec 2026), so this list is the only reminder:** the 15 daily tips (pregnancy, after birth and 65+ above all), the lessons, the focus workouts, the run safety line, the food guide, how to load a backpack, and the Help answers about pain and pregnancy. Trainer, doctor or midwife, dietitian.
- Leave `WORKOUT_APP_DRAFTS` unset on the real server, so content that isn't approved is held back.
- Google Play wants a web address where people can ask for deletion without the app: give it the web app's address and the steps Me, Account, Delete my account. Check with the rules of that day.
- The privacy text must name: health answers, height and weight, runs with their route, photos, bio, posts, who can see what, the selfie in an appeal and that it is deleted with the answer, food barcodes looked up at Open Food Facts, backups of 14 days, and how to download and delete.
- Pay an outside security tester before opening to the public. A review by the one who built it isn't enough.

---

### Item 11 (last of the building). Rebuild every screen in the mint and teal look — BUILT 19 Dec 2026, the app and the admin site

**REPLACED (11 Dec 2026): build it from `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md`,** with the reference pictures made from `Coding tasks/12 UI image prompts, mint and teal look (11 Dec 2026).md`. The owner chose a new look (pale mint `#ECF5EF`, teal `#0D9488`, white cards, glass only on buttons and small things) and approved the rebuilt signed-out pages ("yes and let's implement this"). The garden-look files (05, 07, 08, 10) and code were deleted on 11 Dec 2026.

**Owner, 10 Dec 2026:** "rebuild the screens to fit the welcome screen ... using the welcome pages as the blueprint ... matching screens of the whole app, screens done and yet to be done ... the colour specification, everything it needs ... we can finish all tasks before rebuilding the screens."

- **Do it after items 1 to 10**, so each screen is rebuilt once, with its final features.
- **The full instructions are in `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md`**: the design system (colours, fonts, every shared piece, motion, layout), then every screen one by one (what's on it, top to bottom, its states, which file), the order to rebuild them in, and the checks.
- **Reference pictures:** the owner generates them with `Coding tasks/12 UI image prompts, mint and teal look (11 Dec 2026).md`. A picture is a guide for the look; the written spec in 11 decides the content and wording.
- **Never change what a screen does** while rebuilding its look: same logic files, same wording, same tests passing.


##### Item 1, step 4e: "Sign in with Google" — POSTPONED TO PRE-LAUNCH (Item 10)
* **Owner decision (16 Dec 2026):** Put on hold until launch because Google Sign-In cannot run in Expo Go (needs native store/dev builds with `@react-native-google-signin/google-signin`) and only works on `localhost` or production `https://` domains.
* **Already built & tested:** `POST /v1/auth/google`, `POST /v1/auth/google/complete`, `apps/api/test_google_signin.py`, `apps/web/utils/googleSignIn.ts`, and `GoogleDetailsForm` (`"A few details first"`).
* **Pre-launch checklist (complete in Item 10 before store/web release):**
  1. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `WORKOUT_APP_GOOGLE_CLIENT_ID` in production env, and add the production `https://` domain to Google Cloud Console (`grove-516518`) Authorised JavaScript origins and redirect URIs.
  2. Install `@react-native-google-signin/google-signin` via `npx expo install` and configure iOS/Android OAuth client IDs for the real store builds.
  3. Re-test Google Sign-In on production web, iOS, and Android.

---

### Item 12. Three levels of firewall

**Owner, 19 Dec 2026:** "after we are done write in the plan to set up 3 levels of firewall to the app after all securing every possible parts of the app". Do this when items 9, 10 and 11 are done and the server is online, and before the public is let in. Each level works alone, so a hole in one is still covered by the others.

**Level 1: in front of the server (the edge).** Strangers only ever reach this, never the server itself.
- Put the app, the admin site and the server's address behind a service that filters traffic, for example Cloudflare. Which one, and what it costs, is the owner's choice: look up today's prices first.
- Only HTTPS. The server's real address is never published.
- Turn on protection against floods (DDoS) and the ready-made rules against common attacks (a web application firewall, WAF).
- Stricter speed limits on `/v1/auth/*` and `/v1/admin/*` than on the rest.
- The admin site opens only for named staff emails (for example Cloudflare Access), before Grove's own staff sign-in and emailed code.
- **Check:** the server's own address doesn't answer from outside; a burst of sign-ins is stopped here; the admin site asks who you are before it loads.

**Level 2: on the server and its network.** Everything is closed unless it's on this list.
- The host's firewall and the server's own (`ufw`) both refuse everything that comes in, except HTTPS from level 1's addresses.
- The server is managed only with SSH keys, never passwords, and only through a private connection (VPN) or one fixed address.
- The database has no public address. Only the app's server may reach it, with its own account that can't do more than the app needs.
- The app runs as a user without admin rights. Security updates install by themselves. Repeated failed SSH tries are blocked (`fail2ban`).
- What goes out is limited too: the email sender, Expo's push service, Google sign-in, and the backup place.
- **Check:** scan the server from outside (`nmap`): only HTTPS is open. The database can't be reached from anywhere but the server.

**Level 3: inside Grove.** Partly built already.
- **Built:** `apps/api/shield.py` (size limits, safety headers), speed limits on every address, sign-in locks, permission checks, the community's text checks.
- **To build:** an address that keeps failing sign-ins across many accounts, or keeps asking for things it may not have, is paused for a while. Choose the numbers from real traffic first: in Nigeria many phones share one address, so a strict limit would lock out ordinary people.
- **To build:** System health shows how many requests each rule stopped, and tells the Super admin when that jumps. Counts only, no addresses kept longer than 30 days.
- **Check:** `test_security.py`, plus a new test for each rule here.

**Done when:** all three checks pass, switching off any one level still leaves the other two working, and the outside tester from item 10 has tried it.

