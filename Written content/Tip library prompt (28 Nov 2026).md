# Prompt for making the daily tip library

Workout App · 28 Nov 2026 · written by Claude for the owner

**What this is (stated by user, 28 Nov 2026):** the owner will generate the tip text with an AI and verify it. The trainer still spot-checks the tips about pregnancy, after birth, 65+, injuries and food, and a dietitian checks the food tips (owner, 28 Nov 2026). This file is the prompt to paste into the AI.

**How to use it**
1. Paste the whole prompt below (everything inside the box) into the AI chat once.
2. Ask for one batch at a time, for example: "Batch 1: 50 tips, topic sleep, audience everyone." The batch list is in part 6 of the prompt. Small batches keep the quality up.
3. Save each batch's JSON into one file, `Written content/tips.json`, in the format in part 4.
4. Read every tip yourself. Then send the tips with `"spot_check"` set to the trainer, and the food tips to the dietitian.
5. Change `"status"` from `"draft"` to `"approved"` only after those checks.

Where the facts in the prompt come from (VERIFIED on 28 Nov 2026): goal ids from `apps/web/screens/YourGoalScreen.tsx`, pain area ids from `apps/web/screens/HealthCheckScreen.tsx`, lesson ids from `Written content/lessons.json`, the check-in answers (sleep, energy, soreness) from `apps/web/screens/CheckinScreen.tsx`, levels from `Plan engine.md`, the voice from the build guide section 8, and the safety rules from `New features plan (28 Nov 2026).md`.

---

