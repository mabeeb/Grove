import importlib.util
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt = pp.tt
lt = pp.lt

LIB = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
DATA = tt.load(tt.TEMPLATES)
TIMING = DATA["timing"]
PLANS = {p["id"]: p for p in tt.expand(DATA)}
TODAY = date(2026, 11, 7)
REVIEWED_HARDER_MOVES = {
    "decline-push-up", "diamond-push-up", "elevated-pike-push-up", "doorway-row",
    "swimmer", "lateral-lunge", "bulgarian-split-squat", "backpack-squat",
    "jump-squat", "single-leg-sit-to-stand", "single-leg-hip-hinge", "hip-thrust",
    "side-plank", "hollow-hold", "plank-shoulder-tap", "mountain-climber",
}


def base_user(**overrides):
    u = {
        "date_of_birth": "1992-05-10",
        "gender": "female",
        "pregnancy_status": "no",
        "red_flags": [],
        "cleared_by_doctor": False,
        "other_condition": False,
        "sick_today": False,
        "floor_ok": True,
        "one_leg_ok": True,
        "stairs_ok": True,
        "quiet": False,
        "injury_areas": [],
        "activity": "moderate",
        "tried_before": "consistent",
        "start_intensity": "moderate",
        "goals": ["health"],
        "where": "indoor_room",
        "equipment": ["sturdy_chair", "wall", "table_or_counter", "doorway", "stable_step", "backpack"],
        "days": 3,
        "minutes": 30,
    }
    u.update(overrides)
    return u


