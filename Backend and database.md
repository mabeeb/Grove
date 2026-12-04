# Backend and Database

Workout App 1.0 · 8 Nov 2026 · the server, the database, accounts, the admin site, the leaderboard, and privacy · a plan to code from, not code

You're building your own backend. This file says what it must do and how the parts fit together. The flows are drawn in `Flowcharts.md`, charts 9 to 12. The decisions behind it are in `Design decisions (7 Nov 2026).md`, sections 15 and the latest-clarifications section. Health answers are processed locally for safety; server sync is a separate opt-in.

## 1. What the backend does

1. **Accounts:** sign-up, sign-in, email codes, forgotten passwords, and account recovery. Ages 13–17 need a parent or guardian consent checkbox before their account data syncs (decided 11 Nov 2026). Record the wording, version and time; legal review must confirm it's enough.
2. **Sync:** keeps the phone and laptop aligned for non-health data; health answers and health check-ins sync only with separate opt-in consent.
3. **Content:** serves the exercise library, lessons and quizzes, which staff upload and edit on the admin site.
4. **Staff and rights:** a super admin gives people roles. Each person sees and does only what their roles allow.
5. **Points and leaderboard:** awards points, runs the weekly groups, and ranks people by state, in Nigeria and worldwide.
6. **Insights:** an overview of the whole app and of each section, built from anonymous totals.
7. **Community:** the members' community (posts, reactions, comments, reports and blocks; adults only; added 12 Nov 2026, details in `Community (12 Nov 2026).md`), a feedback and safety inbox, and announcements to users.
8. **Settings and system health:** points values, feature switches, legal text versions, backups and errors.
9. **Privacy:** consent records, "Download my data", and "Delete my account".
10. **Reminders:** web push notifications on training days.

## 2. Recommended stack

**Decided 11 Nov 2026:** a **React Native** app, a **Python/FastAPI** backend and **PostgreSQL**. V1 is free, with no payments, and AI waits for V2. The rows below are updated to match.

**What this means for the plan engine (changed 28 Nov 2026, owner decision):**
- The Python engine (`Plan templates/`, `Decision Model/`) runs on the server and is the only plan engine. Making a plan, including the first one, needs the server, but not an account.
- Check-ins must still work offline, so the app keeps an offline copy of the check-in rules and of rating a move, used only when the server can't be reached.
- The shared cases in `Decision Model/parity/` (made by `make_parity_cases.py`) are run against both, so the copy gives the same answers.

`Decisions and pre-build (11 Nov 2026)/Backend pre-build review.md` lists what else still needs reconciling.

| Part | Recommendation | Why |
| --- | --- | --- |
| Language | **TypeScript** for the React Native app and the admin site; **Python** for the server | Decided 11 Nov 2026. Was: TypeScript everywhere |
| Server | **FastAPI** (Python) | Decided 11 Nov 2026. Was: Node.js with Fastify or NestJS |
| Admin site | **Your API, plus an admin toolkit** (Refine or React Admin) | Decided 8 Nov 2026. The toolkit gives you ready-made tables, forms, filters, sign-in and permission checks. The rules stay in your API |
| Database | **PostgreSQL** | Relations (users, roles, plans) plus `jsonb` columns for flexible data like a week's plan. **4 Dec 2026, stated by user: "SQLite for now"**: development stays on SQLite (`apps/api/data/workout.sqlite3`) and moves to PostgreSQL before launch, when the hosting is chosen (build guide, build queue item 9) |
| Files | S3-compatible storage (for example Cloudflare R2 or Backblaze B2) behind a CDN | For exercise images and short videos. Keep videos short and compressed: data costs your users money |
| Email | A transactional email service (for example Amazon SES, Brevo, or Resend) | For codes, staff invites, and account notices |
| Google sign-in | Google Identity Services | Free; most Android users already have a Google account |
| Push | Firebase Cloud Messaging for Android and Apple's push service for iPhone, through React Native (11 Nov 2026) | Was: Web Push for an installed web app. Laptop users of a web version would still need Web Push |
| Charts on the admin site | A chart library that comes with your toolkit, or Recharts | For the dashboards in section 11 |