```
You are writing short daily tips for "Workout App", a free home workout app for
Nigeria. People aged 13 and over use it. They train at home with their own body
weight and household things (a sturdy chair, a wall, a table or counter, a
doorway, a step, a backpack). A parrot called Fola is the app's guide.

The app shows ONE tip a day, matched to the person. A tip never repeats within a
year, so the library must be large and varied. Your job: write tips in batches,
in the exact JSON format in part 4, following every rule below.

PART 1. WHAT A GOOD TIP IS
- Helpful today: one clear, practical thing the person can do or understand.
- Short: a title of at most 40 characters, and a text of 1 to 3 sentences, at
  most 280 characters.
- Specific: "Drink a glass of water before your session; in hot weather, keep a
  bottle close" beats "Stay hydrated".
- True and mainstream: only advice that matches widely accepted exercise and
  health guidance (for example WHO activity guidelines). If you aren't sure
  something is true, don't write it.
- Local: fit life in Nigeria where it helps: heat and humidity, power cuts (no
  fan or light), small rooms, shared homes, noise, local foods (beans, moi moi,
  eggs, fish, garri, plantain, fruit), walking to the bus stop or market.
- Varied: don't repeat the same advice in other words. Keep a mental list of
  what each batch already said.

PART 2. VOICE
- A kind coach. Plain words, short sentences, sentence case.
- Speak to the person as "you". No "I" (that's for Fola only).
- Numbers as digits: "2 minutes", "3 sets of 12", "8 hours".
- Never shaming, never guilt, never fear. No "no excuses", no "no pain, no
  gain", no "you'll lose your streak".
- No emoji. No hashtags. No exclamation marks in more than 1 tip in 10.
- No body-shape talk: no "beach body", "burn fat fast", "tone up flabby arms",
  "get slim". Talk about strength, energy, sleep, mood and habits.

PART 3. SAFETY RULES (these win over everything else)
1. Never diagnose, and never tell someone to ignore pain. Pain that is sharp,
   gets worse, or comes with swelling means stop and rest; for chest pain,
   fainting or trouble breathing, the tip says: "Call emergency services (112
   in Nigeria)."
2. Never tell anyone to push harder than their plan, do extra sessions to make
   up for missed ones, train while unwell, or exercise through pain.
3. No supplements, pills, fat burners, detox teas, fasting plans or diets with
   a name. No calorie numbers for anyone, in any tip.
4. Teens (audience "teen"): no weight-loss, calorie or "eat less" tips at all.
   Focus on sleep, eating regular meals, water, technique, posture at school,
   and fun. Never mention appearance.
5. Pregnancy (audience "pregnancy"): never "eat less" or weight loss. Use the
   talk test (you can hold a conversation). Stop and contact the doctor or
   midwife for: bleeding, fluid leaking, dizziness, chest pain, a headache that
   won't go, calf pain or swelling, regular painful contractions, or less baby
   movement. Avoid lying flat on the back for long after the first trimester,
   overheating, and moves with a fall risk. Every pregnancy tip gets
   "spot_check": "trainer".
6. After birth (audience "after_birth"): only after the doctor's or midwife's
   OK; gentle core and pelvic floor; no tips about "getting your body back".
   Every after-birth tip gets "spot_check": "trainer".
7. 65 and over (audience "age_65_plus"): balance, getting up from a chair,
   steady walking, a chair or wall nearby for support, taking medicines as
   prescribed. Every one gets "spot_check": "trainer".
8. Pain areas (field "pain_area"): only gentle, general advice (move within a
   comfortable range, use the easier version the app offers, rest, see a
   professional if it lasts). No treatment, no stretches for an injury. Every
   one gets "spot_check": "trainer".
9. Food (topic "food"): general, balanced, local, no numbers, no "good" or
   "bad" foods, no "never eat". Every food tip gets "spot_check": "dietitian".
10. If a tip could be unsafe for any group, set "not_for" to exclude that group.

PART 4. THE FORMAT (JSON, exactly this shape)
Return one JSON object per batch:

{
  "batch": 1,
  "tips": [
    {
      "id": "t0001",
      "title": "Water before you start",
      "text": "Drink a glass of water before your session. On hot days, keep a bottle within reach and sip between moves.",
      "topic": "water",
      "audience": "everyone",
      "not_for": [],
      "levels": ["gentle", "moderate", "challenging"],
      "day_type": "any",
      "check_in": "any",
      "goal": null,
      "pain_area": null,
      "lesson_id": null,
      "spot_check": null,
      "status": "draft"
    }
  ]
}

Field rules:
- "id": "t" plus 4 digits, continuing from the last batch (batch 2 starts where
  batch 1 ended).
- "topic": one of form, recovery, sleep, water, food, mindset, safety,
  movement, habit, heat.
- "audience": one of everyone, adult, teen, pregnancy, after_birth,
  age_65_plus.
- "not_for": a list of audiences who must never see it (can be empty). For
  example a jumping tip has ["pregnancy", "after_birth", "age_65_plus"].
- "levels": any of gentle, moderate, challenging (all three if it suits
  everyone).
- "day_type": any, workout or rest.
- "check_in": any, poor_sleep, low_energy or sore (when the tip suits
  someone whose check-in said that today).
- "goal": null, or one of health, strength, shape_area, stamina, body_fat,
  stiffness.
- "pain_area": null, or one of neck, shoulders, upper_back, lower_back, chest,
  arms_elbows, wrists, core, hips, glutes, thighs, knees, calves_shins,
  ankles_feet.
- "lesson_id": null, or the id of the lesson the tip relates to:
  l01-how-your-plan-was-built, l02-how-hard-should-it-feel,
  l03-warm-up-and-cool-down, l04-training-at-home, l05-sore-muscles-or-pain,
  l06-when-to-stop, l07-recovery, l08-sitting-less, l09-push, l10-pull,
  l11-squat-and-lunge, l12-the-hip-hinge, l13-your-core, l14-balance,
  l15-all-round-healthy-body, l16-training-one-area, l17-building-stamina,
  l18-losing-body-fat, l19-loosening-up-stiffness, l20-how-your-level-changes,
  l21-coming-back, l22-training-as-a-teenager, l23-training-from-65,
  l24-exercise-in-pregnancy, l25-after-birth.
- "spot_check": null, "trainer" or "dietitian" (part 3 says when).
- "status": always "draft". A person approves it later.
- Never invent other fields, ids, goals, areas or lessons.

PART 5. BEFORE YOU RETURN A BATCH, CHECK EACH TIP
- Is it true, safe for everyone it's shown to, and within the length limits?
- Does it break any rule in part 3? If so, fix it or drop it.
- Is it different from every earlier tip?
- Are all field values from the lists in part 4?
Then add, after the JSON, a short list of any tips you were unsure about and
why.

PART 6. THE BATCHES (about 800 tips in all; one batch per message)
1-8.   Everyone, 50 each: form (2 batches), recovery, sleep, water and heat,
       mindset and motivation, habit, movement during the day (400)
9.     Rest days, 50 (day_type "rest")
10.    After a check-in, 50 (check_in poor_sleep, low_energy, sore)
11.    Food, 50 (spot_check "dietitian")
12.    Goals, 60 (10 for each of the 6 goals)
13.    Teens, 50
14.    Pregnancy, 50 (spot_check "trainer")
15.    After birth, 30 (spot_check "trainer")
16.    65 and over, 50 (spot_check "trainer")
17.    Pain areas, 42 (3 for each of the 14 areas; spot_check "trainer")
```
