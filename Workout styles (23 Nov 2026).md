# Workout Styles

Workout App · 23 Nov 2026 · owner decisions of 23 Nov 2026 · **design only: nothing here is built yet** · every move, dose and safety rule below needs the trainer's review, and the dance music needs the legal review

People choose the kind of workout they want, and their whole plan is built in that style, shaped by their answers. The question is 4.4 in `Questionnaire.md`. This file covers how each style builds a week, what happens when an answer limits a style, what the engine and the library need, and what's still open. The injury recovery check, streaks, the guide character and the other upgrades are in `Upgrades from Simple and Liftoff (23 Nov 2026).md`.

## 1. Decided (owner, 23 Nov 2026)

- **One style per plan.** Someone who picks yoga gets yoga plans only; calisthenics, calisthenics only; ballet, ballet-style workouts only. "Normal workout" is the balanced plan the app makes today. This replaces the earlier idea, from the same day, of one main style plus a second style on some days.
- **The answers still shape the plan.** The level, days, minutes, goals, focus area, place, equipment and every safety answer work as they do now. The style decides which moves the plan is built from.
- **An answer that limits the style keeps the style.** For example, yoga with a knee injury is still a yoga plan, built around what's safe for now (section 5). The full style comes back after the injury recovery check is approved by a trainer.
- **Walking and dance plans add a short strength part** (8 to 10 minutes, twice a week), so every muscle group keeps its weekly minimum.
- **Order of work:** design and questions first. The build starts after the owner and the trainer review this file. New moves start as drafts, shown only on the local test server until the trainer approves them.

## 2. Where the idea comes from

- **Liftoff** (screenshots, 17 Nov 2026) ranks people separately for each kind of training ("Weightlifting", "Calisthenics", and a "View All" list).
- **Simple** sells separate Pilates, yoga, walking and calisthenics plans, each through its own quiz.
- **What we do differently:** one app, one health check and one set of answers for every style. The style changes the moves and the shape of a session, never the safety rules.

## 3. The question

| # | Question | Answers | Saved as |
| --- | --- | --- | --- |
| 4.4 | What kind of workouts do you want? | Normal workout · Calisthenics · Yoga-style stretch · Pilates · Ballet-inspired (barre) · Walking workouts · Dance cardio | `workout_style` (`general`, `calisthenics`, `yoga`, `pilates`, `barre`, `walking`, `dance`); no answer means `general` |

- **Each answer shows:** a picture, one line on what a session is like, and later a 5-second preview clip.
- **Goals (4.1) still guide the moves within the style.** For example, "Improve stamina" in yoga favours flowing sequences over long holds, and "Shape a specific area" uses the focus options (4.2 and 4.3) with the style's own moves.
- **The style can be changed anytime** in the profile. The plan is rebuilt, keeping the level and progress.
- **A limited answer says why** instead of being hidden. For example, with 5.3 quiet: "Dance cardio: low-impact steps only (no jumps)".

## 4. How each style builds a week

**The same in every style:**
- the health check and every safety filter (injury areas, pregnancy, 65+, floor, one leg, quiet, space, equipment);
- the three levels;
- days and minutes, and the extra 5 minutes;
- the check-in, the weekly reviews and the flexible options.

**What a style changes:** the moves, the shape of a session, the kind of dose, and what a step-up makes harder.

The progression record stays the same (`level`, `sets`, `harder`). What a "set" and a "harder step" are depends on the style:

| Style | A set is | A harder step is |
| --- | --- | --- |
| Normal workout | a set | a harder version, plus 2 reps or 10 seconds (as now) |
| Calisthenics | a set | the next skill version (for example incline → knee → full → decline push-up), plus 2 reps or 10 seconds |
| Yoga-style stretch | one round of the sequence | a harder pose version, or 10 seconds longer holds |
| Pilates | a set of slow reps | a harder version (longer lever), or 2 more reps |
| Ballet-inspired (barre) | a set of small, controlled reps | less support from the barre, or a longer hold at the top |
| Walking workouts | a brisk interval | 2 to 3 more brisk minutes, or a harder drill |
| Dance cardio | one round of a routine | a faster tempo, or one more routine |

**Every muscle group keeps its weekly minimum** in every style: 2 days a week, or 1 in the Focused option. The coverage check runs across the whole week, as now.
- **Calisthenics, yoga-style, Pilates and barre** meet it with their own moves, so their move lists must cover all 9 muscle groups. The trainer checks this.
- **Walking and dance** add the short strength part.

### 4.1 Normal workout

Today's 24 plans, unchanged: strength, cardio, balance and stretching.

