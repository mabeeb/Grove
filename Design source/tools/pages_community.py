"""12 Nov 2026: the Community screens, from 'Community (12 Nov 2026).md'.

Builds 8 phone screens, 8 laptop pages and 1 admin page with the same parts as the other screens (lib.py), colours
them (theme.py), links them in from Me, Workout done, the admin menu, Roles, Privacy and Shortcuts, rebuilds the dark
copies of any edited screen, and adds two new rows to canvas.json.

Usage: python pages_community.py <screens folder>        (dry run: checks only)
       python pages_community.py <screens folder> --write
"""
import json, os, re, sys
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *          # noqa: F401,F403  (grey parts; theme turns them green)
import theme

SCREENS = sys.argv[1]
WRITE = "--write" in sys.argv
DARK = {f"{n}.dc.html": f"{n}Dark.dc.html" for n in [
    "AboutYou", "AdminOverview", "CheckIn", "Exercise", "HealthCheck", "LaptopPlan", "LaptopProfile", "LaptopRest", "LaptopToday",
    "LaptopWorkout", "Leaderboard", "LessonsList", "Library", "Main", "MyPlan", "Profile", "Rest", "SessionDone", "Today", "Workout", "YourPlan"]}


# ---------------------------------------------------------------- parts
def dashed(*inner):
    return CARD(*inner, dashed=True, gap=8, pad=14)


def opts(legend, items, name, kind="radio", sel=(0,), size=15, minh=52):
    rows = "".join(OPT(t, name, i in sel, minh, size, False, kind, s) for i, (t, s) in enumerate(items))
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: 15px; font-weight: 500; line-height: 1.4; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="display: flex; flex-direction: column; gap: 10px">{rows}</div></fieldset>')


def OL(items, size=14, color="#3A3A37"):
    lis = "".join(f"<li>{i}</li>" for i in items)
    return f'<ol style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; font-size: {size}px; line-height: 1.45; color: {color}">{lis}</ol>'


def initials(nick):
    nick = nick.replace("You (", "").replace(")", "")
    return "".join(w[0] for w in nick.replace("_", " ").split()[:2]).upper()


def avatar(nick, size=36):
    return (f'<span aria-hidden="true" style="width: {size}px; height: {size}px; border-radius: {size // 2}px; background: #E4E4E1; flex-shrink: 0; '
            f'display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600">{initials(nick)}</span>')


def more(href, label):
    inner = svg("more", 22)
    st = "display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 12px; color: #1F1F1F; flex-shrink: 0"
    if href:
        return f'<a href="{href}" aria-label="{label}" style="{st}">{inner}</a>'
    return f'<button type="button" aria-label="{label}" style="{st}; border: 0; background: transparent">{inner}</button>'


def pcard(title, sub, size=14):
    icon = "today" if title.startswith("This week") else "check"
    return (f'<div style="display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 12px; background: #F2F2F0">'
            f'<span style="width: 36px; height: 36px; border-radius: 18px; background: #FFFFFF; flex-shrink: 0; display: flex; align-items: center; justify-content: center">{svg(icon, 18, 2)}</span>'
            f'<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: {size}px; font-weight: 600">{title}</span>'
            f'<span style="font-size: 13px; color: #5C5C58">{sub}</span></span></div>')


REACTIONS = ["Well done", "Strong", "Keep going"]


def reacts(counts, mine=None, comments=None, href=None):
    out = ""
    for i, (label, n) in enumerate(zip(REACTIONS, counts)):
        on = i == mine
        st = "border: 2px solid #1F1F1F; background: #F2F2F0" if on else "border: 1px solid #C9C9C5; background: #FFFFFF"
        num = f' <span style="color: #5C5C58">{n}</span>' if n else ""
        out += (f'<button type="button" aria-pressed="{"true" if on else "false"}" style="min-height: 44px; padding: 0 12px; {st}; border-radius: 22px; '
                f'font-size: 13px; font-weight: 500; font-family: inherit; color: #1F1F1F">{label}{num}</button>')
    if comments is not None and href:
        txt = "Comment" if comments == 0 else (f"{comments} comment" + ("s" if comments > 1 else ""))
        out += (f'<a href="{href}" style="display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 4px; font-size: 14px; font-weight: 500">'
                f'{svg("chat", 18)}{txt}</a>')
    return f'<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px">{out}</div>'