**Alternative.** Python with FastAPI and PostgreSQL works just as well. The cost is writing the plan engine twice: Python on the server, JavaScript in the app.

## 3. How the parts fit together

```
One repository
├── apps/web      The app (phone and laptop), offline-first
├── apps/admin    The admin site (laptop), staff only
├── apps/api      The server: accounts, sync, content, points, insights
└── packages/
    ├── engine    The plan engine, shared by all three
    └── shared    Types, validation rules, permission keys
```

- **Offline first.** The app saves everything on the device first (IndexedDB), then sends a queue of changes when it's online. Workouts never wait for the network.
- **Guest to account.** The plan, logs, and non-health data can sync when the account is made. Health answers/check-ins sync only if the user separately opted in; otherwise they remain on the device.
- **Content bundle.** The app downloads the whole published library and lessons once, then only the changes (by content version). Media loads when it's first viewed, then stays cached.
- **Who decides what:**
  - The plan engine runs in the app. The server re-runs it to check that nothing unsafe got in.
  - Points and rankings are always worked out by the server.
- **Events.** Every meaningful action is saved as an event (`workout_finished`, `checkin_done`, `lesson_read`, and so on). Points, the leaderboard and the dashboards all read from events. New features in 2.0 can read them too, back to day one.
- **Conflicts:**
  - Answers: the newest edit wins.
  - Logs and events: kept as a list, never overwritten.
  - Level: only the weekly review changes it (`Plan engine.md`).

## 4. Accounts and sign-in

| Flow | How it works |
| --- | --- |
| Save your plan | Shown after "Your plan is ready". Choices: Continue with Google, Use email, or Not now (asked again after the first workout, then never again) |
| Sign up with email | Email, password (at least 8 characters, checked against common passwords), nickname (from question 1.0), and consent ticks. A 6-digit code goes to the email to verify it |
| Sign in | Google, or email and password. "Stay signed in" lasts 60 days on that device |
| Forgot password | Enter email → 6-digit code → new password. All other devices are signed out |
| Lost email or Google account | First choice: the backup email set in Account. Otherwise a recovery request (old email, new email, nickname, roughly when you joined, your last workout), which Support checks by hand. The old email gets a notice either way |
| Teens (13 to 17) | **11 Nov 2026:** can create an account, but nothing syncs until a parent or guardian consent checkbox is ticked. Store the wording version and time with the user. Teen exercise limits apply. **No leaderboard or community** until the legal review. That review must confirm whether the checkbox is enough. |
| Under 13 | No account, and onboarding stops |
| Sign out | Sign out on this device, or sign out everywhere (Account page) |
| Staff | Invited by email from the Team page. They must set up 2-step sign-in (an authenticator app) before seeing anything |

**Codes:**
- 6 digits, valid for 10 minutes, with 5 tries.
- At most 3 codes per email an hour.
- Stored hashed, never as plain digits.

**Passwords:**
- Hashed with Argon2id. Never logged, never emailed.

**Sessions:**
- A short-lived access token (15 minutes) plus a refresh token.
- The refresh token is stored hashed, rotated on every use, and kept in an httpOnly secure cookie on the web.

## 5. Staff, roles, and what each person sees

**How rights work**
- **Rights are permissions.** Each one is a small key, such as `content.publish`.
- **Roles are named bundles of permissions.** A person can hold several roles, and their rights are everything those roles give.
- **What a person sees depends on their rights.** The admin menu only shows sections they have at least one permission for. Buttons they can't use don't appear: an editor never sees "Publish".
- **The server checks the permission on every request.** Hiding a button is for comfort, not security.

**Built-in roles**