### 4.2 Calisthenics

- **A session:** a warm-up, then skill and strength work (push, pull, legs, core), then a short finisher, then a cool-down.
- **Compared with Normal:** more strength and fewer cardio minutes.
- **Levels:**
  - **Gentle:** incline and supported versions.
  - **Moderate:** full versions.
  - **Challenging:** skill versions, such as decline, single-leg and pike moves.
- **Pull moves:** doorway rows and towel rows; bars only if a later version adds them.
- **Content:** mostly the current library and the 16 draft moves of 21 Nov 2026, plus about 6 skill steps.

### 4.3 Yoga-style stretch

- **A session:** a warm-up flow, then standing poses (strength and balance), then floor or chair poses, then stretches, then 1 to 2 minutes of easy breathing.
- **Doses:** holds in seconds, per side where it applies. For timing, one breath counts as 5 seconds.
- **Levels:**
  - **Gentle:** chair and supported versions, shorter holds.
  - **Moderate:** standing and floor poses.
  - **Challenging:** harder versions, longer holds, more rounds.
- **[TRAINER REVIEW] safety extras:**
  - **Heart or blood pressure answers (2.3):** no poses with the head below the heart, even after a doctor's clearance.
  - **Pregnancy:** the current rules, plus no deep twists. That needs a new tag, `deep_twist`.
  - **3.3 floor No:** chair versions only.
  - **Wrist injury:** no weight on the hands.
- **Content:** about 25 poses (8 of them chair versions) and 2 breathing items. Reuse where we can: plank, side plank (draft), glute bridge, bird dog, the cool-down stretches.

### 4.4 Pilates

- **A session:** a warm-up, then a core series, then hips and legs, then back extension, then stretches.
- **Doses:** slow reps (4 seconds a rep for timing, not 3), and holds.
- **Levels:**
  - **Gentle:** standing, wall and chair Pilates.
  - **Moderate:** mat work.
  - **Challenging:** longer levers.
- **[TRAINER REVIEW] safety extras:**
  - **Pregnancy after the first trimester:** most mat work is on the back, so those plans use standing, wall and chair Pilates.
  - **Lower back injury:** limit moves that curl the spine.
  - **Neck injury:** head-down versions.
- **Content:** about 20 moves.

### 4.5 Ballet-inspired (barre)

- **A session:** a warm-up with arm movements (port de bras), then barre work using a sturdy chair or a counter as the barre, then centre work (balance and arms), then core, then stretches.
- **What it uses:** pliés (wide squats), relevés (heel raises), tendus and leg lifts (front, side and back), small pulses, arabesque lifts, and arm sequences.
- **Doses:** small, controlled reps, and holds.
- **Equipment:** needs a sturdy chair (5.2) or a table or counter as the barre. Without one, the plan uses the "centre" versions at Gentle with no balance-heavy moves, and the answer says why.
- **Levels:**
  - **Gentle:** both hands on the barre, small ranges.
  - **Moderate:** one hand.
  - **Challenging:** fingertips or no hand, longer holds on the toes.
- **[TRAINER REVIEW] safety extras:**
  - **3.4 one leg No, 65+ and pregnancy:** always both hands on the barre.
  - **Ankle, knee or calf injury:** no relevés or pulses.
  - **No turns or jumps** in V1.
- **Content:** about 20 moves.

### 4.6 Walking workouts

- **A session:** indoor walking intervals (march, brisk walk in place, side steps, step-touch, knee lifts, heel digs, arm combinations). It's a brisk outdoor walk when 5.1 allows it.
- **Doses:** minutes, as easy and brisk intervals.
- **Levels:**
  - **Gentle:** mostly easy pace.
  - **Moderate:** longer brisk parts.
  - **Challenging:** brisk throughout, with step-ups or walk-jog intervals where the answers allow them (never with 5.3 quiet).
- **Strength part:** twice a week, 8 to 10 minutes of standing strength moves that suit walkers (sit-to-stand, wall push-up, heel raises, standing rows with a backpack), inside the session's minutes.
- **[TRAINER REVIEW]:** the brisk-minute increases follow the provisional aerobic ramp in `Plan engine.md`, section 6.
- **Content:** about 10 drills. Several exist already: march, step touch, side-step walk, brisk walk, walk-jog intervals.

### 4.7 Dance cardio (Afrobeats)

- **A session:** a warm-up groove, then 3 to 5 short routines (4 to 8 simple steps repeated to a beat), then a cool-down.
- **Levels:**
  - **Gentle:** low-impact steps, slower tempo, seated arm versions for chair users.
  - **Moderate:** full steps.
  - **Challenging:** faster tempo, with jumps only when impact is allowed.
