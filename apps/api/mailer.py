import base64
import functools
import logging
import os
import sys
from contextlib import closing
from email.message import EmailMessage
from pathlib import Path

from google.auth.exceptions import RefreshError
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

logger = logging.getLogger(__name__)

SCOPES = ["https://www.googleapis.com/auth/gmail.send"]
BASE_DIR = Path(__file__).resolve().parent
TOKEN_PATH = BASE_DIR / "token.json"
SENDER_NAME = os.environ.get("GROVE_SENDER_NAME", "Grove")
SENDER_EMAIL = os.environ.get("GROVE_SENDER_EMAIL", "coach.grove.ng@gmail.com")


def can_send_email() -> bool:
    main_file = getattr(sys.modules.get("__main__"), "__file__", "") or ""
    if os.environ.get("PYTEST_CURRENT_TEST") or main_file.endswith("unittest/__main__.py"):
        return False
    if os.environ.get("GROVE_EMAIL_ENABLED", "1") != "1":
        return False
    return TOKEN_PATH.exists()


def _counted(send):
    """Counts emails for Admin > System health: sent or not, never to whom."""
    @functools.wraps(send)
    def counting(*args, **kwargs):
        from apps.api import system_health
        try:
            answer = send(*args, **kwargs)
        except RefreshError:
            system_health.count("email", False, what="Gmail's permission has expired: run gmail_authorize.py")
            raise
        except HttpError as err:
            system_health.count("email", False, what=f"Gmail refused an email ({err.resp.status})")
            raise
        except Exception as err:
            system_health.count("email", False, what=f"Could not reach Gmail ({type(err).__name__})")
            raise
        if "skipped" not in answer:
            system_health.count("email")
        return answer
    return counting


def _load_credentials() -> Credentials:
    creds = Credentials.from_authorized_user_file(str(TOKEN_PATH), SCOPES)
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
        TOKEN_PATH.write_text(creds.to_json())
        TOKEN_PATH.chmod(0o600)
    return creds


@_counted
def _send(to_email: str, subject: str, text: str, lead_html: str, footer_html: str, code: str) -> dict:
    creds = _load_credentials()
    service = build("gmail", "v1", credentials=creds, cache_discovery=False)

    msg = EmailMessage()
    msg["To"] = to_email
    msg["From"] = f"{SENDER_NAME} <{SENDER_EMAIL}>"
    msg["Subject"] = subject
    msg.set_content(text)
    msg.add_alternative(
        f"""\
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background-color:#f3f7f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1b2e23;">
    <div style="max-width:460px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #dce8df;">
      <div style="font-size:20px;font-weight:700;color:#1f5c3a;margin-bottom:8px;">Grove</div>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#354f40;">
        {lead_html}
      </p>
      <div style="background:#eef5f0;border:1px solid #cde0d3;border-radius:12px;padding:18px;text-align:center;margin:20px 0;">
        <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#16472c;">{code}</span>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.5;color:#627a6c;">
        {footer_html}
      </p>
    </div>
  </body>
</html>
""",
        subtype="html",
    )

    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("ascii")
    return service.users().messages().send(userId="me", body={"raw": raw}).execute()


def send_verification_email(to_email: str, code: str) -> dict:
    return _send(
        to_email,
        f"{code} is your Grove verification code",
        f"Welcome to Grove!\n\n"
        f"Your 6-digit verification code is: {code}\n\n"
        f"This code expires in 20 minutes. If you didn't request this, you can safely ignore this email.\n\n"
        f"— Grove",
        "Enter this 6-digit code to verify your email and finish setting up your training space:",
        "This code expires in 20 minutes. If you didn’t create a Grove account, you can ignore this message.",
        code,
    )