class TestGoalAndFocusSelection(unittest.TestCase):
    def test_focus_tag_mapping_and_no_preference(self):
        self.assertEqual(tt.resolve_focus_tags(["upper_body"]), {"chest", "shoulders", "upper_back", "arms_elbows"})
        self.assertEqual(tt.resolve_focus_tags(["no_preference"]), set())
        self.assertEqual(tt.resolve_focus_tags(["legs", "core"]), {"thighs", "hips", "glutes", "calves_shins", "core"})

    def test_is_focus_match_primary_or_heavy_secondary_only(self):
        move = LIB["close-grip-wall-push-up"]
        self.assertTrue(tt.is_focus_match(move, {"arms_elbows"}))
        self.assertTrue(tt.is_focus_match(move, {"chest"}))
        self.assertFalse(tt.is_focus_match(move, {"shoulders"}))

    def test_goal_weighting_order_matters(self):
        u_strength_first = base_user(goals=["strength", "stamina"])
        u_stamina_first = base_user(goals=["stamina", "strength"])
        r1 = pp.pick(u_strength_first, DATA, PLANS, LIB, TIMING, today=TODAY)
        r2 = pp.pick(u_stamina_first, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r1["status"], "plan")
        self.assertEqual(r2["status"], "plan")
        self.assertEqual(r1["goals"], ["strength", "stamina"])
        self.assertEqual(r2["goals"], ["stamina", "strength"])

    def test_shape_area_general_vs_balanced_vs_focused(self):
        u_gen = base_user(goals=["shape_area"], focus_area=["legs"], focus_mode="general")
        u_bal = base_user(goals=["shape_area"], focus_area=["legs"], focus_mode="balanced")
        u_foc = base_user(goals=["shape_area"], focus_area=["legs"], focus_mode="focused")

        r_gen = pp.pick(u_gen, DATA, PLANS, LIB, TIMING, today=TODAY)
        r_bal = pp.pick(u_bal, DATA, PLANS, LIB, TIMING, today=TODAY)
        r_foc = pp.pick(u_foc, DATA, PLANS, LIB, TIMING, today=TODAY)

        self.assertEqual(r_gen["status"], "plan")
        self.assertEqual(r_bal["status"], "plan")
        self.assertEqual(r_foc["status"], "plan")
        self.assertEqual(r_foc["focus_mode"], "focused")

        self.assertEqual(r_gen["groups"], 9)
        self.assertEqual(r_bal["groups"], 9)
        # Owner decision, 21 Nov 2026: "Focused" keeps a smaller base (tt.FOCUSED_BASE_DAYS a week)
        self.assertEqual(r_foc["base_days"], tt.FOCUSED_BASE_DAYS)
        self.assertEqual(r_foc["groups_at_base"], 9)
        # ...and is clearly more focused: most strength moves train the chosen area
        self.assertGreaterEqual(r_foc["focus_share"], 0.6)

        self.assertLess(r_gen["focus_share"], r_bal["focus_share"])
        self.assertLess(r_bal["focus_share"], r_foc["focus_share"])

        self.assertTrue(any("legs" in n.lower() and "base" in n.lower() for n in r_foc["notes"]))

    def test_legacy_focused_only_alias_normalizes_to_focused(self):
        u = base_user(goals=["shape_area"], focus_area=["glutes"], focus_mode="focused_only")
        r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r["status"], "plan")
        self.assertEqual(r["focus_mode"], "focused")
        self.assertEqual(r["groups_at_base"], 9)
        self.assertIsNotNone(r["focus_share"])
        self.assertGreater(r["focus_share"], 0.0)

    def test_all_focus_areas_keep_whole_body_base_in_focused_mode(self):
        for area in ("arms", "chest", "core", "glutes", "legs", "upper_body"):
            with self.subTest(area=area):
                u = base_user(goals=["shape_area"], focus_area=[area], focus_mode="focused", days=3, minutes=30)
                r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY)
                self.assertEqual(r["status"], "plan")
                self.assertEqual(r["groups_at_base"], 9)
                self.assertFalse(r["disallowed"])
                self.assertFalse(r["short"])
                self.assertGreater(r["focus_share"], 0.0)

    def test_each_mode_does_what_it_says_at_every_level(self):
        # Owner decision, 21 Nov 2026: "Full body" is the template as designed; "Balanced" stays
        # fully balanced (every group 2 days a week); "Focused" is mostly the chosen area.
        for level in ("very_gentle", "moderate", "challenging"):
            for area in ("arms", "core", "glutes", "legs", "upper_body"):
                with self.subTest(level=level, area=area):
                    res = {mode: pp.pick(base_user(start_intensity=level, activity="regular", tried_before="consistent",
                                                   goals=["shape_area"], focus_area=[area], focus_mode=mode),
                                         DATA, PLANS, LIB, TIMING, today=TODAY)
                           for mode in ("general", "balanced", "focused")}
                    for mode, r in res.items():
                        self.assertEqual(r["status"], "plan", (mode, r.get("message")))
                    self.assertEqual(res["general"]["groups"], 9)
                    self.assertEqual(res["balanced"]["groups"], 9)
                    self.assertEqual(res["focused"]["groups_at_base"], 9)
                    self.assertGreaterEqual(res["focused"]["focus_share"], 0.6)
                    self.assertGreater(res["focused"]["focus_share"], res["balanced"]["focus_share"])
                    self.assertGreaterEqual(res["balanced"]["focus_share"], res["general"]["focus_share"])

    def test_goal_and_focus_swaps_never_make_a_harder_plan_easier(self):
        # 21 Nov 2026: a Challenging "Focused" plan was getting beginner moves (Toe raise, Wall angel)
        # through focus swaps. At Moderate and Challenging, a swapped-in move must be at least as hard
        # as the one it replaces, whenever such a move is allowed.
        self.assertTrue(pp._not_easier(LIB["push-up"], LIB["wall-push-up"], "c"))
        self.assertFalse(pp._not_easier(LIB["wall-push-up"], LIB["push-up"], "c"))
        self.assertTrue(pp._not_easier(LIB["wall-push-up"], LIB["push-up"], "g"))  # Gentle has its own rule
        # Draft mode, Challenging: most focus moves are harder than beginner in every area (measured
        # 73% for core, which has no advanced moves yet; 91-100% elsewhere).
        for area in ("arms", "core", "glutes", "legs", "upper_body"):
            with self.subTest(area=area):
                tags = tt.resolve_focus_tags([area])
                r = pp.pick(base_user(start_intensity="challenging", activity="regular", tried_before="consistent",
                                      goals=["shape_area"], focus_area=[area], focus_mode="focused"),
                            DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False)
                self.assertEqual(r["status"], "plan")
                focus = [LIB[i["id"]] for d in r["q"]["days"] for i in d["items"]
                         if LIB[i["id"]]["category"] == "strength" and tt.is_focus_match(LIB[i["id"]], tags)]
                harder = sum(1 for e in focus if e["difficulty"] != "beginner")
                self.assertGreaterEqual(harder / len(focus), 0.6, [e["name"] for e in focus])

    def test_challenging_uses_harder_versions(self):
        # Owner decision, 21 Nov 2026: Challenging uses the harder versions of moves (same family,
        # up to 2 ranks harder), only where these answers allow them.
        u = base_user(start_intensity="challenging", activity="regular", tried_before="consistent",
                      equipment=["wall", "doorway", "sturdy_chair", "backpack"], goals=["health"])
        template = {i["id"] for d in PLANS["std-3-challenging"]["days"] for i in d["items"]}
        for release in (True, False):
            with self.subTest(release_mode=release):
                r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=release)
                self.assertEqual(r["status"], "plan")
                self.assertEqual(r["groups"], 9)
                self.assertTrue(any(n.startswith("Challenging:") for n in r["notes"]))
                used = [i["id"] for d in r["q"]["days"] for i in d["items"]]
                self.assertTrue(set(used) - template, "no move was made harder")
        quiet = pp.pick(dict(u, quiet=True), DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False)
        self.assertNotIn("jump-squat", {i["id"] for d in quiet["q"]["days"] for i in d["items"]})

    def test_trainer_reviewed_harder_moves_are_available_in_release_mode(self):
        self.assertTrue(all(LIB[eid]["review"] == "approved" for eid in REVIEWED_HARDER_MOVES))
        used_reviewed_harder = set()
        for level in ("moderate", "challenging"):
            for area in ("arms", "core", "glutes", "legs", "upper_body"):
                u = base_user(start_intensity=level, activity="regular", tried_before="consistent",
                              equipment=["wall", "doorway", "sturdy_chair", "backpack"],
                              goals=["shape_area"], focus_area=[area], focus_mode="focused")
                real = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=True)
                self.assertEqual(real["status"], "plan")
                self.assertFalse(real["development_only"])
                used = {i["id"] for d in real["q"]["days"] for i in d["items"]}
                used |= {x for blk in real["q"]["blocks"].values() for x, _ in blk}
                used_reviewed_harder |= used & REVIEWED_HARDER_MOVES
        self.assertTrue(used_reviewed_harder, "release mode should be able to use reviewed harder moves")

    def test_unreviewed_harder_moves_stay_out_of_release_plans(self):
        user = base_user(start_intensity="challenging", activity="regular", tried_before="consistent",
                         equipment=["wall", "doorway", "sturdy_chair", "backpack"],
                         goals=["shape_area"], focus_area=["legs"], focus_mode="focused")
        unreviewed_lib = {key: dict(value) for key, value in LIB.items()}
        for eid in REVIEWED_HARDER_MOVES:
            unreviewed_lib[eid]["review"] = "draft"

        result = pp.pick(user, DATA, PLANS, unreviewed_lib, TIMING, today=TODAY, release_mode=True)
        self.assertEqual(result["status"], "plan")
        used = {i["id"] for d in result["q"]["days"] for i in d["items"]}
        used |= {x for block in result["q"]["blocks"].values() for x, _ in block}
        self.assertFalse(used & REVIEWED_HARDER_MOVES)

    def test_focused_mode_returns_focus_unavailable_when_safety_blocks_all_focus_moves(self):
        u = base_user(
            goals=["shape_area"],
            focus_area=["chest"],
            focus_mode="focused",
            injury_areas=["shoulders"],
        )
        r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r["status"], "focus_unavailable")
        self.assertTrue(r["reasons"])
        alt_modes = {a.get("focus_mode") for a in r["alternatives"] if isinstance(a, dict)}
        self.assertIn("balanced", alt_modes)
        self.assertIn("general", alt_modes)

    def test_focused_mode_preserves_whole_body_base_when_trimmed_to_20_and_10_min(self):
        for mins in (20, 10):
            with self.subTest(minutes=mins):
                u = base_user(goals=["shape_area"], focus_area=["arms"], focus_mode="focused", minutes=mins)
                r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY)
                self.assertEqual(r["status"], "plan")
                self.assertTrue(r["fits"])
                self.assertEqual(r["groups_at_base"], 9)
                self.assertFalse(r["short"])

    def test_safety_gates_always_run_before_goal_and_focus(self):
        u = base_user(
            red_flags=["chest_pain"],
            cleared_by_doctor=False,
            goals=["shape_area"],
            focus_area=["chest"],
            focus_mode="focused",
            injury_areas=["shoulders"],
        )
        r = pp.pick(u, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r["status"], "see_doctor")

    def test_validation_requires_focus_area_for_shape_area(self):
        u_missing = base_user(goals=["shape_area"])
        r_missing = pp.pick(u_missing, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r_missing["status"], "incomplete_answers")
        self.assertIn("focus_area", r_missing["missing"])

        u_invalid_combo = base_user(goals=["shape_area"], focus_area=["no_preference", "legs"])
        r_invalid = pp.pick(u_invalid_combo, DATA, PLANS, LIB, TIMING, today=TODAY)
        self.assertEqual(r_invalid["status"], "invalid_answers")
        self.assertIn("focus_area", r_invalid["invalid"])


    def test_goal_variant_validation_and_error_reporting(self):
        gv_doc = tt.load_goal_variants(tt.GOAL_VARIANTS)
        self.assertEqual(tt.check_goal_variant(gv_doc, DATA, LIB, timing=TIMING, require_approved=True), [])

        bad_dose = [{
            "design": "std-3",
            "variant": "glutes_legs",
            "session": "Full body A",
            "slot": 7,
            "g": ["glute-bridge", "5x99"],
            "m": ["glute-bridge", "3x12"],
            "c": ["single-leg-glute-bridge", "3x10"],
        }]
        probs = tt.check_goal_variant(bad_dose, DATA, LIB, timing=TIMING)
        self.assertTrue(any("5x99" in p for p in probs), probs)

        bad_slot_drop = [{
            "design": "std-3",
            "variant": "glutes_legs",
            "session": "Full body A",
            "slot": 4,
            "g": ["glute-bridge", "2x10"],
            "m": ["glute-bridge", "3x12"],
            "c": ["single-leg-glute-bridge", "3x10"],
        }]
        cov_probs = tt.check_goal_variant(bad_slot_drop, DATA, LIB, timing=TIMING)
        self.assertTrue(any("shoulders" in p for p in cov_probs), cov_probs)

        unapproved_lib = {k: dict(v) for k, v in LIB.items()}
        unapproved_lib["standing-side-leg-raise"]["review"] = "draft"
        rev_probs = tt.check_goal_variant(gv_doc, DATA, unapproved_lib, timing=TIMING, require_approved=True)
        self.assertTrue(any("not approved" in p for p in rev_probs), rev_probs)

    def test_goal_variant_glutes_legs_gating_and_effect(self):
        u_glutes = base_user(goals=["shape_area"], focus_area=["glutes"], focus_mode="balanced", days=3, minutes=30)

        # Pending review status in goal_variants.json falls back cleanly in release_mode=True
        r_release = pp.pick(u_glutes, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=True)
        self.assertEqual(r_release["status"], "plan")
        self.assertIsNone(r_release["goal_variant"])

        # Draft mode (release_mode=False) activates glutes_legs for std-3 glutes/legs focus
        r_draft = pp.pick(u_glutes, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False)
        self.assertEqual(r_draft["status"], "plan")
        self.assertEqual(r_draft["goal_variant"], "glutes_legs")
        self.assertEqual(r_draft["groups"], 9)

        # Approved goal_variants document works in release_mode=True
        approved_doc = dict(tt.load_goal_variants(tt.GOAL_VARIANTS), review="approved")
        r_approved = pp.pick(
            u_glutes, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=True, goal_variants=approved_doc
        )
        self.assertEqual(r_approved["status"], "plan")
        self.assertEqual(r_approved["goal_variant"], "glutes_legs")
        self.assertGreater(r_approved["focus_share"], r_release["focus_share"])

        # General mode and non-glutes/legs focus areas do not apply glutes_legs
        r_general = pp.pick(
            base_user(goals=["shape_area"], focus_area=["glutes"], focus_mode="general", days=3, minutes=30),
            DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False,
        )
        self.assertIsNone(r_general["goal_variant"])

        r_arms = pp.pick(
            base_user(goals=["shape_area"], focus_area=["arms"], focus_mode="balanced", days=3, minutes=30),
            DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False,
        )
        self.assertIsNone(r_arms["goal_variant"])

    def test_goal_variant_safety_swaps_and_short_minutes(self):
        # Floor restriction swaps glute-bridge -> standing-hip-extension while keeping 9/9 groups
        u_no_floor = base_user(
            goals=["shape_area"], focus_area=["glutes"], focus_mode="balanced",
            days=3, minutes=30, floor_ok=False,
        )
        r_nf = pp.pick(u_no_floor, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False)
        self.assertEqual(r_nf["status"], "plan")
        self.assertEqual(r_nf["goal_variant"], "glutes_legs")
        self.assertFalse(r_nf["disallowed"])
        self.assertEqual(r_nf["groups"], 9)
        used_ids = {i["id"] for d in r_nf["q"]["days"] for i in d["items"]}
        self.assertNotIn("glute-bridge", used_ids)
        self.assertIn("standing-hip-extension", used_ids)

        # Short session (10 min) either fits or falls back cleanly without failing
        u_short = base_user(
            goals=["shape_area"], focus_area=["legs"], focus_mode="balanced",
            days=3, minutes=10,
        )
        r_short = pp.pick(u_short, DATA, PLANS, LIB, TIMING, today=TODAY, release_mode=False)
        self.assertEqual(r_short["status"], "plan")
        self.assertTrue(r_short["fits"])
        self.assertEqual(r_short["groups"], 9)


if __name__ == "__main__":
    unittest.main(verbosity=2)