def post(p, detail, report, size=15, pad=14, show_comments=True):
    you = p["nick"].startswith("You")
    head = (f'<div style="display: flex; align-items: center; gap: 10px">{avatar(p["nick"])}'
            f'<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 1px"><span style="font-size: 15px; font-weight: 600">{p["nick"]}</span>'
            f'<span style="font-size: 13px; color: #5C5C58">{p["when"]}</span></span>'
            + (more(None, "More: delete your post") if you else more(report, f"More: report or block {p['nick']}")) + "</div>")
    card = pcard(*p["card"]) if p.get("card") else ""
    text = P(p["text"], size, "#1F1F1F") if p.get("text") else ""
    off = NOTE("Comments are off for this post.") if p.get("off") else ""
    foot = reacts(p["r"], p.get("mine"), None if (p.get("off") or not show_comments) else p.get("c", 0), detail)
    return CARD(head, card, text, foot, off, gap=12, pad=pad)


def comment(nick, when, text, report, size=14):
    you = nick.startswith("You")
    return (f'<div style="display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-bottom: 1px solid #E4E4E1">{avatar(nick, 32)}'
            f'<div style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px; padding-top: 2px"><span style="font-size: {size}px"><span style="font-weight: 600">{nick}</span>'
            f'<span style="color: #5C5C58"> · {when}</span></span><span style="font-size: {size}px; line-height: 1.45; color: #3A3A37">{text}</span></div>'
            + (more(None, "More: delete your comment") if you else more(report, f"More: report or block {nick}")) + "</div>")


def composer(fid, h=48):
    return (f'<div style="display: flex; gap: 8px; align-items: center"><input id="{fid}" type="text" aria-label="Add a comment" placeholder="Add a comment" '
            f'style="flex-grow: 1; min-width: 0; height: {h}px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 12px; padding: 0 14px; font-size: 16px; font-family: inherit">'
            + B("Send", "primary", h) + "</div>")


def counter(text="0 of 280 characters"):
    return f'<div style="font-size: 13px; color: #5C5C58; text-align: right; margin-top: -6px">{text}</div>'


def head_row(title, size, settings_href):
    gear = (f'<a href="{settings_href}" aria-label="Community settings" style="display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; '
            f'border-radius: 12px; color: #1F1F1F; flex-shrink: 0">{svg("sliders", 22)}</a>')
    return f'<div style="display: flex; align-items: center; gap: 12px"><div style="flex-grow: 1">{H1(title, size)}</div>{gear}</div>'


def BOX0(*rows):
    """A BOX that keeps its height inside a scrolling phone body (BOX has overflow: hidden, so it would shrink)."""
    return BOX(*rows).replace('overflow: hidden">', 'overflow: hidden; flex-shrink: 0">', 1)


def blocked_row(nick):
    return (f'<div style="display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 8px 16px; box-sizing: border-box">{avatar(nick)}'
            f'<span style="flex-grow: 1; font-size: 15px; font-weight: 500">{nick}</span>{B("Unblock", h=44)}</div>')


# ---------------------------------------------------------------- shared content
RULES = ["Be kind. Cheer effort, never looks or size.",
         "No health or medical advice. Share what worked for you, not what others should do.",
         "No selling, ads or links.",
         "Keep private details private: no phone numbers or addresses, yours or anyone else's.",
         "Nothing rude, hateful or sexual."]
RULES_NOTE = "Breaking a rule can get a post removed, a 7-day pause on posting, or removal from the community."
SEE = ["Your nickname and initials", "Your posts, comments and reactions"]
NEVER = ["Your age, gender or location", "Your level, plan or points", "Your health answers or photo"]
JOIN_WHY = "Share your workouts and cheer others on. There are no messages between members."
NICK_HINT = "The same nickname as the leaderboard. Anyone can report a rude one."
CARDS = [("My last workout", "Full body B · 19 min · 6 of 6 exercises"), ("My week so far", "2 of 3 sessions done"), ("No card, just text", None)]
HEALTH = "Don't share health details, like an injury, a condition or a pregnancy. Phone numbers, emails and links can't be posted."
WHO_SEES = "Everyone in the community can see it, and your group also sees it under My group. Posts earn no points."
REASONS = ["Rude or bullying", "Hate or harassment", "Unsafe exercise or health advice", "Selling or spam",
           "Someone's private details", "Sexual content", "Something else"]
AFTER_REPORT = "We hide it for you now. A moderator checks reports, usually within a day. QuickSlim isn't told who reported it."
BLOCK_TICK = "Also block QuickSlim. You won't see their posts or comments, and they can't comment on or react to yours. They aren't told."
FEED_NOTE = "Newest first, from the last 30 days. Posts, comments and reactions earn no points."
GROUP_HEAD = "Your group: 23 people · the same group as your leaderboard"
NO_GROUP = "My group shows posts from your leaderboard group of up to 30 people. Join the leaderboard to get one."
LEAVE_NOTE = "Your posts, comments and reactions are hidden at once and deleted within 30 days. You can join again later."
DOT = ("Show a dot when someone comments on my posts", "In the app only. There are no notifications in this version.")
REMOVED_QUOTE = "Skip breakfast and train hard. It melts belly fat fast!"
REMOVED_WHY = "It broke rule 2: no health or medical advice. Nobody can see it now, and we never say who reported it."
APPEAL_NOTE = "You can ask once. A different moderator decides, usually within 2 days."
REPEAT_NOTE = "Removals add up: after 3 in 90 days, you may be removed from the community."

