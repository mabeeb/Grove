import importlib.util
import os
from datetime import date
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Resolve project root: apps/api/main.py -> parents[2] is "Workout App Project"
ROOT_DIR = Path(__file__).resolve().parents[2]
LIB_DIR = ROOT_DIR / "Exercise library"
TEMPLATES_DIR = ROOT_DIR / "Plan templates"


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
FOCUS_DATA = fw.load_focus()
# Focus workouts wait for the trainer's review. They're hidden unless the server is started with
# WORKOUT_APP_DRAFTS=1, which Start-WorkoutApp.ps1 sets for local testing only.
SHOW_DRAFTS = os.environ.get("WORKOUT_APP_DRAFTS") == "1"

# Load real data once on server startup
LIBRARY_DATA = lt.load(LIB_DIR / "exercises.json")
LIB_BY_ID = {e["id"]: e for e in LIBRARY_DATA["exercises"]}
TEMPLATES_DATA = tt.load(TEMPLATES_DIR / "templates.json")
TIMING_DATA = TEMPLATES_DATA["timing"]
PLANS_BY_ID = {p["id"]: p for p in tt.expand(TEMPLATES_DATA)}

app = FastAPI(
    title="Workout App API",
    version="1.0.0",
    description="Backend API for the home-first Nigerian workout app."
)

# Enable CORS for local development (Expo Web / React Native)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PlanRequest(BaseModel):
    answers: Dict[str, Any]
    local_date: str | None = None  # YYYY-MM-DD from the user's device


class FocusRequest(BaseModel):
    answers: Dict[str, Any]
    minutes: int
    local_date: str | None = None  # YYYY-MM-DD from the user's device
    rest_day: bool = False  # today has no session in the person's weekly plan
    pain_areas: list[str] = []  # areas that hurt in today's check-in
    level: str | None = None  # "g", "m" or "c"; never above the person's own level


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


@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Workout App FastAPI server is running.",
        "library_version": LIBRARY_DATA.get("version"),
        "exercises_loaded": len(LIB_BY_ID),
        "templates_loaded": len(PLANS_BY_ID),
    }


@app.get("/v1/content/bundle")
def get_content_bundle():
    """Serves the real 58-exercise library and review metadata to the client app."""
    return {
        "version": LIBRARY_DATA.get("version", "0.1-approved"),
        "updated": LIBRARY_DATA.get("updated"),
        "review_record": LIBRARY_DATA.get("review_record"),
        "exercises_count": len(LIBRARY_DATA["exercises"]),
        "exercises": LIBRARY_DATA["exercises"],
    }


@app.get("/v1/focus-workouts")
def list_focus_workouts():
    """The focus workouts the library offers (one-off sessions for one body area)."""
    return {
        "review_status": FOCUS_DATA.get("review"),
        "available": FOCUS_DATA.get("review") == "approved" or SHOW_DRAFTS,
        "draft": FOCUS_DATA.get("review") != "approved",
        "minutes": FOCUS_DATA["minutes"],
        "workouts": [{k: w[k] for k in ("id", "name", "focus_area", "blurb")} for w in FOCUS_DATA["workouts"]],
    }


@app.post("/v1/focus-workouts/{workout_id}")
def build_focus_workout(workout_id: str, payload: FocusRequest):
    """Builds one focus workout with the weekly plan's safety rules. It never changes the plan."""
    answers = dict(payload.answers)
    if isinstance(answers.get("focus_area"), str):
        fa = answers["focus_area"].strip()
        answers["focus_area"] = [fa] if fa else []
    result = fw.build(
        answers, workout_id, payload.minutes, TEMPLATES_DATA, PLANS_BY_ID, LIB_BY_ID, TIMING_DATA, FOCUS_DATA,
        today=_user_today(payload.local_date), release_mode=not SHOW_DRAFTS,
        rest_day=payload.rest_day, pain_areas=payload.pain_areas, level=payload.level,
    )
    return _to_json_safe(result)


@app.post("/v1/plan/pick")
def pick_user_plan(payload: PlanRequest):
    """Runs the tested Python reference plan_picker on user questionnaire answers."""
    if payload.local_date:
        try:
            user_today = date.fromisoformat(payload.local_date)
        except ValueError:
            raise HTTPException(status_code=400, detail="local_date must be YYYY-MM-DD")
    else:
        user_today = date.today()

    answers = dict(payload.answers)
    if isinstance(answers.get("focus_area"), str):
        fa = answers["focus_area"].strip()
        answers["focus_area"] = [fa] if fa else []

    result = pp.pick(
        answers,
        TEMPLATES_DATA,
        PLANS_BY_ID,
        LIB_BY_ID,
        TIMING_DATA,
        release_mode=True,
        today=user_today,
    )

    # Enrich session items with human-readable names and formatted doses for the UI
    if result.get("status") == "plan" and "q" in result:
        plan_q = result["q"]
        sched = plan_q["design"]["schedule"]
        formatted_days = []
        for d, weekday in sorted(zip(plan_q["days"], sched), key=lambda x: tt.DAY_ORDER.index(x[1])):
            items_detail = []
            for item in d["items"]:
                ex = LIB_BY_ID[item["id"]]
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
                "minutes": tt.session_minutes(plan_q, d, LIB_BY_ID, TIMING_DATA),
                "items": items_detail,
            })
        result["formatted_schedule"] = formatted_days

    return _to_json_safe(result)
