import base64
import importlib.util
import json
import logging
import os
import re
import secrets
import threading
import time
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from contextlib import asynccontextmanager
from typing import Any, Dict, Optional

from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, Request, Response, UploadFile, status
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
import jwt
from jwt import PyJWTError
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
import structlog

from apps.api import accounts, admin, announcements, anon_store, app_settings, appeals, community, content_store, desk, insights, leaderboard, mailer, photos_store, privacy, profiles, safety, shield, staff_alerts, system_health

# Resolve project root: apps/api/main.py -> parents[2] is "Workout App Project"
ROOT_DIR = Path(__file__).resolve().parents[2]
LIB_DIR = ROOT_DIR / "Exercise library"
TEMPLATES_DIR = ROOT_DIR / "Plan templates"

# Security config
# The secret key signs every sign-in token: anyone who knows it could make a token for any account.
# A real server sets WORKOUT_APP_SECRET_KEY. On a laptop without it, the server makes its own random
# key once and keeps it in apps/api/secret.key (git-ignored by "*.key", readable only by you).
APP_ENV = os.environ.get("WORKOUT_APP_ENV", "development").strip().lower()
SECRET_KEY_FILE = Path(os.environ.get("WORKOUT_APP_SECRET_KEY_FILE") or Path(__file__).resolve().parent / "secret.key")
MIN_SECRET_KEY_LENGTH = 32


def _key_file_is_private(key_file: Path) -> None:
    """Make the key file readable by its owner only (Linux and Mac; Windows ignores this)."""
    if os.name != "posix":
        return
    try:
        if key_file.stat().st_mode & 0o077:
            os.chmod(key_file, 0o600)
    except OSError:
        pass


def _read_key_file(key_file: Path) -> str:
    try:
        return key_file.read_text(encoding="ascii").strip()
    except (FileNotFoundError, UnicodeDecodeError):
        return ""


def load_secret_key(app_env: str, from_env: Optional[str], key_file: Path) -> str:
    """Pick the key that signs sign-in tokens.

    1. WORKOUT_APP_SECRET_KEY, when set, always wins.
    2. In production nothing else is used: an empty answer stops the server below.
    3. Otherwise the key in key_file, made once with secrets.token_hex(32) if it's missing or too short.
       A new key signs everyone out once, because old tokens no longer check out.
    """
    value = (from_env or "").strip()
    if value or app_env == "production":
        return value
    existing = _read_key_file(key_file)
    if len(existing) >= MIN_SECRET_KEY_LENGTH:
        _key_file_is_private(key_file)
        return existing

    key_file.parent.mkdir(parents=True, exist_ok=True)
    new_key = secrets.token_hex(32)
    tmp = key_file.with_name(f"{key_file.name}.{os.getpid()}.{secrets.token_hex(4)}.tmp.key")  # "*.key": git-ignored
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="ascii") as fh:
        fh.write(new_key + "\n")
    try:
        if existing:
            os.replace(tmp, key_file)  # a broken or too-short key file: swap in the new one
        else:
            try:
                os.link(tmp, key_file)  # only if still missing, so two starting servers share one key
            except FileExistsError:
                other = _read_key_file(key_file)
                if len(other) >= MIN_SECRET_KEY_LENGTH:
                    _key_file_is_private(key_file)
                    return other
                os.replace(tmp, key_file)
            except OSError:
                os.replace(tmp, key_file)  # a drive without hard links
    finally:
        tmp.unlink(missing_ok=True)
    _key_file_is_private(key_file)
    return new_key


SECRET_KEY = load_secret_key(APP_ENV, os.environ.get("WORKOUT_APP_SECRET_KEY"), SECRET_KEY_FILE)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 1 day (19 Dec 2026, was 7): the app renews it by itself for 60 days
# Passwords are hashed with the bcrypt package directly (accounts.py):
# passlib 1.7.4 is unmaintained and fails with bcrypt 5 (removed 21 Nov 2026).
security = HTTPBearer(auto_error=False)

# Rate limiter
limiter = Limiter(key_func=get_remote_address)

# Structured logging
structlog.configure(
    processors=[
        structlog.stdlib.filter_by_level,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.stdlib.PositionalArgumentsFormatter(),
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        structlog.processors.UnicodeDecoder(),
        structlog.processors.JSONRenderer(),
    ],
    context_class=dict,
    logger_factory=structlog.stdlib.LoggerFactory(),
    cache_logger_on_first_use=True,
)
audit_logger = structlog.get_logger("audit")
if APP_ENV == "production" and (len(SECRET_KEY) < MIN_SECRET_KEY_LENGTH or SECRET_KEY == "dev-secret-change-in-production"):
    raise RuntimeError("WORKOUT_APP_SECRET_KEY must be set to a strong (>=32 char) secret in production.")
if len(SECRET_KEY) < MIN_SECRET_KEY_LENGTH or SECRET_KEY == "dev-secret-change-in-production":
    audit_logger.warning("weak_secret_key",
                         detail="WORKOUT_APP_SECRET_KEY is too short or a known example: unset it to use apps/api/secret.key")

# Dynamically load the tested Python reference modules without altering them
def _load_module(name: str, file_path: Path):
    spec = importlib.util.spec_from_file_location(name, file_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


pp = _load_module("plan_picker", TEMPLATES_DIR / "plan_picker.py")
tt = pp.tt
lt = pp.lt
fw = _load_module("focus_workouts", TEMPLATES_DIR / "focus_workouts.py")
ts = _load_module("today_session", TEMPLATES_DIR / "today_session.py")
wp = pp.wp  # the weekly progression module the plan engine uses
FOCUS_DATA = fw.load_focus()
# Load daily adjustments for check-in evaluation
DECISION_DIR = ROOT_DIR / "Decision Model"
da = _load_module("daily_adjustments", DECISION_DIR / "daily_adjustments.py")
streaks = _load_module("streaks", DECISION_DIR / "streaks.py")
# Unreviewed content is hidden by default. WORKOUT_APP_DRAFTS=1 is only for local testing.
SHOW_DRAFTS = os.environ.get("WORKOUT_APP_DRAFTS") == "1"

# Load real data once on server startup
LIBRARY_DATA = lt.load(LIB_DIR / "exercises.json")
LIB_BY_ID = {e["id"]: e for e in LIBRARY_DATA["exercises"]}
TEMPLATES_DATA = tt.load(TEMPLATES_DIR / "templates.json")
TIMING_DATA = TEMPLATES_DATA["timing"]
PLANS_BY_ID = {p["id"]: p for p in tt.expand(TEMPLATES_DATA)}
LESSONS_PATH = ROOT_DIR / "Written content" / "lessons.json"
LESSONS_DATA = (json.loads(LESSONS_PATH.read_text(encoding="utf-8")) if LESSONS_PATH.exists()
                else {"lessons": [], "status": "missing", "lesson_count": 0})

@asynccontextmanager
async def _lifespan(_app: FastAPI):
    """Sends announcements that are due (announcements.py) and makes the nightly backup (system_health.py)."""
    os.umask(0o077)  # files the server makes can be read only by the account it runs as
    accounts.make_private()
    content_store.ensure_seeded()
    content_store.refresh_seeds()
    stop = threading.Event()
    threading.Thread(target=announcements.run_forever, args=(stop,), name="announcements", daemon=True).start()
    threading.Thread(target=system_health.run_forever, args=(stop,), name="system-health", daemon=True).start()
    threading.Thread(target=staff_alerts.run_forever, args=(stop,), name="staff-alerts", daemon=True).start()
    yield
    stop.set()


app = FastAPI(
    lifespan=_lifespan,
    # The list of every address the server answers is for building, not for the public.
    **({"docs_url": None, "redoc_url": None, "openapi_url": None} if APP_ENV == "production" else {}),
    title="Grove API",
    version="1.0.0",
    description="Backend API for Grove, the home-first Nigerian workout app.",
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(shield.Shield, signed_in=lambda token: _read_token(token) is not None, production=APP_ENV == "production")
app.add_middleware(system_health.CountRequests)

# Enable CORS - restrict to explicit local/configured origins (never "*")
DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://localhost:8082",
    "http://127.0.0.1:8082",
    "http://localhost:19006",
    "exp://localhost:19000",
]


def _parse_allowed_origins(raw: str | None) -> list[str]:
    if not raw or not raw.strip():
        return list(DEFAULT_ALLOWED_ORIGINS)
    origins: list[str] = []
    for item in raw.split(","):
        cleaned = item.strip().rstrip("/")
        if cleaned and cleaned != "*" and cleaned not in origins:
            origins.append(cleaned)
    return origins or list(DEFAULT_ALLOWED_ORIGINS)


ALLOWED_ORIGINS = _parse_allowed_origins(os.environ.get("ALLOWED_ORIGINS"))
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=(r"^https://[a-z0-9-]+\.trycloudflare\.com$" if (APP_ENV != "production" or os.environ.get("WORKOUT_APP_ALLOW_TUNNEL", "").strip().lower() == "true") else None),
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    # X-Client-Id: the anonymous id the app sends on every /v1/progression call (utils/progressionSync.ts).
    # Without it here, browsers block those calls at the preflight ("Disallowed CORS headers").
    allow_headers=["Authorization", "Content-Type", "X-Client-Id"],
)

# ============================================================
# Auth helpers
# ============================================================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def _read_token(token: str) -> Optional[dict]:
    """What a token of ours says, or None when it's made up, changed or too old."""
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM], options={"require": ["exp"]})
    except PyJWTError:
        return None


def verify_token(token: str) -> Optional[dict]:
    """A member's token. Staff tokens and Google sign-up tokens are signed with the same key, so they
    are told apart here: they never count as a member's sign-in (19 Dec 2026)."""
    payload = _read_token(token)
    if not payload or payload.get("typ") or payload.get("purpose") or not payload.get("sub"):
        return None
    # A password reset raises the account's token_version, so tokens given out before it (on other
    # phones and browsers) stop working. Tokens from before 10 Dec 2026 carry no "tv": they count as 0.
    # A token for an account that no longer exists is refused too.
    if accounts.token_version(str(payload["sub"])) != payload.get("tv", 0):
        return None
    return payload


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = verify_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


ANONYMOUS_USER = {"sub": "anonymous"}