EVERYONE = [
    dict(nick="Halima_A", when="1 h", card=("Workout done", "Full body A · 22 min · 6 of 6 exercises"),
         text="Did it in my small room with just a chair. My neighbours didn't hear a thing.", r=(8, 2, 1), c=2),
    dict(nick="Tunde_runs", when="2 h", card=("This week", "3 of 3 sessions done"),
         text="Third week in a row! Mornings before work are working for me.", r=(12, 5, 3), mine=0, c=4),
    dict(nick="Emeka", when="4 h", text="Any tips for keeping going when it's very hot in the evenings?", r=(3, 0, 6), c=6),
    dict(nick="You (Ada)", when="Yesterday", card=("Workout done", "Full body B · 19 min · 6 of 6 exercises"), r=(5, 1, 2), c=0, off=True),
]
GROUP = [
    dict(nick="Tunde_runs", when="2 h", card=("This week", "3 of 3 sessions done"),
         text="Third week in a row! Mornings before work are working for me.", r=(12, 5, 3), mine=0, c=4),
    dict(nick="Kemi", when="6 h", card=("Workout done", "Full body A · 20 min · 6 of 6 exercises"),
         text="Week 1 done. Slow and steady!", r=(6, 1, 4), c=1),
    dict(nick="You (Ada)", when="Yesterday", card=("Workout done", "Full body B · 19 min · 6 of 6 exercises"), r=(5, 1, 2), c=0, off=True),
]
DETAIL = dict(EVERYONE[1])
COMMENTS = [("Chi", "1 h", "Well done! Mornings work for me too."),
            ("Musa", "1 h", "Keep it going. What time do you start?"),
            ("Tunde_runs", "50 min", "6:00, before the heat. 20 minutes, 3 days a week."),
            ("Kemi", "20 min", "This is the push I needed today.")]
REPORTED = dict(nick="QuickSlim", text="Buy my slimming tea and drop 5 kg in a week. Ask me how!")


def quoted(nick, text, when=None, size=14):
    w = f'<span style="color: #5C5C58"> · {when}</span>' if when else ""
    return CARD(f'<div style="display: flex; align-items: center; gap: 10px">{avatar(nick, 32)}<span style="font-size: 14px"><span style="font-weight: 600">{nick}</span>{w}</span></div>',
                P(text, size, "#1F1F1F"), fill=True, pad=14, gap=8)


# ---------------------------------------------------------------- phone screens
phone("JoinCommunity", "Join the community", "Me: join the community (first visit, adults only)",
      ICONDISC("chat", 64) + H1("Join the community?") + P(JOIN_WHY)
      + CARD(H2("Others see", 16), BULLETS(SEE, 14, icon="check"), pad=14)
      + CARD(H2("Never shown", 16), BULLETS(NEVER, 14, icon="x"), pad=14)
      + NOTE("For ages 18 and over for now.")
      + FIELD("Nickname", "Ada", "cnick", hint=NICK_HINT)
      + CARD(H2("Community rules", 16), OL(RULES), NOTE(RULES_NOTE), fill=True, pad=14)
      + TICK("I agree to the community rules", checked=False),
      top=top_icon("close", "Profile.dc.html"),
      foot=A("Join", "Community.dc.html") + A("Not now", "Profile.dc.html", "secondary"), gap=14)

phone("Community", "Community", "Me: community (Everyone)",
      head_row("Community", 26, "CommunitySettings.dc.html")
      + SEG([("Everyone", None, True), ("My group", "CommunityGroup.dc.html", False)])
      + "".join(post(p, "PostDetail.dc.html", "ReportPost.dc.html") for p in EVERYONE)
      + NOTE(FEED_NOTE, center=True),
      top=top_icon("back", "Profile.dc.html", label="Me"), foot=A("New post", "NewPost.dc.html"), gap=14)

phone("CommunityGroup", "Community: my group", "Me: community (My group)",
      head_row("Community", 26, "CommunitySettings.dc.html")
      + SEG([("Everyone", "Community.dc.html", False), ("My group", None, True)])
      + NOTE(GROUP_HEAD, 14)
      + "".join(post(p, "PostDetail.dc.html", "ReportPost.dc.html") for p in GROUP)
      + dashed(ONLYIF("If you're not on the leaderboard"), P(NO_GROUP, 14), A("Join the leaderboard", "JoinLeaderboard.dc.html", "secondary", 44)),
      top=top_icon("back", "Profile.dc.html", label="Me"), foot=A("New post", "NewPost.dc.html"), gap=14)