| Role | Can do |
| --- | --- |
| **Super admin** | Everything, including creating custom roles, granting any role, and adding another super admin. That's you. Add **one backup super admin** you trust, so you can never be locked out. The last super admin can't be removed |
| Admin | Everything except granting admin or super admin, creating roles, and system settings |
| Content editor | Write and edit exercises, lessons and quizzes, and upload media. Can't publish |
| Content reviewer | Check and publish others' edits. Can pause an exercise flagged by a safety alert |
| Moderator | Leaderboard reports: hide or reset nicknames. Community posts (12 Nov 2026): keep, remove, mute for 7 days, remove from the community, and decide appeals on others' removals |
| Support | Account details (never health answers), recovery requests, data download and deletion requests, and the feedback inbox |
| Communications | Write and send announcements |
| Viewer | See the dashboards (totals only) |
| Trainer (2.0) | Assign plans to clients who accepted them, and see what each client chose to share |

**Custom roles.** The super admin can make new roles by ticking permissions, for example "Lagos community lead" = Viewer + Communications for Lagos only (2.0: rights limited to one state).

**Permission keys** (in `packages/shared`):

| Area | Keys |
| --- | --- |
| Insights | `insights.view` |
| Content | `content.edit`, `content.publish`, `content.pause`, `media.upload` |
| People | `users.view`, `users.recover`, `users.suspend`, `privacy.handle` |
| Leaderboard | `leaderboard.view`, `leaderboard.moderate` |
| Community | `feedback.handle`, `announcements.send`, `community.moderate` (12 Nov 2026; Super admin, Admin and Moderator) |
| Team | `staff.invite`, `roles.grant`, `roles.grant_admin`, `roles.create`, `superadmin.grant` |
| Settings | `settings.points`, `settings.switches`, `settings.legal`, `system.view` |
| Records | `audit.view` |
| 2.0 | `plans.assign`, `clients.view` |

**Staff profile.** Every staff member has a "My admin profile" page with their name and email, their roles, a plain list of what they can and can't do, 2-step sign-in status, devices signed in, and their own recent actions. A "Request more access" button sends a note to the super admins.

**Rules:**
- **No role can read health answers, not even super admin.** Dashboards show totals only.
- Staff need 2-step sign-in.
- Granting roles, settings changes and deleting things ask for the password again if the last sign-in was over 15 minutes ago.
- Every staff action goes in the audit log.

## 6. Database tables (PostgreSQL)

Safety answers are used locally to filter the plan. Syncing health answers/check-ins to the server is optional and requires separate consent. If the user declines or withdraws it, health data stays on the device; non-health account data may still sync. Staff have no row-level access to health answers. Users can view their own history; admin dashboards show aggregate-only data.

**Accounts**

| Table | Main columns |
| --- | --- |
| `users` | id (uuid), email, email_verified_at, password_hash (null for Google-only), backup_email, nickname, date_of_birth (private; required for exact age bands), status (active, suspended, deleting), created_at |
| `auth_identities` | user_id, provider (google, email), provider_user_id |
| `refresh_tokens` | id, user_id, token_hash, device_name, created_at, last_used_at, revoked_at |
| `email_codes` | id, email, purpose (verify, reset, staff_invite), code_hash, expires_at, attempts, used_at |
| `recovery_requests` | id, old_email, new_email, nickname, details, status, reviewed_by, reviewed_at |
| `consents` | user_id, kind (terms, privacy, health_sync, leaderboard, community), version, given_at, withdrawn_at |

**Plans and progress**

| Table | Main columns |
| --- | --- |
| `answers` | user_id, key (as in `Questionnaire.md`), value (jsonb), updated_at; health keys sync only with separate health-sync consent |
| `plans` | id, user_id, **source** (engine, trainer), template_id, family, days, level, minutes, week (jsonb), reason (built, rebuilt, start_over, harder, assigned), created_by, created_at, is_current |
| `checkins` | user_id, date, energy, sleep, body, areas (jsonb), went_lighter; health fields sync only with separate health-sync consent |
| `workout_logs` | id, user_id, plan_id, date, started_at, finished_at, items (jsonb), ended_early, hurts (jsonb) |
| `walks` | user_id, date, minutes |
| `weekly_reviews` | user_id, week_start, feel, sleep_hours (personal history only; not used for plan decisions), decision, level_before, level_after |
| `lesson_progress` | user_id, lesson_id, read_at, quiz_passed_at, attempts, answers (jsonb) |
| `reminders` | user_id, days, time, push_subscription (jsonb) |

