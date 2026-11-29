import json
import os
import re
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Any
from fcntl import flock, LOCK_EX

_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_STORE_PATH = Path(
    os.environ.get(
        "WORKOUT_APP_ANON_STORE_PATH",
        str(_ROOT / "apps" / "api" / "data" / "anon_store.json"),
    )
)
_CLIENT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


def normalize_client_id(client_id: Any) -> str:
    if not isinstance(client_id, str):
        raise ValueError("must be a string")
    value = client_id.strip()
    if not _CLIENT_ID_RE.fullmatch(value):
        raise ValueError("must be 8 to 128 letters, numbers, _ or -")
    return value


def default_store_path() -> Path:
    return DEFAULT_STORE_PATH


@contextmanager
def _locked(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    lock_path = path.with_name(path.name + ".lock")
    with open(lock_path, "a+") as handle:
        flock(handle, LOCK_EX)
        try:
            yield
        finally:
            flock(handle, 8)


def _empty_store() -> dict[str, Any]:
    return {"version": 1, "clients": {}}


def load_store(path: Path | None = None) -> dict[str, Any]:
    store_path = path or DEFAULT_STORE_PATH
    if not store_path.exists():
        return _empty_store()
    try:
        with open(store_path, "r", encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"cannot read progression store: {exc}") from exc
    if not isinstance(data, dict) or not isinstance(data.get("clients"), dict):
        raise ValueError("progression store has an invalid shape")
    return data


def save_store(store: dict[str, Any], path: Path | None = None) -> None:
    store_path = path or DEFAULT_STORE_PATH
    store_path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temp_name = tempfile.mkstemp(dir=str(store_path.parent), suffix=".tmp")
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
            json.dump(store, handle, ensure_ascii=False, sort_keys=True, indent=2)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(temp_name, store_path)
    except BaseException:
        if os.path.exists(temp_name):
            os.unlink(temp_name)
        raise


def get_progression_state(client_id: str, path: Path | None = None) -> dict[str, Any] | None:
    key = normalize_client_id(client_id)
    with _locked(path or DEFAULT_STORE_PATH):
        store = load_store(path)
    record = store["clients"].get(key)
    if not isinstance(record, dict):
        return None
    state = record.get("progression_state")
    return state if isinstance(state, dict) else None


def put_progression_state(client_id: str, state: dict[str, Any], path: Path | None = None) -> dict[str, Any]:
    key = normalize_client_id(client_id)
    if not isinstance(state, dict):
        raise ValueError("state must be an object")
    with _locked(path or DEFAULT_STORE_PATH):
        store = load_store(path)
        record = store["clients"].setdefault(key, {})
        if not isinstance(record, dict):
            record = {}
            store["clients"][key] = record
        record["progression_state"] = state
        save_store(store, path)
    return state