phone("NewPost", "New post", "Community: new post (a progress card and up to 280 characters)",
      H1("New post", 24) + opts("Add a progress card", CARDS, "card", minh=56)
      + AREA("Say something (optional)", "How did it go?", "ptext", 4) + counter()
      + BOX0(SWITCH("Allow comments", True, "You can't change this after posting", last=True))
      + BANNER(HEALTH) + NOTE(WHO_SEES),
      top=top_icon("close", "Community.dc.html", label="Community"), foot=A("Post", "Community.dc.html"), gap=14)

phone("PostDetail", "A post", "Community: a post and its comments",
      post(DETAIL, None, "ReportPost.dc.html", show_comments=False)
      + COL(H2("4 comments", 16), "".join(comment(n, w, t, "ReportPost.dc.html") for n, w, t in COMMENTS), gap=4)
      + dashed(ONLYIF("If the poster turned comments off"), P("Comments are off for this post.", 14)),
      top=top_icon("back", "Community.dc.html", label="Community"),
      foot=composer("ccomment") + NOTE("Be kind. Up to 280 characters. Comments earn no points."), gap=16)

phone("ReportPost", "Report a post", "Community: report a post (and block)",
      H1("Report this post", 24) + quoted(REPORTED["nick"], REPORTED["text"], "3 h")
      + RADIOS("Why are you reporting it?", REASONS, 3, "reason", minh=48, size=14)
      + AREA("Anything else? (optional)", "Up to 200 characters", "rnote", 2)
      + TICK(BLOCK_TICK, checked=False) + NOTE(AFTER_REPORT),
      top=top_icon("close", "Community.dc.html", label="Report"),
      foot=A("Send report", "Community.dc.html") + A("Cancel", "Community.dc.html", "text"), gap=14)

phone("CommunitySettings", "Community settings", "Community: settings (nickname, blocked people, leave)",
      H1("Community settings", 24)
      + FIELD("Nickname", "Ada", "csnick", hint="Also your leaderboard nickname. A change shows on both.")
      + BOX0(SWITCH(DOT[0], True, DOT[1], last=True))
      + COL(H2("Blocked people (1)", 16), BOX0(blocked_row("QuickSlim")), NOTE("They aren't told when you block or unblock them."), gap=10)
      + CARD(H2("Community rules", 16), OL(RULES), fill=True, pad=14)
      + A("Leave the community", "Profile.dc.html", "warn", 48) + NOTE(LEAVE_NOTE),
      top=top_icon("back", "Community.dc.html", label="Community"), gap=16)

phone("PostRemoved", "Your post was removed", "Community: your post was removed (a notice, with one appeal)",
      ICONDISC("shield", 64) + H1("We removed your post") + P(REMOVED_WHY)
      + quoted("Ada", REMOVED_QUOTE, "posted 10 Nov")
      + CARD(H2("Think we got it wrong?", 16), AREA("Tell us why (optional)", "Up to 200 characters", "appeal", 3),
             A("Ask us to look again", "Today.dc.html", "secondary", 48), NOTE(APPEAL_NOTE), pad=14, gap=12)
      + NOTE(REPEAT_NOTE),
      top=top_icon("close", "Today.dc.html"), foot=A("OK", "Today.dc.html"), gap=14)

# ---------------------------------------------------------------- laptop pages
BACK = lambda text, href: A(text, href, "text", extra="; justify-content: flex-start; align-self: flex-start")
SIDE = lambda: (CARD(H2("Share something", 18), P("A progress card from your last workout or week, and up to 280 characters.", 14),
                     A("New post", "LaptopNewPost.dc.html", h=48))
                + CARD(H2("Community rules", 16), OL(RULES), NOTE(RULES_NOTE), fill=True)
                + A(svg("sliders", 20) + "Community settings", "LaptopCommunitySettings.dc.html", "secondary", 48))

lap_center("LaptopJoinCommunity", "Join the community on a laptop", "Me: join the community (first visit, adults only)",
           ICONDISC("chat", 64) + H1("Join the community?", 28) + P(JOIN_WHY, 16)
           + GRID(CARD(H2("Others see", 16), BULLETS(SEE, 14, icon="check"), pad=14),
                  CARD(H2("Never shown", 16), BULLETS(NEVER, 14, icon="x"), pad=14), cols=2, gap=12)
           + NOTE("For ages 18 and over for now.", 14)
           + FIELD("Nickname", "Ada", "lcnick", hint=NICK_HINT)
           + CARD(H2("Community rules", 16), OL(RULES), NOTE(RULES_NOTE), fill=True, pad=16)
           + TICK("I agree to the community rules", checked=False)
           + ROW(A("Join", "LaptopCommunity.dc.html", extra="; flex-grow: 1"), A("Not now", "LaptopProfile.dc.html", "secondary"), gap=12),
           maxw=760, gap=18)

