"""The first check every request goes through, before any other code of Grove's reads it.

- Nothing big gets in: 256 KB for almost everything. Only signed-in people can send more, and only to
  the few addresses that take pictures, videos or a whole account's saved data.
- Every answer tells browsers not to guess file types, not to show Grove inside another site, and not
  to keep private answers.
"""

import json
from typing import Callable, List, Tuple

from fastapi import HTTPException

KB, MB = 1024, 1024 * 1024
SMALL = 256 * KB
# Base64 makes a file a third bigger, so these are above each feature's own limit.
BIG: List[Tuple[str, int]] = [
    ("/v1/photos/album", 34 * MB),
    ("/v1/profile/photo", 12 * MB),
    ("/v1/appeal", 12 * MB),
    ("/v1/user/state", 4 * MB),
    ("/v1/admin/content/media", 26 * MB),
]
HEADERS = [
    (b"x-content-type-options", b"nosniff"),
    (b"x-frame-options", b"DENY"),
    (b"referrer-policy", b"no-referrer"),
]
# The server only sends data, so a page made from one of its answers may load and run nothing.
LOCKED_PAGE = (b"content-security-policy", b"default-src 'none'; frame-ancestors 'none'")
HTTPS_ONLY = (b"strict-transport-security", b"max-age=31536000; includeSubDomains")


class Shield:
    def __init__(self, app, signed_in: Callable[[str], bool], production: bool) -> None:
        self.app, self.signed_in, self.production = app, signed_in, production

    def _limit(self, path: str, headers: dict) -> int:
        big = next((size for address, size in BIG if path == address), None)
        if big is None:
            return SMALL
        kind, _, token = headers.get(b"authorization", b"").decode("latin-1").partition(" ")
        return big if kind.lower() == "bearer" and self.signed_in(token.strip()) else SMALL

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        headers = dict(scope["headers"])
        limit = self._limit(scope["path"], headers)

        async def protected_send(message) -> None:
            if message["type"] == "http.response.start":
                names = {name.lower() for name, _ in message["headers"]}
                extra = list(HEADERS)
                if not scope["path"].startswith(("/docs", "/redoc")):
                    extra.append(LOCKED_PAGE)
                if self.production:
                    extra.append(HTTPS_ONLY)
                if not scope["path"].startswith("/v1/content/"):
                    extra.append((b"cache-control", b"no-store"))
                message = {**message, "headers": [*message["headers"], *(h for h in extra if h[0] not in names)]}
            await send(message)

        size = headers.get(b"content-length", b"0")
        if not size.isdigit() or int(size) > limit:
            return await self._too_big(protected_send)

        got = 0

        async def counted_receive():
            # A sender can leave the size out, or lie about it.
            nonlocal got
            message = await receive()
            got += len(message.get("body", b""))
            if got > limit:
                raise HTTPException(status_code=413, detail=TOO_BIG)
            return message

        await self.app(scope, counted_receive, protected_send)

    @staticmethod
    async def _too_big(send) -> None:
        body = json.dumps({"detail": TOO_BIG}).encode()
        await send({"type": "http.response.start", "status": 413, "headers": [
            (b"content-type", b"application/json"), (b"content-length", str(len(body)).encode()), (b"connection", b"close"),
        ]})
        await send({"type": "http.response.body", "body": body})


TOO_BIG = {"code": "too_big", "message": "That is too much to send at once."}