async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Sign-in is optional for endpoints that only work something out and store nothing
    (the content bundle, focus workouts, the plan, check-in evaluation). The spec says a plan
    must work without an account or sync: health answers are used on the device, and syncing
    is a separate opt-in. Teens without a guardian's consent get no token at all, and they
    still need a plan. A token that IS sent must be valid."""
    if not credentials:
        return ANONYMOUS_USER
    payload = verify_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


# ============================================================
# Request models
# ============================================================

class PlanRequest(BaseModel):
    answers: Dict[str, Any]
    local_date: str | None = None  # YYYY-MM-DD from the user's device
    progression: Dict[str, Any] | None = None  # the person's weekly progression record
    easier_week: bool = False
    moved_sessions: list[Dict[str, Any]] | None = None  # this week only: [{"from": "Mon", "to": "Tue"}]


class ProgressionStartRequest(BaseModel):
    answers: Dict[str, Any]
    local_date: str | None = None
    client_id: str | None = None


class CloseWeekRequest(BaseModel):
    answers: Dict[str, Any]
    state: Dict[str, Any] | None = None
    rating: str | None = None  # too_easy, just_right, too_hard; None = no weekly review
    region_ratings: Dict[str, str] = {}  # {"upper": "too_hard", ...}
    local_date: str | None = None
    client_id: str | None = None


class MoveFeedbackRequest(BaseModel):
    answers: Dict[str, Any]
    state: Dict[str, Any] | None = None
    exercise_id: str
    rating: str
    local_date: str | None = None
    client_id: str | None = None


class ReturnAfterBreakRequest(BaseModel):
    state: Dict[str, Any] | None = None
    last_workout_date: str  # YYYY-MM-DD
    local_date: str | None = None
    client_id: str | None = None


class TodayRequest(BaseModel):
    answers: Dict[str, Any]
    local_date: str | None = None
    weekday: str | None = None  # Mon..Sun; default: the weekday of local_date
    progression: Dict[str, Any] | None = None
    easier_week: bool = False
    moved_sessions: list[Dict[str, Any]] | None = None
    minutes: int | None = None  # short on time today
    conditions: Dict[str, Any] | None = None  # today's equipment, quiet or where
    swaps: list[Dict[str, Any]] | None = None  # [{"from": id, "to": id}] from /v1/today/swap-options
    feeling_strong: bool = False
    checkin: Dict[str, Any] | None = None
    split: bool = False


class SwapOptionsRequest(BaseModel):
    answers: Dict[str, Any]
    exercise_id: str
    local_date: str | None = None
    weekday: str | None = None
    progression: Dict[str, Any] | None = None
    easier_week: bool = False
    moved_sessions: list[Dict[str, Any]] | None = None
    conditions: Dict[str, Any] | None = None


class FocusRequest(BaseModel):
    answers: Dict[str, Any]
    minutes: int
    local_date: str | None = None
    rest_day: bool = False
    pain_areas: list[str] = []
    level: str | None = None


class CheckInRequest(BaseModel):
    # No user_id: the signed-in user comes from the token (owner's OK, 4 Dec 2026). An older app
    # that still sends user_id is fine: unknown fields are ignored.
    plan_id: str
    checkin: Dict[str, Any]
    client_event_id: str | None = None
    local_date: str | None = None


class CheckInEvaluateRequest(BaseModel):
    checkin: Dict[str, Any]
    # Today's session as the app shows it (after "Make today work" changes): [{"id", "dose"}].
    plan_items: list[Dict[str, Any]]
    returning_areas: list[str] | None = None
    goal_areas: list[str] | None = None


class TeenConsent(BaseModel):
    given: bool
    guardian_name: str | None = None
    guardian_email: str | None = None
    consent_date: str | None = None
    sync_allowed: bool = True


class RegisterRequest(BaseModel):
    email: str
    password: str
    nickname: str = ""
    date_of_birth: str
    teen_consent: TeenConsent | None = None


class VerifyEmailRequest(BaseModel):
    email: str
    code: str


class ResendCodeRequest(BaseModel):
    email: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    email: str
    code: str
    new_password: str


class LoginRequest(BaseModel):
    email: str
    password: str


# ============================================================
# Helpers
# ============================================================

def _live_lib_by_id() -> dict:
    return content_store.get_live_exercises_by_id(include_drafts=SHOW_DRAFTS)


def _visible_exercises() -> list:
    return content_store.get_all_exercises_for_engine(include_drafts=SHOW_DRAFTS)


def _answers(raw: Dict[str, Any]) -> Dict[str, Any]:
    answers = dict(raw)
    if isinstance(answers.get("focus_area"), str):
        fa = answers["focus_area"].strip()
        answers["focus_area"] = [fa] if fa else []
    return answers


def _format_week(result: dict, lib_by_id: dict) -> list:
    """Session items with names and readable doses for the app, in weekday order."""
    plan_q = result["q"]
    formatted_days = []
    for d, weekday in sorted(zip(plan_q["days"], plan_q["design"]["schedule"]),
                             key=lambda x: tt.DAY_ORDER.index(x[1])):
        items_detail = []
        for item in d["items"]:
            ex = lib_by_id[item["id"]]
            items_detail.append({
                "id": item["id"],
                "name": ex["name"],
                "dose": item["dose"],
                "dose_text": tt.dose_text(ex, item["dose"]),
                "cautions": ex.get("cautions", []),
            })
        formatted_days.append({
            "weekday": weekday,
            "name": d["name"],
            "circuit": bool(d.get("circuit")),
            "minutes": tt.session_minutes(plan_q, d, lib_by_id, TIMING_DATA),
            "chosen_minutes": (result.get("day_minutes") or {}).get(weekday, result.get("chosen_minutes")),
            "extra_minutes": (result.get("extra_minutes") or {}).get(weekday, 0),
            "items": items_detail,
        })
    return formatted_days


def _pick(answers: dict, today: date, lib_by_id: dict | None = None, **kw) -> dict:
    active_lib = lib_by_id if lib_by_id is not None else _live_lib_by_id()
    return pp.pick(answers, TEMPLATES_DATA, PLANS_BY_ID, active_lib, TIMING_DATA,
                   release_mode=not SHOW_DRAFTS, today=today, **kw)


def _user_today(local_date: str | None) -> date:
    if not local_date:
        return date.today()
    try:
        return date.fromisoformat(local_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="local_date must be YYYY-MM-DD")


def _to_json_safe(obj: Any) -> Any:
    """Recursively converts tuple dict keys and sets into JSON-serializable structures."""
    if isinstance(obj, dict):
        return {
            (":".join(str(part) for part in k) if isinstance(k, tuple) else str(k)): _to_json_safe(v)
            for k, v in obj.items()
        }
    if isinstance(obj, (list, tuple, set)):
        return [_to_json_safe(v) for v in obj]
    return obj


def _audit_log(event: str, user_id: str, details: dict, request: Request):
    audit_logger.info(
        event,
        user_id=user_id,
        ip=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent"),
        timestamp=datetime.now(timezone.utc).isoformat(),
        **details,
    )


# ============================================================
# Routes
# ============================================================

@app.get("/")
@limiter.limit("60/minute")
def read_root(request: Request):
    bundle = content_store.get_content_bundle(include_drafts=SHOW_DRAFTS)
    return {
        "status": "online",
        "message": "Grove API is running.",
        "library_version": bundle.get("version"),
        "exercises_loaded": bundle.get("exercises_count", 0),
        "templates_loaded": len(PLANS_BY_ID),
    }


@app.get("/v1/content/bundle")
@limiter.limit("30/minute")
def get_content_bundle(request: Request, user: dict = Depends(get_optional_user)):
    """Serves the approved exercise library, lessons/quizzes, and daily tips directly from the database."""
    _audit_log("content_bundle_requested", user.get("sub", "unknown"), {}, request)
    return content_store.get_content_bundle(include_drafts=SHOW_DRAFTS)


@app.get("/v1/focus-workouts")
@limiter.limit("30/minute")
def list_focus_workouts(request: Request, user: dict = Depends(get_optional_user)):
    """The focus workouts the library offers (one-off sessions for one body area)."""
    _audit_log("focus_workouts_listed", user.get("sub", "unknown"), {}, request)
    return {
        "review_status": FOCUS_DATA.get("review"),
        "available": FOCUS_DATA.get("review") == "approved" or SHOW_DRAFTS,
        "draft": FOCUS_DATA.get("review") != "approved",
        "minutes": FOCUS_DATA["minutes"],
        "workouts": [{k: w[k] for k in ("id", "name", "focus_area", "blurb")} for w in FOCUS_DATA["workouts"]],
    }


@app.post("/v1/focus-workouts/{workout_id}")
@limiter.limit("20/minute")
def build_focus_workout(workout_id: str, payload: FocusRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Builds one focus workout with the weekly plan's safety rules. It never changes the plan."""
    answers = dict(payload.answers)
    if isinstance(answers.get("focus_area"), str):
        fa = answers["focus_area"].strip()
        answers["focus_area"] = [fa] if fa else []
    result = fw.build(
        answers, workout_id, payload.minutes, TEMPLATES_DATA, PLANS_BY_ID, _live_lib_by_id(), TIMING_DATA, FOCUS_DATA,
        today=_user_today(payload.local_date), release_mode=not SHOW_DRAFTS,
        rest_day=payload.rest_day, pain_areas=payload.pain_areas, level=payload.level,
    )
    _audit_log("focus_workout_built", user.get("sub", "unknown"), {"workout_id": workout_id, "minutes": payload.minutes}, request)
    return _to_json_safe(result)


@app.post("/v1/plan/pick")
@limiter.limit("10/minute")
def pick_user_plan(payload: PlanRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Runs the tested Python reference plan_picker on user questionnaire answers."""
    if payload.local_date:
        try:
            user_today = date.fromisoformat(payload.local_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="local_date must be YYYY-MM-DD")
    else:
        user_today = date.today()

    answers = _answers(payload.answers)

    start = time.perf_counter()
    # Drafts only on a local test server (release_mode is off only with WORKOUT_APP_DRAFTS=1).
    live_lib = _live_lib_by_id()
    result = _pick(answers, user_today, lib_by_id=live_lib, progression=payload.progression, easier_week=payload.easier_week)
    if payload.moved_sessions:
        result = pp.move_sessions(result, payload.moved_sessions, live_lib, today=user_today)
    elapsed_ms = int((time.perf_counter() - start) * 1000)

    # Enrich session items with human-readable names and formatted doses for the UI
    if result.get("status") == "plan" and "q" in result:
        result["formatted_schedule"] = _format_week(result, live_lib)

    _audit_log(
        "plan_generated",
        user.get("sub", "unknown"),
        {
            "status": result.get("status"),
            "plan_id": result.get("plan_id"),
            "level": result.get("level"),
            "elapsed_ms": elapsed_ms,
        },
        request,
    )
    return _to_json_safe(result)


def _account_http_error(err: accounts.AccountError) -> HTTPException:
    code = err.code
    if code == "too_young":
        return HTTPException(
            status_code=403,
            detail={
                "code": code,
                "message": "This app is for ages 13 and over. We can't make an account for anyone under 13.",
            },
        )
    if code == "email_taken":
        return HTTPException(
            status_code=409,
            detail={"code": code, "message": "An account with this email already exists."},
        )
    if code == "invalid_credentials":
        return HTTPException(
            status_code=401,
            detail={"code": code, "message": "Email or password is incorrect."},
        )
    if code == "too_many_attempts":
        # Wording approved by the owner on 10 Dec 2026 ("yes it works").
        return HTTPException(
            status_code=429,
            detail={"code": code, "message": "Too many sign-in attempts. Please wait 15 minutes and try again."},
            headers={"Retry-After": str(accounts.LOGIN_LOCK_SECONDS)},
        )
    if code == "email_not_verified":
        # Only reached with the right password (accounts.login); wording from AccountScreen.tsx.
        return HTTPException(
            status_code=403,
            detail={"code": code, "message": "Your email isn't verified yet."},
        )
    if code == "too_many_codes":
        return HTTPException(
            status_code=429,
            detail={"code": code, "message": "Too many verification codes requested. Please wait an hour and try again."},
        )
    messages = {
        "invalid_email": "Please enter a valid email address.",
        # The owner's rule (10 Dec 2026); the wording is a draft waiting for the owner's OK.
        "weak_password": "Password must be at least 8 characters, with a letter, a number and a symbol (like - . |).",
        "invalid_date_of_birth": "Please enter a valid date of birth.",
        "invalid_code": "That verification code is invalid or expired.",
        "unknown_email": "No account was found for that email address.",
        "already_verified": "This email address is already verified.",
        # 400, not 401: the app takes 401 as an ended sign-in. Draft wording (18 Dec 2026).
        "wrong_password": "That password is incorrect.",
        "backup_same_as_primary": "Choose a backup email that is different from your main email.",
        "same_recovery_email": "Enter a different email address where we can reach you.",
        "invalid_recovery_details": "Please enter your nickname and roughly when you joined or last worked out.",
    }
    return HTTPException(
        status_code=400,
        detail={"code": code, "message": messages.get(code, code)},
    )


def _auth_token_response(user: Dict[str, Any], device_name: str = "This device", refresh_token: Optional[str] = None) -> Dict[str, Any]:
    came_back = False
    if refresh_token is None:  # a new sign-in, not a renewal: it stops a deletion that was waiting
        try:
            came_back = privacy.back_again(user["id"])
        except privacy.PrivacyError as err:
            error = _privacy_http_error(err)
            if err.code == "account_removed":  # they proved it's theirs, so they may ask for another look
                token = create_access_token({"sub": user["id"], "purpose": "appeal", "tv": accounts.token_version(user["id"]) or 0}, timedelta(minutes=30))
                error.detail["appeal"] = {"token": token, **appeals.state(user["id"])}
            raise error
        if came_back:
            audit_logger.info("account_deletion_cancelled", user_id=user["id"])
    age = accounts.age_on_date_of_birth(user["date_of_birth"])
    access_token = create_access_token(
        {"sub": user["id"], "age": age, "tv": accounts.token_version(user["id"]) or 0}
    )
    rt = refresh_token if refresh_token is not None else accounts.issue_refresh_token(user["id"], device_name=device_name)
    return {
        "status": "authenticated",
        "access_token": access_token,
        "refresh_token": rt,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user,
        **({"deletion_cancelled": True} if came_back else {}),
    }


def _privacy_http_error(err: privacy.PrivacyError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


def _resolve_registration_sync(date_of_birth: str, consent: Optional[TeenConsent]) -> bool:
    age = accounts.age_on_date_of_birth(date_of_birth)
    if age < 13:
        raise accounts.AccountError("too_young")
    if age >= 18:
        return True
    if consent is None or not consent.given or not consent.sync_allowed:
        return False
    g_name = (consent.guardian_name or "").strip()
    g_email = (consent.guardian_email or "").strip()
    if not g_name or "@" not in g_email or "." not in g_email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "guardian_consent_required",
                "message": "Parent or guardian name and email are required to sync data for ages 13–17.",
            },
        )
    return True


def _require_signups_open() -> None:
    if not app_settings.read()["signups"]:
        raise HTTPException(
            status_code=403,
            detail={"code": "signups_closed", "message": "New sign-ups are closed for now. Please try again later."},
        )


@app.get("/v1/app/config")
@limiter.limit("60/minute")
def app_config(request: Request, v: str = ""):
    """Switches, points values, the minimum version and the message (admin, Settings). Public.
    `v` is the app's own version, counted for System health."""
    system_health.count_open(v)
    return app_settings.config()


@app.post("/v1/auth/register")
@limiter.limit("10/minute")
def register_user(payload: RegisterRequest, request: Request):
    """Create an email + password account and issue a 6-digit verification code."""
    _require_signups_open()
    try:
        sync_allowed = _resolve_registration_sync(payload.date_of_birth, payload.teen_consent)
        user, dev_code, email_sent = accounts.register_user_and_send(
            email=payload.email,
            password=payload.password,
            nickname=payload.nickname,
            date_of_birth=payload.date_of_birth,
            sync_allowed=sync_allowed,
        )
    except accounts.AccountError as err:
        raise _account_http_error(err)

    age = accounts.age_on_date_of_birth(user["date_of_birth"])
    _audit_log("user_registered", user["id"], {"age": age, "verified": False, "sync_allowed": sync_allowed}, request)
    resp: Dict[str, Any] = {
        "status": "verification_required",
        "user": user,
        "email_sent": email_sent,
    }
    if dev_code is not None:
        resp["dev_code"] = dev_code
    return resp


@app.post("/v1/auth/verify-email")
@limiter.limit("15/minute")
def verify_user_email(payload: VerifyEmailRequest, request: Request):
    """Verify the 6-digit email code and return an access token."""
    try:
        user = accounts.verify_email(email=payload.email, code=payload.code)
    except accounts.AccountError as err:
        raise _account_http_error(err)

    _audit_log("user_email_verified", user["id"], {}, request)
    return _auth_token_response(user)


@app.post("/v1/auth/resend-code")
@limiter.limit("10/minute")
def resend_verification_code(payload: ResendCodeRequest, request: Request):
    """Issue a fresh 6-digit verification code for an unverified account."""
    try:
        dev_code, email_sent = accounts.resend_code_and_send(email=payload.email)
    except accounts.AccountError as err:
        raise _account_http_error(err)

    resp: Dict[str, Any] = {"status": "code_sent", "email_sent": email_sent}
    if dev_code is not None:
        resp["dev_code"] = dev_code
    return resp


@app.post("/v1/auth/forgot-password")
@limiter.limit("5/minute")
def forgot_password(payload: ForgotPasswordRequest, request: Request, background: BackgroundTasks):
    """"Forgot password?": email a 6-digit reset code if the email has an account.

    The answer is the same for every email (spec 05, section 5.1), and the email is sent after
    answering, so neither the words nor the timing show whether an account exists.
    """
    try:
        code = accounts.request_password_reset(email=payload.email)
    except accounts.AccountError as err:
        raise _account_http_error(err)  # only a badly written email gets here
    resp: Dict[str, Any] = {"status": "code_sent_if_account"}
    if code is not None:
        background.add_task(accounts.deliver_code, accounts.normalize_email(payload.email), code, "reset_password")
        if accounts.dev_codes_enabled():
            resp["dev_code"] = code  # laptop testing only, never in production
    _audit_log("password_reset_requested", "unknown", {}, request)
    return resp


@app.post("/v1/auth/reset-password")
@limiter.limit("10/minute")
def reset_password(payload: ResetPasswordRequest, request: Request, background: BackgroundTasks):
    """Set a new password with the reset code, sign out every other phone, and sign in here."""
    try:
        user = accounts.reset_password(email=payload.email, code=payload.code, new_password=payload.new_password)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("password_reset", user["id"], {}, request)
    response = _auth_token_response(user)
    background.add_task(mailer.send_notice, "password_changed", user["email"])
    return response


@app.post("/v1/auth/login")
@limiter.limit("15/minute")
def login_user(payload: LoginRequest, request: Request, background: BackgroundTasks):
    """Sign in with a verified email and password."""
    try:
        user = accounts.login(email=payload.email, password=payload.password)
    except accounts.AccountError as err:
        raise _account_http_error(err)

    _audit_log("user_logged_in", user["id"], {}, request)
    response = _auth_token_response(user)
    background.add_task(mailer.send_notice, "new_sign_in", user["email"])
    return response




GOOGLE_CLIENT_ID = os.environ.get("WORKOUT_APP_GOOGLE_CLIENT_ID", "").strip()
GOOGLE_SIGNUP_EXPIRE_MINUTES = 10


class GoogleAuthRequest(BaseModel):
    id_token: str
    nonce: str


class GoogleCompleteRequest(BaseModel):
    signup_token: str
    nickname: str = ""
    date_of_birth: str
    teen_consent: TeenConsent | None = None


def _verify_google_id_token(token: str, expected_nonce: str) -> Dict[str, Any]:
    client_id = os.environ.get("WORKOUT_APP_GOOGLE_CLIENT_ID", GOOGLE_CLIENT_ID).strip()
    if not client_id:
        raise HTTPException(
            status_code=503,
            detail={"code": "google_not_configured", "message": "Google sign-in is not configured on this server."},
        )
    if not token or not expected_nonce or not expected_nonce.strip():
        raise HTTPException(
            status_code=400,
            detail={"code": "invalid_google_token", "message": "Missing Google token or nonce."},
        )
    try:
        claims = google_id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            audience=client_id,
        )
    except Exception:
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_google_token", "message": "Google sign-in could not be verified."},
        )
    if claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_google_token", "message": "Invalid Google token issuer."},
        )
    if claims.get("email_verified") is not True:
        raise HTTPException(
            status_code=401,
            detail={"code": "email_not_verified", "message": "Your Google email address is not verified."},
        )
    token_nonce = str(claims.get("nonce") or "")
    if not token_nonce or not secrets.compare_digest(token_nonce, expected_nonce.strip()):
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_nonce", "message": "Google sign-in session did not match. Please try again."},
        )
    return claims


