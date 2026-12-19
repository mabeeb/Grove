"""Alerts to a staff member's browser, like any other notification (Web Push).

The words are sealed for that one browser (RFC 8291), so the push service in between can't read them,
and every message is signed with our own key (RFC 8292). The key is made once and kept in push.key,
readable only by the account the server runs as and git-ignored by "*.key"; a real server can set
WORKOUT_APP_PUSH_KEY instead.
"""

import base64
import json
import os
from pathlib import Path
import secrets
import threading
import time
from typing import Any, Dict, Optional
from urllib.parse import urlsplit

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
import jwt
import requests

# The browsers' own push services. Anything else is refused, so nobody can make the server call an address of theirs.
HOSTS = ("fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com")
HOST_ENDINGS = (".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com")
KEEP_SECONDS = 4 * 3600  # a sleeping computer gets it when it wakes within this time
_lock = threading.Lock()
_key: Optional[ec.EllipticCurvePrivateKey] = None


class PushError(Exception):
    def __init__(self, gone: bool, why: str) -> None:
        super().__init__(why)
        self.gone = gone


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def key_file() -> Path:
    return Path(os.environ.get("WORKOUT_APP_PUSH_KEY_FILE") or Path(__file__).resolve().parent / "push.key")


def _load() -> ec.EllipticCurvePrivateKey:
    global _key
    with _lock:
        if _key is None:
            saved = os.environ.get("WORKOUT_APP_PUSH_KEY", "").strip()
            path = key_file()
            if not saved and path.exists():
                saved = path.read_text(encoding="ascii").strip()
            if not saved:
                saved = b64(ec.generate_private_key(ec.SECP256R1()).private_numbers().private_value.to_bytes(32, "big"))
                path.parent.mkdir(parents=True, exist_ok=True)
                try:
                    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="ascii") as out:
                        out.write(saved + "\n")
                except FileExistsError:  # another worker was first
                    saved = path.read_text(encoding="ascii").strip()
            _key = ec.derive_private_key(int.from_bytes(unb64(saved), "big"), ec.SECP256R1())
        return _key


def _point(key: ec.EllipticCurvePublicKey) -> bytes:
    return key.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


def public_key() -> str:
    return b64(_point(_load().public_key()))


def allowed(endpoint: str) -> bool:
    try:
        parts = urlsplit(endpoint)
        port = parts.port
    except ValueError:
        return False
    host = (parts.hostname or "").lower()
    return parts.scheme == "https" and port in (None, 443) and not parts.username and (host in HOSTS or host.endswith(HOST_ENDINGS))


def seal(text: bytes, p256dh: str, auth: str, salt: Optional[bytes] = None, own: Optional[ec.EllipticCurvePrivateKey] = None) -> bytes:
    """RFC 8291: only the browser that made p256dh and auth can open this."""
    salt, own = salt or secrets.token_bytes(16), own or ec.generate_private_key(ec.SECP256R1())
    theirs = unb64(p256dh)
    shared = own.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), theirs))
    ours = _point(own.public_key())
    derive = lambda secret, mix, info, size: HKDF(hashes.SHA256(), size, mix, info).derive(secret)
    secret = derive(shared, unb64(auth), b"WebPush: info\x00" + theirs + ours, 32)
    key, nonce = derive(secret, salt, b"Content-Encoding: aes128gcm\x00", 16), derive(secret, salt, b"Content-Encoding: nonce\x00", 12)
    return salt + (4096).to_bytes(4, "big") + bytes([len(ours)]) + ours + AESGCM(key).encrypt(nonce, text + b"\x02", None)


def valid(p256dh: str, auth: str) -> bool:
    try:
        ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), unb64(p256dh))
        return len(unb64(auth)) == 16
    except ValueError:
        return False


def send(device: Dict[str, Any], message: Dict[str, Any], contact: str, now: Optional[float] = None) -> None:
    """Raises PushError. `gone`: that browser turned alerts off, so forget it."""
    endpoint = device["endpoint"]
    if not allowed(endpoint):
        raise PushError(True, "That address isn't a browser's push service")
    parts = urlsplit(endpoint)
    key = _load()
    ticket = jwt.encode({"aud": f"https://{parts.netloc}", "exp": int(now or time.time()) + 12 * 3600, "sub": f"mailto:{contact}"}, key, algorithm="ES256")
    try:
        res = requests.post(
            endpoint, data=seal(json.dumps(message).encode(), device["p256dh"], device["auth"]), timeout=15, allow_redirects=False,
            headers={"Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", "TTL": str(KEEP_SECONDS), "Urgency": "high",
                     "Topic": "requests", "Authorization": f"vapid t={ticket}, k={public_key()}"},
        )
    except requests.RequestException as err:
        raise PushError(False, type(err).__name__) from err
    if res.status_code in (404, 410):
        raise PushError(True, "gone")
    if res.status_code >= 300:
        raise PushError(False, f"answer {res.status_code}")