lap_nav("LaptopCommunity", "Community on a laptop", "Me: community (Everyone)", "me",
        BACK("Back to Me", "LaptopProfile.dc.html")
        + TWO(H1("Community", 30) + SEG([("Everyone", None, True), ("My group", "LaptopCommunityGroup.dc.html", False)])
              + "".join(post(p, "LaptopPostDetail.dc.html", "LaptopReportPost.dc.html", 16, 18) for p in EVERYONE)
              + NOTE(FEED_NOTE, 14),
              SIDE(), lw="1 1 560px", rw="1 1 300px"))

lap_nav("LaptopCommunityGroup", "Community: my group on a laptop", "Me: community (My group)", "me",
        BACK("Back to Me", "LaptopProfile.dc.html")
        + TWO(H1("Community", 30) + SEG([("Everyone", "LaptopCommunity.dc.html", False), ("My group", None, True)])
              + NOTE(GROUP_HEAD, 14)
              + "".join(post(p, "LaptopPostDetail.dc.html", "LaptopReportPost.dc.html", 16, 18) for p in GROUP),
              dashed(ONLYIF("If you're not on the leaderboard"), P(NO_GROUP, 14), A("Join the leaderboard", "LaptopJoinLeaderboard.dc.html", "secondary", 44))
              + SIDE(), lw="1 1 560px", rw="1 1 300px"))

lap_dialog("LaptopNewPost", "New post on a laptop", "Community: new post (a progress card and up to 280 characters)", "",
           H1("New post", 26) + opts("Add a progress card", CARDS, "lcard", minh=56)
           + AREA("Say something (optional)", "How did it go?", "lptext", 3) + counter()
           + BOX0(SWITCH("Allow comments", True, "You can't change this after posting", last=True))
           + BANNER(HEALTH) + NOTE(WHO_SEES, 14)
           + ROW(A("Post", "LaptopCommunity.dc.html", extra="; flex-grow: 1"), A("Cancel", "LaptopCommunity.dc.html", "secondary"), gap=12),
           maxw=640)

lap_nav("LaptopPostDetail", "A post on a laptop", "Community: a post and its comments", "me",
        BACK("Back to the community", "LaptopCommunity.dc.html")
        + post(DETAIL, None, "LaptopReportPost.dc.html", 16, 18, show_comments=False)
        + COL(H2("4 comments", 18), "".join(comment(n, w, t, "LaptopReportPost.dc.html", 15) for n, w, t in COMMENTS), gap=4)
        + composer("lccomment") + NOTE("Be kind. Up to 280 characters. Comments earn no points.", 14)
        + dashed(ONLYIF("If the poster turned comments off"), P("Comments are off for this post.", 14)),
        gap=18, maxw=760)

lap_dialog("LaptopReportPost", "Report a post on a laptop", "Community: report a post (and block)", "",
           H1("Report this post", 26) + quoted(REPORTED["nick"], REPORTED["text"], "3 h")
           + RADIOS("Why are you reporting it?", REASONS, 3, "lreason", cols=2, minh=48, size=14, center=False)
           + AREA("Anything else? (optional)", "Up to 200 characters", "lrnote", 2)
           + TICK(BLOCK_TICK, checked=False) + NOTE(AFTER_REPORT, 14)
           + ROW(A("Send report", "LaptopCommunity.dc.html", extra="; flex-grow: 1"), A("Cancel", "LaptopCommunity.dc.html", "secondary"), gap=12),
           maxw=680)

lap_nav("LaptopCommunitySettings", "Community settings on a laptop", "Community: settings (nickname, blocked people, leave)", "me",
        BACK("Back to the community", "LaptopCommunity.dc.html") + H1("Community settings", 30)
        + TWO(FIELD("Nickname", "Ada", "lcsnick", hint="Also your leaderboard nickname. A change shows on both.")
              + BOX0(SWITCH(DOT[0], True, DOT[1], last=True))
              + COL(H2("Blocked people (1)", 18), BOX0(blocked_row("QuickSlim")), NOTE("They aren't told when you block or unblock them.", 14), gap=10),
              CARD(H2("Community rules", 16), OL(RULES), fill=True)
              + A("Leave the community", "LaptopProfile.dc.html", "warn", 48, extra="; align-self: flex-start") + NOTE(LEAVE_NOTE, 14)))

