from contextlib import closing
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from apps.api import accounts, admin, app_settings, community, desk, leaderboard, main

PLAN = next(p for p in main.PLANS_BY_ID.values() if p["days"][0]["name"] == "Full body A")
NOW = datetime(2026, 12, 18, 12, tzinfo=timezone.utc)  # a Friday


class CommunityTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "c.sqlite3"
        patcher = patch.dict(os.environ, {"WORKOUT_APP_DB_PATH": str(self.db), "WORKOUT_APP_DEV_CODES": "true", "GROVE_EMAIL_ENABLED": "0"})
        patcher.start()
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(patcher.stop)
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.people = 0
        owner = admin.bootstrap_super_admin("owner@example.com", "Owner", "StrongPass!1", db_path=self.db)
        self.owner = admin.get_staff_profile(owner["id"], self.db)

    def account(self, born="1995-05-10"):
        self.people += 1
        return accounts.create_google_user(f"p{self.people}@example.com", f"Person {self.people}", born, True, db_path=self.db)["id"]

    def member(self, nickname=None):
        uid = self.account()
        community.join(uid, nickname or f"Runner {self.people}", community.RULES_VERSION, self.db, NOW)
        return uid

    def moderator(self, email):
        invite = admin.invite_staff(email=email, name="", role_ids=["moderator"], actor=self.owner, db_path=self.db)
        return admin.accept_staff_invite(token=invite["invite_token"], password="StrongPass!1", db_path=self.db)

    def post(self, uid, text="Did it in my small room!", now=NOW, **kw):
        return community.post(uid, main.PLANS_BY_ID, text, db_path=self.db, now=now, **kw)

    def feed(self, uid, tab="everyone", now=NOW, cursor=""):
        return community.feed(uid, tab, cursor, self.db, now)

    def texts(self, uid, **kw):
        return [p["text"] for p in self.feed(uid, **kw)["posts"]]

    def member_id(self, uid):
        with closing(accounts.connect(self.db)) as conn:
            return conn.execute("SELECT member_id FROM community_members WHERE user_id = ?", (uid,)).fetchone()[0]

    def refused(self, code, work, *args, **kw):
        with self.assertRaises(community.CommunityError) as got:
            work(*args, **kw)
        self.assertEqual(got.exception.code, code)

    # ---------------------------------------------------------- who may come in

    def test_nobody_under_18_gets_past_any_address(self):
        teen = self.account((datetime.now(timezone.utc) - timedelta(days=16 * 365)).date().isoformat())
        headers = {"Authorization": f"Bearer {main._auth_token_response(accounts.get_user(teen, self.db))['access_token']}"}
        tried = 0
        bodies = {
            "/v1/community/membership": {"nickname": "Teen", "rules_version": community.RULES_VERSION}, "/v1/community/posts": {"text": "hi"},
            "/v1/community/posts/{post_id}/comments": {"text": "hi"}, "/v1/community/posts/{post_id}/reaction": {"kind": "strong"},
            "/v1/community/reports": {"kind": "post", "id": "p", "reason": "spam"}, "/v1/community/blocks": {"member_id": "c_x"},
        }
        # These only ever take away, or touch nothing that isn't there.
        harmless = {("DELETE", "/v1/community/membership"), ("POST", "/v1/community/seen"), ("DELETE", "/v1/community/blocks/{member_id}"),
                    ("POST", "/v1/community/notices/{action_id}/close")}
        for route in main.app.routes:
            if not getattr(route, "path", "").startswith("/v1/community"):
                continue
            for method in route.methods - {"HEAD"}:
                answer = self.client.request(method, route.path.replace("{", "").replace("}", ""), headers=headers, json=bodies.get(route.path, {}))
                tried += 1
                if (method, route.path) not in harmless:
                    with self.subTest(f"{method} {route.path}"):
                        self.assertEqual((answer.status_code, answer.json()["detail"]["code"]), (403, "adults_only"))
        self.assertEqual(tried, 20)
        with closing(accounts.connect(self.db)) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM community_members").fetchone()[0], 0)

    def test_join_first_and_agree_again_when_the_rules_change(self):
        uid = self.account()
        self.refused("not_a_member", self.feed, uid)
        self.refused("new_rules", community.join, uid, "Ada", "old", self.db, NOW)
        community.join(uid, "Ada", community.RULES_VERSION, self.db, NOW)
        self.assertEqual(self.texts(uid), [])
        with patch.object(community, "RULES_VERSION", "next"):
            self.refused("new_rules", self.feed, uid)
            self.assertTrue(community.membership(uid, self.db, NOW)["member"]["new_rules"])
            community.join(uid, "Ada", "next", self.db, NOW)
            self.feed(uid)

    def test_the_switch_closes_it(self):
        uid = self.member()
        app_settings.save({"community": False}, self.owner, db_path=self.db)
        self.refused("community_off", self.feed, uid)
        self.refused("community_off", self.post, uid)
        community.leave(uid, self.db, NOW)  # leaving always works

    def test_one_nickname_for_both(self):
        uid = self.member("Ada")
        leaderboard.join(uid, "Ada_runs", "NG", self.db, NOW)
        self.assertEqual(community.membership(uid, self.db, NOW)["member"]["nickname"], "Ada_runs")
        community.change(uid, nickname="Ada lifts", db_path=self.db, now=NOW)
        member = leaderboard.membership(uid, self.db, NOW)["member"]
        self.assertEqual((member["nickname"], member["country"]), ("Ada lifts", "NG"))
        desk.decide_nickname(self.lb_id(uid), "Ada lifts", "reset", self.owner, db_path=self.db)
        leaderboard.leave(uid, self.db, NOW)
        self.assertTrue(community.membership(uid, self.db, NOW)["member"]["nickname"].startswith("Member "))
        self.refused("nickname_not_allowed", community.change, uid, nickname="Ada lifts", db_path=self.db, now=NOW)

    def lb_id(self, uid):
        with closing(accounts.connect(self.db)) as conn:
            return conn.execute("SELECT member_id FROM leaderboard_members WHERE user_id = ?", (uid,)).fetchone()[0]

    # ---------------------------------------------------------- what may be written

    def test_phone_numbers_emails_and_links_are_stopped(self):
        uid = self.member()
        for text, code in {
            "call 0803 123 4567": "has_phone", "call 08031234567": "has_phone", "0803-123-4567": "has_phone", "+234 803 123 4567": "has_phone",
            "2348031234567": "has_phone", "(0803) 123.4567": "has_phone", "o8o3 123 4567": "has_phone", "０８０３１２３４５６７": "has_phone",
            "0803\u200b1234567": "has_phone", "+44 7911 123456": "has_phone", "kemi@example.com": "has_link", "kemi (at) gmail.com": "has_link",
            "see https://x.y": "has_link", "go to www.slim.example": "has_link", "buy at slimtea.ng": "has_link", "slimtea . com": "has_link",
            "you bastard": "rude", "I want to die": "worried", "thinking of suicide": "worried", "f u c k this": "rude", "x" * 281: "too_long", "  ": "empty",
        }.items():
            with self.subTest(text):
                self.refused(code, self.post, uid, text)

    def test_ordinary_numbers_and_words_are_fine(self):
        for text in ("3 sets of 12", "20 min at 6:00", "10 20 30 40 50 reps, I counted!", "Day 100 of 365", "On 02/03/2026 at 10:00", "I ran 5.2km. Great morning",
                     "Ẹ káàárọ̀! Mo ti ṣe é.", "2026-12-18: done", "first line\nsecond line",
                     "Thank you! You and your owner can support the official team", "I love your shop"):
            with self.subTest(text):
                self.assertEqual(community._clean_text(text, ""), community._clean_text(text, "nothing"))

    def test_staff_can_add_blocked_words_and_phones_never_see_the_list(self):
        uid = self.member()
        app_settings.save({"blocked_words": "Slimtea, oniranu"}, self.owner, db_path=self.db)
        self.refused("rude", self.post, uid, "Try SlimTea!")
        self.assertNotIn("slimtea", self.client.get("/v1/app/config").text.lower())

    def test_three_posts_and_thirty_comments_a_day(self):
        uid, other = self.member(), self.member()
        ids = [self.post(uid, f"post {n}") for n in range(3)]
        community.delete(uid, "post", ids[0], self.db, NOW)
        self.refused("too_many", self.post, uid, "a fourth")  # deleting one doesn't make room
        self.post(uid, "tomorrow", now=NOW + timedelta(days=1, minutes=1))
        for n in range(30):
            community.comment(other, ids[1], f"well done {n}", self.db, NOW)
        self.refused("too_many", community.comment, other, ids[1], "more", self.db, NOW)

    # ---------------------------------------------------------- cards

    def test_cards_come_from_the_account_and_say_nothing_private(self):
        uid = self.member()
        self.assertEqual(community.cards(uid, main.PLANS_BY_ID, self.db, NOW), [])
        self.refused("no_card", self.post, uid, card="workout")
        accounts.record_event(uid, "workout_done", {
            "plan_id": PLAN["id"], "day_name": "Full body A", "completed_items": [{"id": "x", "dose": "20 kg", "pain": "knee"}] * 6, "minutes": 19,
        }, occurred_at=int(NOW.timestamp()) - 3600, db_path=self.db)
        accounts.put_user_state(uid, {
            leaderboard.ACTIVITY_KEY: {"done": ["2026-12-14", "2026-12-16", "2026-12-11"], "protected": ["2026-12-18"]},
            leaderboard.PLAN_KEY: {"level": "c", "schedule": [{"weekday": d} for d in ("Mon", "Wed", "Fri")]},
        }, self.db)
        workout, week = community.cards(uid, main.PLANS_BY_ID, self.db, NOW)
        self.assertEqual(workout, {"kind": "workout", "name": "Full body A", "minutes": 19, "moves": 6})
        self.assertEqual(week, {"kind": "week", "done": 2, "planned": 3})
        self.post(uid, "", card="week")
        self.assertEqual(self.feed(uid)["posts"][0]["card"], week)
        self.assertEqual(community.cards(uid, main.PLANS_BY_ID, self.db, NOW + timedelta(days=9)), [])  # too old by then

    def test_a_card_never_repeats_words_from_the_phone(self):
        uid = self.member()
        accounts.record_event(uid, "workout_done", {"plan_id": PLAN["id"], "day_name": "Buy my tea 0803 123 4567", "completed_items": "x" * 99, "minutes": "5; call me"},
                              occurred_at=int(NOW.timestamp()) - 60, db_path=self.db)
        self.assertEqual(community.cards(uid, main.PLANS_BY_ID, self.db, NOW)[0], {"kind": "workout", "name": None, "minutes": None, "moves": 0})

    # ---------------------------------------------------------- the feed

    def test_newest_first_twenty_at_a_time_for_thirty_days(self):
        writers = [self.member() for _ in range(9)]
        for n in range(25):
            self.post(writers[n % 9], f"post {n}", now=NOW - timedelta(hours=n))
        self.post(writers[8], "old", now=NOW - timedelta(days=31))
        first = self.feed(writers[0])
        second = self.feed(writers[0], cursor=first["next"])
        self.assertEqual([p["text"] for p in first["posts"] + second["posts"]], [f"post {n}" for n in range(25)])
        self.assertIsNone(second["next"])
        self.assertEqual(len(self.feed(writers[0], cursor="1' OR 1=1 --")["posts"]), 20)  # nonsense is ignored

    def test_my_group_is_the_leaderboard_group(self):
        me, near, far = self.member(), self.member(), self.member()
        self.post(near, "near")
        self.post(far, "far")
        self.assertIsNone(self.feed(me, "group")["group"])
        leaderboard.join(me, "Me", None, self.db, NOW)
        leaderboard.join(near, "Near", None, self.db, NOW)
        got = self.feed(me, "group")
        self.assertEqual((got["group"], [p["text"] for p in got["posts"]]), (2, ["near"]))

    def test_nothing_private_is_sent_to_other_phones(self):
        author, reader = self.member("Ada"), self.member()
        post_id = self.post(author)
        community.comment(author, post_id, "More later", self.db, NOW)
        for sent in (json.dumps(self.feed(reader)), json.dumps(community.read(reader, post_id, self.db, NOW))):
            for private in (author, "p1@example.com", "1995", "Person 1"):
                self.assertNotIn(private, sent)

    def test_reactions_one_each_and_no_points(self):
        author, fan = self.member(), self.member()
        post_id = self.post(author)
        community.react(fan, post_id, "strong", self.db, NOW)
        community.react(fan, post_id, "well_done", self.db, NOW)
        post = self.feed(fan)["posts"][0]
        self.assertEqual((post["reactions"], post["mine"]), ({"well_done": 1, "strong": 0, "keep_going": 0}, "well_done"))
        community.react(fan, post_id, None, self.db, NOW)
        self.assertIsNone(self.feed(fan)["posts"][0]["mine"])
        self.refused("unknown_reaction", community.react, fan, post_id, "dislike", self.db, NOW)
        community.comment(fan, post_id, "Nice", self.db, NOW)
        for uid in (author, fan):
            self.assertEqual(accounts.list_user_events(uid, db_path=self.db), [])

    def test_comments_can_be_off(self):
        author, fan = self.member(), self.member()
        post_id = self.post(author, comments_on=False)
        self.refused("comments_off", community.comment, fan, post_id, "Hi", self.db, NOW)

    def test_the_dot(self):
        author, fan = self.member(), self.member()
        post_id = self.post(author)
        later = NOW + timedelta(minutes=5)
        community.comment(author, post_id, "my own", self.db, later)
        self.assertEqual(community.membership(author, self.db, later)["new_comments"], 0)
        community.comment(fan, post_id, "Nice", self.db, later)
        self.assertEqual(community.membership(author, self.db, later)["new_comments"], 1)
        self.assertTrue(self.feed(author, now=later)["posts"][0]["new_comments"])
        community.seen(author, self.db, later + timedelta(minutes=1))
        self.assertEqual(community.membership(author, self.db, later)["new_comments"], 0)

    # ---------------------------------------------------------- only your own

    def test_nobody_can_delete_for_someone_else(self):
        author, other = self.member(), self.member()
        post_id = self.post(author)
        comment_id = community.comment(author, post_id, "More", self.db, NOW)
        self.refused("not_found", community.delete, other, "post", post_id, self.db, NOW)
        self.refused("not_found", community.delete, other, "comment", comment_id, self.db, NOW)
        community.delete(author, "comment", comment_id, self.db, NOW)
        self.assertEqual(community.read(author, post_id, self.db, NOW)["thread"], [])
        community.delete(author, "post", post_id, self.db, NOW)
        self.refused("not_found", community.read, other, post_id, self.db, NOW)

    # ---------------------------------------------------------- reports and blocks

    def test_three_people_hide_it_and_one_person_twice_does_not(self):
        author, reader = self.member(), self.member()
        post_id = self.post(author)
        one, two, three = (self.member() for _ in range(3))
        community.report(one, "post", post_id, "spam", db_path=self.db, now=NOW)
        self.assertEqual((self.texts(one), len(self.texts(reader))), ([], 1))  # gone at once for who reported it
        for _ in range(2):
            community.report(one, "post", post_id, "rude", db_path=self.db, now=NOW)
        community.report(two, "post", post_id, "spam", db_path=self.db, now=NOW)
        self.assertEqual(len(self.texts(reader)), 1)
        community.report(three, "post", post_id, "spam", db_path=self.db, now=NOW)
        self.assertEqual(self.texts(reader), [])
        self.assertTrue(self.feed(author)["posts"][0]["checking"])
        self.refused("not_found", community.report, author, "post", post_id, "spam", db_path=self.db, now=NOW)  # not your own

    def test_someone_who_reports_wrongly_stops_counting(self):
        author, crier = self.member(), self.member()
        posts = [self.post(self.member(), f"fine {n}") for n in range(5)]
        for post_id in posts:
            community.report(crier, "post", post_id, "rude", db_path=self.db, now=NOW)
            community.act("post", post_id, "keep", None, self.owner, db_path=self.db, now=NOW)
        target = self.post(author, "target")
        for uid in (crier, self.member(), self.member()):
            community.report(uid, "post", target, "rude", db_path=self.db, now=NOW)
        self.assertIn("target", self.texts(self.member()))
        self.assertEqual(community.queue(self.owner, self.db, NOW)["items"][0]["reports"], 3)  # a person still reads it

    def test_blocking_works_both_ways(self):
        me, them = self.member(), self.member("Pest")
        mine, theirs = self.post(me, "mine"), self.post(them, "theirs")
        community.react(them, mine, "strong", self.db, NOW)
        community.report(me, "post", theirs, "rude", also_block=True, db_path=self.db, now=NOW)
        self.assertEqual(self.texts(me), ["mine"])
        self.assertEqual(self.feed(me)["posts"][0]["reactions"]["strong"], 0)
        for work in (lambda: community.comment(them, mine, "hey", self.db, NOW), lambda: community.react(them, mine, "strong", self.db, NOW)):
            self.refused("not_allowed", work)
        people = community.blocked(me, self.db, NOW)
        self.assertEqual([p["nickname"] for p in people], ["Pest"])
        community.unblock(me, people[0]["id"], self.db)
        community.comment(them, mine, "hello", self.db, NOW)

    # ---------------------------------------------------------- moderators

    def reported(self, text="Buy my slimming tea"):
        author = self.member()
        post_id = self.post(author, text)
        community.report(self.member(), "post", post_id, "spam", "adverts", db_path=self.db, now=NOW)
        return author, post_id

    def test_remove_tells_the_person_the_rule_and_never_who(self):
        author, post_id = self.reported()
        item = community.queue(self.owner, self.db, NOW)["items"][0]
        self.assertEqual((item["reasons"], item["notes"], item["history"]["removals"]), ([{"reason": "Selling or spam", "count": 1}], ["adverts"], 0))
        self.assertNotIn(author, json.dumps(item))
        self.refused("no_rule", community.act, "post", post_id, "remove", None, self.owner, db_path=self.db, now=NOW)
        community.act("post", post_id, "remove", 5, self.owner, db_path=self.db, now=NOW)
        self.refused("not_found", community.act, "post", post_id, "keep", None, self.owner, db_path=self.db, now=NOW)  # already answered
        self.assertEqual((self.texts(author), community.queue(self.owner, self.db, NOW)["items"]), ([], []))
        notice, = community.notices(author, self.db, NOW)
        self.assertEqual((notice["action"], notice["rule"], notice["can_appeal"]), ("remove", 5, True))
        self.assertNotIn(self.owner["id"], json.dumps(notice))
        self.assertEqual(admin.list_audit_log(db_path=self.db)[0]["action"], "community_remove")

    def test_a_second_look_is_by_someone_else(self):
        author, post_id = self.reported()
        first, second = self.moderator("a@example.com"), self.moderator("b@example.com")
        community.act("post", post_id, "remove", 2, first, db_path=self.db, now=NOW)
        action = community.notices(author, self.db, NOW)[0]["id"]
        self.refused("not_found", community.appeal, self.member(), action, "me too", self.db, NOW)  # not theirs
        for note in ("It worked for me", "again"):  # once
            community.appeal(author, action, note, self.db, NOW)
        asked, = community.queue(first, self.db, NOW)["appeals"]
        self.assertEqual((asked["note"], asked["you_can_decide"]), ("It worked for me", False))
        self.refused("not_yours", community.decide_appeal, asked["id"], True, first, db_path=self.db, now=NOW)
        community.decide_appeal(asked["id"], True, second, db_path=self.db, now=NOW)
        self.assertEqual(len(self.texts(author)), 1)
        self.assertEqual(community.notices(author, self.db, NOW)[0]["action"], "restored")
        self.refused("not_found", community.decide_appeal, asked["id"], False, second, db_path=self.db, now=NOW)  # final

    def test_an_owner_alone_can_still_decide(self):
        author, post_id = self.reported()
        community.act("post", post_id, "remove", 5, self.owner, db_path=self.db, now=NOW)
        community.appeal(author, community.notices(author, self.db, NOW)[0]["id"], "", self.db, NOW)
        asked, = community.queue(self.owner, self.db, NOW)["appeals"]
        community.decide_appeal(asked["id"], False, self.owner, db_path=self.db, now=NOW)
        self.assertEqual(self.texts(author), [])

    def test_a_pause_is_read_only_for_seven_days(self):
        author, post_id = self.reported()
        community.act("post", post_id, "mute", 1, self.owner, db_path=self.db, now=NOW)
        other_post = self.post(self.member(), "hello")
        self.feed(author)
        for work in (lambda: self.post(author), lambda: community.comment(author, other_post, "hi", self.db, NOW), lambda: community.react(author, other_post, "strong", self.db, NOW)):
            self.refused("muted", work)
        self.post(author, now=NOW + timedelta(days=7, minutes=1))

    def test_removed_people_cannot_come_back_by_themselves(self):
        author, post_id = self.reported()
        community.act("post", post_id, "remove_member", 6, self.owner, db_path=self.db, now=NOW)
        community.leave(author, self.db, NOW)
        self.refused("removed", community.join, author, "New name", community.RULES_VERSION, self.db, NOW)
        self.refused("removed", self.feed, author)
        self.assertEqual(len(community.notices(author, self.db, NOW)), 1)
        person, = community.queue(self.owner, self.db, NOW)["people"]
        community.let_back(person["id"], self.owner, db_path=self.db, now=NOW)
        community.join(author, "New name", community.RULES_VERSION, self.db, NOW)

    def test_only_moderators(self):
        viewer_invite = admin.invite_staff(email="v@example.com", name="", role_ids=["viewer"], actor=self.owner, db_path=self.db)
        viewer = admin.accept_staff_invite(token=viewer_invite["invite_token"], password="StrongPass!1", db_path=self.db)
        for person, status in ((viewer, 403), (self.moderator("m@example.com"), 200)):
            headers = {"Authorization": f"Bearer {main._create_staff_token(person['id'])}"}
            self.assertEqual(self.client.get("/v1/admin/community", headers=headers).status_code, status)

    # ---------------------------------------------------------- leaving and keeping

    def test_leaving_hides_everything_for_good(self):
        author, reader = self.member(), self.member()
        mine, theirs = self.post(author, "mine"), self.post(reader, "theirs")
        community.comment(author, theirs, "hello", self.db, NOW)
        community.react(author, theirs, "strong", self.db, NOW)
        community.leave(author, self.db, NOW)
        post, = self.feed(reader)["posts"]
        self.assertEqual((post["text"], post["comments"], post["reactions"]["strong"]), ("theirs", 0, 0))
        community.join(author, "Back again", community.RULES_VERSION, self.db, NOW)
        self.assertEqual(self.texts(author), ["theirs"])  # the old ones don't come back
        community.tidy(self.db, NOW + timedelta(days=31))
        with closing(accounts.connect(self.db)) as conn:
            self.assertEqual([r[0] for r in conn.execute("SELECT id FROM community_posts")], [theirs])
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM community_comments").fetchone()[0], 0)
        self.assertNotEqual(mine, theirs)

    def test_removed_posts_go_after_ninety_days_and_reports_after_a_year(self):
        _author, post_id = self.reported()
        community.act("post", post_id, "remove", 5, self.owner, db_path=self.db, now=NOW)
        count = lambda table: accounts.connect(self.db).execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        community.tidy(self.db, NOW + timedelta(days=89))
        self.assertEqual(count("community_posts"), 1)
        community.tidy(self.db, NOW + timedelta(days=91))
        self.assertEqual((count("community_posts"), count("community_reports"), count("community_actions")), (0, 1, 1))
        community.tidy(self.db, NOW + timedelta(days=366))
        self.assertEqual((count("community_reports"), count("community_actions")), (0, 0))


if __name__ == "__main__":
    unittest.main()
