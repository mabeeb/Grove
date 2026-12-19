# Community

Workout App 1.0 · 12 Nov 2026 · who can join, what people can post, reports and blocks, moderation, the data and the API · a plan to code from, not code · **the rules need a legal review before launch**

## Decided

**On 11 Nov 2026** (`Decisions and pre-build (11 Nov 2026)/Product decisions and open flows.md`):
- Community is in V1.
- People share progress, react, comment, report and block.
- No messaging between members.
- Admin moderation.
- Off for teens until the legal review.

**On 12 Nov 2026** (your answers in the desktop app):
- **Where:** Me › Community, next to Leaderboard.
- **Posts:** progress cards and short text. No photos or videos in V1.
- **Who sees posts:** everyone in the community, with a "My group" filter. The group is the same automatic group of up to 30 as the leaderboard.

Everything else in this file is a proposal to check: the limits, the report reasons, the moderation steps and how long things are kept.

## The community rules

> **19 Dec 2026:** built with the 6 proposed rules in "Grove: things to test later" (`apps/api/community.py`, `RULES`), which replace the 5 below once the owner says OK. Also built differently: cards say "6 moves" instead of "6 of 6 exercises" (the phone doesn't send how many were planned), and a moderator who is the only one on the team may decide a second look on their own removal.

Shown on the Join screen, in Community settings and on the laptop feed. Removal notices name the rule by its number.

1. Be kind. Cheer effort, never looks or size.
2. No health or medical advice. Share what worked for you, not what others should do.
3. No selling, ads or links.
4. Keep private details private: no phone numbers or addresses, yours or anyone else's.
5. Nothing rude, hateful or sexual.

Breaking a rule can get a post removed, a 7-day pause on posting, or removal from the community. The rules get a version number; a new version asks members to agree again.

## 1. Who can join

- **Adults only (18 and over),** worked out on the server from `date_of_birth`.
  - Teens never see Community: the Me row and the "Share" link are hidden.
  - Under 13s have no account.
- **An account is needed.** Posts live on the server. A guest who taps Community sees "Save your plan" first.
- **Joining is a choice.** The Join screen shows:
  - what others see;
  - what they never see;
  - the rules.
  The person ticks "I agree to the community rules". Store this as a `community` consent, with the rules version and time.
- **One nickname** for the leaderboard and the community. It's checked the same way (the rude-word list) and can be reported.
- **Leaving:** any time, in Community settings. Their posts, comments and reactions are hidden at once and deleted within 30 days.

## 2. What people see of each other

| Others see | Never shown |
| --- | --- |
| Nickname and initials badge | Age, date of birth, gender |
| Posts, comments and reaction counts | Location or country |
| | Level, step, plan or points |
| | Health answers, check-ins, "Something hurts" |
| | Photo, email, name |

- There are no profile pages, followers, links or messages.
- Tapping a nickname does nothing in V1.

## 3. Posts

A post is a **progress card**, **up to 280 characters of text**, or both.

**Progress cards** (made by the server from the person's own logs, so they can't be edited or faked):

| Card | Example | Comes from |
| --- | --- | --- |
| Last workout | "Workout done · Full body B · 19 min · 6 of 6 exercises" | A planned session finished in the last 7 days |
| My week | "This week · 2 of 3 sessions done" | The current week's `workout_logs` |
| No card | Text only | |

- **Never on a card:** level, step, weights, pain, check-in answers, health answers, or why something was skipped.
- **Quick workouts** can't be shared. They're outside the plan and earn no points, so the card would compare unlike things.
- **Points:** posting, reacting and commenting earn nothing. Community actions still earn nothing under the 28 Nov 2026 points rules (no fixed weekly cap: `Backend and database.md`, section 8).

**Text rules** (checked when the person taps Post, before anything is saved):
- Up to 280 characters for a post, and up to 280 for a comment.
- **Limits:** 3 posts and 30 comments a day per person, to stop spam.
- **Blocked automatically,** with a message so the person can edit:
  - phone numbers, including Nigerian formats such as `0803 123 4567`, `+234 803 123 4567` and `234803…`, with or without spaces and dashes;
  - email addresses;
  - links and web addresses;
  - words on the rude-word list.
- **The rude-word list:**
  - covers English, Pidgin, Yoruba, Igbo and Hausa;
  - lives in `settings`, so staff can update it without an app release.
- **"Don't share health details"** is a reminder on the New post screen, not an automatic block: a word filter would catch too many harmless posts. Moderators remove posts that give medical advice or share someone else's health.

**Changing a post:**
- **No editing in V1.** The person can delete and post again. This stops a post being changed after people reacted to it.
- **Delete:** your own post or comment, any time. Deleted posts disappear from every feed at once.
- **Comments off:** the person can turn comments off for each post, when posting.

**Sharing from "Workout done":** the Share link opens New post with that session's card. If the person hasn't joined, it opens Join community first.

## 4. Reactions

- **Three, all positive:** Well done, Strong, Keep going.
- **One per person per post.** Tap another to change it; tap the same one to remove it.
- **No dislikes.** Counts are shown; the list of who reacted isn't (V1).
- **No reactions on comments** in V1.

## 5. The feed

- **Two tabs:**
  - **Everyone** (the default);
  - **My group:** posts by people in your current leaderboard group.
- **Not on the leaderboard:** the My group tab explains it and offers "Join the leaderboard".
- **Order:** newest first, with no ranking. Posts from the last 30 days, 20 at a time.
- **Hidden from you:**
  - posts and comments by people you blocked;
  - posts and comments you reported;
  - anything removed or auto-hidden.
- **Notifications:** none in V1.
  - A dot on Me › Community when someone comments on your post. It can be turned off in Community settings.
  - Moderation notices appear as a card the next time the person opens the app.

## 6. Reports and blocks

Every post and comment has a "More" button:
- on someone else's: **Report** and **Block**;
- on your own: **Delete**.

**Report reasons:**
1. Rude or bullying.
2. Hate or harassment.
3. Unsafe exercise or health advice.
4. Selling or spam.
5. Someone's private details.
6. Sexual content.
7. Something else, with a note of up to 200 characters.

**After a report:**
- The post or comment is hidden for the person who reported it, at once.
- They can block the poster in the same step.
- **Auto-hide:** reports from 3 different people hide it for everyone until a moderator checks it. Two reports from the same person count once.
- The poster is never told who reported them.
- **Repeated reporting:** if 5 of someone's reports are dismissed within 30 days, their reports stop counting towards auto-hide. A moderator still reads them.

**Blocking:**
- You stop seeing their posts and comments.
- They can't comment on or react to your posts.
- They aren't told.
- Unblock in Community settings › Blocked people.

## 7. Moderation (admin site)

**A new admin page:** Community › **Community posts**.
- It needs the new permission `community.moderate`.
- The Super admin, Admin and Moderator roles have it.

**The queue:**
- Open reports, grouped by post or comment.
- Auto-hidden items first, then the oldest.
- **Target:** checked within 24 hours.

**What moderators see:**
- the text and card;
- the nickname;
- the reports and their reasons;
- the person's community history (removals and mutes).

They never see health answers, the age (only "18+"), the location or the email.

**Actions:**

| Action | What happens |
| --- | --- |
| Keep | The reports are dismissed, and an auto-hidden item comes back |
| Remove | Pick the rule it broke. The person gets a notice naming the rule (not the reporter), and can ask once for another look |
| Mute for 7 days | The person can read, but can't post, comment or react |
| Remove from the community | The person can't post or rejoin. They can ask once for another look. Consider this after 3 removals in 90 days |

**Asking for another look (appeals):**
- One per removal, with a note of up to 200 characters.
- **A different moderator** decides: Restore, or Keep removed. That decision is final.

**Every action goes in the audit log:** who, what, which rule, when.

**If a post suggests someone is in danger** (self-harm, or a medical emergency):
- the moderator hides it;
- the poster sees a support card with Nigerian help lines.

**[OPEN]** The moderator's guide and the help-line list need writing, with legal advice.

## 8. How long things are kept

| What | Kept |
| --- | --- |
| Posts, comments, reactions | Shown for 30 days, deleted after 90 days |
| Removed posts and comments | 90 days, for appeals and audits, then deleted |
| Reports | 1 year; the reported text is deleted after 90 days |
| After leaving the community | Hidden at once, deleted within 30 days |
| After "Delete my account" | Erased with the rest of the account, after the 7-day wait |

"Download my data" includes the person's own posts, comments and reactions while they exist.

## 9. Database tables

| Table | Main columns |
| --- | --- |
| `community_members` | user_id, joined_at, left_at, rules_version, status (active, muted, removed), muted_until, dot_on (default true) |
| `community_posts` | id, author_id, card_kind (workout, week, none), card (jsonb snapshot), text (≤ 280), comments_on, status (visible, auto_hidden, removed, deleted), group_id (the leaderboard group when posted), created_at, delete_after |
| `community_comments` | id, post_id, author_id, text (≤ 280), status, created_at |
| `community_reactions` | post_id, user_id, kind (well_done, strong, keep_going), created_at; unique on (post_id, user_id) |
| `community_blocks` | blocker_id, blocked_id, created_at; unique on the pair |
| `reports` (extend the existing table) | add target_type (nickname, post, comment) and target_id; reason, note, status (open, kept, removed), handled_by, handled_at, counts_for_auto_hide |
| `moderation_actions` | id, moderator_id, target_type, target_id, action (keep, remove, mute, remove_member, restore), rule, note, created_at |
| `appeals` | id, action_id, user_id, note (≤ 200), status (open, restored, kept), decided_by (never the moderator who removed it), decided_at |

- **Consents:** add `community` to `consents.kind`.
- **Text filter:** add `community.blocked_words` and the limits (posts and comments a day, the auto-hide count) to `settings`.
- **Switch:** add a `community` feature switch, so it can be turned off quickly.

## 10. API (under `/v1/community`)

| Area | Endpoints |
| --- | --- |
| Membership | `POST /membership` (join, with the rules version) · `DELETE /membership` (leave) · `PATCH /membership` (the comment dot) |
| Feed | `GET /feed?tab=everyone\|group&cursor=` |
| Posts | `GET /cards` (the cards this person can share now) · `POST /posts` · `GET /posts/:id` (with comments) · `DELETE /posts/:id` |
| Comments | `POST /posts/:id/comments` · `DELETE /comments/:id` |
| Reactions | `PUT /posts/:id/reaction` (kind) · `DELETE /posts/:id/reaction` |
| Reports and blocks | `POST /reports` (target, reason, note, block) · `GET /blocks` · `POST /blocks` · `DELETE /blocks/:user_id` |
| Notices | `GET /notices` · `POST /appeals` |
| Admin | `GET /admin/community/queue` · `POST /admin/community/actions` · `GET /admin/community/appeals` · `POST /admin/community/appeals/:id` |

**Every request checks, on the server:**
- the person is 18 or over;
- they're a member who isn't removed (and isn't muted, for writes);
- the feature switch is on;
- the text rules in section 3;
- blocks, both ways.

Admin endpoints check `community.moderate`.

## 11. Screens (12 Nov 2026)

On the canvas, in the "Community (12 Nov 2026)" rows.

| Phone | Laptop | What it is |
| --- | --- | --- |
| JoinCommunity | LaptopJoinCommunity | First visit: what others see, the rules, the nickname, "I agree" |
| Community | LaptopCommunity | The feed, Everyone tab |
| CommunityGroup | LaptopCommunityGroup | The feed, My group tab, and the "not on the leaderboard" note |
| NewPost | LaptopNewPost | Pick a card, write up to 280 characters, comments on or off |
| PostDetail | LaptopPostDetail | One post with its comments, and the comment box |
| ReportPost | LaptopReportPost | Report reasons, and "Also block" |
| CommunitySettings | LaptopCommunitySettings | Nickname, the comment dot, blocked people, the rules, Leave |
| PostRemoved | LaptopPostRemoved | The notice after a removal, with "Ask us to look again" |
| | AdminCommunity | The moderation queue and actions |

**Links in:**
- Me (Profile, and the laptop Profile): a Community button next to Leaderboard.
- Workout done (phone and laptop): "Share to Community".
- The admin menu: Community › Community posts.
- Roles, and the role editor: the "Moderate community posts" permission.
- Privacy: "What we store" lists community posts.
- Screens the app opens on its own (Shortcuts): Post removed.

## 12. For the legal review

- Whether 18+ only is right, and if teens can ever join (WHO and the NDPA teen rules).
- **Posts are personal data:** the retention in section 8, and what "Download my data" includes.
- **The community rules** become part of the terms of use, with a version number.
- **Self-declared age:** the app trusts the date of birth. Is that enough for an adults-only space?
- The moderator's guide, the help lines, and when to involve the police.

## 13. Tests to add (yours)

1. Anyone under 18 gets "not allowed" from every community endpoint, and teens never see the Me row.
2. **The text filter:**
   - blocks Nigerian phone numbers in every format above, emails and links;
   - allows ordinary numbers like "3 sets of 12" or "20 min".
3. **Auto-hide:** three different reporters hide a post; one reporter twice doesn't.
4. **Blocks:** a blocked person can't comment or react, and their posts don't appear in the blocker's feed.
5. **No points:** no points event comes from any community action.
6. **Cards:** a card never contains level, step, pain or health fields; a quick workout can't be shared.
7. **Leaving and retention:** posts are hidden at once and deleted within 30 days; removed posts are deleted at 90 days.
8. **Appeals:** the moderator who removed a post can't decide its appeal.