The `after_birth.c_section` answer is stored as context. It does not independently change the plan; all post-birth users use the same clearance gate unless qualified reviewers approve additional C-section-specific rules.

**Content**

| Table | Main columns |
| --- | --- |
| `exercises` | id (slug), name, status (draft, in_review, published, paused, retired), version, **locale** (en now), tags (every field in `Exercise library/Library fields.md`), writeup (jsonb: about, steps, breathing, mistakes, easier, harder, support, safety, tips), media_ids |
| `lessons` | id, module, position, title, body (markdown), status, version, locale |
| `quiz_questions` | lesson_id, position, prompt, options (jsonb), correct, why |
| `content_versions` | id, item_type, item_id, version, snapshot (jsonb), edited_by, reviewed_by, published_at |
| `media` | id, kind (image, video), storage_key, bytes, alt_text, uploaded_by, used_by (jsonb) |

Equipment matching: `answers.equipment` uses the option IDs in `Questionnaire.md`. **V1 (11 Nov 2026):** `sturdy_chair`, `wall`, `table_or_counter`, `doorway`, `stable_step`, `backpack`, and `none` (exclusive). There are no bottles, dumbbells or bands, and `backpack_or_bottles` needs the backpack. Exercise equipment tags must use the same IDs, and the plan picker excludes an exercise if the user has not checked its required item. **Since 12 Nov 2026, wall and doorway are used only when ticked**, like every other item.

**Staff and rights**

| Table | Main columns |
| --- | --- |
| `permissions` | key, area, description |
| `roles` | id, name, description, built_in (true for the roles in section 5) |
| `role_permissions` | role_id, permission_key |
| `user_roles` | user_id, role_id, granted_by, granted_at, revoked_at |
| `staff_invites` | email, role_ids, invited_by, sent_at, accepted_at |
| `access_requests` | user_id, note, status, handled_by |

**Leaderboard and points**

| Table | Main columns |
| --- | --- |
| `events` | id, user_id, kind, data (jsonb, never health answers), happened_at, received_at |
| `points_events` | id, user_id, kind, points, source_event_id, week_start, created_at. A unique key on (user_id, kind, source_event_id) stops double awards |
| `leaderboard_members` | user_id, opted_in_at, left_at, **country** (ISO code, such as NG), **state** (Nigerian state or FCT, or null), group (adult, teen), hidden_by |
| `leagues`, `league_members` | week_start, group; league_id, user_id, points |
| `rank_snapshots` | period (week, month, all_time), period_start, scope (group, state, country, world), scope_key, user_id, rank, points |
| `reports` | id, reporter_id, target_user_id, reason, status, handled_by. **12 Nov 2026:** plus target_type (nickname, post, comment), target_id, note and counts_for_auto_hide, so community reports use the same table |

**Insights, community, and settings**

| Table | Main columns |
| --- | --- |
| `daily_stats` | date, metric, dimension (for example state or level), value. Built each night from `events`, so dashboards load fast |
| `feedback` | id, user_id (nullable), kind (feedback, bug), rating, text, app_version, status, handled_by |
| `safety_alerts` | id, exercise_id, area, count_this_week, usual_count, status (new, checked, paused), handled_by |
| `announcements` | id, title, body, audience (jsonb: everyone, state, level, adults only), channel (card, push), scheduled_at, sent_at, created_by, reach |
| `settings` | key, value (jsonb), version, changed_by, changed_at. Holds points values and app texts |
| `feature_switches` | key, on, audience (jsonb), changed_by, changed_at |
| `legal_documents` | kind (terms, privacy), version, body, published_at. A new version asks everyone to agree again |
| `audit_log` | id, actor_id, action, target_type, target_id, details (jsonb, never health data), created_at |
| `data_exports` | user_id, requested_at, ready_at, file_key, expires_at |
| `deletions` | user_id, requested_at, erase_after, cancelled_at, erased_at |