def send_password_reset_email(to_email: str, code: str) -> dict:
    # Draft wording (10 Dec 2026), waiting for the owner's OK.
    return _send(
        to_email,
        f"{code} is your Grove password reset code",
        f"Someone asked to reset the password for your Grove account.\n\n"
        f"Your 6-digit code is: {code}\n\n"
        f"This code expires in 20 minutes. If this wasn't you, you can ignore this email: your password stays the same.\n\n"
        f"— Grove",
        "Someone asked to reset the password for your Grove account. Enter this 6-digit code in the app to choose a new one:",
        "This code expires in 20 minutes. If this wasn’t you, you can ignore this message: your password stays the same.",
        code,
    )


def send_backup_verification_email(to_email: str, code: str) -> dict:
    return _send(
        to_email,
        f"{code} is your Grove backup email code",
        f"You asked to add this address as your Grove backup email.\n\n"
        f"Your 6-digit code is: {code}\n\n"
        f"This code expires in 20 minutes. If this wasn't you, you can ignore this email.\n\n"
        f"— Grove",
        "Enter this 6-digit code in Account settings to confirm your backup email address:",
        "This code expires in 20 minutes. If you didn’t add a backup email on Grove, you can ignore this message.",
        code,
    )


def send_backup_confirm_email(to_email: str, code: str) -> dict:
    # Draft wording (18 Dec 2026), waiting for the owner's OK.
    return _send(
        to_email,
        f"{code} is your Grove code",
        f"Someone signed in to your Grove account wants to change something important: the backup email, the password, or the account itself.\n\n"
        f"Your 6-digit code is: {code}\n\n"
        f"This code expires in 20 minutes. If this wasn't you, don't share it: without the code nothing changes.\n\n"
        f"— Grove",
        "Someone signed in to your Grove account wants to change something important: the backup email, the password, or the account itself. Enter this 6-digit code in the app to allow it:",
        "This code expires in 20 minutes. If this wasn’t you, don’t share it: without the code nothing changes.",
        code,
    )


def send_recovery_notice_email(old_email: str, new_email: str) -> dict:
    # Using "Forgot password?" proves the owner still reads this address, which stops the request
    # (desk.py). Draft wording (18 Dec 2026), waiting for the owner's OK.
    return _send_plain(
        old_email,
        "Someone asked to recover your Grove account",
        f"Someone asked us to move your Grove account ({old_email}) to {new_email}.\n\n"
        f"If this was you, there's nothing to do.\n\n"
        f"If it wasn't you, open Grove within 24 hours, tap \"Forgot password?\" and set a new password with the code "
        f"we send here. That shows us the account is still yours, and stops the request.\n\n"
        f"— Grove",
    )