def _extract_suggested_dob(claims: Dict[str, Any]) -> Optional[str]:
    raw = str(claims.get("birthdate") or "").strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", raw):
        return raw
    return None


@app.post("/v1/auth/google")
@limiter.limit("10/minute")
def google_sign_in(payload: GoogleAuthRequest, request: Request, background: BackgroundTasks):
    """Verify a Google ID token and either sign in an existing account or ask for first-time details."""
    claims = _verify_google_id_token(payload.id_token, payload.nonce)
    try:
        email = accounts.normalize_email(str(claims.get("email") or ""))
    except accounts.AccountError as err:
        raise _account_http_error(err)

    existing = accounts.get_user_by_email(email)
    # An account whose email was never confirmed may have been made by someone else, with a password they
    # know. Google has just proved who owns the address, so that person starts fresh (create_google_user).
    if existing and existing["verified"]:
        _audit_log("user_google_logged_in", existing["id"], {}, request)
        response = _auth_token_response(existing)
        background.add_task(mailer.send_notice, "new_sign_in", existing["email"])
        return response

    _require_signups_open()
    suggested_nickname = str(claims.get("given_name") or claims.get("name") or "").strip()[:60]
    suggested_dob = _extract_suggested_dob(claims)
    signup_token = create_access_token(
        {
            "purpose": "google_signup",
            "email": email,
            "google_sub": str(claims.get("sub") or ""),
        },
        expires_delta=timedelta(minutes=GOOGLE_SIGNUP_EXPIRE_MINUTES),
    )
    _audit_log("user_google_details_needed", "pending", {}, request)
    return {
        "status": "details_needed",
        "email": email,
        "suggested_nickname": suggested_nickname,
        "suggested_dob": suggested_dob,
        "signup_token": signup_token,
    }


@app.post("/v1/auth/google/complete")
@limiter.limit("10/minute")
def google_sign_in_complete(payload: GoogleCompleteRequest, request: Request):
    """Complete first-time Google sign-up after the user confirms their name, DOB, and teen consent."""
    _require_signups_open()
    try:
        claims = jwt.decode(payload.signup_token, SECRET_KEY, algorithms=[ALGORITHM], options={"require": ["exp"]})
    except PyJWTError:
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_signup_token", "message": "Your Google sign-up session expired. Please try again."},
        )
    if claims.get("purpose") != "google_signup" or not claims.get("email"):
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_signup_token", "message": "Invalid Google sign-up token."},
        )

    email = str(claims["email"])
    try:
        sync_allowed = _resolve_registration_sync(payload.date_of_birth, payload.teen_consent)
        user = accounts.create_google_user(
            email=email,
            nickname=payload.nickname,
            date_of_birth=payload.date_of_birth,
            sync_allowed=sync_allowed,
        )
    except accounts.AccountError as err:
        raise _account_http_error(err)

    age = accounts.age_on_date_of_birth(user["date_of_birth"])
    _audit_log("user_google_registered", user["id"], {"age": age, "sync_allowed": sync_allowed}, request)
    return _auth_token_response(user)


@app.get("/v1/auth/me")
@limiter.limit("120/minute")
def read_current_user(request: Request, user: dict = Depends(get_current_user)):
    """Return the signed-in user's public account profile."""
    record = accounts.get_user(str(user.get("sub", "")))
    if not record:
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_token", "message": "Account not found."},
            headers={"WWW-Authenticate": "Bearer"},
        )
    return {"user": record}


class RefreshTokenRequest(BaseModel):
    refresh_token: str
    device_name: Optional[str] = None


class LogoutRequest(BaseModel):
    refresh_token: Optional[str] = None
    push_token: Optional[str] = None  # this phone stops getting alerts


class BackupEmailRequest(BaseModel):
    backup_email: str
    password: Optional[str] = None
    confirm_code: Optional[str] = None  # accounts made with Google have no password


class VerifyBackupEmailRequest(BaseModel):
    code: str


class BackupRecoveryRequest(BaseModel):
    account_email: str


class BackupRecoveryCompleteRequest(BaseModel):
    account_email: str
    code: str
    new_password: str
    switch_to_backup_email: bool = False


class AccountRecoveryRequest(BaseModel):
    old_email: str
    new_email: str
    nickname: str
    details: str


@app.post("/v1/auth/refresh")
@limiter.limit("30/minute")
def refresh_auth_token(payload: RefreshTokenRequest, request: Request):
    """Renew an expired 1-day access token seamlessly using a valid 60-day refresh token."""
    try:
        user, new_rt = accounts.rotate_refresh_token(payload.refresh_token, device_name=payload.device_name)
    except accounts.AccountError:
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_refresh_token", "message": "Your session ended. Please sign in again."},
            headers={"WWW-Authenticate": "Bearer"},
        )
    return _auth_token_response(user, device_name=payload.device_name or "This device", refresh_token=new_rt)


@app.post("/v1/auth/logout")
@limiter.limit("30/minute")
def logout_current_device(payload: LogoutRequest, request: Request):
    if payload.refresh_token:
        accounts.revoke_refresh_token(payload.refresh_token)
    if payload.push_token:
        announcements.forget_phone(payload.push_token)
    return {"status": "signed_out"}


@app.post("/v1/auth/logout-all")
@limiter.limit("10/minute")
def logout_all_devices(request: Request, user: dict = Depends(get_current_user)):
    """Sign out on all devices by rotating token_version and revoking every refresh token."""
    uid = str(user.get("sub", ""))
    try:
        updated = accounts.revoke_all_sessions(uid)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    announcements.forget_person(uid)
    _audit_log("user_logout_all", uid, {}, request)
    return {"status": "signed_out_all", "user": updated}


class OwnerProof(BaseModel):
    password: Optional[str] = Field(None, max_length=1024)
    confirm_code: Optional[str] = Field(None, max_length=20)  # accounts made with Google have no password


class ChangePasswordRequest(OwnerProof):
    new_password: str = Field(max_length=1024)
    device_name: str = Field("This device", max_length=100)