lap_center("LaptopPostRemoved", "Your post was removed on a laptop", "Community: your post was removed (a notice, with one appeal)",
           ICONDISC("shield", 64) + H1("We removed your post", 28) + P(REMOVED_WHY, 16)
           + quoted("Ada", REMOVED_QUOTE, "posted 10 Nov")
           + CARD(H2("Think we got it wrong?", 16), AREA("Tell us why (optional)", "Up to 200 characters", "lappeal", 3),
                  A("Ask us to look again", "LaptopToday.dc.html", "secondary", 48, extra="; align-self: flex-start"), NOTE(APPEAL_NOTE, 14), gap=12)
           + NOTE(REPEAT_NOTE, 14) + A("OK", "LaptopToday.dc.html"),
           maxw=640, gap=18)

# ---------------------------------------------------------------- admin page
RULE_OPTS = [(str(i + 1), f"{i + 1}. {r.split('.')[0]}") for i, r in enumerate(RULES)]
ACTIONS = lambda: ROW(B("Keep", h=44), B("Remove", "primary", 44, "; font-size: 15px"), B("Mute 7 days", h=44), B("Remove from the community", h=44), gap=8)


def queue_item(chips, who, when, text, reasons, history, rule, extra=""):
    return CARD(ROW(*chips, gap=8),
                CARD(f'<div style="display: flex; align-items: center; gap: 10px">{avatar(who, 32)}<span style="font-size: 14px"><span style="font-weight: 600">{who}</span>'
                     f'<span style="color: #5C5C58"> · {when}</span></span></div>', P(text, 15, "#1F1F1F"), fill=True, pad=14, gap=8),
                LABEL(reasons), LABEL(history), extra,
                SELECT("Rule it broke (shown to the person)", f"rule{rule}", RULE_OPTS, rule), ACTIONS(), gap=12)


lap_admin("AdminCommunity", "Admin: community posts", "Admin: community posts (reports, appeals and moderation)", "community",
          COL(H1("Community posts", 28), P("Reports from members, oldest first. Check each within 24 hours.", 15), gap=6)
          + ROW(CHIP("Open reports (3)", True), CHIP("Appeals (1)"), CHIP("Muted (2)"), CHIP("Removed this month (5)"), gap=8)
          + GRID(KPI("214", "Posts this week"), KPI("9", "Reports this week"), KPI("6 h", "Median time to check", "Target: 24 hours"),
                 KPI("2", "Members muted now"), minw=180, gap=12)
          + TWO(queue_item([CHIP("Hidden automatically", True), CHIP("Post"), CHIP("3 reports")], "QuickSlim", "posted 14 h ago",
                           REPORTED["text"], "Reasons: Selling or spam (2) · Unsafe exercise or health advice (1)",
                           "History: joined 3 days ago · no removals or mutes", "3")
                + queue_item([CHIP("Comment"), CHIP("1 report")], "K_fit", "on a post by Emeka · 5 h ago", "You're too slow. Just quit.",
                             "Reason: Rude or bullying (1)", "History: 1 removal in the last 90 days", "1")
                + CARD(ROW(CHIP("Appeal", True), CHIP("Removed 10 Nov · rule 2"), gap=8),
                       CARD(f'<div style="display: flex; align-items: center; gap: 10px">{avatar("Ada", 32)}<span style="font-size: 14px; font-weight: 600">Ada</span></div>',
                            P(REMOVED_QUOTE, 15, "#1F1F1F"), fill=True, pad=14, gap=8),
                       LABEL("Their note: “I meant it worked for me, not that everyone should do it.”"),
                       LABEL("Removed by Moderator B. You can decide because you didn't remove it."),
                       ROW(B("Restore the post", h=44), B("Keep it removed", h=44), gap=8), NOTE("This decision is final, and the person is told."), gap=12),
                CARD(H2("How to decide", 16),
                     BULLETS(["Remove only when a rule is clearly broken, and pick that rule: the person sees it.",
                              "Mute for 7 days after a second removal in 90 days.",
                              "Remove from the community after 3 removals in 90 days, or at once for hate or sexual content.",
                              "Someone may be in danger? Hide the post, and follow the escalation guide."], 14), pad=16)
                + BANNER("You never see a member's age, location, email or health answers. Every action goes in the audit log.")
                + NOTE("Teens never appear here: the community is for ages 18 and over.", 14),
                lw="1 1 560px", rw="1 1 300px"))

NEW = dict(PAGES)   # file -> (html, board title)


# ---------------------------------------------------------------- colour a fragment the way theme.colorize does
def color_frag(t):
    t = t.replace('stroke="#1F1F1F"', 'stroke="currentColor"')
    t = re.sub(r"<a [^>]*>", theme._link, t)
    return re.sub(r'style="([^"]*)"', lambda m: f'style="{theme._style(m.group(1))}"', t)


def rd(fn):
    return open(os.path.join(SCREENS, fn), encoding="utf-8").read()