# Draft wording (18 Dec 2026), waiting for the owner's OK.
NOTICES = {
    # Drafts (19 Dec 2026), waiting for the owner's OK.
    "password_changed": (
        "Your Grove password was changed",
        "The password of your Grove account was just changed, and every other phone and computer was signed out.\n\n"
        "If this wasn't you, open Grove now, tap \"Forgot password?\" and set a new one.\n\n— Grove",
    ),
    "deletion_asked": (
        "Your Grove account will be deleted in 7 days",
        "You asked us to delete your Grove account. In 7 days your account, plan, history, points, photos and posts are erased, "
        "and we can't bring them back.\n\nChanged your mind, or wasn't this you? Sign in to Grove within 7 days and nothing is deleted.\n\n— Grove",
    ),
    "account_deleted": (
        "Your Grove account is deleted",
        "Your Grove account and everything in it has been erased. The last safety copies that still hold it are gone within 14 days.\n\n"
        "Thank you for training with us. You can make a new account any time.\n\n— Grove",
    ),
    "recovery_approved_new": (
        "Your Grove account is back",
        "Your Grove account now uses this email address.\n\n"
        "To get in, open Grove, tap \"Sign in\", then \"Forgot password?\", and enter this address. We'll send you a code "
        "to set a new password.\n\nEvery other phone and computer has been signed out.\n\n— Grove",
    ),
    "recovery_approved_old": (
        "Your Grove account has moved to a new email",
        "As asked, your Grove account no longer uses this email address, and every phone and computer has been signed "
        "out.\n\nIf this wasn't you, reply to this email straight away.\n\n— Grove",
    ),
    "recovery_more": (
        "We need a little more to find your Grove account",
        "Thanks for asking us to recover your Grove account. What you told us wasn't enough for us to be sure it's yours."
        "\n\nPlease send the form again (\"Can't get into your email?\" on the reset password page) and add as much as you "
        "remember: the nickname in the app, the month you joined, and the day of your last workout.\n\n— Grove",
    ),
    "recovery_rejected": (
        "About your Grove account request",
        "We checked your request to recover a Grove account, and we couldn't confirm that the account is yours, so "
        "nothing has changed.\n\nYou can make a new account with this email address any time.\n\n— Grove",
    ),
    # Drafts (19 Dec 2026, second set), waiting for the owner's OK. None says what was posted or who reported it.
    "new_sign_in": (
        "New sign-in to your Grove account",
        "Someone just signed in to your Grove account with your password or your Google account.\n\nIf this was you, there's nothing to do.\n\nIf it wasn't you, open Grove now, tap \"Forgot password?\" and set a new password. That signs out everyone else.\n\n— Grove",
    ),
    "backup_added": (
        "A backup email was added to your Grove account",
        "A backup email address was just added to your Grove account. It can be used to get back in if you lose this one.\n\nIf this wasn't you, open Grove now, tap \"Forgot password?\" and set a new password. Then change the backup email on the Account page.\n\n— Grove",
    ),
    "recovery_received": (
        "We got your Grove account request",
        "Thanks for writing to us. A person on our team checks your request, usually within 2 working days, and we'll email you the answer here.\n\nIf you didn't ask us for this, you can ignore this email.\n\n— Grove",
    ),
    "nickname_reset": (
        "Your Grove nickname was changed",
        "Someone reported your nickname in Grove. A person on our team checked it, and it doesn't fit our rules, so we gave you a neutral one.\n\nYou can choose a new nickname in the app any time.\n\n— Grove",
    ),
    "picture_removed": (
        "Your Grove picture was taken down",
        "Someone reported your picture in Grove. A person on our team checked it, and it doesn't fit our rules, so we took it down.\n\nYou can add another picture in the app any time.\n\n— Grove",
    ),
    "bio_removed": (
        "Your Grove bio was taken down",
        "Someone reported the words about you in Grove. A person on our team checked them, and they don't fit our rules, so we took them down.\n\nYou can write new ones in the app any time.\n\n— Grove",
    ),
    "community_remove": (
        "Something you wrote in the Grove community was removed",
        "A person on our team removed something you wrote in the Grove community, because it broke one of our rules.\n\nOpen Community in the app to see which rule. If you think we got it wrong, you can ask for a second look there.\n\n— Grove",
    ),
    "community_mute": (
        "You can't post in the Grove community for 7 days",
        "A person on our team paused your posting in the Grove community for 7 days, because something you wrote broke one of our rules.\n\nYou can still read posts, and your workouts and plan stay the same. Open Community in the app to see which rule.\n\n— Grove",
    ),
    "community_remove_member": (
        "You've been removed from the Grove community",
        "A person on our team removed you from the Grove community, because what you wrote broke our rules.\n\nYour workouts, plan and everything else in Grove stay the same. If you think we got it wrong, open Community in the app and ask for a second look.\n\n— Grove",
    ),
    "community_let_back": (
        "You're back in the Grove community",
        "You can take part in the Grove community again. Open Community in the app any time.\n\n— Grove",
    ),
    "community_restored": (
        "We took a second look, and you were right",
        "You asked us to look again at something we removed from the Grove community. Someone else on our team checked it and put it back. Sorry about that.\n\n— Grove",
    ),
    "community_kept": (
        "We took a second look at what we removed",
        "You asked us to look again at something we removed from the Grove community. Someone on our team checked it and it stays removed, because it broke one of our rules. This decision is final.\n\n— Grove",
    ),
    "removed_asked": (
        "Your Grove account will be deleted in 7 days",
        "As you asked, our team is deleting your Grove account. In 7 days your account, plan, history, points, photos and posts are erased, and we can't bring them back.\n\nChanged your mind, or wasn't this you? Sign in to Grove within 7 days and nothing is deleted.\n\n— Grove",
    ),
    "removed_under_13": (
        "Your Grove account has been closed",
        "Grove is for people of 13 and over. It looks like this account belongs to someone younger, so we've closed it. In 7 days everything in it is erased.\n\nIf we got this wrong, sign in to Grove within 7 days and tap \"Ask us to look again\". A person will check.\n\n— Grove",
    ),
    "removed_rules": (
        "Your Grove account has been closed",
        "We've closed your Grove account because it was used in a way that breaks our rules. In 7 days everything in it is erased.\n\nIf you think we got this wrong, sign in to Grove within 7 days and tap \"Ask us to look again\". A person will check.\n\n— Grove",
    ),
    "removed_fake": (
        "Your Grove account has been closed",
        "We've closed this Grove account because it looks like it isn't used by a real person, or is used for spam. In 7 days everything in it is erased.\n\nIf you think we got this wrong, sign in to Grove within 7 days and tap \"Ask us to look again\". A person will check.\n\n— Grove",
    ),
    "appeal_received": (
        "We got your appeal",
        "Thanks for writing to us. A person on our team will look at your Grove account again and email you the answer here. Nothing is erased before that.\n\n— Grove",
    ),
    "appeal_refused": (
        "We took a second look at your Grove account",
        "We looked at your Grove account again, and it stays closed. Everything in it will be erased. This decision is final.\n\n— Grove",
    ),
    "removal_stopped": (
        "Your Grove account is staying",
        "We've stopped deleting your Grove account. Nothing was lost: sign in and carry on where you were.\n\n— Grove",
    ),
    "account_erased": (
        "Your Grove account has been erased",
        "As we told you 7 days ago, your Grove account and everything in it has now been erased. The last safety copies that still hold it are gone within 14 days.\n\n— Grove",
    ),
}