**The members' community (added 12 Nov 2026):** `community_members`, `community_posts`, `community_comments`, `community_reactions`, `community_blocks`, `moderation_actions` and `appeals`. Their columns are in `Community (12 Nov 2026).md`, section 9. Add `community.blocked_words` and the community limits to `settings`, and a `community` feature switch.

**Reserved for 2.0** (create the tables now, empty)

| Table | Main columns |
| --- | --- |
| `trainer_clients` | trainer_id, client_id, status (invited, accepted, ended), shares (jsonb) |
| `organizations` | id, name, kind (school, gym, company), state, created_by |
| `organization_members` | organization_id, user_id, role |

## 7. API (REST, under `/v1`)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register` · `/auth/verify-email` · `/auth/login` · `/auth/google` · `/auth/refresh` · `/auth/logout` · `/auth/logout-all` · `/auth/forgot-password` · `/auth/reset-password` · `/auth/recovery-request` |
| Me | `GET /me` · `PATCH /me` · `GET` and `PUT /me/answers` · `GET /me/plan` · `POST /me/plan/rebuild` · `/me/plan/start-over` · `/me/plan/harder` (11 Nov 2026, rule B: saves the chosen harder versions as a pending request; the weekly review activates it at the next allowed step-up. See `Home equipment and new features (9 Nov 2026).md`, section 5.1) · `/me/plan/change` (structured "Change my plan" reasons, section 5.2) · `/quick-workout` (a one-off session, section 5.3) |
| Sync | `POST /sync`: sends the device's queued changes and events since its last cursor, and returns the server's changes and a new cursor. Reject health fields unless separate health-sync consent is active. |
| Content | `GET /content/version` · `GET /content/bundle?since=&locale=` (public, cached by the CDN) |
| Lessons | `POST /lessons/:id/read` · `POST /lessons/:id/quiz` |
| Leaderboard | `POST`, `PATCH` and `DELETE /leaderboard/membership` (with country and state) · `GET /leaderboard/group` · `GET /leaderboard/state?period=` · `GET /leaderboard/everyone?period=` · `POST /reports` |
| Privacy | `PATCH /me/consents` · `POST /me/export` · `GET /me/export/:id` · `POST /me/delete` · `POST /me/delete/cancel` |
| Feedback | `POST /feedback` |
| Community (12 Nov 2026) | `/community/*`: membership, feed, cards, posts, comments, reactions, reports, blocks, notices and appeals. Adults only; every request checks age, membership, the switch, the text rules and blocks (`Community (12 Nov 2026).md`, section 10) |
| Reminders | `PUT /me/reminders` |
| Admin | `/admin/me` (my profile and permissions, used to build the menu) · `/admin/insights/:section` · `/admin/content/*` · `/admin/media/*` · `/admin/users/*` · `/admin/leaderboard/*` · `/admin/feedback/*` · `/admin/safety-alerts/*` · `/admin/community/*` (12 Nov 2026) · `/admin/announcements/*` · `/admin/team/*` (invite, grant, revoke) · `/admin/roles/*` · `/admin/settings/*` · `/admin/switches/*` · `/admin/legal/*` · `/admin/system` · `/admin/recovery/*` · `/admin/reports/*` · `/admin/audit` |

Every admin endpoint checks a permission key from section 5, never just "is staff".

## 8. Points and the leaderboard (agreed)

**Changed 28 Nov 2026, stated by user:** streaks add points, there's no fixed weekly cap, and the other actions give fewer points so farming doesn't pay. The table below is the approved one (the reasons and examples are in `New features plan (28 Nov 2026).md`, section 5).

Points reward consistency, not intensity. A fully completed planned week is worth 60 workout points at every level, distributed across the user's planned days. There is no separate completion bonus.