problems = []
out = {fn: theme.colorize(html) for fn, (html, _) in NEW.items()}

# ---------------------------------------------------------------- links into existing screens
E = []
def ed(fn, old, new, n=1):
    E.append((fn + ".dc.html", old, new, n))


# Me (phone): Leaderboard and Community side by side on the first row; Privacy, now 7th, spans the row.
prof = rd("Profile.dc.html")
acc = re.search(r'<a href="Account\.dc\.html"[^>]*>Account</a>\n', prof)
lead = re.search(r'<a href="Leaderboard\.dc\.html"[^>]*>Leaderboard</a>\n', prof)
if not (acc and lead and acc.end() == lead.start()):
    problems.append("Profile: Account and Leaderboard buttons not found together")
else:
    comm = lead.group(0).replace("Leaderboard.dc.html", "JoinCommunity.dc.html").replace(">Leaderboard<", ">Community<")
    ed("Profile", acc.group(0) + lead.group(0), lead.group(0) + comm + acc.group(0))
ed("Profile", '<a href="Privacy.dc.html" style="display: flex;', '<a href="Privacy.dc.html" style="grid-column: 1 / -1; display: flex;')
# The extra button row pushed "Your answers" further out of view: the page now scrolls (as Today and Library do since 9 Nov).
ed("Profile", 'flex-grow: 1; display: flex; flex-direction: column; gap: 16px; padding: 28px 20px 16px; overflow: hidden"',
   'flex-grow: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; padding: 28px 20px 16px; overflow-y: auto"')
ed("Profile", 'border-radius: 16px; overflow: hidden; background: var(--surface)"',
   'border-radius: 16px; overflow: hidden; background: var(--surface); flex-shrink: 0"')

lprof = rd("LaptopProfile.dc.html")
llead = re.search(r'<a href="LaptopLeaderboard\.dc\.html"[^>]*>Leaderboard</a>\n', lprof)
if not llead:
    problems.append("LaptopProfile: Leaderboard button not found")
else:
    ed("LaptopProfile", llead.group(0),
       llead.group(0) + llead.group(0).replace("LaptopLeaderboard.dc.html", "LaptopJoinCommunity.dc.html").replace(">Leaderboard<", ">Community<"))

# Workout done: "Share to Community"
SHARE = lambda href, extra="": A(svg("chat", 20) + "Share to Community", href, "secondary", 48, extra)
ed("SessionDone", '<a href="Today.dc.html" style="display: flex; align-items: center; justify-content: center; height: 52px;',
   color_frag(SHARE("NewPost.dc.html")) + "\n" + '<a href="Today.dc.html" style="display: flex; align-items: center; justify-content: center; height: 52px;')
ed("LaptopSessionDone", '<a href="LaptopToday.dc.html" style="align-self: flex-start; display: flex;',
   '<div style="display: flex; flex-wrap: wrap; gap: 12px">' + '<a href="LaptopToday.dc.html" style="display: flex;')
ed("LaptopSessionDone", "Back to Today</a>", "Back to Today</a>" + color_frag(SHARE("LaptopNewPost.dc.html", "; padding: 0 28px")) + "</div>")

# Admin menu: Community › Community posts, on every super-admin page
NAV_LINK = color_frag(f'<a href="AdminCommunity.dc.html" style="display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; border-radius: 10px; '
                      f'font-size: 14px; text-decoration: none; color: #3A3A37">{svg("chat", 18, 1.6)}Community posts</a>')
admin_pages = sorted(f for f in os.listdir(SCREENS) if f.startswith("Admin") and f.endswith(".dc.html") and "Dark" not in f and f not in NEW)
nav_edits = 0
for f in admin_pages:
    if "Feedback and safety</a>" in rd(f):
        E.append((f, "Feedback and safety</a>", "Feedback and safety</a>" + NAV_LINK, 1))
        nav_edits += 1

# Roles: the new permission, with the same roles as the leaderboard one
roles = rd("AdminRoles.dc.html")
k = roles.find(">See and moderate the leaderboard</td>")
s, e = roles.rfind("<tr>", 0, k), roles.find("</tr>", k) + len("</tr>")
if k < 0:
    problems.append("AdminRoles: leaderboard row not found")
else:
    row = roles[s:e]
    E.append(("AdminRoles.dc.html", row, row + row.replace("See and moderate the leaderboard", "Moderate community posts"), 1))
red = rd("AdminRoleEdit.dc.html")
k = red.find("<span>Feedback and safety inbox</span></label>")
if k < 0:
    problems.append("AdminRoleEdit: inbox tick not found")
else:
    lab = red[red.rfind("<label", 0, k):k + len("<span>Feedback and safety inbox</span></label>")]
    E.append(("AdminRoleEdit.dc.html", lab, lab + lab.replace("Feedback and safety inbox", "Moderate community posts"), 1))

