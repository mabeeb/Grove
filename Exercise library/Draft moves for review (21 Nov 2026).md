# Harder moves — review record (21 Nov 2026)

The owner asked for harder workouts: before this, the library had 7 moves above beginner and none advanced, so a "Challenging" plan was mostly beginner moves with more sets. These 16 moves were added to `exercises.json` as drafts and are now marked approved following review reports from the owner.

The owner reports that a personal trainer reviewed the exercise details on 21 Nov 2026, and a qualified doctor reviewed the relevant pregnancy/postpartum and older-adult restrictions on 17 Nov 2026. Reviewer names and signed records were not supplied. See `exercises.json`; this report does not establish independent verification or real-world safety/effectiveness.

**Current release behavior:** these moves are now marked approved in `exercises.json`, so release mode may use and serve them. Unapproved content remains limited to local draft testing.

**Review dimensions recorded:** home suitability; difficulty; main and helper muscles (used for injury filtering); safety tags and equipment; user-facing cautions; and family/rank in the "harder version" ladder below.

| Move | Level | Main area; helpers | Items | Family #rank | Safety tags | Cautions (shown to users) |
| --- | --- | --- | --- | --- | --- | --- |
| Decline push-up (feet on a chair) (`decline-push-up`) | advanced | chest; shoulders (heavy), arms and elbows (heavy), core (medium), wrists (heavy) | chair | push-up #5 | floor; head below hips: not in pregnancy | Chair against a wall so it can't slide; body in one straight line · Sore wrists or shoulders: do regular push-ups instead |
| Close-hands (diamond) push-up (`diamond-push-up`) | advanced | arms and elbows; chest (heavy), shoulders (medium), core (medium), wrists (heavy) | none | – | floor | Hands close together under the chest; elbows brush the ribs · Too hard? Do it with the knees down or the hands on a table |
| Pike push-up with feet on a chair (`elevated-pike-push-up`) | advanced | shoulders; arms and elbows (heavy), upper back (light), core (medium), wrists (heavy) | chair | overhead-push #3 | floor; head below hips: not in pregnancy | The head goes below the hips: not for pregnancy, or if you get dizzy · Lower the top of your head slowly toward the floor, then press back up |
| Doorway row (lean back) (`doorway-row`) | intermediate | upper back; arms and elbows (heavy), shoulders (medium), core (light) | doorway | row #2 | – | Grip both sides of a solid door frame firmly; start with a small lean · Walk the feet closer to the frame to make it harder; stop if your grip slips |
| Swimmers (alternating superman) (`swimmer`) | intermediate | lower back; upper back (medium), glutes (medium), shoulders (light) | none | – | floor; face down: not after the 1st trimester | Lift opposite arm and leg a little, slowly; neck long, eyes on the floor |
| Side lunge (`lateral-lunge`) | intermediate | thighs; hips (heavy), glutes (medium), knees (heavy), ankles and feet (light) | none | lunge #2 | balance medium, supported version low | Sit back into one hip; the other leg stays straight · Knee follows the toes |
| Rear-foot-raised split squat (Bulgarian) (`bulgarian-split-squat`) | advanced | thighs; glutes (heavy), knees (heavy), hips (medium), ankles and feet (medium), core (light) | chair | lunge #3 | balance high, supported version medium | Back foot on a sturdy chair against a wall; hold a wall with one hand if wobbly · Front knee over the foot; go only as low as feels fine |
| Backpack squat (backpack held at the chest) (`backpack-squat`) | intermediate | thighs; glutes (heavy), knees (heavy), core (medium), lower back (light) | backpack | squat #3 | – | Hug the backpack to your chest; chest up, heels down · Start light (books or water bottles) and add weight slowly |
| Jump squat (`jump-squat`) | advanced | thighs; glutes (heavy), knees (heavy), ankles and feet (heavy), calves and shins (medium) | none | squat #4 | high impact (not for 65+ or quiet); noise: loud | Land softly through the whole foot, knees over the toes, then sink into the next squat · Skip it on a hard floor, or if knees or ankles complain |
| Single-leg sit to stand (chair) (`single-leg-sit-to-stand`) | advanced | thighs; glutes (heavy), knees (heavy), ankles and feet (medium), core (medium) | chair | squat #5 | balance high, supported version medium | Sit down slowly on one leg, stand back up on the same leg · Use a higher seat, or push off lightly with the other foot, until you're strong enough |
| Single-leg hip hinge (single-leg deadlift) (`single-leg-hip-hinge`) | intermediate | glutes; thighs (heavy), lower back (medium), core (medium), ankles and feet (medium) | none | – | balance high, supported version medium | Back flat; hinge at the hip as the back leg lifts · Fingertips on a wall for balance |
| Hip thrust (shoulders on a chair) (`hip-thrust`) | intermediate | glutes; thighs (medium), lower back (light), core (light) | chair | bridge #3 | floor; on back: not after the 1st trimester | Chair against a wall so it can't slide; upper back on the seat edge · Chin tucked, ribs down; squeeze the glutes at the top |
| Side plank (`side-plank`) | intermediate | core; shoulders (heavy), hips (medium), glutes (light) | none | plank #3 | floor | Elbow under the shoulder; body in one straight line · Knees bent makes it easier |
| Hollow hold (`hollow-hold`) | intermediate | core; hips (medium), lower back (light) | none | – | floor; on back: not after the 1st trimester | Lower back stays pressed to the floor; bend the knees if it lifts |
| Plank with shoulder taps (`plank-shoulder-tap`) | intermediate | core; shoulders (heavy), wrists (heavy), arms and elbows (medium) | none | plank #4 | floor | Feet wide; hips stay still while one hand taps the other shoulder |
| Mountain climbers (steady) (`mountain-climber`) | intermediate | core; shoulders (heavy), hips (medium), thighs (medium), wrists (heavy) | none | – | floor; noise: some | Steady knee drives, hips level; slow down rather than letting the hips bounce |

## Related rule changes (trainer review reported complete, 21 Nov 2026)

1. **The chosen level is the level** ("How hard do you want to start?"). Activity, experience and quit reasons no longer lower or raise it. Safety limits stay: stairs check "No" means Gentle; pregnancy or after birth with little exercise before means Gentle; a red flag cleared by a doctor means Gentle; an ongoing condition or medication means one level gentler; 65+ means Moderate at most. (A "beginner guard" was tried and removed the same day.)
2. **Challenging uses harder versions:** each strength move becomes the hardest version in its family that these answers allow, at most 2 ranks above the template's pick, as long as every muscle group keeps 2 days a week (`plan_picker._use_harder_versions`).
3. **Goal and focus swaps never make Moderate or Challenging easier** when a move at least as hard is allowed (`plan_picker._not_easier`).
4. **Focus options:** Full body is the template; Balanced keeps every group on 2 days a week; Focused gives most strength moves to the chosen area, and every other group at least 1 day a week (`FOCUSED_BASE_DAYS = 1`).

Details: `Plan engine.md` sections 3 and 6.
