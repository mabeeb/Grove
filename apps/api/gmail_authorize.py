"""Reconnect the email sender (the Gmail account that sends Grove's 6-digit codes).

Run it when apps/api/logs say "invalid_grant: Token has been expired or revoked", or when
apps/api/token.json is missing:

    .venv314/bin/python apps/api/gmail_authorize.py

It opens Google's sign-in page in your browser. Sign in as the sender (coach.grove.ng@gmail.com,
or GROVE_SENDER_EMAIL), allow "Send email on your behalf", and it writes a new apps/api/token.json,
readable only by you. Both files stay on this laptop: credentials.json and token.json are
git-ignored and never committed.

If the Google project is still in "Testing", Google cancels this permission again after 7 days.
Switching the project to "In production" stops that (Google Cloud console > Google Auth Platform >
Audience > Publish app).
"""
import json
import os
import sys
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow

BASE_DIR = Path(__file__).resolve().parent
CREDENTIALS_PATH = BASE_DIR / "credentials.json"
TOKEN_PATH = BASE_DIR / "token.json"
SCOPES = ["https://www.googleapis.com/auth/gmail.send"]  # send only: it can't read your email


def main() -> int:
    if not CREDENTIALS_PATH.exists():
        print(f"Missing {CREDENTIALS_PATH}: download the OAuth client file from Google Cloud first.")
        return 1
    kind = next(iter(json.loads(CREDENTIALS_PATH.read_text())), "")
    if kind != "installed":
        print(
            f"{CREDENTIALS_PATH.name} is a '{kind}' client. This script needs a 'Desktop app' client "
            "(Google Cloud console > Google Auth Platform > Clients > Create client > Desktop app)."
        )
        return 1
    flow = InstalledAppFlow.from_client_secrets_file(str(CREDENTIALS_PATH), SCOPES)
    # prompt=consent makes Google give a new long-lived permission (a refresh token) every time.
    creds = flow.run_local_server(port=0, prompt="consent", access_type="offline")
    if not creds.refresh_token:
        print("Google didn't give a lasting permission. Remove the app's access at myaccount.google.com/permissions and run this again.")
        return 1
    fd = os.open(TOKEN_PATH, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as fh:
        fh.write(creds.to_json())
    os.chmod(TOKEN_PATH, 0o600)
    print(f"Done: wrote {TOKEN_PATH} (readable only by you). Restart ./start-workout-app.sh to use it.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