| Action | Points | Limit |
| --- | --- | --- |
| Finish a planned session (lighter or safe-swapped versions count fully) | 60 ÷ planned days: 1 day = 60 (added 12 Nov 2026); 2 days = 30 each; 3 = 20; 4 = 15; 5 = 12 | Each planned session, once |
| Session streak bonus (28 Nov 2026) | +1 | Each planned session finished while the session streak is 3 or more |
| Week streak bonus (28 Nov 2026) | 5, plus 1 for every 4 weeks of the current week streak (weeks 1 to 3: 5; 4 to 7: 6; 8 to 11: 7; week 52: 18). No top limit | Once per full streak week |
| Daily check-in | 1 (was 2) | Up to 6 per week (6) |
| Rest-day walk or movement break logged | 2 (was 3) | Up to 3 per week (6) |
| Weekly review | 3 (was 5) | Once per week |
| Read a lesson | 2 (was 3) | First completion only; up to 3 lessons per week (6) |
| Pass a quiz | 3 (was 5) | First pass per unique quiz/account; up to 3 point-earning quiz passes per week (9) |
| ~~Daily sign-in (added 9 Nov 2026)~~ | 0 (removed 28 Nov 2026; was 1) | |

- **No fixed weekly maximum** (28 Nov 2026). Each action keeps its own limit, so the only part that grows is the week streak bonus. A full 3-day week is 96 in the first week, 98 once the session streak is 3 or more, and 111 after a year of full weeks. ~~Weekly maximum: 117 points~~ (the old rule).
- Food scans, progress photos, reminders and tips earn nothing.
- Quiz access and retries remain unlimited. Repeating a quiz or passing the same quiz again earns no additional points. Enforce the limits and first-pass rule on the server.
- No points for extra sessions, “Make it harder,” extra reps, pushing through pain, or a separate weekly-completion bonus.
- An unwell or medically stopped day is treated as rest, not as a failed workout. The app must never reward pushing through a safety stop.
- Values live in `settings`; changed values take effect from the following Monday.

**Boards (updated 11 Nov 2026)**

| Board | Who's in it | Shows | Periods |
| --- | --- | --- | --- |
| Everyone (global) | Everyone on the leaderboard | Top 50, plus your own rank | This week, this month |
| My country (optional) | Everyone who picked the same country | Top 50, plus your own rank | This week, this month |
| My group (default tab; decided 11 Nov 2026) | An automatic group of up to 30 people who joined around the same time; no invite teams | Everyone in the group | This week |
| Admin only | Every country, every period | Leaders per country, top 10 in the world, all time | Week, month, all time |

- **Country:**
  - Optional, picked by the user when joining, and changeable or removable in Privacy.
  - No GPS or automatic location.
  - The 8 Nov state boards are dropped: the 11 Nov scope is global plus country.
- **Display:** nickname only. Never age, gender, health answers or location.
- **Reset (decided 11 Nov 2026):** every board resets on Monday at 00:00 Nigeria time (Africa/Lagos, WAT), the same moment for everyone, wherever they live. Weekly points caps and groups use the same week.
- **Teens (13 to 17):** no leaderboard until the legal review (11 Nov 2026). Before, teens were ranked only with teens.
- **Ties** go to whoever got there first.
- **Checks on the server:**
  - A session counts only if it was open for at least half its planned time.
  - At most one planned session counts per day.
  - The per-action weekly limits above are enforced.
- **Who sees what:**
  - Others see your nickname, your initials badge, your state or country, and your points.
  - Nobody sees your level, plan, health answers or photo.

## 9. Privacy and the NDPA

- **Consent:**
  - Separate ticks for terms, optional health-answer sync, and leaderboard participation.
  - **4 Dec 2026, stated by user: "sync everything".** Health answers and check-ins sync to the account with no separate health-sync tick (the app already did this since 2 Dec 2026). This replaces the optional health-answer sync above and in sections 1, 3 and 4. The legal review below must confirm it before launch.
  - Health questions remain required for a personalized plan; answers are applied on-device whether or not server sync is allowed.
  - Each consent is saved with its wording version and date. Withdrawing health-sync consent deletes synced health answers from the server; local safety filtering continues, and non-health account sync remains available.
- **Data kept to the minimum:**
  - Health answers are stored as answers only (yes/no and choices), never as free text.
  - Full date of birth is private and used only for exact age-band transitions and product safety rules. Staff see age bands, not a user's date of birth. It is not displayed on profiles or leaderboards.
  - State, not address, and only for leaderboard members.