# Privacy: what we store
for f in ("Privacy", "LaptopPrivacy"):
    ed(f, "<li>Your points, if you join the leaderboard</li>",
       "<li>Your points, if you join the leaderboard</li><li>Your posts, comments and reactions, if you join the community (kept 90 days)</li>")

# Screens the app opens on its own: Post removed
for f, first, href in (("Shortcuts", '<a href="Under13.dc.html"', "PostRemoved.dc.html"),
                       ("LaptopShortcuts", '<a href="LaptopUnder13.dc.html"', "LaptopPostRemoved.dc.html")):
    t = rd(f + ".dc.html")
    k = t.find(first)
    if k < 0:
        problems.append(f"{f}: first row not found")
        continue
    tag = t[k:t.find(">", k) + 1].replace(first.split('"')[1], href)
    inner = ('<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 500">Your post was removed</span>'
             '<span style="font-size: 13px; color: var(--text3)">After a moderator removes a community post</span></span>')
    E.append((f + ".dc.html", first, tag + inner + "</a>" + first, 1))

# ---------------------------------------------------------------- apply edits, dark copies
for light, dark in DARK.items():
    if theme.make_dark(rd(light), DARK) != rd(dark):
        problems.append(f"{dark} is not a plain dark copy of {light}")
edited = {}
for fn, old, new, n in E:
    t = edited.get(fn) or rd(fn)
    if t.count(old) != n:
        problems.append(f"{fn}: expected {n}, found {t.count(old)}: {old[:80]!r}")
        continue
    edited[fn] = t.replace(old, new)
for fn in list(edited):
    if fn in DARK:
        edited[DARK[fn]] = theme.make_dark(edited[fn], DARK)
out.update(edited)

# ---------------------------------------------------------------- canvas rows
canvas = json.load(open(os.path.join(SCREENS, "canvas.json"), encoding="utf-8"))
phones = [f for f in NEW if not f.startswith(("Laptop", "Admin"))]
laptops = [f for f in NEW if f.startswith(("Laptop", "Admin"))]
for f in NEW:
    canvas["boards"].pop(f, None)
bottom = max(b["y"] + b["h"] for b in canvas["boards"].values())
py = bottom + 740
canvas["notes"]["p7"] = dict(canvas["notes"]["p5"], y=py - 300,
                             text="Phone: Community (12 Nov 2026) · adults only · see “Community (12 Nov 2026).md”")
for i, f in enumerate(phones):
    canvas["boards"][f] = {"x": i * 470, "y": py, "w": 390, "h": 844, "title": NEW[f][1], "is_interactive": True}
ly = py + 844 + 600
canvas["notes"]["l9"] = dict(canvas["notes"]["l1"], y=ly - 300, text="Laptop and admin: Community (12 Nov 2026)")
for i, f in enumerate(laptops):
    canvas["boards"][f] = {"x": (i % 5) * 1360, "y": ly + (i // 5) * 980, "w": 1280, "h": 860, "title": NEW[f][1], "is_interactive": True}
canvas["order"] = [f for f in canvas["order"] if f not in NEW] + phones + laptops
canvas["noteOrder"] = [k for k in canvas["noteOrder"] if k not in ("p7", "l9")] + ["p7", "l9"]

# ---------------------------------------------------------------- checks
names = set(os.listdir(SCREENS)) | set(out)
inbound = {f: 0 for f in NEW}
for fn in names:
    if not fn.endswith(".dc.html"):
        continue
    t = out.get(fn) or rd(fn)
    for h in set(re.findall(r'href="([^"#]+\.dc\.html)"', t)):
        if h not in names:
            problems.append(f"{fn}: broken link {h}")
        if h in inbound and h != fn:
            inbound[h] += 1
problems += [f"{f}: nothing links to it" for f, n in inbound.items() if n == 0]
for fn, t in out.items():
    if fn in NEW and re.search(r"#(1F1F1F|3A3A37|5C5C58|C9C9C5|D6D6D3|E4E4E1|F2F2F0|FFFFFF)", t.split("</helmet>")[1]):
        problems.append(f"{fn}: a grey wasn't coloured")
print(f"new: {len(phones)} phone, {len(laptops)} laptop and admin | admin menus: {nav_edits} | "
      f"edited: {len(edited)} (dark copies included) | problems: {problems or 'none'}")
if WRITE and not problems:
    for fn, t in out.items():
        with open(os.path.join(SCREENS, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)
    with open(os.path.join(SCREENS, "canvas.json"), "w", encoding="utf-8") as f:
        json.dump(canvas, f, indent=2, ensure_ascii=False)
    print("written:", ", ".join(sorted(f[:-8] for f in out)), "+ canvas.json")