- **Rules:**
  - **5.3 quiet:** low-impact only.
  - **Pregnancy and 65+:** low-impact only [TRAINER REVIEW].
- **Strength part:** twice a week, 8 to 10 minutes of moves that suit dancers (squat holds, lunges, core), inside the session's minutes.
- **Needs:**
  - **Videos:** a step can't be learned from text.
  - **Music we own or license [LEGAL]:** popular songs can't be used without a licence. The alternatives are original music, licensed music, or a beat count with no music.
- **Content:** about 15 steps, combined into routines.

## 5. When an answer limits the style

The style stays; the plan is built around what's safe now, and says so.

- **An injury area (2.6a)** is the main case.
  - **What's left out:** moves that load the area, as the current safety rule says. The session leans on the areas that are fine. For a knee injury in yoga, for example: core, upper body, breathing, and seated or lying poses that don't load the knee.
  - **"Lighter" versions [TRAINER REVIEW]:** where the trainer marks a lighter version of a move as safe for that injury (seated, supported, or a smaller range), the plan uses it instead of leaving the area out. Each move gets a new tag, `injury_ok`, listing the areas it's safe for in that version.
  - **What the plan says:** "Your yoga plan works around your knee for now: lighter knee work only. When it feels better, do the recovery check to unlock the full plan."
  - **Unlocking:** the full style comes back only after the recovery check is approved by a trainer (`Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 3). The area then comes back gradually: about half the sets for the first session, as in the check-in's "Coming back" rule.
- **Other limits** follow the rules in section 4: pregnancy, 65+, floor No, one leg No, quiet, small space, and missing equipment for barre.
- **If a style can't make a safe plan at all** for these answers (for example, dance cardio with injuries to both knees and both ankles), the person is told why and offered the closest style that works (for example yoga-style in a chair), and chooses.

## 6. What the engine needs (for the build, after the review)

- **Answers:** `workout_style`, checked in `validate_answers`.
- **Library:**
  - a `styles` list on every move;
  - the new tags `deep_twist` and `injury_ok`;
  - timing per style: slower Pilates and barre reps, and holds counted in breaths.
- **Templates:** plans for each style, number of days and level (like the 24 Normal plans), built from the session shapes in section 4. Walking and dance plans include their strength part.
- **Picker:**
  - builds every day from the chosen style;
  - then runs the same safety filters, the coverage check across the week, the time fitting and the extra 5 minutes;
  - uses `injury_ok` versions while an injury is active, and the recovery check's approval to unlock.
- **Progression:** the same record, turned into each style's dose as in the table in section 4.
- **Today options:** swaps stay within the style; "short on time" cuts rounds first.
- **Later:** focus workouts for each style (for example "Yoga-style for tight hips").
- **Points and streaks:** a completed session counts the same in every style.
- **Tests:** every style at every level and number of days fits the minutes, keeps every safety rule and keeps coverage. Also: injuries inside each style, and drafts never reaching real users.

## 7. Open questions

1. **[OWNER] The yoga name:** some people avoid yoga for religious reasons. "Yoga-style stretch", or a name without "yoga" such as "Stretch and balance"?
2. **[OWNER, LEGAL]** Dance videos and music: who makes them, and the licences.
3. **[TRAINER]** Should every style be open to people aged 65+ and to pregnancy? Proposed: yes, with chair and low-impact versions only.
4. **[TRAINER]** Barre without a chair or counter: centre-only plans at Gentle, or no barre plan?
5. **[OWNER]** Ranks or leaderboards for each style, as Liftoff does? Proposed: no; points and streaks are the same in every style.

## 8. Content for the trainer

Every new move starts as a draft (`"review": "draft"`), with full safety tags, cautions and its `styles`, on a review list like `Exercise library/Draft moves for review (21 Nov 2026).md`.

| Style | New moves (about) | Reused from the library |
| --- | --- | --- |
| Calisthenics | 6 skill steps | the current library and the 16 draft moves |
| Yoga-style stretch | 25 poses (8 chair versions) and 2 breathing items | plank, side plank, glute bridge, bird dog, cool-down stretches |
| Pilates | 20 | glute bridge, bird dog, side plank, swimmer (draft) |
| Ballet-inspired (barre) | 20 | calf raise, glute bridge, standing hip extension |
| Walking workouts | 5 to 10 drills | march, step touch, side-step walk, brisk walk, walk-jog intervals |
| Dance cardio | 15 steps, plus routines | none |