- **Dashboards:**
  - Show totals only.
  - Any number covering fewer than 10 people is hidden ("fewer than 10").
  - No staff page lists one person's check-ins, health answers or soreness.
- **Download my data:** a file (JSON plus a readable summary) is made within 24 hours and can be downloaded for 7 days.
- **Delete my account:**
  - After a 7-day grace period (cancel any time by signing in), everything is erased.
  - The audit log keeps "account deleted" with no personal details.
  - Backups age out within 35 days.
- **Teens:** ages 13–17 need a parent or guardian consent checkbox before account data syncs (11 Nov 2026), and have no leaderboard or community for now. Legal review must confirm whether the checkbox is enough, and the rules for age data and health data, before launch.
- **To check against the Act or with a lawyer before launch:**
  - Where the servers may be (rules on sending data outside Nigeria).
  - Whether you must register with the NDPC.
  - Whether you need a data protection impact assessment, which is likely, because the app stores health data.
  - Whether health answers and check-ins may sync without a separate consent tick (the owner's 4 Dec 2026 choice).

## 10. Security checklist

- HTTPS everywhere.
- Rate limits on sign-in, codes, and recovery.
- Argon2id passwords.
- Hashed codes and tokens.
- Rotating refresh tokens.
- 2-step sign-in for staff.
- Least-privilege roles.
- Permission checks on every admin request.
- Audit log.
- Encrypted daily backups, with a restore tested every month.
- Secrets kept out of the code.
- No health data in logs, events or analytics.
- Uploads checked for file type and size.
- Admin site on its own address (for example `admin.yourapp.com`), staff only.

## 11. The admin site (laptop)

The menu is grouped, and each person sees only the pages their permissions allow. Wireframes are on the canvas, in the "Admin site" rows.

| Group | Page | What it does | Needs |
| --- | --- | --- | --- |
| Insights | **Overview** | The whole app at a glance: active users, sign-ups, workouts, onboarding finish rate, week-2 return, plus a card for every section with its alerts | `insights.view` (staff without it see their own work summary instead) |
| Insights | **People** | Sign-ups over time, active users, age groups, states, guests vs accounts, deletion requests. Search for a person (account details only) | `users.view` |
| Insights | **Training** | Plans by level, days and minutes; sessions done vs planned; check-in and "go lighter" rates; weekly review results and level changes; most common swaps; doctor stops | `insights.view` |
| Insights | **Leaderboard** | Members and how many share a state; leader of every state; top 10 in Nigeria and the world; week, month, all time; adults or teens; open reports | `leaderboard.view` |
| Content | **Exercises** | The library with status, search, and a strip of insights: most viewed, most "Something hurts", missing media | `content.edit` |
| Content | Exercise editor | Every tag, the write-up, media, preview, library checks, Submit / Publish / Pause | `content.edit` (`content.publish` to publish) |
| Content | **Media** | Every image and video: where it's used, size, missing alt text, upload | `media.upload` |
| Content | **Lessons** | Finish rate per lesson, first-try pass rate per quiz question (to spot confusing questions), and the lesson and quiz editor | `content.edit` |
| Community | **Feedback and safety** | Safety alerts (an exercise with far more "Something hurts" than usual, with a Pause button), feedback, bug reports | `feedback.handle` (`content.pause` to pause) |
| Community | **Community posts** (12 Nov 2026) | Reported posts and comments, auto-hidden first; keep, remove (naming the rule), mute for 7 days, or remove from the community; appeals, decided by a different moderator. Never shows age, location, email or health answers | `community.moderate` |
| Community | **Announcements** | Write an in-app card or a notification; pick everyone, a state, a level, or adults only; schedule it; see past ones. Never aimed using health answers | `announcements.send` |
| Community | Requests | Account recovery requests, leaderboard reports, data download and deletion requests | `users.recover`, `leaderboard.moderate`, `privacy.handle` |
| Admin | **Team** | Staff list with roles; invite someone by email; change their roles; add a backup super admin | `staff.invite`, `roles.grant` |
| Admin | **Roles** | Built-in and custom roles, and what each can do; create or edit a custom role | `roles.create` (super admin) |
| Admin | **Settings** | Points values, feature switches, terms and privacy notice versions, minimum app version, maintenance message | `settings.*` |
| Admin | **System health** | Server, database, sync errors, email delivery, push, storage, backups and the last restore test, app versions in use | `system.view` |
| Admin | Audit log | Who did what, and when | `audit.view` |
| You | **My admin profile** | Your details, roles, what you can and can't do, 2-step sign-in, devices, your recent actions, "Request more access" | Everyone on staff |
| 2.0 | Trainers | Shown greyed out until 2.0 | `plans.assign` |

**Publishing content:**
1. Draft.
2. In review.
3. Published.
   - The reviewer must be a different person from the editor.
   - Publishing runs the same checks as `Exercise library/library_tools.py check`: every tag filled in, families and ranks consistent, no gaps for any user type.
4. Paused: a safety alert can take an exercise out of sessions straight away, until a reviewer checks it.
5. Retired: out of new plans. Existing plans swap it at their next rebuild.

**Dashboards:**
- They read from `daily_stats`, built every night from `events`, so they never slow the app down.
- "Live" numbers (for example, active right now) come straight from the database, with a 5-minute cache.

## 12. Room for version 2.0

| Hook built now | What it allows later |
| --- | --- |
| `plans.source` and `created_by` | Trainer-made plans, still run through the client's safety filters |
| `trainer_clients`, `plans.assign`, `clients.view` | The trainer features, with the client choosing what to share |
| `organizations` and `organization_members` | Schools, gyms and companies, each with its own leaderboard and dashboards |
| `locale` on content, and `?locale=` on the bundle | Yoruba, Hausa, Igbo or Pidgin versions of exercises and lessons |
| `events` from day one | Challenges, badges and new stats, worked out from past activity |
| Custom roles and permission keys | New staff types (for example a school admin) with no new code for the menu |
| `feature_switches` with an audience | Trying a feature with one state or a few people first |
| `/v1` in every path | A `/v2` API without breaking older app versions |
| Separate `apps/` | A trainer site or a mobile app shell later, sharing the same engine and API |

Trainer rules for 2.0:
- **Joining:** a client enters a trainer's invite code and chooses what to share (progress, check-ins; health answers only by a separate tick). The client can end it any time.
- **Plans:** the trainer builds a plan from the library and assigns it. **The client's safety filters still run on it** (`Plan engine.md`): excluded exercises are swapped and flagged to the trainer, never forced on the client.
- **The weekly review:** still runs for the client. The trainer sees the result.

## 13. How to build it, step by step

1. **Foundation.**
   - The repository from section 3.
   - The database with migrations.
   - A test environment and a live environment.
   - Automatic tests.
   - Seed data from `exercises.json` and `Plan templates/test_users.json`.
2. **Content first.**
   - The content tables, the content bundle endpoint, and the admin pages for exercises, media and lessons, with staff sign-in, Team and Roles.
   - The write-ups from the other chat get uploaded here.
   - The app can already read the bundle.
3. **Accounts and sync.** Guest to account, Google and email, codes, recovery, optional health-answer sync consent.
4. **Progress, points and the leaderboard.** Events, points, groups, state and everyone boards, reports.
5. **Insights.** Nightly `daily_stats` and the dashboard pages.
6. **Community and settings.** Feedback and safety alerts, announcements, settings, switches, legal versions, system health. Then the members' community (12 Nov 2026): it comes after step 4, because "My group" uses the leaderboard groups.
7. **Privacy tools.** Download and delete, consent changes.
8. **Before launch.** The NDPA checks in section 9, a security review, a backup restore test, and a reviewer's sign-off on all content.

## 14. Open questions

1. Hosting region (see the NDPA note in section 9).
2. Which email service.
3. Refine or React Admin for the admin toolkit (both are free; Refine is lighter, React Admin has more ready-made parts).
4. Legal review of the product's age, date-of-birth, health-data, and teen-account choices before launch.
5. Whether aggregate dashboards need an additional suppression threshold beyond the existing rule hiding groups under 10 people.