def tell_person(kind: str, user_id: str, db_path=None) -> bool:
    """The same, to the address of an account. Nobody is written to about an account that is being deleted."""
    from apps.api import accounts

    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT email FROM users WHERE id = ? AND verified = 1 AND delete_at IS NULL", (user_id,)).fetchone()
    return bool(row) and send_notice(kind, row["email"])


def send_notice(kind: str, to_email: str) -> bool:
    """Best effort: what staff decided is already saved. Returns whether the email went out."""
    try:
        if not can_send_email():
            return False
        _send_plain(to_email, *NOTICES[kind])
        return True
    except Exception:  # noqa: BLE001 - any mail or network error is non-fatal here
        logger.exception("Could not send the %s email", kind)
        return False


@_counted
def _send_plain(to_email: str, subject: str, text: str) -> dict:
    if not can_send_email():
        return {"skipped": True}
    creds = _load_credentials()
    service = build("gmail", "v1", credentials=creds, cache_discovery=False)
    msg = EmailMessage()
    msg["To"] = to_email
    msg["From"] = f"{SENDER_NAME} <{SENDER_EMAIL}>"
    msg["Subject"] = subject
    msg.set_content(text)
    raw = base64.urlsafe_b64encode(msg.as_bytes()).decode("ascii")
    return service.users().messages().send(userId="me", body={"raw": raw}).execute()


def send_staff_alert(to_email: str, title: str, body: str) -> bool:
    """How many requests wait, never who asked (staff_alerts.py). Wording OK'd by the owner, 19 Dec 2026."""
    try:
        if not can_send_email():
            return False
        _send_plain(to_email, f"Grove: {title}", f"{body}\n\nOpen Grove admin to answer. We'll remind you until it's done.\n\n— Grove")
        return True
    except Exception:  # noqa: BLE001 - any mail or network error is non-fatal here
        logger.exception("Could not send a staff alert by email")
        return False