@app.post("/v1/auth/change-password")
@limiter.limit("5/minute")
def change_password(payload: ChangePasswordRequest, request: Request, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    """Signs out every other phone and gives this one a new sign-in."""
    uid = str(user.get("sub", ""))
    try:
        updated = accounts.change_password(uid, payload.new_password, payload.password, payload.confirm_code)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("password_changed", uid, {}, request)
    background.add_task(mailer.send_notice, "password_changed", updated["email"])
    return _auth_token_response(updated, device_name=payload.device_name)


@app.post("/v1/privacy/download")
@limiter.limit("5/minute")
def ask_for_my_data(payload: OwnerProof, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        accounts.prove_owner(uid, payload.password, payload.confirm_code)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("data_download_asked", uid, {}, request)
    return {"path": f"/v1/privacy/file/{privacy.make_link(uid)}", "minutes": privacy.LINK_SECONDS // 60}


@app.get("/v1/privacy/file/{token}")
@limiter.limit("10/minute")
def my_data_file(token: str, request: Request, background: BackgroundTasks):
    """Opened by the phone's browser, which can't send a sign-in: the link itself is the key. It's long,
    random, kept only scrambled, and ends after 15 minutes or 3 uses."""
    try:
        uid = privacy.open_link(token)
        made = privacy.build_file(uid)
    except privacy.PrivacyError as err:
        raise _privacy_http_error(err)
    _audit_log("data_downloaded", uid, {}, request)
    background.add_task(made.unlink, missing_ok=True)
    return FileResponse(
        made, media_type="application/zip", filename=f"Grove data {datetime.now(timezone.utc).date().isoformat()}.zip", background=background,
        headers={"Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer"},
    )


def _appeal_http_error(err: appeals.AppealError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


async def get_appealing(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    """The key a closed account gets at sign-in. It opens the appeal and nothing else."""
    claims = _read_token(credentials.credentials) if credentials else None
    if not claims or claims.get("purpose") != "appeal" or accounts.token_version(str(claims.get("sub"))) != claims.get("tv"):
        raise HTTPException(status_code=401, detail={"code": "appeal_ended", "message": "Please sign in again to send your appeal."})
    return str(claims["sub"])


class AppealRequest(BaseModel):
    text: str = Field(max_length=2000)
    selfie: Optional[str] = Field(None, max_length=12_000_000)


@app.post("/v1/appeal")
@limiter.limit("10/hour")
def send_appeal(payload: AppealRequest, request: Request, uid: str = Depends(get_appealing)):
    try:
        done = appeals.send(uid, payload.text, payload.selfie)
    except appeals.AppealError as err:
        raise _appeal_http_error(err)
    _audit_log("account_appeal_sent", uid, {}, request)
    return done


class DeleteAccountRequest(OwnerProof):
    at_once: bool = False


@app.post("/v1/privacy/delete")
@limiter.limit("5/minute")
def delete_my_account(payload: DeleteAccountRequest, request: Request, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        accounts.prove_owner(uid, payload.password, payload.confirm_code)
        result = privacy.ask_to_delete(uid, payload.at_once)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    except privacy.PrivacyError as err:
        raise _privacy_http_error(err)
    _audit_log("account_deletion_asked", uid, {"at_once": payload.at_once}, request)
    email = result.pop("email")
    if result["status"] == "waiting":
        background.add_task(mailer.send_notice, "deletion_asked", email)
    return result


@app.get("/v1/auth/devices")
@limiter.limit("60/minute")
def list_user_devices(request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    return {"devices": accounts.list_active_devices(uid)}


@app.post("/v1/auth/backup-email")
@limiter.limit("5/minute")
def set_backup_email(payload: BackupEmailRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        dev_code, email_sent = accounts.request_backup_email(
            uid, payload.backup_email, password=payload.password, confirm_code=payload.confirm_code
        )
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("backup_email_requested", uid, {}, request)
    resp: Dict[str, Any] = {"status": "code_sent", "email_sent": email_sent}
    if dev_code is not None:
        resp["dev_code"] = dev_code
    return resp


@app.post("/v1/auth/backup-email/confirm-code")
@limiter.limit("5/minute")
def send_backup_confirm_code(request: Request, user: dict = Depends(get_current_user)):
    """Google accounts only: a code to the main email, needed before adding a backup email."""
    uid = str(user.get("sub", ""))
    try:
        dev_code, email_sent = accounts.request_backup_confirm_code(uid)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("backup_email_confirm_requested", uid, {}, request)
    resp: Dict[str, Any] = {"status": "code_sent", "email_sent": email_sent}
    if dev_code is not None:
        resp["dev_code"] = dev_code
    return resp


@app.post("/v1/auth/backup-email/verify")
@limiter.limit("10/minute")
def confirm_backup_email(payload: VerifyBackupEmailRequest, request: Request, background: BackgroundTasks, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        updated = accounts.verify_backup_email(uid, payload.code)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("backup_email_verified", uid, {}, request)
    background.add_task(mailer.tell_person, "backup_added", uid)
    return {"status": "verified", "user": updated}


@app.post("/v1/auth/backup-recovery/request")
@limiter.limit("5/minute")
def request_backup_email_recovery(payload: BackupRecoveryRequest, request: Request, background: BackgroundTasks):
    """Email a 6-digit recovery code to the verified backup email if one exists.

    Like "Forgot password?", the answer is the same for every email and the code is sent after
    answering, so neither the words nor the timing show whether an account exists."""
    try:
        code, backup = accounts.request_backup_recovery(payload.account_email)
    except accounts.AccountError as err:
        raise _account_http_error(err)
    resp: Dict[str, Any] = {
        "status": "code_sent_if_backup",
        "message": "If a verified backup email is set on that account, we sent a 6-digit code there.",
    }
    if code is not None and backup is not None:
        background.add_task(accounts.deliver_code, backup, code, "reset_password")
        if accounts.dev_codes_enabled():
            resp["dev_code"] = code  # laptop testing only, never in production
    return resp


@app.post("/v1/auth/backup-recovery/complete")
@limiter.limit("10/minute")
def complete_backup_email_recovery(payload: BackupRecoveryCompleteRequest, request: Request, background: BackgroundTasks):
    try:
        updated = accounts.complete_backup_recovery(
            payload.account_email,
            payload.code,
            payload.new_password,
            switch_to_backup_email=payload.switch_to_backup_email,
        )
    except accounts.AccountError as err:
        raise _account_http_error(err)
    _audit_log("account_recovered_via_backup", updated["id"], {}, request)
    response = _auth_token_response(updated)
    background.add_task(mailer.send_notice, "password_changed", updated["email"])
    return response


@app.post("/v1/auth/recovery-request")
@limiter.limit("5/minute")
def submit_account_recovery_request(payload: AccountRecoveryRequest, request: Request, background: BackgroundTasks):
    """Manual recovery request when a user lost access to their email and has no backup email."""
    try:
        created = accounts.create_recovery_request(
            old_email=payload.old_email,
            new_email=payload.new_email,
            nickname=payload.nickname,
            details=payload.details,
        )
    except accounts.AccountError as err:
        raise _account_http_error(err)
    background.add_task(accounts.send_recovery_notice, created["old_email"], created["new_email"])
    background.add_task(mailer.send_notice, "recovery_received", created["new_email"])
    _audit_log("account_recovery_requested", "unknown", {"request_id": created["id"]}, request)
    return {
        "status": "received",
        "request_id": created["id"],
        "message": "We received your request. A person on our team checks it, usually within 2 working days.",
    }


MAX_USER_STATE_BYTES = 2_000_000
MAX_USER_STATE_KEYS = 100


class UserStatePayload(BaseModel):
    items: Dict[str, Any]


@app.get("/v1/user/state")
@limiter.limit("60/minute")
def read_user_state(request: Request, user: dict = Depends(get_current_user)):
    """Return everything this account has saved on the server so a new device,
    or a reinstall, can restore it."""
    items = accounts.get_user_state(str(user.get("sub", "")))
    return {"status": "ok", "items": items}


@app.put("/v1/user/state")
@limiter.limit("120/minute")
def write_user_state(
    payload: UserStatePayload,
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Upsert the app keys the account has changed. Only key names are audited,
    never the values, because answers and settings are private."""
    record = accounts.get_user(str(user.get("sub", "")))
    if record and not record.get("sync_allowed", True):
        raise HTTPException(
            status_code=403,
            detail={
                "code": "sync_not_allowed",
                "message": "Parent or guardian consent is required before syncing data for ages 13–17.",
            },
        )
    if not payload.items:
        return {"status": "ok", "saved": 0}
    if len(payload.items) > MAX_USER_STATE_KEYS:
        raise HTTPException(
            status_code=400,
            detail={"code": "state_too_many_keys", "message": "Too many keys in one save."},
        )
    encoded = json.dumps(payload.items, ensure_ascii=False).encode("utf-8")
    if len(encoded) > MAX_USER_STATE_BYTES:
        raise HTTPException(
            status_code=413,
            detail={"code": "state_too_large", "message": "That is too much data to save at once."},
        )
    try:
        saved = accounts.put_user_state(str(user.get("sub", "")), payload.items)
    except accounts.AccountError as err:
        full = err.code == "state_full"
        raise HTTPException(
            status_code=413 if full else 400,
            detail={"code": err.code, "message": "Your account has no more room." if full else "That can't be saved."},
        )
    leaderboard.state_saved(str(user.get("sub", "")), payload.items)
    _audit_log("user_state_saved", str(user.get("sub", "")), {"keys": sorted(payload.items)}, request)
    return {"status": "ok", "saved": saved}


# ------------------------------------------------------------ leaderboard (item 6; adults only)

class LeaderboardJoinRequest(BaseModel):
    nickname: str
    country: Optional[str] = None


class NicknameReportRequest(BaseModel):
    member_id: str
    kind: str = "nickname"  # or picture, bio


# Draft wording (18 Dec 2026), waiting for the owner's OK.
_LEADERBOARD_ERRORS = {
    "adults_only": (403, "The leaderboard is for ages 18 and over for now."),
    "not_a_member": (403, "Join the leaderboard first."),
    "invalid_nickname": (400, "Use 2 to 20 letters or numbers for your nickname."),
    "nickname_not_allowed": (400, "Please choose a different nickname."),
    "invalid_country": (400, "Please choose a country from the list."),
    "no_country": (400, "Choose a country to see its board."),
    "unknown_board": (404, "There's no board like that."),
    "rankings_off": (403, "This board is off for now. Your group is still here."),
    "unknown_member": (404, "That person isn't on the leaderboard any more."),
    "too_many_reports": (429, "You've sent a lot of reports today. Please try again tomorrow."),
}


def _leaderboard_http_error(err: leaderboard.LeaderboardError) -> HTTPException:
    status_code, message = _LEADERBOARD_ERRORS[err.code]
    return HTTPException(status_code=status_code, detail={"code": err.code, "message": message})


@app.get("/v1/leaderboard/membership")
@limiter.limit("60/minute")
def read_leaderboard_membership(request: Request, user: dict = Depends(get_current_user)):
    try:
        return leaderboard.membership(str(user.get("sub", "")))
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)


@app.post("/v1/leaderboard/membership")
@limiter.limit("10/minute")
def join_leaderboard(payload: LeaderboardJoinRequest, request: Request, user: dict = Depends(get_current_user)):
    """Join, or change the nickname or country of someone already in."""
    uid = str(user.get("sub", ""))
    try:
        result = leaderboard.join(uid, payload.nickname, payload.country)
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)
    _audit_log("leaderboard_joined_or_changed", uid, {"consent_version": leaderboard.CONSENT_VERSION}, request)
    return result


@app.delete("/v1/leaderboard/membership")
@limiter.limit("10/minute")
def leave_leaderboard(request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    leaderboard.leave(uid)
    _audit_log("leaderboard_left", uid, {}, request)
    return {"status": "left"}


@app.post("/v1/leaderboard/reports")
@limiter.limit("10/minute")
def report_leaderboard_nickname(payload: NicknameReportRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        leaderboard.report(uid, payload.member_id, payload.kind)
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)
    _audit_log("member_reported", uid, {"kind": payload.kind}, request)
    return {"status": "received"}


@app.get("/v1/leaderboard/people/{member_id}")
@limiter.limit("60/minute")
def read_member_profile(member_id: str, request: Request, user: dict = Depends(get_current_user)):
    """Another member's profile: only what they chose to show."""
    try:
        return leaderboard.person(str(user.get("sub", "")), member_id)
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)


@app.get("/v1/leaderboard/people/{member_id}/photo")
@limiter.limit("60/minute")
def read_member_photo(member_id: str, request: Request, user: dict = Depends(get_current_user)):
    try:
        picture = profiles.photo(leaderboard.person_with_photo(str(user.get("sub", "")), member_id))
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    return Response(content=picture, media_type="image/jpeg", headers={"Cache-Control": "private, no-store"})


class ShowProfileRequest(BaseModel):
    shown: bool


@app.put("/v1/profile/shown")
@limiter.limit("20/minute")
def show_profile(payload: ShowProfileRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        profiles.show_to_members(uid, payload.shown)
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    _audit_log("profile_shown_changed", uid, {"shown": payload.shown}, request)
    return {"shown": payload.shown}


@app.get("/v1/leaderboard/{which}")
@limiter.limit("60/minute")
def read_leaderboard(which: str, request: Request, period: str = "week", user: dict = Depends(get_current_user)):
    """One board: group, country or everyone; this week or this month."""
    try:
        return leaderboard.board(str(user.get("sub", "")), which, period)
    except leaderboard.LeaderboardError as err:
        raise _leaderboard_http_error(err)


# ============================================================
# Announcements (Item 8): cards in the app and alerts on the phone
# ============================================================

def _announcement_http_error(err: announcements.AnnouncementError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


@app.get("/v1/announcements")
@limiter.limit("60/minute")
def read_announcements(request: Request, user: dict = Depends(get_current_user)):
    return announcements.for_person(str(user.get("sub", "")))


class SeenRequest(BaseModel):
    closed: bool = False


@app.post("/v1/announcements/{announcement_id}/seen")
@limiter.limit("60/minute")
def seen_announcement(announcement_id: str, payload: SeenRequest, request: Request, user: dict = Depends(get_current_user)):
    announcements.mark_seen(str(user.get("sub", "")), announcement_id, payload.closed)
    return {"status": "ok"}


class PhoneRequest(BaseModel):
    token: str = Field(max_length=100)


@app.put("/v1/push/phone")
@limiter.limit("20/minute")
def save_phone(payload: PhoneRequest, request: Request, user: dict = Depends(get_current_user)):
    """This phone said yes to "News from Grove"."""
    try:
        announcements.save_phone(str(user.get("sub", "")), payload.token)
    except announcements.AnnouncementError as err:
        raise _announcement_http_error(err)
    return {"status": "on"}


@app.post("/v1/push/phone/remove")
@limiter.limit("20/minute")
def remove_phone(payload: PhoneRequest, request: Request, user: dict = Depends(get_current_user)):
    announcements.forget_phone(payload.token)
    return {"status": "off"}


# ============================================================
# Community (Item 8): adults only. community.py checks everything; these only pass it on.
# ============================================================

def _community(work, *args, **kwargs):
    try:
        return work(*args, **kwargs)
    except community.CommunityError as err:
        raise HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


def _uid(user: dict) -> str:
    return str(user.get("sub", ""))


class CommunityJoinRequest(BaseModel):
    nickname: str
    rules_version: str


class CommunityChangeRequest(BaseModel):
    nickname: Optional[str] = None
    dot_on: Optional[bool] = None


class CommunityPostRequest(BaseModel):
    text: str = ""
    card: Optional[str] = None  # workout, week, or none
    comments_on: bool = True


class CommunityTextRequest(BaseModel):
    text: str = ""


class CommunityReactionRequest(BaseModel):
    kind: Optional[str] = None  # none takes it back


class CommunityReportRequest(BaseModel):
    kind: str
    id: str
    reason: str
    note: str = ""
    block: bool = False


class CommunityBlockRequest(BaseModel):
    member_id: str


@app.get("/v1/community/membership")
@limiter.limit("60/minute")
def community_membership(request: Request, user: dict = Depends(get_current_user)):
    return _community(community.membership, _uid(user))


@app.post("/v1/community/membership")
@limiter.limit("10/minute")
def community_join(payload: CommunityJoinRequest, request: Request, user: dict = Depends(get_current_user)):
    result = _community(community.join, _uid(user), payload.nickname, payload.rules_version)
    _audit_log("community_joined", _uid(user), {"rules_version": payload.rules_version}, request)
    return result


@app.put("/v1/community/membership")
@limiter.limit("20/minute")
def community_change(payload: CommunityChangeRequest, request: Request, user: dict = Depends(get_current_user)):
    return _community(community.change, _uid(user), payload.nickname, payload.dot_on)


@app.delete("/v1/community/membership")
@limiter.limit("10/minute")
def community_leave(request: Request, user: dict = Depends(get_current_user)):
    community.leave(_uid(user))
    _audit_log("community_left", _uid(user), {}, request)
    return {"status": "left"}


@app.post("/v1/community/seen")
@limiter.limit("60/minute")
def community_seen(request: Request, user: dict = Depends(get_current_user)):
    community.seen(_uid(user))
    return {"status": "ok"}


@app.get("/v1/community/feed")
@limiter.limit("60/minute")
def community_feed(request: Request, tab: str = "everyone", cursor: str = "", user: dict = Depends(get_current_user)):
    return _community(community.feed, _uid(user), tab, cursor)


@app.get("/v1/community/cards")
@limiter.limit("60/minute")
def community_cards(request: Request, user: dict = Depends(get_current_user)):
    return {"cards": _community(community.cards, _uid(user), PLANS_BY_ID)}


@app.post("/v1/community/posts", status_code=201)
@limiter.limit("10/minute")
def community_post(payload: CommunityPostRequest, request: Request, user: dict = Depends(get_current_user)):
    return {"id": _community(community.post, _uid(user), PLANS_BY_ID, payload.text, payload.card, payload.comments_on)}


@app.get("/v1/community/posts/{post_id}")
@limiter.limit("60/minute")
def community_read(post_id: str, request: Request, user: dict = Depends(get_current_user)):
    return _community(community.read, _uid(user), post_id)


@app.delete("/v1/community/posts/{post_id}")
@limiter.limit("30/minute")
def community_delete_post(post_id: str, request: Request, user: dict = Depends(get_current_user)):
    _community(community.delete, _uid(user), "post", post_id)
    return {"status": "deleted"}


@app.post("/v1/community/posts/{post_id}/comments", status_code=201)
@limiter.limit("15/minute")
def community_comment(post_id: str, payload: CommunityTextRequest, request: Request, user: dict = Depends(get_current_user)):
    return {"id": _community(community.comment, _uid(user), post_id, payload.text)}


@app.delete("/v1/community/comments/{comment_id}")
@limiter.limit("30/minute")
def community_delete_comment(comment_id: str, request: Request, user: dict = Depends(get_current_user)):
    _community(community.delete, _uid(user), "comment", comment_id)
    return {"status": "deleted"}


@app.put("/v1/community/posts/{post_id}/reaction")
@limiter.limit("60/minute")
def community_react(post_id: str, payload: CommunityReactionRequest, request: Request, user: dict = Depends(get_current_user)):
    _community(community.react, _uid(user), post_id, payload.kind)
    return {"status": "ok"}


@app.post("/v1/community/reports")
@limiter.limit("10/minute")
def community_report(payload: CommunityReportRequest, request: Request, user: dict = Depends(get_current_user)):
    _community(community.report, _uid(user), payload.kind, payload.id, payload.reason, payload.note, payload.block)
    return {"status": "received"}


@app.get("/v1/community/blocks")
@limiter.limit("30/minute")
def community_blocks(request: Request, user: dict = Depends(get_current_user)):
    return {"people": _community(community.blocked, _uid(user))}


@app.post("/v1/community/blocks")
@limiter.limit("20/minute")
def community_block(payload: CommunityBlockRequest, request: Request, user: dict = Depends(get_current_user)):
    _community(community.block, _uid(user), payload.member_id)
    return {"status": "blocked"}


@app.delete("/v1/community/blocks/{member_id}")
@limiter.limit("20/minute")
def community_unblock(member_id: str, request: Request, user: dict = Depends(get_current_user)):
    community.unblock(_uid(user), member_id)
    return {"status": "unblocked"}


@app.get("/v1/community/notices")
@limiter.limit("30/minute")
def community_notices(request: Request, user: dict = Depends(get_current_user)):
    return {"notices": _community(community.notices, _uid(user))}


@app.post("/v1/community/notices/{action_id}/close")
@limiter.limit("30/minute")
def community_close_notice(action_id: str, request: Request, user: dict = Depends(get_current_user)):
    community.close_notice(_uid(user), action_id)
    return {"status": "ok"}


@app.post("/v1/community/notices/{action_id}/appeal")
@limiter.limit("10/minute")
def community_appeal(action_id: str, payload: CommunityTextRequest, request: Request, user: dict = Depends(get_current_user)):
    _community(community.appeal, _uid(user), action_id, payload.text)
    return {"status": "received"}


# ============================================================
# Me > Your profile
# ============================================================

def _profile_http_error(err: profiles.ProfileError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


@app.get("/v1/profile")
@limiter.limit("60/minute")
def read_profile(request: Request, user: dict = Depends(get_current_user)):
    try:
        return profiles.read(str(user.get("sub", "")))
    except profiles.ProfileError as err:
        raise _profile_http_error(err)


class ProfileRequest(BaseModel):
    nickname: str
    country: Optional[str] = None
    state: Optional[str] = None
    bio: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    shown: bool = False


@app.put("/v1/profile")
@limiter.limit("20/minute")
def save_profile(payload: ProfileRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        saved = profiles.save(uid, **payload.model_dump())
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    _audit_log("profile_saved", uid, {}, request)  # never what it says
    return saved


class ProfilePhotoRequest(BaseModel):
    image: str


@app.put("/v1/profile/photo")
@limiter.limit("10/minute")
def save_profile_photo(payload: ProfilePhotoRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        saved = profiles.save_photo(uid, payload.image)
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    _audit_log("profile_photo_saved", uid, {}, request)
    return saved


@app.get("/v1/profile/photo")
@limiter.limit("60/minute")
def read_profile_photo(request: Request, user: dict = Depends(get_current_user)):
    """The person's own picture. Nobody else can ask for it."""
    try:
        picture = profiles.photo(str(user.get("sub", "")))
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    return Response(content=picture, media_type="image/jpeg", headers={"Cache-Control": "private, no-store"})


@app.delete("/v1/profile/photo")
@limiter.limit("10/minute")
def delete_profile_photo(request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        saved = profiles.delete_photo(uid)
    except profiles.ProfileError as err:
        raise _profile_http_error(err)
    _audit_log("profile_photo_deleted", uid, {}, request)
    return saved


# ============================================================
# "Something hurts" counts, and feedback (Item 8)
# ============================================================

def _safety_http_error(err: safety.SafetyError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


class HurtRequest(BaseModel):
    exercise_id: str = Field(max_length=80)
    area: str = Field(max_length=40)
    strong: bool = False
    at: int  # seconds since 1970


@app.post("/v1/safety/hurt")
@limiter.limit("30/minute")
def report_hurt(payload: HurtRequest, request: Request, user: dict = Depends(get_current_user)):
    """Counted without the person: no name, no account, nothing in the logs about who."""
    uid = str(user.get("sub", ""))
    account = accounts.get_user(uid)
    if not account or not account["sync_allowed"]:
        return {"status": "not_counted"}
    try:
        safety.report_hurt(uid, payload.exercise_id, payload.area, payload.strong, payload.at, SECRET_KEY)
    except safety.SafetyError as err:
        raise _safety_http_error(err)
    return {"status": "counted"}


class FeedbackRequest(BaseModel):
    kind: str
    text: str
    rating: Optional[int] = None
    reply_ok: bool = False
    app_version: str = ""
    platform: str = ""


@app.post("/v1/feedback", status_code=201)
@limiter.limit("10/hour")
def send_feedback(payload: FeedbackRequest, request: Request, user: dict = Depends(get_current_user)):
    uid = str(user.get("sub", ""))
    try:
        safety.send_feedback(uid, **payload.model_dump())
    except safety.SafetyError as err:
        raise _safety_http_error(err)
    _audit_log("feedback_sent", uid, {"kind": payload.kind}, request)
    return {"status": "received"}


class PhotoAlbumUploadRequest(BaseModel):
    date: str
    photos: Dict[str, str]  # {"front": "<base64>", "left": "<base64>", "right": "<base64>"}


def _require_adult_account(user: dict) -> Dict[str, Any]:
    record = accounts.get_user(str(user.get("sub", "")))
    if not record:
        raise HTTPException(
            status_code=401,
            detail={"code": "invalid_token", "message": "Account not found."},
            headers={"WWW-Authenticate": "Bearer"},
        )
    if accounts.age_on_date_of_birth(record["date_of_birth"]) < 18:
        raise HTTPException(
            status_code=403,
            detail={
                "code": "adults_only",
                "message": "Progress photos are only available for adults aged 18 and over.",
            },
        )
    return record


def _photo_http_error(err: photos_store.PhotoError) -> HTTPException:
    if err.code == "not_found":
        return HTTPException(status_code=404, detail={"code": err.code, "message": err.message})
    if err.code == "image_too_large":
        return HTTPException(status_code=413, detail={"code": err.code, "message": err.message})
    return HTTPException(status_code=400, detail={"code": err.code, "message": err.message})


@app.get("/v1/photos")
@limiter.limit("30/minute")
def list_user_photos(request: Request, user: dict = Depends(get_current_user)):
    """List metadata for the signed-in adult user's own progress photos."""
    account = _require_adult_account(user)
    items = photos_store.list_photos(account["id"])
    return {"photos": items}


@app.post("/v1/photos/album", status_code=201)
@limiter.limit("15/minute")
def upload_user_photo_album(
    payload: PhotoAlbumUploadRequest,
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Save a complete three-photo album (front, left, right) privately to the owner's account."""
    account = _require_adult_account(user)
    try:
        saved = photos_store.save_album(
            user_id=account["id"],
            photo_date=payload.date,
            photos_b64=payload.photos,
        )
    except photos_store.PhotoError as err:
        raise _photo_http_error(err)
    _audit_log("progress_album_saved", account["id"], {"count": len(saved)}, request)
    return {"status": "saved", "photos": saved}


@app.get("/v1/photos/{photo_id}/file")
@limiter.limit("60/minute")
def download_user_photo_file(
    photo_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Stream one private progress photo to its verified owner only."""
    account = _require_adult_account(user)
    try:
        raw_bytes, mime_type = photos_store.get_photo_file(account["id"], photo_id)
    except photos_store.PhotoError as err:
        raise _photo_http_error(err)
    return Response(
        content=raw_bytes,
        media_type=mime_type,
        headers={"Cache-Control": "private, no-store"},
    )


@app.delete("/v1/photos/{photo_id}")
@limiter.limit("30/minute")
def delete_user_photo(
    photo_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Delete one progress photo owned by the signed-in user."""
    account = _require_adult_account(user)
    try:
        deleted = photos_store.delete_photo(account["id"], photo_id)
    except photos_store.PhotoError as err:
        raise _photo_http_error(err)
    if not deleted:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "Photo not found."})
    _audit_log("progress_photo_deleted", account["id"], {"photo_id": photo_id}, request)
    return {"status": "deleted", "id": photo_id}


@app.delete("/v1/photos")
@limiter.limit("10/minute")
def delete_all_user_photos(
    request: Request,
    user: dict = Depends(get_current_user),
):
    """Delete every progress photo owned by the signed-in user."""
    account = _require_adult_account(user)
    count = photos_store.delete_all_photos(account["id"])
    _audit_log("progress_photos_cleared", account["id"], {"deleted_count": count}, request)
    return {"status": "deleted", "deleted_count": count}


@app.post("/v1/checkin/evaluate")
@limiter.limit("30/minute")
def evaluate_checkin(payload: CheckInEvaluateRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Today's check-in, with the tested daily_adjustments module, on today's session items.

    The app calls this first and uses its offline copy (apps/web/utils/dailyAdjustments.ts)
    only when the server can't be reached (owner decision, 28 Nov 2026)."""
    result = da.evaluate(
        payload.checkin,
        payload.plan_items,
        _live_lib_by_id(),
        returning_areas=payload.returning_areas or [],
        goal_areas=payload.goal_areas or [],
        require_approved=True,
    )
    _audit_log(
        "checkin_evaluated",
        user.get("sub", "unknown"),
        # No health answers (body, energy, pain areas) in logs (21 Nov 2026).
        {"status": result.get("status"), "actions_count": len(result.get("actions", []))},
        request,
    )
    return _to_json_safe(result)


@app.post("/v1/checkin/sync")
@limiter.limit("20/minute")
def sync_checkin(payload: CheckInRequest, request: Request, user: dict = Depends(get_current_user)):
    """Syncs a completed check-in to the server under the signed-in user."""
    if payload.plan_id not in PLANS_BY_ID:
        raise HTTPException(status_code=404, detail="Plan not found")

    user_id = user.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    checkin_date = payload.local_date or (payload.checkin.get("date") if isinstance(payload.checkin.get("date"), str) else None)
    dedupe_id = (
        payload.client_event_id.strip()
        if isinstance(payload.client_event_id, str) and payload.client_event_id.strip()
        else (f"checkin:{user_id}:{payload.plan_id}:{checkin_date}" if checkin_date else None)
    )
    event_id, inserted = accounts.record_event(
        user_id,
        "checkin",
        {
            "plan_id": payload.plan_id,
            "checkin": payload.checkin,
        },
        event_id=dedupe_id,
        local_date=checkin_date,
    )

    _audit_log(
        "checkin_synced",
        user_id,
        {
            "plan_id": payload.plan_id,
            "checkin_date": checkin_date,
            "duplicate": not inserted,
            # No health answers (body, energy, pain areas) in logs (21 Nov 2026).
        },
        request,
    )

    return {
        "status": "synced",
        "event_id": event_id,
        "duplicate": not inserted,
        "message": "Check-in recorded successfully",
        "synced_at": datetime.now(timezone.utc).isoformat(),
    }


# ============================================================
# Weekly progression and today's options (owner decisions, 21 Nov 2026; trainer review reported complete)
# ============================================================

def _progression_or_400(state: Dict[str, Any]) -> Dict[str, Any]:
    s = wp._normalise(state)
    try:
        wp._validate_state(s)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"state: {exc}")
    return s


def _client_id_from(raw: Any, request: Request) -> str | None:
    if raw is None:
        return None
    try:
        return anon_store.normalize_client_id(raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=f"client_id: {exc}")


def _client_id(payload: Any, request: Request) -> str | None:
    return _client_id_from(getattr(payload, "client_id", None) or request.headers.get("x-client-id"), request)


def _signed_in_user_id(user: dict) -> str | None:
    sub = user.get("sub") if isinstance(user, dict) else None
    if not sub or sub == "anonymous":
        return None
    return str(sub)


def _resolve_progression_state(payload: Any, client_id: str | None, user_id: str | None = None) -> Dict[str, Any]:
    state = payload.state
    if state is None and (user_id or client_id):
        state = accounts.get_progression_record(user_id=user_id, client_id=client_id)
    if state is None:
        raise HTTPException(status_code=400, detail="state is required when client_id has no saved progression")
    return _progression_or_400(state)


@app.get("/v1/progression/state")
@limiter.limit("30/minute")
def progression_state_get(client_id: str | None = None, request: Request = None, user: dict = Depends(get_optional_user)):
    key = _client_id_from(client_id, request) if client_id is not None else None
    user_id = _signed_in_user_id(user)
    if not key and not user_id:
        raise HTTPException(status_code=400, detail="client_id is required when signed out")
    state = accounts.get_progression_record(user_id=user_id, client_id=key)
    return {"status": "ok" if state is not None else "none", "state": state}


@app.post("/v1/progression/start")
@limiter.limit("10/minute")
def progression_start(payload: ProgressionStartRequest, request: Request, user: dict = Depends(get_optional_user)):
    """The first progression record for a new plan: its level, step 1, the level's minimum sets."""
    result = _pick(_answers(payload.answers), _user_today(payload.local_date))
    if result.get("status") != "plan":
        return _to_json_safe({k: v for k, v in result.items() if k in ("status", "message", "missing", "invalid",
                                                                          "fit_minutes", "fit_days")})
    state = wp.initial_state(result["level"])
    client_id = _client_id(payload, request)
    user_id = _signed_in_user_id(user)
    if user_id or client_id:
        accounts.put_progression_record(state, user_id=user_id, client_id=client_id)
    return {"status": "ok", "state": state, "level": result["level"]}


@app.post("/v1/progression/close-week")
@limiter.limit("10/minute")
def progression_close_week(payload: CloseWeekRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Closes a week: the weekly rating moves the person up or down (more sets, the next level, or
    harder versions, within what fits their minutes and what their safety limits allow), then any
    upper, lower or core ratings adjust those regions on their own."""
    answers = _answers(payload.answers)
    today = _user_today(payload.local_date)
    client_id = _client_id(payload, request)
    user_id = _signed_in_user_id(user)
    state = _resolve_progression_state(payload, client_id, user_id)
    check = _pick(answers, today, progression=state)
    if check.get("status") != "plan":
        return _to_json_safe({k: v for k, v in check.items() if k in ("status", "message", "missing", "invalid")})
    # The level this week actually ran at (never above the answers' safety limits).
    state = dict(state, level=check["progression"]["level"], sets=check["progression"]["sets"])
    cap_level, _ = pp.starting_level(dict(answers, start_intensity="challenging"), check["age"])
    level = state["level"]
    live_lib = _live_lib_by_id()
    max_sets = pp.max_sets_that_fit(answers, TEMPLATES_DATA, PLANS_BY_ID, live_lib, TIMING_DATA, level,
                                    release_mode=not SHOW_DRAFTS, today=today)
    nxt = pp.ORDER[pp.ORDER.index(level) + 1] if pp.ORDER.index(level) < pp.ORDER.index(cap_level) else None
    next_max = (pp.max_sets_that_fit(answers, TEMPLATES_DATA, PLANS_BY_ID, live_lib, TIMING_DATA, nxt,
                                     release_mode=not SHOW_DRAFTS, today=today) if nxt else None)
    out = wp.close_week(state, payload.rating, max_sets=max_sets, next_level_max_sets=next_max, max_level=cap_level)
    if out["status"] != "ok":
        raise HTTPException(status_code=400, detail=out["error"])
    region_changes = {}
    for region, rating in payload.region_ratings.items():
        r = wp.region_feedback(out["state"], region, rating)
        if r["status"] != "ok":
            raise HTTPException(status_code=400, detail=r["error"])
        out["state"], region_changes[region] = r["state"], r["change"]
    out["region_changes"] = region_changes
    out["limits"] = {"max_sets": max_sets, "next_level_max_sets": next_max, "max_level": cap_level}
    out["next_week"] = {"progression": out["state"], "easier_week": out["next_week_type"] == "easier"}
    if user_id or client_id:
        accounts.put_progression_record(out["state"], user_id=user_id, client_id=client_id)
    _audit_log("progression_week_closed", user.get("sub", "unknown"),
               {"change": out["change"], "change_kind": out["change_kind"], "level": out["state"]["level"]}, request)
    return _to_json_safe(out)


@app.post("/v1/progression/move-feedback")
@limiter.limit("30/minute")
def progression_move_feedback(payload: MoveFeedbackRequest, request: Request, user: dict = Depends(get_optional_user)):
    """One move rated after a workout: that move alone gets a set more or fewer (or reps) from next time."""
    answers = _answers(payload.answers)
    client_id = _client_id(payload, request)
    user_id = _signed_in_user_id(user)
    state = _resolve_progression_state(payload, client_id, user_id)
    week = _pick(answers, _user_today(payload.local_date), progression=state)
    if week.get("status") != "plan":
        return _to_json_safe({k: v for k, v in week.items() if k in ("status", "message", "missing", "invalid")})
    dose = next((i["dose"] for d in week["q"]["days"] for i in d["items"] if i["id"] == payload.exercise_id), None)
    if dose is None:
        raise HTTPException(status_code=400, detail=f"{payload.exercise_id} isn't in this week's plan")
    out = wp.move_feedback(state, payload.exercise_id, payload.rating, dose)
    if out["status"] != "ok":
        raise HTTPException(status_code=400, detail=out["error"])
    if user_id or client_id:
        accounts.put_progression_record(out["state"], user_id=user_id, client_id=client_id)
    return _to_json_safe(out)


@app.post("/v1/progression/return")
@limiter.limit("10/minute")
def progression_return(payload: ReturnAfterBreakRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Coming back after a break: two or more weeks off steps the person back a little."""
    client_id = _client_id(payload, request)
    user_id = _signed_in_user_id(user)
    state = _resolve_progression_state(payload, client_id, user_id)
    today = _user_today(payload.local_date)
    try:
        last = date.fromisoformat(payload.last_workout_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="last_workout_date must be YYYY-MM-DD")
    if last > today:
        raise HTTPException(status_code=400, detail="last_workout_date is after today")
    out = wp.after_break(state, (today - last).days // 7)
    if out["status"] != "ok":
        raise HTTPException(status_code=400, detail=out["error"])
    if user_id or client_id:
        accounts.put_progression_record(out["state"], user_id=user_id, client_id=client_id)
    return _to_json_safe(out)


@app.post("/v1/today")
@limiter.limit("20/minute")
def today_session(payload: TodayRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Today's session with today-only changes: shorter, today's conditions, swaps, feeling strong,
    or split in two. The weekly plan and the progression don't change."""
    result = ts.build(
        _answers(payload.answers), TEMPLATES_DATA, PLANS_BY_ID, _live_lib_by_id(), TIMING_DATA,
        today=_user_today(payload.local_date), weekday=payload.weekday, release_mode=not SHOW_DRAFTS,
        progression=payload.progression, easier_week=payload.easier_week, moved_sessions=payload.moved_sessions,
        minutes=payload.minutes, conditions=payload.conditions, swaps=payload.swaps,
        feeling_strong=payload.feeling_strong, checkin=payload.checkin, split=payload.split,
    )
    _audit_log("today_session_built", user.get("sub", "unknown"),
               {"status": result.get("status"), "changes": result.get("changes")}, request)
    return _to_json_safe({k: v for k, v in result.items() if k not in ("q", "profile")})


@app.post("/v1/today/swap-options")
@limiter.limit("30/minute")
def today_swap_options(payload: SwapOptionsRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Safe alternatives for one move in today's session: same muscles, same difficulty."""
    result = ts.swap_options(
        _answers(payload.answers), TEMPLATES_DATA, PLANS_BY_ID, _live_lib_by_id(), TIMING_DATA,
        today=_user_today(payload.local_date), exercise_id=payload.exercise_id, weekday=payload.weekday,
        release_mode=not SHOW_DRAFTS, progression=payload.progression, easier_week=payload.easier_week,
        moved_sessions=payload.moved_sessions, conditions=payload.conditions,
    )
    return _to_json_safe({k: v for k, v in result.items() if k not in ("q", "profile")})


class StreakRequest(BaseModel):
    history: list[Dict[str, Any]]  # [{"date": "YYYY-MM-DD", "planned": bool, "done": bool, "protected": bool}]
    local_date: str | None = None
    goal_weeks: int | None = None  # 2, 4 or 8


@app.post("/v1/streaks")
@limiter.limit("30/minute")
def compute_streaks(payload: StreakRequest, request: Request, user: dict = Depends(get_optional_user)):
    """Session and week streaks from the app's history (owner decision, 23 Nov 2026). Protected
    days (check-in rest days) never break a streak; nothing about them is logged."""
    result = streaks.compute_streaks(payload.history, _user_today(payload.local_date), payload.goal_weeks)
    if result["status"] != "ok":
        raise HTTPException(status_code=400, detail=result["error"])
    return result


class WorkoutCompleteRequest(BaseModel):
    plan_id: str
    day_name: str
    completed_items: list[dict]
    completed_at: str
    minutes: int | None = None  # how long it took, for the card in the community
    client_event_id: str | None = None
    local_date: str | None = None


@app.post("/v1/workouts/complete")
@limiter.limit("20/minute")
def complete_workout(payload: WorkoutCompleteRequest, request: Request, user: dict = Depends(get_current_user)):
    """Records a completed workout session to the server under the signed-in user."""
    if payload.plan_id not in PLANS_BY_ID:
        raise HTTPException(status_code=404, detail="Plan not found")

    user_id = user.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    local_dt = payload.local_date or (payload.completed_at[:10] if len(payload.completed_at) >= 10 else None)
    dedupe_id = (
        payload.client_event_id.strip()
        if isinstance(payload.client_event_id, str) and payload.client_event_id.strip()
        else f"workout:{user_id}:{payload.plan_id}:{payload.day_name}:{payload.completed_at}"
    )
    event_id, inserted = accounts.record_event(
        user_id,
        "workout_done",
        {
            "plan_id": payload.plan_id,
            "day_name": payload.day_name,
            "completed_items": payload.completed_items,
            "completed_at": payload.completed_at,
            **({"minutes": payload.minutes} if payload.minutes else {}),
        },
        event_id=dedupe_id,
        local_date=local_dt,
    )

    _audit_log(
        "workout_completed",
        user_id,
        {
            "plan_id": payload.plan_id,
            "day_name": payload.day_name,
            "items_completed": len(payload.completed_items),
            "completed_at": payload.completed_at,
            "duplicate": not inserted,
        },
        request,
    )

    return {
        "status": "recorded",
        "event_id": event_id,
        "duplicate": not inserted,
        "message": "Workout completion recorded successfully",
        "recorded_at": datetime.now(timezone.utc).isoformat(),
    }


# Health check endpoint (no auth required)
@app.get("/health")
@limiter.limit("60/minute")
def health_check(request: Request):
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}


# ============================================================
# Admin site shell (Item 3: separate staff accounts, 2-step email code, roles, audit log)
# ============================================================

ADMIN_TOKEN_EXPIRE_MINUTES = 60 * 8


def _admin_http_error(err: admin.AdminError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


def _create_staff_token(staff_id: str, auth_at: Optional[int] = None) -> str:
    now = int(time.time())
    return create_access_token(
        {"sub": staff_id, "typ": "staff", "auth_at": auth_at or now, "tv": admin.token_version(staff_id)},
        expires_delta=timedelta(minutes=ADMIN_TOKEN_EXPIRE_MINUTES),
    )


async def get_current_staff(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Staff authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = _read_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired staff token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if payload.get("typ") != "staff" or not payload.get("sub"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid staff token")
    profile = admin.get_staff_profile(str(payload["sub"]))
    if not profile or profile["status"] != "active":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Staff account inactive")
    if payload.get("tv", 0) != admin.token_version(profile["id"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="That staff session has ended")
    profile["_auth_at"] = int(payload.get("auth_at") or 0)
    return profile


def require_permission(permission_key: str):
    async def _dep(staff: Dict[str, Any] = Depends(get_current_staff)) -> Dict[str, Any]:
        if permission_key not in set(staff.get("permissions", [])):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "forbidden", "message": f"Missing permission: {permission_key}"},
            )
        return staff

    return _dep


def require_any_of(*keys: str):
    async def _dep(staff: Dict[str, Any] = Depends(get_current_staff)) -> Dict[str, Any]:
        if not set(keys) & set(staff.get("permissions", [])):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail={"code": "forbidden", "message": f"Missing permission: {keys[0]}"})
        return staff

    return _dep


def _staff_password_ok(staff: Dict[str, Any], password: str) -> bool:
    try:
        return admin.verify_staff_password(staff["id"], password)
    except admin.AdminError as err:  # too many wrong ones
        raise _admin_http_error(err)


def _require_recent_password(staff: Dict[str, Any], request: Request, confirm_password: Optional[str] = None) -> None:
    now = int(time.time())
    if now - int(staff.get("_auth_at") or 0) <= admin.REAUTH_WINDOW_SECONDS:
        return
    supplied = confirm_password or request.headers.get("x-admin-password") or ""
    if not _staff_password_ok(staff, supplied):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "reauth_required",
                "message": "Please enter your password again to confirm this sensitive action.",
            },
        )


class AdminBootstrapRequest(BaseModel):
    email: str
    name: str = ""
    password: str
    setup_code: str = ""


class AdminLoginRequest(BaseModel):
    email: str
    password: str


class AdminVerifyCodeRequest(BaseModel):
    email: str
    code: str


class AdminReauthRequest(BaseModel):
    password: str


class AdminInviteRequest(BaseModel):
    email: str
    name: str = ""
    role_ids: list[str]
    confirm_password: str | None = None


class AdminAcceptInviteRequest(BaseModel):
    token: str
    password: str
    name: str = ""


class AdminSetRolesRequest(BaseModel):
    role_ids: list[str]
    confirm_password: str | None = None


class AdminSetStatusRequest(BaseModel):
    status: str
    confirm_password: str | None = None


class AdminRoleSaveRequest(BaseModel):
    name: str
    description: str = ""
    permissions: list[str]
    confirm_password: str | None = None


@app.get("/v1/admin/auth/status")
@limiter.limit("30/minute")
def admin_auth_status(request: Request):
    return {"needs_bootstrap": admin.active_super_admin_count() == 0}


def _from_this_computer(request: Request) -> bool:
    """Opened on the same machine the server runs on, and not passed on by a tunnel or a proxy."""
    if any(name in request.headers for name in ("x-forwarded-for", "forwarded", "cf-connecting-ip", "x-real-ip")):
        return False
    client = request.client.host if request.client else ""
    return client in ("127.0.0.1", "::1") or (bool(request.scope.get("server")) and client == request.scope["server"][0])


@app.post("/v1/admin/auth/bootstrap")
@limiter.limit("5/minute")
def admin_auth_bootstrap(payload: AdminBootstrapRequest, request: Request):
    """Makes the first super admin. Whoever does this owns the app, so it only works on the computer the
    server runs on, or with the secret code set on a hosted server (19 Dec 2026)."""
    ip = get_remote_address(request)
    setup_code = os.environ.get("GROVE_SETUP_CODE", "")
    if setup_code:
        allowed = len(setup_code) >= 16 and secrets.compare_digest(setup_code.encode(), payload.setup_code.encode())
    else:
        allowed = APP_ENV != "production" and _from_this_computer(request)
    if not allowed:
        raise HTTPException(status_code=403, detail={
            "code": "setup_code_needed", "message": "The first admin can only be made on the server's own computer, or with its setup code.",
        })
    try:
        profile = admin.bootstrap_super_admin(payload.email, payload.name, payload.password, ip=ip)
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {
        "status": "authenticated",
        "access_token": _create_staff_token(profile["id"]),
        "staff": profile,
    }


@app.post("/v1/admin/auth/login")
@limiter.limit("10/minute")
def admin_auth_login(payload: AdminLoginRequest, request: Request):
    ip = get_remote_address(request)
    try:
        staff_info, dev_code, email_sent = admin.start_staff_login(payload.email, payload.password, ip=ip)
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {
        "status": "code_required",
        "email": staff_info["email"],
        "email_sent": email_sent,
        **({"dev_code": dev_code} if dev_code else {}),
    }


@app.post("/v1/admin/auth/verify")
@limiter.limit("10/minute")
def admin_auth_verify(payload: AdminVerifyCodeRequest, request: Request):
    ip = get_remote_address(request)
    try:
        profile = admin.verify_staff_login_code(payload.email, payload.code, ip=ip)
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {
        "status": "authenticated",
        "access_token": _create_staff_token(profile["id"]),
        "staff": profile,
    }


@app.post("/v1/admin/auth/reauth")
@limiter.limit("10/minute")
def admin_auth_reauth(payload: AdminReauthRequest, request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    if not _staff_password_ok(staff, payload.password):
        raise HTTPException(status_code=401, detail={"code": "invalid_password", "message": "Password is incorrect."})
    return {
        "status": "reauthenticated",
        "access_token": _create_staff_token(staff["id"]),
    }


@app.post("/v1/admin/auth/logout")
@limiter.limit("20/minute")
def admin_auth_logout(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    """Ends every open admin session of this person, not just this browser's."""
    admin.end_sessions(staff["id"])
    admin.log_audit("staff_signed_out", actor_id=staff["id"], actor_email=staff["email"], target_type="staff", target_id=staff["id"], ip=get_remote_address(request))
    return {"status": "signed_out"}


@app.get("/v1/admin/me")
@limiter.limit("60/minute")
def admin_me(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    return {
        "staff": {k: v for k, v in staff.items() if not k.startswith("_")},
        "all_permissions": admin.ALL_PERMISSIONS,
    }


@app.get("/v1/admin/waiting")
@limiter.limit("60/minute")
def admin_waiting(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    """How many requests wait for this person, for the numbers in the menu."""
    return staff_alerts.for_staff(staff.get("permissions", []))


class StaffDeviceRequest(BaseModel):
    endpoint: str = Field(max_length=1000)
    p256dh: str = Field(max_length=120)
    auth: str = Field(max_length=40)
    label: str = Field(default="", max_length=120)


class StaffDeviceRemoveRequest(BaseModel):
    device: str = Field(max_length=1000)


@app.get("/v1/admin/alerts")
@limiter.limit("60/minute")
def admin_alerts(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    return staff_alerts.status(staff)


@app.post("/v1/admin/alerts/device")
@limiter.limit("10/minute")
def admin_alerts_add(payload: StaffDeviceRequest, request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    try:
        staff_alerts.add_device(staff["id"], payload.endpoint, payload.p256dh, payload.auth, payload.label)
    except staff_alerts.StaffAlertError as err:
        raise HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})
    return staff_alerts.status(staff)


@app.post("/v1/admin/alerts/device/remove")
@limiter.limit("10/minute")
def admin_alerts_remove(payload: StaffDeviceRemoveRequest, request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    staff_alerts.remove_device(staff["id"], payload.device)
    return staff_alerts.status(staff)


@app.post("/v1/admin/alerts/test")
@limiter.limit("5/minute")
def admin_alerts_test(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    return staff_alerts.test(staff)


@app.get("/v1/admin/team")
@limiter.limit("60/minute")
def admin_team_list(request: Request, staff: Dict[str, Any] = Depends(require_permission("staff.invite"))):
    return admin.list_team()


@app.post("/v1/admin/team/invite")
@limiter.limit("20/minute")
def admin_team_invite(payload: AdminInviteRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("staff.invite"))):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        invite = admin.invite_staff(
            email=payload.email,
            name=payload.name,
            role_ids=payload.role_ids,
            actor=staff,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {"status": "invited", "invite": invite}


@app.post("/v1/admin/team/accept-invite")
@limiter.limit("10/minute")
def admin_team_accept_invite(payload: AdminAcceptInviteRequest, request: Request):
    try:
        profile = admin.accept_staff_invite(
            token=payload.token,
            password=payload.password,
            name=payload.name,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {
        "status": "authenticated",
        "access_token": _create_staff_token(profile["id"]),
        "staff": profile,
    }


@app.put("/v1/admin/team/{staff_id}/roles")
@limiter.limit("20/minute")
def admin_team_set_roles(
    staff_id: str,
    payload: AdminSetRolesRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("roles.grant")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        updated = admin.set_staff_roles(
            target_staff_id=staff_id,
            role_ids=payload.role_ids,
            actor=staff,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {"status": "updated", "member": updated}


@app.put("/v1/admin/team/{staff_id}/status")
@limiter.limit("20/minute")
def admin_team_set_status(
    staff_id: str,
    payload: AdminSetStatusRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("roles.grant")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        updated = admin.set_staff_status(
            target_staff_id=staff_id,
            status=payload.status,
            actor=staff,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {"status": "updated", "member": updated}


@app.get("/v1/admin/roles")
@limiter.limit("60/minute")
def admin_roles_list(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    perms = set(staff.get("permissions", []))
    if not (perms & {"roles.grant", "roles.create", "staff.invite"}):
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Missing role view permission"})
    return {"roles": admin.list_roles(), "all_permissions": admin.ALL_PERMISSIONS}


@app.post("/v1/admin/roles")
@limiter.limit("20/minute")
def admin_roles_create(payload: AdminRoleSaveRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("roles.create"))):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        role = admin.save_custom_role(
            role_id=None,
            name=payload.name,
            description=payload.description,
            permissions=payload.permissions,
            actor=staff,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {"status": "created", "role": role}


@app.put("/v1/admin/roles/{role_id}")
@limiter.limit("20/minute")
def admin_roles_update(
    role_id: str,
    payload: AdminRoleSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("roles.create")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        role = admin.save_custom_role(
            role_id=role_id,
            name=payload.name,
            description=payload.description,
            permissions=payload.permissions,
            actor=staff,
            ip=get_remote_address(request),
        )
    except admin.AdminError as err:
        raise _admin_http_error(err)
    return {"status": "updated", "role": role}


@app.get("/v1/admin/audit")
@limiter.limit("60/minute")
def admin_audit_list(limit: int = 100, request: Request = None, staff: Dict[str, Any] = Depends(require_permission("audit.view"))):
    return {"entries": admin.list_audit_log(limit=limit)}


# ============================================================
# Admin insights (Item 7: Overview, People, Training, Leaderboard). Totals only.
# ============================================================

def _insights_period(period: str) -> str:
    if period not in insights.PERIODS:
        raise HTTPException(status_code=400, detail={"code": "unknown_period", "message": "Choose this week, this month or all time."})
    return period


@app.get("/v1/admin/insights/overview")
@limiter.limit("60/minute")
def admin_insights_overview(request: Request, period: str = "week", staff: Dict[str, Any] = Depends(require_permission("insights.view"))):
    period = _insights_period(period)
    return insights.cached(("overview", period), lambda: insights.overview(period))


@app.get("/v1/admin/insights/people")
@limiter.limit("60/minute")
def admin_insights_people(request: Request, staff: Dict[str, Any] = Depends(require_permission("insights.view"))):
    return insights.cached(("people",), insights.people)


@app.get("/v1/admin/insights/training")
@limiter.limit("60/minute")
def admin_insights_training(request: Request, period: str = "week", staff: Dict[str, Any] = Depends(require_permission("insights.view"))):
    period = _insights_period(period)
    return insights.cached(("training", period), lambda: insights.training(period))


@app.get("/v1/admin/insights/leaderboard")
@limiter.limit("60/minute")
def admin_insights_leaderboard(
    request: Request, period: str = "week", country: Optional[str] = None,
    staff: Dict[str, Any] = Depends(require_permission("leaderboard.view")),
):
    period = _insights_period(period)
    if country is not None and country not in leaderboard.COUNTRIES:
        raise HTTPException(status_code=400, detail={"code": "invalid_country", "message": "Choose a country from the list."})
    return insights.cached(("leaderboard", period, country or ""), lambda: insights.leaderboard_page(period, country))


# ============================================================
# Admin Requests (Item 8): account recovery and reported nicknames
# ============================================================

def _desk_http_error(err: desk.DeskError) -> HTTPException:
    return HTTPException(status_code=err.status, detail={"code": err.code, "message": err.message})


@app.get("/v1/admin/requests")
@limiter.limit("60/minute")
def admin_requests(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    """Each list only for staff who may act on it; null for the others."""
    perms = set(staff.get("permissions", []))
    if not perms & {"users.recover", "leaderboard.moderate"}:
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Missing permission: users.recover"})
    moderates = "leaderboard.moderate" in perms
    return {
        "recovery": desk.recovery_requests() if "users.recover" in perms else None,
        "nicknames": desk.nickname_reports() if moderates else None,
        "profiles": desk.profile_reports() if moderates else None,
        "hidden": desk.hidden_members() if moderates else None,
        "privacy": privacy.summary() if "users.recover" in perms else None,  # only how many, never who
    }


class RecoveryDecisionRequest(BaseModel):
    decision: str
    early: bool = False  # approve without waiting the 24 hours
    confirm_password: Optional[str] = None


@app.post("/v1/admin/requests/recovery/{request_id}")
@limiter.limit("20/minute")
def admin_decide_recovery(
    request_id: str, payload: RecoveryDecisionRequest, request: Request,
    staff: Dict[str, Any] = Depends(require_permission("users.recover")),
):
    if payload.decision == "approve":
        _require_recent_password(staff, request, payload.confirm_password)
    try:
        return desk.decide_recovery(request_id, payload.decision, staff, ip=get_remote_address(request), early=payload.early)
    except desk.DeskError as err:
        raise _desk_http_error(err)


@app.get("/v1/admin/requests/pictures/{member_id}")
@limiter.limit("30/minute")
def admin_reported_picture(
    member_id: str, request: Request, staff: Dict[str, Any] = Depends(require_permission("leaderboard.moderate")),
):
    try:
        picture = desk.reported_picture(member_id, staff, ip=get_remote_address(request))
    except desk.DeskError as err:
        raise _desk_http_error(err)
    return {"image": "data:image/jpeg;base64," + base64.b64encode(picture).decode()}


class ProfileDecisionRequest(BaseModel):
    member_id: str
    kind: str
    decision: str


@app.post("/v1/admin/requests/profiles")
@limiter.limit("30/minute")
def admin_decide_profile(
    payload: ProfileDecisionRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("leaderboard.moderate")),
):
    try:
        desk.decide_profile(payload.member_id, payload.kind, payload.decision, staff, ip=get_remote_address(request))
    except desk.DeskError as err:
        raise _desk_http_error(err)
    return {"status": "saved"}


class NicknameDecisionRequest(BaseModel):
    member_id: str
    nickname: str
    decision: str


@app.post("/v1/admin/requests/nicknames")
@limiter.limit("30/minute")
def admin_decide_nickname(
    payload: NicknameDecisionRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("leaderboard.moderate")),
):
    try:
        desk.decide_nickname(payload.member_id, payload.nickname, payload.decision, staff, ip=get_remote_address(request))
    except desk.DeskError as err:
        raise _desk_http_error(err)
    return {"status": "saved"}


# ============================================================
# Admin Settings (Item 8)
# ============================================================

@app.get("/v1/admin/settings")
@limiter.limit("60/minute")
def admin_settings(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    """Each part only for staff who may change it; null for the others."""
    perms = set(staff.get("permissions", []))
    if not perms & {"settings.points", "settings.switches"}:
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Missing permission: settings.switches"})
    return {
        "app": {**app_settings.read(), "newest_version": app_settings.app_version()} if "settings.switches" in perms else None,
        "points": {**app_settings.points_now_and_next(), "limits": app_settings.LIMITS} if "settings.points" in perms else None,
    }


class SettingsRequest(BaseModel):
    changes: Dict[str, Any]
    confirm_password: Optional[str] = None


@app.put("/v1/admin/settings")
@limiter.limit("20/minute")
def admin_save_settings(
    payload: SettingsRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("settings.switches")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        return app_settings.save(payload.changes, staff, ip=get_remote_address(request))
    except app_settings.SettingsError as err:
        raise HTTPException(status_code=400, detail={"code": err.code, "message": err.message})


class PointsRequest(BaseModel):
    rules: Optional[Dict[str, Any]] = None  # None cancels the change that's waiting
    confirm_password: Optional[str] = None


@app.put("/v1/admin/settings/points")
@limiter.limit("20/minute")
def admin_save_points(
    payload: PointsRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("settings.points")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        return app_settings.save_points(payload.rules, staff, ip=get_remote_address(request))
    except app_settings.SettingsError as err:
        raise HTTPException(status_code=400, detail={"code": err.code, "message": err.message})


@app.get("/v1/admin/announcements")
@limiter.limit("60/minute")
def admin_announcements(request: Request, staff: Dict[str, Any] = Depends(require_permission("announcements.send"))):
    return announcements.for_staff()


class AnnouncementRequest(BaseModel):
    title: str
    body: str
    audience: str
    alert: bool = False
    send_at: Optional[int] = None  # seconds since 1970; None sends it now
    confirm_password: Optional[str] = None


@app.post("/v1/admin/announcements")
@limiter.limit("10/minute")
def admin_create_announcement(
    payload: AnnouncementRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("announcements.send")),
):
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        new_id = announcements.create(
            payload.title, payload.body, payload.audience, payload.alert, payload.send_at, staff, ip=get_remote_address(request)
        )
    except announcements.AnnouncementError as err:
        raise _announcement_http_error(err)
    return {"id": new_id}


@app.post("/v1/admin/announcements/{announcement_id}/take-down")
@limiter.limit("20/minute")
def admin_take_down_announcement(
    announcement_id: str, request: Request, staff: Dict[str, Any] = Depends(require_permission("announcements.send")),
):
    try:
        announcements.take_down(announcement_id, staff, ip=get_remote_address(request))
    except announcements.AnnouncementError as err:
        raise _announcement_http_error(err)
    return {"status": "taken_down"}


# ============================================================
# Admin Community posts (Item 8)
# ============================================================

@app.get("/v1/admin/community")
@limiter.limit("60/minute")
def admin_community(request: Request, staff: Dict[str, Any] = Depends(require_permission("community.moderate"))):
    return community.queue(staff)


class CommunityDecisionRequest(BaseModel):
    kind: str
    id: str
    action: str
    rule: Optional[int] = None


@app.post("/v1/admin/community/decisions")
@limiter.limit("60/minute")
def admin_community_decide(
    payload: CommunityDecisionRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("community.moderate")),
):
    _community(community.act, payload.kind, payload.id, payload.action, payload.rule, staff, ip=get_remote_address(request))
    return {"status": "saved"}


class CommunityAppealRequest(BaseModel):
    restore: bool


@app.post("/v1/admin/community/appeals/{appeal_id}")
@limiter.limit("60/minute")
def admin_community_appeal(
    appeal_id: str, payload: CommunityAppealRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("community.moderate")),
):
    _community(community.decide_appeal, appeal_id, payload.restore, staff, ip=get_remote_address(request))
    return {"status": "saved"}


@app.post("/v1/admin/community/people/{member_id}/let-back")
@limiter.limit("60/minute")
def admin_community_let_back(
    member_id: str, request: Request, staff: Dict[str, Any] = Depends(require_permission("community.moderate")),
):
    _community(community.let_back, member_id, staff, ip=get_remote_address(request))
    return {"status": "saved"}


# ============================================================
# Admin System health (Item 8)
# ============================================================

@app.get("/v1/admin/system")
@limiter.limit("60/minute")
def admin_system(request: Request, staff: Dict[str, Any] = Depends(require_permission("system.view"))):
    return system_health.overview()


@app.post("/v1/admin/system/backup")
@limiter.limit("3/minute")
def admin_back_up(request: Request, staff: Dict[str, Any] = Depends(require_permission("system.view"))):
    """One more copy of the database, next to the nightly ones. It can't be downloaded from here."""
    try:
        name = system_health.back_up().name
    except Exception as err:  # noqa: BLE001 - staff see what went wrong, and the log has the rest
        system_health.count("backup", False, what=system_health.backup_problem(err))
        structlog.get_logger().exception("The backup failed")
        raise HTTPException(status_code=500, detail={"code": "backup_failed", "message": f"{system_health.backup_problem(err)}."})
    admin.log_audit("system.backup", actor_id=staff["id"], actor_email=staff["email"], target_type="backup", target_id=name, ip=get_remote_address(request))
    return system_health.overview()


# ============================================================
# Admin Feedback and safety (Item 8)
# ============================================================

@app.get("/v1/admin/safety")
@limiter.limit("60/minute")
def admin_safety(request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    """Alerts for anyone who handles feedback or may pause; messages only for feedback.handle."""
    perms = set(staff.get("permissions", []))
    if not perms & {"feedback.handle", "content.pause"}:
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Missing permission: feedback.handle"})
    return {"alerts": safety.alerts(), "feedback": safety.inbox() if "feedback.handle" in perms else None}


class AlertDecisionRequest(BaseModel):
    decision: str
    note: str = ""


@app.post("/v1/admin/safety/alerts/{alert_id}")
@limiter.limit("30/minute")
def admin_decide_alert(alert_id: str, payload: AlertDecisionRequest, request: Request, staff: Dict[str, Any] = Depends(get_current_staff)):
    if "content.pause" not in staff.get("permissions", []):
        raise HTTPException(status_code=403, detail={"code": "forbidden", "message": "Missing permission: content.pause"})
    try:
        safety.decide(alert_id, payload.decision, staff, payload.note, ip=get_remote_address(request))
    except safety.SafetyError as err:
        raise _safety_http_error(err)
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved"}


@app.post("/v1/admin/safety/feedback/{feedback_id}/done")
@limiter.limit("60/minute")
def admin_finish_feedback(feedback_id: str, request: Request, staff: Dict[str, Any] = Depends(require_permission("feedback.handle"))):
    try:
        safety.finish(feedback_id, staff, ip=get_remote_address(request))
    except safety.SafetyError as err:
        raise _safety_http_error(err)
    return {"status": "done"}


class FindPersonRequest(BaseModel):
    text: str


@app.post("/v1/admin/people/search")
@limiter.limit("30/minute")
def admin_find_person(payload: FindPersonRequest, request: Request, staff: Dict[str, Any] = Depends(require_any_of("users.view", "users.delete"))):
    """Account details only. A POST, so an email address never ends up in a web address or a server log."""
    found = insights.find_people(payload.text, with_id="users.delete" in staff["permissions"])
    admin.log_audit(
        "person_searched", actor_id=staff["id"], actor_email=staff["email"], details={"found": len(found)},
        ip=get_remote_address(request),
    )
    return {"people": found}


@app.get("/v1/admin/people/removals")
@limiter.limit("60/minute")
def admin_removals(request: Request, staff: Dict[str, Any] = Depends(require_permission("users.delete"))):
    return {"removals": privacy.removals()}


class RemovePersonRequest(BaseModel):
    id: str = Field(max_length=64)
    nickname: str = Field(max_length=100)  # typed by staff, so a wrong click can't pick the wrong person
    reason: str = Field(max_length=20)
    confirm_password: Optional[str] = Field(None, max_length=1024)


@app.post("/v1/admin/people/remove")
@limiter.limit("20/hour")
def admin_remove_person(payload: RemovePersonRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("users.delete"))):
    """Delete someone's account: signed out and out of sight at once, erased after 7 days."""
    _require_recent_password(staff, request, payload.confirm_password)
    try:
        return privacy.remove(payload.id, payload.nickname, payload.reason, staff, ip=get_remote_address(request))
    except privacy.PrivacyError as err:
        raise _privacy_http_error(err)


@app.get("/v1/admin/people/appeals/{user_id}/selfie")
@limiter.limit("30/minute")
def admin_appeal_selfie(user_id: str, request: Request, staff: Dict[str, Any] = Depends(require_permission("users.delete"))):
    try:
        picture = appeals.selfie(user_id, staff, ip=get_remote_address(request))
    except appeals.AppealError as err:
        raise _appeal_http_error(err)
    return {"image": "data:image/jpeg;base64," + base64.b64encode(picture).decode()}


class DecideAppealRequest(BaseModel):
    id: str = Field(max_length=64)
    accept: bool


@app.post("/v1/admin/people/appeals/decide")
@limiter.limit("60/hour")
def admin_decide_appeal(payload: DecideAppealRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("users.delete"))):
    try:
        return appeals.decide(payload.id, payload.accept, staff, ip=get_remote_address(request))
    except appeals.AppealError as err:
        raise _appeal_http_error(err)
    except privacy.PrivacyError as err:
        raise _privacy_http_error(err)


class KeepPersonRequest(BaseModel):
    id: str = Field(max_length=64)


@app.post("/v1/admin/people/keep")
@limiter.limit("60/hour")
def admin_keep_person(payload: KeepPersonRequest, request: Request, staff: Dict[str, Any] = Depends(require_permission("users.delete"))):
    try:
        return privacy.keep(payload.id, staff, ip=get_remote_address(request))
    except privacy.PrivacyError as err:
        raise _privacy_http_error(err)


# ============================================================
# Admin Content Management (Item 4: Exercises, Media, Lessons & Quizzes, Daily Tips)
# ============================================================

def _content_http_error(err: content_store.ContentError) -> HTTPException:
    return HTTPException(
        status_code=err.status,
        detail={"code": err.code, "message": err.message, "problems": err.problems},
    )


def require_super_admin_for_publish():
    async def _dep(staff: Dict[str, Any] = Depends(get_current_staff)) -> Dict[str, Any]:
        role_ids = {r["id"] for r in staff.get("roles", [])}
        if "super_admin" not in role_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "super_admin_required",
                    "message": "Only a Super admin can approve and publish content right now.",
                },
            )
        return staff

    return _dep


def require_any_content_perm():
    async def _dep(staff: Dict[str, Any] = Depends(get_current_staff)) -> Dict[str, Any]:
        perms = set(staff.get("permissions", []))
        if not (perms & {"content.edit", "content.publish", "content.pause", "media.upload"}):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "forbidden", "message": "Missing content permission."},
            )
        return staff

    return _dep


class AdminExerciseSaveRequest(BaseModel):
    data: Dict[str, Any]
    submit_for_review: bool = False


class AdminContentReviewRequest(BaseModel):
    decision: str  # approve | reject | pause | retire
    note: str = ""


class AdminSafetyPauseRequest(BaseModel):
    reason: str


class AdminLessonSaveRequest(BaseModel):
    data: Dict[str, Any]
    submit_for_review: bool = False


class AdminTipSaveRequest(BaseModel):
    data: Dict[str, Any]
    submit_for_review: bool = False


@app.get("/v1/content/media/{media_id}")
@limiter.limit("300/minute")
def get_public_media(media_id: str, request: Request):
    try:
        path, mime_type = content_store.get_media_file_path(media_id)
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return FileResponse(path, media_type=mime_type)


@app.get("/v1/admin/content/exercises")
@limiter.limit("60/minute")
def admin_exercises_list(
    status_filter: str = "all",
    q: str = "",
    request: Request = None,
    staff: Dict[str, Any] = Depends(require_any_content_perm()),
):
    return {"exercises": content_store.list_admin_exercises(status_filter=status_filter, q=q)}


@app.get("/v1/admin/content/exercises/{exercise_id}")
@limiter.limit("60/minute")
def admin_exercise_get(
    exercise_id: str,
    request: Request = None,
    staff: Dict[str, Any] = Depends(require_any_content_perm()),
):
    try:
        return {"exercise": content_store.get_admin_exercise(exercise_id)}
    except content_store.ContentError as err:
        raise _content_http_error(err)


@app.post("/v1/admin/content/exercises")
@limiter.limit("30/minute")
def admin_exercise_create(
    payload: AdminExerciseSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        ex = content_store.save_admin_exercise(
            exercise_id=None,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "exercise": ex}


@app.put("/v1/admin/content/exercises/{exercise_id}")
@limiter.limit("30/minute")
def admin_exercise_update(
    exercise_id: str,
    payload: AdminExerciseSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        ex = content_store.save_admin_exercise(
            exercise_id=exercise_id,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "exercise": ex}


@app.post("/v1/admin/content/exercises/{exercise_id}/review")
@limiter.limit("30/minute")
def admin_exercise_review(
    exercise_id: str,
    payload: AdminContentReviewRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_super_admin_for_publish()),
):
    try:
        ex = content_store.review_admin_exercise(
            exercise_id=exercise_id,
            decision=payload.decision,
            note=payload.note,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "reviewed", "exercise": ex}


@app.post("/v1/admin/content/exercises/{exercise_id}/pause")
@limiter.limit("30/minute")
def admin_exercise_pause(
    exercise_id: str,
    payload: AdminSafetyPauseRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.pause")),
):
    try:
        ex = content_store.safety_pause_exercise(
            exercise_id=exercise_id,
            reason=payload.reason,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "paused", "exercise": ex}


@app.get("/v1/admin/content/lessons")
@limiter.limit("60/minute")
def admin_lessons_list(request: Request = None, staff: Dict[str, Any] = Depends(require_any_content_perm())):
    return {"lessons": content_store.list_admin_lessons()}


@app.get("/v1/admin/content/lessons/{lesson_id}")
@limiter.limit("60/minute")
def admin_lesson_get(lesson_id: str, request: Request = None, staff: Dict[str, Any] = Depends(require_any_content_perm())):
    try:
        return {"lesson": content_store.get_admin_lesson(lesson_id)}
    except content_store.ContentError as err:
        raise _content_http_error(err)


@app.post("/v1/admin/content/lessons")
@limiter.limit("30/minute")
def admin_lesson_create(
    payload: AdminLessonSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        les = content_store.save_admin_lesson(
            lesson_id=None,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "lesson": les}


@app.put("/v1/admin/content/lessons/{lesson_id}")
@limiter.limit("30/minute")
def admin_lesson_update(
    lesson_id: str,
    payload: AdminLessonSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        les = content_store.save_admin_lesson(
            lesson_id=lesson_id,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "lesson": les}


@app.post("/v1/admin/content/lessons/{lesson_id}/review")
@limiter.limit("30/minute")
def admin_lesson_review(
    lesson_id: str,
    payload: AdminContentReviewRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_super_admin_for_publish()),
):
    try:
        les = content_store.review_admin_lesson(
            lesson_id=lesson_id,
            decision=payload.decision,
            note=payload.note,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "reviewed", "lesson": les}


@app.get("/v1/admin/content/tips")
@limiter.limit("60/minute")
def admin_tips_list(request: Request = None, staff: Dict[str, Any] = Depends(require_any_content_perm())):
    return {"tips": content_store.list_admin_tips()}


@app.post("/v1/admin/content/tips")
@limiter.limit("30/minute")
def admin_tip_create(
    payload: AdminTipSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        tip = content_store.save_admin_tip(
            tip_id=None,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "tip": tip}


@app.put("/v1/admin/content/tips/{tip_id}")
@limiter.limit("30/minute")
def admin_tip_update(
    tip_id: str,
    payload: AdminTipSaveRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_permission("content.edit")),
):
    try:
        tip = content_store.save_admin_tip(
            tip_id=tip_id,
            payload=payload.data,
            submit_for_review=payload.submit_for_review,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "saved", "tip": tip}


@app.post("/v1/admin/content/tips/{tip_id}/review")
@limiter.limit("30/minute")
def admin_tip_review(
    tip_id: str,
    payload: AdminContentReviewRequest,
    request: Request,
    staff: Dict[str, Any] = Depends(require_super_admin_for_publish()),
):
    try:
        tip = content_store.review_admin_tip(
            tip_id=tip_id,
            decision=payload.decision,
            note=payload.note,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "reviewed", "tip": tip}


@app.get("/v1/admin/content/media")
@limiter.limit("60/minute")
def admin_media_list(request: Request = None, staff: Dict[str, Any] = Depends(require_any_content_perm())):
    return {"media": content_store.list_media_files()}


@app.post("/v1/admin/content/media")
@limiter.limit("20/minute")
async def admin_media_upload(
    request: Request,
    file: UploadFile = File(...),
    alt_text: str = Form(""),
    exercise_id: str = Form(""),
    staff: Dict[str, Any] = Depends(require_permission("media.upload")),
):
    raw = await file.read()
    try:
        item = content_store.save_media_file(
            filename=file.filename or "upload.bin",
            mime_type=file.content_type or "application/octet-stream",
            content=raw,
            alt_text=alt_text,
            exercise_id=exercise_id or None,
            actor=staff,
            ip=get_remote_address(request),
        )
    except content_store.ContentError as err:
        raise _content_http_error(err)
    return {"status": "uploaded", "media": item}
